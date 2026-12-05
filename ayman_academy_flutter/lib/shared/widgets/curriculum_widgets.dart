import 'package:flutter/material.dart';

import 'package:ayman_academy_app/brand/widgets/arcade.dart';
import 'package:ayman_academy_app/shared/curriculum.dart';
import 'package:ayman_academy_app/shared/models/subject.dart';

/// Grade, school subject and textbook-unit chips for a course. Renders nothing
/// for an untagged course.
class CurriculumChips extends StatelessWidget {
  final Subject subject;
  final String lang;

  const CurriculumChips({super.key, required this.subject, required this.lang});

  @override
  Widget build(BuildContext context) {
    final labels = [
      gradeLabel(subject.grade, lang),
      schoolSubjectLabel(subject.subjectKey, lang),
      subject.textbookUnits(lang).trim().isEmpty ? null : subject.textbookUnits(lang).trim(),
    ].whereType<String>().toList();
    if (labels.isEmpty) return const SizedBox.shrink();
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: [for (final label in labels) ArcadeChip(label: label)],
    );
  }
}

/// Two dropdowns, grade and school subject, offering only values that some
/// course in [subjects] actually has. Renders nothing while no course is
/// tagged, so an empty catalogue never shows filters that can only return
/// nothing.
class CurriculumFilterBar extends StatelessWidget {
  final List<Subject> subjects;
  final String lang;
  final int? grade;
  final String? subjectKey;
  final ValueChanged<int?> onGrade;
  final ValueChanged<String?> onSubject;

  const CurriculumFilterBar({
    super.key,
    required this.subjects,
    required this.lang,
    required this.grade,
    required this.subjectKey,
    required this.onGrade,
    required this.onSubject,
  });

  @override
  Widget build(BuildContext context) {
    final ar = lang == 'ar';
    final grades = kAllGrades.where((g) => subjects.any((s) => s.grade == g.$1)).toList();
    final keys = kSchoolSubjects.where((k) => subjects.any((s) => s.subjectKey == k.$1)).toList();
    if (grades.isEmpty && keys.isEmpty) return const SizedBox.shrink();

    InputDecoration deco(String label) => InputDecoration(
          labelText: label,
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
          border: const OutlineInputBorder(borderRadius: BorderRadius.zero),
        );

    return Row(
      children: [
        if (grades.isNotEmpty)
          Expanded(
            child: DropdownButtonFormField<int?>(
              key: const Key('curriculum_filter_grade'),
              value: grade,
              isExpanded: true,
              decoration: deco(ar ? 'الصف' : 'Grade'),
              items: [
                DropdownMenuItem<int?>(value: null, child: Text(ar ? 'كل الصفوف' : 'All grades')),
                for (final g in grades) DropdownMenuItem<int?>(value: g.$1, child: Text(ar ? g.$2 : g.$3)),
              ],
              onChanged: onGrade,
            ),
          ),
        if (grades.isNotEmpty && keys.isNotEmpty) const SizedBox(width: 10),
        if (keys.isNotEmpty)
          Expanded(
            child: DropdownButtonFormField<String?>(
              key: const Key('curriculum_filter_subject'),
              value: subjectKey,
              isExpanded: true,
              decoration: deco(ar ? 'المادة' : 'Subject'),
              items: [
                DropdownMenuItem<String?>(value: null, child: Text(ar ? 'كل الموادّ' : 'All subjects')),
                for (final k in keys) DropdownMenuItem<String?>(value: k.$1, child: Text(ar ? k.$2 : k.$3)),
              ],
              onChanged: onSubject,
            ),
          ),
      ],
    );
  }
}
