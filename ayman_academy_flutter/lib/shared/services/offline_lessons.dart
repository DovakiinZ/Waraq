import 'dart:convert';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:path_provider/path_provider.dart';

import 'package:ayman_academy_app/shared/models/lesson.dart';
import 'package:ayman_academy_app/shared/models/lesson_block.dart';
import 'package:ayman_academy_app/shared/models/lesson_summary.dart';

/// A lesson saved on this phone for reading without a connection.
///
/// Mirrors the web's `src/lib/offlineLessons.ts`. Text, the approved AI
/// summary, pictures and attached files are kept. **Videos are never saved**,
/// and their URLs are stripped from the saved copy: a video URL is a bearer
/// link, so it is not copied into a second store.
class OfflineLesson {
  final String id;
  final DateTime savedAt;
  final String subjectId;
  final String subjectTitleAr;
  final String? subjectTitleEn;
  final Lesson lesson;
  final List<LessonBlock> blocks;
  final LessonSummary? summary;

  /// Original URL -> path of the copy on this phone.
  final Map<String, String> media;

  /// Pictures or files that could not be stored (too large, unreachable).
  final int mediaSkipped;
  final bool hasVideo;

  const OfflineLesson({
    required this.id,
    required this.savedAt,
    required this.subjectId,
    required this.subjectTitleAr,
    required this.lesson,
    required this.blocks,
    this.subjectTitleEn,
    this.summary,
    this.media = const {},
    this.mediaSkipped = 0,
    this.hasVideo = false,
  });

  String subjectTitle(String lang) =>
      lang == 'ar' ? subjectTitleAr : ((subjectTitleEn ?? '').isNotEmpty ? subjectTitleEn! : subjectTitleAr);

  /// The blocks as the reader should show them: a saved picture or file points
  /// at its copy on this phone instead of the network.
  List<LessonBlock> get readerBlocks => [
        for (final b in blocks)
          (b.url != null && media.containsKey(b.url)) ? b.copyWithUrl(media[b.url]) : b,
      ];

  Map<String, dynamic> toJson() => {
        'id': id,
        'saved_at': savedAt.toIso8601String(),
        'subject_id': subjectId,
        'subject_title_ar': subjectTitleAr,
        'subject_title_en': subjectTitleEn,
        'lesson': lesson.toJson(),
        'blocks': [for (final b in blocks) b.toJson()],
        'summary': summary?.toJson(),
        'media': media,
        'media_skipped': mediaSkipped,
        'has_video': hasVideo,
      };

  factory OfflineLesson.fromJson(Map<String, dynamic> json) => OfflineLesson(
        id: json['id'] as String? ?? '',
        savedAt: DateTime.tryParse(json['saved_at'] as String? ?? '') ?? DateTime.fromMillisecondsSinceEpoch(0),
        subjectId: json['subject_id'] as String? ?? '',
        subjectTitleAr: json['subject_title_ar'] as String? ?? '',
        subjectTitleEn: json['subject_title_en'] as String?,
        lesson: Lesson.fromJson(Map<String, dynamic>.from(json['lesson'] as Map)),
        blocks: [
          for (final b in (json['blocks'] as List? ?? const []))
            LessonBlock.fromJson(Map<String, dynamic>.from(b as Map)),
        ],
        summary: json['summary'] is Map
            ? LessonSummary.fromJson(Map<String, dynamic>.from(json['summary'] as Map))
            : null,
        media: Map<String, String>.from(json['media'] as Map? ?? const {}),
        mediaSkipped: json['media_skipped'] as int? ?? 0,
        hasVideo: json['has_video'] as bool? ?? false,
      );
}

/// Picture and file URLs worth keeping. Videos are left out on purpose.
List<String> collectMediaUrls(List<LessonBlock> blocks) {
  final urls = <String>{};
  for (final b in blocks) {
    final url = b.url?.trim() ?? '';
    if (!b.isPublished || (b.type != 'image' && b.type != 'file')) continue;
    if (url.startsWith('http://') || url.startsWith('https://')) urls.add(url);
  }
  return urls.toList();
}

/// Builds the entry to store. Pure, so the rules are testable without a phone:
/// unpublished blocks are dropped, every video URL is removed, and only an
/// APPROVED summary is kept.
OfflineLesson buildOfflineLesson({
  required Lesson lesson,
  required List<LessonBlock> blocks,
  required String subjectTitleAr,
  String? subjectTitleEn,
  LessonSummary? summary,
  Map<String, String> media = const {},
  int mediaSkipped = 0,
  DateTime? now,
}) {
  final published = blocks.where((b) => b.isPublished).toList();
  return OfflineLesson(
    id: lesson.id,
    savedAt: now ?? DateTime.now(),
    subjectId: lesson.subjectId,
    subjectTitleAr: subjectTitleAr,
    subjectTitleEn: subjectTitleEn,
    lesson: lesson.withoutVideo(),
    blocks: [for (final b in published) b.type == 'video' ? b.copyWithUrl(null) : b],
    summary: (summary != null && summary.isApproved) ? summary : null,
    media: media,
    mediaSkipped: mediaSkipped,
    hasVideo: published.any((b) => b.type == 'video') || (lesson.videoUrl ?? '').trim().isNotEmpty,
  );
}

/// Storage for saved lessons: entries in a Hive box (as JSON strings), media
/// files under the app's documents directory.
class OfflineLessonsStore {
  static const boxName = 'offline_lessons';

  /// Skip any single file larger than this.
  static const maxFileBytes = 25 * 1024 * 1024;

  static Box? get _box => Hive.isBoxOpen(boxName) ? Hive.box(boxName) : null;

  static List<OfflineLesson> list() {
    final box = _box;
    if (box == null) return const [];
    final out = <OfflineLesson>[];
    for (final raw in box.values) {
      try {
        out.add(OfflineLesson.fromJson(Map<String, dynamic>.from(jsonDecode(raw as String) as Map)));
      } catch (_) {
        // A corrupt entry must not hide the others.
      }
    }
    out.sort((a, b) => b.savedAt.compareTo(a.savedAt));
    return out;
  }

  static OfflineLesson? get(String id) {
    final raw = _box?.get(id);
    if (raw is! String) return null;
    try {
      return OfflineLesson.fromJson(Map<String, dynamic>.from(jsonDecode(raw) as Map));
    } catch (_) {
      return null;
    }
  }

  static Future<Directory> _mediaDir(String lessonId) async {
    final root = await getApplicationDocumentsDirectory();
    return Directory('${root.path}/offline_media/$lessonId');
  }

  static String _extension(String url) {
    final path = Uri.tryParse(url)?.path ?? '';
    final dot = path.lastIndexOf('.');
    final ext = dot == -1 ? '' : path.substring(dot).toLowerCase();
    return RegExp(r'^\.[a-z0-9]{1,5}$').hasMatch(ext) ? ext : '';
  }

  /// Downloads each URL into the lesson's folder. Never throws: a file that
  /// cannot be fetched is counted as skipped and the lesson is still saved.
  static Future<({Map<String, String> stored, int skipped})> _download(String lessonId, List<String> urls) async {
    final stored = <String, String>{};
    var skipped = 0;
    if (urls.isEmpty) return (stored: stored, skipped: 0);

    final client = HttpClient()..connectionTimeout = const Duration(seconds: 20);
    try {
      final dir = await _mediaDir(lessonId);
      if (await dir.exists()) await dir.delete(recursive: true);
      await dir.create(recursive: true);

      for (var i = 0; i < urls.length; i++) {
        final url = urls[i];
        File? file;
        try {
          final request = await client.getUrl(Uri.parse(url));
          final response = await request.close().timeout(const Duration(seconds: 30));
          if (response.statusCode != 200 || response.contentLength > maxFileBytes) {
            await response.drain<void>();
            throw const FormatException('not saved');
          }
          file = File('${dir.path}/$i${_extension(url)}');
          final sink = file.openWrite();
          var written = 0;
          await for (final chunk in response.timeout(const Duration(seconds: 60))) {
            written += chunk.length;
            if (written > maxFileBytes) {
              await sink.close();
              throw const FormatException('too large');
            }
            sink.add(chunk);
          }
          await sink.close();
          stored[url] = file.path;
        } catch (_) {
          skipped += 1;
          try {
            if (file != null && await file.exists()) await file.delete();
          } catch (_) {}
        }
      }
    } catch (_) {
      // No storage available: keep the text, count every file as skipped.
      skipped = urls.length - stored.length;
    } finally {
      client.close(force: true);
    }
    return (stored: stored, skipped: skipped);
  }

  static Future<OfflineLesson> save({
    required Lesson lesson,
    required List<LessonBlock> blocks,
    required String subjectTitleAr,
    String? subjectTitleEn,
    LessonSummary? summary,
  }) async {
    final box = _box;
    if (box == null) throw StateError('offline box is not open');
    final media = await _download(lesson.id, collectMediaUrls(blocks));
    final entry = buildOfflineLesson(
      lesson: lesson,
      blocks: blocks,
      subjectTitleAr: subjectTitleAr,
      subjectTitleEn: subjectTitleEn,
      summary: summary,
      media: media.stored,
      mediaSkipped: media.skipped,
    );
    await box.put(entry.id, jsonEncode(entry.toJson()));
    return entry;
  }

  static Future<void> remove(String id) async {
    await _box?.delete(id);
    try {
      final dir = await _mediaDir(id);
      if (await dir.exists()) await dir.delete(recursive: true);
    } catch (_) {}
  }

  /// Called on sign-out, so one account's lessons do not stay on the phone for
  /// the next person. Best effort: sign-out must never fail because of it.
  static Future<void> clear() async {
    try {
      await _box?.clear();
      final root = await getApplicationDocumentsDirectory();
      final dir = Directory('${root.path}/offline_media');
      if (await dir.exists()) await dir.delete(recursive: true);
    } catch (_) {}
  }
}

/// The saved lessons, newest first. Screens watch this; every change goes
/// through the notifier so the list, the lesson's save button and the drawer
/// stay in step.
class OfflineLessonsNotifier extends StateNotifier<List<OfflineLesson>> {
  OfflineLessonsNotifier() : super(OfflineLessonsStore.list());

  void reload() => state = OfflineLessonsStore.list();

  Future<OfflineLesson> save({
    required Lesson lesson,
    required List<LessonBlock> blocks,
    required String subjectTitleAr,
    String? subjectTitleEn,
    LessonSummary? summary,
  }) async {
    final entry = await OfflineLessonsStore.save(
      lesson: lesson,
      blocks: blocks,
      subjectTitleAr: subjectTitleAr,
      subjectTitleEn: subjectTitleEn,
      summary: summary,
    );
    reload();
    return entry;
  }

  Future<void> remove(String id) async {
    await OfflineLessonsStore.remove(id);
    reload();
  }

  Future<void> clear() async {
    // Empty the list first: the UI must stop showing them even if deleting
    // the files takes a while.
    state = const [];
    await OfflineLessonsStore.clear();
  }
}

final offlineLessonsProvider =
    StateNotifierProvider<OfflineLessonsNotifier, List<OfflineLesson>>((ref) => OfflineLessonsNotifier());
