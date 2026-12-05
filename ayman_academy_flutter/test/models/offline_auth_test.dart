import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:supabase_flutter/supabase_flutter.dart' as sb;

import 'package:ayman_academy_app/features/auth/providers/auth_provider.dart';
import 'package:ayman_academy_app/shared/models/profile.dart';

import '../support/harness.dart';

/// A signed-in phone with no signal: the session is restored from storage,
/// but the profile request fails. Before the profile was cached this dropped
/// the user on the login form, which made lessons saved for offline
/// unreachable exactly when they were needed.
class OfflineRepo extends FakeAuthRepository {
  final String userId;
  bool online;

  OfflineRepo(this.userId, {this.online = false});

  @override
  sb.Session? get currentSession => sb.Session(
        accessToken: 'token',
        tokenType: 'bearer',
        user: sb.User(id: userId, appMetadata: const {}, userMetadata: const {}, aud: 'authenticated', createdAt: '2026-01-01T00:00:00Z'),
      );

  @override
  Future<Profile?> fetchProfile(String userId) async {
    if (!online) throw Exception('SocketException: failed host lookup');
    return profile;
  }
}

Future<void> settle() => Future<void>.delayed(const Duration(milliseconds: 20));

void main() {
  setUpAll(initTestHive);
  setUp(resetSettings);

  test('online: the profile is remembered on the phone', () async {
    final repo = OfflineRepo('test-user', online: true)..profile = testProfile();
    final auth = AuthNotifier(repo);
    await settle();
    expect(auth.state.isAuthenticated, isTrue);
    final raw = Hive.box('settings').get('cached_profile') as String;
    expect((jsonDecode(raw) as Map)['id'], 'test-user');
  });

  test('no signal at launch: opens on the remembered profile', () async {
    Hive.box('settings').put('cached_profile', jsonEncode(testProfile().toJson()));
    final auth = AuthNotifier(OfflineRepo('test-user'));
    await settle();
    expect(auth.state.status, AuthStatus.authenticated);
    expect(auth.state.isStudent, isTrue);
    expect(auth.state.profile?.studentStage, 'primary');
    expect(auth.state.needsOnboarding, isFalse);
  });

  test('no signal and nothing remembered: stays signed out', () async {
    final auth = AuthNotifier(OfflineRepo('test-user'));
    await settle();
    expect(auth.state.status, AuthStatus.unauthenticated);
  });

  test("another account's remembered profile is never used", () async {
    Hive.box('settings').put('cached_profile', jsonEncode(testProfile(role: 'teacher').toJson()));
    final auth = AuthNotifier(OfflineRepo('someone-else'));
    await settle();
    expect(auth.state.status, AuthStatus.unauthenticated);
  });

  test('sign-out forgets the profile and clears saved lessons', () async {
    final repo = OfflineRepo('test-user', online: true)..profile = testProfile();
    var cleared = 0;
    final auth = AuthNotifier(repo, onSignedOut: () async => cleared++);
    await settle();
    await auth.signOut();
    expect(cleared, 1);
    expect(repo.signOutCalls, 1);
    expect(Hive.box('settings').get('cached_profile'), isNull);
    expect(auth.state.status, AuthStatus.unauthenticated);
  });

  test('a failing clean-up never blocks sign-out', () async {
    final repo = OfflineRepo('test-user', online: true)..profile = testProfile();
    final auth = AuthNotifier(repo, onSignedOut: () async => throw Exception('disk full'));
    await settle();
    await auth.signOut();
    expect(repo.signOutCalls, 1);
    expect(auth.state.status, AuthStatus.unauthenticated);
  });
}
