import 'package:share_plus/share_plus.dart';

import 'package:ayman_academy_app/core/env.dart';

/// The public page of a course on the website. Chat apps unfurl it into a
/// card with the title, teacher and price (the web's `api/course-preview.ts`).
String courseShareUrl(String subjectId) {
  final base = Env.webAppUrl.endsWith('/') ? Env.webAppUrl.substring(0, Env.webAppUrl.length - 1) : Env.webAppUrl;
  return '$base/course/$subjectId';
}

/// The text handed to the share sheet. Pure, so it is testable.
String courseShareText({required String title, required String subjectId, required bool arabic}) =>
    '$title\n${arabic ? 'على ورق أكاديمي' : 'on Waraq Academy'}\n${courseShareUrl(subjectId)}';

/// Opens the phone's share sheet (WhatsApp, Telegram, …) for a course.
Future<void> shareCourse({required String title, required String subjectId, required bool arabic}) async {
  await SharePlus.instance.share(
    ShareParams(text: courseShareText(title: title, subjectId: subjectId, arabic: arabic), subject: title),
  );
}
