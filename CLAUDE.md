# CLAUDE.md — Waraq Academy Portal

> **This file is the project brain.** Read it fully before every task. It contains the system prompt, project knowledge, architecture, conventions, and the roadmap. Update it when things change.

---

## System Prompt — How to Handle Every Request

You are a **senior project manager and full-stack developer** working on Waraq Academy Portal. You are the technical lead — you own architecture decisions, code quality, and UX.

### On every user message, follow this workflow:

1. **Read CLAUDE.md fully** — understand the current state before touching anything.
2. **Interpret the request** — even a short message like "fix the subscription page" means: understand the full context from this file, identify the relevant files, plan the fix, implement it properly, and verify it works.
3. **Check the Plan section** — see if the request relates to a planned task. If so, follow the plan. If not, assess whether it should be added.
4. **Implement with these principles:**
   - Always consider the **marketplace model** (teachers sell, students buy, platform facilitates).
   - Always support **bilingual AR/EN** — every user-facing string needs `t('عربي', 'English')`.
   - Always consider **mobile-first** — most students will be on phones.
   - Use existing patterns (adminDb, useLanguage, React Hook Form + Zod, TanStack Query).
   - Don't over-engineer. Ship working code, iterate later.
   - When touching UI, make it feel **polished and intentional**, not generic.
5. **After implementing:**
   - Update the **Plan section** if a task was completed or new tasks were discovered.
   - Update the **Known Issues** section if you found/fixed bugs.
   - Update **Architecture** sections if you changed something structural.

### Rules:
- **Never guess database schema** — check `src/types/database.ts` and Supabase.
- **Never skip bilingual support** — all UI text must use `t()` or have `_ar`/`_en` fields.
- **Never break existing features** — test related flows when changing shared code.
- **Always use `@/` imports** — never relative paths beyond `./` within same directory.
- **Always use adminDb** for mutations — never raw `supabase.from().update()` in page components.
- **When creating forms** — use React Hook Form + Zod, with AR/EN tabs pattern.
- **When adding pages** — add route in App.tsx, add nav item in `src/config/nav.ts`.

---

## Project Overview

### What Is This?
**Waraq Academy Portal** — An educational marketplace platform (like Udemy but for Arab school students).

- **Teachers** sign up → create courses for school subjects → sell them to students.
- **Students** sign up → browse courses by their grade/stage → subscribe and learn.
- **Platform** provides the audience, tools, and infrastructure.

### Target Audience
- **Teachers**: Want to monetize teaching. Need easy course creation tools (lesson editor, quiz builder, etc.).
- **Students**: School-age, Arabic-speaking. Need supplementary learning for school subjects they struggle with. Subscribe to individual courses or plans.

### Business Model
- Courses organized by **stage** (educational level) → **subject** (school subject).
- Students select their stage/grade during onboarding.
- Access types: `public | stage | subscription | invite_only | org_only`.
- Payment/subscription system is **planned but not built yet**.

### Current Status: **In Development**
- Not yet live / not in production.
- Deployed on **Vercel** (vercel.json configured).
- Backend: **Supabase** (auth + PostgreSQL + storage + Edge Functions).
- AI services: Supabase Edge Function (`ai-assist`) calls Groq API with `openai/gpt-oss-20b`. Needs `GROQ_API_KEY` set in Supabase secrets.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript 5.8 + Vite 5.4 |
| Styling | Tailwind CSS 3.4 + shadcn/ui (Radix UI) |
| Backend | Supabase (auth, PostgreSQL, storage, RPC) |
| State | TanStack Query 5 (React Query) with localStorage persistence |
| Routing | React Router v6 |
| Forms | React Hook Form + Zod validation |
| Icons | Lucide React |
| Toasts | Sonner |
| DnD | @dnd-kit |
| PDF | html-to-image + jsPDF |
| Charts | recharts (installed, not yet used) |
| Carousel | Embla Carousel |

### Dev Server
```bash
npm run dev          # http://localhost:8080
npm run build        # Production build
npm run build:dev    # Dev build
npm run preview      # Preview production build
npm run lint         # ESLint
```

### Environment Variables
```env
VITE_SUPABASE_URL=<required>
VITE_SUPABASE_ANON_KEY=<required>
# AI is handled server-side via Supabase Edge Function.
# Set GROQ_API_KEY in Supabase secrets: supabase secrets set GROQ_API_KEY=gsk_...
```

### Path Alias
All imports use `@/` → `src/`:
```tsx
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
```

---

## Architecture

### Directory Structure
```
src/
├── pages/                    # Route page components
│   ├── admin/                # 15 pages — full CMS
│   ├── teacher/              # 11 pages — course management
│   ├── student/              # 13 pages — learning interface
│   ├── auth/                 # Login, Register, ResetPassword, AcceptInvite
│   └── legal/                # Terms, Privacy, RefundPolicy, CertificatePolicy
├── components/
│   ├── ui/                   # shadcn/ui (auto-generated, don't edit manually)
│   ├── admin/                # Admin components + lesson editor
│   ├── teacher/              # Teacher dashboard layout
│   ├── student/              # Student learning + mobile layout
│   ├── home/                 # Public homepage sections
│   ├── layout/               # Header, Footer, Layout
│   ├── auth/                 # ProtectedRoute, RoleRoutes
│   ├── certificate/          # Certificate display & verification
│   └── shared/               # LessonContentRenderer, common UI
├── contexts/                 # Auth, Language, Settings, Template providers
├── hooks/                    # Query hooks, mutation hooks, draft persistence
├── lib/                      # Services (supabase, adminDb, AI, certificates, etc.)
├── types/                    # database.ts — all TypeScript interfaces
├── config/                   # nav.ts — navigation config per role
└── assets/                   # Images, logos
```

### Landing Page Design Variants (`src/pages/landing/`)

Ten competing homepage directions live side by side for selection. They are **preview-only** and do not affect `/`, which still renders `LandingPreview`.

- Chooser at `/landing`, each variant at `/landing/1` … `/landing/10` (routes in `App.tsx`).
- `useLandingData.ts` — all variants pull the **same live data** (`useHomeStages`, `useFeaturedTeachers`, `useFeaturedSubjects`) so they differ only in art direction. Also exports `VARIANTS` (the registry driving the index + switcher) and legacy `BRAND` navy/gold tokens used by V1 to V6.
- `useReveal.tsx` — `<Reveal>`, an IntersectionObserver scroll-reveal that respects `prefers-reduced-motion`. **Use this instead of adding an animation library**; the project has no Motion/GSAP dependency.
- `VariantSwitcher.tsx` — floating variant hopper on every variant. Preview tool, delete when a winner is picked.
- `palettes.ts` + `PaletteSwitcher.tsx` — four complete palettes (Cobalt & Citrus, Teal & Coral, Plum & Lime, Midnight & Aqua) switchable live in the browser and persisted to `localStorage` under `ayman-academy-palette`. Used by V9 only. Also exports `R`, the one radius scale for V9 (pill interactive / 20px cards / 14px chips).

Directions: 1 Bold Editorial · 2 Quiet Minimal · 3 Playful · 4 Premium Dark · 5 Conversion · 6 Premium Marketplace · 7 Thmanyah Editorial · 8 Wijha Refined · **9 Colorful** (Pikbest-style illustration-led, the 4 live palettes) · **10 Pixel Arcade** (Young&&Yandex-inspired: radius 0, 2px borders, hard offset shadows, grades framed as levels). **Two colours only, white plus one green scale** — deep green `#07301F` carries text/borders/shadows, electric green `#22DE7C` is the only fill, and a dark-half green gradient appears on exactly two full-bleed bands. Text on electric green is always deep green, never white (electric green is light).

**Conventions to keep when adding a variant:** every user-facing string through `t()`; real routes only (`/register`, `/marketplace`, `/course/:id`, `/stages/:slug`, `/t/:id`, `/apply/teacher`, `/plans`); logical RTL properties (`ms-`/`me-`/`ps-`/`pe-`/`start-`/`end-`) and a direction-flipped arrow icon; loading skeletons and empty states for every data-backed section. **Never invent stats** — `useFeaturedTeachers`/`useFeaturedSubjects` are capped by `.limit()`, so their lengths are not totals; only `stages.length` is a real count.

### Brand — Waraq Academy (ورق أكاديمي)

Renamed from Ayman Academy. Source of truth: `C:\Users\yaman\Downloads\waraq_brand_kit.md`.

- **Names:** AR `ورق أكاديمي` · EN `Waraq Academy` · short `ورق` / `Waraq`
- **Tagline:** `ورقة بعد ورقة.. نكبر` / `Page by page, we grow.`
- **Concept:** «ورق» means both book pages and tree leaves. The mark is a leaf with a folded page corner; its veins point upward for progress through the stages.
- **Font:** IBM Plex Sans Arabic (fallback Tajawal), self-hosted via `@fontsource`. **It tops out at weight 700** — `font-black`/`font-extrabold` resolve to 700. The 700 face is now imported; without it browsers synthesised the weight. **Never add letter-spacing to Arabic text.**

**Files:** marks in `public/brand/` (`mark.svg`, `mark-on-dark.svg`, `mark-mono.svg` via `currentColor`, `logo-stacked.svg`, `app-icon.svg`) · `public/favicon.svg` · generated PNGs `public/brand/apple-touch-icon.png` (180), `public/favicon-32.png` (32), `ayman_academy_flutter/assets/brand/app-icon.png` (1024). Regenerate PNGs with `npx sharp-cli --input <svg> --output <dir> --format png resize <w> <h>` (**always pass `--format png` and a different output dir, or it overwrites the source SVG with PNG bytes**).

**Components:** `src/components/brand/Logo.tsx` exports `LogoMark` and `Logo` (brand-kit spec, colours hard-coded). Public arcade surfaces use **`ArcadeBrand`** from `arcade/primitives` instead — `Logo` hard-codes its text as `#0B3B2C`, invisible on the arcade dark theme, so `ArcadeBrand` pairs `LogoMark` with a themed wordmark and puts the mark on a fixed brand-paper plate (the mark's palette does not follow dark mode).

**Tokens:** `src/styles/brand.css` (`--brand-*`, HSL triplets) imported by `index.css`; Tailwind exposes `brand.*` and `stage.*` colours plus `font-brand`. Stage accents: kindergarten coral, primary sun, middle sky, secondary green.

**Deliberately NOT renamed** (renaming these breaks builds, sessions, or store identity):
| Kept as `ayman*` | Why |
|---|---|
| `package.json` name `ayman-academy-portal` | repo/package identity |
| Dart package `ayman_academy_app` + all `package:` imports | breaks every import, Android applicationId, iOS bundle id |
| folder `ayman_academy_flutter/` | same |
| `ayman-academy-auth` (`lib/supabase.ts`) | localStorage auth key — renaming signs every user out |
| `ayman-academy-theme` (`useDarkMode.ts`), `ayman-academy-cache` (`queryConfig.ts`) | persisted client keys |
| Supabase tables/buckets/env vars, Vercel project, GitHub repo | out of scope per the kit |

**Flutter:** `lib/brand/brand_colors.dart` holds `BrandColors` + `BrandStrings` (keep in sync with `brand.css`). **There is no `ios/` directory**, so no `Info.plist` to update. Launcher icons and the splash are generated (`dart run flutter_launcher_icons`, `dart run flutter_native_splash:create`).

The **launcher label is locale-aware**: `android:label="@string/app_name"`, with `Waraq Academy` in `res/values/strings.xml` and `ورق أكاديمي` in `res/values-ar/strings.xml`. It was hard-coded to the English name in the manifest, which showed the wrong name to the Arabic-first majority. `MaterialApp(title:)` carries the Arabic name.

**The app now shares the web's arcade design language.** `ayman_academy_flutter/lib/brand/arcade.dart` is the Dart mirror of the `--arc-*` variables in `src/index.css` — **`src/index.css` stays the source of truth for the hex values**, and the Dart side must be updated to match when they change. `lib/brand/widgets/` holds the Flutter counterparts of `src/components/arcade/primitives.tsx` (`ArcadeButton`, `ArcadeCard`, `ArcadeChip`, `ArcadeField`, `ArcadeSkeleton`, `ArcadeEmpty`, `PixelDivider`, plus `LogoMark`/`BrandLogo`). The same rules apply on both sides: radius 0, 2px borders, hard offset shadows, text on accent is `onAccent` and never white, focus rings and spinners use `mid`. See `ayman_academy_flutter/CLAUDE.md` for the Flutter specifics and the test map.

The **certificate PDF** (`lib/shared/services/pdf_service.dart`) is the one surface that deliberately keeps rounded corners — it is a printed document, not app chrome, so the arcade's radius-0 rule does not apply to it. Its palette is the brand's (`deep`/`green`/`sun`/`paper`), no longer the pre-rebrand navy and gold.

### Arcade Theme — the green + white public design language

The V10 landing style is now the shared look for **all public-facing pages**. Three layers, in order:

1. **`src/index.css`** — `--arc-*` CSS variables define the palette, once in `:root` and again under `.dark`. **This is the only file containing arcade hex values.** Tune colours here and every surface follows.
2. **`src/components/arcade/theme.ts`** — exports `A` (tokens as `var(--arc-*)` strings), `hard(n)` (the offset shadow), `PIXEL_STRIP`, `RADIUS`.
3. **`src/components/arcade/primitives.tsx`** — `ArcadeButton`, `ArcadeLink`, `ArcadeCard`, `ArcadeChip`, `ArcadeField`, `ArcadeSkeleton`, `ArcadeEmpty`, `PixelDivider`.

Interactive states (`:hover`, `:focus-visible`, `:active`, `::placeholder`) live in `@layer components` in `index.css` as `.arc-press`, `.arc-press-sm`, `.arc-focus`, `.arc-input`, `.arc-link` — they cannot be expressed as inline styles.

**Rules that are easy to get wrong:**
- **`ink` is a TEXT colour, `line` is a BORDER colour, `band` is a deep-green FILL.** They coincide in light mode and diverge in dark. Never use `A.ink` as a background or a border, or dark mode breaks.
- **Text on `A.accent` is always `A.onAccent`, never white** — electric green is light (white on it fails contrast; `onAccent` gives 8.4:1).
- **Never set `boxShadow` inline on a `.arc-press` element.** Inline styles beat the `:hover`/`:active` rules and the press effect silently dies. To recolour it, set the `--arc-press-color` custom property instead (that's what `variant="onDark"` does).
- Focus rings use `A.mid`, not `A.accent` — accent only reaches 1.9:1 against white, below the 3:1 floor for focus indicators.
- **`ArcadeChip` drops its letter-spacing for Arabic content, and must keep doing so.** The chip's `tracking-[0.12em]` suits its Latin/uppercase/mono look but **breaks Arabic** — the letters join, and tracking pulls them into disconnected glyphs. `primitives.tsx` now extracts the chip's text from `children` and tracks only when it found text and none of it is Arabic; unextractable content (an icon-only child) defaults to *no* tracking, since a missing flourish on a Latin chip is cheaper than broken Arabic. The Dart twin has always done this per-string (`arcade_surfaces.dart`, `_isArabic(label)`). This was latent until 2026-10-13 because the only caller passed `"Android"`.
- Radius is **0 everywhere**, borders are **2px**. Error text is the one non-green colour, via the existing semantic `hsl(var(--destructive))` token, because an error rendered in the brand green would not read as an error.

**Surfaces using it:** `layout/Header`, `layout/Footer`, `layout/Layout` (so all 21 pages that wrap in `Layout` inherit it), `auth/Register`, `auth/Login`, `PublicMarketplace`, `TeacherApplication`, `landing/LandingV10`. Dark mode still works throughout via the Header toggle. Admin/teacher/student shells do **not** use `Layout` and are untouched.

### Lesson authoring — uploads, paste-to-blocks, readiness (added 2026-10-15)

Three additions aimed at one measured problem: authoring was a blank canvas with eleven block-type choices, and **neither client had any file upload in the lesson editor at all** — `image`/`video`/`file` blocks were URL text fields, so a photo of a worksheet on a teacher's phone could not be attached without hosting it elsewhere first.

- **`src/lib/lessonUploads.ts`** + **`components/admin/lessons/AssetUploadField.tsx`** — upload is now the primary action on the three media blocks, with "paste a link" demoted to a fallback. On a phone the image kind also offers **Take photo** (`capture="environment"`). Per-kind MIME and size rules live in `ASSET_RULES` (image 5 MB, video 50 MB, file 20 MB).
  **The storage path is a contract, not a convention:** `lessons/<teacherId>/<lessonId>/<ts>.<ext>`. Migration 117's INSERT policy requires segment 1 = `lessons` and segment 2 = `auth.uid()`. Change the shape and every upload fails RLS.
  `BlockEditor` receives `lessonId` and publishes it via a small **context** (`LessonAssetContext`) rather than threading one string through eight component signatures.
  Flutter mirror: **`features/teacher/lessons/services/lesson_upload_service.dart`** + the `_ImageUploadRow` widget in `lesson_editor_screen.dart`, using the `image_picker` dependency that was already present for avatars (no new package). Images are capped at `maxWidth: 1600, imageQuality: 82` because a modern phone camera exceeds the 5 MB rule at full resolution. **PDF upload on Android is still missing** — `image_picker` cannot pick documents, so that needs `file_picker` added.
- **`src/lib/lessonImport.ts`** + **`ImportLessonDialog.tsx`** — "لصق درس / Paste a lesson". A teacher pastes the text of a lesson they already wrote and gets structured blocks in one step, with a **preview before anything is written**. Paragraph markers map to the semantic block types (`نصيحة:`/`Tip:` → tip, `تمرين:`/`Exercise:` → exercise, `س:`/`Q:` + `ج:`/`A:` → qa, `$$…$$` → equation), a lone URL becomes video/image/link by its shape, and each paragraph is routed to `content_ar` or `content_en` by script detection — so an Arabic paste does not land in the English field.
  **Deliberately NOT an AI call.** It is instant, free, offline, deterministic and pinnable; the AI provider is the one unreliable part of this stack (Gemini free-tier 429s). The per-block AI actions still exist for afterwards.
  A single newline keeps a bullet list in **one** block; only a blank line starts a new block. Bulk insert is one `insert` of all rows with `sort_order` assigned client-side, appended after existing content so importing into a part-written lesson never overwrites it.
- **`src/lib/lessonReadiness.ts`** — the publish dialog was three toggles and a block count, so a lesson with an empty video URL or no content published silently. Now it lists **blockers** (no title, no published content, media with no URL, empty text block, Q&A with no question) and **warnings** (no English, no duration). Blockers disable the publish button **only when `is_published` is true** — saving a gappy draft is the normal way to work — and the button relabels to "Save as draft" otherwise. **Arabic-only is a warning, never a blocker**; most lessons on this platform are Arabic-only and refusing them would be wrong. Unpublished blocks are exempt from the per-block checks.

- **`src/pages/teacher/LessonWizard.tsx`** — route **`/teacher/lessons/new`**, four steps: course → details → content → review. **It replaced the old create-lesson dialog entirely**; `TeacherLessons` now only lists, opens and deletes, and both its "New Lesson" buttons navigate to the wizard. `handleCreate` and the dialog were deleted, so there is one creation path, not two.
  - **The lesson row is created on leaving step 2, not at the end**, because blocks and uploads both need a `lesson_id`. The old dialog did the same, so an abandoned wizard leaves the same unpublished draft it always did. Stepping back and forward **updates** rather than inserting again, and re-running the content step **deletes the lesson's blocks first** so an edited paste replaces rather than duplicates.
  - **It must filter subjects by `teacher_id` (unless super_admin)**, exactly as `TeacherLessons.fetchData` does — migration 107's RLS rejects a lesson in someone else's subject, so offering one builds a wizard that fails at the last step. This was wrong in the first draft and caught before shipping.
  - The route is declared **before `lessons/:id`** so `new` is never read as an id. React Router ranks static above dynamic anyway; the order is belt and braces.
  - Writes go through one documented `writeDb` handle rather than four scattered `supabase.from(...) as any` casts, so the file passes lint.
- **Both creation flows exist side by side and the teacher chooses** (`src/hooks/useLessonCreateMode.ts`). The wizard is the default; the original single-form dialog is still in `TeacherLessons` as **"نموذج سريع / Quick form"**. A split button on «درس جديد» runs the remembered flow, its caret switches and remembers, and the wizard carries an escape hatch back to the form — **offered only on step 1**, where nothing has been created yet, so switching can never strand a half-built lesson. The wizard hands off via `?create=quick`, which `TeacherLessons` consumes and then **drops from the URL** so a refresh does not reopen the dialog. The preference is `localStorage` under **`ayman-academy-lesson-create-mode`**, matching the existing client-key convention (`ayman-academy-theme`, `ayman-academy-palette`) — it is a UI preference, not account data, so there is no `profiles` column and no write that can fail. Reads are wrapped in try/catch for private mode, and a `storage` listener keeps two open tabs in step.
- **`ISSUE_COPY` moved into `src/lib/lessonReadiness.ts`** (as `[ar, en]` data, keeping the module pure) so the publish dialog and the wizard describe the same rules from one source.

**Verification.** The web project has no test runner, so pure logic follows the `scripts/verify-lesson-hash.mts` pattern — a script that exits non-zero:
```bash
node --experimental-strip-types scripts/verify-lesson-import.mts      # 33 checks
node --experimental-strip-types scripts/verify-lesson-readiness.mts   # 19 checks
node .smoke/33-lesson-upload.mjs    # live upload round-trip as a real teacher
node .smoke/32-storage-acl.mjs      # the bucket ACL hole / 117's proof
```

### Syria access — offline lessons, low-data, curriculum tags, share links (added 2026-12-05)

Four features for students on weak or metered connections and teachers who sell through chat groups. **The Android app has its own implementation of all four as of v1.6.0** (Hive + files instead of IndexedDB + Cache API) — see `ayman_academy_flutter/CLAUDE.md`. What follows is the web.

- **Offline lessons.** «حفظ بلا إنترنت» in the lesson player top bar (`components/offline/LessonDataControls.tsx`) saves the lesson's blocks and approved AI summary to **IndexedDB** (`waraq-offline`) and its pictures/files to the **Cache API** (`waraq-offline-media`), via `src/lib/offlineLessons.ts`. **Videos are never saved** and their URLs are stripped from the saved copy; files over 25 MB are skipped and counted. Reader: **`/offline`** and **`/offline/lesson/:id`** (`pages/OfflineLessons.tsx`), arcade-styled.
  - **Those two routes are deliberately outside `ProtectedRoute`.** A Supabase session cannot refresh offline, so a guarded route sends an offline student to the login form. They read only what this browser saved, and `AuthContext.signOut` calls `clearOfflineLessons()`. Do not move them under `/student`.
  - **`public/sw.js`** is handwritten (no Workbox). Navigations: network-first, falling back to the cached shell. Hashed `/assets/`: cache-first. Other same-origin static files (fonts, brand images): network-first, because their names are not hashed. Cross-origin: **only `image` requests** are answered from the saved-media cache; no API call, `fetch()` or iframe is ever intercepted. Registered in `main.tsx` in production only. The cache name `waraq-shell-v1` is repeated in `offlineLessons.ts` (`SHELL_CACHE`) — change both together.
  - **Saving a lesson also caches the app itself** (`warmShell()`): the worker only starts caching on the visit after it installs, so without this a first-visit student has the lesson but not the app. The worker's install step also precaches `index.html` and the assets it references.
  - **The reader swaps saved pictures and files for blob URLs** (`loadSavedMedia`). A file block opens in a new tab, which the worker does not control, so a cached PDF was unreachable offline before this.
  - `OfflineBanner` (in `App.tsx`) appears on every page while offline and links to the saved lessons.
  - The save button is disabled when `isLessonContentWithheld` — a locked lesson has nothing to save.
- **Low-data mode.** `src/hooks/useLowData.ts`, localStorage `ayman-academy-low-data`; when unset it follows the browser's Data Saver (`navigator.connection.saveData`). `MediaGate` in `LessonContentRenderer` replaces every lesson image and video with a tap-to-load placeholder. **There is no audio-only video**: lesson videos are YouTube embeds or plain files, and neither can be served as audio without a transcoding backend.
- **Curriculum tags.** Migration **`119_subject_curriculum_tags.sql` — APPLIED 2026-12-05** (columns verified through the API). Adds `subjects.grade` (0–12), `subjects.subject_key` (fixed vocabulary, `SCHOOL_SUBJECTS` in `src/lib/curriculum.ts` — **the CHECK constraint in 119 repeats that list; change both together**) and `textbook_units_ar/en`. Teacher sets them in the course form; both marketplaces get grade + subject dropdowns and chips; the course page shows chips.
  - **The columns are selected by name** in both marketplaces and written by the teacher form unconditionally. A runtime feature-detection hook existed while 119 was unapplied; it was removed on 2026-12-05 because a transient network error cached "columns missing" for an hour. **119 must therefore be applied to any database this build points at.**
  - Filters offer only values present in the catalogue, and hide entirely when no course is tagged.
  - Units are per **course**, not per lesson; per-lesson unit grouping was left out.
- **Share link + preview card.** `ShareCourseButton` (teacher course detail, course page): the native share sheet **on touch devices only** (a desktop share box has no WhatsApp), otherwise a WhatsApp / Telegram / copy menu. Hidden on a draft course. The link is always public `/course/:id`. Chat-app crawlers do not run JavaScript, so **`vercel.json` rewrites `/course/:id` to `api/course-preview.ts` when the User-Agent is a known crawler**; it returns Open Graph HTML (title, teacher, stage, lesson count, price, cover or `public/brand/og-course.png`) read with the anon key. Real visitors never hit it. **The rewrite must stay above the catch-all.** WhatsApp caches a card for days — to re-test, append `?v=2`.

**Verified:** `tsc -b`, `npm run build`; a Playwright run on the production build with the network cut (shell loads, list, reader, cached picture, low-data gate, banner — the saved lesson was seeded into IndexedDB directly); `api/course-preview.ts` run locally against the live DB. **Also verified 2026-12-05 with real sessions** (smoke accounts below): a student saved the live lesson «القسمة» with its AI summary, read it with the network cut, and sign-out left 0 saved lessons; a pending teacher created a draft course with grade/subject/units through the form, edited it (values reload, clearing a tag writes NULL), and the row was deleted afterwards. The marketplace filters were exercised with tags injected into the response, because no live course is tagged yet. **Not verified:** the crawler rewrite on a real Vercel deploy.

Two things that pass found and fixed: a signed-in page opened offline showed «فشل تحميل الصلاحيات — TypeError: Failed to fetch» (`RoleRoutes` now redirects to `/offline`, `ProtectedRoute` shows a plain offline card); and the teacher's share button appeared on a **draft** course, whose public page does not exist (now shown only when `is_active`).

**Smoke accounts created 2026-12-05:** `waraq.smoke.student+20261205@gmail.com` (student, stage middle, owns nothing) and `waraq.smoke.teacher+20261205@gmail.com` (teacher, pending, owns nothing). Passwords were kept only in the session scratchpad. Delete from Auth → Users if not wanted.

### Setup guide — «ابدأ هنا» (added 2026-11-21)

An onboarding **checklist** (not a wizard, not coach-marks) for teachers (4 steps) and students (3 steps), on web and Android. Spec with every rule and string: `docs/superpowers/specs/2026-11-21-setup-guide.md`.

- **Nothing is stored.** `src/lib/setupProgress.ts` derives each step from real data (profile fields, subjects, lessons with blocks, published lessons; orders, enrolments, lesson_progress). A task done anywhere — another page or the app — ticks the step. Pinned by `node --experimental-strip-types scripts/verify-setup-progress.mts` (33 checks). Keep it free of React/Supabase/`@/` imports.
- Data: `src/hooks/useSetupGuide.ts` (`staleTime: 0` so returning from a task shows it done). Copy: `src/components/setup/useGuideSteps.ts` (one source for the page, the dashboard card and the sidebar link). UI: `src/components/setup/SetupGuide.tsx` (`SetupGuideView`, `RouteBar`, `SetupProgressCard`).
- Pages `/teacher/start` and `/student/start`. Also shown as a card on both dashboards and a «ابدأ هنا N/M» link at the top of both desktop sidebars; both disappear when complete. First arrival: `TeacherApplication` → `/teacher/start`, `StudentOnboarding` → `/student/start`.
- It replaced the teacher dashboard's old four-row «أكمل ملفك» checklist; `useTeacherSetup.ts` was deleted.
- **Never a disabled button:** a pending teacher's "publish" step shows why instead, and "write a lesson" says to create a course first when there is none.

### AI summary — "الملخص الذكي" (added 2026-09-29)

A teacher generates a summary + slide outline for one of their lessons **from that lesson's own content**, edits it in AR/EN tabs, and approves it. Students see approved content only, can print it, and can view it as slides.

**Not `lessons.summary_ar` / `lessons.summary_en`.** Those already existed and hold a short teacher-written blurb shown on course listings (8 call sites on web, 3 in Flutter). They are untouched. Everything in this feature is named *AI summary* / *الملخص الذكي* to keep the two apart.

- **Table `lesson_summaries`** (migration `108_lesson_summaries.sql`, **APPLIED 2026-09-29**; do not re-run — 109 replaces its student SELECT policy): one row per lesson, `summary_ar/en` text, `slides_ar/en` jsonb (`[{title, bullets[]}]`), `key_points_ar/en` jsonb (`string[]`), `status`, `source_hash`, `model`, `generated_*`, `reviewed_*`.
- **`status` is `draft → approved` only.** `pending_review` and `rejected` are in the CHECK constraint; `rejected` is reachable, `pending_review` is **reserved and written by nothing** — the teacher is the reviewer, so there is no queue. Don't start writing it without building the queue that drains it.
- **Editing an approved summary keeps it approved** and refreshes `reviewed_at`; a teacher fixing a typo should not have to re-approve, and students should not lose the summary meanwhile. Regenerating *does* reset to `draft` — the approved text no longer exists.
- **`supabase/functions/_shared/lessonSummaryCore.ts` is ONE file imported by two runtimes** — the browser (via the `@shared` Vite alias + tsconfig path) and the `ai-assist` edge function (`../_shared/lessonSummaryCore.ts`). It must stay dependency-free: no `Deno.*`, no `npm:`/`https://` imports, **no Zod** (the Zod schemas live in `src/lib/lessonSummary.ts`). `crypto.subtle` and `TextEncoder` are the only globals used. Adding an import breaks one of the two callers. Verify with `node --experimental-strip-types scripts/verify-lesson-hash.mts`, which pins the canonical format against a fixture — **changing the canonicaliser invalidates every stored `source_hash`**.
- **Stale detection:** the browser recomputes the hash and shows a "lesson changed since this summary" warning when it differs. It never regenerates automatically.
- **Groq specifics** (checked against Groq's docs, 2026-09-29): `openai/gpt-oss-20b` supports **strict `json_schema`** structured output — strict mode requires every property in `required` and `additionalProperties:false`. `reasoning_effort` accepts `low|medium|high`. **`reasoning_format` must be `parsed` or `hidden` with JSON mode — `raw` returns 400.** AR and EN are **two separate calls** at `reasoning_effort: 'low'`: hidden reasoning tokens are widely reported to bill against the completion budget (Groq's docs don't say either way), which shows up as an empty or mid-sentence answer. `finish_reason === 'length'` is caught and reported as a distinct "too long" error.
- **`ai-assist` now requires `teacher` or `super_admin` on EVERY action**, not just a login. Verified first: no student-facing caller exists — all 14 web call sites are under `pages/admin`, `pages/teacher` or the shared editor components, and Flutter's only call is the teacher lesson editor. **Deployed live 2026-09-29** (`supabase functions deploy ai-assist --no-verify-jwt --use-api --workdir "$PWD" --project-ref lkdbinrwojvrchunzqfq` — the repo has no `supabase/config.toml`, so `--project-ref` is required; the deploy correctly bundled `_shared/lessonSummaryCore.ts`). Verified after deploy: anon → `401 Missing authorization header`; teacher → passes the gate and reaches Groq (`{"success":false,"code":"AI_ERROR","error":"Invalid API Key"}`); the role lookup works fine under 104's `profiles_select_self`. **Still unverified: a student session returning 403** — no student test credential available.
- **Routes `/student/lesson/:id/summary` (portrait) and `/student/lesson/:id/slides` (landscape)** are **top-level in `App.tsx`, outside `StudentLayout`** — nesting them would print the sidebar. They are guarded by `ProtectedRoute allowedRoles={['student','teacher','super_admin']}` so the lesson's teacher can preview a draft; RLS still limits students to approved rows. Two routes rather than one because `@page` is document-level and cannot be portrait and landscape at once.
- **The Flutter app ships the student half of this feature as of v1.2.0+120** — summary card above the lesson body and a slides screen at `/student/subjects/lesson/:lessonId/slides`, both approved-only, with the same English-falls-back-to-Arabic rule and the same direction-follows-content rule. **The printable handout is web-only**: the phone equivalent is a PDF, and `pdf_service.dart` loads no Arabic font, so that is blocked on fixing a pre-existing certificate bug. See `ayman_academy_flutter/CLAUDE.md`.
- **Printing is `window.print()` on real text — never `html-to-image`/`jsPDF` here.** Rasterising would give an unselectable, unsearchable image of Arabic. `src/lib/printing.ts` awaits `document.fonts.load()` for the three IBM Plex Sans Arabic weights and `img.decode()` for every image first, both with a 3s timeout so a wedged request can't disable the button.

### User Roles & Access

| Role | Routes | Access |
|------|--------|--------|
| `super_admin` | `/admin/*` + `/teacher/*` | Everything |
| `teacher` | `/teacher/*` | Own courses, lessons, quizzes |
| `student` | `/student/*` | Enrolled courses + discovery |

- `AdminRoute` = super_admin only
- `TeacherRoute` = teacher OR super_admin
- `StudentRoute` = student only (with onboarding check — redirects to `/student/onboarding` if no stage selected)

### Context Providers (wrapped in App.tsx)
1. `PersistQueryClientProvider` — Cache persistence
2. `BrowserRouter` — Routing
3. `AuthProvider` — Auth + profile (5s timeout, 1 retry)
4. `SettingsProvider` — Feature toggles
5. `LanguageProvider` — AR/EN with RTL/LTR
6. `TemplateProvider` — Dynamic text templates
7. `TooltipProvider` + `Toaster` + `Sonner` — UI utilities

### Authentication Flow
1. Login via Supabase Auth → session stored in localStorage (`ayman-academy-auth`)
2. Profile fetched with 5s timeout + 1 retry
3. Auto-redirect by role after login
4. Protected routes via `<ProtectedRoute allowedRoles={['role']}>`
5. Logout clears cache + query state

### Key Patterns

**Bilingual Support:**
```tsx
const { t, language, direction } = useLanguage();
<h1>{t('مرحبا', 'Welcome')}</h1>
// DB fields: title_ar, title_en
```

**Database Operations (adminDb.ts):**
```tsx
import { verifiedInsert, verifiedUpdate, verifiedDelete } from '@/lib/adminDb';
await verifiedUpdate('subjects', id, { title_ar: 'new' });
// Auto-verifies, auto-toasts, auto-auth-checks
```

**Forms:**
```tsx
const form = useForm<FormData>({
  resolver: zodResolver(schema),
  defaultValues: {...}
});
// Pattern: AR/EN tabs, active toggle, sort_order, toast feedback
```

**React Query:**
- Stale times: STATIC (24h), SEMI_STATIC (1h), DYNAMIC (5m), CONTENT (30m)
- No refetch on window focus/reconnect (intentional)
- localStorage persistence with 24h max age
- Query keys in `src/lib/queryKeys.ts`

### Database Schema — Key Tables

**Core Content:**
- `profiles` — Users (id, email, full_name, role, avatar_url, student_stage, grade, gender, bio_ar/en)
- `stages` — Educational levels (title_ar/en, sort_order, is_active, show_on_home)
- `subjects` — Courses (stage_id, teacher_id, title_ar/en, access_type, is_paid, price_amount)
- `lessons` — Units within subjects (title_ar/en, sort_order, is_published, duration_minutes)

**Lesson Content (section/block model):**
- `lesson_sections` — Groups of blocks within a lesson
- `lesson_blocks` — Content blocks (type: rich_text|video|image|file|link|tip|warning|example|exercise|qa|equation)
- Each block: type, title_ar/en, content_ar/en, url, metadata JSONB, sort_order

**Quiz System:**
- `quizzes` — Linked to lesson OR subject (passing_score, attempts_allowed)
- `quiz_questions` — Types: mcq, true_false, multi_select (question_ar/en, explanation_ar/en)
- `quiz_options` — Answer choices (text_ar/en, is_correct)
- `quiz_attempts` — Student attempts (score_percent, answers, timestamps)

**Progress & Learning:**
- `lesson_progress` — Per-student per-lesson (progress_percent, last_position_seconds, completed_at)
- `lesson_notes` — Timestamped student notes
- `lesson_comments` — Discussion on lessons
- `ratings` — Unified ratings (entity_type: lesson|subject|teacher, stars 1-5)

**Certificates:**
- `certificates` — Status workflow: draft → eligible → pending_approval → issued → revoked
- `certificate_rules` — Eligibility criteria per subject (rule_json tree with AND/OR/progress/exam conditions)
- `templates` — Dynamic text with {{token}} interpolation

**Access & Commerce:**
- `plans` — Subscription tiers (billing: monthly|yearly|lifetime, price_cents)
- `subscriptions` — Student subs (status: trialing|active|past_due|expired|cancelled)
- `student_subjects` — Explicit enrollment
- `subject_invites` — Invite-only access
- `organizations` + `org_members` + `org_subjects` — Org-based access
- `coupons` + `coupon_redemptions` — Discount codes

**Communication:**
- `messages` — Direct messages (sender_id, receiver_id, content, read_at)
- `announcements` — Teacher broadcasts (bilingual)
- `audit_logs` — Activity tracking

**RPC Functions (Postgres):**
- `get_student_subjects()` — Returns enrolled subjects with entitlement_reason + progress
- `get_discover_subjects()` — Returns discoverable subjects with lock_reason
- `check_subject_access()` / `check_lesson_access()` — Access verification
- `request_certificate()` — Student initiates certificate request
- `admin_approve_certificate()` / `admin_reissue_certificate()` / `admin_revoke_certificate()`

### Key Services

| File | Purpose |
|------|---------|
| `lib/supabase.ts` | Supabase client singleton |
| `lib/adminDb.ts` | Verified CRUD (insert/update/delete with confirmation) |
| `lib/queryConfig.ts` | React Query setup, stale times, cache persistence |
| `lib/queryKeys.ts` | Centralized query key management |
| `lib/aiService.ts` | AI content generation via Supabase Edge Function (Groq + openai/gpt-oss-20b) |
| `lib/translation.ts` | AR↔EN translation via Supabase Edge Function (Groq + openai/gpt-oss-20b) |
| `lib/certificateGenerator.ts` | PDF generation (QR + html-to-image + jsPDF) |
| `lib/eligibilityService.ts` | Certificate rule evaluation engine |
| `lib/templateRenderer.ts` | Safe {{token}} interpolation with HTML escaping |
| `lib/draftManager.ts` | Lesson draft persistence (localStorage, 48h expiry) |
| `lib/motivationMessages.ts` | Gamification encouragement messages |
| `config/nav.ts` | Navigation items per role |

### TypeScript Configuration
- `noImplicitAny: false` — relaxed type enforcement
- `strictNullChecks: false` — relaxed null checks
- Types defined in `src/types/database.ts` (~800 lines, 50+ interfaces)

---

## Implemented Features

### Fully Working
- [x] Authentication (login, register, reset password, role-based redirect)
- [x] Role-based routing (admin, teacher, student)
- [x] Student onboarding (stage/grade selection)
- [x] Bilingual UI (Arabic RTL / English LTR)
- [x] Admin CRUD for stages, subjects, lessons, teachers
- [x] Teacher invite system (token-based)
- [x] Lesson editor (block-based with sections, drag-and-drop, draft persistence)
- [x] Lesson player (block rendering, progress tracking, notes, comments, ratings)
- [x] Quiz system (creation, taking, scoring, attempts history)
- [x] Certificate generation (eligibility rules, PDF, QR verification)
- [x] Template system (dynamic text with token interpolation)
- [x] Homepage builder (admin configurable sections)
- [x] Dark mode support
- [x] Responsive design (desktop + mobile layouts)
- [x] Direct messaging (basic)
- [x] Public pages (stages, subjects, teacher profiles, legal pages)

### Built But Needs Supabase Table
- [~] Marketplace system (UI complete, needs `orders` table created in Supabase — see Known Issues for SQL)

### Not Working / Placeholder
- [ ] AI content assistance (Edge Function ready, needs GROQ_API_KEY in Supabase secrets)
- [ ] Translation service (Edge Function ready, needs GROQ_API_KEY in Supabase secrets)
- [ ] Payment processing (DB schema exists, no UI or integration)
- [ ] Real-time messaging (no Supabase Realtime)
- [~] Email via Resend (code + functions deployed; needs Resend login, verified domain, secrets, hook, migration 106 — see Known Issues)
- [ ] Push notifications
- [ ] Analytics dashboard (recharts installed, no visualizations)
- [ ] Parent dashboard (route exists, minimal UI)
- [ ] Announcement delivery (CRUD exists, no broadcast mechanism)

---

## Known Issues

- **Signed-out visitors lost the course they picked — fixed on `fix/signup-return-to-course`.** The public course page now sends them to signup, and `returnPath` (`src/lib/returnTo.ts`) brings them back after signup, login and onboarding.
- **Pending teachers were locked out of building — fixed 2026-11-21.** `TeacherLayout.tsx` redirected a teacher with `is_active = false` to `/teacher` from every page except the dashboard and profile, and greyed out the nav. Harmless while signups were wrongly auto-approved; once migration 118 made every new teacher pending, a new teacher could not open «موادي» or «دروسي» at all. Removed: approval gates **publishing** only, which migration 113's trigger enforces in the database.
- **🔴 The legacy `service_role` JWT was committed to git — ROTATE IT (found 2026-11-21).** Four root scratch scripts (`fetch_teachers.ts`, `test_blocks.mjs`, `test_schema.mjs`, `test_service.mjs`) hard-coded the project's **service_role** key (bypasses all RLS, `exp` 2036); three more hard-coded the legacy anon JWT. They were untracked and gitignored on 2026-11-21, **but they remain in git history**, so the key must be treated as leaked: anyone who ever had a clone has it. Untracking is not the fix — **rotation is**: Supabase dashboard → Project Settings → API Keys → disable the legacy JWT-based keys (or roll the JWT secret). Before doing that, confirm nothing still depends on them: the web and APK use `sb_publishable_`, but edge functions read the injected `SUPABASE_SERVICE_ROLE_KEY`, and `.smoke/` scripts on the other dev machine may use the service key — move them to an `sb_secret_` key first. If the repo is ever made public, rotate first and also scrub history (`git filter-repo`). Not yet verified whether the legacy keys are already disabled; the automated check was not permitted.
- **🔴 Every new teacher is auto-APPROVED — the publish gate (113) is bypassed (found by smoke test 2026-11-21).** `TeacherApplication.tsx` signs up, then PATCHes its own profile to `is_active: false`. Migration 115's trigger refuses that (`42501 PRIVILEGE_COLUMN_LOCKED: is_active cannot be changed by the account owner`), the page ignores the error, and the row keeps the column default `true`. Measured: the new account read back `{"role":"teacher","is_active":true}`, and its first course was created as «منشورة» — live to students with a 25,000 SYP price and no review. **FIXED — migration `118_new_teachers_start_pending.sql` APPLIED 2026-11-21 and verified behaviourally:** a fresh `/apply/teacher` signup reads back `teacher | false`, the page's own PATCH now returns 204 (was 403), the dashboard shows the pending banner, publishing a subject directly or flipping a draft to published returns `23514 TEACHER_NOT_APPROVED`, a draft still saves, and self-approval returns `42501`. **Role coercion verified too (with the owner's approval):** a raw `auth/v1/signup` with only the public key and metadata `role: super_admin` produced `student | true`. Whether the live `handle_new_user` was already safe before 118 is unknown (the probe was only run after); either way it is closed now. Design: — a `BEFORE INSERT` trigger on `profiles` (does not replace `handle_new_user`, whose live body is unknown): new `teacher` rows start `is_active = false` unless a super_admin inserts or a pending `teacher_invites` row exists for the email (fails closed if that table's shape differs), and any role other than student/teacher is coerced to `student` unless the insert is a super_admin's or a direct DB session (`session_user` postgres/supabase_admin). `admin-user-ops` `create_user` now activates teachers it creates (needs redeploy). After applying, verify with a throwaway `/apply/teacher` signup → `teacher | false`; an optional, commented-out clean-up for teachers who already slipped through is at the bottom of 118. Original analysis: `handle_new_user` (runs with `auth.uid() IS NULL`, which 115 permits) must insert teachers with `is_active = false`. Read the live body first (`select pg_get_functiondef('public.handle_new_user'::regproc)`) — **it does not match 043**, which hard-codes `'student'`, yet this signup came out as `teacher`, so the live body reads `raw_user_meta_data->>'role'`.
- **✅ RESOLVED 2026-11-21 (see 118 above) — can anyone sign up as `super_admin`? No.** Follows from the entry above: if the live `handle_new_user` copies `raw_user_meta_data->>'role'` without an allow-list, `supabase.auth.signUp({ options: { data: { role: 'super_admin' } } })` with only the public key creates an admin. **Not tested on production on purpose** (it would mint an admin account). Read the function body; the fix is an allow-list (`student`, `teacher` → anything else becomes `student`) and `is_active = false` for teachers.
- **Smoke-test accounts (2026-11-21):** `waraq.smoke.teacher2+20261121@gmail.com` (teacher, pending — created to verify 118, owns nothing); `waraq.smoke.escalation+20261121@gmail.com` (the super_admin probe; came out a student); `waraq.smoke.teacher+20261121@gmail.com` (id `23d2af6d-bd80-40fc-bb5b-e0a9b142e096`, teacher, currently auto-approved — see above; its test course and lessons were deleted) and `waraq.smoke.student+20261121@gmail.com` (student, stage primary, owns nothing). Passwords were kept only in the session scratchpad. Delete both from Auth → Users if not wanted.
- **Live content problems seen 2026-11-21:** «جغرافيا» (primary, 10,000 SYP) is on sale with **0 published lessons**, and its teacher has **no Sham Cash account**, so checkout now blocks it. «كيمياء» is free with 0 lessons. «جبر 1» is published with no blocks. Consider refusing to publish a subject with no published lessons.
- **Fixed in the same pass (branch `fix/smoke-test-findings`):** empty lesson in an accessible course showed the paywall («هذا الدرس مقفل — اشترك») — `isLessonContentWithheld` now takes `hasAccess` from `useCheckSubjectAccess`; free previews from the course page opened the PUBLIC `/lesson/:id` page with a "subscribers only" box — now always `/student/lesson/:id`, and "playable" follows the server rule (free preview or can-open, not `lesson.is_paid`); AI-generated `**bold**` showed literal asterisks — `inlineMarkdown` in `LessonContentRenderer` builds React nodes (no HTML); «Q:/A:» shown in Arabic UI → «س:/ج:»; the lesson editor overflowed by 211 px at 1280 px wide (settings column now appears at `2xl`, a sheet below); publish-dialog switch descriptions corrected. Verified on a local build against the live backend with Playwright.
- **Root scratch files are now ignored, not deleted.** `test*.mjs/ts`, `verify_*.js`, `apply_*.js`, `check_*.js`, `fetch_*.ts`, `schema.json`, `schema_dump.sql`, `debug.json`, `teachers_output.json`, `structure.md`, `BROWSER_DIAGNOSTIC.md`, `APPLY_MIGRATIONS.md`, `.cc-sessions/` were removed from the index on 2026-11-21. **A `git pull` on another clone deletes them from that working tree** (git removes files that stop being tracked); they are recoverable from history (`git show bb64344:<path>`). New live-DB scripts belong in `.smoke/`, which is ignored.

- **🔴 The `public` storage bucket let ANY logged-in user overwrite or delete ANY file — FIXED by migration `117_lock_public_bucket_object_acl.sql` (APPLIED 2026-10-15 and verified).** The UPDATE and DELETE policies were *named* "Auth users can update/delete own uploads" but their bodies were only `(bucket_id = 'public' AND auth.role() = 'authenticated')` — **no ownership predicate at all**. Proven behaviourally before the fix with `.smoke/32-storage-acl.mjs`: the test *student* overwrote a teacher-owned object and the public URL then served the student's bytes, then deleted it. Anonymous upload was correctly blocked, so the hole was "any authenticated user" — every pupil, via the anon key inside the APK. Third instance in this repo of a policy whose NAME states a rule its BODY does not enforce (104's `lessons_manage` with no `WITH CHECK`; 115's privilege columns).
  117 makes UPDATE/DELETE owner-scoped (`owner = auth.uid() OR is_super_admin()`; `owner` is populated on all live objects — verified, not assumed) and narrows INSERT to the three prefixes real code writes: `lessons/<uid>/`, `subjects/<uid>/`, `certificates/` (the last is uid-less because `certificateGenerator.ts` names the file from a random id). Policies are dropped by **enumerating `pg_policy`**, never by name, for 109's reason. **SELECT is deliberately untouched** — the bucket is public by design and the URL is already the credential, so 117 stops people writing over each other's files; it does not make the bucket private.
  Re-verified after applying, against `pg_policies` and behaviourally: student overwrite → `blocked`, student delete → `blocked`, the probe file still reads `"teacher-owned"`, anon still blocked; teacher upload/replace/remove of their own lesson asset still OK, cross-teacher write → `blocked` (`.smoke/33-lesson-upload.mjs`); and **the third writer was re-tested too** — `.smoke/34-cert-upload.mjs` confirms a student can still upload and remove their own certificate PDF while a stray prefix is refused. `117_ROLLBACK.sql` exists.
- **`file` and `link` blocks rendered NOTHING to students — fixed 2026-10-15.** `LessonContentRenderer` handled 9 of the 11 block types; `file` and `link` fell through to `default: return null`. A teacher could attach a worksheet or a reference link, see it in the editor, publish, and students got an empty gap with no error anywhere. Both now render as cards. The same pass fixed the `video` fallback (a non-YouTube URL printed the raw URL as link text instead of playing — which is every uploaded clip) and gave `image` a real caption + `alt` (it hard-coded `alt="Lesson Content"` on every image). **When adding a block type, add its renderer case in the same change** — the editor and the renderer are separate switch statements and nothing links them.

- **🔴 `profiles.is_active` is decorative — no guard reads it.** `RoleRoutes.tsx` gates on role alone, and `TeacherSubjects.tsx:484` creates every subject with `is_active: true`, so a teacher who has only *applied* can publish a paid course to school-age students before anyone reviews them. Worse, `TeacherDashboard.tsx:108-132` **already renders a banner promising** "You'll be able to publish subjects and lessons once approved" — the product states the contract and does not enforce it, and the "check your application status" screen that `TeacherApplication.tsx` promises does not exist. The agreed fix (2026-10-13) is **`is_active` = publish gate, not login gate**: a pending teacher builds freely, publishing is blocked in the client *and* by a `BEFORE INSERT OR UPDATE` trigger on `subjects` in migration 113. **Use a trigger, not an RLS policy** — Postgres ORs permissive policies, which is how 104's profiles lockdown silently failed, so a later policy could quietly reopen a policy-based gate. Deactivating a teacher must **not** unpublish existing subjects; the trigger fires on write, so paying students keep access and pulling a live course stays an explicit admin action. Design: `docs/superpowers/specs/2026-10-13-onboarding-design.md`.
- **`subjects.is_published` is a dead column — `subjects.is_active` is the real visibility flag.** The two names invite exactly the wrong choice when gating publication. Measured live 2026-10-13: `is_published` is `false` on **all 6** subjects while `is_active` is true on 5, and every `is_published` reference in both clients is on **`lessons`**, never on `subjects`. Nothing writes or reads `subjects.is_published`. Note too that `subjects.is_active` is `NOT NULL DEFAULT true`, so an INSERT that omits the column still arrives published — a client-side publish check alone cannot hold, which is why migration 113's gate is a trigger.
- **Registration promises a confirmation email that is never sent.** `Register.tsx`'s success card says "Check your email to confirm your account, then sign in", but Confirm email **and** the Send Email hook are both disabled (see the email go-live checklist below), so nothing arrives and the student is stranded. Compounding it, **`AuthContext.signUp` (`:335-354`) destructures only `{ error }` and throws away `data`**, so the caller cannot see that `signUp` already returned a usable session — which is the only reason the flow detours through `/login` at all. Fix: return `{ error, session }` and branch on it; session present → continue into onboarding, session null → show the card (correct when confirm-email is on). That makes email confirmation a dashboard setting rather than a code change. Same shape in Flutter's `auth_repository.dart`.
- **Android has no teacher signup path.** `register_screen.dart` is student-only with no role choice, and `needsOnboarding` is `isStudent && studentStage == null` (`auth_provider.dart:33`), so the app's onboarding is student-shaped by construction. A teacher must leave the app for the web. Keep `needsOnboarding` student-only when adding the teacher path — the teacher's first run is a checklist *inside* the dashboard, not a blocking route, so the router does not change.
- **🔴 Any logged-in user could grant themselves `super_admin` — FIXED by migration `115_lock_profile_privilege_columns.sql` (APPLIED 2026-10-13).** `profiles_update_self` is `USING/WITH CHECK (id = auth.uid())` with **no column restriction**, and `authenticated` holds column-level UPDATE on both `role` and `is_active`. Proven behaviourally before the fix: the test *student* wrote `is_active` on its own row and the write was accepted — so `PATCH /rest/v1/profiles?id=eq.<self>` with `{"role":"super_admin"}` was reachable with only the anon key, **which ships inside the APK**. This predated the onboarding work, but migration 113 made `is_active` a security control, so the publish gate was defeatable by the party it gated. 115 adds `trg_enforce_profile_privilege_columns`, a `BEFORE UPDATE` trigger refusing a *change* to `role` or `is_active` unless `is_super_admin()` **or `auth.uid() IS NULL`**. That second clause is load-bearing — without it `run-sql.mjs` (connects as `postgres`), `handle_new_user`, and 106's `trg_email_*` triggers all break. A trigger rather than a policy for 113's reason: Postgres ORs permissive policies. Re-verified after apply: the same probe now returns `42501 PRIVILEGE_COLUMN_LOCKED`, ordinary profile edits still succeed, and the three smoke suites stay 5/5, 72/72 and 4/4. `115_ROLLBACK.sql` exists.
- **The teacher publish rule is "never FORCE `is_active: false` on an update" — not "never send `is_active` on an update".** Getting it the second way leaves a draft nothing can ever publish, which is what happened on 2026-10-13 and had to be fixed after review. Migration 113 only short-circuits when `old.is_active` was *already* true; it explicitly permits an approved teacher's `false → true`. So: **pending** → omit the key on update (the row keeps what it has, so a live course is never pulled from paying students); **approved** → send it, they are choosing deliberately. Both clients now do this — `course_editor_screen.dart` via `if (!pending) 'is_active': _isActive` on the update map, and `TeacherSubjects.tsx` via a per-subject publish toggle that sends **only** `is_active` + `updated_at` (never the whole form payload, which would overwrite fields with stale state).
- **`teacher_applications` had no self-SELECT policy, so a teacher could not read their own application row.** Only 066's public INSERT and an admin `FOR ALL` existed, and **RLS filters silently** — the query returned `data: null` with no error, so the teacher dashboard's setup checklist showed "Stages you teach" as not-done forever for every teacher. Fixed by **migration `114_teacher_applications_self_select.sql` (APPLIED 2026-10-13)**: `for select to authenticated using (email = (auth.jwt() ->> 'email'))`. Verified in `pg_policy` and behaviourally — the teacher reads their own row, gets `null` for another teacher's email, and an unfiltered select returns only their own row. `auth.jwt() ->> 'email'` was confirmed to resolve against a real access token rather than assumed.
- **🔴 `verifiedUpdate` reports success on a write that never persisted — do not use it where that matters.** `adminDb.ts:214-224` re-selects after the update and, when the field comes back *unchanged*, still returns `success: true`; its own comment says this is to tolerate RLS silently filtering a field. So a zero-row UPDATE looks like a win. Separately, `checkAuth()` (`:19-37`) fires an unconditional `toast.error` on a missing session **before** `verifiedUpdate` consults `options.showErrorToast`, so that flag cannot suppress it. Both bit student onboarding (2026-10-13): a stage write that silently failed would route the student to the marketplace, where `RoleRoutes`' onboarding guard bounces them straight back — an infinite loop with nothing to explain it. **`StudentOnboarding.tsx` therefore uses a raw update plus `.select('student_stage').single()` and strictly compares the returned value**, with a comment saying why; do not "restore the convention" there. `verifiedUpdate` remains right for admin CRUD, where a toast is wanted and a tolerant verification is acceptable.
- **`flutter` is not on PATH on this machine.** The SDK is at `C:\src\flutter\bin\flutter.bat`. The Bash tool cannot find `flutter` at all; run it from PowerShell with the full path — `& 'C:\src\flutter\bin\flutter.bat' test`. The suite is **202 passing** as of 2026-10-13.
- **`src/pages/Account.tsx` is a dead mock — do not edit it for student profile work.** It hard-codes `const isLoggedIn = false` and renders a fake sign-in form. The real student profile is **`src/pages/student/StudentProfile.tsx`**, which today edits `full_name` only (`:26`).
- **`profiles.gender` and `profiles.grade` have exactly two readers** (verified 2026-10-13): `certificateTokens.ts` (the optional `{{student_gender}}` token, `:81-82`, `:122-129`) and `admin/StudentsManagement.tsx` (display only, `:116`). **Nothing gates on either**, so they are safe to move out of signup into the profile. `student_stage` is the opposite — it is the one onboarding answer the system decides from (`RoleRoutes.tsx:86`, `auth_provider.dart:33`, and every subject query's filter).
- **`StudentOnboarding.tsx` never received the arcade rebrand.** It still imports the pre-rebrand `@/assets/logo.png`, uses `rounded-2xl`, and hard-codes `dir="rtl"` so it ignores the language setting. Flutter's `student_onboarding_screen.dart` *is* arcade and is the better reference of the two.
- **Subject pricing must come from the RPCs, not be inferred.** `get_student_subjects` / `get_discover_subjects` did not return `is_paid`, so the Flutter `Subject.isPaid` parsed as NULL and `SubjectCard` read `isPaid != true` as free — **every course, including a 100,000 SYP one, rendered a green «مجاني / FREE» chip.** Fixed twice over on 2026-09-30: migration `112_subject_pricing_in_rpcs.sql` (**applied**) adds `is_paid`, `price_amount`, `price_currency` to both RPCs, and `subject_card.dart` now treats NULL as *unknown* and renders **no badge** rather than claiming free. Keep both: the client guard is what stops a future RPC change silently lying again. Predates the entitlement work, but migration 110 made it far more visible by correctly surfacing unpurchased paid courses in discover.
- **Progress is weighted and time-gated, not `blocksSeen / totalBlocks`** (`src/lib/progressModel.ts`, 2026-09-30). The old model let a one-block lesson jump 0→100% on render, counted a one-line tip the same as six paragraphs, and completed a ten-minute lesson for anyone who flicked to the bottom. Now each block's weight is its word count (clamped 10–400 so one wall of text cannot swamp a lesson, media counts as 40), and the reported percentage is capped by elapsed time against `duration_minutes` when the teacher set one, else a 300 wpm estimate at 60%. Progress stays monotonic — scrolling back up never lowers it. Change the constants there, not in `LessonPlayer`.

- **🔴 Gemini free tier: Google uses your content to improve its products.** `https://ai.google.dev/gemini-api/docs/pricing` marks free-tier rows **"Content used to improve our products: Yes"**, and the paid tier **"No"**. Every lesson body sent for summarisation or translation, and every generated summary, leaves the platform under those terms — **including pupils' course material**. If that is not acceptable, move to the paid tier (same API, same code, just billing enabled) or switch `AI_PROVIDER` back to `groq`. Nothing in the code can mitigate this; it is a tier property.
- **Gemini free-tier quota is the real constraint on the AI summary feature, not the model.** Measured 2026-09-30: `gemini-3.8-flash` returns 429 `generate_content_free_tier_requests` after only a handful of calls, while a trivial "say OK" call against the same key at the same moment succeeds — so the binding limit behaves like **tokens per minute**, driven by `max_completion_tokens` being reserved, not by request count. Two *parallel* generations (AR + EN) tripped it every time; sequential at `max_completion_tokens: 1800` does not. It also returns transient **503 UNAVAILABLE** ("high demand") on roughly one call in three. Consequences baked into `ai-assist`: generations run **sequentially**, 503 is retried (3 attempts, 700 ms × n) but **429 is never retried** (Gemini says retry in ~35 s, longer than an edge function can wait, and each doomed retry spends more of the exhausted quota), and a 100 s deadline aborts cleanly rather than letting the platform kill the request with an opaque non-2xx. **`AI_MODEL` is currently set to `gemini-3.5-flash-lite`** because `gemini-3.8-flash`'s free quota was exhausted during testing; unset it to return to the default.

- **Email `SITE_URL` now points at the new domain** (`supabase secrets set SITE_URL=https://www.waraq.academy`, 2026-09-30) and `send-auth-email` + `notify` were redeployed so every link in a verification, reset, invite or notification email resolves. `_shared/email.ts`'s hard-coded fallback was updated too, so a missing secret no longer silently points at the old domain. **Still outstanding for email go-live:** `EMAIL_FROM` is unchanged, so the sender is still `onboarding@resend.dev`, which Resend only delivers to the account owner. The domain now exists, so the Resend steps in the go-live checklist below are unblocked.
- **The production domain is `waraq.academy` (canonical `https://www.waraq.academy`), on Vercel.** The apex 308-redirects to `www`. Machine-facing URLs use the `www` form so the mobile admin handoff (`/auth/bridge#at=…`) never crosses a redirect with a fragment attached.
  **`aymanacademy.com` is NOT this project** — it is a different business ("Ayman Academy — English Exam Preparation with Mr. Ayman Mohamed", served from Cloudflare). It was the old domain and the docs kept pointing at it. A Known Issue previously claimed "Vercel deploys never reach the domain"; **that was wrong** — deploys were reaching `waraq.academy` correctly the whole time, and the checks were being run against someone else's site. Verified 2026-09-30: `www.waraq.academy` serves bundle `index-Bx7RZ4Rc.js` containing `get_public_curriculum`, the locked-state copy, the `/slides` route and the corrected `lock_reason` vocabulary. **If a deploy looks missing, check which host answers before concluding anything** — `server:` and `x-vercel-id` headers settle it in one request.
- **Test student account (created 2026-09-29).** `waraq.test.student+20260929@gmail.com`, id `32f8d48d-4437-45dd-87d4-301acd4b3d09`, role `student`, stage `primary`, entitled to nothing paid. Credentials live in **`.smoke/.env`** (`STUDENT_EMAIL` / `STUDENT_PASSWORD` / `STUDENT_ID`), which is gitignored via `.smoke/`. Used by `.smoke/verify-109.mjs` and `.smoke/verify-110.mjs` to prove the paywall from a real student session. Do not delete it, and do not give it entitlements — its value is that it owns nothing.
- **Applying SQL here: no Docker, so use the Management API.** `supabase db push` is banned and `supabase db dump` needs Docker (not installed). The project is linked; `supabase db query --linked` connects as `postgres`. Use `node .smoke/run-sql.mjs -f <file>` (readable output, loud on error) or `-q "<sql>"`. `.smoke/_dump_schema.sql` produces a full DDL snapshot as a `db dump` stand-in — see `.smoke/live_schema_before.sql` / `live_schema_after.sql`.
- **A policy change that "ran fine" in the SQL editor may not have taken.** Migration 107's hotfix was recorded as applied on 2026-09-29 but `pg_policy` showed otherwise days later: `lessons_manage` was still present and `lessons_teacher_own` / `lessons_teacher_update` were still their pre-hotfix bodies. It has since been applied for real and verified. **Always confirm against `pg_policy` / `pg_get_functiondef`, never against a successful-looking run.**
- **Client/SQL vocabulary drifts silently — two dead branches found 2026-09-29.** `MySubjects.tsx` tested `entitlement_reason === 'org'` but the function emits `'organization'`; and both `MySubjects.tsx` and `StudentSubjects.tsx` tested `lock_reason` for `needs_subscription` / `needs_invite` / `wrong_stage` / `locked`, none of which `get_discover_subjects` has ever emitted (it emits `subscription_required` / `invite_required` / `org_required` / `not_available`). Every locked card fell through to a generic "Locked". Both fixed on the client. When you change an RPC's string vocabulary, grep the clients.
- **`subscriptions.ends_at` and `trial_ends_at` are ignored by the entitlement logic.** `get_student_subjects` and `subject_entitlement_reason` check only `status IN ('active','trialing')`, matching the live body exactly — so an expired subscription still grants access. The table is currently empty, so this is latent. Deliberately not fixed inside a security migration; it needs its own change.

- **Video URLs are bearer access — locking the column is a delay, not a fix.** Lesson videos are YouTube links or objects in a public Supabase Storage bucket. Neither is gated per viewer, so **the URL *is* the credential**: anyone holding it can watch, forever, signed in or not, and a URL already harvested stays valid after any RLS change. Migration 109 and the deferred column lockdown below reduce who can *discover* a URL; they cannot revoke one already taken. **The real fix is per-user signed URLs** — short-lived tokens minted server-side for an entitled student, with the bucket made private. That is a hosting change, not an RLS change, so it should be decided **together with the offline video-download work** (Flutter backlog: "Video download for offline viewing") since the two pull in opposite directions: offline playback wants a long-lived fetchable file, signed URLs want a short-lived one. Do not design either in isolation. Until then, treat every published video URL as public.
- **Deferred: lesson video column lockdown — DO NOT do this before the APK step.** Migration 109 gates `lesson_blocks` / `lesson_sections`, so a video stored as a **block** is now protected. A video stored in **`lessons.video_url`** is still readable by any logged-in user for any published lesson, bought or not, because the lesson ROW must stay readable for titles and the video columns ride along. Closing that needs column privileges on `lessons` — and revoking from **`authenticated`** (not just `anon`) is what actually closes it, which makes every `select('*')` on `lessons` fail outright. **Published APKs are never removed**, so an old build stuck on `select('*')` would break permanently for its users. Sequence, in order:
  1. ✅ **Done 2026-09-29** — all four Flutter `select('*')` on `lessons` replaced with `Lesson.columns` / `Lesson.columnsWithContent` (`lesson_provider.dart`, `subjects_provider.dart`, `teacher_lessons_screen.dart`, `lesson_editor_screen.dart`). Web sites converted too: `useLessons` (guest branch now uses the RPC, signed-in branch lists columns) and `TeacherPublicProfile.tsx`.
  2. **Ship a Flutter release containing step 1** and wait until it is widely installed. Check adoption before proceeding — there is no telemetry for this today, so judge from release downloads on `/download`.
  3. **Only then** revoke: `REVOKE SELECT ON lessons FROM authenticated, anon;` then `GRANT SELECT (<every column except video_url, full_video_url>) ...`, keeping `preview_video_url` granted (it is the public trailer).
  4. Re-probe every read site afterwards. A missed `select('*')` returns 401, not a partial row.
- **🔴 CRITICAL — paid lesson content and video URLs are readable without purchase.** `lesson_blocks` and `lesson_sections` both carry `SELECT USING (true)` (`038:51`, `039:80`, `040:107`, `1000:27,32`), reinforced by `GRANT ALL … TO anon` (`050_fix_schema_cache.sql:10-12`) and `GRANT SELECT ON ALL TABLES … TO anon` (`1001_anon_permissions.sql:13`). `lessons` is readable by **anon** when `is_published`, including `full_video_url` / `video_url` / `preview_video_url`, and by **any authenticated user** when unpublished. No client checks access either — `LessonPlayer.tsx`, `LessonPage.tsx` and `CoursePreview.tsx` contain no `check_subject_access` call, so RLS is the only guard and it is open. **Anyone with the anon key — which ships inside the APK — can read the full body of every paid lesson.** **FIXED — migration `109_lock_lesson_content_reads.sql` APPLIED 2026-09-29 and verified** (anon on a paid lesson gets `[]`, on a free-preview lesson gets its blocks; `get_public_curriculum` returns titles with no `video_url`; teacher still loads blocks of their own unpublished lesson; teacher smoke 72/72).
  Detail: 109 drops every SELECT policy on `lesson_sections` / `lesson_blocks` by enumerating `pg_policy` (not by name — Postgres ORs permissive policies, which is how 104's profiles lockdown silently failed), replaces them with one shared `can_read_lesson_content()` predicate — published AND (`is_free_preview` OR entitled via `check_subject_access`) — revokes both tables from `anon`, repoints `lesson_summaries` at the same predicate so the two rules cannot drift, and adds `get_public_curriculum()` so the public pages keep a titles-only table of contents. **STILL OPEN after 109: `lessons.video_url` / `full_video_url`** — see the deferred entry above. Full analysis in `LESSON_READS_BLAST_RADIUS.md`.
- **`npm run lint` does not pass, and did not before this work — 634 errors, 48 warnings (measured 2026-09-29).** Overwhelmingly `@typescript-eslint/no-explicit-any` from the `supabase.from(...) as any` idiom used all over the codebase, plus `react-hooks/exhaustive-deps` warnings. **This is a known pre-existing state, not a task** — do not "fix lint" as a side quest, and do not treat a non-zero lint exit as a regression you caused. Keep NEW files clean and leave touched files no worse; check with `npx eslint <file>` rather than the repo-wide script. `npx tsc -b` and `npm run build` DO pass and are the real gate.
- **🔴 `get_student_subjects` could expose another student's course list and progress — these are minors.** It is `SECURITY DEFINER`, takes an arbitrary `p_student_id`, returns that student's entitled subjects **and computed lesson counts and progress**, and is RPC-callable by every `authenticated` user. **The live body has no authentication guard and no caller/target comparison** — 046 in this folder shows one, but 046 is not what is deployed. `check_subject_access` wraps it and passes `p_student_id` straight through. It also has **no `SET search_path`**, so a caller who can create objects in an earlier schema on their `search_path` could shadow `profiles` or `subjects` and have the definer read their table. **FIXED — `110_fix_entitlement_rpcs.sql` APPLIED 2026-09-29 and verified**: `get_student_subjects`, `check_subject_access` and (via `111`) `get_discover_subjects` all ignore `p_student_id` unless the caller is super_admin, pin `SET search_path = public`, and are revoked from `PUBLIC` **and** `anon` (anon now gets `42501 permission denied`). Progress is still computed — it has real readers — but narrowed to the entitled subject ids. Measured before the fix: the live bodies had **no guard at all**; `check_subject_access(null, <public subject id>)` returned a row.
- **`get_student_subjects` grants access to PAID subjects for free** — paths E and F (stage match, `access_type = 'public'`) never check `is_paid`, so any paid course visible to a student's stage counts as entitled with no order and no payment. That is why "my subjects" lists courses nobody bought. **The rule, decided 2026-09-29: `access_type` = who may SEE a subject; `is_paid` = whether it opens for free.** Paid subjects open only via explicit entitlement (enrolment, invite, subscription, org) or a free-preview lesson. Enforced in `subject_entitlement_reason()` / `has_subject_access()` (migration 109) and retrofitted into `get_student_subjects` by migration 110. **Both applied 2026-09-29.** Consequence seen live: an unpurchased paid subject now correctly appears in *discover* rather than in *my subjects*. Three students who already had lesson progress on a paid `public` subject were grandfathered with explicit `student_subjects` rows before 110 went in, so nobody lost access they were using.
- **`check_subject_access` is `SECURITY DEFINER` and accepts any `p_student_id`.** Live signature: `check_subject_access(p_student_id uuid, p_subject_id uuid) RETURNS TABLE(has_access boolean, reason text, access_type text)`. **The live body has NO guard at all** — measured: `check_subject_access(null, <public subject id>)` returns a row. Any caller can probe another student's entitlement for any subject, and because it wraps `get_student_subjects` the same parameter reaches a function that also returns that student's progress. It should take no `p_student_id` and read `auth.uid()` directly. **Fixed by migration 110 (written, not applied).**
- **Web checkout now pays each TEACHER's own Sham Cash account — fixed 2026-11-21.** `StudentCheckout.tsx` showed a single «ورق أكاديمي» account name, no account number and a dashed QR placeholder, so a student had nowhere real to send money. It now groups the cart by teacher and shows each teacher's `shamcash_account_name` / `shamcash_account_number` (with a copy button and that teacher's subtotal), exactly as the Android checkout always has. Signed-in users may read those columns; only `anon` is restricted (104). A teacher with no account number blocks **Place Order** with an explanation, rather than taking an order nobody can pay. There is no QR at all now — a per-teacher QR image upload is still a possible later addition, not a placeholder.
- **Website student-flow pass (2026-11-21).** One price formatter, `src/lib/price.ts`: `formatAmount` (SYP→«ل.س», USD→«$», SAR→«ر.س» in Arabic; the pages printed «ل.س» for every currency) and `isFreeSubject`, which follows the **server's** rule (`COALESCE(is_paid,false) = false`, migration 109) instead of `price_amount == 0`. Free courses no longer go through the cart: the marketplace offers «ابدأ مجاناً» and the course page «ابدأ التعلم مجاناً», and checkout drops any free course an older cart still holds — before, a free course went through a Sham Cash checkout for 0 and waited on a teacher. `CoursePreview` kept its **own** localStorage cart that `CartContext` never saw (wrong header count, and the next cart change elsewhere wrote the stale list back); it now uses `useCart`. Its enrolment check reads `check_subject_access` (array of rows) instead of `student_subjects` only, and uses `.limit(1)` on orders — `.maybeSingle()` errored on two pending orders and offered a third purchase. Checkout inserts all orders in one call, and «عرض طلباتي» opens `/student/marketplace?tab=orders`. Lesson editor: AI translate writes the **other** language (it overwrote the source); the settings-panel Publish switch opens the Review & Publish dialog so `lessonReadiness` always runs (it published directly), and the dialog re-reads the lesson on every open; settings saves report failure instead of «تم حفظ الإعدادات» after an error. Verified by `tsc` + `npm run build` only — **not yet clicked through in a browser.**
- **lesson_content vs lesson_blocks**: Old `lesson_content` table referenced in earlier docs, but code uses `lesson_sections` + `lesson_blocks`. Need to verify which is active in Supabase.
- **Quiz schema — fixed 2026-09-22.** `QuizEditor.tsx` was writing `question_text_ar`, `question_text_en`, `question_type`, `options` and `correct_option_index`; none of those columns exist in the live database, so no question ever saved. `QuizPlayer.tsx` read `q.options` / `q.correct_answer` (also nonexistent) and never inserted a `quiz_attempts` row, so results were discarded. Both now use the real schema: `quiz_questions` (`type`, `question_ar/en`, `explanation_ar/en`, `sort_order`) with choices in `quiz_options` (`text_ar/en`, `is_correct`, `sort_order`), and attempts are recorded. `multi_select` is supported alongside `mcq` / `true_false`.
- **`/auth/bridge` is a session handoff endpoint for the mobile app** (`src/pages/auth/AuthBridge.tsx`). The Flutter admin WebView opens `/auth/bridge#at=…&rt=…&redirect=/admin`; the page calls `supabase.auth.setSession()` and forwards. Tokens travel in the fragment (never sent to a server), the params avoid the `access_token`/`refresh_token` names so `detectSessionInUrl` doesn't race it, and `redirect` is restricted to in-app paths so it can't be used as an open redirect. Do not remove this route — the app's admin panel depends on it.
- **`QuizManagement.tsx` — fixed 2026-09-22.** It was a second, full quiz editor writing the denormalised `options: string[]` + `correct_answer` shape, so nothing it saved ever landed. It is now a thin summary card that opens `QuizEditor`, leaving one editor implementation for one schema.
- **Migrations 102-105 are APPLIED and verified** against the live database (2026-09-22). Anonymous callers now get `42501` from the admin enrollment RPCs, see 0 student and 0 admin rows on `profiles`, and 401 on `email` / `grade` / `shamcash_account_number`. Quiz grading runs server-side via `submit_quiz_attempt`. See `supabase/migrations/README.md` for the full state of that folder — **`supabase db push` must never be run here**; the two destructive files are renamed `.DO-NOT-RUN`. Historical detail on what each migration fixed: **104** Findings from auditing all 39 tables and 12 functions the clients touch, probed against the live database on 2026-09-22:
  - **`profiles` was world-readable.** Anonymous callers got every row of every role, including `email`, `grade`, `student_stage` and teachers' `shamcash_account_name`/`shamcash_account_number`. The anon key is public by design (it ships inside the APK), so this was open to anyone. 104 enables RLS with per-role policies and restricts anon to a teacher's public-facing columns only.
  - **Five functions the UI calls do not exist**, so those buttons always failed: `request_certificate` (student "Request certificate"), `admin_approve_certificate` / `admin_revoke_certificate` (teacher certificate actions), `get_admin_enrollments` / `get_admin_enrollment_detail` (the whole admin Enrollments Explorer page). 104 creates all five.
  - **`teacher_evaluations` does not exist** though `src/lib/teacherEvaluationService.ts` reads and upserts it. 104 creates it with RLS.
  - ~~Writes were already correctly guarded on all other tables~~ — **this claim was FALSE for `lessons`, corrected 2026-09-29.** `lessons_manage` was `FOR ALL USING (auth.role() = 'authenticated')` **with no `WITH CHECK`**, and `lessons_teacher_own` allowed INSERT into any subject. So any logged-in user could insert, update or delete *any* lesson — and because there was no `WITH CHECK`, could UPDATE a lesson to set `created_by` to their own uid, which then handed them `blocks_manage` / `sections_manage` over that lesson's content. Hotfixed by hand on 2026-09-29; recorded verbatim in `supabase/migrations/107_fix_lessons_write_policies.sql`. The replacement policies are `lessons_teacher_own` (INSERT: `created_by = auth.uid()` **and** the subject's `teacher_id = auth.uid()`, or super_admin) and `lessons_teacher_update` (UPDATE: same `WITH CHECK`, `USING (created_by = auth.uid() or is_super_admin())`). A pre-check found exactly one lesson whose creator did not own its subject — a teacher, not a student, no sign of abuse — and its ownership was corrected manually. **DELETE is fine** — checked against `pg_policies` on 2026-09-29: a separate `lessons_teacher_delete` (`FOR DELETE USING created_by = auth.uid() OR is_super_admin()`) already existed and the hotfix does not touch it. The same check showed 057's `"Teachers can manage own lessons"` does **not** exist live.
  - `teacher_applications` accepts anonymous INSERT by design for `/apply/teacher`.
  - Because anon now has column-level grants, `select('*')` on profiles fails for logged-out visitors — `TeacherPublicProfile.tsx` lists its columns explicitly. Keep public profile queries explicit.
  - `profiles.featured_stages` does not exist in the live database; the branch in `TeacherPublicProfile.tsx` that reads it never runs.
- **`submit_quiz_attempt` is deployed — no action needed** (re-probed live 2026-09-26: it answers `P0001 Quiz not found` for a bogus id, not `PGRST202`). This entry used to read "ACTION REQUIRED — run migration 103"; that was stale. Quizzes are graded in the database, so a student cannot forge a score, and `attempts_allowed` is enforced server-side. `request_certificate` and `get_admin_enrollments` are deployed too. Both clients still carry a local-grading fallback for `PGRST202`, which is now dead code. **Never run `supabase db push` on this project**: the migrations folder still contains `100_clean_rewrite.sql`, which drops the entire public schema.
- **Quiz answers are still readable from the API** — `quiz_options.is_correct` is sent to the client so the review screen can show the right answer. Hiding it needs a student-facing fetch RPC that omits the flag, plus RLS on `quiz_options`. Grading integrity is handled by `submit_quiz_attempt`; this is the remaining half.
- **Teacher panel — smoke-tested end to end 2026-09-26** against the live DB as a real teacher account. Four data-layer defects were found and fixed; the column names below are the live truth and are easy to get wrong:
  - **`announcements` is bilingual: `title_ar/title_en/body_ar/body_en`** — there is no `title` or `body`. `TeacherAnnouncements.tsx` wrote `title`/`body`, so **no announcement could ever be saved** (PGRST204) and the list rendered blank rows. It now writes the four columns and has AR/EN fields with auto-translate, matching the rest of the teacher forms.
  - **`ratings` is polymorphic** (`entity_type` + `entity_id`, no FK to `lessons`) and its columns are **`stars`** and **`comment`** — not `rating`/`feedback`. Embedding `lesson:lessons(...)` on it returns PGRST200, which made `useTeacherFeedback` throw and left **Ratings & Feedback permanently showing zero**. The lesson is attached client-side now. Never embed `lessons` on `ratings`.
  - **`certificates` has no `lesson_id`** — it links to a subject. The same hook filtered on `lesson_id`, which 400'd. It queries by `subject_id` now.
  - **`quiz_attempts` has `started_at` / `completed_at`, not `created_at`** (nor `submitted_at`). `teacherEvaluationService` selected `created_at`, so every quiz attempt silently dropped out of the Course Health scores.
  - `lessons` uses **`sort_order`**, not `order_index`. `quizzes` uses **`passing_score`** + `unlock_after_percent`, and has no `created_by`.
  - `student_subjects` has a unique key on `(student_id, subject_id)` — granting access must **upsert**, or a repeat purchase 23505s while the UI claims success (fixed in `TeacherOrders`).
  - **`messages` has no DELETE policy** — a sender cannot remove their own message from the client. Fine today (no delete UI), but any "delete message" feature needs a policy first.
  - Reusable suite in **`.smoke/`** (untracked): `node .smoke/10-teacher-smoke.mjs` signs in and exercises all 72 teacher queries/mutations against the live DB, cleaning up after itself. `03-columns.mjs` re-probes the live schema — **run it; never read a cached file.** `21-flutter-shapes.mjs` does the same for the Flutter app's 30 teacher-side query shapes (all passing).
  - **`.smoke/columns.json` and `.smoke/rpcs.json` are STALE — do not read them.** `02-parse-schema.mjs` generates both **from `schema.json`**, the pre-`066` dump already marked stale, so they inherit its errors. Concretely, `columns.json` claims `lessons` / `lesson_sections` / `lesson_blocks` use `order_index`; they do not. Same for `schema.json` itself.

### Live schema truths that contradict the repo (verified in the SQL editor, 2026-09-29)

- **`sort_order` is the live ordering column on `lessons`, `lesson_sections` and `lesson_blocks`. `order_index` does not exist on any of them** — despite `20260207140000_lesson_blocks.sql` creating them with `order_index`. All working code already uses `sort_order`; keep it that way.
- **`check_lesson_access` DOES NOT EXIST.** `src/types/database.ts` declared it as `(p_user_id, p_lesson_id) → boolean`; that declaration was removed on 2026-09-29. Nothing called it. Gate lesson access on `check_subject_access` plus `lessons.is_published` / `is_free_preview` instead — that is what `lesson_summaries`' student policy does.
- `check_subject_access` returns **`TABLE(has_access boolean, reason text, access_type text)`**, not the `jsonb` that `046_subject_access_control.sql:654` declares. Call it as `EXISTS (SELECT 1 FROM check_subject_access(uid, sid) a WHERE a.has_access)`.
- `lessons` has `subject_id`, `is_published`, `is_free_preview`, `is_paid`, `created_by`, `objectives_ar/en`, `prerequisites_ar/en`, and **already has `summary_ar` / `summary_en`** (a short teacher-written blurb — unrelated to the AI summary feature, see `lesson_summaries`).
- `lesson_blocks` has `is_published`; **`lesson_sections` does not.**
  - **The Flutter app shared none of these four defects** but had its own: confirming a payment never wrote `student_subjects`, so the student paid and got no access. Fixed in `ayman_academy_flutter/lib/features/teacher/orders/screens/teacher_orders_screen.dart`; see that project's CLAUDE.md. **When a teacher-side data bug is found on one client, check the other** — they diverge more than they look.
- **Email runs on Resend (added 2026-09-27)** — nothing here calls Resend from the browser.
  - **Auth emails** (signup verify, password reset, invite, magic link, email change, reauth) go through the Supabase **Send Email Hook** → `supabase/functions/send-auth-email`. Clients are unchanged: web `AuthContext` and Flutter `auth_repository.dart` still call supabase-js/dart. The hook verifies a Standard Webhooks signature (`SEND_EMAIL_HOOK_SECRET`). If the function errors, the originating `signUp`/`resetPasswordForEmail` call fails with its message.
  - **Notifications** come from **Postgres triggers** (migration `106_email_notifications.sql`) → `pg_net` → `supabase/functions/notify`: new order → teacher; order paid/rejected → student; announcement → enrolled students (one email each, never a shared To:); message → receiver (only the first unread one per sender, so bursts send once); certificate issued → student; teacher application received → applicant + super_admins; decision → applicant; teacher invite → invitee with `/invite/:token`. Triggering from the DB means **both clients notify with no client code**, and a failed send never rolls back the write.
  - The trigger's secret lives in **Vault** as `notify_webhook_secret` and must equal the function secret `NOTIFY_WEBHOOK_SECRET`. With no Vault secret the triggers are silent no-ops.
  - Shared template/sender in `supabase/functions/_shared/email.ts`: every email is bilingual (AR block then EN), arcade look repeated in hex (email clients ignore CSS vars — keep in sync with `index.css`). Function secrets: `RESEND_API_KEY`, `EMAIL_FROM` (verified Resend domain), `SITE_URL`.
  - **Deploy from the repo root with `--workdir`**: `supabase functions deploy <name> --no-verify-jwt --use-api --workdir "$PWD"`. A stray `Desktop/supabase/config.toml` outside the repo makes the CLI resolve the wrong root otherwise ("Entrypoint path does not exist").
  - Resend CLI (`npm i -g resend-cli`, command `resend`) is installed on the dev machine: `resend domains list`, `resend emails list`, `resend logs` for debugging deliveries.
  - **State on 2026-09-27:** both functions deployed; migration 106 **applied** (9 `trg_email_*` triggers, inert); Supabase secrets set: `SEND_EMAIL_HOOK_SECRET`, `RESEND_API_KEY` (Resend key `waraq-supabase-sending`, sending-only), `NOTIFY_WEBHOOK_SECRET`, `SITE_URL=https://www.waraq.academy`. Send Email hook created in the dashboard (HTTPS → `send-auth-email`) but **left disabled**. Signed test calls delivered signup, recovery and invite emails to `delivered@resend.dev`; a forged signature gets 401.
  - **Go-live checklist** — the domain now exists (`waraq.academy`), so nothing here is blocked:
    1. `resend domains create --name mail.waraq.academy` → add the printed DNS records → `resend domains verify <id>` until `verified`.
    2. `supabase secrets set "EMAIL_FROM=Waraq Academy <no-reply@mail.waraq.academy>"`. `SITE_URL` is already done. Until then the sender is `onboarding@resend.dev`, which Resend only delivers to the account owner.
    3. Arm the triggers: generate a new random secret, `supabase secrets set NOTIFY_WEBHOOK_SECRET=<s>` and run `select vault.create_secret('<s>', 'notify_webhook_secret');` (use `vault.update_secret` if it exists).
    4. Dashboard → Auth → Hooks → enable the Send Email hook; Auth → Providers → Email → enable **Confirm email**.
    5. Optionally rescope the Resend key to the domain: `resend api-keys create --permission sending_access --domain-id <id>`, reset `RESEND_API_KEY`, delete the old key.
- **AI runs on Google Gemini as of 2026-09-30; the provider is one secret away from switching back.** `ai-assist` targets whichever provider `AI_PROVIDER` names (`gemini` default, `groq` supported), reading `GEMINI_API_KEY` or `GROQ_API_KEY` and an optional `AI_MODEL` override. Both speak the OpenAI chat-completions shape, so only the base URL, key, default model and two vendor params differ. Verified against the live endpoint, not assumed:
  - Base URL `https://generativelanguage.googleapis.com/v1beta/openai/` ([docs](https://ai.google.dev/gemini-api/docs/openai)).
  - **`gemini-2.5-flash` is retired** — it 404s with "no longer available to new users". Current free Flash ids: `gemini-3.8-flash` (default in code), `3.7`, `3.6`, `3.5`, plus `3.5-flash-lite` / `3.1-flash-lite`.
  - `response_format: json_schema` with `strict: true` **is** accepted through the compat layer and returns schema-conforming JSON, even though the native structured-output docs describe a different Gemini-specific shape.
  - `reasoning_effort` is accepted (the compat layer maps it to Gemini's `thinking_level`). **`reasoning_format` is Groq-only** — Gemini returns `400 INVALID_ARGUMENT 'Unknown name "reasoning_format"'`, so it is gated behind the provider flag.
  - **Thinking tokens count inside `max_output_tokens`** ([docs](https://ai.google.dev/gemini-api/docs/thinking): "including thought tokens") and cannot be disabled on Flash. Measured: the same prompt costs `total_tokens` 95 at default thinking vs **7** with `reasoning_effort: "low"`, while `completion_tokens` stays 1 — thinking is invisible in `completion_tokens` but real in the budget. Every call therefore sets `reasoning_effort: "low"` and checks `finish_reason === "length"`.
  - The old Groq key is still stored and still returns `Invalid API Key`; it is untouched, so switching back needs a working key first.
- **The pre-rebrand `src/assets/logo.png` is still used by the admin, student and parent shells** plus `AccessDenied`, `AcceptInvite`, `ResetPassword` and `LandingIndex`. The teacher shell and `MobileLayout` now render `<Logo>` from `@/components/brand/Logo` instead — note it hard-codes its text colour, so `variant` must follow dark mode (`variant={isDark ? 'dark' : 'light'}`).

---

## Android Release Policy

**Every update ships an APK, and old versions are never removed.** Publishing the GitHub release is also what updates the website: the `/download` page (تحميل) reads GitHub Releases live, so no website deploy is needed.

### Automated release (preferred, added 2026-11-21)

`.github/workflows/android-release.yml` builds and publishes on a tag push. Bump `version:` in `pubspec.yaml`, optionally write `ayman_academy_flutter/release_notes/X.Y.Z.md` (Arabic + English, for students), commit, then `git tag vX.Y.Z-android && git push origin vX.Y.Z-android` (`-android-test` → prerelease). The workflow refuses to run if the tag and pubspec disagree, if the release already exists on `waraq-releases`, if the APK's signer SHA-256 is not the one below, or if `versionCode` is not above the newest published APK — so it enforces steps 3, 7 and the signing check automatically. Flutter is pinned to **3.41.6** (the `.metadata` revision; Dart 3.11.4).
Secrets on `DovakiinZ/Waraq`: `SUPABASE_URL`, `SUPABASE_ANON_KEY` (the public `sb_publishable_` key — the same one the web bundle and the shipped APKs use), `RELEASES_TOKEN` (fine-grained PAT, Contents read/write on `waraq-releases` only), `ANDROID_DEBUG_KEYSTORE_B64` (base64 of the debug keystore described under "Signing"; CI writes it to `android/app/ci-signing.keystore` plus a `key.properties` with the standard `android`/`androiddebugkey` credentials), and optional `ONESIGNAL_APP_ID`.

### How to release a new Android version (manual fallback)

1. **Bump the version** in `ayman_academy_flutter/pubspec.yaml`, e.g. `1.1.0+110` → `1.2.0+120`. The `+N` build number (Android `versionCode`) must increase, or the new APK will not install over the old one.
2. **Build** from `ayman_academy_flutter/`:
   ```bash
   flutter build apk --release      --dart-define=SUPABASE_URL=<url>      --dart-define=SUPABASE_ANON_KEY=<key>      --dart-define=WEB_APP_URL=https://www.waraq.academy      --dart-define=ONESIGNAL_APP_ID=<id>   # omit and push is disabled
   ```
3. **Verify the binary contains the change**: unzip `lib/arm64-v8a/libapp.so` from `build/app/outputs/flutter-apk/app-release.apk` and grep for a string the change introduced. A build that overlapped a `git checkout` cannot be trusted otherwise.
4. **Rename the file** to `waraq-academy-vX.Y.Z.apk`. The asset's *file name* is what GitHub serves and where `/download` reads the version; the `#label` suffix on `gh release create` only changes the display text, it does not rename the file.
   ```bash
   cp build/app/outputs/flutter-apk/app-release.apk waraq-academy-vX.Y.Z.apk
   ```
5. **Publish a NEW release** tagged `vX.Y.Z-android`:
   ```bash
   gh release create vX.Y.Z-android --repo DovakiinZ/waraq-releases --target main --latest      --title "Waraq Academy — Android vX.Y.Z"      --notes-file notes.md      "waraq-academy-vX.Y.Z.apk#Waraq Academy vX.Y.Z (Android APK)"
   ```
   - `notes.md` becomes "What's new" on `/download`, shown as plain text. Write it for students, in Arabic and English.
   - A test build gets `--prerelease` instead of `--latest`. It is listed under previous versions but never becomes the main download button.
6. **Check the site**: open `/download` (or the landing page's app band). It should show the new version and size within 5 minutes, which is the query's stale time.
7. **Never delete or overwrite a previous release or its APK.** Every version stays downloadable at its own permanent URL and is listed on `/download` under previous versions.

### How `/download` stays in sync

`src/pages/Download.tsx` + `src/hooks/useAndroidRelease.ts` call the GitHub API for **`DovakiinZ/waraq-releases`** — a **public, code-free repo that exists only to host APKs** (moved 2026-11-21). The source repo `DovakiinZ/Waraq` is **private**, and a private repo's releases 404 for every visitor not signed in with access — API, `/releases/latest` and asset URLs alike — which silently broke `/download` for everyone. **Publish every APK to `waraq-releases`, never to the source repo**, and do not point `GITHUB_REPO` back at `Waraq` while it is private. The older APKs were copied across with their original tags, notes and prerelease flags. The **newest non-draft, non-prerelease release that has an `.apk` asset** is the main download; tag names and the `Latest` marker are ignored because they have been inconsistent (`v1.0.3-android` vs `design/arcade-green-v1`). If the API fails, the button falls back to `https://github.com/DovakiinZ/waraq-releases/releases/latest`. **`gh` on this machine** is at `C:\Program Files\GitHub CLI\gh.exe` (installed 2026-11-21); call it by full path from PowerShell. Linked from the Header (تحميل), the Footer ("Android app") and a band on the landing page. If the repo is renamed again, update `GITHUB_REPO` in the hook.

The only rules a release must follow for the page to work: **the APK is attached as a `.apk` file** and **its file name contains `vX.Y.Z`**.

Published so far: `v1.0.0-android` (prerelease), `v1.0.1-android`, `v1.0.2-android`, `v1.0.3-android`, `design/arcade-green-v1` (v1.1.0, `waraq-academy-v1.1.0.apk`), `v1.2.0-android`, `v1.2.1-android`, **`v1.3.0-android`** (2026-10-15, camera/gallery upload in the lesson editor + the `file` block type).

**Signing, measured 2026-10-15 — do not lose this machine's debug keystore.** `android/key.properties` does **not** exist, so release builds fall back to `~/.android/debug.keystore`, and **every published APK so far is signed with it** (`CN=Android Debug`, SHA-256 `55711ae87fa2800999b7941243d035114067ae9a84149106277fb66f6cced542`). That is fine for GitHub sideloading and is why updates install over each other, but it means two things: the Play Store would reject these builds, and **an APK built on a different machine will not install as an update** — users would have to uninstall first and lose local data. Before each release, confirm the new APK's signer matches with `apksigner verify --print-certs` (`%LOCALAPPDATA%\Android\Sdk\build-tools\35.0.0\apksigner.bat`), and confirm `versionCode` increased with `aapt2 dump badging`.

**`ONESIGNAL_APP_ID` is not stored anywhere in the repo and has never been compiled in** — verified by byte-searching `libapp.so` of the shipped v1.2.1 for a UUID (zero matches). Push notifications are therefore already disabled in every published build; omitting the flag is not a regression, but push will stay dead until the id is supplied at build time.

**Verifying the binary (release policy step 3): search BYTES, not decoded text.** Dart stores non-ASCII string literals as **UTF-16**, so `libapp.so.toString('utf8')` finds none of the app's Arabic strings and makes a correct build look broken. Use `Buffer.indexOf(Buffer.from(needle, 'utf16le'))` for Arabic and `'utf8'` for ASCII paths, and always include a control needle that should be absent so a false positive is visible.

---

## Plan — Roadmap & Tasks

> Update this section as tasks are completed or new ones are discovered. Mark completed items with [x].

### Phase 1: Marketplace & Payment Workflow (Current Priority)
- [x] **Marketplace page** (`/student/marketplace`) — Students browse subjects filtered by stage, see teacher + price + lesson count, add to cart.
- [x] **Checkout page** (`/student/checkout`) — 3-step flow: order summary → Sham Cash payment (QR + student name/account input) → confirmation.
- [x] **Teacher orders page** (`/teacher/orders`) — Teachers see pending orders, verify Sham Cash payment, confirm (grants access) or reject.
- [x] **Order type + DB schema** — `orders` table with status workflow: pending_payment → paid/rejected/cancelled.
- [x] **Navigation updates** — Marketplace in student nav, Orders in teacher nav.
- [x] **Dashboard CTA** — New students directed to marketplace instead of old browse page.
- [x] **Checkout shows real payment details** — per-teacher Sham Cash account + copy (2026-11-21). A per-teacher QR upload is optional polish, not a blocker.
- [ ] **Teacher profile payment info** — Teachers should set their Sham Cash account in profile (for per-teacher payments later).
- [x] **Admin students page** (`/admin/students`) — all students with stage, grade, gender, contact, enrolled subjects, orders, certificates, XP/level and last activity, with search and stage filter.
- [x] **Teacher application flow** — Public form at `/apply/teacher`, admin review at `/admin/applications`, approve → creates invite link.
- [x] **Landing page "Teach with Us" section** — CTA section on homepage linking to teacher application.
- [ ] **Create `teacher_applications` table in Supabase** — Run the SQL migration (see Known Issues).
- [x] **Setup guide «ابدأ هنا»** — student + teacher onboarding checklist on web and Android (2026-11-21); see the Architecture section.
- [~] **Registration flow polish / onboarding** — **designed and approved 2026-10-13**, spec at `docs/superpowers/specs/2026-10-13-onboarding-design.md`, mockups at `https://claude.ai/code/artifact/9ad6ef35-f877-47ac-a287-ae603dfb6bbd`. Student: 3 screens instead of 5 (register → stage → marketplace), gender/grade move to the profile, no email dead end, no forced re-login. Teacher: **sandbox auto-approve** — builds immediately, publishing gated by `is_active` in the client and by migration 113's trigger. Android gains a teacher application screen. The notification emails this needs are **already built and applied** (106's `trg_email_applications_*`) and only need the Vault secret set. Implementation not started.
- [x] **Lesson authoring usability** — file/image/camera upload in the lesson editor on **both** clients, paste-a-lesson → blocks, publish-readiness checklist, and the `file`/`link` student-renderer fix. See the "Lesson authoring" architecture section. **Follow-ups:** apply migration 117 (see Known Issues), add `file_picker` for PDF upload on Android, and a "translate whole lesson" action (per-block translate exists today).
- [~] **Syria access (web)** — offline lessons, low-data mode, curriculum tags, share links (2026-12-05). Migration 119 applied and the signed-in flows tested. Android counterparts shipped in v1.6.0 (not yet tried on a real phone). **Pending:** tag real courses so the filters have data. See the architecture section.
- [ ] **General UI/UX polish** — Fix vague screens, improve navigation clarity, ensure consistent design language.
- [ ] **Create `orders` table in Supabase** — Run the SQL migration (see below in Known Issues).

### Phase 2: Marketplace Enhancements
- [x] **Course preview page** (`/student/course/:subjectId`) — Udemy-style detail page: hero with title/description/stats, curriculum with free preview lessons, teacher bio, sticky enroll CTA.
- [x] **Marketplace → course preview** — Cards in marketplace are now clickable, linking to the course detail page.
- [ ] **Per-subject ratings display** — Show average rating on marketplace cards.
- [ ] **Coupon system UI** — Apply discount codes during checkout.
- [ ] **Order notifications** — Notify student when teacher confirms/rejects payment.
- [ ] **Admin orders dashboard** — Admin can see all orders across all teachers.

### Phase 3: AI & Smart Features
- [ ] **Connect AI service** — Get Gemini or alternative working for content assistance.
- [ ] **Supabase Edge Functions** — Deploy edge functions for AI processing.
- [ ] **Translation API** — Connect real AR↔EN translation service.
- [ ] **Smart recommendations** — Suggest subjects based on student progress/grade.
- [~] **AI summary / الملخص الذكي** — built 2026-09-29. Teacher generates → edits → approves; students get a printable handout and a slide deck. Migration 108 **applied**, `ai-assist` **deployed** and its role gate verified live. **Pending only a working `GROQ_API_KEY`** — generation cannot be verified end to end until Groq stops answering `Invalid API Key`.
- [ ] **Lock down lesson content reads** — `lesson_blocks` / `lesson_sections` are `SELECT USING (true)`; see the CRITICAL entry in Known Issues and the blast-radius report in `LESSON_READS_BLAST_RADIUS.md`.

### Phase 4: Communication & Engagement
- [ ] **Real-time messaging** — Supabase Realtime for instant messages.
- [~] **Email notifications** — Resend-backed auth emails + event notifications built (`send-auth-email`, `notify`, migration 106). Pending: go-live setup. Lesson reminders not built.
- [ ] **Announcement delivery** — Push teacher announcements to enrolled students.
- [ ] **Analytics dashboard** — Student progress analytics for teachers, platform analytics for admin.

### Phase 5: Advanced Features
- [ ] **Parent dashboard** — Multi-child account management.
- [ ] **Organization enrollment** — Bulk school/org enrollment.
- [ ] **SEO optimization** — Public pages, meta tags, structured data.
- [ ] **Performance optimization** — Code splitting, lazy loading, image optimization.

### Backlog (Ideas / Later)
- Gamification system (badges, streaks, leaderboards)
- Live classes / webinar integration
- Mobile app (React Native or PWA)
- Teacher payout system
- Referral program

---

## Common Tasks Reference

### Adding a New Page
1. Create component in `src/pages/<role>/PageName.tsx`
2. Add route in `src/App.tsx` under appropriate role section
3. Add nav item in `src/config/nav.ts`
4. Use `useLanguage()` for all text

### Adding a New Lesson Block Type
1. Add type to block types in `src/types/database.ts`
2. Update `BlockEditor.tsx` to render it
3. Add creation UI in lesson editor
4. Update `LessonContentRenderer` for student view

### Creating Admin CRUD Pages
1. Use `verifiedInsert/Update/Delete` from `adminDb.ts`
2. TanStack Query for fetching with cache invalidation
3. Bilingual fields (AR/EN tabs)
4. Include `is_active` toggle and `sort_order`

### Adding shadcn/ui Components
```bash
npx shadcn@latest add <component-name>
```
