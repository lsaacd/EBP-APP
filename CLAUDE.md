# Himnario El Buen Pastor — Agent Handoff Guide (Claude / Codex / Antigravity)

> **Last Updated:** December 27, 2026 (**`main` / `app-web-parity` / `sdk-58` on Expo SDK 58 / Xcode 27 `v2.1.0` (`2.1.0-sdk58-2`)**: iOS Build #54 `4554118f` `FINISHED` w/ auto-submit `c3c64440` + iOS OTA #11 `01a2b7f1`; previous TestFlight Build #51 `e91c493f` w/ OTA #76 `01a2a8c4`; live App Store `v2.0.0` iOS Build #49 `953d1c0e` + iOS OTA #13 `01a2b75b` + Android `versionCode 5` AAB `4953ac9c` + Android OTA #9 `01a2b75c` + legacy iOS update-prompt OTAs v3 `1.1.0` `758781c8`, `1.0.0` `f1d59707`, `2.0.0-release-5` `40a71b45`; Pages `65206b87` (`v70`); R2 `683` live tracks (`612/655` Dec 10 `v2` + `28` Dec 25 silence-trimmed `+faststart`, `100%` `+faststart` + edge Cache Rule `66eea5ae` `HIT`); Worker `dd563d52`; D1 `0025_ministries`)
> **Branches:** `main`, `app-web-parity`, and `sdk-58` are synced on Expo SDK 58 (`v2.1.0` / `2.1.0-sdk58-2`) (`origin`: `https://github.com/lsaacd/EBP-APP.git`). Legacy SDK 54 (`2.0.0-release-5`, Build #34 `d1f054c9`) is preserved at git tag `v2.0.0-sdk54-legacy`. Pull before working.
> **App Versions & Runtimes:**
> - **TestFlight Active (`v2.1.0` / `2.1.0-sdk58-2` — current source tree):** iOS Build #54 (`4554118f`, auto-submit `c3c64440`), running **iOS OTA #11** (`01a2b7f1-0715-7e4b-ba52-6bbe4bbd79c2`, group `f275b22b-7e2a-457e-93c8-9c5a293bbac8`).
> - **Live App Store / Play (`v2.0.0` / `2.0.0-sdk58-1`):** iOS Build #49 (`953d1c0e`) **LIVE on App Store** (iOS OTA #13 `01a2b75b-9566-7462-a513-2fdd758a1d09`) · Android `versionCode 5` AAB (`4953ac9c`, Android OTA #9 `01a2b75c-c20b-7de0-8dd0-f1ebb1f3bd9b`). **OTAs published from current `main` target `2.1.0-sdk58-2` only** and leave `2.0.0-sdk58-1` and `2.1.0-sdk58-1` untouched.
> **Other agents:** Codex and Antigravity read [AGENTS.md](AGENTS.md), which summarises the rules below and lists open work.

## 1. Repository Layout

| Path | Purpose |
| --- | --- |
| `himnario/` | Expo SDK 58 (`^58.0.26`) / React 19.3 / React Native 0.88.1 / Expo Router `~58` / `@expo/ui` `~58` / TypeScript mobile app (iOS & Android) |
| `himnario/modules/` | Local Swift Expo modules autolinked via `himnario/package.json`: `apple-look-around` (`MKLookAroundViewController` + `MKDirections` ETA), `external-projector` (AirPlay/HDMI slide presenter), and `native-pdf-kit` (`NativePdfKit`) |
| `himnario/app-intents/` & `himnario/widgets/` | Native iOS Siri / Shortcuts / Spotlight App Intents (`expo-app-intents`) and iOS + Android Daily Verse home/lock-screen widgets (`expo-widgets`) |
| `himnario/locales/` | Native iOS `InfoPlist.strings` localization sources (`en.json`, `es.json`) wired via `expo.locales` in `himnario/app.json` |
| `workers/ebp-auth-sync/` | Cloudflare Worker (`ebp-himnario-sync`) + D1 (`ebp-himnario-db`) + R2 (`env.MEDIA_BUCKET` → `ebp-himnario-audio`) + Email Sending (`env.EMAIL`) |
| `docs/` | Static companion website (`https://himnarioebp.com/`), deployed to Cloudflare Pages (`ebp-himnario`, legacy GitHub Pages disabled), including bilingual `privacy.html`, `terms.html`, `account.html`, `feedback.html`, `churches/`, and desktop Proyector (`js/projection.js` `v60`). **Everything here is served publicly** — put internal notes in `guides/`, never here |
| `guides/` | Internal handoff notes and plans (not published), including [APP-EDITING-ANALYSIS.md](guides/APP-EDITING-ANALYSIS.md) and shipped [CHURCHES-SHEET-CONTACT-PLAN.md](guides/CHURCHES-SHEET-CONTACT-PLAN.md) |
| `scripts/` | 22 Node regression test suites (`test-*.cjs`) + `test-web-search.js` (761 search checks), local web preview server (`preview-web.js`), hymn page generators (`extract-hymns.js`, `generate-hymn-pages.js`), secret auditor (`audit-secrets.py`), and Cloudflare Pages deploy script (`deploy-cloudflare.ps1` — always pass `-SkipAudioUpload`) |
| `.github/workflows/ci.yml` | Runs the type check and all regression tests on pushes to `main` / `app-web-parity` and on pull requests |

For deep architecture and release records, see [ARCHITECTURE.md](ARCHITECTURE.md), [EAS.md](EAS.md), and [guides/APP-EDITING-ANALYSIS.md](guides/APP-EDITING-ANALYSIS.md).

---

## 2. Live Production State (December 15, 2026)

- **TestFlight `v2.1.0` — iOS Native Build #51 (`runtimeVersion: "2.1.0-sdk58-1"`, Xcode 27 / Expo SDK 58 — Active Source Tree):**
  - EAS Build: `e91c493f` (`FINISHED`) · Auto-Submission: `e3b4f3c7` (**do not** run manual `eas submit`).
  - **Latest iOS OTA (#44, `production`, `ios` only — `2.0.0-sdk58-1` untouched):** Update ID **`01a28201-a0e0-75d2-b6d1-51ede7e2bdc5`** (Group `d04cc1f4-28c3-423e-bc84-bb17d9c6d8c9`) — added visual 3-style stanza layout preset cards (`Centrado` / `Bloque` / `Himnario`) + `Números de estrofa` (`Arriba | Al margen`) & `Estilo de coro` (`Igual | Centrado | Al margen`) segmented pickers in `CustomizeReadingSheet.tsx`, persisted `readerVerseNumberStyle` & `readerChorusStyle` in `ThemeContext.tsx`, and rendered printed-hymnal hanging left-margin verse numbers & `CORO:` plus centered Chorus in `app/hymn/[id].tsx` (live & 3-layer curl previews); builds on OTA #43 (`01a281ab`: full-screen editorial `app/church-identity.tsx` reading page replacing bottom-sheet modal & photo), OTA #42 (`01a28190`: `Palatino` quick-font tile in `Configurar Texto`), OTA #41 (`01a28183`: full-bleed adaptive SVG **Templo Mayor El Buen Pastor** Home stage w/ SF Pro Rounded typography & floating white pill CTA), OTA #40 (`01a27dcc`), OTA #39 (`01a27ce0`), OTA #38 (`01a27cd9`), OTA #37 (`01a27cb5`), OTA #36 (`01a27b9e`), OTA #35 (`01a27b7d`), and OTA #34 (`01a27b6a`).
  - Headline `v2.1.0` additions on top of `v2.0.0`: cloud sync for verse backgrounds & hymnal covers (`OTA #33`), simplified 1-tap `Lun`–`Dom` SwiftUI `<DatePicker>` schedules & graphical iOS Calendar date search, 120Hz Apple Photos `ChurchPhotoLightbox` (pinch/pan/double-tap/swipe-dismiss/filmstrip/Share-Save/Directions/Look Around), reliable sequential 5-photo upload & `ChurchPhotoManager` w/ native iOS `List.ForEach` `onMove` drag-to-reorder sheet, Admin direct-publish `AdminChurchPhotosModal` pop-up inside `ModerationScreen.ios.tsx` + sticky `Publicar ahora` bar + zero Admin self-verification, concise collapsible `Nueva iglesia` optional sections + Quick Jump pills & 1-tap GPS/address search; fixed church photo uploads (`POST /churches/photos/upload` 64 KB cap → `5 MB` JSON / `3.5 MB` decoded w/ longest-edge compression), solid-on-expand `DetentSheet` + opaque editorial Church Form (`GlassCloseButton`, `dismissSheetFromJS`), public visitor contact (`publicPhone`/`publicWhatsapp`/`publicEmail`/`publicWebsite` + 1-tap `Contacto` cards), authenticated mobile *"Sugerir actualización"* parity (`POST /churches/:id/update-request` w/ `Modificado` badges & `Conservar/Agregar/Reemplazar` photo modes), `"Culto hoy"` filter; zero-lag 120 Hz virtualized `<FlashList>` search (`HymnSearchOverlay.tsx` + `recentSearches.ts` + bounded `HymnPeekPreview.tsx`, lazy `extractLyricSnippet`, `findDidYouMean`, 1-tap Play, Discovery empty state, upgraded No Results w/ Filter Rescue); progressive Slide 1/2+ Sanctuary `ProjectorModal` with borderless stanza cue, 2-row balanced dock, inline `Aa` `Configurar Texto`, 4 themes, Quick Hymn Jump, & AirPlay/HDMI `ExternalProjector`; Apple Books Fullscreen Focus reader + frosted Liquid Glass hymn header + zero-glitch page flip; zero-lag in-place `< prev`/`next >` hymn arrows & calmer `150–255 ms` swipe-down sheet engine; flicker-free intent-driven `desiredPlaying` `MiniPlayer`/`MusicPlayer` + zero-teardown sliding `TrackPlayer` queue + `AUDIO_REVISIONS` `v2` throttled refresh; full `CustomizeReadingSheet` (`3×3` `Aa` font grid, 9 iOS fonts, Word/Char spacing, `DialRuler` Line Spacing, Auto-fit single-line font, Center Block under verse #, scrollable multi-stanza preview, Sacred Ink toggles); Cloud quick-actions reorder + `LikeSparkBurst` reaction animations; unified Liquid Glass `GlassCloseButton`; `NativePdfKit`; and Oyelo Sleep Timer.
- **Live App Store `v2.0.0` — iOS Build #49 (`runtimeVersion: "2.0.0-sdk58-1"`, Xcode 27 / Expo SDK 58):**
  - EAS Build: `953d1c0e-d391-45e3-a2a1-76dac2499eca` · Auto-Submission: `4c4e7cb7-d2a4-4c38-bb35-445e1f59235c` (resolves `ITMS-90725`).
  - Latest published OTA on `2.0.0-sdk58-1`: **iOS OTA #13** (`01a2b75b-9566-7462-a513-2fdd758a1d09`) / **Android OTA #9** (`01a2b75c-c20b-7de0-8dd0-f1ebb1f3bd9b`) (683 audios incl. +28 new R2 recordings + trimmed `v2` w/ throttled refresh + all recent lyric fixes from isolated `aa2ce66` + OTA #11 backports). Legacy iOS update-prompt OTAs (v3) are live on `1.1.0` (`758781c8`), `1.0.0` (`f1d59707`), and `2.0.0-release-5` (`40a71b45`).
- **Legacy iOS SDK 54 (`2.0.0-release-5`):** Preserved at git tag `v2.0.0-sdk54-legacy` (Build #34 `d1f054c9`). **Never** publish SDK 58 JavaScript onto runtime `2.0.0-release-5`.
- **Android Native Production Build (`versionCode 5`, `2.0.0`, runtime `2.0.0-sdk58-1`, Expo SDK 58):**
  - EAS Build: `4953ac9c-a90c-402f-82b6-5db879d305c1` (`FINISHED`, AAB `dVhmESOlFezxXKZhj0ND9PT6F71gkQHcNhL8chV5Zyg.aab`), paired with Android OTA #9 (`01a2b75c`). Ready for Google Play Console upload.
- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`dd563d52`** at `https://ebp-himnario-sync.himnario.workers.dev` (includes cloud sync for verse backgrounds & hymnal covers inside `user_data.preferences_json` w/ legacy-client preservation, `5 MB` bounded `POST /churches/photos/upload` w/ admin `email_verified` bypass, public visitor contact fields, authenticated mobile `POST /churches/:id/update-request`, `admin_trusted_devices` remote web-session bind/rename/revoke, Web Google/Apple OAuth, `GET /mod/feedback`, Turnstile multipart photo uploads on `POST /churches/public-submit` & `POST /churches/:id/public-update-request`, `/mod/church-updates`, `GET /mapkit/token`, `GET /app/version`, friends, churches, choirs, push notifications). **Always apply D1 migrations before deploying Workers.**
- **Cloudflare D1 (`ebp-himnario-db`, ID `ed683396-bfd7-43ff-b69e-f82cf4621c55`):** Migrations `0001`–`0024` (`0024_church_public_contact.sql`) applied live.
- **Cloudflare R2 (`ebp-himnario-audio` → `https://audio.himnarioebp.com/`):** Hosts `683` hymn `.m4a` files (`612/655` losslessly silence-trimmed `v2` on Dec 10 + `28` new silence-trimmed recordings from Dios Vivo EBP on Dec 25, `100%` `+faststart`, edge Cache Rule `66eea5ae` live w/ `cf-cache-status: HIT`), plus `verse-backgrounds/`, `hymn-covers/`, `church-photos/`, and `avatars/`. **NEVER bulk-reupload `docs/audio/` to R2** (would overwrite the trimmed `+faststart` production tracks!).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`cbccc65d`** (`https://cbccc65d.ebp-himnario.pages.dev`, December 27 **`v69`** — includes Projector `Letras`/`Palabras`/`Márgenes` continuous range sliders, printed-hymnal bold left-margin number + hanging title header without `HIMNO`/`ESTRIBILLO` across reader & `Personalizar lectura`, fixed Desktop «Al margen» mini-diagram lines, and `?v=20261227-v69` cache bump; builds on **`v68`** `fc41bdd9` — 28 new R2 audios `655 → 683`, `E14`/`E21` sung refrains, `E24`/`284` `Todo Poderoso` spacing, Hymn `274` `/:/` repeated chorus marks, and `?v=20261225-v68` `hymns-data.js` cache bump; builds on **`v67`** `d5f0256f` — desktop **Comunidad y Testimonios** `+ Himno` search reading `window.HYMNS_DB?.hymns` w/ ranked `#`/`E` matching, centered SVG `×` on tagged chips, single focus ring, `?v=20261224-v67`, & live Hymn #63 `pecado` → `pecho`; builds on `v66` `678d6740` & **`v65`** `534caf8d` — adds visual mini-diagram cards for `Números de estrofa` `Arriba`/`Al margen` & `Estilo de coro` `Igual`/`Centrado`/`Al margen` in Desktop Web `Personalizar lectura`; builds on `v64` `330225d1` iOS `v2.1.0` web parity — switches reader/player hymn comments to live 3-channel Community Chat `church-testimonios`/`church-himnos`/`church-oracion` while preserving Likes/Dislikes, adds dedicated `/comunidad/` hub w/ cross-free warm Sacred Ink SVG channel banners & clickable `[Himno #N]` slips, adds 4-pill `Índice (A–Z)` `Todos`/`Himnos`/`Estribillos` 1–26/`Coritos` 27+, adds `Favoritos` multi-select w/ Oyelo top bar, floating split Liquid Glass bottom toolbar & inverted Undo snackbar, adds `Comunidad` to unified nav/drawer/footer, & retires Shared Playlists copy across `login`/`member`/`support`/`privacy`/`terms`; legacy GitHub Pages disabled). Also includes Dios Vivo EBP Android closed-testing links & `diosvivoebp@gmail.com` support contact, Website v2 clean URLs, Apple Maps `/churches/` (with `v62` drag-and-drop & `‹ ★ ›` photo reordering, Admin direct-edit shortcut, Admin Console `+ Subir foto`, and public visitor contact cards), Desktop PDF Studio, `Apariencia` (`Palatino` quick-font + `Auto` single-line fit), `Personalizar lectura` (`customize-reading.js` w/ visual 3-style `Centrado`/`Bloque`/`Himnario` layout cards, hanging left-margin verse numbers & `CORO:`, and centered Chorus), fixed `F` fullscreen Focus bar (never vanishes on `Salir` hover), full `v63` Sanctuary Proyector (`js/projection.js` + `css/projection.css` w/ Eye `Pantalla` display visibility popover, all fonts, alignment/1-line/CAPS, and spacing/margins steppers), and printed-book editorial `/identidad`. **Always deploy via `.\scripts\deploy-cloudflare.ps1 -AudioBaseUrl 'https://audio.himnarioebp.com/' -SkipAudioUpload`.**

---

## 3. Non-Negotiable Rules & Constraints

1. **NO Crosses Anywhere (Doctrinal Rule):** IDDV El Buen Pastor **never** uses crosses on church map pins, icons, logos, or UI. Preserve the cross-free sanctuary pins (`himnario/assets/images/church-pin*.png`).
2. **Administrator Anonymity in Public Policies:** **Never** write the administrator's personal name in `docs/privacy.html`, `docs/terms.html`, or user-facing policy/moderation labels. Refer to `"El administrador designado de Himnario El Buen Pastor"` / `"The designated administrator of Himnario El Buen Pastor"`.
3. **Church Photo Limits:** Max **5 photos** for regular user church requests; max **10 photos** for Admin. Pending submissions stay hidden from `GET /churches` until admin approval; rejected/deleted/removed upload photos are auto-deleted from R2 (`env.MEDIA_BUCKET`).
4. **Never Call `ScreenOrientation.lockAsync` / `unlockAsync` on iOS:** Triggers a native `EXScreenOrientationRegistry` crash on background/foreground transitions. `ProjectorModal.tsx` uses a pure `90deg` view transform on iOS.
5. **Preserve All 4 SDK 58 `patch-package` Patches:** `@react-native-menu+menu+2.0.0.patch`, `react-native+0.88.1.patch`, `react-native-maps+1.29.11.patch`, and `react-native-track-player+4.1.2.patch` under `himnario/patches/`.
6. **Never Run Manual `eas submit` After `--auto-submit`:** Causes Apple `ITMS-90189: Redundant Binary Upload`.
7. **Keep Hymn IDs as Strings & Keep Estribillos (`E`-prefixed) Separate:** Always regenerate `docs/` with `scripts/extract-hymns.js` and `scripts/generate-hymn-pages.js` after editing `himnario/data/alabanzasPaginas.js`.
8. **Publish OTAs Only From an Up-to-Date Checkout:** `eas update --branch production --environment production` replaces the JavaScript on every installed app with the contents of the current folder. Run `git pull --ff-only` and confirm `git log -1` matches `origin` first. Run `--platform ios` and `--platform android` separately (never `--platform all`, which tries to export web). Record every publish in [EAS.md](EAS.md).
9. **Keep Root `.easignore` Anchored & Locales Intact:** Root `.easignore` MUST anchor `/ios/`, `/android/`, `/himnario/ios/`, `/himnario/android/` (unanchored `ios/` strips `himnario/modules/apple-look-around/ios/AppleLookAroundModule.swift`!) and MUST include bare `.git` (not only `.git/`, otherwise EAS packs the 1.3 GB `.git` folder). Keep `himnario/locales/{en,es}.json` and `CFBundleAllowMixedLocalizations: true` in `himnario/app.json` so iOS permission prompts stay localized (Guideline 4).
10. **Fonts Are Native System Fonts:** Use the tokens in `himnario/theme/fonts.ts` by spreading them (`{ ...fonts.bold, fontSize: 20 }`). Never write a raw `fontFamily` name and never bundle Apple font files (`ITMS-91182`).
11. **Strings Live in the String Table:** User-facing text goes in `himnario/context/LanguageContext.tsx` in both `es` and `en`, read as `t.key`. Avoid new inline `es ? '…' : '…'` pairs.
12. **The Repository Is Public:** `https://github.com/lsaacd/EBP-APP` is public, so every committed file and the whole git history can be read by anyone. Never commit a key, token or password (`.gitignore` already excludes `credentials.json`, `token.json`, `.env.cloudflare`). `docs/` is the live website: internal notes go in `guides/` at the repository root, which is not published. Known exposure: the administrator's personal email appears in `ADMIN_EMAIL` (`workers/ebp-auth-sync/community.js`); see Section 5.
13. **Church Wording:** Show church names with `churchDisplayName()` ("Riverbank", not "IDDV El Buen Pastor — Riverbank") and leaders with `servantDisplayName()` ("SDD Hno Azael Tapia"; no Pastor / Co-Pastor). Say "Esta es mi iglesia", not "Vincular".
14. **Cloudflare R2 Audio Masters vs. Trimmed Production Files (`v2`):** On December 10, 2026, `612/655` live recordings on R2 (`ebp-himnario-audio`) were losslessly trimmed (leading + trailing silence at `-52 dB`, `80 ms` start / `600 ms` tail cushion) and all `655` live files have `-movflags +faststart` (`AUDIO_REVISIONS` = `2` in `himnario/data/audioRegistry.native.ts`, web `?v=2` in `docs/js/audio-player.js`, throttled 2-worker refresh in `himnario/audio/offline-audio.ts`). Untouched original masters stay in `docs/audio/` in git — **never** bulk-reupload `docs/audio/` to R2 (always pass `-SkipAudioUpload` to `scripts/deploy-cloudflare.ps1`), and never re-introduce `TrackPlayer.reset()` between skips in `himnario/audio/native-player.ts`.

---

## 4. Exact Windows PowerShell Commands

Use PowerShell 5.1 syntax (`; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }`, never `&&`). If your checkout path contains square brackets (`[03]`), use `-LiteralPath`.

### TypeScript, Unit Tests (21 suites + 761 web search checks) & Local Website Preview
```powershell
npx --prefix himnario tsc -p himnario/tsconfig.json --noEmit
Get-ChildItem -LiteralPath "scripts" -Filter "test-*.cjs" | ForEach-Object {
  node --test ("scripts/" + $_.Name)
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
node scripts/test-web-search.js
python scripts/audit-secrets.py

# Preview the companion website locally with clean URLs & R2 audio fallback:
node scripts/preview-web.js
```
The suites load TypeScript from `himnario/node_modules`, so run `npm ci` in `himnario/` first in a fresh checkout or worktree. Also run ESLint (`Push-Location himnario; npx eslint <changed-files>; Pop-Location`) — keep errors at `0`.

### Cloudflare Wrangler (D1 / Worker / Pages)
- **Always** set `$env:WRANGLER_CACHE_DIR` inside the repo (otherwise Wrangler fails on `C:\node_modules\.cache\wrangler`).
- **Always pass `-SkipAudioUpload`** to `scripts/deploy-cloudflare.ps1` so you never overwrite the silence-trimmed `+faststart` `v2` R2 audio files with raw `docs/audio/` masters.
- Apply new remote D1 migrations with `d1 execute --remote --file` (not `d1 migrations apply`):
```powershell
# Deploy website to Cloudflare Pages (stages docs/ without audio/, injects R2 URL):
.\scripts\deploy-cloudflare.ps1 -AudioBaseUrl 'https://audio.himnarioebp.com/' -SkipAudioUpload

# Apply remote D1 migration + deploy Worker:
$env:WRANGLER_CACHE_DIR = Join-Path (Get-Location).Path ".wrangler-cache"
Push-Location workers/ebp-auth-sync
npx wrangler d1 execute ebp-himnario-db --remote --file "migrations/0024_church_public_contact.sql"
npx wrangler deploy
Pop-Location
```

### EAS Build & OTA Update (`2.1.0-sdk58-1` active source tree)
```powershell
Push-Location himnario

# OTA update for TestFlight iOS Build #51 (runtime 2.1.0-sdk58-1, JS/asset changes only — leaves 2.0.0-sdk58-1 untouched):
npx --yes eas-cli@latest update --branch production --environment production --platform ios --non-interactive --message "Your update message"

# Undo the last OTA if it misbehaves:
npx --yes eas-cli@latest update:rollback --branch production

# Full native rebuild (only if native modules / app.json plugins / locales change):
npx --yes eas-cli@latest build --platform ios --profile production --auto-submit --non-interactive
npx --yes eas-cli@latest build --platform android --profile production --non-interactive

Pop-Location
```

---

## 5. Open / Next Tasks

1. **Future Native Build — Option B True Native Sideways Rotation for Hymns (`himnario/modules/reader-orientation/`):** Upgrade Option A's OTA `±90deg` view transform to a small (~60-line) local Swift Expo module using iOS 16+ `UIWindowScene.requestGeometryUpdate` + `AppDelegate.supportedInterfaceOrientationsFor` (avoiding `expo-screen-orientation`'s `EXScreenOrientationRegistry` crash). Keep the entire app portrait-locked by default, and when the persisted `readerLandscapeMode` toggle is ON, unlock `portrait + landscapeLeft + landscapeRight` strictly while a hymn screen (`app/hymn/[id].tsx`) is focused so preaching brothers switching from a sideways Bible/notes app auto-rotate natively with full Dynamic Island, status bar, swipe, MiniPlayer, and sheet support (plus keep a manual rotate button for devices with iOS Rotation Lock on).
2. **TestFlight `v2.1.0` On-Device QA & App Store Submission:** Verify Build #54 + latest OTA on device (AirPods instant-skip, `v2` trimmed audio, `<FlashList>` search, Fullscreen Focus & Projector, Option A sideways hymn mode, 4-tab bar with `Iglesia` → `⚙️ Ajustes`, church photo upload & drag-reorder, SwiftUI `<DatePicker>` / Calendar search, Admin direct-publish, and cloud-synced backgrounds/covers), then submit `v2.1.0` to the App Store.
2. **Google Play Release (`v2.1.0` or `v2.0.0`):** Either upload finished Android `versionCode 5` AAB (`4953ac9c`, `2.0.0-sdk58-1`, OTA #7 `01a261e5`) or cut a fresh Android `v2.1.0` (`2.1.0-sdk58-1`) AAB once iOS `v2.1.0` signs off (and configure Firebase FCM v1 credentials if Android lock-screen pushes are enabled).
3. **Android Update Prompt Activation (post-Play launch):** Server-driven iOS update prompts are live across `1.0.0`, `1.1.0`, `2.0.0-release-5`, and `2.0.0-sdk58-1`. Once Android is live on Google Play, flip `android.mode` in `workers/ebp-auth-sync/app-version.js` and enable Android in `himnario/utils/appVersionCheck.ts`.
4. **Code Health (no user-visible change):** split `himnario/app/churches.tsx` (`~7,000` lines, one component); move remaining interpolated `es ? … : …` strings into `LanguageContext.tsx`; remove unused native packages at a future native bump; the hymn `.m4a` files remain tracked in git twice (`docs/audio`, `himnario/assets/audio`, ~1.3 GB of history).
5. **Admin Identity:** the sole-admin check is a hard-coded email in `workers/ebp-auth-sync/community.js` (`ADMIN_EMAIL`) and client checks. Moving it to a Worker secret or pure role check touches live admin login; ask the owner first.
6. **Optional Anonymous Support Email:** If the owner sets up a Cloudflare Email Routing forwarding address (e.g., `soporte@himnarioebp.com`), update public `mailto:` links in `docs/privacy.html`, `docs/terms.html`, and `docs/feedback.html` and redeploy Cloudflare Pages.

---

## 6. What Changed on November 22, 2026 (evening)

All of this is in OTA `d351bb27` and iOS Build 31. Details in [guides/APP-EDITING-ANALYSIS.md](guides/APP-EDITING-ANALYSIS.md).

- **Cleanup:** removed about 2,000 lines of unreferenced components and template files, dropped `shaka-player` and `@gorhom/bottom-sheet`, added CI.
- **String table:** 337 inline Spanish/English pairs moved into `LanguageContext.tsx`.
- **Churches screen:** map with two rows of Liquid Glass controls and one bottom sheet (`components/DetentSheet.tsx`) that is hidden at rest; church card with per-day schedule; QR share removed (scanning kept); unlink; city-only names; `SDD` leader title; location-first form with `components/ChurchScheduleEditor.tsx`.
- **Account sheet:** one "Mi iglesia" row; opening the map from the sheet no longer stacks a second map.
- **Sheets:** floating grabber (`components/SheetGrabber.tsx`) on every bottom sheet.
- **Typography:** native system fonts on both platforms via `theme/fonts.ts`.
- **Hymn reader and share (OTA `a08f14ab`):** label above the title (`t.hymnNumberLabel` / `t.chorusNumberLabel`); share sheet has a "Código QR" page (`components/HymnQrPanel.tsx`) encoding `https://himnarioebp.com/hymn/<id>/` for people without the app.
- **Distances and near me (OTA `a08f14ab`):** `formatDistance()` shows both units ("38 mi (61 km)"); "Cerca de mí" uses `nearestIndex()` to open the closest church.
- **"Más gustados" (OTA `03709a08`, Worker `ba6eb62e`):** a chip beside "Todos" in the Himnos tab lists liked hymns most-liked first (`utils/topHymns.ts`, `utils/hymnRanking.ts`, `GET /hymns/top`). Likes only; never show dislike counts or rank unliked hymns.
- **Church leader field (OTA `03709a08`):** the form takes only the name; `servantDisplayName()` adds "SDD Hno" (or keeps "Hna"), `servantBareName()` strips titles for the field.
- **Friends phase 1 (OTA `3dc3d29a`, Worker `3689b22f`, migration `0009`):** mutual friends with a request step. `components/FriendButton.tsx` on the profile card in comments, `components/FriendsPanel.tsx` as the "Hermanos" page of the account sheet, state in `utils/friendsStore.ts`. Friends see each other's church and location; nobody else sees more than before. Phases 2 (a friend's favourites) and 4 ("De mi iglesia" suggestions, only for people who chose to be found) followed in OTA `327e2203`. Phase 3 (shared playlists) is not built; see [guides/FRIENDS-PLAN.md](guides/FRIENDS-PLAN.md).
- **Look Around (native, Build 31):** presented directly so it is interactive at once.
- **Church QR code (OTA `b58d065d`):** back on the card with Share and Print. Encoded on the device by `utils/qrPath.ts` and drawn with `react-native-svg`; printing emits the same path as inline SVG. Do not reintroduce the old `api.qrserver.com` image — it needed a network and a third party.
