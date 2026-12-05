import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:ayman_academy_app/brand/widgets/arcade.dart';
import 'package:ayman_academy_app/shared/providers/language_provider.dart';
import 'package:ayman_academy_app/features/student/lessons/providers/lesson_provider.dart';
import 'package:ayman_academy_app/shared/models/lesson_summary.dart';

/// The AI summary as a student meets it, above the lesson body.
///
/// The web counterpart is `src/components/student/LessonSummaryCard.tsx`;
/// keep the copy and the approved-only rule in step.
///
/// Renders NOTHING unless an approved summary with content came back. RLS
/// already limits students to approved rows, but the status is re-checked so
/// a teacher opening the student view does not see their own draft here —
/// their preview lives in the lesson editor.
class LessonSummaryCard extends ConsumerWidget {
  final String lessonId;

  const LessonSummaryCard({super.key, required this.lessonId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final t = ref.read(languageProvider.notifier).t;
    final lang = ref.watch(languageProvider).languageCode;
    final async = ref.watch(lessonSummaryProvider(lessonId));

    final summary = async.valueOrNull;
    if (summary == null || !summary.isApproved || !summary.hasContent(lang)) {
      return const SizedBox.shrink();
    }

    return LessonSummaryView(
      summary: summary,
      lang: lang,
      title: t('الملخص الذكي', 'AI summary'),
      slidesLabel: t('عرض كشرائح', 'View as slides'),
      // The slides route is nested under the lesson route
      // (/student/subjects/subject/:sid/lesson/:lid/slides), so append to
      // wherever this lesson is mounted. A hard-coded path drifted from the
      // router once and 404'd for everyone.
      onSlides: () => context.push('${GoRouterState.of(context).uri.path}/slides'),
    );
  }
}

/// The summary itself, with no data fetching: used by [LessonSummaryCard]
/// online and by the saved-lesson reader offline. The slides button appears
/// only when [onSlides] is given — the slide screen reads from the network.
class LessonSummaryView extends StatelessWidget {
  final LessonSummary summary;
  final String lang;
  final String title;
  final String? slidesLabel;
  final VoidCallback? onSlides;

  const LessonSummaryView({
    super.key,
    required this.summary,
    required this.lang,
    required this.title,
    this.slidesLabel,
    this.onSlides,
  });

  @override
  Widget build(BuildContext context) {
    final arc = context.arc;
    final rtl = summary.isRtlFor(lang);
    final keyPoints = summary.keyPoints(lang);
    final paragraphs = summary.paragraphs(lang);
    final slides = summary.slides(lang);

    return Directionality(
      textDirection: rtl ? TextDirection.rtl : TextDirection.ltr,
      child: Padding(
        padding: const EdgeInsets.only(bottom: 16),
        child: ArcadeCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.auto_awesome, size: 18, color: arc.mid),
                  const SizedBox(width: 8),
                  Text(
                    title,
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: arc.ink),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              for (final point in keyPoints)
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('• ', style: TextStyle(color: arc.mid, fontWeight: FontWeight.w700)),
                      Expanded(
                        child: Text(point,
                            style: TextStyle(fontSize: 14, height: 1.6, color: arc.ink)),
                      ),
                    ],
                  ),
                ),

              if (keyPoints.isNotEmpty && paragraphs.isNotEmpty) const SizedBox(height: 10),

              for (final para in paragraphs)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Text(para,
                      style: TextStyle(fontSize: 14, height: 1.7, color: arc.inkSoft)),
                ),

              if (slides.isNotEmpty && onSlides != null) ...[
                const SizedBox(height: 4),
                const PixelDivider(),
                const SizedBox(height: 12),
                ArcadeButton.nav(
                  label: slidesLabel ?? '',
                  icon: Icons.slideshow_outlined,
                  onPressed: onSlides,
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
