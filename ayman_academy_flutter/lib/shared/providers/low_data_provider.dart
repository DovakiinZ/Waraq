import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';

/// Low-data mode: lesson pictures and video thumbnails are not downloaded
/// until the student taps them. For slow or metered connections.
///
/// A device preference, kept in the `settings` box beside the theme and the
/// language. Mirrors the web's `useLowData` (`ayman-academy-low-data`).
class LowDataNotifier extends StateNotifier<bool> {
  LowDataNotifier() : super(_load());

  static const _key = 'low_data';

  static bool _load() {
    try {
      return Hive.box('settings').get(_key, defaultValue: false) == true;
    } catch (_) {
      return false;
    }
  }

  void toggle() => set(!state);

  void set(bool on) {
    state = on;
    try {
      Hive.box('settings').put(_key, on);
    } catch (_) {
      // Nothing to persist to; the toggle still works for this run.
    }
  }
}

final lowDataProvider = StateNotifierProvider<LowDataNotifier, bool>((ref) => LowDataNotifier());
