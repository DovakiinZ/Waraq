import 'dart:async';
import 'dart:convert';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
// Prefixed: gotrue also exports an `AuthState`, and this file needs both it
// (for the auth-event stream) and this file's own `AuthState` (for the
// notifier).
import 'package:supabase_flutter/supabase_flutter.dart' as sb;
import 'package:ayman_academy_app/shared/models/profile.dart';
import 'package:ayman_academy_app/features/auth/data/auth_repository.dart';
import 'package:ayman_academy_app/shared/services/notification_service.dart';
import 'package:ayman_academy_app/shared/services/offline_lessons.dart';

enum AuthStatus { loading, authenticated, unauthenticated }

/// Raised when the credentials are valid but no matching `profiles` row can be
/// loaded. Previously this dropped the user back on the login screen with no
/// explanation at all.
class ProfileMissingException implements Exception {
  const ProfileMissingException();

  @override
  String toString() =>
      'تعذّر تحميل ملفك الشخصي. تواصل مع الدعم.\nCould not load your profile. Please contact support.';
}

class AuthState {
  final AuthStatus status;
  final Profile? profile;

  const AuthState({
    this.status = AuthStatus.loading,
    this.profile,
  });

  bool get isAuthenticated => status == AuthStatus.authenticated;
  bool get isStudent => profile?.role == 'student';
  bool get isTeacher => profile?.role == 'teacher';
  bool get isAdmin => profile?.role == 'super_admin';
  bool get needsOnboarding => isStudent && (profile?.studentStage == null);

  AuthState copyWith({AuthStatus? status, Profile? profile}) {
    return AuthState(
      status: status ?? this.status,
      profile: profile ?? this.profile,
    );
  }
}

class AuthNotifier extends StateNotifier<AuthState> {
  final AuthRepository _repo;
  StreamSubscription? _authSub;

  /// Runs after a sign-out, so per-account state held in other providers
  /// (the saved-lessons list) is dropped along with the session.
  final Future<void> Function()? onSignedOut;

  AuthNotifier(this._repo, {this.onSignedOut}) : super(const AuthState()) {
    _init();
  }

  // The last profile that loaded, kept on the phone. Without it the app cannot
  // start with no connection: the session is restored locally, but the profile
  // (and so the role, and so every route) comes from the network. Lessons
  // saved for offline would be unreachable exactly when they are needed.
  static const _profileKey = 'cached_profile';

  static void _rememberProfile(Profile profile) {
    try {
      Hive.box('settings').put(_profileKey, jsonEncode(profile.toJson()));
    } catch (_) {/* no box: the app still works online */}
  }

  static Profile? _recallProfile(String userId) {
    try {
      final raw = Hive.box('settings').get(_profileKey);
      if (raw is! String) return null;
      final profile = Profile.fromJson(Map<String, dynamic>.from(jsonDecode(raw) as Map));
      // Never hand one account another account's cached role.
      return profile.id == userId ? profile : null;
    } catch (_) {
      return null;
    }
  }

  static void _forgetProfile() {
    try {
      Hive.box('settings').delete(_profileKey);
    } catch (_) {}
  }

  void _init() {
    _authSub = _repo.authStateChanges.listen((event) async {
      if (event.session != null) {
        final userId = event.session!.user.id;
        Profile? profile;
        try {
          profile = await _repo.fetchProfile(userId);
        } catch (_) {
          // Transport failure. Keep an already-authenticated session rather
          // than bouncing the user to the login screen on a flaky connection.
          if (state.isAuthenticated) return;
          // No signal at launch: fall back to the profile kept on the phone.
          final cached = _recallProfile(userId);
          if (cached != null) {
            state = AuthState(status: AuthStatus.authenticated, profile: cached);
            return;
          }
          profile = null;
        }
        if (profile != null) {
          _rememberProfile(profile);
          // Associate this device with the user for targeted push.
          await NotificationService.login(userId);
          state = AuthState(status: AuthStatus.authenticated, profile: profile);
        } else {
          state = const AuthState(status: AuthStatus.unauthenticated);
        }
      } else {
        await NotificationService.logout();
        state = const AuthState(status: AuthStatus.unauthenticated);
      }
    });
    _checkCurrentSession();
  }

  Future<void> _checkCurrentSession() async {
    final session = _repo.currentSession;
    if (session != null) {
      Profile? profile;
      try {
        profile = await _repo.fetchProfile(session.user.id);
      } catch (_) {
        // Transport failure (no signal). Open the app on the profile kept on
        // the phone rather than dropping a signed-in user at the login form.
        final cached = _recallProfile(session.user.id);
        if (cached != null) {
          state = AuthState(status: AuthStatus.authenticated, profile: cached);
          return;
        }
        profile = null;
      }
      if (profile != null) {
        _rememberProfile(profile);
        // Re-associate on session restore (app relaunch).
        await NotificationService.login(session.user.id);
        state = AuthState(status: AuthStatus.authenticated, profile: profile);
        return;
      }
    }
    state = const AuthState(status: AuthStatus.unauthenticated);
  }

  Future<void> signIn(String email, String password) async {
    final res = await _repo.signIn(email, password);
    final userId = res.user?.id;
    if (userId == null) throw const ProfileMissingException();

    // Confirm the profile row is reachable *before* reporting success, so the
    // caller can show a real message instead of the login screen silently
    // reappearing.
    final profile = await _repo.fetchProfile(userId);
    if (profile == null) {
      await _repo.signOut();
      throw const ProfileMissingException();
    }
  }

  /// Returns the session Supabase handed back, or null when email
  /// confirmation is on and the account is not usable yet. The caller decides
  /// where to go next from that.
  Future<sb.Session?> signUp({
    required String email,
    required String password,
    required String fullName,
  }) async {
    final response =
        await _repo.signUp(email: email, password: password, fullName: fullName);
    return response.session;
  }

  Future<void> signOut() async {
    await NotificationService.logout();
    _forgetProfile();
    // Saved lessons belong to this account; do not leave them on the phone
    // for the next person. Started but NOT awaited: deleting files must never
    // be able to delay or block the sign-out itself.
    unawaited(
      Future<void>.sync(() => onSignedOut?.call() ?? OfflineLessonsStore.clear()).catchError((_) {}),
    );
    await _repo.signOut();
    state = const AuthState(status: AuthStatus.unauthenticated);
  }

  Future<void> resetPassword(String email) async {
    await _repo.resetPassword(email);
  }

  Future<void> refreshProfile() async {
    final user = _repo.currentUser;
    if (user == null) return;
    final profile = await _repo.fetchProfile(user.id);
    if (profile != null) {
      _rememberProfile(profile);
      state = AuthState(status: AuthStatus.authenticated, profile: profile);
    }
  }

  @override
  void dispose() {
    _authSub?.cancel();
    super.dispose();
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository();
});

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(
    ref.read(authRepositoryProvider),
    onSignedOut: () => ref.read(offlineLessonsProvider.notifier).clear(),
  );
});
