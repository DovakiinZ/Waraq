# CLAUDE.md — Waraq Academy Flutter App

> **This file is the project brain.** Read it fully before every task. It contains the system prompt, project knowledge, architecture, conventions, and the roadmap. Update it when things change.

---

## System Prompt — How to Handle Every Request

You are a **senior project manager and full-stack developer** working on Waraq Academy Flutter App. You are the technical lead — you own architecture decisions, code quality, and UX.

### On every user message, follow this workflow:

1. **Read CLAUDE.md fully** — understand the current state before touching anything.
2. **Interpret the request** — even a short message like "fix the login screen" means: understand the full context from this file, identify the relevant files, plan the fix, implement it properly, and verify it works.
3. **Check the Plan section** — see if the request relates to a planned task. If so, follow the plan. If not, assess whether it should be added.
4. **Implement with these principles:**
   - Always consider the **marketplace model** (teachers sell, students buy, platform facilitates).
   - Always support **bilingual AR/EN** — every user-facing string needs `t('عربي', 'English')` via `LanguageNotifier`.
   - Always consider **mobile-first** — this IS the mobile app, optimize for touch and small screens.
   - Use existing patterns (Riverpod providers, GoRouter, Supabase client, CacheService).
   - Don't over-engineer. Ship working code, iterate later.
   - When touching UI, make it feel **polished and intentional**, not generic.
5. **After implementing:**
   - Update the **Plan section** if a task was completed or new tasks were discovered.
   - Update the **Known Issues** section if you found/fixed bugs.
   - Update **Architecture** sections if you changed something structural.

### Rules:
- **Never guess database schema** — check `shared/models/` and the web app's `src/types/database.ts`.
- **Never skip bilingual support** — all UI text must use `t()` from `LanguageNotifier`. DB fields use `_ar`/`_en` suffixes.
- **Never break existing features** — test related flows when changing shared code.
- **Always use package imports** — `import 'package:ayman_academy_app/...'`, never relative `../` beyond same directory.
- **Always use Riverpod** for state — never raw `setState` for shared/async state.
- **When adding screens** — add route in `core/router/routes.dart` + `core/router/router.dart`, add nav item in the appropriate shell.
- **When adding features** — follow the feature-first folder structure: `features/<role>/<feature>/screens/`, `providers/`, `data/`.

---

## Project Overview

### What Is This?
**Waraq Academy Flutter App** — The mobile companion to the Waraq Academy web portal. An educational marketplace for Arab school students.

- **Teachers**: Manage courses, verify orders, communicate with students, view analytics.
- **Students**: Browse courses, learn lessons, take quizzes, earn certificates, message teachers.
- **Admins**: Full control panel inside the app — the web CMS embedded in a WebView with the session handed over, so no second login.

### Target Audience
- **Students**: School-age, Arabic-speaking. On Android phones. Need supplementary learning for school subjects.
- **Teachers**: Want to manage their courses and students on the go. Verify payments, post announcements.

### Business Model
- Courses organized by **stage** (educational level) and **subject** (school subject).
- Students pay per-course via **Sham Cash** (manual QR payment verification by teacher).
- Access types: `public | stage | subscription | invite_only | org_only`.

### Current Status: **In Development**
- Not yet published to Play Store.
- Shares the same **Supabase** backend as the web app.
- Mirrors web app features for student and teacher roles.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Flutter 3.41+ / Dart 3.11+ |
| State Management | flutter_riverpod 2.x (StateNotifier + Provider) |
| Routing | go_router 13.x (with StatefulShellRoute for bottom nav) |
| Backend | Supabase (supabase_flutter 2.x — auth, PostgreSQL, storage) |
| Local Cache | Hive (hive_flutter) — settings, subjects, lessons, progress |
| Video | youtube_player_flutter |
| Content Rendering | flutter_markdown |
| Charts | fl_chart |
| Certificates | qr_flutter + pdf + share_plus |
| Notifications | onesignal_flutter |
| Connectivity | connectivity_plus |
| Admin panel | webview_flutter (embeds the web CMS) |
| Images | cached_network_image + shimmer loading |

### Dev Commands
```bash
flutter pub get              # Install dependencies
flutter run                  # Run on connected device/emulator
flutter run -d chrome        # Run as web app
flutter build apk            # Build Android APK
flutter build apk --release  # Build release APK
flutter analyze              # Static analysis
flutter test                 # Run tests
```

### Environment Variables
Passed at build time via `--dart-define`:
```bash
flutter run \
  --dart-define=SUPABASE_URL=<your-url> \
  --dart-define=SUPABASE_ANON_KEY=<your-key> \
  --dart-define=WEB_APP_URL=https://www.waraq.academy \
  --dart-define=ONESIGNAL_APP_ID=<your-id>
```
Defined in `lib/core/env.dart` using `String.fromEnvironment()`.

### Package Name
`ayman_academy_app` — all imports use `package:ayman_academy_app/...`

---

## Architecture

### Directory Structure
```
lib/
├── main.dart                          # App entry point — init Hive, Supabase, OneSignal
├── core/                              # Core setup & configuration
│   ├── env.dart                       # Environment variables (Supabase keys, OneSignal)
│   ├── supabase_client.dart           # Supabase client singleton + init
│   ├── router/
│   │   ├── router.dart                # GoRouter config with auth redirect logic
│   │   └── routes.dart                # Route path constants (Routes class)
│   ├── theme/
│   │   ├── app_colors.dart            # Color palette (navy primary, gold accent, warm ivory bg)
│   │   └── app_theme.dart             # Light & dark ThemeData
│   └── utils/
│       ├── date_formatter.dart        # Date formatting helpers
│       ├── validators.dart            # Form validation
│       └── youtube_utils.dart         # YouTube URL/ID parsing
├── features/                          # Feature modules organized by role
│   ├── auth/                          # Authentication
│   │   ├── data/auth_repository.dart  # Supabase auth calls
│   │   ├── providers/auth_provider.dart # AuthNotifier + AuthState
│   │   └── screens/                   # Login, Register, ResetPassword, AdminWebOnly
│   ├── admin/
│   │   └── screens/admin_panel_screen.dart   # Web CMS in a WebView + session handoff
│   ├── onboarding/
│   │   └── screens/student_onboarding_screen.dart
│   ├── student/                       # All student features
│   │   ├── dashboard/screens/         # StudentDashboard, Achievements
│   │   ├── subjects/screens/          # MySubjects, SubjectDetail, Discover, Teachers
│   │   ├── subjects/providers/        # SubjectsProvider
│   │   ├── lessons/screens/           # LessonPlayer, LessonNotes
│   │   ├── lessons/providers/         # LessonProvider
│   │   ├── quiz/screens/              # QuizScreen
│   │   ├── quiz/providers/            # QuizProvider
│   │   ├── marketplace/screens/       # Marketplace, Checkout
│   │   ├── marketplace/providers/     # MarketplaceProvider
│   │   ├── certificates/screens/      # MyCertificates, CertificateDetail
│   │   ├── certificates/providers/    # CertificatesProvider
│   │   ├── messages/screens/          # MessagesContacts, Chat
│   │   ├── messages/providers/        # MessagesProvider
│   │   └── profile/screens/           # StudentProfile
│   └── teacher/                       # All teacher features
│       ├── dashboard/screens/         # TeacherDashboard
│       ├── subjects/screens/          # TeacherSubjects, CourseEditor, TeacherReviews
│       ├── lessons/screens/           # LessonEditor, TeacherLessons
│       ├── quizzes/screens/           # Quiz management
│       ├── orders/screens/            # TeacherOrders (payment verification)
│       ├── certificates/screens/      # TeacherCertificates
│       ├── announcements/screens/     # TeacherAnnouncements
│       ├── messages/screens/          # TeacherMessages
│       └── profile/screens/           # TeacherProfile
└── shared/                            # Shared across all features
    ├── models/                        # Dart data classes
    │   ├── profile.dart               # User profile model
    │   ├── subject.dart               # Course/subject model
    │   ├── lesson.dart                # Lesson model
    │   ├── lesson_block.dart          # Content block model
    │   ├── lesson_section.dart        # Section model
    │   ├── lesson_progress.dart       # Progress tracking model
    │   ├── stage.dart                 # Educational stage model
    │   ├── student_level.dart         # Student level model
    │   ├── quiz.dart                  # Quiz + questions + options
    │   ├── quiz_attempt.dart          # Quiz attempt model
    │   ├── order.dart                 # Purchase order model
    │   ├── certificate.dart           # Certificate model
    │   ├── announcement.dart          # Announcement model
    │   └── message.dart               # Chat message model
    ├── providers/                     # Global state providers
    │   ├── language_provider.dart     # AR/EN toggle (persisted in Hive)
    │   ├── theme_provider.dart        # Dark/light mode (persisted in Hive)
    │   └── connectivity_provider.dart # Online/offline status
    ├── services/                      # Utility services
    │   ├── cache_service.dart         # Hive-based cache with TTL
    │   ├── cached_provider_helpers.dart # Cache-aware data fetching
    │   ├── notification_service.dart  # OneSignal push notifications
    │   └── pdf_service.dart           # Certificate PDF generation
    └── widgets/                       # Reusable UI components
        ├── subject_card.dart          # Course card widget
        ├── avatar_widget.dart         # User avatar with fallback
        ├── empty_state.dart           # Empty list placeholder
        ├── loading_shimmer.dart       # Shimmer loading skeleton
        ├── connectivity_banner.dart   # Offline warning banner
        ├── lesson_block_renderer.dart # Renders lesson content blocks
        ├── xp_progress_bar.dart       # XP/progress indicator
        └── shells/
            ├── student_shell.dart     # Student bottom navigation layout
            └── teacher_shell.dart     # Teacher bottom navigation layout
```

### User Roles & Access

| Role | Routes | Access |
|------|--------|--------|
| `super_admin` | `/admin` | Full admin CMS, embedded in a WebView (`AdminPanelScreen`) |
| `teacher` | `/teacher/*` | Own courses, lessons, orders, certificates, messaging |
| `student` | `/student/*` | Enrolled courses, marketplace, quiz, certificates, messaging |

- Auth redirect logic is in `router.dart` — auto-routes by role after login.
- Students without a stage selection are redirected to `/onboarding`.
- Teachers cannot access `/student/*` routes and vice versa.

### Navigation Structure

**Student Shell** (bottom nav — 5 tabs):
1. Home (Dashboard)
2. My Subjects
3. Certificates
4. Messages
5. Profile

**Teacher Shell** (bottom nav — 5 tabs):
1. Home (Dashboard)
2. My Subjects
3. Announcements
4. Messages
5. Profile

Standalone routes (no bottom nav): Marketplace, Checkout, Discover, Achievements, Teachers, Orders, Course Editor, Reviews.

### Authentication Flow
1. Login via Supabase Auth (email/password, PKCE flow)
2. `AuthNotifier` listens to `onAuthStateChange` stream
3. Profile fetched from `profiles` table on auth state change
4. GoRouter `redirect` auto-navigates by role (student/teacher/admin)
5. Students without `studentStage` redirected to onboarding
6. Logout clears session, state resets to unauthenticated

### Key Patterns

**Bilingual Support:**
```dart
final lang = ref.watch(languageProvider);
final langNotifier = ref.read(languageProvider.notifier);
Text(langNotifier.t('مرحبا', 'Welcome'));
// DB fields: title_ar, title_en — pick based on langNotifier.isArabic
```

**Riverpod State Management:**
```dart
// Define provider
final myProvider = StateNotifierProvider<MyNotifier, MyState>((ref) {
  return MyNotifier(ref);
});

// Use in widget
class MyScreen extends ConsumerWidget {
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(myProvider);
    // ...
  }
}
```

**Supabase Queries:**
```dart
import 'package:ayman_academy_app/core/supabase_client.dart';
final data = await supabase.from('subjects').select().eq('is_active', true);
```

**Caching with Hive:**
```dart
// TTL-based cache: subjects (24h), lessons (24h), progress (5m)
final cached = CacheService.get<List>(box, 'key');
if (cached != null) return cached;
final fresh = await fetchFromSupabase();
await CacheService.set(box, 'key', fresh, CacheService.subjectsTtl);
```

**GoRouter Navigation:**
```dart
context.go(Routes.studentHome);               // Replace
context.push('/student/subjects/subject/$id'); // Push
```

### Database Schema
The Flutter app shares the same Supabase database as the web app. Key tables used by the mobile app:

- `profiles` — User data (role, full_name, avatar_url, student_stage, grade, bio_ar/en)
- `stages` — Educational levels (title_ar/en, sort_order, is_active)
- `subjects` — Courses (stage_id, teacher_id, title_ar/en, access_type, is_paid, price_amount)
- `lessons` — Units within subjects (title_ar/en, sort_order, is_published, duration_minutes)
- `lesson_sections` + `lesson_blocks` — Structured lesson content
- `quizzes` + `quiz_questions` + `quiz_options` — Quiz system
- `quiz_attempts` — Student quiz attempts and scores
- `lesson_progress` — Per-student per-lesson progress tracking
- `orders` — Purchase orders (status: pending_payment/paid/rejected/cancelled)
- `certificates` — Certificate status workflow
- `messages` — Direct messaging between users
- `announcements` — Teacher broadcast messages
- `ratings` — Unified ratings (lesson/subject/teacher)

### Brand — Waraq Academy (ورق أكاديمي)

Source of truth: `waraq_brand_kit.md`. Brand tokens live in **`lib/brand/brand_colors.dart`** (`BrandColors` + `BrandStrings`); keep them in sync with the web's `src/styles/brand.css`.

| Token | Hex | Use |
|---|---|---|
| `deep` | `#0B3B2C` | text, borders, logo leaf on light |
| `green` | `#1E6B52` | primary brand green, app-icon background |
| `mint` | `#9FD3BE` | folded corner of the mark |
| `paper` | `#F7F2E8` | cream surfaces, logo on dark |
| `sun` | `#F4A340` | CTA highlight, Primary stage |
| `coral` / `sky` | `#EE6C4D` / `#3A8FB7` | Kindergarten / Middle stage |

Stage colours: kindergarten coral · primary sun · middle sky · secondary green.

**Font — do not regress this.** IBM Plex Sans Arabic is **bundled** in `assets/fonts` and referenced as the family name `IBMPlexSansArabic` in `AppTheme._ff`. It previously used `GoogleFonts.cairo()`, which fetches over the network on first use while the bundled 1.2 MB went unused — bad on the weak connections this app targets. `google_fonts` has been removed from `pubspec.yaml`. Two brand rules are enforced in `_textTheme`: weights cap at **700** (the heaviest face the family ships), and **Arabic text carries no letterSpacing** (tracking breaks the joined letterforms).

**Assets** in `assets/brand/`: `mark.svg`, `mark-on-dark.svg`, `app-icon.{svg,png}` (1024), `icon-foreground.png` (adaptive foreground, mark inside the central safe zone), `icon-monochrome.png` (Android 13+ themed icons), `splash-mark.png`.

**Icon and splash** are configured in `pubspec.yaml` and **generated**. Regenerate after changing the source art:
```bash
dart run flutter_launcher_icons
dart run flutter_native_splash:create
```

**Technical names are intentionally unchanged.** The Dart package stays `ayman_academy_app`, the folder stays `ayman_academy_flutter/`, and the Android `applicationId` is untouched — renaming any of them breaks `package:` imports and stops the app updating over installed versions. Only display strings carry the new brand (`android:label`, `MaterialApp(title:)`, UI copy).

**Still outstanding:** there is **no OneSignal notification small icon** (`ic_stat_onesignal_default`), so Android renders the coloured app icon as a white square in the status bar.

### Arcade theme — the app's design language

The app uses the same **green + white arcade** system as the web platform's public surfaces. Three layers, in order:

1. **`lib/brand/arcade.dart`** — the `Arc` `ThemeExtension`. This is the Dart mirror of the `--arc-*` custom properties in the web's `src/index.css`, which is the source of truth for the hex values. Resolve it with **`context.arc`**, never by reaching for the constants, so a widget follows the ambient brightness.
2. **`lib/core/theme/app_theme.dart`** — one `_build(Arc, Brightness)` function produces both themes, so light and dark cannot drift apart (they used to be two hand-maintained copies). It registers `Arc` in `extensions`.
3. **`lib/brand/widgets/`** — the primitives. Import the barrel `lib/brand/widgets/arcade.dart` and you get the tokens and every primitive in one line:
   `ArcadeButton` (+ `.nav`), `ArcadeCard`, `ArcadeChip`, `ArcadeField`, `ArcadeSkeleton`, `ArcadeEmpty`, `PixelDivider`, `LogoMark`, `BrandLogo`.
   Screen-level chrome: `shared/widgets/arcade_auth_scaffold.dart` (`ArcadeAuthHeader`, `ArcadeAlert`) and `shared/widgets/shells/arcade_drawer.dart` (`ArcadeDrawer`, `ArcadeNavBar`, shared by both shells).

**Rules that are easy to get wrong** — each one is covered by a test in `test/brand/`:

- **`ink` is a TEXT colour, `line` is a BORDER colour, `band` is a deep-green FILL.** They coincide in light mode and diverge in dark. Using `ink` as a background or a border breaks dark mode.
- **Text on `accent` is always `onAccent`, never white.** Electric green `#22DE7C` is a *light* colour — white on it fails contrast, `onAccent` gives 8.4:1.
- **Radius is 0 everywhere and borders are 2px** (`Arc.radius`, `Arc.borderWidth`) — cards, buttons, inputs, chips, sheets, dialogs, badges and avatars included.
- **Depth is `context.arc.hard(n)`**, a hard offset shadow with no blur. Material `elevation` is 0 on every theme field; a blurred Material shadow next to a hard arcade one reads as a bug.
- **Focus rings and spinners use `mid`, not `accent`** — accent only reaches 1.9:1 on white, under the 3:1 floor for a non-text indicator.
- **`danger` is the one non-green colour in the system**, because an error rendered in the brand green would not read as an error.

### `AppColors` — the legacy flat palette

`lib/core/theme/app_colors.dart` still exists because ~700 call sites read it from inside `const TextStyle(...)`, where `context.arc` cannot go. Its constants are **repointed onto the arcade palette**, so the whole app moved on-brand in one edit. Two classes of token live there and the difference matters:

- **Paired** (`ink`/`inkDark`, `border`/`borderDark`, `surface`/`surfaceDark`, …) — call sites pick with `isDark ? xDark : x`, so each value is the exact arcade token.
- **Dual-safe** (`inkMuted`, `accent`, `error`, `success`, `warning`, `info`, `gold`) — read *unguarded* (200 sites for `inkMuted` alone), so each is tuned to clear ~4:1 against **both** the white and the dark ground. They are therefore deliberately **not** the raw arcade hexes: `AppColors.accent` is the readable `mid`-family green, **not** electric `#22DE7C`. For a real fill use `AppColors.accentFill` with `AppColors.onAccent`, or better, an `ArcadeButton` / `ArcadeChip`.

**Prefer `context.arc` in new code.** Only reach for `AppColors` when the call site must stay `const`.

### AI summary — "الملخص الذكي" (student side, added 2026-09-30)

Students see the teacher-approved AI summary of a lesson. The web is the fuller
surface; the app ships the **viewing** half.

- `shared/models/lesson_summary.dart` — mirrors `lesson_summaries` (migration 108).
  It holds the one piece of real logic: **English falls back to Arabic**, because
  English is optional when a teacher approves. `isRtlFor(lang)` exists because the
  direction must follow the **content**, not the UI language — an English UI
  showing an Arabic-only summary still has to lay out RTL. Covered by
  `test/models/lesson_summary_test.dart`.
- `lessonSummaryProvider` in `student/lessons/providers/lesson_provider.dart` —
  returns null rather than throwing, so a missing summary never stops the lesson
  rendering. **RLS decides what comes back**: a student only ever receives an
  `approved` row, and only for a lesson they may open. The card re-checks
  `isApproved` anyway so a teacher browsing the student view does not meet their
  own draft there.
- `student/lessons/widgets/lesson_summary_card.dart` — renders above the lesson
  blocks, as index 0 of the existing `ListView.builder`. Returns
  `SizedBox.shrink()` when there is nothing approved, which is most lessons.
- `student/lessons/screens/lesson_slides_screen.dart` — route
  `/student/subjects/lesson/:lessonId/slides`, nested under the lesson route so
  it inherits the student guard. Swipe via `PageView`, arrows, a live-region
  counter. **The chevrons swap with the layout direction, not the UI language.**

**Not shipped in the app: the printable handout.** The web has
`/student/lesson/:id/summary` with a print stylesheet; the phone equivalent would
be a PDF, and `pdf_service.dart` **loads no Arabic font** (no `pw.Font.ttf`
anywhere), so any Arabic it renders today is wrong. Fixing that is a prerequisite,
and it is a pre-existing certificate bug, not a summary one. Bundled faces are in
`assets/fonts/IBMPlexSansArabic-*.ttf`.

### Lesson authoring — image upload from the phone (added 2026-10-15)

The lesson editor had **no upload path at all**: `image`/`video`/`file` blocks were URL text fields, so a photo of a worksheet in the camera roll could not be attached. The phone is where the camera is, so this mattered more here than on the web.

- **`features/teacher/lessons/services/lesson_upload_service.dart`** — the Dart twin of the web's `src/lib/lessonUploads.ts`. **The storage path is a contract:** `lessons/<teacherId>/<lessonId>/<ts>.<ext>`, because migration 117's INSERT policy requires segment 1 = `lessons` and segment 2 = `auth.uid()`. Change it and every upload fails RLS.
- **`_ImageUploadRow`** in `lesson_editor_screen.dart` — Take photo / From gallery, a spinner, a thumbnail, and bilingual errors per failure reason. Uses the **existing** `image_picker` dependency (already there for avatars), so no new package. Capped at `maxWidth: 1600, imageQuality: 82`: a modern phone camera exceeds the 5 MB rule at full resolution.
- The `file` block type was **missing from the add-block grid** while the edit sheet already handled it (`needsUrl`/`needsTitle`), so it was unreachable on Android. Added.
- **PDF upload is still not possible on Android** — `image_picker` cannot pick documents. Needs `file_picker` added to `pubspec.yaml`.
- The bucket is genuinely public (`getPublicUrl` needs no session), exactly like lesson video URLs. Nothing private belongs there.

### First run — the intro slides and the role fork (added 2026-10-15)

A new install used to open straight on the raw login screen. It now shows four intro slides, then a student-or-teacher fork before either sign-up form.

- **`features/onboarding/widgets/chalkboard.dart` — the blackboard surface.** Chosen because the brand's deep green *is* blackboard green, so the direction spends a colour the brand already owns rather than adding one. **It is deliberately one fixed look and does NOT follow `context.arc` or dark mode** — a board that turns white is not a board. This is the only screen in the app allowed to do that; everything else still resolves `context.arc`. Nothing here is an image asset: the texture is a `CustomPainter` and every drawing is a stroked path, so the APK does not grow.
  **There is no chalk typeface and there must not be one.** IBM Plex Sans Arabic carries every word; no chalk-style Arabic face is bundled, and adding one would cost megabytes and break the brand rule. "Chalk" is colour, texture and drawing — never lettering.
  `ChalkMark` redraws `assets/brand/mark.svg` geometry as open strokes, so it stays the brand mark rather than a different drawing. `ChalkCircled` replaces a selection fill with a hand-drawn ellipse — the gesture a teacher makes at a board.
- **`features/onboarding/screens/intro_screen.dart`.** Four slides, each naming one real thing: the brand, the four real stages, the content types that genuinely exist in the lesson editor, and the certificate. **Skip appears on slides 1–3 but not slide 4**, which ends in one action instead.
  **Swipe direction is free** — a `PageView` inside an RTL `Directionality` reverses itself, so Arabic swipes left-to-right with no direction logic. Only the forward *arrow* flips, via `_arrowForward`.
  `onFinish` is injectable because `context.go` asserts with no `GoRouter` in scope — the same trap that used to crash register and reset-password in tests.
- **`features/onboarding/data/intro_prefs.dart`** — the `intro_seen` flag in the existing `settings` Hive box, beside language and theme. **Every read is wrapped in try/catch and falls back to "not seen"**, because the router calls it on every redirect and a redirect that threw would strand the app on a blank screen.
- **Router:** the signed-out branch became `isAuthRoute → null`, `path == intro → null`, else `IntroPrefs.seen ? login : intro`. **`Routes.intro` is `/intro`, deliberately not under `/auth`**, since `isAuthRoute` matches that prefix.
- **`features/auth/screens/role_choice_screen.dart`** — "من أنت؟", reached from login's create-account button (`Routes.chooseRole`). Student → `register`, teacher → `teacherApply`. The old "are you a teacher?" link at the bottom of the register form is kept as a safety net for anyone landing there by another route. **From this screen on, the UI returns to the ordinary quiet arcade chrome** — a teacher should not feel they are signing up to a children's app.
  Its footer uses `Wrap`, not `Row`: the English "Already have an account?" overflowed a narrow phone by 79px as a Row, which Flutter renders as a striped overflow box. Caught by the dark/English test, not by eye.
- **Gender is NOT asked during sign-up**, matching the 13 Oct spec rather than the later request to add it; that decision is still open with the user. Adding it is one screen between account and stage.

### Setup guide — «ابدأ هنا» (added 2026-11-21)

Spec: `docs/superpowers/specs/2026-11-21-setup-guide.md` (shared with the web, built separately). A checklist, not a wizard: 4 teacher steps, 3 student steps, each with one button to the normal screen for that task. **Nothing about progress is stored** — done-ness is recomputed from real rows every time.

- **`shared/services/setup_progress.dart`** — the rules, pure Dart (no Flutter, no Supabase): `teacherSetup()` / `studentSetup()` take plain facts and return `SetupProgress` (`completedCount`, `allComplete`, `nextStep`, `counter` = min(done+1, M)), plus each step's summary line and the AR/EN copy. Change a rule here and in its test, nowhere else.
- **`features/setup/providers/setup_providers.dart`** — `teacherSetupProvider` / `studentSetupProvider` (autoDispose) fetch only the needed columns (`lesson_progress.user_id`, `orders.student_id`, `student_subjects.student_id`, `subjects.teacher_id`, `lessons` by explicit columns, `lesson_blocks.lesson_id`). They **throw** on failure so the dashboard card hides and the guide shows retry — never a wrong "not done".
- **`features/setup/screens/setup_guide_screen.dart`** — `/teacher/start`, `/student/start` (top-level, outside the shells). One step open at a time; the current one opens once on first data; no disabled buttons (pending teacher's publish step shows text). Buttons push the existing screens and re-fetch on return: profile → `/teacher/profile`; course/publish → `/teacher/subjects`; lesson → `LessonEditorScreen(subjectId: newest subject)` via `Navigator.push` (it has no go_router route), or `/teacher/subjects` when there is no subject; student → `/student/marketplace`, `/student/subjects`, and the most recent lesson's `/student/subjects/subject/:sid/lesson/:lid`.
- **`features/setup/widgets/setup_widgets.dart`** — `SetupRouteBar` and `SetupDashboardCard` (top of both dashboards; hidden when complete, loading or failed).
- **First arrival** is in the router redirect: a settled user on `/onboarding` goes to their guide (student after the stage pick; a teacher only reaches `/onboarding` through the signup race), and a teacher on `/auth/apply-teacher` goes to `/teacher/start`.
- Tests: `test/models/setup_progress_test.dart` (every done-rule) and `test/screens/setup_guide_screen_test.dart` (the view and the dashboard card with overridden providers).

### Syria access — offline lessons, low-data, curriculum tags, share (added 2026-12-05, v1.6.0)

The app's half of the web feature set of the same name (root CLAUDE.md). Same rules, different storage.

- **Offline lessons.** `shared/services/offline_lessons.dart`: pure `buildOfflineLesson()` (drops unpublished blocks, **strips every video URL**, keeps only an **approved** summary), `OfflineLessonsStore` (Hive box `offline_lessons`, one JSON string per lesson; pictures and files downloaded with `dart:io` into `<app documents>/offline_media/<lessonId>/`, 25 MB cap per file, skipped ones counted) and `offlineLessonsProvider`. UI: `SaveOfflineButton` in the lesson player app bar, `SavedLessonsScreen` / `SavedLessonScreen` at **`/student/saved`** and `/student/saved/:lessonId` (standalone routes, outside the shell), a drawer entry, and a link in the offline banner for students.
  - The reader uses `entry.readerBlocks`, which swaps saved media URLs for local paths. `LessonBlockRenderer` treats a URL that does not start with `http` as a file on the phone (`Image.file`; a file block is handed to the share sheet so another app opens it). A video block with no URL renders "the video is not saved".
  - `LessonSummaryView` (in `lesson_summary_card.dart`) is the summary with no data fetching; `LessonSummaryCard` wraps it online. Offline it is shown **without** the slides button, because the slide screen reads from the network.
  - When the online lesson fails to load and a saved copy exists, the player offers "open the saved copy".
- **The app opens with no signal.** `AuthNotifier` keeps the last loaded profile in Hive `settings` under `cached_profile` and falls back to it when the profile request throws while a session exists — only if the cached `id` matches the session's user. Before this, a signed-in user launching offline landed on the login form and saved lessons were unreachable. **Sign-out deletes the cached profile and clears saved lessons** (`onSignedOut`, started but not awaited so file deletion can never block signing out). A `null` profile from a *successful* request still signs the user out — only a transport failure uses the cache.
- **Low-data mode.** `shared/providers/low_data_provider.dart` (Hive `settings` key `low_data`, default off — there is no Data Saver signal to read on Android). `MediaGate` in `lesson_block_renderer.dart` replaces pictures and the video thumbnail with a tap-to-load tile; local files are never gated. Toggles: lesson player app bar and the student profile.
- **Curriculum tags** (migration 119). `shared/curriculum.dart` holds `kSchoolSubjects` — **the same 16 keys as the web's `SCHOOL_SUBJECTS` and the CHECK constraint in 119; change all three together** (a test pins the list). `Subject` gained `grade`, `subjectKey`, `textbookUnits(lang)`. The course editor writes all four columns; the marketplace shows `CurriculumFilterBar` (only values present; hidden when no course is tagged); `CurriculumChips` appear on `SubjectCard` and the course page. Dropdowns here use `value:`, not `initialValue:`, so "clear filters" resets them.
- **Share.** `shared/services/share_course.dart` → the system share sheet with `${Env.webAppUrl}/course/<id>`. On the course page app bar and, for teachers, on each course card — **only when `subject.isActive`**, because a draft has no public page.
- Tests: `test/models/syria_access_test.dart`, `test/models/offline_auth_test.dart`, `test/screens/syria_access_test.dart`. `initTestHive` opens `offline_lessons` too.
- **Verified** by the test suite and by a browser build (`flutter build web`) driven against the live backend with the smoke accounts: save → list → reader, restart with the backend unreachable (stays signed in), sign-out leaves the box empty, teacher form round trip. **Not verified on a real phone:** downloading pictures/PDFs to disk, opening a saved PDF, and the share sheet — those use `dart:io` and platform plugins the browser build cannot run.

### Tests

`flutter test` runs 314 tests; `flutter analyze` reports no issues. Keep both clean.
`test/screens/intro_screen_test.dart` (16) covers the slides, the first-run flag, direction flipping and the fixed board; `test/screens/role_choice_screen_test.dart` (6) covers the fork.

| Path | Covers |
|---|---|
| `test/support/harness.dart` | Hive setup, `FakeAuthRepository`, `pumpScreen` (light **and** dark), `onlineOverrides` |
| `test/brand/arcade_tokens_test.dart` | WCAG contrast for every token on both grounds, and the arcade geometry constants |
| `test/brand/app_theme_test.dart` | `ThemeData` invariants: radius 0, 2px borders, elevation 0, bundled font, weight ≤ 700, no Arabic tracking |
| `test/brand/arcade_widgets_test.dart` | Every primitive and every interaction, including the press animation |
| `test/screens/auth_screens_test.dart` | Login, register, reset, admin-web-only: every button, every validator, loading, errors, AR↔EN, RTL↔LTR, dark mode |
| `test/screens/onboarding_screen_test.dart` | Stage selection, the disabled→enabled Continue, failure handling |
| `test/screens/shells_test.dart` | `ArcadeDrawer` and `ArcadeNavBar` — the chrome both shells share |
| `test/widgets/shared_widgets_test.dart` | `SubjectCard`, `StarRating`, `AvatarWidget`, `EmptyState`, `LoadingShimmer`, `StudentLevel` |
| `test/models/lesson_summary_test.dart` | AI summary language fallback, RTL-follows-content, paragraph splitting, approval states |

**The one trap worth knowing about.** `initTestHive` opens every box with `bytes: Uint8List(0)` — Hive's **in-memory** backend. This is required, not tidiness. A disk-backed box does real file I/O, and a `testWidgets` body runs in a fake-async zone where real I/O futures never complete. `LanguageNotifier.toggle()` fires `box.put(...)` without awaiting it, so on a disk-backed box that write hangs forever while holding Hive's per-box lock, and the *next* box operation queues behind it. The symptom is distinctive: the first test that toggles the language passes, and the one after it times out after ten minutes with no useful stack.

Screens are driven through `pumpScreen`, which supplies the real `AppTheme`, Riverpod and localisations. Auth is stubbed by overriding `authRepositoryProvider` with `FakeAuthRepository`, which records what each form actually submitted (so "the email was trimmed" is an assertion, not an assumption) and can be told to throw or to stall.

### Key Services

| File | Purpose |
|------|---------|
| `core/supabase_client.dart` | Supabase client singleton + initialization |
| `core/env.dart` | Environment variables via `--dart-define` |
| `core/router/router.dart` | GoRouter config with auth guards |
| `core/router/routes.dart` | Route path constants |
| `shared/services/cache_service.dart` | Hive-based TTL cache |
| `shared/services/notification_service.dart` | OneSignal push notification setup |
| `shared/services/pdf_service.dart` | Certificate PDF generation |
| `shared/providers/language_provider.dart` | AR/EN language switching |
| `shared/providers/theme_provider.dart` | Dark/light theme toggle |
| `shared/providers/connectivity_provider.dart` | Network status monitoring |

---

## Implemented Features

### Fully Working
- [x] Authentication (login, register, reset password)
- [x] Role-based routing (student, teacher, admin redirect)
- [x] Student onboarding (stage/grade selection)
- [x] Bilingual UI (Arabic RTL / English LTR)
- [x] Student dashboard with progress overview
- [x] My Subjects list + Subject detail page
- [x] Lesson player with block content rendering
- [x] Quiz taking with scoring
- [x] Marketplace browsing + checkout (Sham Cash)
- [x] Certificate viewing + PDF generation
- [x] Direct messaging (contacts list + chat)
- [x] Student profile management
- [x] Teacher dashboard with analytics
- [x] Teacher subject management + course editor
- [x] Teacher orders (payment verification)
- [x] Teacher announcements
- [x] Teacher certificates management
- [x] Teacher messaging
- [x] Teacher profile
- [x] Dark mode support
- [x] Offline detection with connectivity banner
- [x] Local caching (Hive) for offline-first UX
- [x] Achievements screen
- [x] Discover courses screen
- [x] Teachers listing screen
- [x] Teacher reviews screen

### Not Working / Placeholder
- [ ] Push notifications (OneSignal initialized, not fully wired)
- [ ] Real-time messaging (no Supabase Realtime)
- [ ] Lesson notes screen (UI exists, may need polish)
- [ ] Image picker for profile/content uploads
- [ ] Deep linking
- [ ] App store deployment

---

## Known Issues

### Schema reality check (verified live 2026-09-21)
The Supabase project was paused and has since been **resumed**; it is
reachable and holds real data. The live schema was probed column-by-column
through PostgREST, so the notes below are measured, not inferred.

**Do NOT trust these two files as the schema source of truth:**
- `schema.json` (repo root) is a stale pre-066 PostgREST dump.
- `migrations/100_clean_rewrite.sql` drops the entire `public` schema and
  rebuilds it. It has **not** been applied to this database and must not be —
  it would delete `orders`, `teacher_applications` and the Sham Cash columns.
  It also renames `order_index` -> `sort_order`; the live DB already uses
  `sort_order`, so the app is correct as written.

**Confirmed present live:** `orders`, `teacher_applications`,
`profiles.shamcash_account_name/number`, `profiles.expertise_tags_ar/en`,
`subjects.is_paid`, `ratings.comment`, `quizzes.passing_score`,
`quiz_options.text_ar`, `lessons.sort_order`, `lesson_blocks.sort_order`,
and the RPCs `get_student_subjects`, `get_discover_subjects`,
`check_subject_access`, `is_super_admin`, `get_user_role`.

**Confirmed missing live — fixed by `migrations/102_live_schema_gaps.sql`:**
- `quiz_attempts.passed` — written on every quiz submission, so the INSERT
  fails and **no student can submit a quiz**. This is the highest-impact gap.
- `student_levels` — queried by the student profile; the provider swallows
  the error and silently shows a default level.

**Fixed — quiz layer rewritten onto `quiz_options` (2026-09-22):**
`shared/models/quiz.dart`, `quiz_provider.dart`, `quiz_screen.dart`,
`quiz_builder_screen.dart` and `teacher_quizzes_screen.dart` previously assumed
denormalised `quiz_questions.options` (JSON array) + `quiz_questions.correct_answer`.
Neither column exists live. They now read and write the normalised
`quiz_options` table (`text_ar`, `text_en`, `is_correct`, `sort_order`), and
`multi_select` questions are supported alongside `mcq` and `true_false`.
Attempt answers are stored as `{question_id: [option_id, ...]}`.
Do **not** add the denormalised columns — that would fork web and mobile.

The **web portal was broken too**, on a *different* set of nonexistent columns
(`question_text_ar`, `question_type`, `correct_option_index`) and its student
player never wrote a `quiz_attempts` row at all. Both were rewritten in the same
pass — see the web CLAUDE.md.

**Grading — `submit_quiz_attempt` RPC is DEPLOYED (re-probed live 2026-09-26).**
`QuizService.submitQuiz` calls it, so the score is computed in the database and
cannot be forged from the device. This entry previously said the migration still
needed applying — that was stale; the function answers `P0001 Quiz not found` for
a bogus id, not `PGRST202`. The local-grading fallback for `PGRST202` is therefore
dead code. Never run `supabase db push` on this project.

**Open — answers are still readable from the API.** `quiz_options.is_correct`
is sent to the device so the review screen can show the correct answer. Hiding
it needs a student-facing fetch RPC that omits the flag, plus RLS on
`quiz_options`.

**Keep-alive:** the free tier pauses after 7 days idle. Add a daily scheduled
request against the REST API so this cannot recur.

### Other
- **Admin panel is the web CMS in a WebView** — `features/admin/screens/admin_panel_screen.dart`. The app opens `<WEB_APP_URL>/auth/bridge#at=…&rt=…&redirect=/admin`; the web `AuthBridge` page calls `supabase.auth.setSession()` with those tokens and forwards to `/admin`, so the admin is not asked to sign in twice. Tokens ride in the URL **fragment**, which is never sent to a server. The params are named `at`/`rt` rather than `access_token`/`refresh_token` on purpose — the web client runs with `detectSessionInUrl`, and supabase-js would try to consume the standard names itself and throw on the missing `expires_in`. WebView navigation is pinned to the portal's own origin, so a stray link cannot carry the session elsewhere. This requires `WEB_APP_URL` to be a reachable deployment; `/admin-web-only` is kept as the fallback screen. A native Flutter port of the 15 admin pages is the long-term alternative.
- **Sham Cash QR is placeholder** — Checkout shows a dashed QR placeholder, same as web app.
- **Environment variables** — Must be passed via `--dart-define` at build time. `main.dart` now guards on `Env.isConfigured` and shows a config-error screen if `SUPABASE_URL`/`SUPABASE_ANON_KEY` are missing (instead of failing cryptically).
- **Shared backend** — Any database schema changes in the web app affect this app. Keep models in `shared/models/` in sync.
- **Release signing requires a local keystore** — `android/app/build.gradle.kts` reads `android/key.properties` (gitignored) and signs release builds with the real upload key when present; without it, release falls back to the debug key (which the Play Store rejects). See `android/key.properties.example`.

### Teacher-panel parity pass (2026-09-26)

The web teacher panel was smoke-tested against the live database and four schema
mismatches were fixed there. **The app did not share any of those four** — its
announcements already write `title_ar`/`body_ar`, its reviews read `stars` with no
`lessons` embed, its certificates query filters on `subject_id`, and it never touches
`quiz_attempts.created_at`. All 30 of the app's teacher-side query shapes were replayed
against the live DB (`.smoke/21-flutter-shapes.mjs` in the repo root) and every one passed.

What the app **did** have wrong, now fixed:

- **Confirming a payment never granted access.** `_confirmPayment` in
  `teacher_orders_screen.dart` flipped the order to `paid` and stopped there — it never
  wrote `student_subjects`, so the student paid and still could not open the course. It
  now **upserts** the enrolment (`onConflict: 'student_id,subject_id'`, because that pair
  is unique and a repeat purchase would 23505) and reports a failed grant instead of
  claiming success. Both confirm and reject now also stamp `reviewed_by`.
- **The dashboard's "طلاب / Students" tile counted enrolment rows**, so one student taking
  two of the teacher's subjects counted twice. It counts distinct `student_id` now.
- **The announcement sheet was Arabic-only** while the table and the `Announcement` model
  are bilingual, so `title_en`/`body_en` were always null and English users saw Arabic.
  The sheet now has optional English title and content fields.

Note `'reviewed_by': ?userId` — Dart's null-aware element. `if (x != null) 'k': x` trips
the `use_null_aware_elements` lint on this SDK.

### Student-flow bug pass (2026-11-21, branch `fix/android-student-flow`)

Found by tracing every student and teacher flow for the user guide. Verified by CI (`.github/workflows/flutter-check.yml`: analyze clean, 233 tests) — **not yet on a device.**

- **Quizzes were unreachable.** The `subject/:id/quiz/:quizId` route existed but nothing pushed it. `_LessonEnd` (bottom of `lesson_player_screen.dart`) now shows the lesson quiz via the previously unused `lessonQuizProvider`, unlocked once the lesson is complete (same rule as the web), plus **Next lesson** (`pushReplacement`, so Back returns to the course).
- **`check_subject_access` returns a ROW SET.** `checkSubjectAccessProvider` accepted a `Map` only, so it reported `has_access: false` for everyone, paying students included. It now reads the first row of the list and still fails closed.
- **Course page CTA follows real access** (`subject_detail_screen.dart`): access → Start/Continue learning opens the first unfinished lesson; a `pending_payment` order → disabled «بانتظار تأكيد الدفع»; otherwise Buy now. Padlocks use the same access flag. The hard-coded `StarRating(4.5)` and «0 طالب» were removed (stars follow `SubjectCard`'s ≥3-ratings rule).
- **«عرض كشرائح» 404'd** — it pushed `/student/subjects/lesson/:id/slides`; it now appends `/slides` to `GoRouterState.of(context).uri.path`.
- **`lessons.video_url` was never shown to students.** The player renders it as a lead video block when no block already carries the same URL, and only when blocks came back (entitled).
- **Marketplace card** opens the course page, not checkout.
- **Lesson editor** now saves `sort_order` and `objectives_ar` (both were loaded and silently dropped). **AI translate** writes the *other* language column instead of overwriting `content_ar`.
- **Certificate PDF** embeds `IBMPlexSansArabic-{Regular,Bold}.ttf` via `rootBundle` and sets `textDirection: rtl` — the Arabic-font gap noted under the AI summary section is closed for certificates.
- **Built-in guide** (`guide_screen.dart`) matches the real buttons.

### Recently fixed (release-readiness pass)
- Access control now **fails closed** — `checkSubjectAccessProvider` returns `has_access: false` on RPC error/non-Map (previously granted access on failure).
- **OneSignal** `login(userId)`/`logout()` now wired into `AuthNotifier` (session restore, sign-in, sign-out) so push targets the right user.
- **AndroidManifest**: removed `usesCleartextTraffic`, added `POST_NOTIFICATIONS` (Android 13+).
- **Release signing** config wired to `key.properties` (keystore still must be generated by the owner).

---

## Plan — Roadmap & Tasks

> Update this section as tasks are completed or new ones are discovered.

### Phase 0: Unblock (do these first)
- [ ] **Restore the Supabase project** — restore from the dashboard if it is only
      paused; otherwise create a new project and run `100_clean_rewrite.sql`
      then `102_post_rewrite_app_gaps.sql`.
- [ ] **Add a keep-alive** — a daily scheduled request against the REST API so
      the free tier never auto-pauses again.
- [ ] **Repoint both clients** — new `SUPABASE_URL` / anon key in the web `.env`
      and in the Flutter `--dart-define` build args.
- [x] **Rewrite the quiz layer onto `quiz_options`** — done 2026-09-22, mobile
      and web. `flutter analyze`: 0 errors.
- [x] **Move quiz grading server-side** — `submit_quiz_attempt` RPC written and
      wired into both clients (migration 103 still needs applying).
- [ ] **Hide `is_correct` from students** — needs a fetch RPC + RLS on
      `quiz_options`.
- [x] **Lint clean** — `flutter analyze` reports no issues (was 19).
- [ ] **Retire the `20260207*` migrations** so they cannot run after 100.

### Phase 1: Polish & Bug Fixes (Current Priority)
- [x] **Arcade rebrand of the whole app** — `lib/brand/arcade.dart` (the `Arc` theme
      extension), `lib/brand/widgets/` (the primitives), `AppColors` repointed onto
      the brand palette, both `ThemeData`s rebuilt from one function. Every
      hard-coded `Color(0x…)` outside the brand layer is gone (was 93 across 9
      files), 131 corner radii flattened to 0 across 23 files, and the purple
      gradients on the login screen, both teacher dashboards and the lesson
      editor are replaced by the deep-green band.
- [x] **Test suite** — 180 tests covering the tokens, the theme, every primitive,
      the auth and onboarding flows, the shell chrome and the shared widgets.
      Was a single `1 + 1 == 2` placeholder.
- [x] **`context.canPop()` crash-on-no-router** — register and reset-password
      called go_router's extension during `build`, which asserts when no
      `GoRouter` is in scope. Both now use `Navigator`, which reports the same
      thing for a pushed route and works anywhere.
- [x] **Bilingual student levels** — `StudentLevel` had Arabic names only, so an
      English user saw Arabic level labels. Added `nameEn` / `name(lang)` plus
      `levelNumber` for the `LEVEL 01` chip.
- [x] **Reset-password did nothing on an empty field** — it returned early
      instead of validating, so the button read as broken. It now validates.
- [x] **Invented course ratings** — `SubjectCard` defaulted to `?? 4.5`, showing
      a rating for courses nobody had reviewed. Stars now appear only at 3+
      ratings; below that the card reads "جديد" / "NEW".
- [x] **Lesson callouts in dark mode** — the pale light-mode washes were painted
      straight onto the dark ground. Each block type now carries both washes.
- [x] **Android release blockers** — `targetSdk` raised 34 → 36 (Play rejects 34),
      Gradle heap cut from 8G/4G metaspace to 4G/1G (failed to start on normal machines).
- [x] **Router no longer rebuilt on every auth change** — `routerProvider` watched
      `authProvider`, recreating the whole `GoRouter` (and leaking a stream
      subscription) on every auth event. Now built once, refreshed via a listenable.
- [x] **Cold-start splash** — added `/splash`; the app no longer flashes the login
      screen on every launch while the stored session is restored.
- [x] **Silent login failure fixed** — a missing/unreadable `profiles` row used to
      bounce the user back to login with no message; now raises `ProfileMissingException`.
      A transient network failure no longer signs an authenticated user out.
- [x] **Offline detection on cold start** — `connectivityProvider` now seeds with
      `checkConnectivity()`; `onConnectivityChanged` alone only fires on transitions.
- [x] **Offline banner insets** — banner consumed no status-bar inset and drew under
      the system icons once edge-to-edge kicked in at targetSdk 35+.
- [x] **Notification permission timing** — no longer prompted on first launch before
      sign-in (one-shot prompt on Android 13+, usually denied); now asked after login.
- [x] **Lesson resume position** — `saveProgress` wrote `last_position_seconds: 0` on
      every tick, so no lesson ever resumed where the student left off.
- [x] **XP awards / lesson ratings** — were writing columns that do not exist
      (`student_xp.points/event_type/source_id`, `ratings.comment`); corrected to
      `amount`/`reason`/`entity_id` and `feedback`.
- [ ] **Test all screens end-to-end** — Verify every feature works against live Supabase.
- [ ] **Fix any broken Supabase queries** — Ensure models match current DB schema.
- [ ] **Lesson notes polish** — Make notes screen fully functional.
- [ ] **Profile image upload** — Wire up image_picker for avatar uploads.
- [ ] **Error handling** — Add user-friendly error messages across all screens.

### Phase 2: Notifications & Real-time
- [x] **OneSignal push notifications** — User association wired into auth (login/logout). Server-side send triggers still needed for order/message/announcement events.
- [ ] **Supabase Realtime** — Live messaging updates.
- [ ] **Pull-to-refresh** — Add refresh indicators on all list screens.

### Phase 3: Offline & Performance
- [ ] **Expand Hive caching** — Cache more data for offline reading.
- [ ] **Image caching optimization** — Tune cached_network_image settings.
- [ ] **Lazy loading** — Paginate long lists (subjects, lessons, messages).

### Phase 4: Release
- [ ] **Play Store assets** — Screenshots, description, icon, feature graphic.
- [ ] **Release build** — Signing, ProGuard, version bumps.
- [ ] **Deep linking** — Handle web URLs opening in app.
- [x] **Admin panel in the app** — web CMS embedded with session handoff.
- [ ] **Analytics** — Firebase Analytics or equivalent.

### Backlog (Ideas / Later)
- iOS support
- PWA / web build
- Biometric login
- Video download for offline viewing
- Parent dashboard (if web app implements it)

---

## Common Tasks Reference

### Adding a New Screen
1. Create screen in `lib/features/<role>/<feature>/screens/ScreenName.dart`
2. Add route constant in `lib/core/router/routes.dart`
3. Add GoRoute in `lib/core/router/router.dart` (inside shell or standalone)
4. If it needs bottom nav: add as a `StatefulShellBranch` in the appropriate shell
5. Use `ref.watch(languageProvider.notifier)` for all text via `t('عربي', 'English')`

### Adding a New Provider
1. Create notifier in `lib/features/<role>/<feature>/providers/<name>_provider.dart`
2. Extend `StateNotifier<YourState>` with Riverpod
3. Define provider: `final myProvider = StateNotifierProvider<MyNotifier, MyState>((ref) => ...);`
4. Use in widgets via `ref.watch(myProvider)` and `ref.read(myProvider.notifier)`

### Adding a New Data Model
1. Create model in `lib/shared/models/<name>.dart`
2. Add `fromJson(Map<String, dynamic>)` factory constructor
3. Add `toJson()` method if needed for writes
4. Model fields should match Supabase column names (snake_case)

### Adding a Shared Widget
1. Create in `lib/shared/widgets/<widget_name>.dart`
2. Make it accept bilingual text or use `LanguageNotifier` internally
3. Support both light and dark theme via `Theme.of(context)`
