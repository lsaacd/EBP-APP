# Architecture

## Current Production State — December 1, 2026 (`v2.0.0`, `runtimeVersion: "2.0.0-sdk58-1"`, iOS Build #49 LIVE on App Store)

All backend, web, and SDK 58 iOS/Android release builds are live or built (`main`, `app-web-parity`, and `sdk-58` unified; legacy SDK 54 preserved at git tag `v2.0.0-sdk54-legacy`):
- **Cloudflare Worker (`ebp-himnario-sync`):** Version `85a01e3e-5ff8-4fa1-8b39-67b5e64c9d27` at `https://ebp-himnario-sync.himnario.workers.dev` with `env.DB` (`ebp-himnario-db`), `env.EMAIL` (`cuenta@auth.himnarioebp.com`), and `env.MEDIA_BUCKET` (`ebp-himnario-audio` R2 bucket for church photos & user avatars).
- **Cloudflare D1 (`ebp-himnario-db`, ID `ed683396-bfd7-43ff-b69e-f82cf4621c55`):** Migrations `0001_existing_schema.sql` through `0020_google_avatar_recovery.sql` applied on remote D1 via `wrangler d1 execute --remote --file ...`.
- **Cloudflare R2 (`ebp-himnario-audio` → `https://audio.himnarioebp.com/`):** Serves hymn `.m4a` recordings, Verse-of-the-Day backgrounds (`verse-backgrounds/1.png`, `2.png`), custom 3D hymnal covers (`hymn-covers/*.png`), verified/uploaded church photos (`church-photos/`), and user profile avatars (`avatars/`).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy `5f5882ea` including `/account` security headers matching `/account.html` across Cloudflare's `308` redirect, and anonymized bilingual `privacy.html` & `terms.html`.
- **iOS Native Production Build #49 — LIVE on App Store (`2.0.0`, `runtimeVersion: "2.0.0-sdk58-1"`, Xcode 27 / Expo SDK 58):** Built (`953d1c0e-d391-45e3-a2a1-76dac2499eca`) and auto-submitted (`4c4e7cb7-d2a4-4c38-bb35-445e1f59235c`). Latest iOS OTA on `2.0.0-sdk58-1`: OTA #3 (`ddbaef75-bea4-406a-ae89-a7245d94f7d0`, already baked into Build #49). Standalone iOS Simulator release build: `e2993de9-3bf7-4401-8c34-a190b80f7c2a`.
- **Android Native Production Build (`versionCode 5`, `2.0.0`, `runtimeVersion: "2.0.0-sdk58-1"`, Expo SDK 58):** Built (`4953ac9c-a90c-402f-82b6-5db879d305c1`, AAB ready for Google Play Console); paired with Android OTA #3 (`60894b28-b22e-4a4d-ad68-493f71f6fb5d`).

Source `2.0.0` uses `expo-secure-store` via `utils/authSessionStorage.ts`: sessions migrate from legacy AsyncStorage `@himnario_auth_session` into protected key `himnario.auth.session.v2`, with serialized I/O and conflict resolution (`resolveSyncConflict('local' | 'cloud')`) when `PUT /sync` returns `409 sync_conflict`.

Worker HTTP/body/schema/rate primitives live in `workers/ebp-auth-sync/security.js`, OAuth (Sign in with Apple + Google + R2 avatar import) in `workers/ebp-auth-sync/oauth.js`, email verification/recovery in `workers/ebp-auth-sync/email-auth.js`, and community/churches/friends/hymn reactions/admin comments inspector in `workers/ebp-auth-sync/community.js`. New sessions expire in 30 days. Sync writes require integer `expectedRevision`.

## App

Expo SDK 58 (`^58.0.26`), React 19.3, React Native 0.88.1, Expo Router `~58`, `@expo/ui` `~58` (iOS 26 SwiftUI & Android Material 3 Jetpack Compose), TypeScript. Check `himnario/package.json` for exact versions.

| Concern | Source under himnario/ |
| --- | --- |
| Entry and native background service | `index.js`, `service.js` |
| Providers, unified native typography (`theme/fonts.ts`), Liquid Glass `AppIcon.icon`, native `en.lproj`/`es.lproj` `InfoPlist.strings` (`locales/{en,es}.json`), automatic foreground OTA update check (`Updates.checkForUpdateAsync` on `AppState === 'active'`), global player, phone portrait lock (`supportsTablet: true` on iOS; iPad uses responsive `Platform.isPad` layout) | `app.json`, `app/_layout.tsx`, `locales/{en,es}.json`, `assets/images/AppIcon.icon/` |
| iOS NativeTabs (32pt) / Android swipe pager + bottom navigation (28pt) | `app/(tabs)/_layout.tsx`, `components/SwipeTabsNavigator.tsx`, `components/TabPagerContext.tsx`, `components/TabSwipeWrapper.tsx`, `components/HomeTabIcon.tsx`, `components/androidBottomLayout.ts`, `assets/images/ios-tabs/tab-*.png` (32pt iOS, via `scripts/generate-ios-tab-icons.cjs`), `assets/images/tab-*.png` (28pt originals) |
| Home (`Inicio` / `Home`), iOS 26 connecting Liquid Glass header circles (`GlassContainer` + `AnimatedGlassView`), native SwiftUI/Compose Settings & Moderation screens, `AuthSheet` + `AuthSheetSwiftUI` (`useNativeState` password fields), `AppShareSheet` (banner + QR), `WhatsNewSheet`, burgundy leather hymnal cover card, Daily Verse card (`VerseCard.tsx`) & widgets (`widgets/DailyVerseWidget*.tsx`) | `app/(tabs)/`, `components/screens/`, `components/HomeHeaderActions.tsx`, `components/AuthSheet*.tsx`, `components/AppShareSheet.tsx`, `components/WhatsNewSheet.tsx`, `components/VerseCard.tsx`, `widgets/`, `app-intents/` |
| Optional Account, Sign in with Apple / Google OAuth, Cloud Sync, Friends, Oyelo Member Profile (`app/member/[id].tsx`), Community Profile & Sole-Admin Moderation with Live Comments Inspector (`PBKDF2-HMAC-SHA256`, `expo-secure-store`, `resolveSyncConflict`, `churchId` home-church sync, Verse & Hymn comments with `sort=top\|newest`, hymn reactions, choir repertoires) | `context/AuthContext.tsx`, `app/member/[id].tsx`, `components/AuthSheet*.tsx`, `components/screens/ModerationScreen.{ios,android}.tsx`, `components/VerseDiscussionSheet.tsx`, `utils/communityApi.ts`, `utils/hymnCommunity.ts`, `utils/modComments.ts`, `utils/oauthClient.ts`, `workers/ebp-auth-sync/{index,community,email-auth,oauth,security}.js` |
| Verified Churches Directory, Realistic 3D Apple MapKit (Satellite default + Dark 3D Night auto-tilt), Cross-Free Sanctuary Map Pins, Native iOS Apple Maps Look Around & `MKDirections` driving ETA, Camera/Gallery Multi-Photo Upload (5 user / 10 admin), & In-App QR Scanner | `app/churches.tsx`, `components/churches/`, `utils/churchMapUtils.ts`, `utils/churchPhotoUpload.ts`, `modules/apple-look-around/`, `assets/images/church-pin*.png`, `assets/images/map-layer-*.jpg`, `workers/ebp-auth-sync/migrations/0005`–`0020` |
| Reader, playlist details, smart scroller (`utils/hymnScrollerLabel.ts` — Number, A–Z, Audio-only), and feedback reporting | `app/(tabs)/hymns.tsx`, `app/hymn/[id].tsx`, `app/playlist/[id].tsx`, `utils/hymnScrollerLabel.ts`, `components/AndroidReaderControls.tsx`, `utils/feedback.ts` |
| Shared playback state | `context/NowPlayingContext.tsx`, `audio/native-player.ts` |
| Queue, repeat, shuffle, commands | `audio/android-playback-controller.ts` (used by the native adapter) |
| Downloads, per-hymn revision cache invalidation (`AUDIO_REVISIONS`), and offline playback | `audio/offline-audio.ts`, `data/audioRegistry.native.ts`, `components/OfflineAudioCard.{ios,android}.tsx` |
| Mini/full player (rounded-rectangle `16pt`/`18pt` radius, YouTube Music-style 3-slot horizontal track swipe, tap + swipe-up to expand, drag-down to collapse) | `components/MiniPlayer.tsx`, `components/MusicPlayer.tsx`, `utils/gestureMotion.ts` (tested by `scripts/test-gesture-motion.cjs`) |
| Native surfaces / Liquid Glass | `components/GlassSurface.tsx` (`expo-glass-effect@58` guarded by `isLiquidGlassAvailable === true && isGlassEffectAPIAvailable === true`, fallback to `BlurView`), `components/HomeHeaderActions.tsx` |
| Sharing/PDF, projector (with crash-safe `90deg` view rotation on iOS & `ScreenOrientation` on Android), text sizing | `components/ShareSheet.tsx`, `components/HymnQrPanel.tsx`, `components/PdfEditor.tsx` + `utils/pdfLayout.ts`, `components/ProjectorModal.tsx`, `components/TextSizeSheet.tsx` |
| Cross-platform icons / Haptics | `components/WebIcon.tsx`, `components/AppMenuIcon.tsx`, `utils/haptics.ts` (Android haptics disabled, iOS preserved) |
| Theme (with native OS appearance sync) and bilingual UI (first-launch OS language auto-detection + manual Settings toggle) | `theme/ThemeContext.tsx`, `theme/theme.js`, `context/LanguageContext.tsx` |

Android playback works. Preserve all **4** SDK 58 `patch-package` patches under `himnario/patches/`:
- `patches/@react-native-menu+menu+2.0.0.patch`
- `patches/react-native+0.88.1.patch`
- `patches/react-native-maps+1.29.11.patch` (realistic 3D MapKit elevation support)
- `patches/react-native-track-player+4.1.2.patch` (New Architecture event fix; keep root playback-service registration in `index.js`)

**PDF editor:** `utils/pdfLayout.ts` is a pure layout engine that ports the website's measure/fit rules (Letter portrait single page, or landscape 2-up with a dashed cut line; 4–28pt; 1–2 columns; shrinks in 0.25pt steps until the hymn fits on one page). Both the live preview (`SvgXml` from `react-native-svg`) and the exported PDF (`expo-print` HTML wrapping the same SVG) come from one plan, so the preview matches the output.

## Native dependencies (Version 2.0.0 — `runtimeVersion: "2.0.0-sdk58-1"`)

Version `2.0.0` (`2.0.0-sdk58-1`) includes:
- `@expo/ui` (`~58.0.29`, SwiftUI on iOS & Material 3 Jetpack Compose on Android) and `expo-glass-effect` (`~58`)
- `expo-widgets` (iOS & Android Daily Verse Home Screen / Lock Screen widgets, plus `./plugins/withWidgetContainerBackground`)
- `expo-app-intents` (Siri, Shortcuts, Spotlight integration under `himnario/app-intents/`)
- `expo-apple-authentication` & `expo-web-browser` (Sign in with Apple & Google OAuth)
- `expo-secure-store` (hardware-backed session storage via `utils/authSessionStorage.ts`)
- `react-native-maps` (`1.29.11`, patched for realistic 3D Apple MapKit) and `expo-location` (foreground-only "Near Me" & reverse-geocoding for `app/churches.tsx`)
- `expo-camera` (in-app QR code scanner via `CameraView` in `app/churches.tsx`, `recordAudioAndroid: false`)
- `expo-image-picker` & `expo-image-manipulator` (camera/gallery church photo & avatar upload with client-side resize & EXIF stripping)
- `himnario/modules/apple-look-around` (custom local Expo Swift module autolinked via `himnario/package.json` `expo.autolinking.searchPaths: ["./modules", "./node_modules"]`, wrapping iOS 16+ `MKLookAroundViewController` and `MKDirections` driving ETA — **root `.easignore` must keep `/ios/` anchored so this folder is never excluded**)
- `himnario/locales/{en,es}.json` (native iOS `en.lproj` / `es.lproj` `InfoPlist.strings` permission descriptions)
- `@react-native-menu/menu` (`2.0.0`, patched), `expo-notifications`, `expo-print`, `expo-sharing`, `expo-navigation-bar`, `expo-screen-orientation` (**Critical iOS rule**: Do NOT call `ScreenOrientation.lockAsync` or `unlockAsync` on iOS)

Adding or modifying native modules, `app.json` plugins, or `locales/*.json` requires a full native build (`eas build`), not an OTA update.

## Data and storage

- Lyrics and metadata: `himnario/data/alabanzasPaginas.js`. Keep hymn IDs as strings; E-prefixed estribillos are distinct.
- Recording IDs, filenames, streaming URLs, and per-hymn cache-busting revisions (`AUDIO_REVISIONS`): `himnario/data/audioRegistry.native.ts`. Base and Android registry files re-export it; avoid circular platform imports.
- Audio base: `https://audio.himnarioebp.com/`. Recordings use `hymn_ID.m4a` (or `hymn_ID_v<rev>.m4a` locally and `?v=<rev>` remotely when `AUDIO_REVISIONS[id] > 1`); `315 A` maps to `hymn_315.m4a`. When a recording is replaced on Cloudflare R2, bump its entry in `AUDIO_REVISIONS` and publish an OTA update so `refreshOfflineAudio()` in `audio/offline-audio.ts` automatically deletes the superseded local `.m4a` file and re-downloads the updated recording.
- Local recordings in `himnario/assets/audio/` are source assets, excluded from EAS archives. Adding a local file alone does not publish it to R2 or register it.
- Saved recordings use iOS cache storage and Android document storage. Unsaved recordings need a connection.
- Preserve AsyncStorage keys and user data (the auth session lives in SecureStore key `himnario.auth.session.v2`, migrated from legacy AsyncStorage `@himnario_auth_session` by `utils/authSessionStorage.ts`). Native playlists use `hymnIds`; web playlists use `ids` in `ebp-lists`.
- **Optional Cloud Sync (`workers/ebp-auth-sync/` & `context/AuthContext.tsx`)**: Signing in is 100% optional (no login wall). When signed in, local favorites, custom playlists, recent hymns, and reading preferences (`language`, `hymnLanguage`, `isDarkMode`, `fontSizeMultiplier`) are union-merged with Cloudflare D1 (`ebp-himnario-db`, ID `ed683396-bfd7-43ff-b69e-f82cf4621c55`) via `https://ebp-himnario-sync.himnario.workers.dev` and auto-synced with a `1200ms` debounce on local mutations.
- Mobile and browser favorites/playlists are independent unless synced through the mobile cloud account.

## Website and generators

`docs/` is a static website with its own browser audio player. Cloudflare Pages hosts the site; R2 serves recordings.

- `scripts/extract-hymns.js` generates `docs/data/hymns-data.js` from app data; web audio availability comes from `docs/audio/*.m4a`.
- `scripts/generate-hymn-pages.js` generates share pages and the Apple association file. Edit the generator rather than generated pages.
- The website (`docs/js/library.js`, `docs/js/legal.js`, `docs/identidad.html`, `docs/feedback.html`, and generated preview pages) defaults strictly to Light Mode on initial load (ignoring OS `prefers-color-scheme: dark`) and synchronizes both `ebp-dark` (boolean) and `ebp-theme` (`'dark'`/`'light'`) in `localStorage` when manually toggled.
- Preserve canonical `https://himnarioebp.com/hymn/ID/` URLs, existing `/himno/` aliases and reader fragment links.
- iOS association identifier: `VV6BQ35L5N.com.elbuenpastor`. Configuration alone does not prove device link handling.

## Typography (November 22, 2026)

Text uses each platform's native typefaces through the tokens in `himnario/theme/fonts.ts` (re-exported as `fonts` from `theme/theme`): New York (`ui-serif`) and San Francisco on iOS, the system serif and Roboto on Android, and the Google fonts on web. A token is a style fragment (family + weight), so spread it: `{ ...fonts.bold, fontSize: 20 }`. Never bundle Apple font files (App Store `ITMS-91182`). The Google fonts are still loaded in `app/_layout.tsx` because the verse share image (`react-native-svg`) names them directly. This supersedes the Newsreader / Public Sans description below.

## Churches screen (November 22, 2026)

`app/churches.tsx` is a map with one bottom sheet (`components/DetentSheet.tsx`, Liquid Glass on iOS) holding search, the list and the selected church; there is no map/list toggle. Service times are stored as text and shown per day via `utils/churchSchedule.ts`; the form writes that text with `components/ChurchScheduleEditor.tsx`. Church names are displayed without the shared "IDDV El Buen Pastor" prefix (`utils/churchName.ts`). Above the map sit two rows of Liquid Glass controls (Back, search, QR scan, add church; Mapa/Lista and "Cerca de mí"); the sheet is hidden at rest and rises on search focus, "Lista" or a pin tap. The leader is shown as `SDD <name>` via `servantDisplayName()`. Look Around presents `MKLookAroundViewController` directly (iOS Build 31 and later). Bottom sheets across the app share the floating grabber in `components/SheetGrabber.tsx`. A church card can show a QR code of its deep link (`components/ChurchQrSheet.tsx`) to share or print; the code is encoded on the device by `utils/qrPath.ts` (pure-JS `qrcode` core) and drawn as one `react-native-svg` path, which is reused as inline SVG in the printed sheet.

## Product conventions

Typography is described in the Typography section above (native system fonts; the Google fonts are loaded only for web and the verse share image, and Apple font files must never be bundled because of App Store Connect `ITMS-91182`). Apple Books-inspired full-bleed top-to-bottom section gradients on `Inicio` (`['#1C1C1E', '#0B0B0C', '#000000']` in dark mode; `['#FFFFFF', '#F7F7FA', '#EAEAEF']` in light mode). Favorites use bookmarks. Keep detail routes outside the tab group.
