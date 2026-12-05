import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:ayman_academy_app/brand/widgets/arcade.dart';
import 'package:ayman_academy_app/core/router/routes.dart';
import 'package:ayman_academy_app/features/student/lessons/providers/lesson_provider.dart';
import 'package:ayman_academy_app/features/student/subjects/providers/subjects_provider.dart';
import 'package:ayman_academy_app/shared/models/lesson.dart';
import 'package:ayman_academy_app/shared/models/lesson_block.dart';
import 'package:ayman_academy_app/shared/models/lesson_summary.dart';
import 'package:ayman_academy_app/shared/models/subject.dart';
import 'package:ayman_academy_app/shared/providers/language_provider.dart';
import 'package:ayman_academy_app/shared/services/offline_lessons.dart';

/// The app-bar button that saves the open lesson for reading offline.
///
/// Hidden until the lesson's blocks have loaded and there is something to
/// save: a locked lesson comes back with zero blocks (migration 109), so it
/// can never be saved. Once saved, the same button opens the saved list.
class SaveOfflineButton extends ConsumerStatefulWidget {
  final Lesson? lesson;
  final List<LessonBlock>? blocks;

  const SaveOfflineButton({super.key, required this.lesson, required this.blocks});

  @override
  ConsumerState<SaveOfflineButton> createState() => _SaveOfflineButtonState();
}

class _SaveOfflineButtonState extends ConsumerState<SaveOfflineButton> {
  bool _saving = false;

  Future<void> _save(Lesson lesson, List<LessonBlock> blocks) async {
    final t = ref.read(languageProvider.notifier).t;
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _saving = true);
    try {
      // Both are optional extras: a failure must not stop the lesson saving.
      LessonSummary? summary;
      Subject? subject;
      try {
        summary = await ref.read(lessonSummaryProvider(lesson.id).future);
      } catch (_) {}
      try {
        subject = await ref.read(subjectDetailProvider(lesson.subjectId).future);
      } catch (_) {}
      final entry = await ref.read(offlineLessonsProvider.notifier).save(
            lesson: lesson,
            blocks: blocks,
            subjectTitleAr: subject?.titleAr ?? '',
            subjectTitleEn: subject?.titleEn,
            summary: summary,
          );
      final notes = <String>[
        t('تجده في «دروسي المحفوظة» حتى بلا إنترنت', 'Find it under “Saved lessons”, even with no internet'),
        if (entry.hasVideo) t('الفيديو لا يُحفظ', 'the video is not saved'),
        if (entry.mediaSkipped > 0)
          t('تعذّر حفظ ${entry.mediaSkipped} من المرفقات', '${entry.mediaSkipped} attachment(s) could not be saved'),
      ];
      messenger.showSnackBar(SnackBar(
        content: Text('${t('حُفظ الدرس على هذا الهاتف', 'Lesson saved on this phone')}\n${notes.join(' · ')}'),
      ));
    } catch (_) {
      messenger.showSnackBar(SnackBar(
        content: Text(t('تعذّر حفظ الدرس. قد تكون مساحة التخزين ممتلئة.', 'Could not save the lesson. Storage may be full.')),
      ));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = ref.read(languageProvider.notifier).t;
    final lesson = widget.lesson;
    final blocks = widget.blocks;
    if (lesson == null || blocks == null || blocks.isEmpty) return const SizedBox.shrink();

    final saved = ref.watch(offlineLessonsProvider).any((e) => e.id == lesson.id);
    if (_saving) {
      return const Padding(
        padding: EdgeInsets.symmetric(horizontal: 14),
        child: Center(child: SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))),
      );
    }
    if (saved) {
      return IconButton(
        key: const Key('lesson_saved_offline'),
        icon: Icon(Icons.download_done_rounded, color: context.arc.mid),
        tooltip: t('محفوظ. افتح دروسي المحفوظة', 'Saved. Open saved lessons'),
        onPressed: () => context.push(Routes.savedLessons),
      );
    }
    return IconButton(
      key: const Key('lesson_save_offline'),
      icon: const Icon(Icons.download_for_offline_outlined),
      tooltip: t('حفظ الدرس للقراءة بلا إنترنت', 'Save this lesson to read offline'),
      onPressed: () => _save(lesson, blocks),
    );
  }
}
