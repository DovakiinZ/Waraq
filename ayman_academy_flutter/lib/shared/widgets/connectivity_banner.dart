import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ayman_academy_app/brand/widgets/arcade.dart';
import 'package:ayman_academy_app/core/router/router.dart';
import 'package:ayman_academy_app/core/router/routes.dart';
import 'package:ayman_academy_app/core/theme/app_colors.dart';
import 'package:ayman_academy_app/features/auth/providers/auth_provider.dart';
import 'package:ayman_academy_app/shared/providers/connectivity_provider.dart';
import 'package:ayman_academy_app/shared/providers/language_provider.dart';

class ConnectivityBanner extends ConsumerWidget {
  const ConnectivityBanner({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isOnline = ref.watch(isOnlineProvider);
    // watch (not read) so the banner re-renders when the user flips AR/EN.
    ref.watch(languageProvider);
    final t = ref.read(languageProvider.notifier).t;

    if (isOnline) return const SizedBox.shrink();

    // This widget renders above the Navigator, so no Scaffold or SafeArea is
    // padding it. Consume the status-bar inset here.
    final topInset = MediaQuery.of(context).padding.top;

    // A signed-in student gets a way to the lessons that still work. The
    // banner sits above the Navigator, so it navigates through the router
    // itself rather than through `context`.
    final showSaved = ref.watch(authProvider).isStudent;

    return Container(
      width: double.infinity,
      padding: EdgeInsets.fromLTRB(16, topInset + 8, 16, 10),
      decoration: BoxDecoration(
        color: AppColors.error,
        // A hard rule under the banner, so it reads as a layer over the app
        // rather than as part of the screen below it.
        border: Border(bottom: BorderSide(color: context.arc.line, width: Arc.borderWidth)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(Icons.wifi_off_rounded, color: Colors.white, size: 16),
          const SizedBox(width: 8),
          Text(
            t('لا يوجد اتصال بالإنترنت', 'No internet connection'),
            style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700),
          ),
          if (showSaved) ...[
            const SizedBox(width: 12),
            InkWell(
              key: const Key('offline_banner_saved'),
              onTap: () {
                final router = ref.read(routerProvider);
                final path = router.routerDelegate.currentConfiguration.uri.path;
                if (!path.startsWith(Routes.savedLessons)) router.push(Routes.savedLessons);
              },
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                child: Text(
                  t('دروسي المحفوظة', 'Saved lessons'),
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    decoration: TextDecoration.underline,
                    decorationColor: Colors.white,
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
