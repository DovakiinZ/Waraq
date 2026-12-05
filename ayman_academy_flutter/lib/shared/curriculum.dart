import 'package:ayman_academy_app/shared/student_stages.dart';

/// Curriculum tags on a course: school grade, school subject, textbook units.
///
/// Columns `subjects.grade`, `subjects.subject_key`, `subjects.textbook_units_*`
/// (migration 119). Mirrors `src/lib/curriculum.ts` on the web — change both
/// together. `subject_key` is a fixed vocabulary and the database has a CHECK
/// constraint repeating it, so a key added here must be added there first.
const kSchoolSubjects = <(String, String, String)>[
  ('math', 'الرياضيات', 'Mathematics'),
  ('arabic', 'اللغة العربية', 'Arabic'),
  ('english', 'اللغة الإنجليزية', 'English'),
  ('french', 'اللغة الفرنسية', 'French'),
  ('science', 'العلوم', 'Science'),
  ('physics', 'الفيزياء', 'Physics'),
  ('chemistry', 'الكيمياء', 'Chemistry'),
  ('biology', 'علم الأحياء', 'Biology'),
  ('social', 'الدراسات الاجتماعية', 'Social studies'),
  ('history', 'التاريخ', 'History'),
  ('geography', 'الجغرافيا', 'Geography'),
  ('religion', 'التربية الدينية', 'Religious education'),
  ('civics', 'التربية الوطنية', 'Civics'),
  ('philosophy', 'الفلسفة', 'Philosophy'),
  ('informatics', 'المعلوماتية', 'Informatics'),
  ('other', 'مادة أخرى', 'Other'),
];

/// Every grade, kindergarten (0) to 12, in order.
final List<(int, String, String)> kAllGrades = [
  for (final list in kGradeOptions.values) ...list,
]..sort((a, b) => a.$1.compareTo(b.$1));

/// The grade's label in [lang], or null when the course has no grade.
String? gradeLabel(int? grade, String lang) {
  if (grade == null) return null;
  for (final g in kAllGrades) {
    if (g.$1 == grade) return lang == 'ar' ? g.$2 : g.$3;
  }
  return null;
}

/// The school subject's label in [lang], or null for an unknown or empty key.
String? schoolSubjectLabel(String? key, String lang) {
  if (key == null || key.isEmpty) return null;
  for (final s in kSchoolSubjects) {
    if (s.$1 == key) return lang == 'ar' ? s.$2 : s.$3;
  }
  return null;
}

/// A course with no tag never matches a specific grade or subject filter.
bool matchesCurriculum({int? grade, String? subjectKey, int? filterGrade, String? filterSubject}) {
  if (filterGrade != null && grade != filterGrade) return false;
  if (filterSubject != null && subjectKey != filterSubject) return false;
  return true;
}
