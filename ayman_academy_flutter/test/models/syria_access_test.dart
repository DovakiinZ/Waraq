import 'package:flutter_test/flutter_test.dart';

import 'package:ayman_academy_app/shared/curriculum.dart';
import 'package:ayman_academy_app/shared/models/lesson.dart';
import 'package:ayman_academy_app/shared/models/lesson_block.dart';
import 'package:ayman_academy_app/shared/models/lesson_summary.dart';
import 'package:ayman_academy_app/shared/models/subject.dart';
import 'package:ayman_academy_app/shared/services/offline_lessons.dart';
import 'package:ayman_academy_app/shared/services/share_course.dart';

/// Pure rules behind the "Syria access" features: curriculum tags, offline
/// lessons and share links. No widgets, no Hive, no network.
LessonBlock block(String id, String type, {String? url, bool published = true, String? ar}) =>
    LessonBlock(id: id, lessonId: 'L', type: type, url: url, isPublished: published, contentAr: ar);

const lesson = Lesson(
  id: 'L',
  subjectId: 'S',
  titleAr: 'الكسور',
  titleEn: 'Fractions',
  videoUrl: 'https://youtu.be/abc',
  isPublished: true,
  isFreePreview: true,
  durationMinutes: 12,
);

LessonSummary summary(String status) => LessonSummary(
      id: 'sum',
      lessonId: 'L',
      status: status,
      summaryAr: 'ملخّص',
      keyPointsAr: const ['نقطة'],
      slidesAr: const [LessonSummarySlide(title: 'شريحة', bullets: ['أ', 'ب'])],
    );

void main() {
  group('curriculum', () {
    test('every grade from kindergarten to 12 is listed once, in order', () {
      expect(kAllGrades.map((g) => g.$1).toList(), [for (var i = 0; i <= 12; i++) i]);
    });

    test('subject keys are unique', () {
      final keys = kSchoolSubjects.map((s) => s.$1).toList();
      expect(keys.toSet().length, keys.length);
    });

    // The database CHECK constraint (migration 119) and the web's
    // SCHOOL_SUBJECTS repeat this list. A key added here alone is rejected by
    // the database on save.
    test('subject keys match migration 119', () {
      expect(kSchoolSubjects.map((s) => s.$1).toList(), [
        'math', 'arabic', 'english', 'french', 'science', 'physics', 'chemistry', 'biology',
        'social', 'history', 'geography', 'religion', 'civics', 'philosophy', 'informatics', 'other',
      ]);
    });

    test('labels follow the language and are null for no tag', () {
      expect(gradeLabel(7, 'ar'), 'الصف السابع');
      expect(gradeLabel(7, 'en'), '7th Grade');
      expect(gradeLabel(null, 'ar'), isNull);
      expect(gradeLabel(99, 'ar'), isNull);
      expect(schoolSubjectLabel('physics', 'ar'), 'الفيزياء');
      expect(schoolSubjectLabel('physics', 'en'), 'Physics');
      expect(schoolSubjectLabel('', 'ar'), isNull);
      expect(schoolSubjectLabel('unknown', 'ar'), isNull);
    });

    test('an untagged course never matches a specific filter', () {
      expect(matchesCurriculum(grade: null, subjectKey: null), isTrue);
      expect(matchesCurriculum(grade: null, subjectKey: null, filterGrade: 7), isFalse);
      expect(matchesCurriculum(grade: 7, subjectKey: 'math', filterGrade: 7), isTrue);
      expect(matchesCurriculum(grade: 7, subjectKey: 'math', filterGrade: 7, filterSubject: 'physics'), isFalse);
      expect(matchesCurriculum(grade: 8, subjectKey: 'math', filterSubject: 'math'), isTrue);
    });

    test('Subject parses the tags, and falls back to Arabic units', () {
      final s = Subject.fromJson({
        'id': 's', 'title_ar': 'رياضيات', 'grade': 8, 'subject_key': 'math',
        'textbook_units_ar': 'الوحدة الثالثة', 'textbook_units_en': null,
      });
      expect(s.grade, 8);
      expect(s.subjectKey, 'math');
      expect(s.textbookUnits('ar'), 'الوحدة الثالثة');
      expect(s.textbookUnits('en'), 'الوحدة الثالثة');
      expect(Subject.fromJson({'id': 's', 'title_ar': 'x'}).textbookUnits('ar'), '');
    });
  });

  group('offline lessons', () {
    final blocks = [
      block('1', 'rich_text', ar: 'نص'),
      block('2', 'image', url: 'https://cdn.example/a.png'),
      block('3', 'file', url: 'https://cdn.example/sheet.pdf'),
      block('4', 'video', url: 'https://youtu.be/xyz'),
      block('5', 'image', url: 'https://cdn.example/hidden.png', published: false),
      block('6', 'image', url: 'https://cdn.example/a.png'),
      block('7', 'link', url: 'https://example.com'),
    ];

    test('only published pictures and files are collected, once each', () {
      expect(collectMediaUrls(blocks), ['https://cdn.example/a.png', 'https://cdn.example/sheet.pdf']);
    });

    test('the saved copy carries no video URL anywhere', () {
      final entry = buildOfflineLesson(lesson: lesson, blocks: blocks, subjectTitleAr: 'رياضيات');
      expect(entry.lesson.videoUrl, isNull);
      expect(entry.blocks.where((b) => b.type == 'video').single.url, isNull);
      expect(entry.hasVideo, isTrue);
      // …and it survives a round trip through storage.
      final restored = OfflineLesson.fromJson(entry.toJson());
      expect(restored.lesson.videoUrl, isNull);
      expect(restored.toJson().toString().contains('youtu.be'), isFalse);
    });

    test('unpublished blocks are not saved', () {
      final entry = buildOfflineLesson(lesson: lesson, blocks: blocks, subjectTitleAr: 'رياضيات');
      expect(entry.blocks.map((b) => b.id), ['1', '2', '3', '4', '6', '7']);
    });

    test('only an approved summary is kept', () {
      expect(buildOfflineLesson(lesson: lesson, blocks: blocks, subjectTitleAr: '', summary: summary('draft')).summary, isNull);
      expect(buildOfflineLesson(lesson: lesson, blocks: blocks, subjectTitleAr: '', summary: summary('approved')).summary, isNotNull);
    });

    test('an entry round-trips through JSON', () {
      final entry = buildOfflineLesson(
        lesson: lesson,
        blocks: blocks,
        subjectTitleAr: 'رياضيات',
        subjectTitleEn: 'Mathematics',
        summary: summary('approved'),
        media: const {'https://cdn.example/a.png': '/data/offline_media/L/0.png'},
        mediaSkipped: 1,
        now: DateTime.utc(2026, 12, 5),
      );
      final back = OfflineLesson.fromJson(entry.toJson());
      expect(back.id, 'L');
      expect(back.savedAt, DateTime.utc(2026, 12, 5));
      expect(back.lesson.title('en'), 'Fractions');
      expect(back.lesson.isFreePreview, isTrue);
      expect(back.subjectTitle('en'), 'Mathematics');
      expect(back.subjectTitle('ar'), 'رياضيات');
      expect(back.blocks.length, entry.blocks.length);
      expect(back.blocks.first.content('ar'), 'نص');
      expect(back.summary!.keyPoints('ar'), ['نقطة']);
      expect(back.summary!.slides('ar').single.bullets, ['أ', 'ب']);
      expect(back.mediaSkipped, 1);
    });

    test('the reader points saved media at the phone and leaves the rest alone', () {
      final entry = buildOfflineLesson(
        lesson: lesson,
        blocks: blocks,
        subjectTitleAr: '',
        media: const {'https://cdn.example/a.png': '/local/0.png'},
      );
      final reader = {for (final b in entry.readerBlocks) b.id: b.url};
      expect(reader['2'], '/local/0.png');
      expect(reader['6'], '/local/0.png');
      // The PDF was not stored, so it keeps its network URL.
      expect(reader['3'], 'https://cdn.example/sheet.pdf');
      expect(reader['7'], 'https://example.com');
      // The stored entry itself is unchanged.
      expect(entry.blocks[1].url, 'https://cdn.example/a.png');
    });

    test('subject title falls back to Arabic when English is empty', () {
      final entry = buildOfflineLesson(lesson: lesson, blocks: const [], subjectTitleAr: 'علوم', subjectTitleEn: '');
      expect(entry.subjectTitle('en'), 'علوم');
    });
  });

  group('share link', () {
    test('points at the public course page', () {
      expect(courseShareUrl('abc'), 'https://www.waraq.academy/course/abc');
    });

    test('text carries the title, the brand line and the link', () {
      expect(
        courseShareText(title: 'رياضيات', subjectId: 'abc', arabic: true),
        'رياضيات\nعلى ورق أكاديمي\nhttps://www.waraq.academy/course/abc',
      );
      expect(courseShareText(title: 'Math', subjectId: 'abc', arabic: false), contains('on Waraq Academy'));
    });
  });
}
