import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hive_flutter/hive_flutter.dart';

import 'package:ayman_academy_app/features/student/lessons/screens/saved_lessons_screen.dart';
import 'package:ayman_academy_app/shared/models/lesson.dart';
import 'package:ayman_academy_app/shared/models/lesson_block.dart';
import 'package:ayman_academy_app/shared/models/lesson_summary.dart';
import 'package:ayman_academy_app/shared/models/subject.dart';
import 'package:ayman_academy_app/shared/providers/low_data_provider.dart';
import 'package:ayman_academy_app/shared/services/offline_lessons.dart';
import 'package:ayman_academy_app/shared/widgets/curriculum_widgets.dart';
import 'package:ayman_academy_app/shared/widgets/lesson_block_renderer.dart';

import '../support/harness.dart';

OfflineLesson savedLesson() => buildOfflineLesson(
      lesson: const Lesson(id: 'L1', subjectId: 'S', titleAr: 'الكسور', titleEn: 'Fractions', isPublished: true),
      blocks: const [
        LessonBlock(id: 'b1', lessonId: 'L1', type: 'rich_text', contentAr: 'الكسر جزء من كلّ.'),
        LessonBlock(id: 'b2', lessonId: 'L1', type: 'video', url: 'https://youtu.be/abcdefghijk'),
        LessonBlock(id: 'b3', lessonId: 'L1', type: 'tip', contentAr: 'وحّد المقامات أولاً.'),
      ],
      subjectTitleAr: 'الرياضيات',
      subjectTitleEn: 'Mathematics',
      summary: const LessonSummary(id: 's', lessonId: 'L1', status: 'approved', summaryAr: 'ملخّص الدرس.', keyPointsAr: ['نقطة أولى']),
      now: DateTime.utc(2026, 12, 5),
    );

Subject tagged(String id, int? grade, String? key) =>
    Subject(id: id, titleAr: 'مادة $id', grade: grade, subjectKey: key);

void main() {
  setUpAll(initTestHive);
  setUp(() async {
    await resetSettings();
    await Hive.box(OfflineLessonsStore.boxName).clear();
  });

  group('SavedLessonsScreen', () {
    testWidgets('empty state explains how to save', (tester) async {
      await pumpScreen(tester, const SavedLessonsScreen(), overrides: onlineOverrides);
      await tester.pumpAndSettle();
      expect(find.text('لا دروس محفوظة بعد'), findsOneWidget);
      expect(find.text('إلى موادّي'), findsOneWidget);
    });

    testWidgets('lists a saved lesson with its course', (tester) async {
      final entry = savedLesson();
      await Hive.box(OfflineLessonsStore.boxName).put(entry.id, jsonEncode(entry.toJson()));
      await pumpScreen(tester, const SavedLessonsScreen(), overrides: onlineOverrides);
      await tester.pumpAndSettle();
      expect(find.text('الكسور'), findsOneWidget);
      expect(find.text('الرياضيات'), findsOneWidget);
      expect(find.byKey(const Key('saved_lesson_remove_L1')), findsOneWidget);
    });

    testWidgets('a corrupt entry does not hide the good ones', (tester) async {
      final entry = savedLesson();
      await Hive.box(OfflineLessonsStore.boxName).put('bad', '{not json');
      await Hive.box(OfflineLessonsStore.boxName).put(entry.id, jsonEncode(entry.toJson()));
      await pumpScreen(tester, const SavedLessonsScreen(), overrides: onlineOverrides);
      await tester.pumpAndSettle();
      expect(find.text('الكسور'), findsOneWidget);
    });
  });

  group('SavedLessonScreen', () {
    testWidgets('renders the summary, the text and a note where the video was', (tester) async {
      final entry = savedLesson();
      await Hive.box(OfflineLessonsStore.boxName).put(entry.id, jsonEncode(entry.toJson()));
      await pumpScreen(tester, const SavedLessonScreen(lessonId: 'L1'), overrides: onlineOverrides);
      await tester.pumpAndSettle();
      expect(find.text('الملخص الذكي'), findsOneWidget);
      expect(find.text('نقطة أولى'), findsOneWidget);
      expect(find.text('الكسر جزء من كلّ.'), findsOneWidget);
      expect(find.text('الفيديو غير محفوظ. يحتاج إلى اتصال بالإنترنت.'), findsOneWidget);
      // The slide viewer reads from the network, so it is not offered here.
      expect(find.text('عرض كشرائح'), findsNothing);
    });

    testWidgets('says so when the lesson is not on this phone', (tester) async {
      await pumpScreen(tester, const SavedLessonScreen(lessonId: 'nope'), overrides: onlineOverrides);
      await tester.pumpAndSettle();
      expect(find.text('هذا الدرس غير محفوظ على هذا الهاتف'), findsOneWidget);
    });
  });

  group('low-data mode', () {
    const picture = LessonBlock(id: 'p', lessonId: 'L', type: 'image', url: 'https://cdn.example/a.png');

    testWidgets('off: no gate', (tester) async {
      await pumpScreen(tester, const Scaffold(body: LessonBlockRenderer(block: picture)), overrides: onlineOverrides);
      expect(find.byKey(const Key('media_gate')), findsNothing);
    });

    testWidgets('on: a picture waits for a tap, then loads', (tester) async {
      final container = await pumpScreen(tester, const Scaffold(body: LessonBlockRenderer(block: picture)), overrides: onlineOverrides);
      container.read(lowDataProvider.notifier).set(true);
      await tester.pump();
      expect(find.text('اضغط لتحميل الصورة'), findsOneWidget);
      await tester.tap(find.byKey(const Key('media_gate')));
      await tester.pump();
      expect(find.byKey(const Key('media_gate')), findsNothing);
    });

    testWidgets('on: a video preview is gated too', (tester) async {
      const video = LessonBlock(id: 'v', lessonId: 'L', type: 'video', url: 'https://youtu.be/abcdefghijk');
      final container = await pumpScreen(tester, const Scaffold(body: LessonBlockRenderer(block: video)), overrides: onlineOverrides);
      container.read(lowDataProvider.notifier).set(true);
      await tester.pump();
      expect(find.text('اضغط لتحميل الفيديو'), findsOneWidget);
    });

    testWidgets('a picture already on the phone is never gated', (tester) async {
      const local = LessonBlock(id: 'p', lessonId: 'L', type: 'image', url: '/data/offline_media/L/0.png');
      final container = await pumpScreen(tester, const Scaffold(body: LessonBlockRenderer(block: local)), overrides: onlineOverrides);
      container.read(lowDataProvider.notifier).set(true);
      await tester.pump();
      expect(find.byKey(const Key('media_gate')), findsNothing);
    });

    test('the choice is remembered', () {
      LowDataNotifier().set(true);
      expect(LowDataNotifier().state, isTrue);
    });
  });

  group('CurriculumFilterBar', () {
    Widget bar(List<Subject> subjects) => Scaffold(
          body: CurriculumFilterBar(
            subjects: subjects,
            lang: 'ar',
            grade: null,
            subjectKey: null,
            onGrade: (_) {},
            onSubject: (_) {},
          ),
        );

    testWidgets('hidden while no course is tagged', (tester) async {
      await pumpScreen(tester, bar([tagged('a', null, null)]), overrides: onlineOverrides);
      expect(find.byKey(const Key('curriculum_filter_grade')), findsNothing);
      expect(find.byKey(const Key('curriculum_filter_subject')), findsNothing);
    });

    testWidgets('offers only the grades and subjects present', (tester) async {
      await pumpScreen(
        tester,
        bar([tagged('a', 7, 'math'), tagged('b', 10, null), tagged('c', null, null)]),
        overrides: onlineOverrides,
      );
      await tester.tap(find.byKey(const Key('curriculum_filter_grade')));
      await tester.pumpAndSettle();
      expect(find.text('الصف السابع'), findsWidgets);
      expect(find.text('الصف العاشر'), findsWidgets);
      expect(find.text('الصف الثامن'), findsNothing);
    });
  });

  group('CurriculumChips', () {
    testWidgets('shows grade, subject and units', (tester) async {
      await pumpScreen(
        tester,
        Scaffold(
          body: CurriculumChips(
            subject: Subject(id: 's', titleAr: 'x', grade: 8, subjectKey: 'physics', textbookUnitsAr: 'الوحدة الثالثة'),
            lang: 'ar',
          ),
        ),
        overrides: onlineOverrides,
      );
      expect(find.text('الصف الثامن'), findsOneWidget);
      expect(find.text('الفيزياء'), findsOneWidget);
      expect(find.text('الوحدة الثالثة'), findsOneWidget);
    });
  });
}
