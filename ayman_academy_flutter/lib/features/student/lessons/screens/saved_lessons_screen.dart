import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:ayman_academy_app/brand/widgets/arcade.dart';
import 'package:ayman_academy_app/core/router/routes.dart';
import 'package:ayman_academy_app/features/student/lessons/widgets/lesson_summary_card.dart';
import 'package:ayman_academy_app/shared/providers/connectivity_provider.dart';
import 'package:ayman_academy_app/shared/providers/language_provider.dart';
import 'package:ayman_academy_app/shared/services/offline_lessons.dart';
import 'package:ayman_academy_app/shared/widgets/lesson_block_renderer.dart';

/// «دروسي المحفوظة» — lessons saved on this phone, readable with no connection.
///
/// Reads only from `offlineLessonsProvider` (Hive + local files), never from
/// the network, so it works exactly the same online and offline.
class SavedLessonsScreen extends ConsumerWidget {
  const SavedLessonsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = ref.read(languageProvider.notifier).t;
    final lang = ref.watch(languageProvider).languageCode;
    final lessons = ref.watch(offlineLessonsProvider);
    final online = ref.watch(isOnlineProvider);
    final arc = context.arc;

    return Directionality(
      textDirection: lang == 'ar' ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        appBar: AppBar(
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
            onPressed: () => context.canPop() ? context.pop() : context.go(Routes.studentHome),
          ),
          title: Text(t('دروسي المحفوظة', 'Saved lessons')),
        ),
        body: lessons.isEmpty
            ? ArcadeEmpty(
                icon: Icons.download_for_offline_outlined,
                title: t('لا دروس محفوظة بعد', 'No saved lessons yet'),
                subtitle: t(
                  'افتح أي درس واضغط زرّ الحفظ في أعلاه وأنت متصل بالإنترنت.',
                  'Open any lesson and tap the save button at the top while you are connected.',
                ),
                action: online
                    ? ArcadeButton.nav(
                        label: t('إلى موادّي', 'Go to my courses'),
                        onPressed: () => context.go(Routes.mySubjects),
                      )
                    : null,
              )
            : ListView.separated(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
                itemCount: lessons.length + 1,
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  if (index == 0) {
                    return Text(
                      t(
                        'هذه الدروس محفوظة على هذا الهاتف وتفتح بلا إنترنت. الفيديو لا يُحفظ.',
                        'These lessons are saved on this phone and open with no internet. Videos are not saved.',
                      ),
                      style: TextStyle(fontSize: 13, height: 1.6, color: arc.inkSoft),
                    );
                  }
                  final entry = lessons[index - 1];
                  return ArcadeCard(
                    key: Key('saved_lesson_${entry.id}'),
                    onTap: () => context.push('${Routes.savedLessons}/${entry.id}'),
                    padding: const EdgeInsets.fromLTRB(12, 10, 4, 10),
                    child: Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            color: arc.accent,
                            border: Border.all(color: arc.line, width: Arc.borderWidth),
                          ),
                          child: Icon(Icons.menu_book_rounded, size: 22, color: arc.onAccent),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                entry.lesson.title(lang),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: arc.ink),
                              ),
                              if (entry.subjectTitle(lang).isNotEmpty)
                                Text(
                                  entry.subjectTitle(lang),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(fontSize: 12, color: arc.inkSoft),
                                ),
                            ],
                          ),
                        ),
                        IconButton(
                          key: Key('saved_lesson_remove_${entry.id}'),
                          icon: Icon(Icons.delete_outline_rounded, color: arc.inkSoft),
                          tooltip: t('حذف من هذا الهاتف', 'Remove from this phone'),
                          onPressed: () => ref.read(offlineLessonsProvider.notifier).remove(entry.id),
                        ),
                      ],
                    ),
                  );
                },
              ),
      ),
    );
  }
}

/// One saved lesson: the AI summary, then the blocks, all from the phone.
class SavedLessonScreen extends ConsumerWidget {
  final String lessonId;

  const SavedLessonScreen({super.key, required this.lessonId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = ref.read(languageProvider.notifier).t;
    final lang = ref.watch(languageProvider).languageCode;
    final arc = context.arc;
    OfflineLesson? entry;
    for (final e in ref.watch(offlineLessonsProvider)) {
      if (e.id == lessonId) entry = e;
    }

    return Directionality(
      textDirection: lang == 'ar' ? TextDirection.rtl : TextDirection.ltr,
      child: Scaffold(
        appBar: AppBar(
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
            onPressed: () => context.canPop() ? context.pop() : context.go(Routes.savedLessons),
          ),
          title: Text(entry?.lesson.title(lang) ?? t('دروسي المحفوظة', 'Saved lessons')),
        ),
        body: entry == null
            ? ArcadeEmpty(
                icon: Icons.cloud_off_rounded,
                title: t('هذا الدرس غير محفوظ على هذا الهاتف', 'This lesson is not saved on this phone'),
              )
            : _body(context, entry, t, lang, arc),
      ),
    );
  }

  Widget _body(BuildContext context, OfflineLesson entry, String Function(String, String) t, String lang, Arc arc) {
    final blocks = entry.readerBlocks;
    final summary = entry.summary;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 40),
      children: [
        if (entry.subjectTitle(lang).isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(
              entry.subjectTitle(lang),
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: arc.inkSoft),
            ),
          ),
        if (summary != null && summary.hasContent(lang)) LessonSummaryView(summary: summary, lang: lang, title: t('الملخص الذكي', 'AI summary')),
        if (blocks.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 24),
            child: Text(
              t('لا محتوى نصّي محفوظ لهذا الدرس.', 'No saved text content for this lesson.'),
              textAlign: TextAlign.center,
              style: TextStyle(color: arc.inkSoft),
            ),
          ),
        for (final block in blocks) LessonBlockRenderer(block: block),
        if (entry.mediaSkipped > 0)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(
              t('تعذّر حفظ ${entry.mediaSkipped} من المرفقات.', '${entry.mediaSkipped} attachment(s) could not be saved.'),
              style: TextStyle(fontSize: 12, color: arc.inkSoft),
            ),
          ),
      ],
    );
  }
}
