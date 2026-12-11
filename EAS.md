# Native builds and updates

## December 10, 2026 — Calmer Sheet Swipe-Down Glide & Zero-Lag Bottom Hymn Arrows (`2.1.0-sdk58-1` iOS OTA #29)

- **Changes (`himnario/utils/gestureMotion.ts`, `himnario/app/hymn/[id].tsx`, `himnario/components/PageFlipTransition.tsx`, `scripts/test-gesture-motion.cjs`):**
  - **Calmer Sheet Swipe-Down Timing (`gestureMotion.ts`):** Tuned `sheetDismissDurationMs` one notch smoother (`150–255 ms`, speed floor `1250 px/s`, `velocityY * 0.85`, instant `0 ms` unmount at `>= 94%` bottom edge) so swiping down `Configurar Texto` and shared sheets glides gracefully instead of snapping too fast, with zero spring tail lag.
  - **Instant Bottom `< prev` / `next >` Hymn Arrows (`app/hymn/[id].tsx`, `PageFlipTransition.tsx`):** Eliminated native `UIViewController` remounts by swapping `activeId` synchronously in-place with debounced `router.setParams({ id })` (`150 ms`), removed the unused `flipDirection` pre-curl re-render, tightened arrow curls to `155 ms` `Easing.out(Easing.quad)` starting at `W - 44` / `-W + 52`, switched lookups to an O(1) `ALL_HYMNS_BY_ID` map, capped off-screen non-scrolled previews at `5` stanzas, and upgraded the arrows to `<Pressable>` with `14 pt` hitSlop.
- **TestFlight SDK 58 `2.1.0` iOS OTA #29 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a263b4-89ef-7011-a17d-fdcacf9b36d2` (`https://u.expo.dev/update/01a263b4-89ef-7011-a17d-fdcacf9b36d2`, group `0ad1b91d-a872-4694-8442-876806a457cf`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 3 edited mobile files), all 18 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings across `3,514` files), and Metro iOS bundle export (`138` assets).

## December 10, 2026 — Floating Transparent Hymn Header, Edge-to-Edge Fullscreen Canvas & Clear Liquid Glass Exit (`2.1.0-sdk58-1` iOS OTA #28)

- **Changes (`himnario/app/hymn/[id].tsx`):**
  - Converted the 3-zone hymn reader header (`✕` · logo · Cloud) from a solid flex-flow container (`backgroundColor: theme.background`) into a floating transparent overlay (`position: 'absolute', top: 0, pointerEvents="box-none"`) backed by a soft see-through feather gradient (`0.74 → 0.34 → 0`) that fades completely to `0%` in Fullscreen Focus mode.
  - Extended `<PageFlipTransition>` and `<ScrollView>` edge-to-edge from `y = 0` with synced `readerTopPad` (`insets.top + 52` normal, `Math.max(insets.top, 18) + 8` Fullscreen Focus, matching page-curl previews pixel-for-pixel) so scrolled lyrics pass visibly behind the header instead of clipping behind an opaque top box.
  - Switched the Fullscreen Focus top-right exit circle to `glassEffectStyle="clear"` (`intensity={42}`) on iOS and a clean translucent circle on Android.
- **TestFlight SDK 58 `2.1.0` iOS OTA #28 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a26392-2428-7315-87d8-09e316fbd2ca` (`https://u.expo.dev/update/01a26392-2428-7315-87d8-09e316fbd2ca`, group `605a491a-c96a-40a1-b570-704ff16c875d`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 18 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings across `3,514` files), and Metro iOS bundle export (`138` assets).

## December 10, 2026 — `v2.1.0` UI/UX Micro-Interaction & Zero-Lag Sheet Polish (`2.1.0-sdk58-1` iOS OTA #27)

- **Changes (`himnario/utils/gestureMotion.ts`, `himnario/utils/useSheetBackdropGesture.ts`, `himnario/components/CustomizeReadingSheet.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/components/AddToPlaylistModal.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/components/AppShareSheet.tsx`, `himnario/components/AuthSheet.tsx`, `himnario/components/MiniPlayer.tsx`, `himnario/components/MusicPlayer.tsx`, `himnario/components/ProjectorModal.tsx`, `himnario/app/hymn/[id].tsx`, `scripts/test-gesture-motion.cjs`):**
  - **Interactive `A`/`A`, `−`/`+` Nudges, `44 pt` Preview Ceiling & Full-Row Switch Taps (`CustomizeReadingSheet.tsx`):** Wrapped small `A` and big `A` on **Tamaño de texto** in pressable `TouchableOpacity` buttons (`±1 px`, haptics, endpoint dimming), lifted the live preview font scale cap from `28 pt` → `44 pt` (and title up to `30 pt`) so sizing visibly grows across the entire `12–64 px` range, unified **Espaciado entre caracteres** (`±1%`), **Espaciado entre palabras** (`±2%`), and **Márgenes** (`±5%`) with top-right tap-to-reset values and `−`/`+` fine-step buttons, and made full switch rows tappable (**Texto en negrita**, **Personalizar**, **Alinear letra a la izquierda**).
  - **Zero-Lag Swipe-Down Sheet Dismissal (`gestureMotion.ts`, `useSheetBackdropGesture.ts`, `TextSizeSheet.tsx`, `AddToPlaylistModal.tsx`, `ShareSheet.tsx`, `AppShareSheet.tsx`, `AuthSheet.tsx`):** Replaced the slow overdamped closing `withSpring` tail with deterministic `sheetDismissDurationMs()` + `dismissSheetFromJS()` (`0 ms` instant unmount when dragged to `>= 92%`, velocity-matched `85–185 ms` `Easing.out(Easing.cubic)` otherwise, keeping elastic `SHEET_OPEN_SPRING` on open/cancel); measured real `TextSizeSheet` height via `onLayout` for exact `travel`, added immediate `pointerEvents="none"` pass-through on close commit, memoized all 4 gestures (downward-only `bodyPan`), committed typed `draftPx` + `Keyboard.dismiss()` on close, made `1.65×` Interlineado tappable-to-reset, and wired reliable `onDismiss` modal handoff into **Personalizar**.
  - **Player, Projector & Fullscreen Micro-Polish (`MiniPlayer.tsx`, `MusicPlayer.tsx`, `ProjectorModal.tsx`, `app/hymn/[id].tsx`):** Switched `MiniPlayer` track-swipe commit to velocity-matched `70–145 ms` cubic-out (instant at `>= 90%`), memoized `MusicPlayer` `artworkPan`/`pan`, made `ProjectorModal`'s top bar, Keynote dock, and watermark smoothly fade (`210 ms` native-driver `Animated.timing`) as absolute overlays so centered lyrics never shift vertically, and smoothly faded `< prev` / `next >` arrows & top `statusBarScrim` with `flexGrow: 1` full-canvas tap in Fullscreen Focus mode.
- **TestFlight SDK 58 `2.1.0` iOS OTA #27 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a26365-c8a2-70a8-b899-57d95750f1ba` (`https://u.expo.dev/update/01a26365-c8a2-70a8-b899-57d95750f1ba`, group `4c3662d3-1e9c-4625-b534-6bacc69e5fc8`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 12 modified mobile files), all 18 `scripts/test-*.cjs` suites (`PASS`, including new `sheetDismissDurationMs` tests in `test-gesture-motion.cjs`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,514` files), and Metro iOS bundle export (`2,669` modules, `138` assets).

## December 10, 2026 — Flicker-Free Player Swipes/Expand, Fullscreen Focus Reader & Liquid Glass 4-Theme `ProjectorModal` (`2.1.0-sdk58-1` iOS OTA #26 + Pages `v58`–`v59`)

- **Changes (`himnario/audio/android-playback-controller.ts`, `himnario/audio/native-player.ts`, `himnario/components/MiniPlayer.tsx`, `himnario/components/MusicPlayer.tsx`, `himnario/context/NowPlayingContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/app/_layout.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/ProjectorModal.tsx`, `scripts/test-android-playback.cjs`):**
  - **Flicker-Free Spotify / YouTube Music Player Transitions (`android-playback-controller.ts`, `native-player.ts`, `MiniPlayer.tsx`, `MusicPlayer.tsx`):** Added intent-driven `desiredPlaying` state so `startTrackLoad` / `load` keep `isPlaying: true` optimistically and `playbackState(playing, loading, explicitlyPaused)` ignores transient `AVPlayer` `Buffering`/`Loading`/`Ready` frames while playing (only explicit `State.Paused`/`Stopped`/`Ended`/interruption/error sets `isPlaying: false`); suppressed `MiniPlayer`'s vertical pulse bounce on track swaps/horizontal swipes; added a `450 ms` grace delay before showing the buffering spinner inside `MusicPlayer`'s Play/Pause circle (never dimming to `0.35` or disabling while loading); and stopped `ProgressSection` from snapping to `0:00` or disabling scrubbing on brief `isLoading` pulses.
  - **Apple Books–Style Fullscreen Focus Reading Mode (`NowPlayingContext.tsx`, `app/_layout.tsx`, `app/hymn/[id].tsx`, `LanguageContext.tsx`):** Single-tap on the hymn lyrics canvas OR tap **`Pantalla completa` / `Fullscreen`** inside the top-right Cloud popover to smoothly fade out the top header, bottom reading pill/arrows, global `MiniPlayer`, and iOS Status Bar via 120Hz Reanimated while keeping horizontal page-curl swiping active and showing a subtle translucent top-right exit circle (`arrow.down.right.and.arrow.up.left`); automatically exits on screen blur or modal open.
  - **Editorial Liquid Glass `ProjectorModal` Upgrade (`ProjectorModal.tsx`, `app/hymn/[id].tsx`, `LanguageContext.tsx`):** Rebuilt `ProjectorModal` to match web `v59` & iOS 26/27 Liquid Glass: 4 persisted editorial paper themes (`Obsidiana`, `Pizarra`, `Sepia`, `Marfil` saved in `AsyncStorage` & mirrored to AirPlay/HDMI `ExternalProjector`), `2.5 pt` Sacred Ink top progress bar, unified `GlassCloseButton`, floating `GlassSurface` Keynote dock with `4 s` inactivity auto-hide, inherited `Personalizar Texto` font family, operator-only **`Siguiente` / `Next`** stanza whisper inside the dock, SF Symbols (`AppMenuIcon`), and an in-modal **Quick Hymn Jump** search overlay that switches hymns without dropping AirPlay/HDMI (syncing the underlying reader cleanly via `router.replace` on close) — keeping pure `90deg` view rotation on iOS without ever calling `ScreenOrientation.lockAsync`.
  - **Web `v58`–`v59` Parity (Commits `f4b126a`, `e042531`):** Pages `v58` (`dbe842d1`) collapses `.reader-smart-rail` to its `60px` icon pill whenever the `Apariencia` popover is open (`body.reader-appearance-open`), and Pages `v59` (`d519e582`) fixes `F` / `#reader-focus` (true browser `requestFullscreen()` + instant Zen Focus) and upgrades web Proyector (`docs/js/projection.js`, `docs/css/projection.css`) with a floating Keynote glass dock, `3.5 s` auto-hide, 4 paper themes, `?` shortcuts popover, next-stanza whisper, and `G` quick hymn jump.
- **TestFlight SDK 58 `2.1.0` iOS OTA #26 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a2634e-03c1-7ccc-abd3-531145a4b0cc` (`https://u.expo.dev/update/01a2634e-03c1-7ccc-abd3-531145a4b0cc`, group `2aa72efa-65f0-42d3-951d-c2dc4cf04964`)
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** `v58` **`dbe842d1`** (`https://dbe842d1.ebp-himnario.pages.dev`) · `v59` **`d519e582`** (`https://d519e582.ebp-himnario.pages.dev`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 9 modified mobile files), all 16 `scripts/test-*.cjs` suites (`PASS`, including 20/20 in `test-android-playback.cjs` with new flicker-free rapid-skip & transient-buffer regression tests), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,514` files), and Metro iOS bundle export (`2,669` modules, `138` assets).

## December 10, 2026 — Option B Lossless R2 Leading + Trailing Silence Trim (`612/655` `v2` Tracks), Throttled 2-Worker Offline Refresh & Zero-Seek Native/Web Playback (`2.1.0-sdk58-1` iOS OTA #25 + Pages `v57`)

- **Changes (`himnario/data/audioRegistry.native.ts`, `himnario/audio/offline-audio.ts`, `himnario/audio/native-player.ts`, `himnario/audio/android-playback-controller.ts`, `scripts/test-android-playback.cjs`, `docs/index.html`, `docs/js/audio-player.js`; deleted retired `himnario/data/audioLeadTrim.ts` & `docs/js/audio-lead-trim.js`):**
  - **Physical Lossless Leading + Trailing Silence Trim on Cloudflare R2 (`ebp-himnario-audio`):** Scanned all `655` registered `.m4a` masters at `-52 dB` (leaving an `80 ms` start attack cushion and `600 ms` trailing reverb decay cushion; middle musical pauses untouched), losslessly trimmed all `612` affected files (`325` start + `581` end, removing `2,092 s` / `34.9 min` of dead air, `0` anomalies) with `ffmpeg -c copy -avoid_negative_ts make_zero -movflags +faststart`, verified every single file (`612/612`) via `ffprobe` + full-file zero-error AAC decode + `+faststart` box check, and uploaded `612/612` to R2 (`0` failures; live `hymn_1.m4a?v=2` verified at `start=0.000000, dur=176.41s`, `hymn_384.m4a?v=2` at `start=0.000000, dur=175.75s`). Untouched original masters stay in `docs/audio/` in git (never bulk-reupload `docs/audio/` to R2).
  - **Automatic Silent v2 Refresh (`audioRegistry.native.ts`, `offline-audio.ts`):** Bumped the `612` trimmed IDs to revision `2` (`?v=2`) in `AUDIO_REVISIONS` so streaming devices & web bust CDN/browser caches cleanly and devices with offline downloads automatically delete superseded `v1` files and swap in trimmed `v2` copies through a new bounded 2-worker `enqueueStaleRevisionRefresh()` queue (`STALE_REFRESH_CONCURRENCY = 2`, cancelled cleanly on `deleteSavedHymnAudio()` and yielded to `downloadAllHymnAudio()`).
  - **Zero-Seek Native & Web Playback + Agent Handoff Comments (`native-player.ts`, `android-playback-controller.ts`, `docs/js/audio-player.js`, `AGENTS.md`, `CLAUDE.md`):** Retired the temporary OTA #24 JS seek-offset workaround (`audioLeadTrim.ts` / `audio-lead-trim.js`) so byte 0 of every track plays directly with zero post-load `seekTo` latency and true native gapless transitions via `AVQueuePlayer` / `ExoPlayer`, added `?v=2` cache-busting on web R2 URLs, and documented the full audio architecture in file headers and agent guides.
- **TestFlight SDK 58 `2.1.0` iOS OTA #25 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a2626e-9eb3-7748-9bea-8fac6c5fcbea` (`https://u.expo.dev/update/01a2626e-9eb3-7748-9bea-8fac6c5fcbea`, group `b03cd256-2c38-4ad9-be59-9445f8d278bd`)
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`, `v57`):** **`aaebbad3`** (`https://aaebbad3.ebp-himnario.pages.dev`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), `node --check docs/js/audio-player.js`, all 16 `scripts/test-*.cjs` suites (`PASS`, including 20/20 in `test-android-playback.cjs` with new throttled 2-worker v2 auto-refresh test), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,515` files), Metro iOS bundle export (`2,669` modules, `138` assets), and live R2 `ffprobe` checks on `hymn_1.m4a?v=2` and `hymn_384.m4a?v=2`.

## December 10, 2026 — `v2.1.0` Liquid Glass Cloud Button & Instant-Skip Audio Engine (`2.1.0-sdk58-1` iOS OTA #24) + 89 Lossless `+faststart` R2 Audio Remuxes + Web `v56` (`Apariencia` / `Personalizar lectura` + Leading-Silence Trim & Prefetch)

- **Changes (`himnario/app/hymn/[id].tsx`, `himnario/audio/native-player.ts`, `himnario/audio/android-playback-controller.ts`, `himnario/audio/offline-audio.ts`, `himnario/data/audioLeadTrim.ts`, `scripts/test-android-playback.cjs`, `docs/index.html`, `docs/css/reading-player.css`, `docs/js/library.js`, `docs/js/customize-reading.js`, `docs/js/audio-lead-trim.js`, `docs/js/audio-player.js`):**
  - **Symmetrical Native Liquid Glass Cloud Button (`app/hymn/[id].tsx`):** Upgraded the top-right Cloud quick-actions button to match `GlassCloseButton`'s `36×36` interactive iOS 26/27 `GlassSurface` circle (`glassEffectStyle="regular"`, `intensity={65}`, matching shadow & subtle active tint when `quickMenuOpen` is open, `18pt` `cloud`/`cloud.fill` SF Symbol, and unclipped `#34C759` outer-rim synced dot) with an Android/Web circular tonal fallback.
  - **Low-Latency Zero-Teardown Sliding Audio Queue (`native-player.ts`, `android-playback-controller.ts`, `offline-audio.ts`):** Configured `TrackPlayer.setupPlayer({ waitForBuffer: false, minBuffer: 5, maxBuffer: 25, playBuffer: 0.5, backBuffer: 10 })` (disabling iOS `AVPlayer.automaticallyWaitsToMinimizeStalling` natively and cutting Android `playBuffer` from `2.5s → 0.5s`); replaced per-skip `TrackPlayer.reset() + add()` (which deactivated AirPods `AVAudioSession` on every skip!) with a sliding native queue (`[prev?, current, next?]`) using `TrackPlayer.skipToNext()` / `skipToPrevious()` / in-place `TrackPlayer.load()` + `Event.PlaybackActiveTrackChanged` gapless sync; added rapid-skip coalescing ("latest target wins"), a deterministic Fisher-Yates Shuffle deck so Next/Previous/Prefetch/Upcoming always agree 100%, deferred self-caching (`1.2s` delay so downloads never steal startup bandwidth), and `+1/+2/-1` background prefetching that upgrades pre-queued `https://` items to local `file://`.
  - **Leading-Silence Skip Map (`audioLeadTrim.ts`, `docs/js/audio-lead-trim.js`, `docs/js/audio-player.js`):** Measured all `655` registered `.m4a` files via `ffmpeg silencedetect` at `-50 dB` with an `80 ms` natural attack cushion (`336/655` trimmed, eliminating `2.04 s`–`6.40 s` of dead air on tracks like Hymns `#1`–`#8`, `#154`, `#186`, `#257`, `#532`), wired into both mobile (`skipToNext(leadTrim)` + one-shot `State.Ready`/`Playing` guard cleared on manual seek) and `himnarioebp.com` web playback (alongside web next-track `<audio>` preloading & deterministic web shuffle).
  - **Lossless `+faststart` Remux on Cloudflare R2 (`ebp-himnario-audio`):** Remuxed all `89` non-faststart recordings (Hymns `#1–#91`, whose `moov` atom previously sat at the end of the file) losslessly with `ffmpeg -c copy -movflags +faststart` (`89/89` uploaded to R2 with `Cache-Control: public, max-age=86400`; live `hymn_1.m4a` verified `206`, `moov` inside first 1 KB). Note: Wrangler OAuth token has `zone (read)` only, so adding the 4-click Cloudflare Dashboard Cache Rule (`Hostname == audio.himnarioebp.com` AND `URI Path ends with .m4a` → Eligible for cache) remains for the owner in the Dashboard to flip `cf-cache-status: DYNAMIC → HIT`.
  - **Web `v56` Reader Polish (`docs/index.html`, `docs/js/library.js`, `docs/js/customize-reading.js`, `docs/css/reading-player.css`):** Renamed reader popover & rail label to **`Apariencia` / `Appearance`** and studio modal to **`Personalizar lectura` / `Customize Reading`**, and replaced the rectangular browser focus ring on `#reader-font-size`/`#reader-leading` with a clean keyboard-only circular `:focus-visible` thumb halo.
- **TestFlight SDK 58 `2.1.0` iOS OTA #24 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a26255-97dc-7642-b1da-9b0998a08ef9` (`https://u.expo.dev/update/01a26255-97dc-7642-b1da-9b0998a08ef9`, group `ede5730b-3164-4383-9883-1bf6357b26dd`)
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`, `v56`):** **`dd9fe0eb`** (`https://dd9fe0eb.ebp-himnario.pages.dev`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings across all 5 touched/created mobile files), `node --check` on all 4 touched web JS files, all 16 `scripts/test-*.cjs` suites (`PASS`, including 19/19 in `test-android-playback.cjs`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `1,920` files), Metro iOS bundle export (`2,670` modules, `138` assets), and live R2 `Range: bytes=0-1023` verification (`moov in first 1KB: true`).

## December 10, 2026 — Live `v2.0.0` Fix: Blank `/feedback-sheet` Report/Contact Sheet & Clean Feedback Links (`2.0.0-sdk58-1` iOS OTA #11 + Android OTA #7) + Desktop Zero-Flash Route Guard (Pages `v53`)

- **Source (`2.0.0-sdk58-1`):** Isolated detached worktree from `aa2ce66` (`version: "2.0.0"`, `runtimeVersion: "2.0.0-sdk58-1"`) with Hymn #364 fix (`alabanzasPaginas.js`), verified working `feedback-sheet.tsx` (Reanimated root `interpolateColor` opaque swipe-up, `<ScrollView>` as direct first child of root with `automaticallyAdjustKeyboardInsets`, `<Stack.Toolbar>` native Liquid Glass `✕`, bold SF Pro font — fixing the blank sheet regression introduced in OTA #10 `01a25785`), `useAccessibilityPrefs.ts`, clean `_layout.tsx` `feedback-sheet` `formSheet` config, clean `https://himnarioebp.com/feedback` URLs (eliminating `.html` `308` redirects across `utils/feedback.ts`, `AuthSheet.tsx`, `VerseCard.tsx`, and `LanguageContext.tsx`), and `Linking.openURL` fallback inside `AuthSheet.openExternalLink`.
- **Live SDK 58 `2.0.0` iOS OTA #11 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.0.0-sdk58-1"` — App Store Build #49; `2.1.0-sdk58-1` untouched):**
  - **Update ID:** `01a261e4-4e8b-7105-84d4-d3a81294f904` (`https://u.expo.dev/update/01a261e4-4e8b-7105-84d4-d3a81294f904`, group `289acc5a-59e9-4235-b320-a6fd45fc1831`)
- **Live SDK 58 `2.0.0` Android OTA #7 (`--branch production --environment production --platform android`, `runtimeVersion: "2.0.0-sdk58-1"` — `versionCode 5`):**
  - **Update ID:** `01a261e5-aeb4-7cd7-92fc-750c38d06428` (`https://u.expo.dev/update/01a261e5-aeb4-7cd7-92fc-750c38d06428`, group `24937aca-96f1-4f19-94f0-ab333061e1c7`)
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`, `v53`):** **`e83140e3`** (`https://e83140e3.ebp-himnario.pages.dev`) — adds synchronous `<head>` boot route guard (`ebp-boot-subroute` / `ebp-boot-reader` / `ebp-boot-dark`) in `docs/index.html` + cleanup in `docs/js/library.js` so navigating to `/himnos`, `/favoritos`, `/indice`, or `/himnos/:id` never flashes `#home-view` (**Inicio**) before first paint.
- **Verification:** `tsc --noEmit` (`0` errors on both `2.0.0` worktree and `main`), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings across `3,514` files), `node --check docs/js/library.js`, and Metro iOS (`2,656` modules) + Android (`2,725` modules) bundle exports.

## December 9, 2026 — `Personalizar Texto` Polish: 3×3 Squircle `Aa` Visual Font Grid w/ Live Bold Preview, Zero-Wrap `Aa` Badge & Clean `Personalizar Texto` Row in Settings (`2.1.0-sdk58-1` iOS OTA #23)

- **Changes (`himnario/components/CustomizeReadingSheet.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/components/screens/Settings.android.tsx`):**
  - **3×3 Visual Squircle `Aa` Font Grid (`CustomizeReadingSheet.tsx`):** Replaced the expanded vertical font list with a 3×3 grid of continuous-corner rounded-rectangle squircles (`borderRadius: 16, borderCurve: 'continuous'`, 3 equal rows × 3 equal tiles) so all 9 native iOS fonts are visible side by side below the pinned hymn preview with zero scrolling; each tile shows `Aa` in that real typeface + font name below, highlights the active font with a Sacred Ink border/tint, and reflects the **Texto en negrita (`B`)** toggle live on all 9 `Aa` tiles.
  - **Zero-Wrap `Aa` Leading Badge (`CustomizeReadingSheet.tsx`):** Widened `glyphBadge` and `glyphBadgeBold` from `24pt` to `30pt` and added `numberOfLines={1}` + `adjustsFontSizeToFit` (`minimumFontScale={0.82}`) so `Aa` never line-breaks on wider typefaces.
  - **Cleaner `Personalizar Texto` Settings Row (`Settings.ios.tsx`, `Settings.android.tsx`):** Removed the trailing `Clásica · 22 px` summary string from the `Personalizar Texto` row on both iOS and Android so the row displays only the icon, title, and disclosure chevron `›`.
- **TestFlight SDK 58 `2.1.0` iOS OTA #23 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25d93-fb1b-7044-aaea-e0ebfaa201fd` (`https://u.expo.dev/update/01a25d93-fb1b-7044-aaea-e0ebfaa201fd`, group `5ef05cc7-641f-42ec-b5cb-29fc8132a6e6`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings across all 3 edited files), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,512` files), and Metro iOS bundle export (`2,669` modules, `138` assets).

## December 9, 2026 — `Personalizar Texto` Studio v2: 9 Native iOS Fonts w/ Inline Preview Drawer, Word Spacing (`-20%..+20%`), Character Spacing (`-10%..+20%`), `DialRuler` Line Spacing, Sacred Ink Toggles, Light/Dark Preview Chip, Tap-Value Reset, Centered Verse Numbers & `Personalizar` Button + Tight Grabber Hover in `Configurar Texto` (`2.1.0-sdk58-1` iOS OTA #22)

- **Changes (`himnario/theme/fonts.ts`, `himnario/theme/ThemeContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/utils/wordSpacing.tsx`, `himnario/components/CustomizeReadingSheet.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/components/screens/Settings.android.tsx`):**
  - **9 Built-In Native iOS Fonts + Inline Expanding Preview Drawer (`fonts.ts`, `CustomizeReadingSheet.tsx`, `Settings.ios.tsx`, `Settings.android.tsx`):** Expanded `ReaderFontStyle` from 3 to 9 genuine built-in iOS native families — core trio first (**Clásica** `ui-serif`, **Moderna (San Francisco)** `System`, **Suave** `ui-rounded`) followed by **Avenir Next**, **Iowan** (`Iowan Old Style`), **Seravek**, **Charter**, **Georgia**, and **Palatino** — and replaced the system dropdown with an Apple Books–style inline expanding font drawer directly below the pinned preview, rendering each font in its own real typeface with a Sacred Ink checkmark.
  - **Word Spacing (`-20%..+20%`), Expanded Character Spacing (`-10%..+20%`) & `DialRuler` Line Spacing (`ThemeContext.tsx`, `wordSpacing.tsx`, `CustomizeReadingSheet.tsx`, `app/hymn/[id].tsx`):** Expanded `readerLetterSpacing` to `-10..20`, added persisted `readerWordSpacing` (`-20..20`, zero-overhead raw string at `0%` via `renderWordSpacedLine()` across live stanzas and page-turn previews), switched Line Spacing inside `CustomizeReadingSheet` to the horizontal-locked tactile `DialRuler` (`0.85×–2.60×`) with `-`/`+` nudges, and replaced iOS green (`#34C759`) switches/accents with **Sacred Ink** (`#6E1619` light / `#9E2F34` dark).
  - **Studio & Reader UX Polish (`CustomizeReadingSheet.tsx`, `TextSizeSheet.tsx`, `app/hymn/[id].tsx`):** Kept verse numbers (`1`, `2`, `3`) & `CORO` centered even when **Left-Align Lyrics** is ON; added a bottom **`Personalizar` / `Customize`** pill inside `Configurar Texto` launching `CustomizeReadingSheet` with a live preview of the current hymn (fallback to *¡Cuán Grande es Él!* from Settings); fixed `Configurar Texto`'s top grabber pill hover gap (`position: 'absolute', top: -24, height: 24` with `<SheetGrabber inline interactive />`); added a top-right **Light/Dark preview toggle chip** inside the pinned preview stage; and made every numeric readout (`22 px`, `1.65×`, `%`) tappable to reset that individual control.
- **TestFlight SDK 58 `2.1.0` iOS OTA #22 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25d7f-c4bf-7b39-b4f7-8e9a52344f13` (`https://u.expo.dev/update/01a25d7f-c4bf-7b39-b4f7-8e9a52344f13`, group `146fd1d4-f633-4a37-8569-daa678401162`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings across all 9 touched/created files), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,512` files), and Metro iOS bundle export (`2,669` modules, `138` assets).

## December 9, 2026 — Apple Books `Personalizar Texto` Studio in Settings, Cloud Popover 1-Tap Language Switch & Unified Native Liquid Glass `✕` Buttons (`2.1.0-sdk58-1` iOS OTA #21)

- **Changes (`himnario/components/CustomizeReadingSheet.tsx`, `himnario/components/GlassCloseButton.tsx`, `himnario/theme/fonts.ts`, `himnario/theme/ThemeContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/components/screens/Settings.android.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/AddToPlaylistModal.tsx`, `himnario/components/AppShareSheet.tsx`, `himnario/components/PdfEditor.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/components/MusicPlayer.tsx`):**
  - **Apple Books–Style `Personalizar Texto` / `Customize Text` Studio (`CustomizeReadingSheet.tsx`, `Settings.ios.tsx`, `Settings.android.tsx`):** Decluttered Settings' `Apariencia` section down to `Modo oscuro` + one clean **`Personalizar Texto` / `Customize Text ›`** row with a live summary (`Clásica · 22 px`), opening a dedicated `pageSheet` studio with a pinned live hymn preview at top (circular `✕` cancel left · title center · circular `✓` save right + soft bottom fade) and scrollable grouped controls below: `Aa` Font (`Clásica` / `Moderna` / `Suave`), independent **`B` Bold Text** toggle, continuous Liquid Glass Font Size slider, **`Personalizar` / `Customize`** master toggle expanding Line Spacing (`0.85×–2.60×`), Character Spacing (`-4%` to `+12%`), Margins (`-50%` to `+80%`), and **`Alinear a la izquierda` / `Left-Align Lyrics`**, plus a full-width **`Restablecer estilo` / `Reset Style`** pill.
  - **Persisted Typography Engine (`fonts.ts`, `ThemeContext.tsx`, `app/hymn/[id].tsx`):** Added Bold weight variants for all 3 families (`serif`, `sans`, `rounded`), persisted `readerBoldText`, `readerCustomLayout`, `readerLetterSpacing`, `readerMarginOffset`, and `readerTextAlign` in `AsyncStorage`, and wired them live across the hymn reader title, verses, chorus, and page-curl previews.
  - **1-Tap `Idioma` / `Language` Row in Cloud Popover & `Configure Text` `17pt` Header (`app/hymn/[id].tsx`, `TextSizeSheet.tsx`):** Added an **`Idioma` / `Language`** row (`globe` SF Symbol + live `Español` / `English` pill) inside the top-right Cloud quick-actions popover, and refined `Configurar Texto` / `Configure Text` to `17pt` `SemiBold` (`-0.3` tracking).
  - **Unified Native Liquid Glass `✕` Close Buttons (`GlassCloseButton.tsx`):** Created one shared iOS 26/27 interactive Liquid Glass circular `✕` component (Sacred Ink `#6E1619` `xmark` in light mode / `#FFFFFF` in dark mode) and unified all 8 close buttons across `TextSizeSheet`, `CustomizeReadingSheet`, Hymn Reader (`app/hymn/[id].tsx`), `AddToPlaylistModal`, `AppShareSheet`, `PdfEditor`, `ShareSheet`, and `MusicPlayer` (`forceDark`).
- **TestFlight SDK 58 `2.1.0` iOS OTA #21 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25d66-6fc6-7e39-a24b-f2171ec09401` (`https://u.expo.dev/update/01a25d66-6fc6-7e39-a24b-f2171ec09401`, group `d6c48206-791c-443b-9d7c-5eca22f9023e`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 14 touched/created files), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,511` files), and Metro iOS bundle export (`2,668` modules, `138` assets).

## December 9, 2026 — `Configurar texto` Polish: Apple SF Rounded (`Suave`) 3rd Font Tile, Top-Left Circular `✕` Header & Taller Popover (`2.1.0-sdk58-1` iOS OTA #20)

- **Changes (`himnario/theme/fonts.ts`, `himnario/theme/ThemeContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/components/TextSizeSheet.tsx`):**
  - **Apple SF Rounded (`Suave` / `Rounded`) 3rd Font Tile:** Replaced `Negrita` with native iOS **`ui-rounded`** (Apple SF Rounded) so all three `Aa` tiles showcase Apple's three genuinely distinct native system typeface designs side by side (**Clásica** `ui-serif` · **Moderna** `System` · **Suave** `ui-rounded`), with automatic migration of any previously saved `'bold'` preference to `'rounded'`.
  - **Apple Books–Style Circular `✕` Close Button & `Configurar texto` Header:** Added a `34pt` circular translucent `✕` dismiss button at the top-left right beside the renamed **`Configurar texto` / `Configure text`** header (`16pt` bold), keeping the single **`Restablecer` / `Reset`** word on the right.
  - **Taller, Airier Popover Proportions:** Increased popover vertical padding, header height, `Aa` tile height (`80pt`), and row gaps so the entire card and the right-side Control Center `Brillo` pillar feel balanced and uncrowded.
- **TestFlight SDK 58 `2.1.0` iOS OTA #20 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25d50-8ff7-701a-8315-8031048bb18f` (`https://u.expo.dev/update/01a25d50-8ff7-701a-8315-8031048bb18f`, group `06b61831-b9a4-485c-a897-670b6c3181d1`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings across all 4 files), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets).

## December 9, 2026 — `AA Texto` Polish: 3 Apple Books `Aa` Font Tiles, Swipe-Down from Middle, Bottom-Bar Tap Dismiss & `22 px` Spacing (`2.1.0-sdk58-1` iOS OTA #19)

- **Changes (`himnario/theme/fonts.ts`, `himnario/theme/ThemeContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/hymn/[id].tsx`):**
  - **3 Apple Books–Style `Aa` Font Preset Tiles (`TextSizeSheet.tsx`, `fonts.ts`, `ThemeContext.tsx`, `app/hymn/[id].tsx`):** Replaced the text preview card with 3 rounded squircle font tiles (**Clásica / Classic** serif, **Moderna / Modern** sans, **Negrita / Bold** bold serif), persisted via `AsyncStorage` (`readerFontStyle`), reset on `Restablecer`, and applied live across both hymn titles and lyrics (including page-curl previews and mirrored bleed-through) using 100% native system font tokens.
  - **Swipe Down from Middle & Grabber (`TextSizeSheet.tsx`):** Added vertical-only `grabberPan` and `bodyPan` (`failOffsetX([-14, 14])`) across the grabber and entire left/middle body while keeping `BrightnessPillBar` untouched on the right so dragging brightness never dismisses the sheet and horizontal drags stay silky.
  - **Bottom-Bar Tap-to-Dismiss & `22 px` Spacing (`TextSizeSheet.tsx`):** Added `pointerEvents="box-none"` on `sheetHost` and `iosPopoverWrap` so tapping the bottom `AA TEXTO | CLARO` / Play bar passes through to dismiss immediately, and increased `rowBlock` vertical gap so `22 px` never collides with the larger `A` icon underneath.
- **TestFlight SDK 58 `2.1.0` iOS OTA #19 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25d42-f269-7474-b16b-58db22c8e6c0` (`https://u.expo.dev/update/01a25d42-f269-7474-b16b-58db22c8e6c0`, group `b8e8afce-8793-4d27-bd3f-b977e96f6b38`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings across all 5 files), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets).

## December 9, 2026 — Apple Books Inverted Left-Spine Page Unfold (`2.1.0-sdk58-1` iOS OTA #18)

- **Changes (`himnario/components/PageFlipTransition.tsx`, `himnario/app/hymn/[id].tsx`):**
  - **True Left-Spine Physical Book Physics (`PageFlipTransition.tsx`):** Locked the fold solver to a persistent left spine (`isLeft = false`) so swiping left-to-right (or tapping `< prev`) performs Apple Books' authentic **inverted page unfold**: the current hymn stays stationary underneath while the previous hymn rolls back out of the left spine (`-W → W - 1`) on top of it, displaying the flat right-side-up previous page on the left, the curled reverse paper flap with faint mirrored bleed-through + 3D cylindrical specular highlight in the middle, and a soft cast shadow over the current page on the right. On Hymn #1 (`!hasPrev`), swiping left-to-right no longer peels an empty page.
  - **Mirrored Previous-Page Back Preview (`app/hymn/[id].tsx`):** Added `prevBackPreview` (`transparentBg: true`) via `renderPrevBack` so the curled-back paper leaf shows subtle mirrored text of the incoming previous hymn.
- **TestFlight SDK 58 `2.1.0` iOS OTA #18 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25d37-24b9-74fb-ab16-ef5eab3bc310` (`https://u.expo.dev/update/01a25d37-24b9-74fb-ab16-ef5eab3bc310`, group `d54bc31e-9f56-43cd-9837-a27f368acf53`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings on `PageFlipTransition.tsx` & `app/hymn/[id].tsx`), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets).

## December 9, 2026 — Clean Buttonless iOS `Link.Preview` Lyrics Card & Top Cloud Sync Header in Quick-Actions Popover (`2.1.0-sdk58-1` iOS OTA #17)

- **Changes (`himnario/app/hymn/[id].tsx`):**
  - **Uncluttered iOS Peek & Pop Preview (`useIsPreview()`):** Detected `<Link.Preview />` mode via Expo Router's `useIsPreview()` hook so long-pressing any hymn row renders a clean, editorial lyrics preview (compact centered `El Buen Pastor` emblem + hymn title/verses + soft `54pt` bottom fade scrim) with **zero** overlapping floating `AA TEXTO | CLARO` pill, `▶ Play` circle, `< prev / next >` arrows, or `✕`/`☁️` buttons — and without polluting `Recientes` while peeking.
  - **Cloud Sync Header on Top of Quick-Actions Popover:** Moved the flush 1-tap Cloud sync row (`Isaac Duran / Sincronizar ↻` or Sign In) to the **top** of the top-right Liquid Glass popover above the `Guardar / 👍 / 👎` reactions row and the 4 clean single-word actions (`Listas`, `Proyector`, `Compartir`, `Comentarios`).
- **TestFlight SDK 58 `2.1.0` iOS OTA #17 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25d03-e90b-7633-a054-eeadcf2a8798` (`https://u.expo.dev/update/01a25d03-e90b-7633-a054-eeadcf2a8798`, group `5bf48fb7-9852-4ab6-8cb3-876d244cfc50`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings on `app/hymn/[id].tsx`), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets).

## December 9, 2026 — Single-Slot Compact Liquid Glass Toast Capsules, Popup Restraint & Full `30:00` Sleep Timer Badge (`2.1.0-sdk58-1` iOS OTA #16)

- **Changes (`himnario/components/ToastCapsule.tsx`, `himnario/utils/toast.ts`, `himnario/app/_layout.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/MusicPlayer.tsx`):**
  - **Compact Single-Slot Liquid Glass Capsule (`ToastCapsule.tsx`, `utils/toast.ts`, `app/_layout.tsx`):** Replaced full-width stacking `sonner-native` toast banners with an auto-sized centered iOS 26/27 Liquid Glass capsule (`GlassSurface` + native SF Symbols + optional inline pill `Deshacer` action), inspired by FrameKit's `StatusToastView` & Deargrain's Dynamic Island HUD. Fixed `id: 'ebp-status-capsule'` + `visibleToasts={1}` + `enableStacking={false}` guarantees rapid triggers update cleanly in place with zero vertical stacking.
  - **Zero Redundant Popups on Self-Evident Toggles (`app/hymn/[id].tsx`, `components/MusicPlayer.tsx`):** Removed toast spam on the Cloud popover's **Guardar** toggle (button icon/label/tint already flips live under the user's thumb) and `MusicPlayer`'s **Sleep Timer** picker (matching `1x` Speed: crisp haptic + instant live countdown badge morph with zero popup over the album artwork).
  - **Full `🌙 30:00` Sleep Timer Badge (`components/MusicPlayer.tsx`):** Replaced fixed `width: 52` on the Sleep Timer slot with a flexible `sleepActionWrap` (`minWidth: 52`) and generous `paddingHorizontal: 10` on `sleepBadgeActive` so `🌙 30:00` / `🌙 59:59` / `🌙 Fin` renders cleanly in full without truncating to `🌙 30...`.
- **TestFlight SDK 58 `2.1.0` iOS OTA #16 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25ce1-5fce-7aae-8c13-b5e7aacca612` (`https://u.expo.dev/update/01a25ce1-5fce-7aae-8c13-b5e7aacca612`, group `4062d5fe-491a-4f15-949c-f3db848deda1`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 5 touched files), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets).

## December 9, 2026 — Comprehensive `v2.1.0` Reader Fixes + IA/UI/UX/IxD Audit Polish: Desktop-Style Curl Shadow, Zero Line-1 Clipping (`0.85×`) + Compact Rhythm, Tall Control Center `Brillo` Pillar + Live Preview, 120Hz Reanimated Scrolls, Recent Searches, Undo Toasts & Oyelo Sleep Timer (`2.1.0-sdk58-1` iOS OTA #15)

- **Changes (`PageFlipTransition.tsx`, `app/hymn/[id].tsx`, `TextSizeSheet.tsx`, `BrightnessPillBar.tsx`, `app/_layout.tsx`, `app/+not-found.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/home.tsx`, `app/(tabs)/hymns.tsx`, `FavoritesScreen.tsx`, `PlaylistDetailScreen.tsx`, `HymnRowLink.tsx`, `TactilePressable.tsx`, `MusicPlayer.tsx`, `NowPlayingContext.tsx`, `utils/haptics.ts`, `utils/toast.ts`, `LanguageContext.tsx`, `app/churches.tsx`):**
  - **Clean Desktop-Style Page-Curl Shadow (`PageFlipTransition.tsx`):** Removed the 4-strip rectangular `featherLeft/Right/Top/Bottom` gradients that caused a corner bowtie/triangle shadow artifact, and wrapped the clipped reverse-paper leaf (`fwrap`) in a transparent `fwrapShadowHost` using native iOS `CALayer` alpha-silhouette drop shadow (matching Desktop `filter: drop-shadow(...)` with zero changes to fold math) plus `reduceMotion` fallback.
  - **Zero Line-1 Clipping at `0.85×` + Proportional Compact Rhythm (`app/hymn/[id].tsx`):** Preserved the full `0.85×–2.60×` range while rendering stanza lines individually with safe CoreText line height (`>= 1.24×`) and pulling lines 2+ upward cleanly (so Line 1 Spanish capitals/accents `¡ÁÉÍÓÚ` never slice off), AND scaled all 4 vertical gaps (`HIMNO N.º → Title`, `Title → Verse 1`, `Label → Line 1`, `Stanza → Stanza`) proportionally across `0.85× → 2.60×`.
  - **Option 1 `AA Texto` Popover (`TextSizeSheet.tsx`, `BrightnessPillBar.tsx`):** Added a compact live 2-line preview of the current hymn on top of `Tamaño` & `Interlineado` alongside a sleek, tall (`52pt` wide, `minHeight: 196pt`) full-height Apple Control Center vertical `Brillo` pillar (no top label stealing height).
  - **IA, 120Hz IxD & Devotional UX Sweep (`IA-UX-IXD-SKILLS-AUDIT.md`):** Wrapped root `<Stack>` in React Navigation's `<ThemeProvider>`, added `unstable_settings = { anchor: '(tabs)' }` + bilingual `app/+not-found.tsx`, added `NativeTabs` `tabPress` haptics + semantic `haptic.*` helpers, honored `reduceMotion` in `TactilePressable`, migrated legacy RN `Animated.Value` scroll animations to Reanimated v4 across `Home`, `Himnos`, `Favoritos`, and `PlaylistDetail`, upgraded key CTAs to `TactilePressable`, added persisted Recent Searches (last 5) + instant hymn-number jump in `Himnos`, wired 1-tap Undo `sonner-native` toasts on Favorite/Playlist removals, added Oyelo-style session-only `moon` / `moon.fill` Sleep Timer (`15/30/60 min` or End of hymn) beside `1x` Speed in `MusicPlayer`, and added `selectable` on `Iglesias` address & servant details.
- **TestFlight SDK 58 `2.1.0` iOS OTA #15 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25cd3-f778-7dad-b289-35cb2249dbd5` (`https://u.expo.dev/update/01a25cd3-f778-7dad-b289-35cb2249dbd5`, group `b5008134-7dd2-4edc-8c44-1e4d8b6746c3`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 19 modified/created files), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,508` files), and Metro iOS bundle export (`2,665` modules, `138` assets).

## December 9, 2026 — Minor UI Polish Sweep: Proportional Vertical `Brillo` Pillar, Cleaner `Inicio` Front Page, Unified SF Symbols & Smooth Settings Liquid Glass Sliders (`2.1.0-sdk58-1` iOS OTA #14)

- **Changes (`himnario/components/BrightnessPillBar.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/(tabs)/home.tsx`, `himnario/components/HomeHeaderActions.tsx`, `himnario/app/(tabs)/hymns.tsx`, `himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/app/churches.tsx`):**
  - **Proportional Vertical `Brillo` Pillar (`BrightnessPillBar.tsx`, `TextSizeSheet.tsx`):** Widened the upright Apple Control Center pillar (`50pt` → `60pt`, `minHeight: 118pt`, `MIN_FILL_HEIGHT: 40pt`, `borderRadius: 20pt`, `22pt` `sun.max.fill`, `12.5pt` bold tabular `%`) and added a subtle vertical hairline divider + aligned `Brillo` eyebrow alongside `Tamaño` & `Interlineado` so the 2-column popover feels naturally balanced.
  - **Cleaner Front Page (`home.tsx`, `HomeHeaderActions.tsx`):** Removed the redundant 3rd brand line from the Hero card and redundant bottom `Ver más →` from the Motto/Doctrine card (upgraded to `borderRadius: 20, borderCurve: 'continuous'` + tactile spring press), trimmed the verbose `Recientes` subtitle, added `tabular-nums` + single-line clamping, unified `Home` icons on native SF Symbols (`AppMenuIcon`), and wired `HomeHeaderActions` to `useAccessibilityPrefs()` (`Reduce Transparency` fallback).
  - **Unified SF Symbols, Squircle Cards & Tabular Numerals (`hymns.tsx`, `FavoritesScreen.tsx`, `churches.tsx`):** Replaced remaining raw `MaterialIcons` across `Himnos` (offline/audio badges, search bar, search headers, chevrons, footer, empty states) and `Favoritos` (`exploreHymns` CTA arrow & clear icon) with native SF Symbols via `AppMenuIcon`; added `borderCurve: 'continuous'` on grouped search cards and input/badge pills; added `fontVariant: ['tabular-nums']` to `Himnos` row/search numbers and the remaining `Iglesias` distance/summary readouts (zero map/sheet structural changes).
  - **Smooth Liquid Glass Sliders in Settings (`Settings.ios.tsx`):** Removed discrete `step` props from the native SwiftUI `Tamaño de Fuente` and `Interlineado` sliders so iOS 26/27 renders Apple's smooth continuous Liquid Glass magnifying thumb on touch (matching `TextSizeSheet.tsx`) while `applyFontPx`/`applyLineSpacing` continue rounding and firing selection haptics.
- **TestFlight SDK 58 `2.1.0` iOS OTA #14 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25ca4-9396-7312-8732-41b60eadd0e9` (`https://u.expo.dev/update/01a25ca4-9396-7312-8732-41b60eadd0e9`, group `f9da6177-c8fb-44d3-b924-433c40119770`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 8 edited files), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,507` files), and Metro iOS bundle export (`2,664` modules, `138` assets).

## December 9, 2026 — Vertical Apple Control Center `Brillo` Pillar & Strictly Horizontal Zero-Wobble `DialRuler` (`2.1.0-sdk58-1` iOS OTA #13)

- **Changes (`himnario/components/BrightnessPillBar.tsx`, `himnario/components/DialRuler.tsx`, `himnario/components/TextSizeSheet.tsx`):**
  - **Vertical Control Center `Brillo` Pillar:** Rebuilt `BrightnessPillBar` as an upright `50pt`-wide Apple Control Center vertical brightness pillar sitting cleanly on the right side of the card alongside **Tamaño** & **Interlineado** (cutting popover height by ~35%, rising smoothly from the bottom as you drag up/down or tap, with auto-contrasting `%` top readout, `sun.max.fill` bottom icon, and `10%` / endpoint haptics).
  - **Zero-Wobble Horizontal `DialRuler`:** Locked `DialRuler`'s iOS `UIScrollView` strictly horizontal (`alwaysBounceVertical={false}`, `alwaysBounceHorizontal`, `directionalLockEnabled`, `contentInsetAdjustmentBehavior="never"`, `automaticallyAdjustContentInsets={false}`, exact `RULER_HEIGHT` scroll frame & tick slot with no extra top padding) so **Interlineado** cannot be dragged or wobbled up/down.
- **TestFlight SDK 58 `2.1.0` iOS OTA #13 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25b18-fc8d-7824-9b35-57fd0e119825` (`https://u.expo.dev/update/01a25b18-fc8d-7824-9b35-57fd0e119825`, group `83fe8ad2-f3b4-4dc2-b106-015cbe184392`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`138` assets).

## December 9, 2026 — Redesigned Cloud Quick-Actions Popover: Larger `17pt` iOS 26 Menu Typography, 1-Word Labels & Flush Cloud Sync Footer (`2.1.0-sdk58-1` iOS OTA #12)

- **Changes (`himnario/app/hymn/[id].tsx`, `himnario/context/LanguageContext.tsx`):**
  - **Better Reading Flow (Reactions First):** Placed the `44pt` **Guardar / 👍 / 👎** bar at the top of the popover right under the user's thumb (`15pt` SemiBold, `17–19pt` SF Symbols).
  - **Larger iOS 26 Menu Typography & 1-Word Copy:** Enlarged menu rows to Apple `.body` sizing (`17pt` Medium, `48pt` row height, `20pt` aligned SF Symbols, inset hairline dividers, `286pt` popover width, `26pt` continuous squircle) and simplified labels to crisp single words (**Listas**, **Proyector**, **Compartir**, **Comentarios**, **Sincronizado** — eliminating the duplicate `Guardar` / `Guardar en lista` wording).
  - **Clean Flush Cloud Sync Footer:** Moved the 1-tap Cloud sync row to the bottom directly on the Liquid Glass surface (zero nested dark box clutter) with `15.5pt` display name + `13pt` status + trailing sync trigger.
- **TestFlight SDK 58 `2.1.0` iOS OTA #12 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25b11-5ff3-7ecd-9b46-5a8d832fa237` (`https://u.expo.dev/update/01a25b11-5ff3-7ecd-9b46-5a8d832fa237`, group `b45b0052-deb1-4566-9516-2ed111012063`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings on `app/hymn/[id].tsx` & `LanguageContext.tsx`), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`138` assets).

## December 9, 2026 — Unified Hybrid `TextSizeSheet`: Liquid Glass Size Slider + `DialRuler` Line Spacing + Left-Right `BrightnessPillBar` with Single `Restablecer` (`2.1.0-sdk58-1` iOS OTA #11)

- **Changes (`himnario/components/TextSizeSheet.tsx`, `himnario/components/DialRuler.tsx`, `himnario/components/BrightnessPillBar.tsx`):**
  - Kept all three controls in one compact floating Liquid Glass card with a single top-right `Restablecer` word and zero tab switching or preset pills, pairing each control with its best-fit native/tactile interaction:
    - **Tamaño (`12–64 px`):** Continuous native iOS 26/27 SwiftUI Liquid Glass `Slider` (refractive glass circle thumb on touch) flanked by tappable `textformat.size.smaller` / `textformat.size.larger` icons + tappable inline `px` input.
    - **Interlineado (`0.85×–2.60×`):** Compact `38pt` recessed Deargrain-style magnifying `DialRuler` (seamless 0% edge fade, center pointer dot + needle, rigid/selection haptics) flanked by `minus` / `plus`.
    - **Brillo (`8%–100%`):** Compact `38pt` Apple Control Center–style left-to-right interactive `BrightnessPillBar` (tap or drag anywhere, auto-contrasting left/right sun icons, `10%` & endpoint haptics).
- **TestFlight SDK 58 `2.1.0` iOS OTA #11 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25b0c-2b5b-7fe8-99b4-ac2318e6d491` (`https://u.expo.dev/update/01a25b0c-2b5b-7fe8-99b4-ac2318e6d491`, group `a15f903a-7cdb-435d-a1ce-e8cdb086667b`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`138` assets).

## December 9, 2026 — Unified Compact 3-Slider Liquid Glass `TextSizeSheet` with Single `Restablecer` Action (`2.1.0-sdk58-1` iOS OTA #10)

- **Changes (`himnario/components/TextSizeSheet.tsx`, removed unused `DialRuler.tsx` & `BrightnessPillBar.tsx`):**
  - **All Three Controls in One Compact Card:** Combined **Tamaño** (`12–64 px`), **Interlineado** (`0.85×–2.60×`), and **Brillo** (`8%–100%`) into one unified floating Liquid Glass popover (`~210pt` tall) with zero tab switching and hairline separators.
  - **Native iOS 26/27 Liquid Glass Circle-Thumb Sliders:** Used continuous SwiftUI `<Slider>` (via `@expo/ui/swift-ui` without `step` jitter) for all three rows so Apple's native Liquid Glass magnifying circle thumb blooms smoothly on touch, flanked by tappable SF Symbol icons (`textformat.size.smaller`/`larger`, `minus`/`plus`, `sun.min`/`sun.max.fill`).
  - **Single `Restablecer` Word & Zero Preset Clutter:** Removed the `Compacto` / `Normal` / `Amplio` pills and replaced per-section reset buttons with one single top-right `Restablecer` text action that resets font size, line spacing, and brightness together.
- **TestFlight SDK 58 `2.1.0` iOS OTA #10 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25b06-a34b-7c99-b2f1-2d4c9f60223b` (`https://u.expo.dev/update/01a25b06-a34b-7c99-b2f1-2d4c9f60223b`, group `5930d8c8-a4cc-414c-8575-7c493c024623`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings on `TextSizeSheet.tsx`), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`2,662` modules, `138` assets).

## December 9, 2026 — Refined `TextSizeSheet` UI: Recessed `DialRuler` with Seamless Edge Fade, Centered Readout & Apple-Style Left-Right `BrightnessPillBar` (`2.1.0-sdk58-1` iOS OTA #9)

- **Changes (`himnario/components/DialRuler.tsx`, `himnario/components/BrightnessPillBar.tsx`, `himnario/components/TextSizeSheet.tsx`):**
  - **Recessed `DialRuler` & Seamless Edge Fade:** Seated `DialRuler` inside a continuous `44pt` pill capsule with a crisp center needle + `4pt` top pointer dot, and updated tick falloff so edge ticks dissolve smoothly to `0%` opacity with zero rectangular clipping over transparent Liquid Glass.
  - **Apple-Style Left-Right `BrightnessPillBar`:** Replaced tick marks on the **Brillo** tab with a full-width `44pt` Control Center–style horizontal pill scroller supporting instant tap-anywhere + 120Hz left/right drag scrubbing, pill-capped luminous fill bar, auto-contrasting left/right sun icons, and `10%` / endpoint haptics.
  - **Simplified Centered Readout Row:** Removed redundant tab title labels in `TextSizeSheet.tsx` in favor of a mathematically centered bold tabular pill (`22 px` editable, `1.40×`, `77%`) directly over the active dial/bar, with an unobtrusive right `Restablecer`/`Automático` pill when modified.
- **TestFlight SDK 58 `2.1.0` iOS OTA #9 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25afd-ab5c-774c-b115-cc8d2c961b9c` (`https://u.expo.dev/update/01a25afd-ab5c-774c-b115-cc8d2c961b9c`, group `5af4b0e7-028a-45ff-a1f2-20616fe75aff`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`138` assets).

## December 9, 2026 — Tactile `DialRuler` Text Controls, Native `<Stack.Toolbar>` `formSheet` Headers, `MiniPlayer` Swipe Haptics & Pulse, and Global `Reduce Transparency` Safeguard (`2.1.0-sdk58-1` iOS OTA #8)

- **Changes (`himnario/components/DialRuler.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/utils/useAccessibilityPrefs.ts`, `himnario/components/GlassSurface.tsx`, `himnario/components/MiniPlayer.tsx`, `himnario/app/_layout.tsx`, `himnario/app/about-sheet.tsx`, `himnario/app/feedback-sheet.tsx`, `himnario/components/AuthSheet.tsx`):**
  - **Tactile Magnifying `DialRuler` (`TextSizeSheet.tsx`):** Replaced standard sliders inside the compact iOS 26/27 segmented popover (`Tamaño` | `Espacio` | `Brillo`) with a 120Hz Reanimated `DialRuler` (Deargrain-inspired Gaussian bell-curve magnifier ticks, fixed center needle, velocity-throttled `Rigid` haptics on whole stops & `selection` on minor steps, two-way button/preset sync, and VoiceOver `adjustable` actions).
  - **Native `<Stack.Toolbar>` `formSheet` Headers & Detent Transitions:** Upgraded `/about-sheet`, `/feedback-sheet`, and native-sheet `/auth-sheet` headers from custom RN `headerLeft`/`headerRight` pressables to Expo Router SDK 58 `<Stack.Toolbar>` + `<Stack.Toolbar.Button>` Liquid Glass pills, standardized `sheetCornerRadius: 28`, and added smooth swipe-up translucent-to-solid background transition on `/about-sheet` matching `/feedback-sheet`.
  - **`MiniPlayer` Swipe Haptics, Neighbor Fade & Attention Pulse:** Added crisp threshold-crossing haptic feedback (`ImpactFeedbackStyle.Light`) + commit selection tick, smooth neighbor opacity crossfade during horizontal track swipes, and an Oyelo-inspired subtle scale/lift attention pulse on track start/change (respecting `reduceMotion`).
  - **Global `Reduce Transparency` & `Reduce Motion` Store (`useAccessibilityPrefs.ts`, `GlassSurface.tsx`):** Single shared `AccessibilityInfo` subscription automatically switches `GlassSurface` and `formSheet` backdrops to crisp solid Light/Dark surfaces when iOS *Reduce Transparency* is enabled.
- **TestFlight SDK 58 `2.1.0` iOS OTA #8 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25abe-63e1-7dfc-958a-85ac3d62531b` (`https://u.expo.dev/update/01a25abe-63e1-7dfc-958a-85ac3d62531b`, group `92901bf2-fbdd-424f-8e3a-f7fe46508b51`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all edited files; `0` warnings on `DialRuler.tsx` & `useAccessibilityPrefs.ts`), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,506` files), and Metro iOS bundle export (`2,663` modules, `138` assets).

## December 8, 2026 — One-Line Titles, Direct Cloud Sync, Fast Interruptible Arrows, Native iOS 26/27 Segmented `TextSizeSheet`, Settings `Interlineado` & Crisp `ShareSheet` PNG Icons (`2.1.0-sdk58-1` iOS OTA #7)

- **Changes (`himnario/app/hymn/[id].tsx`, `himnario/components/PageFlipTransition.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/components/screens/Settings.android.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/assets/images/share-icon-{pdf,lyrics,qr,link}.png`):**
  - **One-Line Hymn Titles:** Added `computeSingleLineTitleSize()` + `numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.58}` across both active hymn header and curl underlays so short and long titles stay centered on one clean line.
  - **Direct 1-Tap Cloud Sync & Simplified Popover:** Tapping the signed-in Cloud row calls `syncNow()` / `resolveSyncConflict('local')` directly in place with an inline `ActivityIndicator` + toast (`Sincronizado con la nube`) instead of opening a second Auth sheet; tightened popover width (`268pt`) and removed `…` truncation (`Guardar en lista`, `Compartir y PDF`).
  - **Fast Interruptible `<` / `>` Arrows:** Added `cancel()` + monotonic `turnToken` to `PageFlipTransition.tsx`, reduced single-tap curl duration to `250ms`, removed the `120ms` `navDisabled` lockout, and made rapid consecutive taps immediately step through `hymnList` at desktop speed with zero dropped taps.
  - **Smarter iOS 26/27 `TextSizeSheet`:** Replaced 3 vertically stacked sliders with a compact native SwiftUI `@expo/ui` segmented Liquid Glass switcher (`Tamaño` | `Espacio` | `Brillo`) driving a single native SwiftUI Liquid Glass `Slider` + `−`/`+` step buttons, editable `px` pill, top `<SheetGrabber />`, and 3 quick `Interlineado` presets (`1.00×`, `1.40×`, `1.85×`).
  - **Settings `Interlineado` (`0.85×–2.60×`):** Added `Interlineado` slider + live 2-line preview `lineSpacing` to `Settings.ios.tsx` and `Settings.android.tsx`, and fixed `Tamaño de Fuente` wrapping on iOS by placing a single `Restablecer` button cleanly under the live preview.
  - **Crisp `ShareSheet` PNG Icons & Restored `v2.0.0` Order:** Pre-rendered 4 `@3x` (`132×132`) PNG icons using the exact Apple continuous squircle mask from `imessage-brand.png` (`share-icon-pdf.png`, `share-icon-lyrics.png`, `share-icon-qr.png`, `share-icon-link.png`) and restored `v2.0.0`'s chronological order (**Más apps** → **WhatsApp** → **Crear PDF** → **Código QR** → **Copiar letra** → **Copiar enlace**).
- **TestFlight SDK 58 `2.1.0` iOS OTA #7 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a25815-637e-77bd-8b79-f45dd2fe2703` (`https://u.expo.dev/update/01a25815-637e-77bd-8b79-f45dd2fe2703`, group `5a2f58b8-02e1-4fc9-b5a3-9ea96a78a7b3`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings across all edited files), all 18 `scripts/test-*.cjs` suites (`TOTAL_FAILED=0`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), visual side-by-side verification of all 6 ShareSheet icons on dark & light strips, and Metro iOS bundle export (`2,661` modules, `138` assets).

## December 8, 2026 — TestFlight QA Fixes: Blank `/feedback-sheet`, `v2.0.0` Churches Liquid Glass & `TextSizeSheet` (`0.85×`), Desktop Web Header Logo & Share Option Icons (`2.1.0-sdk58-1` iOS OTA #6)

- **Changes (`himnario/app/feedback-sheet.tsx`, `himnario/app/_layout.tsx`, `himnario/app/churches.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/theme/ThemeContext.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/ShareSheet.tsx`, `himnario/assets/images/ebp-logo-{light,dark}-header.png`):**
  - **Blank `/feedback-sheet` Fix:** Removed the `subviews[0]` sibling `<Animated.View>` and `<KeyboardAvoidingView>` wrapper that prevented `RNSScreen.tryFindDescendantScrollView` from sizing the `formSheet` `ScrollView` on iOS 26; animated the swipe-up translucent-to-solid background directly on the root `<Animated.View>` via Reanimated `interpolateColor` with `<ScrollView automaticallyAdjustKeyboardInsets>` as `subviews[0]`, and removed `scrollEdgeEffects` glare in `_layout.tsx`.
  - **`v2.0.0` Native Liquid Glass Churches Sheets:** Removed `stableBackdrop` from all three Churches sheets (`selectedCard`, `detailSheet`, `submitSheet`) in `churches.tsx`, restoring native iOS 26 `GlassView` (`glassEffectStyle="regular"`, `intensity={74/76}`) while preserving centered headers and 1-tap smart `Mirar`.
  - **`v2.0.0` `TextSizeSheet` & Lower Line Spacing (`0.85×`):** Restored `v2.0.0`'s top `<SheetGrabber />` pill, editable `px` input + `Restablecer` header, and slider scrollers; lowered `MIN_LINE_HEIGHT_MULTIPLIER` in `ThemeContext.tsx` from `1.10×` to `0.85×` with a full `0.85×–2.60×` `Interlineado` slider scroller and harmonic stanza-gap scaling.
  - **Desktop Web Header Logo & Share Option Badges:** Rasterized official light/dark desktop web SVG logos (`ebp-logo-light-header.png` / `ebp-logo-dark-header.png`) into the dead-centered reader header (`146×31`), and added crisp `38×38` iOS-style squircle SVG badges for **Crear PDF**, **Copiar enlace**, **Copiar letra**, and **Código QR** in `ShareSheet.tsx`.
- **TestFlight SDK 58 `2.1.0` iOS OTA #6 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a257d6-ce43-782e-be17-4ad8615fbdaa` (`https://u.expo.dev/update/01a257d6-ce43-782e-be17-4ad8615fbdaa`, group `67d8aebc-2935-480f-929e-1e19ac890763`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings on `feedback-sheet.tsx`, `TextSizeSheet.tsx`, `hymn/[id].tsx`, `ThemeContext.tsx`), all 18 `scripts/test-*.cjs` suites (`TOTAL_FAILED=0`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), visual verification of rasterized desktop web logos & ShareSheet SVG badges, and Metro iOS bundle export (`2,657` modules, `134` assets).

## December 8, 2026 — Apple Books Opaque Page-Curl Overlap Fix & Live Scroll Sync (`2.1.0-sdk58-1` iOS OTA #5)

- **Changes (`himnario/components/PageFlipTransition.tsx`, `himnario/app/hymn/[id].tsx`):**
  - Added solid opaque `pageBackgroundColor` (`theme.background`: `#010101` dark / `#fcf9f2` light) to Layer 2 (`styles.front`), container, underlays, and `<SafeAreaView>`/`<ScrollView>` (`collapsable={false}` on rotated clip layers), eliminating overlapping text between current and incoming hymns during page curls.
  - Replaced nested `ScrollView` inside curl previews with lightweight clipped containers, synchronized the reverse-paper mirrored bleed-through (`opacity: 0.08–0.09`, transparent background) to live `scrollOffsetY` via React Compiler-safe `.set()`, synchronously reset scroll to top on hymn commit (`useLayoutEffect`), refined Apple Books matte reverse-paper tones (`#1B1B1E` dark / `#F1EAE0` light), soft `68px` cast shadow & `26px` feathered underside shadow, 1:1.42 corner tracking, and `onFinalize` gesture cancellation recovery.
- **TestFlight SDK 58 `2.1.0` iOS OTA #5 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51; `2.0.0-sdk58-1` untouched):**
  - **Update ID:** `01a257cb-4f85-739b-a59e-fc4c200f294c` (`https://u.expo.dev/update/01a257cb-4f85-739b-a59e-fc4c200f294c`, group `20c32e4b-d044-4389-aef4-9ee5538f129b`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 18 `scripts/test-*.cjs` suites (`TOTAL_FAILED=0`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), zero uncurled-side clip leaks across all 4 corners/sweeps, and Metro iOS production bundle export (`2,655` modules).

## December 8, 2026 — `v2.1.0` UI Overhaul: 3-Layer Paper Curl, 1-Icon Reader Bar, Floating `AA TEXTO` Popover, Desktop PDF Studio, 1-Tap `Mirar` & Liquid Glass Sheet Frost (`2.1.0-sdk58-1` iOS OTA #4)

- **Changes (`himnario/app/hymn/[id].tsx`, `himnario/components/PageFlipTransition.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/text-size-sheet.tsx`, `himnario/components/PdfEditor.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/components/GlassSurface.tsx`, `himnario/app/churches.tsx`, `himnario/components/churches/ChurchDetailActionBar.tsx`, `himnario/app/_layout.tsx`, `himnario/context/LanguageContext.tsx`):**
  - **Hymn Reader & 3D Paper Curl:** Removed permanent static left grey `<BookSpine />` bar at rest; shipped 120fps Reanimated Turn.js/Heyzine 3-layer physical paper-curl engine on swipe and `< prev`/`next >` taps (with verse numbers in curl underlays); replaced 4 right header icons with 1 top-right Cloud / Quick-Actions button + floating Liquid Glass popover and mathematically centered `Himnario EBP`; fixed double stanza gap (`lyricsArea.gap: 48` removed, `hymnHeader.marginBottom: 24`) and iOS trailing `letterSpacing` `paddingLeft` compensation on `HIMNO N.°` & `CORO`; restored `2.0.0`'s compact floating `AA TEXTO` Liquid Glass hover popover (`marginHorizontal: 18`, `rgba(0,0,0,0.08)` backdrop, no `/text-size-sheet` push or dummy preview card).
  - **Desktop-Style iPhone PDF Studio:** Replaced cold `#F2F2F7` SwiftUI `Form` in `PdfEditor.tsx` with cohesive Sacred Ink Light (`#FAF6EF`/`#FFFFFF`) & Dark (`#111010`/`#1A1818`) editorial studio controls, centered header (`34×34` `<` / `✕`), aspect-framed `<NativePdfView displayDirection="horizontal">` inside darkroom studio mat + corner `Vista previa` Quick Look pill (zero vertical lyric cropping), 3 side-by-side `Aa` cards, compact `Tamaño` & `Interlineado` cards, 2-up segmented rows + tabular inch/mm notes, custom Sacred Ink checkboxes, and edge-to-edge `ShareSheet.tsx` `isPdf` `paddingHorizontal: 0` fix.
  - **Churches 1-Tap Smart `Mirar`, Sheet Centering & Liquid Glass Frost:** Restored `2.0.0` 1-tap `Mirar` (opens in-app `AppleLookAround` directly via Build #51 `MKLocalSearch` or auto-falls back to Maps/Street View without a 2-option `UIMenu`), mathematically centered `Nueva iglesia`/`Editar iglesia` and `ShareSheet` headers via absolute centering overlays, and upgraded iOS `GlassSurface` `stableBackdrop` to translucent `BlurView` (`systemThickMaterial*`, `intensity >= 82`, `rgba(255,255,255,0.52)` / `rgba(22,22,25,0.62)` frost + `0.22` modal scrims) over Satellite maps.
- **TestFlight SDK 58 `2.1.0` iOS OTA #4 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51):**
  - **Update ID:** `01a257ba-de60-72e7-b389-9334ae73a58f` (`https://u.expo.dev/update/01a257ba-de60-72e7-b389-9334ae73a58f`, group `531634f0-8f78-4962-aff5-104742dde79c`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 18 `scripts/test-*.cjs` suites, `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), and Metro iOS production bundle export (`2,655` modules, `0` native file changes).

## December 8, 2026 — Bold Music-Player Font & Swipe-Up Opaque Background on `/feedback-sheet` (`2.0.0-sdk58-1` iOS OTA #10 + Android OTA #6 + `2.1.0-sdk58-1` iOS OTA #3)

- **Changes (`himnario/app/feedback-sheet.tsx`, `himnario/app/_layout.tsx`):** Matched the Music Player title font (`fonts.sansBold`, SF Pro `700`) across header title, hymn pill, category buttons, and submit button, and added a smooth `210ms` solid-background transition (`#FFFFFF` Light / `#141414` Dark) when swiping the sheet up past `76%` height so iOS 26 Liquid Glass applies only at the compact `0.68` detent.
- **Live SDK 58 `2.0.0` iOS OTA #10 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.0.0-sdk58-1"` — App Store Build #49):**
  - **Update ID:** `01a25785-aaff-78b1-a9fb-be10ac36daf5` (`https://u.expo.dev/update/01a25785-aaff-78b1-a9fb-be10ac36daf5`, group `b58718a3-195d-454a-8646-5b8dcc3bf7e0`)
- **Live SDK 58 `2.0.0` Android OTA #6 (`--branch production --environment production --platform android`, `runtimeVersion: "2.0.0-sdk58-1"` — `versionCode 5`):**
  - **Update ID:** `01a25787-1873-761e-aa89-86703a91af9f` (`https://u.expo.dev/update/01a25787-1873-761e-aa89-86703a91af9f`, group `25650db8-45e1-4790-a27e-e2ef2241194c`)
- **TestFlight SDK 58 `2.1.0` iOS OTA #3 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.1.0-sdk58-1"` — Build #51):**
  - **Update ID:** `01a25785-9b6f-7cc0-8f5c-dbc76237fbd4` (`https://u.expo.dev/update/01a25785-9b6f-7cc0-8f5c-dbc76237fbd4`, group `25221ab7-d439-493e-b03c-9d3622cbe533`)

## December 8, 2026 — Native Report Sheet UI & Typography Polish (`2.0.0-sdk58-1` iOS OTA #9 + Android OTA #5)

- **Changes:** Switched `/feedback-sheet` UI typography from book serif (`fonts.regular`/`fonts.bold`) to native platform sans-serif (`fonts.sans*` → San Francisco on iOS, Roboto on Android), fixed dynamic `headerTitle` ("Reportar error" on hymns vs "Enviar comentario" in Settings), tuned sheet detents to `[0.68, 0.96]`, aligned hymn categories in a clean 2×2 grid (*Letra*, *Audio*, *Falta audio*, *Otro*), collapsed signed-in email into a 1-line `Responder a <email> · Cambiar` row, removed redundant copy/`0/2000` noise, and upgraded Dark Mode contrast.
- **Live SDK 58 `2.0.0` iOS OTA #9 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.0.0-sdk58-1"` — App Store Build #49):**
  - **Update ID:** `01a2575a-36bb-7afb-a03f-b837fc2ea076` (`https://u.expo.dev/update/01a2575a-36bb-7afb-a03f-b837fc2ea076`, group `0beba582-7760-4003-ad5e-a4fbfbab5b81`)
- **Live SDK 58 `2.0.0` Android OTA #5 (`--branch production --environment production --platform android`, `runtimeVersion: "2.0.0-sdk58-1"` — `versionCode 5`):**
  - **Update ID:** `01a2575b-7ad9-7565-b373-820d74443010` (`https://u.expo.dev/update/01a2575b-7ad9-7565-b373-820d74443010`, group `e09c9b97-9144-4dc0-b952-6e635ed3cf6c`)

## December 8, 2026 — Server-Backed Trusted Admin Devices (D1 `0023` + Worker `3d9619da` + Pages `b7e15106` `v47` + iOS `2.1.0` OTA #2)

- **Cloudflare D1 (`ebp-himnario-db`):** Applied `workers/ebp-auth-sync/migrations/0023_admin_trusted_devices.sql` on remote (`25` tables, `admin_trusted_devices`).
- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`3d9619da-7447-41ce-a3c9-8114d00e2c00`** *(supersedes `1ac3e253`)* at `https://ebp-himnario-sync.himnario.workers.dev`:
  - Added 6 admin-only `/mod/trusted-devices` routes (`GET`, `POST`, `POST /bind`, `PATCH /:id`, `DELETE /:id`, `DELETE ?keepCurrent=1`) with SHA-256 hashed 32-byte device tokens, 5-device cap, 90-day rolling TTL, and immediate session deletion on remote revoke; added `PATCH` and `X-EBP-Device-Token` to `CORS_HEADERS`.
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`b7e15106`** (`https://b7e15106.ebp-himnario.pages.dev`) *(supersedes `5d71ec1a`, `v20261208-v47`)*:
  - Untrusted/shared computers remain strictly `sessionStorage`-only for Admin logins; explicitly trusted devices persist in `localStorage` (`ebp_web_admin_trusted_v1`) for 90 days with cross-tab sync and instant `401` remote wipe. Added **Dispositivos de confianza (Admin)** card to Admin Console Overview (`docs/js/web-auth.js`, `docs/js/login.js`, `docs/css/login.css`, `docs/login.html`, `web-auth.js?v=20261208-v47`).
- **EAS iOS Production OTA #2 (`2.1.0-sdk58-1`, branch `production`, platform `ios` — TestFlight Build #51):**
  - **Update ID:** `01a2574b-582c-79ef-aaf2-fdfc8987465c` (`https://u.expo.dev/update/01a2574b-582c-79ef-aaf2-fdfc8987465c`, group `69be258e-bdd2-4fd3-ba40-1ba52d31b10c`) — adds native SwiftUI **Dispositivos web de confianza** remote-revoke list to iOS Moderation (`ModerationScreen.ios.tsx`, `LanguageContext.tsx`).
- **Verification:** `node --check`, `tsc --noEmit` (`0` errors), all 18 `scripts/test-*.cjs` suites (including SQLite end-to-end test in `test-web-hymn-comments.cjs`, `4/4`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), live Worker `GET /mod/trusted-devices` (`HTTP 403` anon), and live `https://himnarioebp.com/login` (`HAS_CARD=True`, `HAS_V47=True`).

## December 8, 2026 — Backport OTA for Live `v2.0.0` (`2.0.0-sdk58-1`): Hymn #364 Fix & Native Report Sheet (iOS OTA #8 + Android OTA #4)

- **Source:** Isolated worktree from final `2.0.0-sdk58-1` commit `aa2ce66` + pure-JS mobile patch from `721d642` (`himnario/data/alabanzasPaginas.js`, `himnario/app/feedback-sheet.tsx`, `himnario/utils/feedback.ts`, `himnario/app/_layout.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/screens/Settings.*.tsx`, `himnario/context/LanguageContext.tsx`). Verified `tsc --noEmit` (`0` errors) and `runtimeVersion: "2.0.0-sdk58-1"`.
- **Live SDK 58 `2.0.0` iOS OTA #8 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.0.0-sdk58-1"` — App Store Build #49):**
  - **Update ID:** `01a25744-6731-7e8e-838d-9919c4fd7276` (`https://u.expo.dev/update/01a25744-6731-7e8e-838d-9919c4fd7276`, group `01cf45f1-9ad6-4f7a-b103-3e26b4ee5e52`)
- **Live SDK 58 `2.0.0` Android OTA #4 (`--branch production --environment production --platform android`, `runtimeVersion: "2.0.0-sdk58-1"` — `versionCode 5`):**
  - **Update ID:** `01a25745-df93-745c-b03a-b1ffd78e5a70` (`https://u.expo.dev/update/01a25745-df93-745c-b03a-b1ffd78e5a70`, group `9c63de41-c035-4e16-af3c-6606dc8bfd19`)

## December 7, 2026 — Hymn #364 Duplicate Header Fix & Native In-App Report Sheet (`v2.1.0-sdk58-1` iOS OTA #1 + Worker + Pages)

- **EAS iOS Production OTA #1 (`2.1.0-sdk58-1`, branch `production`, platform `ios`):**
  - **Update ID:** `01a252df-8df2-73c5-804a-5e64b9d53179` (`https://u.expo.dev/update/01a252df-8df2-73c5-804a-5e64b9d53179`, group `9c22aa1b-b0df-439c-97bf-552049335ed6`)
  - **Changes:** Removed the duplicated `364 ¿Saber Quieres Por Qué Canto Tan Gozoso?` header line inside Hymn #364's lyrics (`alabanzasPaginas.js`), and replaced the `mailto:` placeholder report flow (`utils/feedback.ts`) with the native iOS 26 Liquid Glass `formSheet` (`/feedback-sheet`) submitting directly to `POST /app/feedback` with category pills, a 10-character minimum, optional contact email, and offline web-form fallback (zero personal Gmail exposed in client code).
- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`1ac3e253-fbc8-448b-8117-c15fc0bd8d42`** *(supersedes `3c1e7873`)* at `https://ebp-himnario-sync.himnario.workers.dev`:
  - Added `POST /app/feedback` (`web-forms.js`, `index.js`) with `X-EBP-Client` check, browser `Origin` block, optional Bearer auth, honeypot + elapsed time + IP/user rate limits + 10-char minimum, new `audio_error` category, D1 `web_feedback` storage (visible in iOS Moderation → Feedback), and `[App Feedback]` admin email notification.
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`5d71ec1a`** (`https://5d71ec1a.ebp-himnario.pages.dev`) *(supersedes `c1ebd917`)*:
  - Regenerated `docs/data/hymns-data.js`, `docs/hymn/364/index.html`, `docs/himno/364/index.html`, and `docs/sitemap.xml` with Hymn #364's clean stanza numbering (`1`–`3` + `CORO`) and SEO/Open Graph descriptions.
- **Verification:** `tsc --noEmit` (`0` errors), all 18 `scripts/test-*.cjs` suites (including Test 9 for `POST /app/feedback`, `9/9`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,503` files), live Worker `POST /app/feedback` validation check (`HTTP 400` on `<10` chars), and live `https://himnarioebp.com/hymn/364/` check (`DUP_FOUND=False`, `STANZA1_OK=True`).

## December 6, 2026 — iOS `v2.1.0` Native Build #51 (`2.1.0-sdk58-1`, `NativePdfKit` + `ExternalProjector` + `MKLocalSearch` Look Around + Desktop Parity)

- **EAS iOS Production Build #51 (`2.1.0`, runtime `2.1.0-sdk58-1`, Xcode 27 / Expo SDK 58) — `FINISHED` (Dec 6, 6 min build):**
  - **Build ID:** `e91c493f-3c29-4c95-bdfc-e6a9704c006e` (`https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/e91c493f-3c29-4c95-bdfc-e6a9704c006e`, commit `dff52e2`)
  - **Auto-Submission ID (TestFlight / App Store Connect):** `e3b4f3c7-469b-411c-93c8-66a0722eed81` (`https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/e3b4f3c7-469b-411c-93c8-66a0722eed81`) — **do not run manual `eas submit`**.
  - **New Native Apple Swift Modules (`himnario/modules/`):**
    - `NativePdfKit` (`UIGraphicsPDFRenderer` vector PDF, inline `PDFKit.PDFView`, `QLPreviewController` Quick Look & Apple Pencil Markup, native `UIPrintInteractionController` AirPrint; system New York / Georgia / SF Pro fonts, zero bundled Apple font files).
    - `ExternalProjector` (`UIWindowScene` / `UIScreen` AirPlay & HDMI external church display slide presenter with private operator controls & next-stanza preview in `ProjectorModal.tsx`).
    - Upgraded `AppleLookAroundModule.swift` with `MKLocalSearch` street-front resolution (within 250 m of verified coordinates, with coordinate fallback) + `LSApplicationQueriesSchemes` (`comgooglemaps`, `whatsapp`) in `himnario/app.json`.
  - **All 6 Desktop-to-iOS Parity Workstreams:** Full `v46` PDF Studio (`pdfLayout.ts` + native iOS 26 SwiftUI `Form` in `PdfEditor.tsx` with Carta/A4 inch notes, strict `1 col.` default + balanced manual `2 col.`, 3 fonts, `7–36 pt` + `Máximo 1 pág.` + `Como lector`, `Interlineado`, alignment, Classic/Mono ink, multi-page large print, Title + Lyrics-only defaults under `ebp-pdf-prefs-v2`); Reader `Interlineado` (`ThemeContext.tsx`) + Apple Books non-dimmed `/text-size-sheet`; reordered SF Symbols `ShareSheet.tsx`; Churches dual `Mirar` native `UIMenu` (`Apple Look Around` with accuracy note + `Google Street View`); iOS Admin Moderation parity (`church-updates`, `web_feedback`, `revoke-sessions`); strict R2 avatar CDN allowlist (`UserAvatar.tsx`) + deep-link entity ID validation (`deepLinks.ts`, `app/member/[id].tsx`).
- **Verification:** `tsc --noEmit` (`0` errors), all 18 `scripts/test-*.cjs` suites (`223/223` passed including new `scripts/test-pdf-layout.cjs`), `scripts/test-web-search.js` (`761`), `python scripts/audit-secrets.py` (`0` findings across `3,502` files), and local Metro iOS production export (`expo export --platform ios`, React Compiler + Hermes, `2,656` modules) passed prior to queuing Build #51.

## December 6, 2026 — Share Modal Ordering & PDF Studio Paper Inches / Title-Only Defaults (`himnarioebp.com` `v20261206-v46`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`c1ebd917`** (`https://c1ebd917.ebp-himnario.pages.dev`) *(supersedes `9c6e7e87`, `v20261206-v46`)*:
  - **Share Modal (`docs/js/sharing.js`, `docs/css/sharing.css`):** Reordered options into clean pairs (**Copiar enlace** · **Imprimir / PDF**, **Copiar letra** · **Archivo TXT**, **WhatsApp** · **Facebook**) with full-width span on odd last tile (**Más opciones**).
  - **PDF Studio Defaults & Paper Dimensions (`docs/js/pdf-export.js`, `docs/css/sharing.css`, `docs/index.html`):** Added dynamic inch + mm paper dimension notes (`8.5 × 11 in` Carta / `8.27 × 11.69 in` A4 + landscape/half-sheet notes in 2-up), removed automatic 2-column switching (keeps `1 col.` default; balances both columns neatly when user manually selects `2 col.`), split header checkboxes cleanly (`Ajustar automáticamente a 1 página`, `Incluir título`, `Encabezado (Himnario · número)`, `Línea separadora`, `Mostrar autor y categoría`, `Pie de página`), and set defaults & `Restablecer valores` (`ebp-pdf-prefs-v2`) to Title + Lyrics only with no divider line.
- **Verification:** `node --check`, `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`216/216`), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local Dark Mode QA on `/himnos/1` verified Share order, strict `1 col.`, inch notes, Title+Lyrics-only defaults, balanced manual `2 col.`, and `488 KB` PDF download.

## December 6, 2026 — Unified `Ctrl+P` & PDF Studio + `/churches/` Duplicate `Mirar` Cleanup (`himnarioebp.com` `v20261206-v45`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`9c6e7e87`** (`https://9c6e7e87.ebp-himnario.pages.dev`) *(supersedes `c7f5354c`, `v20261206-v45`)*:
  - **Unified Print & PDF Engine (`docs/js/pdf-export.js`, `docs/js/library.js`, `docs/js/sharing.js`, `docs/css/sharing.css`, `docs/css/reading-player.css`, `docs/index.html`):** Built a single WYSIWYG layout engine powering `Ctrl+P` (`#ebp-print-root` + dynamic `@page { size; margin: 0; }`), the 2-column live PDF Studio, and multi-page `%PDF-1.4` download with full typography controls (Font family cards: Newsreader / Georgia / Host Grotesk; Size `7–36 pt` + `Máximo 1 pág.` + `Como lector`; Interlineado `0.85×–2.80×`; Alignment; 1-page vs 2-up landscape with cut line; 1/2 columns; Letter/A4; Classic vs Monochrome ink; multi-page large print; zero Dark-Mode print bleed; sticky footer actions).
  - **`/churches/` Duplicate `Mirar` Removal (`docs/js/churches-pro.js`, `docs/css/churches-pro.css`, `docs/churches/index.html`):** Removed the duplicate top `Mirar` action tile and `.ch-look-chooser`, keeping a clean 4-tile bar (`App | Copiar | Compartir | QR`) plus the single compact `Mirar` card (`Apple` | `Google ↗`) below `Horarios de culto`.
- **Verification:** `node --check`, `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`216/216`), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local Dark & Light browser QA verified `/churches/` and `/himnos/186` PDF Studio + `Ctrl+P` + PDF download.

## December 5, 2026 — Official Doctrinal Entity & Branded Keyword SEO Upgrade (`himnarioebp.com` `v20261205-v32`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`edc192bd`** (`https://edc192bd.ebp-himnario.pages.dev`) *(supersedes `9925037a`, `v20261205-v32`)*:
  - **Official Entity Alignment (`docs/index.html`, `docs/identidad.html`, `docs/churches/index.html`, `docs/app/index.html`, `docs/support.html`, `docs/llms.txt`, `docs/.well-known/ard.json`, `scripts/generate-hymn-pages.js`):** Unified every `<title>`, `<meta description>`, Open Graph/Twitter tag, footer copyright line, `llms.txt`, `ard.json`, and Schema.org `Organization` (`name`, `legalName`, `alternateName`) across all core pages and all 761 regenerated `/hymn/` & `/himno/` pages + `/catalogo/` to the exact doctrinal name **`Iglesia del Dios Vivo, Columna y Apoyo de la Verdad «El Buen Pastor»`** (replacing `"Iglesia de Dios Vivo"` and mapping aliases `"Himnario El Buen Pastor"`, `"IDDV El Buen Pastor"`, `"Iglesia del Dios Vivo El Buen Pastor"`, `"El Buen Pastor"`).
  - **Local Congregation Schema (`docs/churches/index.html`):** Added static `Church` `ItemList` JSON-LD with verified `PostalAddress` and deep links for Riverbank, CA and San Diego, CA so Google indexes local church searches without executing JavaScript.
- **Verification:** Updated `scripts/test-seo.cjs` with an official-entity regression guard; `test-seo.cjs` (`2/2`), `test-web-search.js` (`761`), `test-web-hymn-comments.cjs` (`2/2`), `test-web-forms.cjs` (`8/8`), and `python scripts/audit-secrets.py` (`0` findings across 3,491 files) passed; live HTTP verification on `https://himnarioebp.com` confirmed HTTP `200`, exact entity spelling, zero legacy `"Iglesia de Dios Vivo"` occurrences, and valid JSON-LD across `/`, `/identidad`, `/churches/`, `/app/`, `/catalogo/`, `/hymn/186/`, `/llms.txt`, and `/.well-known/ard.json`.

## December 5, 2026 — Custom Illustrator Favicons, PageSpeed Performance, Accessibility & Agentic Discovery (`himnarioebp.com` `v20261205-v31`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`9925037a`** (`https://9925037a.ebp-himnario.pages.dev`) *(supersedes `1991ac8f`, `v20261205-v31`)*:
  - **Custom Illustrator Favicon Suite (`docs/favicon.ico`, `docs/favicon.svg`, `docs/favicon-48x48.png`, `docs/favicon-96x96.png`, `docs/favicon-192x192.png`, `docs/favicon-512x512.png`, `docs/apple-touch-icon.png`, `docs/site.webmanifest`, `docs/images/branding/fav-ebp.ico`, all HTML pages + `scripts/generate-hymn-pages.js`):** Deployed the owner's custom vector Illustrator El Buen Pastor emblem across multi-size `.ico` (`16/32/48/256`), crisp `favicon.svg`, Google Search `48×48`/`96×96` PNGs, iOS `180×180` `apple-touch-icon.png`, and `site.webmanifest` (`192`/`512`) across all core routes and all 761 `/hymn/` & `/himno/` pages.
  - **PageSpeed Mobile Performance (`docs/index.html`, `docs/_headers`, `docs/images/branding/*-440w.webp`, `docs/mockups/v2/*-480w.webp`, `docs/mockups/ipad/*-560w.webp`):** Added responsive 2× WebP `srcset`/`sizes` variants (cutting hero & mockup image payloads by ~730 KB), high-priority LCP preload on hero iPhone, `loading="lazy"` on below-fold carousel slides and hidden dark-mode images, explicit `width`/`height` attributes, non-blocking `media="print" onload="this.media='all'"` for the 8 secondary reader CSS files (keeping `unified.css?v=20261205-v31` last in `<head>` for `/himnos` cascade priority), and long-lived immutable `Cache-Control` headers in `docs/_headers`.
  - **Accessibility & Agentic Browsing (`docs/llms.txt`, `docs/.well-known/ard.json`, `docs/css/unified.css`, `docs/js/unified.js`, all HTML pages):** Fixed all 4 Lighthouse Accessibility tree blockers (`inert` on collapsed `#cwb-drawer` synced in `unified.js`, removed `aria-hidden` from `#theme` button, added `aria-label` on `#quick-search`, added semantic `role="region"` / `role="group"` / `role="navigation"` to every labeled `<div>`), expanded mobile touch targets (`.car-dot` `24×32px`, `.verse-widget-nav` `34×34px`, `.theme-seg-btn` `32px`, footer links `36px`), and added spec-compliant `/llms.txt` and `/.well-known/ard.json` (`<link rel="ard">`).
- **Verification:** `scripts/test-seo.cjs` (`2/2`), `scripts/test-web-search.js` (`761`), `scripts/test-web-hymn-comments.cjs` (`2/2`), `scripts/test-web-forms.cjs` (`8/8`), and `python scripts/audit-secrets.py` (`0` findings across 3,487 files) passed; live production verification on `https://himnarioebp.com` confirmed HTTP `200` and exact `Content-Type` / `Cache-Control` headers across `/`, `/favicon.ico`, `/favicon.svg`, `/favicon-48x48.png`, `/favicon-96x96.png`, `/apple-touch-icon.png`, `/site.webmanifest`, `/llms.txt`, `/.well-known/ard.json`, and responsive `*-440w`/`*-480w` WebP assets.

## December 5, 2026 — Technical SEO & Core Web Vitals Overhaul (`himnarioebp.com` `v20261205-v30`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`1991ac8f`** (`https://1991ac8f.ebp-himnario.pages.dev`) *(supersedes `aea759be`, `v20261205-v30`)*:
  - **Crawlability (`docs/robots.txt`, `docs/sitemap.xml`, `docs/catalogo/index.html`, `docs/_headers`):** Added `robots.txt` referencing `https://himnarioebp.com/sitemap.xml` and excluding `/login`, `/account`, and `/README.md` (`X-Robots-Tag: noindex, nofollow, noarchive`); auto-generated `sitemap.xml` with **770 unique canonical URLs** (9 core pages + all 761 `/hymn/{id}/` pages, properly URL-encoding `315 A`/`315 B`); added static crawlable `/catalogo/` directory linking all 637 hymns and 124 estribillos cleanly alongside the existing `/indice` A–Z SPA route.
  - **Structured Data (`JSON-LD`) & On-Page SEO (`scripts/generate-hymn-pages.js`, all core HTML pages):** Added valid Schema.org JSON-LD across every public route (`Organization` + `WebSite` + `SearchAction` + `MobileApplication` on `/`, `MusicComposition` + `AudioObject` + `BreadcrumbList` across all 761 `/hymn/{id}/` pages with upgraded `"Letra y Audio"` titles & visible breadcrumbs, `FAQPage` on `/support`, `CollectionPage` on `/churches/`, `AboutPage` on `/identidad`, and `BreadcrumbList` + Open Graph + missing descriptions on `/app/`, `/feedback`, `/privacy`, `/terms`).
  - **Homepage Core Web Vitals (`docs/index.html`, `docs/js/unified.js`):** Removed eager MapKit and MapLibre `<head>` tags from the homepage, lazy-loading Apple MapKit via `IntersectionObserver` (`rootMargin: '450px'`) only when scrolling toward `#home-ios-map` (with on-demand MapLibre fallback), and removed the stray `window.ebpOnMapKitReady` no-op overwrite.
- **Verification:** New `scripts/test-seo.cjs` (`2/2`), `scripts/test-web-search.js` (`761`), `scripts/test-web-hymn-comments.cjs` (`2/2`), `scripts/test-web-forms.cjs` (`8/8`), and `python scripts/audit-secrets.py` (`0` findings across 3,480 files) passed; live browser QA on `https://himnarioebp.com` verified `/robots.txt`, `/sitemap.xml` (`770` URLs), `/catalogo/` (`761` rows, Light & Dark, live filter), `/hymn/186/` (`MusicComposition` JSON-LD + breadcrumb + wide navbar), `/` (`0` eager map requests, lazy Apple MapKit load on scroll), and `/indice` SPA route intact with zero console errors.

## December 5, 2026 — 8-Section Admin Command Center, Member Profile App Parity & Privacy/Support Web Cloud-Sync Docs (`himnarioebp.com` `v20261205-v29`)

- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`3c1e7873-9c50-4b01-bb25-bd2a1029f1f9`** *(supersedes `41ed27f6`)* at `https://ebp-himnario-sync.himnario.workers.dev` (zero D1 migration required):
  - Enriched `GET /mod/overview` with `activeSessions`, `activeLoggedInUsers`, `pendingChurchUpdates`, and `webFeedbackCount`.
  - Enriched `GET /mod/users` with `filter=active_sessions`, limit `100`, search across `name`, `email`, `church_name`, `ministry`, `choir`, and `id`, plus per-user `role`, `activeSessions`, `lastLoginAt`, `lastSyncAt`, `hasPassword`, and `ugcTermsAccepted`.
  - Added admin-only `POST /mod/users/:id/revoke-sessions` (revokes all sessions for target account without suspending; rejects self-moderation with `400`).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`aea759be`** (`https://aea759be.ebp-himnario.pages.dev`) *(supersedes `f3ff7990`, `v20261205-v29`)*:
  - **Member Profile App Parity (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`, `docs/js/web-auth.js`):** Displays verified Obispo seal, Admin badge, verified email, Ministerio, Coro, and Iglesia header pills; 4-card stats bento (Favoritos, Listas, Amistades, Notificaciones); `Tu perfil en la app` card + inline `PUT /auth/profile` editor (all 16 ministries, live choirs, live verified churches with safe legacy `churchName` preservation, location, and all 8 privacy/notification switches); and tabbed `Actividad y amistades` card.
  - **8-Section Admin Command Center (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`):** Sticky grouped sidebar rail (`General`, `Personas y accesos`, `Moderación`, `Contenido`; horizontal pill bar `< 960px`) with deep-linkable `#admin/<section>` routes covering `Resumen` (Urgent Queue strip, 9 KPIs, Apple/Google/Email provider breakdown bar, Recent Logins), `Cuentas y accesos` (live session counts, provider chips, metadata grid, 1-click admin actions including Revoke Sessions), `Actualizaciones`, `Iglesias`, `Coros`, `Comentarios`, `Buzón web`, and `Reacciones`.
  - **Bilingual Privacy & Support Web Cloud-Sync Guides (`docs/privacy.html`, `docs/support.html`):** Updated both pages (ES & EN, dated December 5, 2026) to explain how web users merge/load/upload local browser favorites and playlists to Cloudflare D1 via `/login`, how web hymn comments and Turnstile forms work, and which account/native actions still require the mobile app.
- **Verification:** `node --check`, `scripts/test-web-hymn-comments.cjs` (`2/2`), `scripts/test-oauth-security.cjs` (`2/2`), `scripts/test-web-forms.cjs` (`8/8`), `scripts/test-verse-community.cjs` (`37/37`), `scripts/test-web-search.js` (`761`), and `scripts/audit-secrets.py` (`0` findings across 1,888 files) passed; full-stack local browser QA (Light, Obsidian Dark, Mobile `375×667`) verified Member Profile editing and all 8 Admin tabs; live browser QA on `https://himnarioebp.com` verified `/privacy`, `/support` (ES & EN), and `/login` (`v29` Light & Dark) with zero console errors.

## December 5, 2026 — UI/UX Polish: Google Pill Framing, Android Modal Hover Fix, Icon-Only Auth Circle & Fluid Navbar Search Bar (`himnarioebp.com` `v20261205-v28`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`f3ff7990`** (`https://f3ff7990.ebp-himnario.pages.dev`) *(supersedes `e5407a4d`, `v20261205-v28` site-wide)*.
  - **Google Sign-In Pill Alignment & Dark-Mode Corner Fix (`docs/css/login.css`, `docs/js/login.js`):** Clipped `#google-signin-wrap` cleanly to a `100% × 40px` pill (`border-radius: 999px; overflow: hidden`) with `::after` hairline ring and removed iframe `max-width: 100%` squashing + added `ResizeObserver` exact-width rendering — eliminating right-side clipping in Light mode and white square iframe corners in Dark mode so Google and Apple pills align edge-to-edge (`378.86×40px` desktop, `291.19×40px` iPhone SE).
  - **Android Install Modal & CTA Hover Contrast Fix (`docs/css/unified.css`, `docs/css/hymn-comments.css`):** Added explicit `a.tester-step-btn-primary:hover`, `a.tester-step-btn-secondary:hover`, `.tester-dialog-close:hover`, and `a.hc-banner-cta:hover` rules so `library.css`'s global `a:hover{color:var(--accent)}` never turns primary burgundy button text invisible on hover.
  - **Icon-Only Circular Profile Button & Dynamic Wide Navbar Search Bar (`docs/css/unified.css`, `docs/js/unified.js`, `docs/js/web-auth.js`):** Converted `#ebp-nav-auth` into a sleek `38×38px` icon-only / avatar-only circle; switched `.cwb-grid` to `auto auto minmax(0, 1fr)` with adaptive desktop breakpoints (`1024–1240px`, `1241–1380px`, `1381px+`) so `.cwb-search-btn` expands fluidly (`152px` at `1040px`, `306px` at `1366px`, wider on ultrawide) with live localized `"Buscar himnos…"` / `"Search hymns…"` (and `"Buscar iglesias…"` on `/churches/`) + OS shortcut keycaps.
- **Verification:** `node --check`, `scripts/test-web-hymn-comments.cjs` (`2/2`), `scripts/test-web-search.js`, and `scripts/audit-secrets.py` (`0` findings across 1,888 files) passed; live browser QA on `https://himnarioebp.com` verified `/` (`306.32px` wide search bar, `38×38px` icon-only profile button, crisp Android modal hover contrast + working links) and `/login` (edge-to-edge `378.86×40px` Google & Apple pills with zero white corners in Dark mode and zero console errors).

## December 5, 2026 — Tailored EBP `/login` (Google + Apple Pills) & Strictly Login-Only Hymn Likes & Comments (`himnarioebp.com` `v20261205-v27`)

- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`41ed27f6-6e37-47a0-8515-afe01d97302e`** *(supersedes `8f7138b3`)* at `https://ebp-himnario-sync.himnario.workers.dev`:
  - Bound `APPLE_CLIENT_IDS="com.elbuenpastor,com.elbuenpastor.web"` in `workers/ebp-auth-sync/wrangler.jsonc` so `POST /auth/oauth/apple` accepts RS256 ID tokens from both the native iOS app and Sign in with Apple JS on `https://himnarioebp.com/login` (linking to the same Apple `sub` user record).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`e5407a4d`** (`https://e5407a4d.ebp-himnario.pages.dev`) *(supersedes `d2f7f15c`, `v20261205-v27` site-wide)*.
  - **Tailored EBP `/login` Card (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`, `docs/js/web-auth.js`):** Official El Buen Pastor crest/wordmark, Newsreader title, twin matching 40px centered **Continue with Google** (`logo_alignment: 'center'`) + high-contrast **Continue with Apple** (`AppleID.auth.signIn({ usePopup: true })` + SHA-256 nonce) pills (no Facebook), crisp uppercase inputs, full-width Burgundy CTA, underlined `Reset password · Create new account`, bottom `/support` link, and safe same-origin `?next=` return redirect.
  - **Strictly Login-Only Hymn Likes & Comments (`docs/js/hymn-comments.js`, `docs/css/hymn-comments.css`, `docs/js/web-auth.js`):** Fixed `POST /auth/ugc-terms/accept` payload to send `{ version: '2026-11-17' }`; gated `/hymns/:slug/summary`, `/verses/hymn-:slug/comments`, like/unlike, commenting, replies, inline editing (`PUT /verse-comments/:id`), deleting, and reporting strictly behind `isSignedIn()` (logged-out visitors fire zero hymn-community Worker calls and see only a calm sign-in prompt linking to `/login?next=/himnos/<id>`).
- **Verification:** `node --check` passed on all `docs/js/*.js` and `workers/ebp-auth-sync/*.js`; all 16 `scripts/test-*.cjs` suites (including new `scripts/test-web-hymn-comments.cjs` 2/2 against real Worker + SQLite D1 schema) + `scripts/test-web-search.js` passed; `scripts/audit-secrets.py` 0 findings across 1,888 files; live production QA on `https://himnarioebp.com/login` (Desktop `1366×900` + iPhone SE `375×667`) and `https://himnarioebp.com/himnos/186` verified zero `[GSI_LOGGER]`/console errors, zero horizontal overflow, zero logged-out hymn-community Worker calls, and clean `/login?next=%2Fhimnos%2F186` prompt.

## December 5, 2026 — Web `/login` + 5-Tab Admin Console, Live Synced Hymn Comments, Dedicated Web Google OAuth & Fullscreen Look Around Exit (`himnarioebp.com` `v20261205-v25` / `v26`)

- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`8f7138b3-a6ed-43ca-80d1-da2250138c86`** *(supersedes `ea5b2496`)* at `https://ebp-himnario-sync.himnario.workers.dev`:
  - Added dedicated Web Google OAuth Client ID (`242867050819-6o5j0qalrhv9db32vgon8ks4km19cnkj.apps.googleusercontent.com`) alongside the mobile app Client ID in `workers/ebp-auth-sync/wrangler.jsonc` (`GOOGLE_CLIENT_IDS`); no client secret stored or required for RS256 ID-token verification.
  - Added admin-only `GET /mod/feedback` and `DELETE /mod/feedback/:id` in `workers/ebp-auth-sync/community.js` over existing D1 `web_feedback` table (403 for non-admins, unit-tested in `scripts/test-web-forms.cjs`).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`d2f7f15c`** (`https://d2f7f15c.ebp-himnario.pages.dev`) *(supersedes `7ddb5060` / `fd144563`, `v20261205-v25` site-wide + `v20261205-v26` on `/churches/`)*.
  - **`/login` Page, Navbar Auth & 5-Tab Admin Console (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`, `docs/js/web-auth.js`, `docs/_headers`):** Clean bilingual Light & Obsidian Dark sign-in/register/reset-password card with 1-click Google Sign-In + Email/Password (leaving `/account` strictly isolated under zero-CDN CSP); member sessions persist in `localStorage` with debounced Favorites & Playlists cloud sync (`library.js` + `audio-player.js`, zero Worker requests for anonymous visitors); admin sessions stay in tab-only `sessionStorage` and unlock the 5-tab Admin Console (Overview KPIs, Church Updates diff/photo review, New Churches review, App Comments & Reports moderation, Web Feedback Inbox).
  - **Live 1:1 Synced Hymn Likes & Comments (`docs/css/hymn-comments.css`, `docs/js/hymn-comments.js`, `docs/index.html`, `docs/js/library.js`):** Added centered `Me gusta` + expandable `Comentarios` drawer inside `#reader` synced 1:1 with the mobile app (`hymn-<slug>` threads, `Recientes | Destacados`, UGC guidelines gate, likes, replies, delete, report; auto-hidden in Projector mode, 3D page-flip, and Print view).
  - **Fullscreen Look Around Exit & Minimize Controls (`docs/churches/index.html`, `docs/css/churches-pro.css`, `docs/js/churches-pro.js`):** Replaced Apple's hidden-close `<dialog>` with true `0 ms` viewport fullscreen (`#ch-la-pip.is-fullscreen`), hiding the church sidebar cleanly while showing top-left `× Salir` / `× Exit` + `⤡` minimize buttons, top-center address pill, unobstructed top-right Compass & bottom-left Apple attribution, and `Escape` exit.
- **Verification:** `node --check` passed on all modified scripts; all `scripts/test-*.cjs` suites passed (`8/8` `test-web-forms.cjs`, `2/2` `test-oauth-security.cjs`); `scripts/audit-secrets.py` 0 findings across 1,887 files; live browser QA on `https://himnarioebp.com` passed across `/login` (Desktop `1366×900` + iPhone SE `375×667`, zero Google origin errors), `/himnos/186` (`HTTP 200` live `Me gusta 1` & comments drawer), and `/churches/` (`1366×900` edge-to-edge fullscreen Look Around with `× Salir` + `⤡` and hidden sidebar, zero console errors).

## December 4, 2026 — Mobile iPhone SE Sheet, 0 ms Apple Look Around + Side Binoculars, Language Picker Popover, Live Map Language Switching & Music Player Redesign (`himnarioebp.com` `v20261204-v23` / `v24`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`fd144563`** (`https://fd144563.ebp-himnario.pages.dev`) *(supersedes `8cbc0d19` / `316de0b7`, `v20261204-v23` site-wide + `v20261204-v24` on `/churches/`)*.
  - **iPhone SE (`375×667`) & Small-Phone Churches Bottom Sheet (`docs/css/churches-pro.css`, `docs/js/churches-pro.js`):** Rebuilt `@media (max-width: 960px)` into a `100dvh` viewport-locked map with an overlay bottom sheet (`160px` ↔ `484px` on iPhone SE, `214px` ↔ `651px` on iPhone 16 Pro), tap + vertical touch swipe on `Expandir lista` / `Contraer lista`, tap-map-to-collapse, single mobile `+ Agregar iglesia` button, `16px` search input (stops iOS Safari zoom), and safe bottom map padding.
  - **Apple Maps Side Binoculars, 0 ms Look Around Handoff & Clean PiP (`docs/churches/index.html`, `docs/css/churches-pro.css`, `docs/js/churches-pro.js`):** Added Apple Maps filled Binoculars button (`#ch-map-look-btn`) stacked below `+`/`−` right above the unobstructed `N` Compass; switched to a single persistent `sharedLookAround` DOM-reparented between sidebar `.ch-lookaround-card` and floating `#ch-la-pip` for 0 ms instant handoff; always initializes `new mk.LookAround(mount, new mk.Coordinate(lat, lng), opts)` (avoiding Apple MapKit JS `5.81.72` `PlaceStorefront` WASM `Aborted()` crashes on residential/church addresses); removed `"Echar un vistazo"` / bottom-left caption collisions so `Mapas Legal | Imágenes | Reportar` and the Compass remain completely clear.
  - **Live Apple Maps Vector Tile Language Switching (`docs/js/churches-pro.js`):** Extracted `createAppleMapInstance(initialRegion)` and updated `applyChurchesLang()` to rebuild the Apple Map instance cleanly after setting `mapkit.language` (`es-MX` ↔ `en-US`) while preserving exact viewport center/span, active layer, pins, route overlay, user dot, and Look Around marker — switching live map vector labels (`San José` ↔ `San Jose`, `Monte Whitney 4,421 m` ↔ `Mount Whitney 14,505 ft`, `Los Ángeles` ↔ `Los Angeles`, `Mapas` ↔ `Maps`) without reloading the page.
  - **Site-Wide Language Picker Popover (`docs/css/unified.css`, `docs/js/unified.js`, `docs/js/simple-shared.js`, all HTML pages):** Clicking `#lang-toggle` or mobile `#cwb-drawer-lang` now opens `#ebp-lang-popover` with `Español` & `English`, active checkmark, rotating chevron, Escape/outside-click close, and smart upward flip inside the mobile drawer.
  - **Music Player UI Redesign (`docs/css/reading-player.css`, `docs/js/audio-player.js`):** Slim `88px` floating centered dock with circular Play/Pause, crisp SVG repeat icon, speaker mute button + volume slider, circular expand/close buttons; scrollbar-free expanded player with horizontal `Ver letra del himno ↗` pill; removed redundant `K`/`M` keyboard shortcuts, bottom shortcut hint bar, and `"Audio silenciado."` dock status banner; fixed relative audio URL base resolution on localhost.
- **Verification:** `node --check` passed on `churches-pro.js`, `unified.js`, `simple-shared.js`, `audio-player.js`; `scripts/audit-secrets.py` 0 findings across 1,881 files; live browser QA on `https://himnarioebp.com/churches/` verified iPhone SE (`159.6px` ↔ `484.3px`), live ES → EN → ES Apple Maps vector tile switching (`lang=en` / `lang=es-MX`), zero WASM `Aborted()` errors on Riverbank (`3109 Santa Fe St`) and San Diego (`4154 Cartagena Dr`), 0 ms `[data-look-tile]` PiP handoff, unobstructed Compass/attribution, language popover, and redesigned audio dock.

## December 4, 2026 — Universal `文A` Language Toggle & iOS-Parity Apple Look Around PiP (`himnarioebp.com` `v20261204-v21` / `v22`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`316de0b7`** (`https://316de0b7.ebp-himnario.pages.dev`) *(supersedes `cbc2fdce` / `6c8242e4`, `v20261204-v21` site-wide + `v20261204-v22` on `/churches/`)*.
  - **Site-Wide `文A` Language Toggle Icon (`docs/css/unified.css`, `docs/js/unified.js`, `docs/js/simple-shared.js`, all 9 HTML pages):** Added a crisp `16×16` Lucide-style `文A` SVG icon (`svg.lang-toggle-ico`) beside `EN`/`ES` in both the desktop top navbar (`#lang-toggle`) and mobile drawer (`#cwb-drawer-lang`), preserved cleanly across ES↔EN toggles on Home and all subpages.
  - **iOS-Parity Apple Look Around (`Mirar` / `Look`) + Floating Map PiP + Live Drive-Time CTA (`docs/churches/index.html`, `docs/css/churches-pro.css`, `docs/js/churches-pro.js`):**
    - Fixed Apple MapKit JS v5 `mk.LookAround` / `mk.LookAroundPreview` constructor calls to pass `new mk.Coordinate(lat, lng)` (or resolved `LookAroundScene`) as argument #2 and enforced Apple's single-instance Look Around rule (`destroy()` inline preview before opening the floating PiP, passing `.scene` forward, and restoring the inline preview on `Done`/`Listo`).
    - Added the Binoculars **`Mirar` / `Look`** action tile (`.is-look-active` highlight when open, auto-hidden when Look Around has no coverage), the floating Apple Maps–style interactive Look Around PiP (`#ch-la-pip`) over the live map with `⤢` native zero-reload fullscreen `openDialog` expand + `Listo`/`Done` glass pills + bottom-left address caption, the blue Apple Maps Binoculars street pin (`.ch-la-map-marker`), and dynamic **`Cómo llegar · XX min`** / **`Directions · XX min`** drive-time CTA text with diamond route-arrow icon.
- **Verification:** `node --check` passed on `churches-pro.js`, `unified.js`, `simple-shared.js`; 60-asset local preview test passed; `scripts/audit-secrets.py` 0 findings across 1,881 files; live browser QA on `https://himnarioebp.com/` and `https://himnarioebp.com/churches/` confirmed `文A` ES↔EN persistence, live `Cómo llegar · 2 hr 34 min` CTA, crisp real Apple 360° street imagery in both the floating PiP and native fullscreen dialog, blue binoculars map pin, clean cleanup on `Done`/`Escape`, and zero console errors.

## December 4, 2026 — Churches Autocomplete & Satellite Pin Picker, Simplified Update Modal, Doc TOC & Brand Hover Polish (`himnarioebp.com` `v20261204-v18`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`6c8242e4`** (`https://6c8242e4.ebp-himnario.pages.dev`) *(supersedes `bbc6ee72` / `71f5d206` / `aaf9f6d7`, `v20261204-v20`)*:
  - **Live Address Autocomplete, Exact House Number, Mini-Map Wheel Zoom & Vector Layers (`/churches/`):** Added shared `createMiniLocationPicker` and `attachAppleWheelZoom` in `docs/js/churches-pro.js` (Apple MapKit JS v5 `mk.Search.autocomplete()` + Photon/Nominatim fallback, `preserveSelectedStreet()`, Chrome `autocomplete="one-time-code"` + on-demand Update modal address loading, `240px` crosshair mini-map with mouse-wheel zoom, `Standard | Satellite` toggle, `+`/`−` zoom buttons, draggable sanctuary pin, green pinned indicator, and smart reverse geocoding); replaced low-res layer JPEGs with 5 crisp vector SVG swatches (`docs/images/map/layer-{standard,night,muted,hybrid,satellite}.svg`) in a centered 3+2 popover.
  - **Simplified `/feedback` & Unified Dark-Mode `#C8BFB2` Accent:** Removed redundant top tabs (`Alabanzas y audio` / `Sitio web, app y proyector`) and platform dropdown from `docs/feedback.html` in favor of one unified 5-topic card; standardized all dark-mode brand hover & secondary text accents (navbar `"El Buen Pastor"` hover SVG, today's service highlight, audio dock pressed state) to warm stone-grey **`#C8BFB2`** (removing all light-red/pink accents in dark mode).
  - **Progressive-Disclosure Update Modal & Desktop Detail Polish:** Styled `.ch-add-head .eyebrow` (`10.5px` uppercase burgundy Host Grotesk), refactored `#ch-update-dialog` so only checked update categories (`hours`, `pastor`, `address`, `photos`, `other`) expand, fixed `.ch-sched-row` vs `.ch-sched-edit-row` collision so desktop Service Times line up cleanly on one line, and tightened detail header typography.
  - **Doc Pages & Brand Hover Polish:** Fixed `.doc-article a:not(.ch-btn-primary):not(.ch-btn-secondary)` specificity so primary CTA buttons on `/identidad` are legible in Light & Dark modes; fixed bottom-of-page & click-locked TOC scroll-spy on `/privacy`, `/terms`, and `/identidad`; added lightweight 4 KB wordmark hover overlays (`ebp-wordmark-hover-{light,dark}.svg`) for smooth `#171211 → #6E1619` (Light) and `#FCF9F2 → #E07A7E` (Dark) hover transitions on `.cwb-brand`; added read-only `/__local_api/*` proxy to `scripts/preview-web.js` for seamless local desktop previews.
- **Verification:** `node --check` passed; `tsc --noEmit` 0 errors; `211/211` unit tests + `761` web search checks passed; `scripts/audit-secrets.py` 0 findings; local desktop browser QA passed on `/churches/`, `/identidad`, and `/privacy`; `14/14` live production HTTP checks passed on `https://himnarioebp.com/`.

## December 4, 2026 — Apple Maps Web Sidebar Polish, Global Top-Nav `EN/ES` + `Ctrl K`, R2-Safe Church Photo Uploads & Live Church Update Queue (`himnarioebp.com`)

- **Cloudflare D1 (`ebp-himnario-db`):** Applied migration **`0022_church_update_requests.sql`** (`CREATE TABLE IF NOT EXISTS church_update_requests`, `num_tables: 24`, `success: true`). Stores community-proposed edits (hours, pastor/servant, address, map pin, and pending photos) separately from live verified `churches` rows until admin approval.
- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`ea5b2496-8d81-4312-afa3-9ff01537966a`** *(supersedes `98d70202`)* at `https://ebp-himnario-sync.himnario.workers.dev`:
  - Upgraded `POST /churches/public-submit` in `workers/ebp-auth-sync/web-forms.js` to accept `multipart/form-data` with up to **3 compressed photos** (`≤ 1.5 MB/photo`, `≤ 4 MB total`, strict JPEG/PNG/WebP magic-byte inspection, Turnstile + IP rate-limit + 30-item pending queue cap verified *before* any R2 write, saved under `church-photos/pending/submissions/<id>/`).
  - Added Turnstile-protected `POST /churches/:id/public-update-request` (`5/24h/IP`) storing Before → After diffs + pending R2 photos (`church-photos/pending/updates/<reqId>/`) in D1 `church_update_requests` and emailing a rich diff + review link (`https://himnarioebp.com/account?admin=1`) to `isaacduran167@gmail.com`.
  - Extended `deleteRemovedChurchPhotos()` in `workers/ebp-auth-sync/community.js` to cover `church-photos/pending/` and added admin-only `GET /mod/church-updates`, `POST /mod/church-updates/:id/approve` (atomically applies approved fields/photos and deletes replaced R2 blobs), and `POST /mod/church-updates/:id/reject` (immediately deletes rejected pending R2 photos).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`aaf9f6d7`** (`https://aaf9f6d7.ebp-himnario.pages.dev`) *(supersedes `33745571`, `1,539` new files uploaded)*:
  - **Apple Maps Web `/churches/` Overhaul:** Removed broken/redundant `^ Menu` (`#ch-nav-reveal`) and duplicate inline `ES/EN` buttons; replaced raw `↔`/`−`/`‹` controls with 2 crisp SF-style SVGs (panel width expand/shrink + iconic `sidebar.left` compact-pill toggle); docked fullscreen sidebar flush to viewport edge with generous bottom-right compass clearance; added Apple Maps Web-style sidebar footer (*Actualizar iglesia ↗*) + dynamic `map.language` sync.
  - **Site-Wide Top-Navbar `EN / ES` + OS-Aware `Ctrl K` / `⌘ K`:** Added unified `#lang-toggle` (`window.EBPLang` in `docs/js/unified.js`) across `/churches/`, `/support`, `/privacy`, `/terms`, `/identidad`, `/feedback`, `/app/`, `/member/`, and all 1,522 regenerated `/hymn/` & `/himno/` share pages, syncing nav links and page content globally; updated `.cwb-kbds` to show `Ctrl K` on Windows/Linux and `⌘ K` on Apple platforms (and focus church search directly on `/churches/`).
  - **Auto-Compressing Photo Uploads & Live Church Update Modal (`/churches/`):** Added client-side `<canvas>` resizing/compression (`≤ 1400 px` WebP/JPEG ~150–250 KB, max 3 photos) to both `+ Agregar iglesia` and the new pre-filled **`Sugerir actualización`** modal (triggered from every verified church's detail card, sidebar footer, or shareable `/churches/?id=<id>&update=1` deep-link).
  - **Strict-CSP Admin Web Review Queue (`/account?admin=1`):** Added an in-memory-session admin review view inside `docs/account.html` / `docs/js/account.js` (`img-src 'self' data: https://audio.himnarioebp.com`, zero external scripts/CDNs, strictly hidden during email verification/reset flows) with Before → After diff tables, photo thumbnails, and 1-click Approve / Reject for both pending updates and pending new churches.
- **Verification:** `node --check` passed on all 24 JS files; `tsc --noEmit` 0 errors; all 15 `scripts/test-*.cjs` suites (including 7/7 expanded `scripts/test-web-forms.cjs`) + 761 web search checks passed; `scripts/audit-secrets.py` 0 findings; 16/16 live production HTTP checks passed on `https://himnarioebp.com/` and `https://ebp-himnario-sync.himnario.workers.dev/`.

## December 4, 2026 — Clean Hash-Free URLs, Churches Map Pro v2, Native Turnstile Forms, Self-Hosted Auth UI & Dark-Mode Smart QR (`himnarioebp.com`)

- **Cloudflare Turnstile (Managed):** Created widget *"Himnario El Buen Pastor Web Forms"* (`himnarioebp.com`, `www.himnarioebp.com`, `localhost`, `127.0.0.1`). Public site key `0x4AAAAAAGge8Q8PR1ew1yX2` stored in `workers/ebp-auth-sync/wrangler.jsonc` (`TURNSTILE_SITE_KEY`); secret uploaded directly via stdin into encrypted Cloudflare Worker secret `TURNSTILE_SECRET`.
- **Cloudflare D1 (`ebp-himnario-db`):** Applied migration **`0021_web_feedback.sql`** (`CREATE TABLE IF NOT EXISTS web_feedback`, `num_tables: 23`, `success: true`) as a private permanent backup table alongside email notifications to `isaacduran167@gmail.com`.
- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`98d70202-700c-4df8-b7ad-1fc44886b1f2`** *(supersedes `2d55f089`)* at `https://ebp-himnario-sync.himnario.workers.dev`:
  - Adds `workers/ebp-auth-sync/web-forms.js` (wired in `index.js`) with `GET /turnstile/config`, Turnstile + IP rate-limited `POST /feedback` (`5/hr`, `15/24h`, honeypot, CR/LF sanitization, `web_feedback` D1 row + `env.EMAIL` to `isaacduran167@gmail.com`), and Turnstile + IP rate-limited `POST /churches/public-submit` (`3/24h`, inserts `verified=0, status='pending'` into D1 `churches` + emails `isaacduran167@gmail.com` for manual verification in the in-app Admin Moderation screen).
  - Updated fallback link color in `workers/ebp-auth-sync/email-auth.js` (`#E08E93` → `#E5DFD7`).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`33745571`** (`https://33745571.ebp-himnario.pages.dev`) *(supersedes `9c7afabf`)*:
  - **Clean Hash-Free URLs:** Upgraded `docs/js/library.js` & `docs/js/unified.js` to History API path routing (`/`, `/himnos`, `/indice`, `/favoritos`, `/himnos/{id}`) with silent backwards-compatible normalization of legacy `#` links (including `/himnos#favoritos` → `/favoritos`), root-absolute asset paths, zero `.html` links, regenerated all 1,522 `/hymn/{id}/` & `/himno/{id}/` share pages (`scripts/generate-hymn-pages.js`), and fixed lingering navbar hover pills (`:focus-visible` + route-change hide).
  - **Churches Map Pro v2 (`/churches/`):** Distinct labeled `Pantalla completa` pill (4-corner icon + real Browser Fullscreen API) vs `Ver todas` target icon, auto-enabled `Brújula` + `Puntos de interés` + `Escala de distancia` (`isRotationEnabled: true`, `VIS.Visible`), smooth cursor-anchored mouse-wheel zoom on Apple MapKit JS v5, expandable/contractible/drag-resizable church list panel + mobile detents (and single mobile `ES | EN` pair), and Turnstile-protected `+ Agregar iglesia` dialog with interactive map pin picker & structured schedule builder.
  - **Page Fixes & Native Forms:** Restored complete verbatim content in `docs/identidad.html` with sticky TOC; fixed Google Group link (`himnario-app-testers`), backdrop close, clickable Q&A links, and `Copiar correo` on `docs/support.html`; unified sub-nav order (`Soporte · Identidad · Comentarios · Privacidad · Términos`), widened `.doc-toc` (`264px`), and added hash-free scroll-spy on `docs/privacy.html` & `docs/terms.html`; replaced Google Forms on `docs/feedback.html` with native Turnstile-protected bilingual form.
  - **Self-Hosted Strict-CSP Account UI & Dark-Mode Smart QR:** Self-hosted `Host Grotesk` `.woff2` (`400–800`) in `docs/fonts/` + modernized `docs/account.html`/`css/account.css`/`js/account.js` (`font-src 'self'`, zero external CDNs, friendly direct-visit view); scaled desktop floating QR squircle to `144px` (`176px` card), regenerated light + dark Obsidian Smart Instant Router QRs (`ebp-smart-app-qr.png` & `ebp-smart-app-qr-dark.png` → `https://himnarioebp.com/app/?go=1`) with automatic Dark Mode theme switching on `/` and `/app/`.
- **Verification:** `tsc --noEmit` 0 errors; all 15 `scripts/test-*.cjs` suites (including new `scripts/test-web-forms.cjs`) + 761 search checks passed; `scripts/audit-secrets.py` 0 findings across 3,455 files; live Chromium verification on `https://himnarioebp.com/` confirmed Dark Mode QR switching, `/himnos#favoritos` → `/favoritos` normalization, `/himnos/186` reader, live Apple Maps with scale + compass + Riverbank/San Diego + single fullscreen icon, native Turnstile `/feedback` (0 Google Forms iframes), restored `/identidad`, canonical `/privacy` TOC, and `/account` loading self-hosted `Host Grotesk` (`HTTP 200`, `20,296` bytes).

## December 4, 2026 — Production Website v2 Redesign (`himnarioebp.com`) & Live Apple Maps (`MapKit JS v5`)

- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`2d55f089-b50f-4b06-8ad8-21bcb682c86d`** *(supersedes `5f26cecb`)* at `https://ebp-himnario-sync.himnario.workers.dev` — adds zero-D1 Web Crypto ES256 `GET /mapkit/token` (`workers/ebp-auth-sync/mapkit.js`, wired in `index.js`, non-secret `MAPKIT_TEAM_ID: "VV6BQ35L5N"` & `MAPKIT_KEY_ID: "M6TFB983YL"` in `wrangler.jsonc`, private `.p8` key stored exclusively as Cloudflare Worker secret `MAPKIT_PRIVATE_KEY`). Strictly origin-locked to `https://himnarioebp.com`, `https://www.himnarioebp.com`, and `https://security-auth.ebp-himnario.pages.dev` (`403` otherwise, `Cache-Control: no-store`, 30-minute JWT TTL).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy **`9c7afabf`** (`https://9c7afabf.ebp-himnario.pages.dev`) *(supersedes `5d9d01bf` / `5f5882ea`)* — full 10-template production website redesign + **Churches Pro Apple Maps v5** promoted into `docs/`:
  - Floating transparent→frosted-pill navbar (desktop two-layer calm hover pill + mobile circular menu drawer + auto-hide on scroll down on `/churches/`), dual-theme Illustrator SVG brand lockups, platform availability strip (iOS, iPadOS, Android, Web — no watch), dismissible desktop floating QR card, dual 8-screen Space Black iPhone 18 Pro & iPad Pro M5 carousels, unified `Himnos · Estribillos · Índice (A–Z)` + `Favoritos` + `Newsreader` Reader preserving the native Cloudflare floating audio dock, and refined Obsidian Dark Mode (zero pink/salmon).
  - **Churches Pro (`docs/churches/index.html`, `docs/css/churches-pro.css`, `docs/js/churches-pro.js`, `docs/js/qr-svg.js`):** Real **Apple Maps (`MapKit JS v5`)** with all 5 layers (`Standard` Light/Dark, `MutedStandard`, `Hybrid`, `Satellite`) + POI/Scale/Compass toggles, native clustering, real R2 church photo carousel (`c.photos`/`c.photoUrl`) + fullscreen photo lightbox, true **`Cerca de mí`** closest-church auto-selection (`nearestIndex()` + pulsing user dot + `viewerCoords` fallback), real **`mapkit.Directions`** road driving/walking ETA + route polyline + turn-by-turn steps + Apple/Google/Waze links, in-browser **`mapkit.LookAround`** 360° street view where covered, live `Hoy · 7:00 PM` service badges, local offline vector SVG QR & printable welcome-desk sheet, collapsible desktop sidebar, keyboard shortcuts, and mobile `Mapa | Lista` switcher.
  - Minimal 2-column bilingual editorial `/support` (`docs/support.html`), concise `/app/` smart link page, unified `/member/` & strict zero-CDN CSP `/account.html`, upgraded `/privacy.html`, `/terms.html`, `/identidad.html`, `/feedback.html`, and regenerated all 1,522 `/hymn/{id}/` & `/himno/{id}/` share pages via upgraded `scripts/generate-hymn-pages.js`. Updated `docs/_headers` `Permissions-Policy` to `geolocation=(self)`.
- **Verification:** `tsc --noEmit` 0 errors, all 14 `scripts/test-*.cjs` suites (including new `scripts/test-mapkit.cjs`) + 761 web search checks passed, `scripts/audit-secrets.py` 0 findings across 3,436 files, `scripts/verify_live_pages.py` passed, and live Chromium verification on `https://himnarioebp.com/` confirmed `apple-mapkit` active with live D1 verified churches, 0 broken images, and 0 app console errors across `/`, `/churches/`, `/support`, `/app/`, `/hymn/186/`, and `/account`.

## December 3, 2026 — Restore Official Printed Hymns #176–#184 (ES+EN) + Fix #86 & #109 — iOS OTA #7 (`2.0.0-sdk58-1`)

- **Branch & Commit:** `main` (`0846910`, synced to `app-web-parity` and `sdk-58`).
- **Live SDK 58 `2.0.0` iOS OTA #7 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.0.0-sdk58-1"`):**
  - **Update Group:** [`52809324-c7c0-4834-af0f-1c503e46c5a5`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/52809324-c7c0-4834-af0f-1c503e46c5a5) · **iOS Update ID:** `01a23e88-cbbe-76eb-8cac-5c09902c838a` *(supersedes OTA #6 `55df3a8a`; zero new assets uploaded; Android intentionally untouched while Play Store testing continues)*.
- **What Changed (`himnario/data/alabanzasPaginas.js`, `himnario/data/alabanzasEnglish.ts`, regenerated `docs/data/hymns-data.js` & 24 `/himno/` + `/hymn/` static pages):**
  - **Replaced fabricated placeholder lyrics & wrong titles for `#176–#184`** with the official printed pages (`pp. 94–98` of `Himnario-EBP.pdf` from Google Drive, cross-checked against live R2 audio recordings `hymn_176.m4a`–`hymn_184.m4a`) in both Spanish and English:
    - Fixed titles: **#179** (`¡Salid Valiente, Oh Batallón De Israel!`), **#181** (*Los Fieles Defensores De La Fe*), **#182** (*A La Lucha Soldados De Cristo*), **#183** (*Cristo Busca Corazones*), **#184** (*Los Militantes De Jesús*).
    - Restored complete official stanzas & choruses for **#176–#184** (including #178's 2nd chorus & stanza 3, and #182's full 2nd chorus ending `Obtendrás tu galardón.`).
  - **Fixed remaining English-word typos:** **#86** (`Siempre active` → `Siempre activo`), **#109** (`Party va caminando,` → `Porque va caminando,`, verified against `hymn_109.m4a`).
- **Verification:** `tsc --noEmit` 0 errors, all 13 `scripts/test-*.cjs` suites passed, `node scripts/test-web-search.js` passed against all 761 hymns and estribillos, and English-word audit confirmed 0 stray English words remaining across all 761 Spanish hymns.

## December 3, 2026 — Hymn Lyric Fixes (20 Hymns: Gmail Reports + OCR `ti`-Ligature Sweep) — iOS OTA #6 (`2.0.0-sdk58-1`)

- **Branch & Commit:** `main` (`b97b6c0`, synced to `app-web-parity` and `sdk-58`).
- **Live SDK 58 `2.0.0` iOS OTA #6 (`--branch production --environment production --platform ios`, `runtimeVersion: "2.0.0-sdk58-1"`):**
  - **Update Group:** [`55df3a8a-6b87-4fc1-9fe4-5674e5903df3`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/55df3a8a-6b87-4fc1-9fe4-5674e5903df3) · **iOS Update ID:** `01a23e5c-bf9e-7eb8-abe7-2f21e67c0e0d` *(supersedes OTA #5 `77c28119`; zero new assets uploaded; Android intentionally untouched while Play Store testing continues)*.
- **Hymns Fixed (`himnario/data/alabanzasPaginas.js` + regenerated `docs/data/hymns-data.js` & 40 static `/himno/` + `/hymn/` pages):**
  - **Gmail reports (3):** #82 (`ves dos` → `vestidos`), #352 (`acordaste;` → `acordarás;`), #394 (`Y en los cielos está` → `Y en los cielos Él está`).
  - **Full `do`/`dos` & dropped-`ti` OCR sweep (17):** #10 (`Celes al` → `Celestial`), #11 (`ní dos` → `nítidos`), #19 (`a  te` / `a  embalsaman` → `a ti …`), #28 (`De será` → `De ti será`), #46 (`a ,` / `A señor` / `A Rey` / `a Señor` → `a ti …`), #48 (`erra` → `tierra`), #55 (`con go` → `contigo`), #60 (`empo` → `tiempo`), #66 (`a sea` / `A clama` → `a ti …`), #67 (`nieblas` → `tinieblas`, `en ,` / `en se` → `en ti …`), #69 (`para en` → `para ti en`), #72 (`erra` → `tierra`), #85 (`Con vestidos dos whites,` → `Con vestidos blancos,`), #89 (`erra` → `tierra`), #90 (`prome do` → `prometido`), #96 (`por y` / `por .` → `por ti …`), #452 (`Do fino cristal.` → `De fino cristal.`).
- **Verification:** `tsc --noEmit` 0 errors, all 13 `scripts/test-*.cjs` suites passed, and `node scripts/test-web-search.js` passed against all 761 hymns and estribillos.

## December 2, 2026 — Server-Driven iOS App Store Update Prompt (`GET /app/version`) + Multi-Runtime iOS OTAs (`2.0.0-sdk58-1`, `2.0.0-release-5`, `1.1.0`, `1.0.0`)

- **Scope & Android Gating:** **iOS only** — Android remains intentionally disabled (`android.mode: "none"` on the Worker, zero Android OTAs published, and `Settings.android.tsx` untouched) while Google Play testing for `versionCode 5` is still in progress.
- **Cloudflare Worker (`ebp-himnario-sync`):** Version **`5f26cecb-de61-4fb1-8bfc-a8e10ec739db`** *(supersedes `f77d276b`)* (`https://ebp-himnario-sync.himnario.workers.dev/app/version`) — adds public, zero-D1 `GET /app/version` (`Cache-Control: public, max-age=300` via `workers/ebp-auth-sync/app-version.js` + `security.js` public cache allowlist). Live policy sets `ios.mode = "soft"` (**12h snooze**, `latestVersion: "2.0.0"`, `latestRuntime: "2.0.0-sdk58-1"`, `deprecatedRuntimes` covering `1.0.0`, `1.1.0`, and SDK 54 `2.0.0*` runtimes) and `android.mode = "none"`. Instant kill switch: flip `mode` to `"none"` and `npx wrangler deploy`.
- **Published iOS OTAs (`--branch production --environment production --platform ios`):**
  - **Live SDK 58 `2.0.0` OTA #5 (`runtimeVersion: "2.0.0-sdk58-1"`, commit `8a2bacd` on `main`):**
    - **Update Group:** [`77c28119-33fe-41fd-930d-b632ef36b6eb`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/77c28119-33fe-41fd-930d-b632ef36b6eb) · **iOS Update ID:** `01a238d4-eac6-797a-b6ac-c86ebb85c7aa` *(supersedes OTA #4 `f9abe76d`, updating client fallback snooze to 12 hours)*
    - Adds native iOS 26 SwiftUI `AppUpdateSheet` (matching `WhatsNewSheet.tsx`), `utils/appVersionCheck.ts` (evaluates `Updates.runtimeVersion` + `Constants.expoConfig?.version`, 48h snooze, fail-open offline), and conditional "Actualización disponible / Update Available" row in `Settings.ios.tsx` & `Settings.legacy.tsx` to future-proof `2.0.0` for `2.0.1` / `2.1.0` / `3.0.0`+.
  - **Legacy App Store `1.1.0` (`runtimeVersion: "1.1.0"`, isolated worktree from `a076d17`):**
    - **Update Group (v3):** [`758781c8-1adf-41e3-8681-b4bfd9577390`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/758781c8-1adf-41e3-8681-b4bfd9577390) · **iOS Update ID:** `01a23db3-9e0b-7361-85ba-c810ab06cc6f` *(supersedes v2 `64361aa3`)*
    - Adds persistent Sacred Ink **Home update banner** (`LegacyUpdateHomeBanner`), **Settings update card** (`LegacyUpdateSettingsCard`), 1-tap sheet reopen even while snoozed, and retroactive `snoozedAt` snooze calculation on top of `LegacyUpdatePromptModal`.
  - **Legacy App Store `1.0.0` (`runtimeVersion: "1.0.0"`, isolated worktree from `d4234ff`):**
    - **Update Group (v3):** [`f1d59707-5b60-4cf2-8633-d7916c2ad476`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/f1d59707-5b60-4cf2-8633-d7916c2ad476) · **iOS Update ID:** `01a23db6-bfc6-7d80-a5e1-40448eb9f7be` *(supersedes v2 `bf8fc606`)*
    - Same v3 Home update banner, Settings update card, retroactive `snoozedAt`, and foreground `Updates.checkForUpdateAsync()` checks for iOS `1.0.0` Builds `#2`–`#5`.
  - **Legacy SDK 54 `2.0.0` (`runtimeVersion: "2.0.0-release-5"`, isolated worktree from tag `v2.0.0-sdk54-legacy` `0a63612`):**
    - **Update Group (v3):** [`40a71b45-20bf-4469-b915-3e213001712f`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/40a71b45-20bf-4469-b915-3e213001712f) · **iOS Update ID:** `01a23db9-2e23-7764-a65f-2be0a191cc32` *(supersedes v2 `2a6b54e6`)*
    - Same v3 Home update banner, Settings update card, and retroactive `snoozedAt` nudging SDK 54 Build `#34` users to live SDK 58 `v2.0.0`.
- **Verification:** `tsc --noEmit` 0 errors across `main` and all 3 legacy worktrees, ESLint 0 errors / 0 warnings on all new files, all 13 Node regression suites (including new `scripts/test-app-update.cjs`) + 761 web search checks passed, live `GET /app/version` verified (`HTTP 200`, `Cache-Control: public, max-age=300`), and all 4 iOS OTAs published cleanly with zero new assets uploaded.

## December 1, 2026 — SDK 58 `v2.0.0` (iOS Build #49) LIVE on the App Store & Branches Unified (`main` / `app-web-parity` / `sdk-58`)

- **App Store Release:** **iOS Build #49** ([`953d1c0e-d391-45e3-a2a1-76dac2499eca`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/953d1c0e-d391-45e3-a2a1-76dac2499eca), `v2.0.0`, `runtimeVersion: "2.0.0-sdk58-1"`, Xcode 27 / Expo SDK 58) is **approved and LIVE on the Apple App Store**.
- **Git Branch Sync & Release Tags:**
  - Preserved the final legacy Expo SDK 54 (`2.0.0-release-5`) commit (`0a63612`) at git tag **`v2.0.0-sdk54-legacy`** so any future SDK 54 update-nudge OTA can still be checked out cleanly if needed.
  - Fast-forwarded **`main`** and **`app-web-parity`** to **`sdk-58`** (zero conflicts) and tagged the live App Store release as **`v2.0.0`**.
  - Updated all shared agent/project handoff docs (`AGENTS.md`, `CLAUDE.md`, `README.md`, `ARCHITECTURE.md`, `EAS.md`, `guides/APP-EDITING-ANALYSIS.md`, `guides/SDK-58-UPGRADE-PLAN.md`).
- **Remaining Release Item:** Upload finished **Android `versionCode 5` AAB** ([`4953ac9c-a90c-402f-82b6-5db879d305c1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/4953ac9c-a90c-402f-82b6-5db879d305c1), `2.0.0-sdk58-1`) to Google Play Console.

## November 27, 2026 — SDK 58 `v2.0.0` iOS Build #49 (`2.0.0-sdk58-1`): Localized iOS Permissions, OS UI Language Auto-Detection & Restored Native `AppleLookAround`

- **Branch & Source:** `sdk-58` branch (commit `0f6e767`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5` until post-store sign-off). *(Build number `48` was skipped on EAS remote autoIncrement after cancelling an oversized archive upload; fixed `.git/` → `.git` in root `.easignore` bringing the EAS tarball from `1.3 GB` down to `2.8 MB`.)*
- **iOS Production Build (`production` profile, `version: "2.0.0"`, `runtimeVersion: "2.0.0-sdk58-1"`, Xcode 27 / SDK 58):**
  - **Build #49:** [`953d1c0e-d391-45e3-a2a1-76dac2499eca`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/953d1c0e-d391-45e3-a2a1-76dac2499eca) (`FINISHED`, IPA `CssLiVqmshm3uPZ90tq6a5p0ICe64s28LH6649MnYWU.ipa`)
  - **Auto-Submit to App Store Connect (`--auto-submit`):** [`4c4e7cb7-d2a4-4c38-bb35-445e1f59235c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/4c4e7cb7-d2a4-4c38-bb35-445e1f59235c) (`FINISHED` — uploaded to App Store Connect `6794435414`; never run manual `eas submit` after `--auto-submit`).
- **Baked-In Fixes (resolves App Review Guideline 4 on iPad Air 11-inch / iPadOS 27.2):**
  - Added native `en.lproj/InfoPlist.strings` and `es.lproj/InfoPlist.strings` via `himnario/locales/{en,es}.json`, `expo.locales`, `CFBundleAllowMixedLocalizations: true`, and `CFBundleLocalizations: ["en", "es"]` in `himnario/app.json` for `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, and `NSLocationWhenInUseUsageDescription`.
  - Added first-launch OS language auto-detection in `himnario/context/LanguageContext.tsx` so English devices open in English matching English system permission dialogs and Spanish devices open in Spanish (hymn lyrics stay Spanish by default; manual switcher in Settings preserved).
  - Restored native **Apple Look Around (`Mirar`)** and **Apple Maps `MKDirections` driving ETA** (`AppleLookAroundModule.swift`) via anchored `/ios/` + `.git` rules in root `.easignore`.
  - Bakes in OTA #3 (Audio-only filter & steady scroller count) directly on launch #1.
- **Verification:** `expo config --type introspect`, resolved `en`/`es` `InfoPlist.strings`, `tsc --noEmit` 0 errors, ESLint 0 errors, 31/31 church tests, 2/2 OAuth tests, 761/761 search tests, and **compiled `.ipa` binary verified**: `en.lproj/InfoPlist.strings` present, `es.lproj/InfoPlist.strings` present, `HAS_AppleLookAround=True`, `HAS_presentLookAround=True`, `HAS_getDrivingEstimate=True`.

## November 26, 2026 — SDK 58 `v2.0.0` OTA #3 (`2.0.0-sdk58-1`): Audio-Only Filter & Steady Scroller Count

- **Branch & Source:** `sdk-58` branch (commit `46a53c5`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA #3 (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"` — Build `#47` & Simulator `e2993de9`):**
  - **Update Group:** [`ddbaef75-bea4-406a-ae89-a7245d94f7d0`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/ddbaef75-bea4-406a-ae89-a7245d94f7d0)
  - **iOS Update ID:** `01a21983-4d5c-77de-a396-0b0816bdc048` (`https://u.expo.dev/update/01a21983-4d5c-77de-a396-0b0816bdc048`)
- **Android OTA #3 (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"` — `versionCode 5`):**
  - **Update Group:** [`60894b28-b22e-4a4d-ad68-493f71f6fb5d`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/60894b28-b22e-4a4d-ad68-493f71f6fb5d)
  - **Android Update ID:** `01a21984-1413-7e68-a63b-0fc7e66836d4` (`https://u.expo.dev/update/01a21984-1413-7e68-a63b-0fc7e66836d4`)
- **Included Changes (`himnario/app/(tabs)/hymns.tsx`, `himnario/utils/hymnScrollerLabel.ts`, `himnario/context/LanguageContext.tsx`, `scripts/test-church-sheet.cjs`):**
  - Changed the **Audio** sort option in Himnos & Estribillos so it filters strictly to hymns/choruses that have audio (`hasHymnAudio`), ordered by number (`1/609 → 609/609` in Himnos; `1/48 → 48/48` in Estribillos), eliminating the scroller pill denominator jumping from `48` to `124` (or `609` to `636`) when scrolling past non-audio items.
  - Updated sort menu labels to `"Solo con audio"` / `"With audio only"` while keeping the compact pill `"Audio"`.
- **Verification:** 31/31 `scripts/test-church-sheet.cjs` tests passed, `tsc --noEmit` 0 errors, ESLint 0 errors, iOS (`132` assets) & Android (`112` assets / `2,721` modules) OTAs published cleanly.

## November 26, 2026 — SDK 58 `v2.0.0` OTA #2 (`2.0.0-sdk58-1`): Smart Hymns Scroller Pill Labels (A–Z & Audio First)

- **Branch & Source:** `sdk-58` branch (commit `9b1c4fd`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA #2 (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"` — Build `#47` & Simulator `e2993de9`):**
  - **Update Group:** [`91894307-fa6f-41ec-b9d3-6b68ec759994`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/91894307-fa6f-41ec-b9d3-6b68ec759994)
  - **iOS Update ID:** `01a218ff-d8e8-7e5c-9a22-f517552e4459` (`https://u.expo.dev/update/01a218ff-d8e8-7e5c-9a22-f517552e4459`)
- **Android OTA #2 (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"` — `versionCode 5`):**
  - **Update Group:** [`e69b2608-6400-48ea-8d9f-62a94c77c903`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/e69b2608-6400-48ea-8d9f-62a94c77c903)
  - **Android Update ID:** `01a21900-9dbc-7cec-a6c0-c801cc19b279` (`https://u.expo.dev/update/01a21900-9dbc-7cec-a6c0-c801cc19b279`)
- **Included Changes (`himnario/utils/hymnScrollerLabel.ts`, `himnario/app/(tabs)/hymns.tsx`, `scripts/test-church-sheet.cjs`):**
  - Fixed the Himnos / Estribillos side scroller pill showing `.../113` in **A–Z** sort (previously read `filtered[last].number`) while keeping the compact vertical slider unchanged (no A–Z letter rail copied from Índice).
  - Pill now displays `1/636` in **Number** sort, live `A/Z` (normalized starting letter / last letter) in **A–Z** sort, and `1/audioCount` (`1/609` Himnos, `1/48` Estribillos; falling back to `pos/total` past non-audio rows) in **Audio First** sort, and resets scroll thumb to `0` on sort/sub-tab change.
- **Verification:** 31/31 `scripts/test-church-sheet.cjs` tests passed, `tsc --noEmit` 0 errors, ESLint 0 errors, iOS (`2,652` modules) & Android (`2,721` modules) OTAs published cleanly.

## November 26, 2026 — SDK 58 `v2.0.0` iOS Build #47 (`2.0.0-sdk58-1`) + Worker `85a01e3e`: Sign in with Apple Fix & Full Auth Polish

- **Branch & Source:** `sdk-58` branch (commit `1123d7d`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5` until post-store sign-off).
- **Cloudflare Worker (`ebp-himnario-sync`):** Version `85a01e3e-5ff8-4fa1-8b39-67b5e64c9d27` (`https://ebp-himnario-sync.himnario.workers.dev`) — accepts both `rawNonce` and `nonce` (case-insensitive hex SHA-256 check) on `/auth/oauth/apple`, reads both nested `fullName.{givenName,familyName}` and top-level `givenName`/`familyName`, marks email-omitted repeat Apple IDs cleanly verified, and gracefully falls back if malformed `localData` is sent on first OAuth sign-in.
- **iOS Production Build (`production` profile, `version: "2.0.0"`, `runtimeVersion: "2.0.0-sdk58-1"`, Xcode 27 / SDK 58):**
  - **Build #47:** [`21187e07-b2c1-4843-84a1-c7bd6afcf365`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/21187e07-b2c1-4843-84a1-c7bd6afcf365) (`FINISHED`, IPA `KI7fQFdIam7B5A-vpR40bWkf6x1KpL1_msuwZ01_0Ak.ipa`)
  - **Auto-Submit to App Store Connect (`--auto-submit`):** [`343e90b5-39ef-4ae8-80c4-af05e74c572b`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/343e90b5-39ef-4ae8-80c4-af05e74c572b) (`FINISHED` — uploaded to App Store Connect `6794435414`; never run manual `eas submit` after `--auto-submit`).
- **Baked-In Fixes (resolves App Review Guideline 2.1(a) on iPad Air 11-inch / iPadOS 27.2):**
  - Fixed Sign in with Apple `invalid_oauth_nonce` (`AuthContext.tsx` now sends both `rawNonce`/`nonce` and `givenName`/`familyName`/`fullName`, matching Worker `85a01e3e`).
  - Mapped all Worker OAuth error codes (`invalid_oauth_nonce`, `oauth_token_expired`, `oauth_email_unverified`, `oauth_not_configured`) in `AuthSheet.tsx` to localized messages, cleared draft password on OAuth success, and broadened Apple cancel handling in `oauthClient.ts`.
  - Bakes in OTA #1 fixes directly on launch #1 (SwiftUI password eye toggle via shared `useNativeState`, foreground email verification auto-refresh, amber warning banner icon).
- **Verification:** `node --check workers/ebp-auth-sync/oauth.js`, 106/106 Node auth/OAuth/church tests passed, 761/761 `scripts/test-web-search.js` passed, `tsc --noEmit` 0 errors, ESLint 0 errors, Worker `/health` verified, Build #47 `FINISHED` & uploaded to App Store Connect.

## November 25, 2026 — SDK 58 `v2.0.0` OTA #1 (`2.0.0-sdk58-1`) + Pages `5f5882ea` + iOS Simulator Build `e2993de9`: Password Eye Toggle, Foreground Verification Auto-Refresh & `/account` Headers

- **Branch & Source:** `sdk-58` branch (feature commit `05cd1e3`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **Cloudflare Pages (`ebp-himnario` / `himnarioebp.com`):** Deployment [`5f5882ea`](https://5f5882ea.ebp-himnario.pages.dev) — adds `/account` security headers (`no-store`, `CSP`, `no-referrer`, `noindex`) alongside `/account.html` so Cloudflare's `308` clean-URL redirect preserves full headers, and allows harmless email-client tracking query params in `docs/js/account.js`.
- **iOS Simulator Release Build (`ios-simulator-release` profile, `2.0.0-sdk58-1`, standalone `.tar.gz`):** [`e2993de9-3bf7-4401-8c34-a190b80f7c2a`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/e2993de9-3bf7-4401-8c34-a190b80f7c2a) (`FINISHED`, identical native fingerprint `05cfe725` to App Store Build `#46`, reusable across Expo Simulators devices).
- **iOS OTA #1 (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"` — Build `#46` & Simulator `e2993de9`):**
  - **Update Group:** [`ea2c0ce8-c4ed-4908-8043-f160b3ad2672`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/ea2c0ce8-c4ed-4908-8043-f160b3ad2672)
  - **iOS Update ID:** `01a216b6-5934-7a97-9929-43beb4a8bd69` (`https://u.expo.dev/update/01a216b6-5934-7a97-9929-43beb4a8bd69`)
- **Android OTA #1 (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"` — `versionCode 5`):**
  - **Update Group:** [`228a4d96-ae7c-4e28-adee-1f3fa5a783b1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/228a4d96-ae7c-4e28-adee-1f3fa5a783b1)
  - **Android Update ID:** `01a216b7-1b09-786b-9a79-b33897e90d89` (`https://u.expo.dev/update/01a216b7-1b09-786b-9a79-b33897e90d89`)
- **Included Changes (`himnario/components/AuthSheetSwiftUI.tsx`, `himnario/utils/expoSwiftUI.ts`, `himnario/app/_layout.tsx`, `himnario/components/screens/ProfileSubPages.ios.tsx`, `docs/_headers`, `docs/js/account.js`):**
  - Bound SwiftUI `<SecureField>` and `<TextField>` to a single persistent native `useNativeState` `ObservableState` so tapping the password eye toggle never erases typed text.
  - Added foreground `AppState` auto-refresh in `_layout.tsx` whenever a signed-in user is still unverified, so returning from Mail/Safari updates verification status automatically without manual taps.
  - Updated `ProfileSubPages.ios.tsx` status banner to show an amber warning icon (`exclamationmark.circle.fill`) instead of a green checkmark when an account is still unverified.
- **Verification:** `node --check docs/js/account.js`, 76/76 auth/security/OAuth tests passed, `tsc --noEmit` 0 errors, ESLint 0 errors, live `/account` headers verified (`HTTP 200`, `no-store`, `CSP`, `no-referrer`, `noindex`), iOS & Android OTAs published cleanly.

## November 25, 2026 — SDK 58 App Store & Play Store `v2.0.0` (`2.0.0-sdk58-1`) Release Builds: iOS Build #46 & Android `versionCode 5`

- **Branch & Source:** `sdk-58` branch (commit `dbe6904`, baking in `v2.3.0` + OTA #1 Moonlitt Satellite default / Night 3D auto-tilt / map thumbnails + OTA #2 Oyelo Member Profile & Admin Comments Inspector + `WHATS_NEW_VERSION: '2.0.0'`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5` until post-store sign-off).
- **iOS Production Build (`production` profile, `version: "2.0.0"`, `runtimeVersion: "2.0.0-sdk58-1"`, Xcode 27 / SDK 58):**
  - **Build #46:** [`f5400b46-3659-4ce3-92e3-ee44b1702952`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/f5400b46-3659-4ce3-92e3-ee44b1702952) (`FINISHED`, IPA `H57rUTyt3hkT0LeynCJ9hZmyIvoiozy5P0232AVhfnw.ipa`)
  - **Auto-Submit to App Store Connect (`--auto-submit`):** [`2676a4bc-8eaa-4e3f-a238-8f2e907aecb4`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/2676a4bc-8eaa-4e3f-a238-8f2e907aecb4) (`FINISHED` — binary uploaded to App Store Connect `6794435414`; never run manual `eas submit` after `--auto-submit`).
- **Android Production Build (`production` profile, `version: "2.0.0"`, `runtimeVersion: "2.0.0-sdk58-1"`, Expo SDK 58):**
  - **`versionCode 5`:** [`4953ac9c-a90c-402f-82b6-5db879d305c1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/4953ac9c-a90c-402f-82b6-5db879d305c1) (`FINISHED`, AAB `dVhmESOlFezxXKZhj0ND9PT6F71gkQHcNhL8chV5Zyg.aab`) — ready for Google Play upload.
- **Baked-In Release Scope:** Everything from SDK 58 `v2.3.0` (realistic 3D MapKit patch, Apple App Intents for Siri/Shortcuts/Spotlight, Android Daily Verse widget, Android Material 3 Compose Settings & Moderation, Universal Links/App Links/WebCredentials, Predictive Back) + OTA #1 (Moonlitt Satellite default, full-contrast Dark 3D Night layer with auto-tilt, crisp `320×320` map layer thumbnails) + OTA #2 (Oyelo-aligned Member Profile, redesigned Admin Moderation with live Comments Inspector backed by Worker `bc2bb4d2`), packaged cleanly under public version **`2.0.0`** (`runtimeVersion: "2.0.0-sdk58-1"`).
- **Verification:** `expo config --type introspect` (`2.0.0` / `2.0.0-sdk58-1`), `tsc --noEmit` 0 errors, 30/30 `scripts/test-church-sheet.cjs` passed, iOS Build #46 `FINISHED` & uploaded to App Store Connect, Android `versionCode 5` `FINISHED`.

## November 25, 2026 — SDK 58 `v2.3.0` OTA #2 (`2.3.0-sdk58-1`) + Worker `bc2bb4d2`: Oyelo Member Profile & Admin Moderation Comments Inspector

- **Branch & Source:** `sdk-58` branch (feature commits `4e36d86` + `58e67db`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **Cloudflare Worker (`ebp-himnario-sync`):** Version `bc2bb4d2-4ff4-4e89-8c95-1f7aecf8a469` (`https://ebp-himnario-sync.himnario.workers.dev`) — adds admin-only `GET /mod/comments`, `POST /mod/comments/:id/restore`, `c.verse_id` on `GET /mod/reports`, and per-member `commentsCount` on `GET /mod/users` (no D1 migration needed).
- **iOS OTA #2 (`production` branch, `runtimeVersion: "2.3.0-sdk58-1"` — Build `#45`):**
  - **Update Group:** [`30d09a07-46bd-4706-a6cb-828c6c8b0678`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/30d09a07-46bd-4706-a6cb-828c6c8b0678)
  - **iOS Update ID:** `01a215d8-2cb9-7a87-a860-17532d66f2d6` (`https://u.expo.dev/update/01a215d8-2cb9-7a87-a860-17532d66f2d6`)
- **Android OTA #2 (`production` branch, `runtimeVersion: "2.3.0-sdk58-1"` — `versionCode 4`):**
  - **Update Group:** [`cf43d1ed-b198-4f70-882b-56685c72e060`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/cf43d1ed-b198-4f70-882b-56685c72e060)
  - **Android Update ID:** `01a215d8-eead-7805-8947-5c94d9b8bf11` (`https://u.expo.dev/update/01a215d8-eead-7805-8947-5c94d9b8bf11`)
- **Included Changes (`himnario/app/member/[id].tsx`, `himnario/components/screens/ModerationScreen.{ios,android}.tsx`, `himnario/utils/modComments.ts`, `himnario/context/LanguageContext.tsx`, `workers/ebp-auth-sync/community.js`):**
  - **Oyelo-Consistent Member Profile:** Floating Liquid Glass `<` + 2–3 icon capsule (`🔍 👁 •••`), soft scroll-under scrim, compact 1-tap `👁 As a Friend` preview pill replacing the truncated 92 pt banner, centered `84 pt` avatar + tight-leading centered name + localized clean location (`Riverbank, CA`), centered soft neutral chips, Oyelo `[ Primary Capsule ] [ ○ ]` action row, and native iOS 26 SwiftUI Segmented Picker (`Favorites | Friends | Church`).
  - **Upgraded Admin Moderation + Live Comments Inspector:** Calm 4-metric KPI summary (`Pending`, `Comments`, `Accounts`, `Churches`) + roomy 4-tab switcher (`Inbox | Comments | Members | Insights`), unified Inbox with Recent Comments preview, full searchable/filterable Comments feed across all Daily Verses & Hymns with per-member filtering (`View Comments` on every Member row & comment menu), and 1-tap Hide / Restore.
- **Verification:** `node --check community.js`, `tsc --noEmit` 0 errors, ESLint 0 errors, 30/30 `scripts/test-church-sheet.cjs` passed, 761/761 `scripts/test-web-search.js` passed, Worker deployed (`bc2bb4d2`), and iOS (`2,651` modules) + Android (`2,720` modules) OTAs published cleanly.

## November 25, 2026 — SDK 58 `v2.3.0` OTA #1 (`2.3.0-sdk58-1`): Moonlitt Satellite Default, Full-Contrast Dark 3D Night Layer & Crisp Map Thumbnails

- **Branch & Source:** `sdk-58` branch (feature commit `96adf53`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA #1 (`production` branch, `runtimeVersion: "2.3.0-sdk58-1"` — Build `#45`):**
  - **Update Group:** [`3ccb8c23-ee27-4794-a871-848a712e6d49`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/3ccb8c23-ee27-4794-a871-848a712e6d49)
  - **iOS Update ID:** `01a215ae-f8ad-7f4f-9dcf-a0a8bc05f608` (`https://u.expo.dev/update/01a215ae-f8ad-7f4f-9dcf-a0a8bc05f608`)
- **Android OTA #1 (`production` branch, `runtimeVersion: "2.3.0-sdk58-1"` — `versionCode 4`):**
  - **Update Group:** [`698f6573-4c72-4685-8098-d4a15f6dcaa3`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/698f6573-4c72-4685-8098-d4a15f6dcaa3)
  - **Android Update ID:** `01a215af-b641-7742-a93b-390361e2f254` (`https://u.expo.dev/update/01a215af-b641-7742-a93b-390361e2f254`)
- **Included Changes (`himnario/app/churches.tsx`, `himnario/components/churches/MapLayersPopover.tsx`, `himnario/assets/images/map-layer-*.jpg`):**
  - Switched the default Churches map layer to **`Satellite`** (`MKImageryMapConfiguration(elevationStyle: .realistic)` on iOS) and bumped persisted layer storage key to `@himnario_church_map_layer_v2` so upgrading devices receive the new default cleanly while remembering subsequent choices.
  - Changed **`Night 3D`** on iOS from `"mutedStandard"` (`emphasisStyle: .muted`) to `"standard"` (`emphasisStyle: .default`) with `userInterfaceStyle="dark"` so Apple Maps renders rich full-contrast Dark 3D buildings & terrain instead of washed-out muted gray, and automatically animates camera tilt to `pitch: 60°` (`altitude <= 1800m`) when selected.
  - Kept **`Standard`** as crisp daylight Apple Maps (`userInterfaceStyle="light"`) with explicit contrast-safe light/dark floating chrome ink (`mapChromeInk` / `mapChromeAccent`) so all 3 map layers stay visually distinct in both Light and Dark app modes.
  - Replaced the hand-drawn `<View>` layer previews in `MapLayersPopover` with 3 bundled, cross-free `320×320` Apple-Maps-style map thumbnails (`map-layer-standard.jpg`, `map-layer-night3d.jpg`, `map-layer-satellite.jpg`).
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 29/29 `scripts/test-church-sheet.cjs` passed, 761/761 `scripts/test-web-search.js` passed, iOS (`2,650` modules, 132 assets) & Android (`2,719` modules, 112 assets) OTAs published cleanly.

## November 25, 2026 — SDK 58 `v2.3.0` (`2.3.0-sdk58-1`) Native Dual Rebuild: iOS Build #45 (TestFlight) & Android `versionCode 4` (AAB)

- **Branch & Source:** `sdk-58` branch (commits `a096d2c` + `f10ce96`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5` until post-device sign-off).
- **iOS Production Build (`production` profile, `runtimeVersion: "2.3.0-sdk58-1"`, Xcode 27 / SDK 58):**
  - **Build #45:** [`6fe3cb15-d41a-4d5b-8ea2-dea5188ce86c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/6fe3cb15-d41a-4d5b-8ea2-dea5188ce86c) (`FINISHED`, IPA `fBPfVmBntffAwqhsjex8ZKSOWj6sWJZYdCXIfhKIRGc.ipa`)
  - **Auto-Submit to TestFlight (`--auto-submit`):** [`edf2e77d-9152-4d32-a8dd-b4198b4039f8`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/edf2e77d-9152-4d32-a8dd-b4198b4039f8) *(never run manual `eas submit` after `--auto-submit`)*
  - *(Prior Build #44 `f1c1dce2` failed on a 1-line Swift `@Property` init order bug in `HymnEntity.swift`, fixed in `f10ce96`.)*
- **Android Production Build (`production` profile, `runtimeVersion: "2.3.0-sdk58-1"`, Expo SDK 58):**
  - **`versionCode 4`:** [`784f9b68-1dff-404a-a7f3-e38b681b8a0c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/784f9b68-1dff-404a-a7f3-e38b681b8a0c) (`FINISHED` on first attempt, AAB `2k5pzC35EqGsL79K1X3IK_tcMiOYb29hwzmXelwy4ig.aab`) — upgrades Android from legacy `2.0.0-securestore-1` to full SDK 58 feature parity!
- **Included Native & JS Upgrades:**
  - **Moonlitt-Grade Realistic 3D MapKit Renderer (`himnario/patches/react-native-maps+1.29.11.patch`, `himnario/app/churches.tsx`):** Patched `RNMapsMapView.mm` and `AIRMap.mm` so iOS 16+ uses `MKImageryMapConfiguration(elevationStyle: .realistic)` for Satellite and `MKStandardMapConfiguration(elevationStyle: .realistic)` for Standard/Night 3D (preserving `showsTraffic`, `pointOfInterestFilter`, and `handleMemoryWarning` config), and removed the flat `rgba(6, 13, 24, 0.16)` satellite tint overlay.
  - **Apple App Intents — Siri, Shortcuts & Spotlight (`expo-app-intents@0.5.18`, `himnario/app-intents/*`, `himnario/utils/appIntentsSync.ts`, `himnario/components/AppIntentHandler.tsx`):** Added native Swift inline module with `HymnEntity` (`IndexedEntity` Spotlight indexing on iOS 18+, `IndexedEntityQuery` on iOS 27), `OpenHymnIntent`, `ShowDailyVerseIntent`, `OpenChurchesIntent`, and bilingual `AppShortcutsProvider`, plus automatic 761-item catalog sync prioritizing user favorites & recents and root invocation routing in `app/_layout.tsx`.
  - **Android Daily Verse Home Screen Widget (`expo-widgets@~58.0.29`, `enableAndroid: true`, `himnario/widgets/DailyVerseWidget.android.tsx`, `himnario/utils/widgetSync.android.ts`):** Added native Glance/Compose Home Screen Daily Verse widget matching iOS's Sacred Ink light/dark card, verified with `build-layout-registry.mjs`.
  - **Android Material 3 Expressive Jetpack Compose Parity (`himnario/components/screens/Settings.android.tsx`, `ModerationScreen.android.tsx`, `app/my-profile.tsx`):** Built native `@expo/ui/jetpack-compose` Settings (`Host`, `LazyColumn`, `ListItem`, `Switch`, `Slider`, `SingleChoiceSegmentedButtonRow`, offline audio, in-app StoreReview) and Admin Command Center (live `/mod/overview`, 5 tabs, member search & actions, Hymn Reactions).
  - **Universal Links, WebCredentials & Android App Links (`himnario/app.json`):** Added `webcredentials:himnarioebp.com` for iOS AutoFill, enabled Android `predictiveBackGestureEnabled: true`, and added Android `intentFilters` for `/h/`, `/hymn/`, `/himno/`, `/member`, and `/churches`.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 29/29 `scripts/test-church-sheet.cjs` passed (including `buildHymnIntentCatalog` 761-entity check), 761/761 `scripts/test-web-search.js` passed, `expo config --type introspect` clean, dual iOS + Android Hermes exports clean, Android Widget Layout Registry dry-run clean (`1,324 bytes`), and both EAS production builds `FINISHED`.

## November 25, 2026 — SDK 58 iOS Build #43 OTA #10 (`2.2.0-sdk58-1`): Two Home Liquid Glass Circles with Razor-Thin `1.5pt` Avatar Rim

- **Branch & Source:** `sdk-58` branch (feature commit `24249ae`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`c9927961-9bfe-4bed-a263-cd38982fea32`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/c9927961-9bfe-4bed-a263-cd38982fea32)
  - **iOS Update ID:** `01a21507-1560-7ce0-8ac6-2f6f38fe5c0f`
- **Included Changes (`himnario/components/HomeHeaderActions.tsx`):**
  - Restored the two separate `46×46` Liquid Glass circles (`Search` + `Profile`) inside iOS 26 `GlassContainer` (`spacing={8}`) with the magnetic pan gesture.
  - Enlarged `UserAvatar` to `43pt` (`borderWidth={0}`) inside the `46pt` circle so the circular photo sits with a razor-thin `1.5pt` luminous Liquid Glass rim instead of the older `4pt` gap, with a crisp ringed unread dot on the rim.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, iOS Hermes export clean (`2,642` modules, `7.8 MB` `.hbc`, 129 assets).

## November 25, 2026 — SDK 58 iOS Build #43 OTA #9 (`2.2.0-sdk58-1`): Unified Home Header Liquid Glass Pill Capsule with Full-Bleed Circular Profile Photo

- **Branch & Source:** `sdk-58` branch (feature commit `b1c8ec1`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`a2fa380e-ae26-4580-ae91-ffad24ab084d`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/a2fa380e-ae26-4580-ae91-ffad24ab084d)
  - **iOS Update ID:** `01a21500-c8e9-7bf0-9467-03907a86976e`
- **Included Changes (`himnario/components/HomeHeaderActions.tsx`):**
  - Replaced the two separate Home top-right glass circles with one unified `46pt`-tall (`borderRadius: 23`) interactive Liquid Glass pill capsule holding both the **Search** icon and the **Profile** slot.
  - Expanded `UserAvatar` from `38pt` to the full `46×46` edge-to-edge circle flush against the right semicircular end of the capsule (`paddingRight: 0`, `borderWidth: 0`) so the entire photo fills the circle with no dark border gap, with a ringed unread dot on the top-right rim when notifications/friend requests are unread and a clean hairline divider fallback when no photo is set.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, iOS Hermes export clean (`2,642` modules, `7.8 MB` `.hbc`, 129 assets).

## November 25, 2026 — SDK 58 iOS Build #43 OTA #8 (`2.2.0-sdk58-1`) & Cloudflare Pages `e313a270`: Universal Links (`+native-intent`), Shareable Member & Church Web Pages, Homepage/App Upgrade & Updated Legal Policies

- **Branch & Source:** `sdk-58` branch (feature commit `145565c`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **Live Website (Cloudflare Pages `ebp-himnario` -> `https://himnarioebp.com/`):**
  - **Deployment:** [`e313a270`](https://e313a270.ebp-himnario.pages.dev) (verified live HTTP 200 on `/.well-known/apple-app-site-association` (`application/json`), `/member/?id=...`, `/churches/?id=...`, `/privacy.html`, `/terms.html`, `/app/`, and `/`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`610c5538-1fe2-4da5-817f-58c23f835fce`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/610c5538-1fe2-4da5-817f-58c23f835fce)
  - **iOS Update ID:** `01a214f6-efc2-7b8e-a0c1-2c9991c45459`
- **Included Changes:**
  - **App Share Links & Universal Link Router (`himnario/utils/deepLinks.ts`, `himnario/app/+native-intent.tsx`, `himnario/app/member/[id].tsx`, `himnario/app/churches.tsx`):** Replaced hardcoded root `https://himnarioebp.com` profile sharing with real feature-specific `https://himnarioebp.com/member/?id=<id>` URLs (passing `url` cleanly on iOS `Share.share`); added Expo Router `+native-intent.tsx` normalizing Universal Links and `el-buen-pastor-himnario://` URLs for `/member/<id>`, `/member/?id=<id>`, `/churches?id=<id>`, `/churches/<id>`, `/hymn/<id>`, `/himno/<id>`, `/h/<id>`, `/app`, and `notification.click`; expanded in-app QR scanner to recognize `/himno/<id>`, `/h/<id>`, and `/member` links.
  - **Modern AASA & Live Web Fallback Pages (`scripts/generate-hymn-pages.js`, `docs/.well-known/apple-app-site-association`, `docs/member/index.html`, `docs/churches/index.html`):** Upgraded AASA to modern iOS 13–27 `appIDs` + `components` covering `/h/*`, `/hymn/*`, `/himno/*`, `/member/*`, `/member?id=?*`, `/member/?id=?*`, `/churches`, `/churches/`, and `/churches/*`; added bilingual Light/Dark live public Member Profile page (`/member/`) and live Verified Churches Directory & Church Share page (`/churches/`) backed by `ebp-himnario-sync` Worker endpoints with one-tap `Open in App`, Apple Smart App Banner, and App Store/Google Play fallback; added instant `<head>` path fallback redirect in `docs/index.html` for `/member/<id>` and `/churches/<id>`.
  - **Website UI & Legal Policy Refresh (`docs/index.html`, `docs/css/refinements.css`, `docs/app/index.html`, `docs/privacy.html`, `docs/terms.html`):** Added **Iglesias** to main site navigation, footer, and a 4th **Directorio de iglesias** card to `.home-links` (4-col desktop / 2×2 tablet / 1-col mobile); upgraded `/app/` with feature pills and `"¿Ya tienes la app? Abrir ahora"` custom-scheme shortcut; updated bilingual Privacy Policy and Terms of Service to **November 25, 2026** covering Sign in with Apple/Google OAuth, R2 cloud profile photos & Google PFP recovery, iOS Daily Verse Widget (`group.com.elbuenpastor`), and shareable profile/church links + `"View as others see me"` (zero administrator name, zero crosses).
- **Verification:** `generate-hymn-pages.js` + AASA JSON valid, `tsc --noEmit` 0 errors, ESLint 0 errors, 28/28 `scripts/test-church-sheet.cjs` passed (including `profileShareUrl` & `resolveDeepLinkPath`), 761/761 `scripts/test-web-search.js` passed, live `curl` verification of all Pages endpoints passed, iOS Hermes export clean (`2,642` modules, `7.8 MB` `.hbc`, 129 assets).

## November 25, 2026 — SDK 58 iOS Build #43 OTA #7 (`2.2.0-sdk58-1`): iOS 26 Monochrome Member Profile, Favorites/Playlists Top-Left Titles, Full Playlist Detail Icons & Signed-In Churches Quick Access

- **Branch & Source:** `sdk-58` branch (feature commit `05aaa7b`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`f8161256-fe94-4bf5-aa92-f6c0458ccf25`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/f8161256-fe94-4bf5-aa92-f6c0458ccf25)
  - **iOS Update ID:** `01a214e5-ba3a-7e14-bc42-d37eb59d27e8`
- **Included Changes:**
  - **iOS 26 Monochrome Native Member Profile (`app/member/[id].tsx`):** Replaced heavy burgundy accents with a calm Apple system monochrome palette (`#FFFFFF` / `#000000`, neutral secondary fills, slate fallback avatars, red reserved for destructive actions); upgraded the top bar to a `44×44` Liquid Glass `<` circle + unified `44pt` Liquid Glass `[ 🔍 | 🏛️ | ↑ | ··· ]` capsule (morphing into a Liquid Glass search pill); upgraded `"View as others see me"` to a rounded inset card with native SwiftUI `<Picker pickerStyle="segmented">`; switched display name to crisp sans-serif bold (`27pt`), action buttons to full monochrome capsules, and Favorites rows to quiet muted tabular numbers with inset hairlines.
  - **Favorites & Playlists Top-Left Header Titles (`components/screens/FavoritesScreen.tsx`, `context/LanguageContext.tsx`):** Pinned bold `My Favorites` / `Playlists` on the top-left beside the Liquid Glass capsule, replaced the hero heading under the leather cover with `Saved Hymns` / `Himnos Guardados`, and replaced the duplicate lower Playlists heading with a slim `YOUR PLAYLISTS` / `TUS LISTAS` eyebrow.
  - **Playlist Detail Full-Size Icons & Cover Clearance (`components/screens/PlaylistDetailScreen.tsx`):** Enlarged the top-right `[ Share | ··· ]` capsule buttons to `44×42` with full `22pt` (`containerSize={26}`, `scale="large"`) Share & `···` icons (matching `<`), added `contentInsetAdjustmentBehavior="never"`, and adjusted `paddingTop` / `topScrim` so the cover sits cleanly below the floating top pills.
  - **Signed-In Account Quick Access (`components/AuthSheetSwiftUI.tsx`, `components/AuthSheet.tsx`):** Restored **Churches (`Map`)** at the top of **Quick Access** when signed in as well as signed out.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, `git diff --check` clean, iOS Hermes export clean (`2,640` modules, `7.8 MB` `.hbc`, 129 assets).

## November 25, 2026 — SDK 58 iOS Build #43 OTA #6 (`2.2.0-sdk58-1`): Near Me Close-Up Framing Above 52% Half-Sheet & Compact Minimalist Playlists Rows

- **Branch & Source:** `sdk-58` branch (feature commit `7b4ba50`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`3a83d9ba-4499-49e0-9873-d5fa0f5b6ec0`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/3a83d9ba-4499-49e0-9873-d5fa0f5b6ec0)
  - **iOS Update ID:** `01a214d5-0d1b-7c2d-aad3-4a5b3e105f7f`
- **Included Changes:**
  - **Churches `Near Me` & Church Focus Framing (`app/churches.tsx`):** Capped `sheetHalf` at `52%` of screen height so tall church cards never auto-expand to nearly full-screen (leaving a generous map window above the grabber pill and keeping Apple Maps' `Legal` watermark out of the top bar); replaced `requestNearMe`'s `fitToCoordinates` with shared `animateChurchFocus` so both **Near Me** and pin taps center a closer neighborhood/building enlargement (`0.0024` delta / `340m` 3D altitude) cleanly above the half-sheet grabber.
  - **Compact Minimalist Playlists Rows (`components/screens/FavoritesScreen.tsx`):** Replaced large 2-column square cards with compact Apple Music Library–style horizontal rows (`54×54` tinted album artwork + bold title/count + subtle chevron + inset hairlines + matching compact `+ New Playlist` row), preserving `<Link.AppleZoom>` transitions and native `<Link.Menu>` long-press actions.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 27/27 `scripts/test-church-sheet.cjs` passed, `git diff --check` clean, iOS Hermes export clean (`2,640` modules, `7.8 MB` `.hbc`, 129 assets).

## November 25, 2026 — SDK 58 iOS Build #43 OTA #5 (`2.2.0-sdk58-1`): Playlists AppleZoom Card Fix, Moonlitt Map Shade & Top Scrim Fix, Bottom-Left 3D Placement & 3-Icon Native Swipe Bubble

- **Branch & Source:** `sdk-58` branch (feature commit `09afd72`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`5133811c-3b8c-4f40-9b22-fd9d101e6ee1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/5133811c-3b8c-4f40-9b22-fd9d101e6ee1)
  - **iOS Update ID:** `01a214c1-03d9-7fca-bf27-4c697fc25c50`
- **Included Changes:**
  - **Playlists 2-Column Cover Card Fix (`components/screens/FavoritesScreen.tsx`):** Replaced the array style inside `<Link.AppleZoom>` and function style inside `<Link.Trigger>` with plain flat style objects (preventing Radix `<Slot>` in production from stripping `width`/`height`/`overflow: 'hidden'` and overflowing the cover image down the column).
  - **Moonlitt Satellite Shade, Uniform Smoked Glass & Top Scrim Fix (`app/churches.tsx`):** Switched Satellite to pure `satelliteFlyover` (`satellite` on Android) with a subtle twilight atmospheric color grade (`rgba(6, 13, 24, 0.16)`) and Night 3D on iOS to `mutedStandard` dark; switched `topStatusScrim` to track `isDarkMapChrome` with tight status-bar-only height (`insets.top + 12` dark / `insets.top + 8` light) plus dynamic `<Stack.Screen statusBarStyle>` + focused `<StatusBar>` (crisp white status bar on Satellite & Night 3D); removed `<GlassGroup>` around the top search row and bottom-left controls so every map pill renders uniform dark smoked Liquid Glass.
  - **Bottom-Left `3D` / Compass Placement (`components/DetentSheet.tsx`, `app/churches.tsx`):** Added animated `accessoryFloor` to `DetentSheet` so the `3D`/`2D` and North compass circles rest cleanly above `Maps Legal` (or above `MiniPlayer` when playing) while collapsed and smoothly track above the church sheet when expanded.
  - **Native iOS 26 3-Icon Chromatic Swipe-Bubble Capsule & Bigger Icons (`app/churches.tsx`):** Restored SwiftUI `Picker` (`pickerStyle("segmented")`, `controlSize("large")`, interactive capsule `glassEffect`, `170×44`, dark-map-adaptive `colorScheme`) with all 3 larger `22pt` SF Symbols (`map.fill | list.bullet | square.3.layers.3d.top.filled`), and bumped toolbar icons (Back/QR/`+`/Compass `21pt`, Search `18pt`, `Near Me` `16pt`, `3D`/`2D` `15pt` bold).
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 27/27 `scripts/test-church-sheet.cjs` passed, `git diff --check` clean, iOS Hermes export clean (`2,640` modules, `7.8 MB` `.hbc`, 129 assets).

## November 25, 2026 — SDK 58 iOS Build #43 OTA #4 (`2.2.0-sdk58-1`): Threads Profile, View As Preview, Moonlitt Map Layers & 2D/3D, Apple Music Favorites/Playlists, Google PFP Recovery & Native SwiftUI Admin Command Center

- **Branch & Source:** `sdk-58` branch (feature commit `18aab5b`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`99c63884-038f-496a-bb56-c8a08e7aa0f7`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/99c63884-038f-496a-bb56-c8a08e7aa0f7)
  - **iOS Update ID:** `01a214a0-a5d1-7f29-b8f3-610b1e1e5a6d`
- **Live Cloudflare Backend Released First:**
  - **D1 (`ebp-himnario-db`):** `0020_google_avatar_recovery.sql` applied remotely (`google_avatar_url` + `avatar_removed_at` columns on `users`; bookmark `00000200-00000006-0000512e-4ddd97c0d14b68c78b9e97ccfec6ecb7`).
  - **Worker (`ebp-himnario-sync`):** Version **`16659432-0df0-45d8-b574-14ababd23d1f`** (`160.22 KiB / gzip: 36.27 KiB`; verified live `/health` `200 OK`).
- **Included Changes:**
  - **Threads-Style Member Profile & `"View As Others See Me"` (`app/member/[id].tsx`, `app/my-profile.tsx`, `components/screens/MyProfileOverview.ios.tsx`):** Redesigned member profile onto an open Sacred Ink canvas with minimal top bar (`Back`, live inline `Search`, `Church`, `Share`, native SwiftUI `···` menu with Admin moderation actions), `68pt` avatar + lightbox + Obispo seal, `Ministry` / `Coro` / `Church` pills, overlapping mini-avatars + friend/favorite counts, dual action buttons (including Share Playlist modal), full-width underline tabs (`Favorites | Friends | Church`), and an interactive `"View as others see me"` (`As a Friend` | `As Public Member`) live privacy preview from `Mi Perfil`.
  - **Moonlitt-Inspired Churches Map Upgrades & Detail Polish (`app/churches.tsx`, `components/churches/MapLayersPopover.tsx`, `components/churches/ChurchDetailActionBar.tsx`, `components/DetentSheet.tsx`, `components/screens/ProfileSubPages.ios.tsx`):** Preserved translucent Liquid Glass sheets; upgraded the top-left map switcher to a unified `44pt` true iOS 26 Liquid Glass 3-icon capsule (`Map | List | Layers`) with dark-map-adaptive chrome, floating Moonlitt-style `MapLayersPopover` (`Standard` · `Night 3D` · `Satellite` visual tiles + circular `✓` close + `AsyncStorage` persistence), and a bottom-left floating circular Liquid Glass `2D`/`3D` toggle (auto-zooming smoothly so 3D buildings appear immediately, plus an auto-appearing North compass reset pill) anchored via `DetentSheet` `accessoryLeft`. Added SF Symbols to `ChurchDetailActionBar`'s native `More` SwiftUI `<Menu>`, overlapping member avatars on `Members at this church`, Title Case `Profile Details`, `17pt` icons, and singular/plural `1 playlist` grammar.
  - **Google Profile Photo (PFP) Recovery (`workers/ebp-auth-sync/migrations/0020_google_avatar_recovery.sql`, `oauth.js`, `index.js`, `community.js`, `utils/avatarUpload.ts`, `utils/useAvatarPicker.ts`, `context/AuthContext.tsx`, `components/screens/ProfileSubPages.ios.tsx`):** Preserves Google OIDC `picture` URL (`google_avatar_url`) and records explicit removals (`avatar_removed_at`) so future sign-ins never forcibly overwrite removals while exposing `hasGoogleAvatar` and 1-tap `POST /auth/avatar/restore-google` (with `410 google_avatar_expired` handling) in Profile Details and the avatar action menu.
  - **Native SwiftUI Admin Command Center (`components/screens/ModerationScreen.ios.tsx`, `ModerationScreen.tsx`, `workers/ebp-auth-sync/community.js`, `utils/communityApi.ts`):** Added `GET /mod/overview`, upgraded `GET /mod/users` (`q` search + `recent` / `pending_obispo` / `suspended` / `all` filters), `POST /mod/users/:id/verify-email`, and `POST /mod/users/:id/clear-avatar`, powering a pure native SwiftUI `<Form>` Moderation console with pull-to-refresh, 4-tile live KPI strip, 5 tabs (Reports, Churches, Members, Choirs, Live Analytics & Hymn Reactions Dashboard), `SwipeActions`, `ContentUnavailableView`, and 1-tap member moderation menu.
  - **Apple Music iOS 26 Favorites & Playlists Redesign (`components/screens/FavoritesScreen.tsx`, `components/screens/PlaylistDetailScreen.tsx`, `components/AnimatedEqualizer.tsx`, `components/TrackEllipsisMenu.tsx`):** Fixed status-bar title overlap with a pinned floating Liquid Glass top bar, added atmospheric burgundy/parchment top cover wash, compact `156×156` parallax hero cover synced to `hymnCoversStore`, 3-button `Shuffle | ▶ Play | +` cluster, open borderless tracklist with wider crisp non-italic sans-serif titles (tap title = lyrics, tap number/equalizer = play audio), `AnimatedEqualizer` 3-bar live animation, single trailing native SwiftUI `···` menu (`TrackEllipsisMenu`), 2-column visual Playlists cover grid, editorial footer, and matching upgrade on `PlaylistDetailScreen`.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 199/199 Node tests passed (including extended `scripts/test-oauth-security.cjs` covering Google PFP recovery, `410 google_avatar_expired`, `/mod/overview`, `/mod/users` filters, `verify-email`, `clear-avatar`), `test-web-search.js` (761 items) passed, iOS Hermes export clean (`2,640` modules, `7.8 MB` `.hbc`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS Build #43 OTA #3 (`2.2.0-sdk58-1`): Church Detail Action Bar, Single Submit CTA, Mi iglesia Deduplication & Native SwiftUI Amistades / Notificaciones

- **Branch & Source:** `sdk-58` branch (feature commit `4c09d5a`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`a0b1a54b-f50f-4b20-b5f6-04f8fd7be41f`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/a0b1a54b-f50f-4b20-b5f6-04f8fd7be41f)
  - **iOS Update ID:** `01a21455-d535-71f7-b788-f95e3038c9b9`
- **Included Changes:**
  - **Church Detail Sheet (`components/churches/ChurchDetailActionBar.tsx`, `app/churches.tsx`, `utils/churchSchedule.ts`):** Preserved the translucent Liquid Glass `DetentSheet` backdrop; replaced the clipped 2-row 4-button layout (`Mirar alrededo`, `Código Q`, green-on-green `Tu iglesia`) with a full-width primary `Cómo llegar · <time>` pill + balanced 4-tile Liquid Glass row (`Mirar`, `Tu iglesia`/`Mi iglesia`, `QR`, and native iOS `Más` menu with Copy Address, Share, and Admin Edit/Delete); added `Hoy · <time>` / `Próximo: <day> <time>` pill to `HORARIOS DE CULTO`; fixed `"1 miembros visibles"` singular/plural grammar; increased bottom safe-area breathing room.
  - **Add/Edit Church Submit Sheet (`app/churches.tsx`):** Preserved Liquid Glass sheet backdrop; shortened titles so they never truncate (`Nueva iglesia` / `Editar iglesia` / `Revisar iglesia`); removed duplicate bottom `Verificar y publicar` button so the top-right confirmation circle is the single submit CTA; replaced the solid black photo URL input box with a compact `Enlace` toggle revealing a glass-matched URL input on demand.
  - **Mi iglesia (`components/screens/ProfileSubPages.ios.tsx`):** Kept the linked verified church card prominent while collapsing redundant manual inputs behind native SwiftUI `DisclosureGroup` (`Editar ubicación manualmente`), unified all 3 church-visibility toggles under `VISIBILIDAD` with immediate auto-save, and hid the bottom `Guardar` button unless manual text fields have unsaved edits.
  - **Native SwiftUI Amistades & Notificaciones (`components/screens/FriendsScreen.ios.tsx`, `NotificationsScreen.ios.tsx`, `app/my-profile.tsx`, `FriendsPanel.tsx`, `NotificationsPanel.tsx`, `context/LanguageContext.tsx`):** Ported both screens on iOS to native SwiftUI `<Form>` with `ContentUnavailableView` empty states and `SwipeActions`, moved Privacy (4 toggles + note) and Notification Preferences (push status + 3 toggles) into native Liquid Glass `<BottomSheet>`s triggered from top-right `shield` / `slider.horizontal.3` header buttons, hid the noisy green `"Notificaciones activadas"` banner when push is already granted, and aligned Spanish notification copy to `Amistades`.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 199/199 Node tests passed (including new `getNextServiceSummary` tests in `scripts/test-church-sheet.cjs`), `test-web-search.js` (761 items) passed, iOS Hermes export clean (`2,636` modules, `7.7 MB` `.hbc`).

## November 25, 2026 — SDK 58 iOS Build #43 OTA #2 (`2.2.0-sdk58-1`): Longer Hymns Number Scroller & Índice A–Z Glass Carousel Within Safe Clearances

- **Branch & Source:** `sdk-58` branch (feature commit `33c52e0`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`89a7a35a-6b93-4135-a00e-9ea6f051e8d5`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/89a7a35a-6b93-4135-a00e-9ea6f051e8d5)
  - **iOS Update ID:** `01a21436-6714-7182-8815-78be6b846d48`
- **Included Changes (`himnario/app/(tabs)/hymns.tsx`):**
  - **Himnos / Estribillos Number Scroller (`sliderContainer`):** Raised top start from `130pt` → `58pt` (clearing the `46pt` `[↑↓ Número] [Todos] [Más gustados]` filter chips cleanly), extended bottom clearance dynamically using `bottomNavClearance` + active MiniPlayer height (`~+90pt` longer track on iPhone and full-height on iPad), tucked the scroller/pill slimmer along the right edge (`right: 2`, `width: 54`, `minWidth: 50`), and added automatic track re-measurement when MiniPlayer visibility changes.
  - **Índice A–Z Glass Carousel (`alphabetGlassCapsule`):** Raised max capsule height from `400pt` → `580pt`, starting at `scrubberTopClearance = 54` (just below the `52pt` `[Himnos] [Estribillos] [Coritos]` pills) and ending cleanly above the floating bottom tab bar or active MiniPlayer (`~490pt` tall on iPhone, up to `580pt` on iPad), with slightly crisper `11pt` letter legibility.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, `test-web-search.js` (761 hymns & choruses) passed, `git diff --check` clean, iOS Hermes export clean (`2,633` modules, `7.6 MB` `.hbc`).

## November 25, 2026 — SDK 58 iOS Build #43 OTA #1 (`2.2.0-sdk58-1`): Official Sign in with Apple & 4-Color Google Login Buttons + Cloud-Synced Profile Photos (PFP)

- **Branch & Source:** `sdk-58` branch (feature commit `8af1ad4`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.2.0-sdk58-1"` — Build `#43` only):**
  - **Update Group:** [`8aa629c1-508d-4b9c-98f3-b8aee0ce5f4c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/8aa629c1-508d-4b9c-98f3-b8aee0ce5f4c)
  - **iOS Update ID:** `01a2142a-6f24-7c00-a4d2-7cc9b1f2afd5`
- **Live Cloudflare Backend Released First:**
  - **D1 (`ebp-himnario-db`):** `0019_user_avatars.sql` applied remotely (`ALTER TABLE users ADD COLUMN avatar_url TEXT`).
  - **Worker (`ebp-himnario-sync`):** Version **`d5f8cd5b-aefe-43de-b75a-40a3141180c5`** (verified live `/health` `200`, unauthenticated `DELETE /auth/avatar` `401`).
- **Included Changes:**
  - **Official Social-First Apple & Google Login (`components/OAuthButtonsStack.tsx`, `AuthSheetSwiftUI.tsx`, `AuthSheet.tsx`):** Replaced monochrome grey OAuth rows with full-width `50pt`, `14pt` continuous-curve branded buttons placed at the top directly below `Iniciar sesión | Crear cuenta` (via `@expo/ui/swift-ui` `<RNHostView matchContents={{ vertical: true }}>` on iOS 26 and shared on Android/fallback): solid high-contrast Sign in with Apple (`#FFFFFF`/`#000000` dark, `#000000`/`#FFFFFF` light), official 4-color Google "G" SVG button (`#131314`/`#8E918F` dark with crisp white badge, `#FFFFFF`/`#747775` light), zero trailing chevrons, and clean `o con tu correo` / `or with email` hairline divider beneath.
  - **Cloud-Synced Profile Photos (`workers/ebp-auth-sync/oauth.js`, `community.js`, `index.js`, `utils/avatarUpload.ts`, `utils/useAvatarPicker.ts`, `context/AuthContext.tsx`, `components/UserAvatar.tsx`):**
    - Automatic Google OIDC `picture` import on Google sign-in (SSRF-guarded `*.googleusercontent.com` allowlist, magic-byte validation, mirrored to Cloudflare R2 `avatars/<userId>/<uuid>.<ext>` without overwriting existing custom photos).
    - 1-tap `POST /auth/avatar` & `DELETE /auth/avatar` (square `512×512` JPEG upload, `<= 512 KB`, magic-byte check, automatic old-object & account-delete R2 cleanup) accessible from **Mi Perfil** (`MyProfileOverview.ios.tsx`, `ProfileSubPages.ios.tsx`, `app/my-profile.tsx`) for Apple, Google, and Email accounts.
    - Circular `expo-image` `<UserAvatar>` rendered across `HomeHeaderActions.tsx` (top-right Liquid Glass circle), `AuthSheetSwiftUI.tsx`, `AuthSheet.tsx`, `Settings.ios.tsx`, `Settings.legacy.tsx`, `MyProfileOverview.ios.tsx`, `ProfileSubPages.ios.tsx`, `app/my-profile.tsx`, `app/member/[id].tsx`, `FriendsPanel.tsx`, `VerseDiscussionSheet.tsx`, and `app/churches.tsx`.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors across all 21 modified/new files, 198/198 Node tests passed (including extended `scripts/test-oauth-security.cjs` covering Google PFP R2 import, SSRF rejection, `/auth/avatar` upload/delete, and account-delete R2 cleanup) + `test-web-search.js` (761 items), iOS Hermes export clean (`2,633` modules, `7.6 MB` `.hbc`). Physical iPhone + iPad TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS Native Build #43 (`2.2.0`, runtime `2.2.0-sdk58-1`): Full Upgrade Suite (Apple/Google OAuth, Daily Verse Widget, Sort Menus, Sanctuary Brightness, What's New, Tactile/Toast Stack, iPad Polish & Store Review)

- **Branch & Source:** `sdk-58` branch (feature commit `36f86af`, `.easignore` commits `f650c50` & `f0e9260`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS Native Build (`production` profile, `version: "2.2.0"`, `buildNumber: 43`, `runtimeVersion: "2.2.0-sdk58-1"`):**
  - **EAS Build ID:** [`6790dff2-42cc-40fa-a7d4-9e5e99d88894`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/6790dff2-42cc-40fa-a7d4-9e5e99d88894)
  - **Scheduled Auto-Submit ID:** [`c72875c8-fbb0-41a8-9dc8-607c04fe0b20`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/c72875c8-fbb0-41a8-9dc8-607c04fe0b20) (never run manual `eas submit`)
  - **Provisioned Targets:** `com.elbuenpastor` (Profile `ZM5HK4A7JT` — `App Groups` `group.com.elbuenpastor` + `Sign In with Apple`) & `com.elbuenpastor.ExpoWidgetsTarget` (Profile `Z3WL2VAXMT` — `App Groups` `group.com.elbuenpastor`). Archive size: `2.6 MB` (`EAS_NO_VCS=1`).
- **Live Cloudflare Backend Released First:**
  - **D1 (`ebp-himnario-db`):** `0018_oauth_identities.sql` applied remotely (`num_tables: 22`).
  - **Worker (`ebp-himnario-sync`):** Version **`046972c7-11e0-4d1f-8802-a678c13376c7`** (`APPLE_CLIENT_IDS` + `GOOGLE_CLIENT_IDS` bound; live `/health` `200`, `/auth/oauth/google` invalid-token check `401`).
- **Included Changes:**
  - **Sign in with Apple + Google OAuth (`workers/ebp-auth-sync/oauth.js`, `utils/oauthClient.ts`, `AuthContext.tsx`, `AuthSheetSwiftUI.tsx`, `AuthSheet.tsx`):** Web Crypto RS256 JWKS verification, Apple SHA-256 nonce check, verified-email auto-linking, account-delete `oauth_identities` cleanup (`community.js`), native Apple sign-in, and PKCE Google OAuth (`242867050819-vgirqp4m77rrthvhis46kbiajmcg9qce.apps.googleusercontent.com`).
  - **`expo-widgets` "Versículo del Día" Widget (`widgets/DailyVerseWidget.tsx`, `utils/widgetSync.ios.ts`, `plugins/withWidgetContainerBackground.js`):** `systemSmall`, `systemMedium`, `systemLarge` (iPhone & iPad), and Lock Screen `accessoryRectangular` with 7-day midnight timeline sync and cross-free `book.pages` icon.
  - **Native Pull-Down Sort Menus (`components/ListSortMenu.tsx`):** Wired into `hymns.tsx` (Number / A–Z / Audio first), `churches.tsx` (Nearest / A–Z / Region), and `PlaylistDetailScreen.tsx` (Manual / Number / A–Z).
  - **One-Time `WhatsNewSheet` & SwiftUI `numericText` (`components/WhatsNewSheet.tsx`, `data/whatsNewCatalog.ts`, `Settings.ios.tsx`, `Settings.legacy.tsx`, `text-size-sheet.tsx`, `MyProfileOverview.ios.tsx`):** Cross-free bilingual highlights sheet auto-shown once per major release + rolling digit transitions on font size, offline audio counts, brightness `%`, and profile counters.
  - **Sanctuary `expo-brightness` Slider (`utils/sanctuaryBrightness.ts`, `app/text-size-sheet.tsx`, `components/TextSizeSheet.tsx`, `app/hymn/_layout.tsx`):** In-reader brightness slider with automatic system-brightness restoration on reader exit or backgrounding.
  - **Tactile / Keyboard / Toast Stack & Store Review (`pressto`, `react-native-keyboard-controller`, `sonner-native`, `expo-store-review`):** Global `<KeyboardProvider>`, `<PressablesConfig>`, `<Toaster />` (iPad-aware top offset), `TactilePressable`, `utils/toast.ts`, and native in-app `StoreReview.requestReview()` in Settings.
  - **iPad / Tablet Polish:** Added `ipadTopOffset` + centered `maxWidth: 680` tablet column on `PlaylistDetailScreen.tsx`, capped modal widths on `WhatsNewSheet.tsx` & `TextSizeSheet.tsx`, added `systemLarge` widget family, and cleared iPad floating top tab bar for `<Toaster />`.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 13/13 Node test suites passed (including `scripts/test-oauth-security.cjs`), `npx expo config --type introspect` exit `0`, iOS Hermes export passed (`2,629` modules, `8.8 MB` `.hbc`), all 3 `patch-package` patches verified intact. Physical iPhone + iPad TestFlight verification pending once Build `#43` completes.

## November 25, 2026 — SDK 58 iOS OTA #14: Swipeable Unclipped Índice Pills & Exact Oyelo `GenerationReviewView` Login/Account Sheet Match

- **Branch & Source:** `sdk-58` branch (commit `4c72b92`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`46c740a8-0a35-4dce-aff3-3b68b738c173`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/46c740a8-0a35-4dce-aff3-3b68b738c173)
  - **iOS Update ID:** `01a2139b-1031-7f93-ab32-716ad95d0577`
  - **Included Changes:**
    - **Unclipped horizontal-swipeable Índice pills (`app/(tabs)/hymns.tsx`):** Removed `marginLeft: -8` clipping inside `FlatList`, moved list horizontal padding onto rows/headers, and wrapped `[Himnos] [Estribillos] [Coritos]` in a full-width horizontal `<ScrollView horizontal alwaysBounceHorizontal showsHorizontalScrollIndicator={false}>` with `16pt` horizontal padding.
    - **Exact Oyelo `GenerationReviewView.swift` Login/Account sheet alignment (`components/AuthSheetSwiftUI.tsx`):** Added `<ToolbarItem placement="principal">` + `navigationTitle('')` so titles sit dead-center under the grabber bar, switched card containers from stark `#FFFFFF` to Oyelo's soft neutral opaque surface (`#E9E9EE` Light / `#262629` Dark), moved the `Iniciar sesión | Crear cuenta` segmented picker into an opaque card row (eliminating dark sunset bleed-through and the extra gap below it), replaced the oversized bottom burgundy bar with a compact Oyelo-style grouped action row card so all 3 sections fit cleanly inside `.medium` detent, and styled `Cancelar` / `Cerrar` with calm monochrome `primary` ink.
  - **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors on both modified files, `test-web-search.js` (761 items) passed, iOS Hermes export clean (`7.3 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #13: Centered Índice A–Z Carousel, Coritos Índice Pill (27–124), Settings Large-to-Blur Title, Opaque AuthSheet Cards & Share Sheet / Profile Reopen Fix

- **Branch & Source:** `sdk-58` branch (commit `ac194b9`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`5e9bcc8f-2985-4278-85bc-f8bd60604941`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/5e9bcc8f-2985-4278-85bc-f8bd60604941)
  - **iOS Update ID:** `01a2138b-4d77-7f6c-8e7b-cc0d4d0abe47`
  - **Included Changes:**
    - **Centered Índice A–Z glass carousel (`app/(tabs)/hymns.tsx`):** Removed `flex: 1` top-stretching on `alphabetGlassCapsule`, measured `indiceBody` height dynamically, and bounded the capsule height (`<= 400pt`) centered safely above the bottom tab bar and active `MiniPlayer` (re-measuring touch coordinates whenever `MiniPlayer` state changes).
    - **Coritos pill in Índice only (`app/(tabs)/hymns.tsx`, `context/LanguageContext.tsx`):** Added a 3rd capsule pill (`[Himnos] [Estribillos] [Coritos]`) inside Índice splitting `Estribillos` (`1–26`, 26 items) and `Coritos` (`27–124`, 98 items) with bilingual titles while keeping the top `Estribillos` sub-tab untouched (all 124 items together).
    - **Settings big title → blurry compact small title on scroll (`app/(tabs)/settings/_layout.tsx`, `components/screens/Settings.ios.tsx`):** Disabled the empty 44pt UIKit nav-bar dead row (`headerShown: false`), placed a bold `34pt` `Ajustes` title tightly at the top of `<Form>`, and bound `@expo/ui`'s `useScrollGeometryChange` UI-thread worklet to cross-fade in a soft frosted blur bar with small centered `Ajustes` on scroll.
    - **Opaque Auth/Account inner containers (`components/AuthSheetSwiftUI.tsx`):** Preserved the outer frosted Liquid Glass `<BottomSheet>` chrome while applying solid `listRowBackground(isDarkMode ? '#1C1C1E' : '#FFFFFF')` to all grouped content rows (`Isaac V2`, `Sincronizar`, `Acceso rápido`, sign-in inputs, benefits, and session actions).
    - **Share App header overlap & Profile reopen white-screen fix (`app/_layout.tsx`, `app/auth-sheet.tsx`, `components/AuthSheet.tsx`, `components/screens/Settings.ios.tsx`):** Switched `/auth-sheet` (`share-app` / `help`) to a native transparent iOS `formSheet` header bar with `contentInsetAdjustmentBehavior="automatic"` (eliminating `Tarjeta | Código QR` overlap) and routed Settings' `Compartir app` to the same sheet; kept SwiftUI's global `<Host><BottomSheet>` permanently mounted (never returning `null` on `!visible` for `swiftui-sheet`), isolated sub-page unmounts from global `closeAuthSheet()`, and increased the `<` back-to-Account reopen delay to `420ms`.
  - **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors across all 8 modified files, all 11 `scripts/test-*.cjs` suites + `test-web-search.js` (761 items) passed, iOS Hermes export clean (`7.3 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #12: Account Tap Fix, Tight Oyelo Sheet Top Alignment & Major iOS 26 Native SwiftUI Profile/Coros/Ministries/Admin Overhaul

- **Branch & Source:** `sdk-58` branch (commit `e56cced`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`25ad0eb7-ebc9-4150-a2fc-08a4293cb8a3`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/25ad0eb7-ebc9-4150-a2fc-08a4293cb8a3)
  - **iOS Update ID:** `01a21367-c02a-7e33-9114-cf6599411476`
  - **Included Changes:**
    - Fixed tapping the signed-in Account card (and Quick Access rows) inside the SwiftUI native `<BottomSheet>` (`components/AuthSheet.tsx`, `components/AuthSheetSwiftUI.tsx`) with an idempotent post-dismiss navigation fallback timer (`280ms` alongside `onDismiss`, routed via `useRouter()`) plus `contentShape(shapes.rectangle())` full-row hit targets.
    - Tightened Auth & Account sheet top spacing via iOS 26 `listSectionMargins({ edges: 'top', length: 6 })` to match Oyelo's `.medium` sheet layout, kept Sign-In controls reachable at `.medium` detent, and added `lineLimit(1)` + `truncationMode('tail')` so long emails stay on one line.
    - Switched `/my-profile` and `/my-profile/[section]` (`app/_layout.tsx`, `app/my-profile.tsx`) to compact transparent headers with soft progressive scroll-under blur; upgraded `MyProfileOverview.ios.tsx` with a compact Avatar + Name + Obispo seal + single-line email hero card and a dedicated **Administration / Administración** section for Admin access.
    - Built native iOS 26 SwiftUI `<Form>` sub-pages (`components/screens/ProfileSubPages.ios.tsx`, `ProfileSubPages.tsx`) for **Ministry** (3 inset-grouped sections), **Choir** (with full Admin inline Edit/Delete/Add & instant publish preserved), **My Church** (verified map card, native Liquid Glass Country menu `<Picker>`, `<Toggle>`, prominent capsule Save), **Account Details**, and **Blocked Users**.
    - Upgraded **Friends** (`FriendsPanel.tsx`: `glassTrack` Liquid Glass segmented control, continuous `20pt` cards, Sacred Ink Dark/Light switch tints), **Notifications** (`NotificationsPanel.tsx`), and **Admin Moderation** (`CommunityModeration.tsx`: live pending summary strip, native SwiftUI chromatic Liquid Glass 4-segment `<Picker>`, continuous grouped cards, Sacred Ink/destructive pills, preserving 100% of Reports, Churches + 10-photo R2 manager, Members/Obispo verification, Choirs, and Pinned Choir Repertoire controls).
  - **Verification:** `tsc --noEmit` 0 errors, ESLint on all 11 touched/created files 0 errors, all 11 `scripts/test-*.cjs` suites + `test-web-search.js` (761 items) passed, `git diff --check` clean, iOS Hermes export clean (`7.3 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #11: Oyelo Native SwiftUI `<BottomSheet>` Glass, Settings Compact Soft Scroll Blur & Larger Preview Title, Sign-In UI Polish & Scrolling Índice Pills

- **Branch & Source:** `sdk-58` branch (commit `f4d687c`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`3ec1e78f-2717-4327-9bb5-d7a53a963b4e`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/3ec1e78f-2717-4327-9bb5-d7a53a963b4e)
  - **iOS Update ID:** `01a21351-66a1-78f6-be9c-a5f6f11d583b`
  - **Included Changes:**
    - Upgraded iOS Auth & Account sheet (`components/AuthSheetSwiftUI.tsx`, `components/AuthSheet.tsx`, `app/_layout.tsx`, `app/auth-sheet.tsx`) to present via SwiftUI's native `<BottomSheet>` (`.presentationDetents([.medium, .large])`, `.presentationDragIndicator(.visible)`, `preferredColorScheme`) so iOS 26 renders Oyelo's genuine translucent frosted Liquid Glass sheet and frosted `<Form>` wells in Light Mode at `.medium` detent, smoothly morphing into luminous cards at `.large`. Routed `Share App` and `Help` seamlessly to `/auth-sheet?page=share-app` / `/auth-sheet?page=help` with back returning to the Auth sheet.
    - Redesigned the Sign-In form (`AuthSheetSwiftUI.tsx`, `LanguageContext.tsx`): floated the chromatic Liquid Glass `Sign In | Create Account` segmented pill cleanly on glass (`listRowBackground('clear')`, zero insets), added leading SF Symbols (`person`, `envelope`, `lock`) on credential fields, replaced the bare `Continue` row with a dedicated full-width prominent Sacred Ink capsule CTA + centered `Forgot password?` button, added a compact 3-row **With an account / Con tu cuenta** benefits strip (`icloud`, `person.2`, `building.columns` — zero crosses), and added a **Quick Access / Acceso rápido** header above app shortcuts.
    - Removed Settings top dead space (`app/(tabs)/settings/_layout.tsx`: compact transparent inline header with `headerLargeTitle: false`, `headerTransparent: true`, `headerShadowVisible: false`, `scrollEdgeEffects: { top: 'soft', bottom: 'soft' }`) and added `listSectionSpacing('compact')` + `scrollEdgeEffectStyle('soft', 'all')` on `<Form>` in `components/screens/Settings.ios.tsx` for Oyelo's progressive soft scroll-under blur.
    - Enlarged the Settings live font preview red/burgundy serif title (`¡Cuán Grande es Él!` / `How Great Thou Art!`) from fixed `18pt` to `Math.min(38, Math.max(28, Math.round(currentPx * 1.45)))`.
    - Moved Índice `Hymns | Choruses` pills (`app/(tabs)/hymns.tsx`) into `<FlatList ListHeaderComponent={indiceToggleHeader}>` so they scroll away smoothly while staying level with the `Himnos` category chips at rest (`paddingTop: 8`, `x = 16`, `indexLayouts` initial offset `52px`).
  - **Verification:** `tsc --noEmit` 0 errors, ESLint on all 8 touched files 0 errors, all 11 `scripts/test-*.cjs` suites + `test-web-search.js` (761 items) passed, `git diff --check` clean, iOS Hermes export clean (`7.2 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #10: Native SwiftUI Chromatic Liquid Glass Segmented Picker on Maps (`map.fill | list.bullet`)

- **Branch & Source:** `sdk-58` branch (commit `8f59624`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`8a06a50a-bb43-413b-83c3-078b584ff805`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/8a06a50a-bb43-413b-83c3-078b584ff805)
  - **iOS Update ID:** `01a2133e-47b4-7090-b52d-03be7a088211`
  - **Included Changes:**
    - Replaced the iOS Maps `Mapa | Lista` switcher (`himnario/app/churches.tsx`) with a compact (`118×40`) native SwiftUI `<Host><Picker>` (`pickerStyle('segmented')`, `controlSize('large')`, interactive `glassEffect` capsule, Sacred Ink `seedColor={theme.primary}`) rendering SF Symbols `map.fill` and `list.bullet` with bilingual accessibility labels (`t.profileMap` / `t.churchList`) for authentic Apple iOS 26 chromatic refractive Liquid Glass swipe-bubble behavior.
    - Kept `LiquidGlassSegmented` fallback for pre-SwiftUI iOS versions and left Favorites (count badges) and Android untouched.
  - **Verification:** `tsc --noEmit` 0 errors, ESLint on `app/churches.tsx` 0 errors, all 11 `scripts/test-*.cjs` suites + `test-web-search.js` (761 items) passed, iOS Hermes export clean (`7.2 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #9: Maps Liquid Glass Swipe Bubble + Icons, Classic Índice + Leveled Pills, Apple Music Playlist Tab Bar + EBP Cover Art, Sacred Ink Palette & Split Reader Bar

- **Branch & Source:** `sdk-58` branch (commit `7990c2f`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`47062829-2b76-4500-8441-7511f2c3ec92`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/47062829-2b76-4500-8441-7511f2c3ec92)
  - **iOS Update ID:** `01a21327-c116-7d85-8800-9a27d1028ad4`
  - **Included Changes:**
    - Upgraded Maps `Mapa | Lista` segmented control (`components/LiquidGlassSegmented.tsx`, `app/churches.tsx`) with a genuine outer `GlassSurface` capsule (`glassTrack`), interactive refractive swipe-bubble magnification (`scaleX: 1.1`, `scaleY: 1.22`, `glassEffectStyle: 'clear'` while dragging with edge rubber-band + haptics), and restored classic `map.fill` / `list.bullet` icons.
    - Leveled the Índice `Himnos | Estribillos` pills directly with the category chips (`paddingTop: 8`, `paddingHorizontal: 16`, `height: 38`) and polished the classic printed-hymnal Índice rows (`--A--` bold serif headers, `19pt` Newsreader titles, inline `offline-pin`, explicit `height: 1` baseline dotted leaders, bold `tabular-nums` serif numbers, synced `indexLayouts`) in `app/(tabs)/hymns.tsx`.
    - Converted Favorites into a nested tab `<Stack>` (`app/(tabs)/favorites/{_layout.tsx, index.tsx, playlist/[id].tsx}` backed by `components/screens/FavoritesScreen.tsx` & `PlaylistDetailScreen.tsx`, keeping `app/playlist/[id].tsx` as fallback) so the iOS 26 Liquid Glass bottom tab bar & docked `MiniPlayer` stay visible inside Playlists like Apple Music while preserving `Link.AppleZoom`.
    - Replaced generic playlist gradient/music-note placeholders with official `EBP_HYMN_COVER.png` artwork on both Playlist thumbnails and Playlist Detail hero cards.
    - Aligned Sacred Ink Light Mode (`#6e1619` dark red) & Dark Mode (`#fdf9f2` warm white + `#010101` ink) across Settings SF Symbols & 5-Star Rate My App card (`Settings.ios.tsx`), My Profile SF Symbols (`MyProfileOverview.ios.tsx`), Auth sheet (`AuthSheetSwiftUI.tsx`, `AuthSheet.tsx`), Maps Pin Picker/Submit (`churches.tsx`), and Church QR (`ChurchQrSheet.tsx`).
    - Upgraded the iOS Hymn Reader bottom bar (`app/hymn/[id].tsx`, `components/TextSizeSheet.tsx`) to Option A — Apple Books–style split Liquid Glass `<GlassGroup>` (frosted `Texto | Claro/Oscuro` capsule with SF Symbols + detached prominent circular Play button + bottom gradient scrim).
  - **Verification:** `tsc --noEmit` 0 errors, ESLint on all 16 touched/created files 0 errors, all 11 `scripts/test-*.cjs` suites + `test-web-search.js` (761 items) passed, iOS Hermes export clean (`7.2 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #8: Fix Row Layout & Single-Tap Close, Flush Reader Dock, Oyelo SwiftUI Auth Sheet & Maps Liquid Glass

- **Branch & Source:** `sdk-58` branch (commit `b1067b6`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`03f8b07c-5b27-4d04-af7c-f28ec15cc8b1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/03f8b07c-5b27-4d04-af7c-f28ec15cc8b1)
  - **iOS Update ID:** `01a2130c-b4a9-763e-a365-558d22126418`
  - **Included Changes:**
    - Fixed production vertical row stacking in Favorites, Playlists, and Índice by using a plain-object `<Pressable>` wrapper around `<View style={...}>` inside Expo Router's `<Link.Trigger>` (`components/HymnRowLink.tsx`, `app/(tabs)/favorites.tsx`), and added a 450ms tap debounce guard.
    - Fixed single-tap `×` close in `app/hymn/[id].tsx` by popping the entire nested `hymn` stack (and any stacked `hymn` entries) in one tap.
    - Exposed live measured `miniPlayerHeight` via `NowPlayingContext.tsx` / `app/_layout.tsx` and anchored both `TextSizeSheet.tsx` and prev/next page number buttons (`< N` / `N >`) flush directly above `MiniPlayer` (or directly above the bottom control bar when hidden).
    - Upgraded `/auth-sheet` on iOS to native SwiftUI `<NavigationStack>` + `<Form>` (`components/AuthSheetSwiftUI.tsx`, `components/AuthSheet.tsx`, `app/_layout.tsx` with `headerShown: false`, `sheetAllowedDetents: [0.68, 1.0]`, `listSectionSpacing('compact')`, `scrollEdgeEffectStyle('soft', 'all')`, `Cancelar`/`Cerrar` cancellation pills, and prominent circular burgundy `key.fill` button).
    - Upgraded all Churches Maps pop-ups & icons (`app/churches.tsx`, `components/ChurchQrSheet.tsx`) to genuine iOS 26 Liquid Glass (translucent inset cards, `DetentSheet` header `×` circles, Admin Pending chips, Look Around / My Church / QR action buttons, Drop-a-Pin confirmation card, Submit/Edit Church sheet with `Cancelar` pill, Fullscreen Photo `Done` pill, QR Camera Scanner `Close` & hint pills, and floating Liquid Glass `ChurchQrSheet`).
  - **Verification:** `tsc --noEmit` 0 errors, ESLint on all 10 touched files 0 errors, all 11 `scripts/test-*.cjs` suites + `test-web-search.js` (761 items) passed, iOS Hermes export clean (`7.2 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #7: Apple Fluid Zoom (`Link.AppleZoom`) on Playlists + Long-Press `Link.Preview` & `Link.Menu` on Hymn Rows

- **Branch & Source:** `sdk-58` branch (commit `006b8e7`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`374dd6a9-cf0e-4eb5-af64-97ebac08939d`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/374dd6a9-cf0e-4eb5-af64-97ebac08939d)
  - **iOS Update ID:** `01a212ea-087f-7eaf-8805-12ec37c80156`
  - **Included Changes:**
    - Added reusable `HymnRowLink` (`himnario/components/HymnRowLink.tsx`) wrapping iOS hymn rows across `home.tsx` (*Himnos Recientes*), `hymns.tsx` (*Himnos*, *Estribillos*, *Índice*, and Search results), `favorites.tsx` (*Mis Favoritos*), and `playlist/[id].tsx` with lazy live `<Link.Preview />` + native Liquid Glass `<Link.Menu>` (*Play*, *Save/Remove Favorite*, 1-tap *Add to playlist…* `isOn` checkmark submenu, *Share hymn*, and destructive *Remove from playlist*). Android/Web keep plain `TouchableOpacity` rows.
    - Guarded `addRecent` in `himnario/app/hymn/[id].tsx` with `useIsFocused()` so peeking via long-press `<Link.Preview />` never pollutes *Himnos Recientes* unless opened.
    - Added Apple Fluid Zoom (`Link.AppleZoom` → `Link.AppleZoomTarget`) from Playlist cards in `favorites.tsx` into the centered Hero Artwork on `playlist/[id].tsx`, plus long-press `<Link.Menu>` (*Play*, *Shuffle*, *Delete Playlist*).
    - Added bilingual context-menu strings (`contextSaveFavorite`, `contextRemoveFavorite`, `contextRemoveFromPlaylist`) in `LanguageContext.tsx`.
  - **Verification:** `tsc --noEmit` 0 errors, ESLint on all 7 touched files 0 errors, all 11 `scripts/test-*.cjs` suites + `test-web-search.js` (761 items) passed, iOS Hermes export clean (`7.2 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #6: Native iOS 26 Liquid Glass `formSheet` Auth & Account Sheet

- **Branch & Source:** `sdk-58` branch (commit `1ec5ffe`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`77864022-1897-465b-9778-ddc206e1f527`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/77864022-1897-465b-9778-ddc206e1f527)
  - **iOS Update ID:** `01a212cf-901a-7c8b-a4e1-6c7f0f3fd9c3`
  - **Included Changes:**
    - Migrated the entire iOS top-right Auth & Account sheet (both signed-out Login/Register/Recovery and signed-in Account & sub-pages) from a custom React Native `<Modal>` to a native iOS 26 Liquid Glass Expo Router `formSheet` route (`himnario/app/auth-sheet.tsx`, registered in `himnario/app/_layout.tsx` with `sheetGrabberVisible: true`, `sheetAllowedDetents: [0.72, 1.0]`, `headerTransparent: true`, `scrollEdgeEffects: { top: 'soft', bottom: 'soft' }`, and transparent `contentStyle`). Android/Web keep the existing `<Modal>` `AuthSheet`.
    - Added an edge-triggered `authSheetRequestId` in `himnario/context/AuthContext.tsx` so all existing `openAuthSheet()` / `openAuthSheetToPage()` call sites present `/auth-sheet` on iOS cleanly without swipe-dismiss bounce-back.
    - Added Oyelo-inspired native `Stack.Toolbar` header buttons (left frosted Liquid Glass `Cancelar` pill when signed out / `chevron.left` on sub-pages; right prominent circular Sacred Ink burgundy Liquid Glass action button `#6e1619` light / `#9E2A32` dark with `key.fill` / `person.badge.plus` / `paperplane.fill` when signed out, and native `xmark` when signed in).
    - Replaced opaque card surfaces with translucent Liquid Glass inset-grouped cards (`borderRadius: 22`, `borderCurve: 'continuous'`), grouped `AnimatedField` inputs with hairline dividers, and a Sacred Ink burgundy capsule submit CTA.
  - **Verification:** `tsc --noEmit` 0 errors, `npx expo lint` + ESLint on all touched files 0 errors, all 11 `scripts/test-*.cjs` suites + `test-web-search.js` (761 items) passed, `git diff --check` clean, iOS Hermes export clean (`7.2 MB`, 129 assets). Physical iPhone TestFlight verification pending.

## November 25, 2026 — SDK 58 iOS OTA #5: No Tab Minimize, Classic Controls, Glass Map Sheet, Favorites Capsule, Burgundy Stars & Liquid Glass Login

- **Branch & Source:** `sdk-58` branch (commit `5a90281`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`4ecb18c5-425b-4727-8a04-c416dca28758`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/4ecb18c5-425b-4727-8a04-c416dca28758)
  - **iOS Update ID:** `01a212b8-8c7c-734b-b6ef-564abad92c97`
  - **Included Changes:**
    - Disabled 4 → 1 Liquid Glass bottom tab bar collapse on scroll across all tabs (`minimizeBehavior="never"` in `app/(tabs)/_layout.tsx`).
    - Restored classic underline sub-tabs (`Himnos | Estribillos | Índice`) on iOS in `app/(tabs)/hymns.tsx` and restored the floating Liquid Glass `TextSizeSheet` popover in `app/hymn/[id].tsx`.
    - Restored genuine translucent Liquid Glass background (removed `stableBackdrop`) and floating top `SheetGrabber` pill (`grabberPlacement="floating"`) on the Churches map `DetentSheet` (`app/churches.tsx`).
    - Combined the Favorites / Playlists header action buttons into one connected Liquid Glass capsule with Search (`🔍`) on the far left (`app/(tabs)/favorites.tsx`), and removed the SwiftUI `Picker(.segmented)` override in `LiquidGlassSegmented.tsx` to restore the custom sliding pill with count badges.
    - Redesigned the iOS Settings 5-star review card with Sacred Ink burgundy stars (`#6e1619` light / `#D14D56` dark) and burgundy capsule CTA (`components/screens/Settings.ios.tsx`).
    - Upgraded the signed-out Login / Register / Recovery sheet (`components/AuthSheet.tsx`) to genuine iOS 26 Liquid Glass with translucent inset cards, left Liquid Glass `Cancelar` capsule, dynamic title, and top-right circular burgundy submit button (`key.fill` / `person.badge.plus` / `paperplane.fill`).
  - **Verification:** `tsc --noEmit` 0 errors, `npx expo lint` 0 errors, all 11 `scripts/test-*.cjs` Node suites + `test-web-search.js` (761 items) passed, `git diff --check` clean, iOS Hermes export clean (`7.2 MB`, 129 assets, 0 bundled Apple fonts). Physical iPhone TestFlight verification pending.
  - **Also built reusable simulator dev client (for Expo Simulators cloud testing):** `ab730373-e05a-40aa-ad4e-71b99553354b` (`ios-simulator`, `2.1.0-sdk58-2`).

## November 24, 2026 — SDK 58 iOS OTA: Dark Mode Toggle Sacred Ink Tint

- **Branch & Source:** `sdk-58` branch (commit `aff8654`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`4df30934-e6b0-4217-be0f-7bea42337fe0`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/4df30934-e6b0-4217-be0f-7bea42337fe0)
  - **iOS Update ID:** `01a2110f-da6a-7630-9e4e-d23f9c1816b5`
  - **Included Change:** Updated the Settings Dark Mode `<Toggle>` tint (`components/screens/Settings.ios.tsx`) from system green to Sacred Ink theme tint (`#525252` in Dark Mode, `#6e1619` in Light Mode), matching `theme.js` and `Settings.legacy.tsx`.
  - **Verification:** `tsc --noEmit` 0 errors, `git diff --check` clean, `npx expo lint` 0 errors, iOS OTA export clean.

## November 24, 2026 — SDK 58 iOS OTA: Original Hymn Reader & Hymns Search Bar Restored + Dark Mode Toggle Switch

- **Branch & Source:** `sdk-58` branch (commit `8402ec7`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`6b1a8c22-8cb7-49c1-ad6e-ccd2f7b21aa0`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/6b1a8c22-8cb7-49c1-ad6e-ccd2f7b21aa0)
  - **iOS Update ID:** `01a21108-522c-77df-a08a-7f1d065d98f7`
  - **Included Changes:**
    - Restored original Hymn Reader top bar and prev/next buttons (`app/hymn/[id].tsx`), original Hymns search bar (`app/(tabs)/hymns.tsx`), and original non-glass controls on `MusicPlayer.tsx`, `MiniPlayer.tsx`, `ProjectorModal.tsx`, and Churches sheets/overlays (`app/churches.tsx`), keeping SDK 58 Liquid Glass upgrades strictly on existing Liquid Glass controls (`GlassSurface.tsx`, `HomeHeaderActions.tsx`, `favorites.tsx`, Churches top bar, `VerseCard.tsx`, `VerseDiscussionSheet.tsx`, `ActionToast.tsx`, `LiquidGlassSegmented.tsx`).
    - Replaced the Settings Appearance dropdown picker (`components/screens/Settings.ios.tsx`) with a native iOS 26 SwiftUI `<Toggle>` switch (`Modo Oscuro` / `Dark Mode`, monochrome SF Symbol, iOS green `#34C759` tint).
  - **Verification:** `tsc --noEmit` 0 errors, `git diff --check` clean, all Node test suites passed, `npx expo lint` 0 errors, iOS & Android Hermes exports clean.

## November 24, 2026 — SDK 58 iOS OTA: True iOS 26/27 Liquid Glass Icons & `GlassGroup` Containers

- **Branch & Source:** `sdk-58` branch (commit `2dd989c`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`85d0b1c5-122e-4b16-ba53-0c95a01bac8f`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/85d0b1c5-122e-4b16-ba53-0c95a01bac8f)
  - **iOS Update ID:** `01a210f5-6e25-7ce2-8e81-821c097c9814`
  - **Included Fixes:**
    - **`GlassSurface` & `GlassGroup` (`components/GlassSurface.tsx`):** Removed SDK 54 focus/AppState forced-remount `key` hack (handled natively by `expo-glass-effect@58`), added automatic iOS 26 style sanitization (stripping `overflow: 'hidden'`, synthetic borders, and opaque backgrounds while setting `borderCurve: 'continuous'`), forwarded `tintColor`, and exported `GlassGroup` (`UIGlassContainerEffect`).
    - **Grouped Glass Icon Bars & Capsules:** Wrapped paired/grouped icon bars in `<GlassGroup>` across Churches top bar (`app/churches.tsx`), Hymn Reader top-right actions (`app/hymn/[id].tsx`), Favorites search takeover & hero actions (`app/(tabs)/favorites.tsx`), and Verse Discussion sheet (`components/VerseDiscussionSheet.tsx`); removed stale remount keys in `HomeHeaderActions.tsx` and `favorites.tsx`.
    - **Upgraded Interactive Glass Icons & SF Symbols:** Converted remaining flat iOS icons/pills to interactive Liquid Glass + SF Symbols across Hymns search bar & A–Z scrubber (`app/(tabs)/hymns.tsx`), Hymn Reader close/nav/floating pill (`app/hymn/[id].tsx`), MusicPlayer top `✕`/`⌄` & tinted Lyrics pill (`components/MusicPlayer.tsx`), MiniPlayer controls (`components/MiniPlayer.tsx`), Projector exit/reveal/toolbar (`components/ProjectorModal.tsx`), Churches sheet `✕`, photo viewer **Done**, and QR scanner **Close** (`app/churches.tsx`), VerseCard dark-art adaptive glass (`components/VerseCard.tsx`), and `ActionToast.tsx`.
  - **Verification:** `tsc --noEmit` 0 errors, all Node test suites passed, `git diff --check` clean, `npx expo lint` 0 errors (223 warnings), iOS & Android Hermes exports clean. Physical iPhone TestFlight verification pending.

## November 24, 2026 — SDK 58 iOS OTA Polish (Fabric church pins, Settings scroll header, Light-Mode status bar, classic gold 5-star rating)

- **Branch & Source:** `sdk-58` branch (commit `cffa278`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5`).
- **iOS OTA (`production` channel/branch, `runtimeVersion: "2.1.0-sdk58-2"` — Build `#39` only):**
  - **Update Group:** [`55086d4d-cb76-46c1-8ad1-cdcf6f7bc46c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/55086d4d-cb76-46c1-8ad1-cdcf6f7bc46c)
  - **iOS Update ID:** `01a210b7-873e-73ff-9f18-79ee64be588a`
  - **Included Fixes:**
    - **Churches Map Pins & UI (`app/churches.tsx`, `components/DetentSheet.tsx`):** Replaced `<Marker image={...}>` (invisible under RN `0.88.1` Bridgeless Fabric where `[RCTBridge currentBridge]` is nil) with a Fabric-safe explicit-sized `<ChurchPinMarker>` child `<Image>`, added initial camera framing for nearest church + user dot, added top status-bar gradient scrim, frosted `DetentSheet` backing in both List & Detail modes, inside sheet grabber, half-sheet default when `<= 3` churches, and iOS `LiquidGlassSegmented` for `Mapa | Lista`.
    - **Settings Scroll Header & Tab-Bar Minimization (`Settings.ios.tsx`, `app/(tabs)/settings/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/my-profile.tsx`):** Removed outer wrapper `<View>` / `<KeyboardAvoidingView>` around `<Host><Form>`, enabled `headerLargeTitleEnabled: true` + iOS 26 system background + `headerUserInterfaceStyle` + adaptive black/white titles + monochrome primary row ink + consistent sentence-case section titles + centered signature footer.
    - **App-Wide Light-Mode Status Bar (`app/_layout.tsx`, `app/(tabs)/settings/_layout.tsx`, `app/hymn/_layout.tsx`):** Added `statusBarStyle` to native `<Stack>` `screenOptions` so status bar clock/battery stay dark in Light Mode even when the iPhone is in System Dark Mode.
    - **Interactive Classic iOS Gold 5-Star Rating (`Settings.ios.tsx`, `LanguageContext.tsx`):** Replaced the `¿Disfrutas la app?` disclosure button with an interactive warm-gold 5-star SwiftUI card (tapping 4–5 stars prompts App Store review; 1–3 stars prompts direct feedback) plus a dedicated feedback row in Support.
  - **Verification:** `tsc --noEmit` 0 errors, `196/196` Node tests + `761` search checks passed, `npx expo lint` 0 errors (0 new warnings), `git diff --check` clean, iOS & Android Hermes exports clean. Physical iPhone TestFlight verification pending.

## November 24, 2026 — iOS 26 Native Liquid Glass & `@expo/ui` TestFlight Build #39 (`sdk-58` branch, `runtimeVersion: "2.1.0-sdk58-2"`)

- **Branch & Source:** `sdk-58` branch (commit `143b1d3`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5` until TestFlight sign-off).
- **iOS `production`, Build #39 (`2.1.0 (39)`) — FINISHED on Xcode 27.1 and auto-submitted to App Store Connect / TestFlight:**
  - **EAS Build:** [`85ea3bf4-1464-450a-8ac3-a4214dc4902a`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/85ea3bf4-1464-450a-8ac3-a4214dc4902a)
  - **IPA Artifact:** `https://expo.dev/artifacts/eas/MPDftzkr0l96M9dvFgdw2JylR_JULY1UEMHn1sPxX5k.ipa`
  - **Auto-Submission:** [`2ff03642-7c40-4f72-84fc-fa202635d082`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/2ff03642-7c40-4f72-84fc-fa202635d082) *(do **not** run manual `eas submit`)*
  - **Native Changes:** Added `@expo/ui@~58.0.29` (SwiftUI native bridge `ExpoUI`) and bumped `runtimeVersion` from `2.1.0-sdk58-1` to `2.1.0-sdk58-2`. All 3 patches re-applied cleanly (`@react-native-menu+menu+2.0.0.patch`, `react-native+0.88.1.patch`, `react-native-track-player+4.1.2.patch`).
  - **Included UI (iOS 26 Native Liquid Glass Polish Pass, Oyelo & Inkigo patterns):**
    - Guarded SwiftUI helper `himnario/utils/expoSwiftUI.ts` (Android/Web/Node-safe).
    - System / Light / Dark appearance mode in `ThemeContext.tsx` (`Appearance.setColorScheme('auto')` for system) + 19 new `es`/`en` strings in `LanguageContext.tsx`.
    - Oyelo-style native SwiftUI Settings (`components/screens/Settings.ios.tsx` + `app/(tabs)/settings/_layout.tsx` & `index.tsx` with `headerLargeTitle: true`, monochrome SF Symbols, hover-popover `Picker`s for Appearance & Languages, live serif font preview + native `Slider`, offline audio controls, Inkigo `DisclosureGroup`, and Share & About; legacy Settings preserved for Android/Web in `Settings.legacy.tsx`).
    - Inkigo-style native SwiftUI Profile (`components/screens/MyProfileOverview.ios.tsx` + transparent native large-title stack in `app/my-profile.tsx` & `app/_layout.tsx`, pull-to-refresh, `LabeledContent` rows, `churchDisplayName()`/`choirDisplayName()` rows, Sign Out, Danger Zone).
    - `NativeTabs` `minimizeBehavior="onScrollDown"` in `app/(tabs)/_layout.tsx` (collapsing tab bar on scroll across all 4 tabs).
    - Native SwiftUI `Picker(.segmented)` Liquid Glass lens bubble in `LiquidGlassSegmented.tsx` (adopted on iOS in `hymns.tsx`, `AuthSheet.tsx`, `AppShareSheet.tsx`, plus existing `favorites.tsx`, `FriendsPanel.tsx`, `member/[id].tsx`).
    - Translucent iOS 26 Liquid Glass `formSheet` routes `app/text-size-sheet.tsx` (from `app/hymn/[id].tsx`) and `app/about-sheet.tsx` (from `Settings.ios.tsx`).
  - **Verification:** `tsc --noEmit` 0 errors, `196/196` Node tests + `761` search checks passed, `npx expo lint` 0 errors (0 warnings in new files), iOS (`8.3 MB`) & Android (`8.5 MB`) Hermes exports clean. Physical iPhone TestFlight verification and matching Android `2.1.0-sdk58-2` rebuild remain.

## November 24, 2026 — Expo SDK 58 / Xcode 27.1 iOS TestFlight Build #38 (`sdk-58` branch, `runtimeVersion: "2.1.0-sdk58-1"`)

- **Branch & Source:** `sdk-58` branch (commit `825db8d`; `main` and `app-web-parity` remain on SDK 54 / `2.0.0-release-5` until TestFlight sign-off).
- **iOS `production`, Build #38 (`2.1.0 (38)`) — FINISHED on Xcode 27.1 and auto-submitted to App Store Connect / TestFlight:**
  - **EAS Build:** [`4ce09aa6-912c-4a24-ad8f-0d3ea3cceb2f`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/4ce09aa6-912c-4a24-ad8f-0d3ea3cceb2f)
  - **Build Image:** `macos-tahoe-26.6-xcode-27.1-sdk-58` (**Xcode 27.1 / `27A9275`**, `iPhoneOS27.1.sdk`)
  - **IPA Artifact:** `https://expo.dev/artifacts/eas/tQT9Ly5nF2J_ASLMnBFP-LccfIXMzlf42XiHqVPoOG4.ipa`
  - **Auto-Submission:** [`5d21d55f-83d0-44b2-af8b-28c2f5b3a4be`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/5d21d55f-83d0-44b2-af8b-28c2f5b3a4be) *(do **not** run manual `eas submit`)*
  - **Prior failed SDK 58 attempts on `sdk-58`:** Build `#36` (`15fc7322`, stopped in `npm ci` due to unused `sharp` devDependency compiling against VM `libvips`, fixed in `922407d`) and Build `#37` (`929e2271`, stopped on `@react-native-menu/menu` `#import "RCTBridge.h"`, fixed in `825db8d` with `patches/@react-native-menu+menu+2.0.0.patch`).
  - **Stack:** Expo SDK 58 (`expo@^58.0.26`), React Native `0.88.1`, React `19.3.0`, Reanimated `4.7.1`, Gesture Handler `~3.3.0`, `react-native-screens@~4.30.1`, `expo-router/native-tabs` (stable), UIKit `SceneDelegate` lifecycle, `AppleLookAround` Swift module, `react-native-track-player@4.1.2` (compiled cleanly on Xcode 27.1).
  - **Active patches (3):** `@react-native-menu+menu+2.0.0.patch`, `react-native+0.88.1.patch`, `react-native-track-player+4.1.2.patch` (`react-native-screens+4.16.0.patch` retired after upstream `4.30.1` tabs rewrite).
  - **Verification:** `tsc --noEmit` 0 errors, `196/196` Node tests + `761` search checks passed, `expo lint` 0 errors, iOS (`8.1 MB`) & Android (`8.2 MB`) Hermes exports clean, `expo-doctor` 19/20 (expected directory metadata for `react-native-track-player` & local `apple-look-around`). Physical iPhone TestFlight checklist and Android `2.1.0-sdk58-1` rebuild pending.

## November 24, 2026 — Swipe-down Home doctrine sheet & editorial cards (released)

Source `b3581eb`. iOS production OTA group [3a5900b7-2500-454a-94a1-f4b5dffd1c8f](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/3a5900b7-2500-454a-94a1-f4b5dffd1c8f), iOS update `01a20ede-44ad-7b54-af63-cbfd1fdf7d81`, runtime `2.0.0-release-5` for Build #34. Upgraded the Home **Nombre, Lema, Fundamento y Finalidad** modal in `himnario/app/(tabs)/home.tsx` to a Glorify-style swipe-down Reanimated bottom sheet (draggable from backdrop, floating grabber, or sticky header), redesigned its content into a Scripture callout card + 4 structured icon-badged editorial cards with a Liquid Glass `X` button, and localized Home Recently Viewed hymn titles when App Language is English. TypeScript (`tsc --noEmit`), `expo lint` (0 errors, 0 warnings in `home.tsx`), `git diff --check`, and iOS Hermes export passed. Physical iOS swipe verification pending.

## November 24, 2026 — Profile navigation and sign-out (released)

Source `8ed9f84`. iOS production OTA group [7c22b4d8-75cd-4d1c-9cb0-0ff211130233](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/7c22b4d8-75cd-4d1c-9cb0-0ff211130233), iOS update `01a20ed7-e20b-79a0-82a6-4e60f1dcdbc1`, runtime `2.0.0-release-5` for Build #34. Profile sections use native stack entries. Member browsing replaces the current member, tapping oneself returns to the overview, and returning from a verse author reopens the discussion. Sign-out closes the account sheet and clears profile history. TypeScript, 196 tests, search checks and iOS export passed. Physical iOS swipe, notification and offline sign-out checks pending.

## November 24, 2026 — Glorify backdrop swipe, full member profiles + offline cache, Liquid Glass Favorites/Playlists, swipeable MusicPlayer artwork, and full Admin coro controls

- **Source:** commit `1787731`, pushed to both `main` and `app-web-parity` before publication. App version remains `2.0.0`; no native code, dependencies, or runtime version changed.
- **D1:** applied `workers/ebp-auth-sync/migrations/0017_friends_list_visibility.sql` to production `ebp-himnario-db` (`ed683396-bfd7-43ff-b69e-f82cf4621c55`, bookmark `0000015a-00000006-0000512d-e2885f3d668b49d0447b6be99b57b7b6`). Adds `show_friends_list INTEGER NOT NULL DEFAULT 1`.
- **Worker:** deployed `ebp-himnario-sync` version `e8b6bbc6-06ef-4c9a-bf97-b84bf4e08eec`. Adds `GET /users/:id/friends` (signed-in members see friend count & names unless opted out, excluding blocked/suspended users), `showFriendsList` in `PUT /auth/profile`, and unlocks Admin edit/delete for all approved coros (including built-ins).
- **Pages:** deployed [Pages `60dba153`](https://60dba153.ebp-himnario.pages.dev) to `ebp-himnario`, updating `docs/privacy.html` (ES & EN) for visible friend lists and the opt-out switch.
- **iOS OTA (latest):** published [group `90ef7b68-c3fb-496d-9d81-07e935286dd7`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/90ef7b68-c3fb-496d-9d81-07e935286dd7), iOS update `01a20ebe-0a5d-724a-a2e5-d5614bf73b98` (commit `2c530cf`), on `production` for runtime `2.0.0-release-5` — adds full-screen `/my-profile` page (Community + Admin Moderation + Account Edit) with streamlined `AuthSheet`, Apple Music–style top Liquid Glass search takeover in `favorites.tsx`, Fabric `imageColor` fix for visible SF Symbols in `MenuView` popovers, English hymn title localization across Favorites/Playlists/Member Profiles/MiniPlayer/MusicPlayer/Lock Screen, and live `setQueue` sync when re-sorting Favorites.
- **iOS OTA (earlier Nov 24):** published [group `144045be-5b87-4892-a5a7-5e34bad89dbb`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/144045be-5b87-4892-a5a7-5e34bad89dbb), iOS update `01a20cf0-0232-7638-8c7f-86cca42be8f9` (commit `6ecd690`), on `production` for runtime `2.0.0-release-5` — adds native iOS 26 `LiquidGlassSegmented` (`AnimatedGlassView` pill thumb + drag/tap), eliminates profile `<` back-arrow loop (`router.replace`), fixes dark-mode `Reproducir` / primary button `theme.onPrimary` contrast, removes iOS `overflow: 'hidden'` glass rim clipping, and enlarges header/capsule icons.
- **iOS OTA (previous):** published [group `154a6e7f-f46f-4e29-bba3-0e660aca5099`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/154a6e7f-f46f-4e29-bba3-0e660aca5099), iOS update `01a20cc7-88d6-7f31-b0c8-197cdbaf2728`, on `production` for runtime `2.0.0-release-5` (Build #34).
- **Included UI & Fixes:** Glorify-style backdrop swipe-down across all bottom sheets (`useSheetBackdropGesture.ts`), full-screen `/member/[id]` profile page with `AsyncStorage` offline cache (`memberProfileCache.ts`), Reanimated Liquid Glass segmented control in `FriendsPanel.tsx`, Admin edit/delete on all coros in `CommunityProfile.tsx` and `CommunityModeration.tsx`, Favorites queue skip & page-flip fix (`source: 'favorites'`), Apple Music–inspired Liquid Glass redesign for `favorites.tsx` and `playlist/[id].tsx` (Play/Shuffle pills, Sort `MenuView`, Create/Rename/Add Hymns sheets), and YouTube Music–style horizontal swipeable cover art in `MusicPlayer.tsx`.
- **Verification:** `tsc --noEmit` 0 errors, `npx expo lint` 0 errors (49 baseline warnings), 196/196 Node tests passing, `test-web-search.js` passed, `npx expo export --platform ios` clean (`8.33 MB` Hermes bundle), `audit-secrets.py` 0 findings. Physical iOS device check remains.

## November 23, 2026 — Consented church directory and coro editing release

- **Source:** commits `e505fcc` (features) and `791683d` (Pages OAuth helper), pushed to both `main` and `app-web-parity` before publication. App version remains `2.0.0`; no native code, dependencies, or runtime version changed.
- **D1:** applied `workers/ebp-auth-sync/migrations/0016_public_church_directory.sql` to production `ebp-himnario-db` (`ed683396-bfd7-43ff-b69e-f82cf4621c55`). Verified `directory_visible_to_all` exists with default `0`. Existing same-church consent does not expose members to visitors from other churches.
- **Worker:** deployed `ebp-himnario-sync` version `1329687d-69be-44ea-acb1-e4b92ed01215`. Live health returned `ok`, `/choirs` returned approved coros, and a signed-out church-directory request returned `401`.
- **Pages:** deployed [Pages `d13b5c7d`](https://d13b5c7d.ebp-himnario.pages.dev) to `ebp-himnario`; the [live privacy page](https://himnarioebp.com/privacy.html) returned `200` with the new Spanish and English consent wording. Used the OAuth-safe `deploy-cloudflare.ps1` with audio upload skipped.
- **iOS OTA:** published [group `d8d19cab-07a9-4449-b6f8-efbe6eb5f919`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/d8d19cab-07a9-4449-b6f8-efbe6eb5f919), iOS update `01a2082b-080e-72d5-8728-d484beeb7ca1`, on active `production` channel/branch for runtime `2.0.0-release-5` using EAS environment `production`. The channel was verified to point at this group after publication. This reaches compatible iOS Build #34 installations after the usual update download/relaunch cycle.
- **Included UI:** inclusive Amistades/Friends labels and counts, the simpler people tabs with iOS glass, signed-in church directory with a separate cross-church opt-in, `60×12` shared grabber, and admin editing of approved coro names. The existing Android APK is on `2.0.0-securestore-1` and cannot receive this OTA; no Android build or OTA was released.
- **Verification:** TypeScript passed, lint 0 errors / 49 warnings, all 11 Node suites passed (192 tests), and iOS Metro export completed. Physical iOS/Android UI and signed-in live directory flows still need device verification.

## November 23, 2026 — Church member directories

- **iOS production OTA for Build #34** on runtime `2.0.0-release-5` and version `2.0.0`. [Expo update group e27859f1-fcb2-4317-af1e-a8a1f43e064b](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/e27859f1-fcb2-4317-af1e-a8a1f43e064b). Update ID `01a20800-f4fa-73e0-86e1-05e3802f1e4d`.
- **Cloudflare Worker** `ebp-himnario-sync` version `8376daf2-d1cd-4991-823e-60ea2e3d6718` deployed before the OTA. Existing D1 schema supports the change.
- **Source commit** `4ffa8f4` pushed to both `main` and `app-web-parity`. Android's existing preview APK uses the older `2.0.0-securestore-1` runtime.
- TypeScript, 192 regression tests, web search checks, and the iOS export passed. Lint reported zero errors and 49 warnings. The live directory endpoints returned 401 for signed-out requests. Signed-in verification on a physical phone is pending.

## November 23, 2026 — App Store Release Candidate: iOS Production Build #34 (`runtimeVersion: "2.0.0-release-5"`)

Final App Store release build adding native **Apple MapKit driving distance & traffic-aware travel time** (`MKDirections.calculateETA()` in `AppleLookAroundModule.swift`), the standardized **`40×12` `SheetGrabber` pill**, pinned **`expo-file-system`** + SDK 54 dependency patches, and all **pre-App-Store compliance and stability fixes**.

- **Source version and runtime:** `version: "2.0.0"`, `"runtimeVersion": "2.0.0-release-5"` (bumped from `2.0.0-notif-4` for the new `getDrivingEstimate` native Swift function, cleaned `Info.plist` permissions, explicit `ios.privacyManifests`, and `CFBundleLocalizations`).
- **iOS `production`, Build #34 (`2.0.0 (34)`) — finished and auto-submitted to App Store Connect / TestFlight:**
  - **EAS Build:** [`d1f054c9-2609-46c8-8b90-c92ea369d04c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/d1f054c9-2609-46c8-8b90-c92ea369d04c)
  - **IPA Artifact:** `https://expo.dev/artifacts/eas/4ZqjbdGHTpA-hjMGmUjhQiHhVtb1Kl5MMwAoxiVk5uY.ipa`
  - **Auto-Submission:** [`ba24a1c2-cb7a-4d3c-8b96-e3c14a5f1f31`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/ba24a1c2-cb7a-4d3c-8b96-e3c14a5f1f31) (Uploaded to App Store Connect — do **not** run a manual `eas submit`).
  - **Native & Compliance Changes in `2.0.0-release-5`:**
    - `AppleLookAroundModule.swift`: added `getDrivingEstimate(fromLat, fromLng, toLat, toLng)` using `MKDirections.calculateETA` (with fresh `MKDirections.calculate` fallback) so church cards show real road distance & travel time matching Apple Maps (`44 mi (71 km) · 56 min`).
    - `himnario/app.json`: disabled unused `NSMicrophoneUsageDescription`, `NSLocationAlways*`, and `NSFaceIDUsageDescription`; added explicit `ios.privacyManifests` (`NSPrivacyTracking: false`, `UserDefaults` `CA92.1`, `FileTimestamp` `C617.1`) and `CFBundleLocalizations: ["es", "en"]`.
    - `himnario/package.json`: pinned direct dependency `expo-file-system` and updated SDK 54 patches (`expo@~54.0.37`, `expo-asset@~12.0.14`, `expo-constants@~18.0.14`, `expo-updates@~29.0.20`); all 3 `patch-package` patches verified intact.
    - App fixes embedded in Build #34 (commit `63c7307`): `40×12` `SheetGrabber`, Guideline 1.2 explicit UGC EULA/Community Rules gate (`VerseDiscussionSheet.tsx`, `AuthSheet.tsx`, removed silent auto-accept in `hymnCommunity.ts`), removed nested iOS `<Modal>` freeze in `CommunityProfile.tsx`, fixed dark-mode `outlineVariant` hex & contrast bugs, fixed `/(tabs)/home` notification route + cold-start dedupe, fixed QR `decodeURIComponent` guard, removed `"TestFlight"` user-facing fallback error copy.
- **iOS OTAs on branch `production`, runtime `2.0.0-release-5` (newest first):**
  - [`54f32fc2-2b66-4974-b86b-51732df0cd3c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/54f32fc2-2b66-4974-b86b-51732df0cd3c) — previous (November 23, from commit `5a58f5b`, iOS update `01a207e5-4611-7908-9477-d98a9a7f4a4a`). Adds Admin remove-choir controls (`DELETE /mod/choirs/:slug`) directly in **Account → Coro** (trash icon with confirmation dialog & inline toast on custom choirs) and a dedicated **Coros publicados / Published choirs** management card in **Moderation → Coros**.
- **Backend & Web Paired Deployments (Live):**
  - **Cloudflare Pages (`ebp-himnario`):** Deploy `94eaed5a` (`https://94eaed5a.ebp-himnario.pages.dev` → `https://himnarioebp.com/`), updating `docs/privacy.html` & `docs/terms.html` (ES & EN) for Choir suggestions/moderation and foreground Apple MapKit driving estimates.
  - **Cloudflare Worker (`ebp-himnario-sync`):** Version `d0008031-4669-4541-bd68-55f7e6ee3770` (unchanged, live).
  - **Cloudflare D1 (`ebp-himnario-db`):** Migrations `0002`–`0015_choirs.sql` (unchanged, live).
- **Commit:** `63c7307` (pushed to `app-web-parity` & `main`).
- **Validation at build time:** `tsc --noEmit` 0 errors, `npx expo install --check` clean, `npx expo lint` 0 errors (49 warnings), all 11 Node test suites (191/191 tests passed), `test-web-search.js` passed (761 items), `audit-secrets.py` 0 findings (3,339 files), `npx expo export --platform ios` succeeded cleanly (2,114 modules, zero Apple fonts bundled).

---

## November 23, 2026 — Full Native Rebuild: iOS Production Build #33 & OTA (`runtimeVersion: "2.0.0-notif-4"`)

Ships **127 daily bilingual verses** with consecutive daily rotation (`getLocalDayNumber()`), **Notifications Phase 1** (in-app notification center + 5 community triggers + per-category switches), **Notifications Phase 2** (native `expo-notifications` + `expo-device` + Expo Push Service delivery), **animated floating-label forms** (`AnimatedField`), **redesigned Auth & Church forms**, and the **8-character minimum password length** across mobile, Worker, and web.

- **Source version and runtime:** `version: "2.0.0"`, `"runtimeVersion": "2.0.0-notif-4"` (bumped from `2.0.0-media-3` due to adding `expo-notifications` and `expo-device`).
- **iOS `production`, Build #33 (`2.0.0 (33)`) — finished and auto-submitted to App Store Connect / TestFlight:**
  - **EAS Build:** [`1f834da7-0481-4481-b29a-8464a531f880`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/1f834da7-0481-4481-b29a-8464a531f880) (auto-submitted — do **not** run a manual `eas submit`).
  - **IPA Artifact:** `https://expo.dev/artifacts/eas/oMEV0Y57YjGyBg85txN2eS5zXA1qaTp8dQobfQwd4EA.ipa`
  - **Note on Build #32 (`448311eb-f325-4d93-a68c-1fce3c481f19`):** Errored at `Run fastlane` (0 Expo Build credits charged) because `--non-interactive` reused the pre-push provisioning profile `ZM5HK4A7JT` without `aps-environment`. Verified APNs Push Key in `eas credentials -p ios` and ran interactive `eas build` to sync Push Notifications capability for Build #33.
- **iOS OTAs on branch `production`, runtime `2.0.0-notif-4` (newest first):**
  - [`dc4ca9aa-232d-465a-a7a6-890babd35f38`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/dc4ca9aa-232d-465a-a7a6-890babd35f38) — **current** (November 23, from commit `6d5e969`, iOS update `01a207a2-2cc6-7b50-b035-988586dc8596`). Standardized `33×12` `SheetGrabber` pill across all bottom sheets (removed duplicate inner grabber from `TextSizeSheet`), Church Add/Edit unsaved-draft confirmation (`churchDraft.ts`), built-in **Coro Filadelfia**, member choir submissions + Admin approve/reject/edit/repertoire workflow using `AnimatedField`, `ActionToast`, and `choirsStore`. Needs D1 migration `0015_choirs.sql` and Worker `d0008031`, both live.
  - [`8d7718d5-7db4-43c2-88db-b7fc0639bc6d`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/8d7718d5-7db4-43c2-88db-b7fc0639bc6d) — (November 23, from commit `07de4a3`, iOS update `01a2078d-b263-7a2a-adf3-904d5004df73`). Larger high-contrast `SheetGrabber` pill (`64×7`, clearance `22`) across all bottom sheets, new auto-dismissing `ActionToast` confirmation pill + updated badge/photo counter polish in `churches.tsx` (fires on pin change, pasted coordinates, camera/gallery/URL photo add, and cover switch), and full `"coritos"` → `"estribillos"` rename across mobile app and website.
  - [`6382c472-bd5f-414b-a049-70da51aeadd6`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/6382c472-bd5f-414b-a049-70da51aeadd6) — (November 23, from commit `614cb15`, iOS update `01a20775-be7c-746f-8f05-b017a25299b1`). Reusable Reanimated `AnimatedField` (floating labels, focus ring, haptics, inset-grouped variant), upgraded `AuthSheet` (sliding pill tabs, concise copy, error shake, 3-bar password strength meter), redesigned Church add/edit form (removed R2 intro text, compact location card with collapsible admin coordinates, 3-row iOS Contacts-style grouped address card), and 8-character password minimum.
- **Backend & Web Paired Deployments (Live):**
  - **Cloudflare D1 (`ebp-himnario-db`):** Migrations `0013_notifications.sql`, `0014_push_tokens.sql`, and `0015_choirs.sql` applied remotely.
  - **Cloudflare Worker (`ebp-himnario-sync`):** Version `d0008031-4669-4541-bd68-55f7e6ee3770` (dynamic choirs directory, Coro Filadelfia, member choir submissions, `/mod/choirs` moderation, and approved-choir repertoire; builds on `c21e262a` 8-char passwords and `79656977` notifications + Expo Push).
  - **Cloudflare Pages (`ebp-himnario`):** Deploy `3cc47454` (`https://3cc47454.ebp-himnario.pages.dev`, `"coritos"` → `"estribillos"` across `docs/`, regenerated 761 hymn pages + `hymns-data.js`; builds on `1b9a25e1` 8-char password reset page and `466a89e2` privacy notifications update).
- **Commits:** `a948821` (127 daily verses), `1751815` (Notifications Phase 1 & 2, `2.0.0-notif-4`), `614cb15` (animated forms, cleaner Auth & Church UI, 8-char password minimum), `07de4a3` (bigger SheetGrabber pill, Church form ActionToast feedback, `"coritos"` → `"estribillos"`), `6d5e969` (`33×12` SheetGrabber standard, church draft guard, Coro Filadelfia, choir submissions + moderation).

---

## November 22, 2026 (evening) — iOS Production Build #31 and OTAs (`runtimeVersion: "2.0.0-media-3"`)

Current release record. The Build #30 entry below describes the morning of the same day.

- **Source version and runtime:** `version: "2.0.0"`, `"runtimeVersion": "2.0.0-media-3"` (unchanged, so Builds #30 and #31 receive the same OTAs).
- **iOS `production`, Build #31 (`2.0.0 (31)`) — finished and auto-submitted to App Store Connect / TestFlight:**
  - **EAS Build:** [`2105a538-0d18-4d29-83f6-a922c35ac656`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/2105a538-0d18-4d29-83f6-a922c35ac656)
  - **Auto-submission:** [`e1843910-ba89-4066-9549-1a6bb45b077b`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/e1843910-ba89-4066-9549-1a6bb45b077b) (do **not** run a manual `eas submit`).
  - **Native change:** `himnario/modules/apple-look-around/ios/AppleLookAroundModule.swift` now presents `MKLookAroundViewController` directly and requests the scene by map item. No new native modules; JavaScript interface unchanged.
  - **Apple warning ITMS-90725:** built with the iOS 26.0 SDK (EAS image `macos-sequoia-15.6-xcode-26.0`, the `sdk-54` default). From April 2027 uploads need Xcode 27. This requires the Expo SDK upgrade in [guides/SDK-58-UPGRADE-PLAN.md](guides/SDK-58-UPGRADE-PLAN.md); do **not** set an Xcode 27 `image` on SDK 54.
- **iOS OTAs on branch `production`, runtime `2.0.0-media-3` (newest first):**
  - [`369019dc-4640-4979-a539-7295465e3e38`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/369019dc-4640-4979-a539-7295465e3e38) — **current** (November 23, from commit `2aaa2fe`, iOS update `01a206e7-8cd7-7146-affc-1d2255b46af5`). Verse card comment fixes (`loadFailed` vs send error, stale reply/edit/request-id recovery), comment liking (`POST /verse-comments/:id/like`, `sort=top` by likes + replies), and Friends ("Hermanos") phase 3 shared playlists (`POST /friends/:id/playlists`, `GET /playlists/shared`, seen/delete, Save to My Playlists, combined header & Account badge). Needs D1 migrations `0011_shared_playlists.sql` and `0012_comment_likes.sql` and Worker `5c474ce7`, all live; Pages `a6f62e3a` live for updated privacy & terms.
  - [`327e2203-2407-49fe-a0aa-20eb9e81f77b`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/327e2203-2407-49fe-a0aa-20eb9e81f77b) — (November 23, from commit `f7c2764`). Friends phases 2 and 4: a friend's favourite hymns, "De mi iglesia" suggestions, two privacy switches. Needs D1 migration `0010_friend_sharing.sql` and Worker `8fe80fe4` or later, both live. That Worker also fixes linked churches being wiped on profile saves.
  - [`3dc3d29a-6969-41f3-acb5-28afaabf1591`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/3dc3d29a-6969-41f3-acb5-28afaabf1591) — (November 23, from commit `a5ab17d`). Friends ("Hermanos") phase 1: friend button and "Miembro desde" on the profile card, "Hermanos" page in the account sheet. Needs D1 migration `0009_friends.sql` and Worker `3689b22f` or later, both live.
  - [`03709a08-ad27-47f4-af2b-60593f0213e1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/03709a08-ad27-47f4-af2b-60593f0213e1) — (November 23, from commit `e173270`). "Más gustados" chip in the Himnos tab (needs Worker `ba6eb62e` or later for `GET /hymns/top`); church leader entered as a plain name and shown as "SDD Hno <name>".
  - [`a08f14ab-e56c-4b6f-acc2-26b05f7740ad`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/a08f14ab-e56c-4b6f-acc2-26b05f7740ad) — (from commit `57f2930`). Hymn reader label "HIMNO N.º 243" / "HYMN NO. 243"; hymn QR code in the share sheet that opens the hymn on the website; distances as "38 mi (61 km)"; "Cerca de mí" frames the user with the nearest church and opens its card.
  - [`b58d065d-b081-4161-9d7f-67ab1695cc1d`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/b58d065d-b081-4161-9d7f-67ab1695cc1d) — Church QR code restored on the card, with Share and Print; the code is encoded on the device (`himnario/utils/qrPath.ts`) instead of fetched from `api.qrserver.com`, and prints as inline SVG. Adds the pure-JS `qrcode` encoder (no native code; bundle +0.05 MB).
  - [`d351bb27-fd01-46bb-b304-393d7258d8a6`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/d351bb27-fd01-46bb-b304-393d7258d8a6) — Church form keyboard dismissal, QR scan from Account returns on cancel, top Liquid Glass controls, `SDD` title, native system fonts, location-first church form with schedule picker.
  - `78f9b043-d4a3-4337-b59f-6a299003ac05` — Liquid Glass sheet, "Cerca de mí" pill, unlink church, city-only church names, "Mirar alrededor".
  - `4cb9ae0d-49bc-4385-85ce-f11e02914322` — churches map + bottom sheet redesign, merged "Mi iglesia" row, floating sheet grabber, stacked-map fix; also carried the cleanup and string-table commits.
  - Roll back the newest with `eas update:rollback --branch production`.
- **Android:** unchanged. Last APK (`45c31c43`) is on runtime `2.0.0-securestore-1` and received none of this.
- **Backend:** Worker unchanged. One D1 data edit: `church-riverbank-ca.pastor_name` set to `Hno Azael Tapia`. Cloudflare Pages redeployed on November 22 (`afdbd124`, from commit `285e83e`) after the internal guides were moved out of `docs/`; the edge cache held the old copies for a while afterwards.
- **Validation at publish time:** type check clean, 11 Node suites / 151 tests pass, `expo lint` 0 errors / 50 warnings, iOS and Android bundle exports succeed. None of the UI was run on a simulator; only the owner's device has seen it.

---

## November 22, 2026 — Full Native Rebuild: iOS Production Build #30 (`runtimeVersion: "2.0.0-media-3"`)

User requested a full EAS native rebuild to ship native **Apple Maps Look Around (`MKLookAroundViewController`)**, **QR Code Scanner (`expo-camera`)**, **Camera & Photo Library church photo uploads (`expo-image-picker`, `expo-image-manipulator`)**, plus all Riverbank church, photo gallery, profile linking, YouTube Music-style comments sheet, audio deadlock, and 24 stability fixes.

- **Current Source Version & Runtime:** `version: "2.0.0"`, explicit `"runtimeVersion": "2.0.0-media-3"` in `himnario/app.json`.
- **iOS `production`, Build #30 (`2.0.0 (30)`) — FINISHED & AUTO-SUBMITTED TO APP STORE CONNECT / TESTFLIGHT:**
  - **EAS Build:** [`b6501dac-6ab5-4a5f-86e1-1740ce1036d3`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/b6501dac-6ab5-4a5f-86e1-1740ce1036d3)
  - **IPA Artifact:** `https://expo.dev/artifacts/eas/M_p7fFfbqEmaQIGbjTOL22NAFFl6tee3N0eimTJCPIg.ipa`
  - **Auto-Submission:** [`8a54ce14-8c49-4b9f-a352-20a9306cc064`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/8a54ce14-8c49-4b9f-a352-20a9306cc064) (Uploaded — do **not** run a manual `eas submit` for Build 30).
  - **New Native Modules Compiled into `2.0.0-media-3`:**
    - `himnario/modules/apple-look-around` (`AppleLookAroundModule.swift` — local Expo Swift module autolinked via `himnario/package.json` `expo.autolinking.searchPaths`, wrapping iOS 16+ `MKLookAroundSceneRequest` & `MKLookAroundViewController`).
    - `expo-camera` (in-app QR code scanner via `CameraView`).
    - `expo-image-picker` + `expo-image-manipulator` (camera/gallery church photos resized to ≤1400px JPEG with EXIF stripped).
    - `NSCameraUsageDescription` and `NSPhotoLibraryUsageDescription` added to `himnario/app.json` `ios.infoPlist`.
- **Previous Nov 22 iOS OTAs on `2.0.0-maps-2` (for older Build 29 testers before upgrading to Build 30):**
  - `986859ba-293c-44f4-821c-ac55c794b1bf` (Audio end-of-track deadlock + 24 app-wide bug fixes + sync conflict resolution).
  - `68b58182-9f32-4855-9dbd-a81a31ac2ac2` (Phase 1 Churches map + custom cross-free sanctuary pins).
- **Android Status:** The last built Android APK (`45c31c43`) is still on runtime `2.0.0-securestore-1`. Run `eas build --platform android --profile preview-arm64` (or `production` for Play Store `.aab`) from `himnario/` when ready to cut an Android `2.0.0-media-3` binary with Maps, Location, Camera, and Photo Picker.
- **Backend & Web Paired Deployments (Live):**
  - **Cloudflare D1 `ebp-himnario-db`:** Migrations `0003` through `0008_church_gallery_and_link.sql` applied on remote D1 (seeded `church-riverbank-ca`).
  - **Cloudflare Worker `ebp-himnario-sync`:** Version `3e08460e-b5b5-4f99-97f1-eaa8bac1365b` with `env.MEDIA_BUCKET` (`ebp-himnario-audio`) binding.
  - **Cloudflare Pages `ebp-himnario`:** Deploy `972eec98.ebp-himnario.pages.dev` (`privacy.html` & `terms.html` updated and anonymized).

---

### Historical Releases Below

## Local verse chat fixes — November 20, 2026 (Superseded by Build 30)

Keyboard-visible first taps, emoji/self-reply submission, failed-send recovery, pending reply IDs and rapid heart toggles are fixed locally. **115 tests and TypeScript pass.** No OTA, rebuild or deployment was performed for this follow-up; the last published update remains `6d52ccb1-13d5-4cb7-a1c9-022c3701bf9a`. Source version/runtime stay **2.0.0 / 2.0.0-maps-2**. See [the app editing handoff](guides/APP-EDITING-ANALYSIS.md) for causes, safeguards and device checks.


## November 20, 2026 — Published iOS OTA after Antigravity handoff

User authorized finishing Antigravity's interrupted verse-share/My Church work and publishing OTA. Source version remains **2.0.0**. Current explicit runtime is **2.0.0-maps-2**, with an existing finished iOS **build 29** (`7237c570-3ed2-4e37-9651-099d1154d247`, created November 20). Maps/location/native changes belong to that already-created binary; the finishing changes below add no native modules.

- **Published and independently verified:** iOS production OTA group [`6d52ccb1-13d5-4cb7-a1c9-022c3701bf9a`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/6d52ccb1-13d5-4cb7-a1c9-022c3701bf9a), update `01a1fb5a-4334-71db-b734-37c1e205fa07`, created **2026-11-20 15:45:59 PST** (`23:45:59Z`). Live channel `production` is unpaused and maps to branch `production`; verified update platform `ios`, runtime `2.0.0-maps-2`, branch `production`.
- Antigravity had already published group `e4aecd8c-256f-4a93-a05f-3ad1b471d35d` at `23:37:28Z` despite the screenshot's credit-error message. This follow-up fixes a real remaining first-share race rather than treating that screenshot as proof publication failed.
- Verse PNG footer preserves the bundled `white-ios-logo.png` left of the stacked app name and printed download address. iOS receives a **single local PNG attachment** with no separate message/website item. Native SVG photo/logo readiness replaces fixed decode sleeps; failed preparation shows an error instead of silently opening a text share. Selection changes cancel stale export and unique cache filenames avoid stale share previews. The decode wait has a bounded timeout and repeat taps are locked while sharing.
- Preserved Antigravity's compact grouped country/city/church form and public-visibility switch. Added VoiceOver/TalkBack labels and disabled country changes while saving. Form data and visibility behavior are preserved.
- **Android compatibility:** latest verified Android preview APK is still build 3, runtime `2.0.0-securestore-1` (`45c31c43-e36e-4952-a15a-238ac2c1521c`). It cannot receive maps-runtime OTA. No Android OTA, native rebuild, store submission, Worker/D1/Pages deployment, Git commit or push was made in this finishing turn. An Android maps-capable rebuild remains separate work; do not mislabel the old runtime to force delivery.
- **Validation:** TypeScript passed; scoped ESLint has zero errors (seven existing warnings); 101 tests passed across sharing readiness, community/API, player presentation/playback, gestures, storage and mobile auth. EAS exported and uploaded the iOS Hermes bundle successfully. Read-only live health, verse summary and churches endpoints returned 200. These checks do not establish physical-device appearance or TestFlight installation; test share behavior and the form on compatible build 29.
- Relevant finishing files: `components/VerseCard.tsx`, `components/CommunityProfile.tsx`, `utils/verseSharing.ts`, `scripts/test-verse-sharing.cjs`. Keep the other uncommitted Antigravity/community changes intact.

Earlier release/development entries below remain historical evidence and may describe prior runtimes or pre-deployment states.


## Local community implementation — November 17, 2026

Verse-of-the-Day discussions, profiles, sole-admin moderation, choir repertoire, prepared backgrounds, player overlay/navigation fixes and bilingual legal drafts are implemented locally. **No deployment, OTA, native rebuild or store submission was made for this work.** Version remains **2.0.0**, runtime **2.0.0-securestore-1**; no native dependencies changed. See the [implementation and release handoff](guides/VERSE-COMMUNITY-HANDOFF.md) for schema migration 0003, safeguards, validation and release order. Earlier live-state notes below are historical and do not describe this unreleased work.


## November 15, 2026 — Full Security, Email Auth & UI Polish Live Status (`2.0.0`, `runtimeVersion: "2.0.0-securestore-1"`)

All security, Email Auth, Cloudflare Pages, and `expo-secure-store` native rebuilds are live, followed by OTA Update **`f2dae896-2d5b-4ad6-96c9-b49e3249ae4a`** (`production` and `preview`, runtime `2.0.0-securestore-1`):
- **Production Worker & D1**: `ebp-himnario-sync` version **`6e056043-383c-44e6-9187-22ee9aad0c52`** deployed with `env.EMAIL` bound (`cuenta@auth.himnarioebp.com`), `auth.himnarioebp.com` Email Sending enabled in Cloudflare, and D1 migration `0002_email_auth.sql` applied on `ebp-himnario-db`.
- **Cloudflare Pages**: `https://himnarioebp.com/account.html` + `_headers` + `privacy.html` deployed (`f21d7e62.ebp-himnario.pages.dev`).
- **Native Rebuilds (`runtimeVersion: "2.0.0-securestore-1"`)**:
  - **Android (`preview-arm64` APK)**: `45c31c43-e36e-4952-a15a-238ac2c1521c`
  - **iOS (`production`, Build `22`)**: `a72551f5-58d3-403c-b8d6-589f048c0ad6` (App Store Connect auto-submit `c1d9bbc6-4df7-4301-bb98-965a42c4d974`). *Note: Build `22` delivered to App Store Connect with early warning `ITMS-91182` for `assets/fonts/ios/SFProText-Semibold.otf`; `assets/fonts/ios/` has since been deleted so Build `23+` will be completely clean.*
- **Latest OTA Update (`f2dae896-2d5b-4ad6-96c9-b49e3249ae4a`, `production` & `preview`, runtime `2.0.0-securestore-1`)**: Fixed `AuthSheet` Settings Font Size `12 px` lock bug (full Slider + live preview + 1 px steppers), restored native iOS `UISwitch` colors (`#34C759`), restored classic cream/burgundy profile avatar (removing the Apple blue gradient), separated/tightened `HomeHeaderActions` glass bubbles (`gap: 12`, `spacing: 6`, `±7 pt`), and unified `app/_layout.tsx` on `@expo-google-fonts/newsreader` + `@expo-google-fonts/public-sans`. See [SECURITY-REMEDIATION-PLAN.md](guides/SECURITY-REMEDIATION-PLAN.md) and [APP-EDITING-ANALYSIS.md](guides/APP-EDITING-ANALYSIS.md).

Run native commands from `himnario/`. Configuration lives in `app.json` and `eas.json`; credentials belong outside source control.
## Configuration

- Expo account: `isaacduran`; project: `74ef3b4c-fe90-4c2c-8521-b52f4b6a5441`.
- iOS bundle: `com.elbuenpastor`; App Store Connect ID: `6794435414`.
- Provisioning Profile: `ZM5HK4A7JT` (has `Associated Domains` enabled for `applinks:himnarioebp.com`).
- Android package: `com.elbuenpastor.himnario`.
- Current runtime: explicit `"2.0.0-release-5"` in `himnario/app.json`; source version `2.0.0` (iOS Build 34). Build 33 uses `2.0.0-notif-4`; Builds 30–31 use `2.0.0-media-3`; older iOS Build 29 uses `2.0.0-maps-2`; the older Android preview binary still uses `2.0.0-securestore-1`.
- Profiles include `development`, `ios-simulator`, `preview`, `preview-arm64`, `production`. `preview-arm64` builds an Android APK; `production` produces the store build.
- Production submission config supplies the iOS App Store Connect ID (`6794435414`). Android automated submission is not configured there.

> **Caution on duplicate uploads (`ITMS-90189`):** `build-ios-testflight.ps1` (or `eas build --platform ios --profile production --auto-submit`) automatically schedules an App Store Connect submission. Do not run a second `eas submit` manually after an auto-submitted build completes, or Apple will reject it with `ITMS-90189: Redundant Binary Upload`.

## Build helpers

- `build-android-test.ps1`: Android test APK (`preview-arm64`).
- `build-android-production.ps1`: Android production build (`.aab`).
- `build-ios-testflight.ps1`: iOS build and automatic submission; also offers credential management.

Manual equivalents (from `himnario/`):

```powershell
$env:EAS_NO_VCS = '1'
$env:EAS_PROJECT_ROOT = (Get-Location).Path
eas build --platform android --profile preview-arm64
eas build --platform android --profile production
eas build --platform ios --profile production --auto-submit
```

For this Windows path, use PowerShell `-LiteralPath`. The helpers scope the EAS archive to the app with `EAS_NO_VCS` and `EAS_PROJECT_ROOT`; local uncommitted app changes are included in the archive.

## Over-The-Air (OTA) Updates (`eas update`)

EAS Update allows delivering compatible JavaScript, TypeScript, styling, and asset updates to already-installed apps on physical devices (TestFlight, iOS App Store, Google Play Store, and Preview APKs) **without needing a new app store review, binary upload, or 15-minute cloud build**.

### 1. Channel & Branch Architecture (`eas.json`)

EAS Update routes updates through **channels** linked to build profiles:

| Build Profile | Channel | Target Audience | Command to Update |
|---|---|---|---|
| `production` | `production` | **TestFlight**, **iOS App Store**, **Google Play Store** | `eas update --branch production --message "..."` |
| `preview` / `preview-arm64` | `preview` | **Android Test APKs**, internal device testing | `eas update --branch preview --message "..."` |
| `development` | `development` | Dev client builds (`expo-dev-client`) | `eas update --branch development --message "..."` |

> **Critical Rule for Agents:** Build profiles in `eas.json` specify an EAS Update `channel`, and that channel points to an EAS Update `branch` on Expo's servers (in this project, channel `production` → branch `production`, and channel `preview` → branch `preview`). TestFlight and store builds are on channel `production`. An update sent to `--branch preview` will **never** be seen by TestFlight users. Always verify the live channel-to-branch mapping and use `--branch production` when updating TestFlight or store users.

### 2. PowerShell Command Syntax (Windows)

Because of the monorepo folder layout and the `.git` parent directory trap, always set `$env:EAS_NO_VCS = '1'` and `$env:EAS_PROJECT_ROOT` before publishing:

```powershell
Set-Location -LiteralPath "C:\Users\isaac\Desktop\[03] IDDV EL BUEN PASTOR\[01] APP\EBP APP\himnario"
$env:EAS_NO_VCS = '1'
$env:EAS_PROJECT_ROOT = (Get-Location).Path

# Push to TestFlight and App Store:
eas update --branch production --message "Fix hymn search accent normalization"

# Push to Android Test APK users:
eas update --branch preview --message "Fix hymn search accent normalization"
```

Or run the helper script:
```powershell
.\publish-update.ps1 -Branch production -Message "Your update message"
```

### 3. Runtime Version Policy (`runtimeVersion`)

**Current configuration uses explicit `"runtimeVersion": "2.0.0-media-3"`, not an appVersion policy.** Preserve compatibility isolation between `2.0.0-media-3` (Camera + Image Picker + Apple Look Around), `2.0.0-maps-2` (Maps/Location), and older `2.0.0-securestore-1` binaries. The appVersion explanation below describes an older configuration, not the current source.

Historical configuration: `"runtimeVersion": { "policy": "appVersion" }`.
- EAS Update matches the user-facing `version` (current unreleased source: `2.0.0`).
- Delivery requires a compatible native binary, matching runtime/platform, and the correct live channel-to-branch mapping. Matching a version string alone does not establish native compatibility or immediate delivery.
- Bumping `version` under `appVersion` creates a new runtime: a native build is required. Installed `2.0.0` test binaries may share this runtime label while lacking SecureStore; do not send the new native-dependent bundle to those binaries by OTA. SecureStore cannot be added by OTA to binaries without that native module.

### 4. Golden Decision Matrix: `eas update` vs. `eas build`

| Modification | Can use `eas update`? | Required Action |
|---|---|---|
| Bug fix in `.tsx`, `.ts`, `.js`, or CSS styling | ✅ **YES (compatible runtime)** | Run `eas update --branch production --message "..."` |
| Lyric, title, or category changes in `alabanzasPaginas.js` | ✅ **YES (compatible runtime)** | Run `eas update --branch production --message "..."` |
| Layout, color, animation, or UI logic tweaks | ✅ **YES (compatible runtime)** | Run `eas update --branch production --message "..."` |
| Updating static images/icons in `assets/` | ✅ **YES (compatible runtime)** | Run `eas update --branch production --message "..."` |
| Installing an npm package with **native iOS/Android code** (e.g. `@react-native-menu/menu`) | 🛑 **NO** | Full native rebuild required (`eas build`) |
| Applying native patches (`patches/*.patch`) | 🛑 **NO** | Full native rebuild required (`eas build`) |
| Changing native entitlements (Associated Domains, UIBackgroundModes) | 🛑 **NO** | Full native rebuild required (`eas build`) |
| Modifying native `app.json` fields (`permissions`, `scheme`, `plugins`, `package`) | 🛑 **NO** | Full native rebuild required (`eas build`) |
| Bumping app `version` string (e.g., `1.1.0` → `1.2.0`) | 🛑 **NO** | Full native rebuild required (`eas build`) |

### 5. How Users & Testers Receive the Update

1. Run `eas update --branch production --message "..."`. The update uploads in ~30 seconds.
2. The user/tester opens the app on their phone. `expo-updates` checks EAS in the background and silently downloads the new bundle.
3. The next time the user opens the app (or force-closes and reopens), the app boots directly with the new update!

A Git commit, EAS Update, native build, store submission, and website deployment remain separate operations.

## Release status

### November 15, 2026 — Version `2.0.0` Release: Optional Account & Cloud Sync (Cloudflare Worker + D1), Apple Books `ID` Header & Unified `AuthSheet`, iOS 26 Connecting Liquid Glass Circles (`GlassContainer`), Anti-Bot Hardening & Settings UI Redesign

- **Version Bumped to `2.0.0` (`himnario/app.json`, `himnario/package.json`)**:
  - Native builds completed on runtime `2.0.0` (iOS `production` Build 20 auto-submitted to TestFlight/App Store Connect; Android `preview-arm64` APK built).
- **Latest OTA Updates Published on Runtime `2.0.0` (November 15, 2026)**:
  - **`production` & `preview` Update Group (`23922bbe-f53b-41d2-8d34-eef7c739cf64`)**: [EAS Dashboard](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/23922bbe-f53b-41d2-8d34-eef7c739cf64) · iOS `01a1defb-5ee9-72e6-a284-c692d779a3f2` · Android `01a1defb-5ee9-7963-9199-48900315adac`.
  - **Cloudflare Worker + D1 Cloud Sync (`workers/ebp-auth-sync/`, `context/AuthContext.tsx`)**:
    - Deployed Worker `ebp-himnario-sync` (`https://ebp-himnario-sync.himnario.workers.dev`, Version `5e626283-1559-462e-830f-56d0e19f86fc`) backed by Cloudflare D1 `ebp-himnario-db` (`ed683396-bfd7-43ff-b69e-f82cf4621c55`).
    - Optional, non-blocking sign-in / account creation (`PBKDF2-HMAC-SHA256` 100k iterations + per-user random salt, `SHA-256` session token hashes) that union-merges Favorites, Playlists, Recent Hymns, and Reading Preferences across devices with `1200ms` debounced auto-sync.
    - Hardened with D1 `rate_limits` sliding-window lockout (`429` after 5 failed login attempts with `1m` → `5m` → `15m` progressive backoff, per-IP signup/reset/sync caps, `64 KB` body cap, honeypot bot trap, `120ms` timing floor, and session revocation on password reset).
  - **Apple Books Profile Circle & iOS 26 Connecting Liquid Glass (`HomeHeaderActions.tsx`)**:
    - Replaced the 3-item header with two large `46×46pt` circles: **Search (`🔍`)** on the left and **Profile / Unified App Menu (`ID` initials on `#9EA9DC → #7683BE` `APPLE_AVATAR_GRADIENT` when signed in, or `person.crop.circle.fill` when signed out)** on the right.
    - On iOS 26+ (`isLiquidGlassAvailable()`), wraps both circles inside `<GlassContainer spacing={18}>` with direct `Animated.createAnimatedComponent(GlassView)` children (`isInteractive`) and Reanimated `Gesture.Pan()` spring drag (`±20pt`) so nudging/dragging either circle toward the other stretches Apple's native `UIGlassContainerEffect` Liquid Glass metaball bridge between them.
  - **Unified `AuthSheet` UX & Bug Fixes (`components/AuthSheet.tsx`, `context/AuthContext.tsx`)**:
    - Consolidates Account/Cloud Sync, Share App (`share`), Settings (`settings`), Offline Downloads (`downloads`), Help (`help`), and History/About (`about`) as in-sheet sub-pages inside a single modal, eliminating iOS modal-collision freezes.
    - Added live `Keyboard` height listeners to dynamically clamp `sheetMaxHeight` below `insets.top + 12` so the grabber and **`Listo`** exit button never scroll or push behind the Dynamic Island when the keyboard opens.
    - Added Show/Hide password eye toggle (`showPassword`), decoupled the submit spinner from background `isSyncing`, and added `sessionEpochRef` + `AbortController` (`syncAbortRef`) in `AuthContext` so signing out immediately cancels pending sync timers and aborts in-flight requests.
  - **Settings Screen Redesign & Dark Mode Switch Fix (`app/(tabs)/settings.tsx`, `HomeMenuSheet.tsx`, `AuthSheet.tsx`, `LanguageContext.tsx`)**:
    - Upgraded the `CUENTA Y NUBE` card in `settings.tsx` with a `44×44pt` circular avatar badge, accented title (`#6e1619` light / `#F2D7B6` dark), `"Entrar ›"` / `"Sign In ›"` CTA pill, and an explanatory cloud-backup footnote underneath.
    - Added **Compartir aplicación / Share App** under `General` in `settings.tsx` wired to `<AppShareSheet />` (with `if (!visible) return null` guard in `AppShareSheet.tsx`).
    - Fixed the Dark Mode `<Switch>` across `settings.tsx`, `AuthSheet.tsx`, and `HomeMenuSheet.tsx` so Light Mode stays unchanged (`#6e1619` burgundy track + white knob) while Dark Mode renders a crisp `#FFFFFF` knob on our `#373737` (`theme.surfaceVariants.container`) dark-gray track.
    - Replaced personal name placeholder with `"Ej. Juan Pérez"` / `"e.g. John Doe"`.

### November 14, 2026 — YouTube Music Horizontal Track Swipe in `MiniPlayer`, iOS 26 Liquid Glass Lifecycle & Optical Centering, Quick Web Feedback Form Prefill, 3D Leather Web Covers & Hymn 429 Lyric Fix (Published via OTA on Runtime `1.1.0`)

- **Published via EAS Update (OTA) on Runtime `1.1.0`**:
  - **`production` Update Group (`7fb0f557-81d9-402e-8fac-18c2751d3d94`)**: [EAS Dashboard](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/7fb0f557-81d9-402e-8fac-18c2751d3d94) · iOS `01a1dddb-67f1-773a-be21-194b66036ea8` · Android `01a1dddb-67f1-7ce4-bb4e-0322defa98aa`.
  - **`preview` Update Group (`c2caeb70-190e-4f31-af52-e281a5bec7bd`)**: [EAS Dashboard](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/c2caeb70-190e-4f31-af52-e281a5bec7bd) · iOS `01a1dddc-242c-7ea5-925a-2938d6d9eb7e` · Android `01a1dddc-242c-7cfa-88ca-92f957850b47`.
  - **YouTube Music-Style Horizontal Track Carousel (`MiniPlayer.tsx`, `gestureMotion.ts`, `scripts/test-gesture-motion.cjs`)**: Swiping left or right on the `MiniPlayer` scrubs a 120Hz 3-slot track strip (`[prevHymn, hymn, nextHymn]`) inside the stationary `GlassSurface` capsule while keeping `Prev / Play-Pause / Next` anchored on the right, committing `skipNext()` or `skipPrev()` past `28%` width or `520pt/s` flick velocity and rubber-banding at non-wrapping boundaries.
  - **iOS 26 Liquid Glass Remount (`GlassSurface.tsx`, `home.tsx`, `HomeHeaderActions.tsx`)**: Automatic `GlassView` remount on navigation focus, app foregrounding (`AppState === 'active'`), and scrolling back into the top header range (`contentOffset.y < 35`).
  - **Header Share App Circle, Optical Centering & 120Hz Sheet Gestures (`HomeHeaderActions.tsx`, `AppMenuIcon.tsx`, `AppShareSheet.tsx`, `ShareSheet.tsx`, `HomeMenuSheet.tsx`)**: `44×44pt` Share App circle + `84×44pt` Search/Menu capsule with WWDC25 optical centering on iOS and 120Hz Reanimated swipe-down dismissal.
  - **`Favoritos` Sub-Tab Single-Line Fit (`favorites.tsx`)**: `numberOfLines={1}` + `adjustsFontSizeToFit` (`minimumFontScale={0.8}`).
  - **Quick Web Feedback Form & Auto-Prefill (`utils/feedback.ts`, `HomeMenuSheet.tsx`, `LanguageContext.tsx`, `docs/feedback.html`)**: Choice between in-app browser quick form (`?form=audio&hymn=...&title=...`, prefilling Google Form `entry.323314423`) and `mailto:` email with web-form fallback.
  - **Hymn 429 Lyric Fix (`data/alabanzasPaginas.js`, `docs/`)**: Removed duplicate leading `"Salmos 100:1-5"` line from Hymn 429 lyrics so Stanza 1 begins with `"Cantad alegres a Dios,"`.

### November 8, 2026 — iOS App Store v1.1.0 (Build 19) Approval, Presentation Mode Crash/Landscape Fix, Auto-Foreground OTA Updates & Offline Audio Revision Cache Invalidation

- **iOS `production`, build 19 (`1.1.0 (19)`) — APPROVED & LIVE ON APP STORE**:
  - [EAS build c3693e64](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/c3693e64-9693-45e0-be0e-5b286636cb54) · [Submission 1d1da2e0](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/1d1da2e0-ac74-4a39-965c-f33349c3c3b2).
  - Fixed Build 18's `EAGER_BUNDLE` failure (`Unable to resolve module ../assets/fonts/ios/NewYork-Regular.ttf`) by anchoring `/ios/` and `/android/` in `himnario/.easignore` (`ce97111`) so `assets/fonts/ios/` is never excluded from the EAS upload archive.
  - Set `"supportsTablet": false` under `"ios"` in `himnario/app.json` (`11fb627`) so App Store Connect only requires iPhone screenshots (while keeping the responsive `Platform.isPad` layout adjustments in code if tablet support is re-enabled later).
- **Latest `production` OTA Updates (Runtime `1.1.0`, targeting iOS App Store Build 19 / TestFlight & Android)**:
  - **Update Group `9778957d-6545-4d72-b8d7-393e734f92ec`** ([EAS Dashboard](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/9778957d-6545-4d72-b8d7-393e734f92ec) · iOS `01a1ba2e-5806-78fa-9614-b2d8657980d1` · Android `01a1ba2e-5806-711d-a1b8-2ca4a8235008`), superseding earlier November 8 groups `372319f0`, `e1e936f0`, and `5aa1d988`:
    1. **Presentation Mode (`ProjectorModal.tsx`) iOS Background/Foreground Crash Fix & Landscape Viewport Sizing (`a921214`, `84845e0`)**:
       - Removed all `ScreenOrientation.lockAsync` / `unlockAsync` calls on iOS (`app/_layout.tsx`, `components/ProjectorModal.tsx`). Calling `expo-screen-orientation` on iOS while a `fullScreen` `<Modal>` was mounted triggered an `EXScreenOrientationRegistry` thread-safety crash + `UIApplicationInvalidInterfaceOrientation` exception when backgrounding and foregrounding the app.
       - Replaced iOS manual landscape rotation in `ProjectorModal.tsx` with a pure `90deg` view transform (`useTransformLandscape`) using `flex: 0, width: windowDims.height, height: windowDims.width, maxHeight: windowDims.width` on `styles.root` so React Native's Yoga layout engine does not stretch the rotated container to `852×852`, keeping the top `Salir` button, stanza counter, auto-sized lyrics, and bottom controls toolbar 100% inside the visible screen.
    2. **Centered Single-Line Report Error Link (`app/hymn/[id].tsx`, `a921214`)**:
       - Added `numberOfLines={1}`, `adjustsFontSizeToFit`, `minimumFontScale={0.82}`, `alignSelf: 'center'`, and `textAlign: 'center'` to `footerReportBtn` / `footerReportText` so `"¿Encontraste un error? Reportar por correo"` stays centered on a single line.
    3. **Hymn 198 Chorus Lyric Fix (`data/alabanzasPaginas.js`, `docs/`, `a921214`)**:
       - Fixed `"Estaba esparcid"` → `"Estaba esparcido"` in Hymn 198 (`El Señor Jesús Está Llamando`) and regenerated `docs/data/hymns-data.js`, `docs/himno/198/index.html`, and `docs/hymn/198/index.html`.
    4. **Automatic Foreground OTA Updates (`app/_layout.tsx`, `bb91e3e`)**:
       - Added a foreground `AppState` listener in `ThemedStack` that calls `Updates.checkForUpdateAsync()` → `Updates.fetchUpdateAsync()` → `Updates.reloadAsync()` whenever the app opens or resumes (`AppState === 'active'`), safely skipping `reloadAsync()` while hymn audio is actively playing (`isPlayingRef.current === true`).
    5. **Per-Hymn Offline Audio Cache Invalidation (`data/audioRegistry.native.ts`, `data/audioRegistry.ts`, `audio/offline-audio.ts`, `d6c337d`)**:
       - Added `AUDIO_REVISIONS: Record<string, number>` and `getHymnAudioRevision(hymnId)`. When a recording on Cloudflare R2 is fixed/replaced, bumping its revision in `AUDIO_REVISIONS` (e.g. `'198': 2`) appends `?v=2` to the remote URL, stores the local file as `hymn_198_v2.m4a`, deletes the superseded `hymn_198.m4a` during `refreshOfflineAudio()`, and automatically re-downloads the updated recording in the background.
- **Planned for Future Native Build (Saved for Later)**:
  - **Custom App Icon Switcher (DuckDuckGo-style)**: Requires a native build (`eas build`) with `expo-alternate-app-icons` (or equivalent config plugin) registering alternate icons in iOS `Info.plist` (`CFBundleAlternateIcons`) and Android `AndroidManifest.xml` (`<activity-alias>`). Once pre-bundled in a future native release, the Settings picker UI and icon unlocking can be managed via OTA.

### November 7, 2026 — Liquid Glass `AppIcon.icon`, `Favoritos` Top Safe-Area Fix, iPad (`supportsTablet: true`) Compatibility & Privacy Policy Update (Committed for Mac Local/EAS Build)

- **Liquid Glass App Icon (`himnario/assets/images/AppIcon.icon`, `icon-composer-svgs/`, `himnario/app.json`)**: Extracted 5 `1024 × 1024` vector SVG layers (`00-background.svg` through `04-EBP.svg`) from `white-ios-logo.ai`, composed `AppIcon.icon` in Apple's Icon Composer (Default, Dark, Clear, and Tinted appearances), placed it at `himnario/assets/images/AppIcon.icon`, and configured `"ios": { "icon": "./assets/images/AppIcon.icon" }` in `himnario/app.json`.
- **iOS `Favoritos` Top Gap Fix (`himnario/app/(tabs)/_layout.tsx`)**: Added `overrideScrollViewContentInsetAdjustmentBehavior: false` to the `favorites` `<NativeTabs.Trigger>` (matching `home` and `settings`), eliminating the double top safe-area gap above the `Mis Favoritos | Listas de Reproducción` sub-tab bar on iOS.
- **iPad / Tablet Support (`himnario/app.json`, `app/_layout.tsx`, `components/ProjectorModal.tsx`, `app/(tabs)/*.tsx`, `components/VerseCard.tsx`, `app/hymn/[id].tsx`)**: Enabled `"supportsTablet": true` under `"ios"` in `app.json`, unlocked orientation rotation on iPad (`Platform.isPad`) while keeping phones locked to `PORTRAIT_UP`, added `50pt` top clearance on iPad for the iPadOS floating top tab bar pill, set `miniPlayerBottom` to `pillBottom` on iPad, and added `maxWidth: 780` centered containers on iPad.
- **Privacy Policy Polish (`docs/privacy.html`)**: Updated Section 5 (*Aplicación móvil* / *Mobile App*) in Spanish and English to explicitly cover both phones and tablets (`iPhone, iPad, or Android`) and bumped the update date to **November 2026**.

### November 6, 2026 (Night) — Apple Books `Inicio` Redesign, iOS `New York` + `SF Pro` Fonts, Leather Hymnal Cover, Unified `Favoritos` Scroll Header & Swipeable Rounded-Rect `MiniPlayer` OTA

Published to both iOS (`production`) and Android (`preview`) on runtime `1.1.0`:
- **iOS `production` update group**: `932e18c6-dbb1-42a9-9a87-dd95302d8aff`; update `01a1b4a1-cda5-7478-b84b-3e1bbeea8ea8`.
- **Android `preview` update group**: `8f7cadb9-d816-4ebe-ba3c-1be419bdea46`; update `01a1b4a2-a344-7326-bb2d-d6e8654e8c7c`.
- **Summary of included changes**:
  - **Interactive iOS 26 Liquid Glass Header Capsule (`HomeHeaderActions.tsx`, `GlassSurface.tsx`, `AppMenuIcon.tsx`)**: Enabled `isInteractive` on `<GlassSurface>`, removed the middle divider line and outer `overflow: 'hidden'` clipping on iOS so UIKit's native fluid stretch animation renders cleanly, and increased SF Symbol weights/sizes (`magnifyingglass` `22pt`, `ellipsis` `23pt`, `weight="bold"`).
  - **Platform Typography (`app/_layout.tsx`, `assets/fonts/ios/`)**: Bundled Apple's `New York` serif (`NewYork-*.ttf`) and `SF Pro Text` (`SFProText-*.otf`) on iOS mapped to `Newsreader_*` and `PublicSans_*`, while preserving `Newsreader` + `Public Sans` on Android.
  - **Apple Books `Inicio` / `Home` Layout & Leather Hymnal Cover (`app/(tabs)/home.tsx`, `components/VerseCard.tsx`, `assets/images/hymnal-leather-cover.jpg`)**: Renamed the top header to `"Inicio"` / `"Home"`, replaced the solid burgundy pill with an Apple Books `"Continue"`-style card featuring the custom burgundy leather hymnal cover (`54×80pt`), and styled `Inicio` sections as full-bleed top-to-bottom `<LinearGradient>` bands (`['#1C1C1E', '#0B0B0C', '#000000']` in Dark Mode; `['#FFFFFF', '#F7F7FA', '#EAEAEF']` in Light Mode).
  - **Unified `Favoritos` Scroll-Fade Header (`app/(tabs)/favorites.tsx`)**: Unified Android and iOS on the shared `Animated.ScrollView` + `scrollY` fade-out and upward slide header, fixing Android's non-collapsing header and sub-tab overlap.
  - **Swipeable Rounded-Rectangle `MiniPlayer` (`components/MiniPlayer.tsx`, `components/MusicPlayer.tsx`)**: Changed `MiniPlayer` from a `100pt` stadium pill to a clean rounded rectangle (`borderRadius: 16` on iOS, `18` on Android, matching `MusicPlayer` collapse interpolation) and added a `Gesture.Pan().activeOffsetY(-8)` upward swipe gesture in addition to tap to expand the full `MusicPlayer`.

### November 6, 2026 — Authorized Platform Polish OTA (iOS `production` & Android `preview`)

Published after Isaac authorized OTA testing for the latest visual fixes (explicit iOS native-menu SF Symbol colors, iOS-only 32pt tab assets, iOS glass pill mini-player, and Android dark mini-player website gradient `linear-gradient(155deg, #2b2b2b, #171717 70%)`). Live checks confirmed iOS build 17 (`fc6d5e27`) finished on `production`/runtime `1.1.0` and Android APK (`9f2eccb4`) finished on `preview`/runtime `1.1.0`; channels point to their same-named branches.

- **Android `preview` update group**: `afa55c01-fafa-4e65-8d75-08bcfe2dd478`; update `01a1b2e0-833d-712d-a64a-80f12fdc8660`.
- **iOS `production` update group**: `e7e7584d-f5c5-4626-aa57-ee480ffe49e5`; update `01a1b2e1-2d3b-73ef-94a2-101b518e1302`.
- Both fresh platform exports and EAS publications succeeded. Android uploaded 1 asset, iOS 25, each reusing 102 existing assets. No audio catalog re-upload, native rebuild, store submission, Git commit or website deployment.
- iOS `production` also targets compatible App Store installations. Runtime matching (`1.1.0`) is not proof of native module equivalence across older `1.1.0` binaries (though `HomeHeaderActions.tsx` guards `MenuView` with `UIManager.hasViewManagerConfig('MenuView')` and `GlassSurface.tsx` guards `ExpoGlassEffect` so pre-Build-17 binaries safely fall back). Actual phone launch, menu symbols, tab sizing and mini-player glass/gradient still require device verification. See `guides/APP-EDITING-ANALYSIS.md` for changed files and device checklist.

### November 5, 2026 (Night) — Native Menu (`@react-native-menu/menu`), Full-Res Cover, Stable Seek & Index Scrubbing Rebuild

Includes the joined Home header capsule (`HomeHeaderActions.tsx`), native `@react-native-menu/menu` (`2.0.0`) module, full-resolution cover decoding (`MusicPlayer.tsx`), stable seek slider (`ProgressSection`), and `requestAnimationFrame` catalog/index scrubbing (`hymns.tsx`).

- **Android `preview-arm64` (APK)**: [build 9f2eccb4](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/9f2eccb4-3f95-423f-b88a-0a8ccc2c4860) · [Download APK](https://expo.dev/artifacts/eas/qgaKiHjywocNarS-cS4MRiBbDPuziLy3j7ARC0GRobM.apk)
- **iOS `production`, build 17**: [build fc6d5e27](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/fc6d5e27-d1f7-44ac-b4ef-0ac8b3dd95e1) · [IPA](https://expo.dev/artifacts/eas/CitxrsGsa1FQ_DztuzAoqkQzHAggqFkYrAcmOgjXMZU.ipa)
- **TestFlight Auto-Submission**: [submission ba7d443f](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/ba7d443f-f1e8-4900-a250-7f926e67e8e2) (`FINISHED`; automatically queued—do not submit manually).

### November 5, 2026 (Evening) — Regression Repair Rebuild (Restored iOS NativeTabs, Frosted Surfaces & Brand Logos)

Restored iOS `NativeTabs` glass bar (keeping custom swipe pager Android-only), restored Home header fade, added `stableBackdrop` frosted backing, fixed full-player cover scaling, and rendered original-color green iMessage/WhatsApp PNGs.

- **Android `preview-arm64` (APK)**: [build 4d3297e8](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/4d3297e8-6d31-4b63-b003-3445e076cf2f) · [Download APK](https://expo.dev/artifacts/eas/Oxl_-oO0QDR-z5k2mZndPrxFYJjwMsPHgn6uKZMueAk.apk)
- **iOS `production`, build 16**: [build de9dc116](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/de9dc116-c333-481e-b15a-52f8c2e969bc) (auto-submitted to TestFlight).

### November 5, 2026 — full rebuilds requested after OTA testing release

Isaac explicitly requested new binaries, not only OTA updates. Both archives include the local Home menu, Settings scroll fade, native sharing and interactive tab/player gesture changes. Source remains version 1.1.0; no new dependency changes were introduced in this iteration. The November 2 builds already introduced the four native modules described above.

- Android `preview-arm64`: [build dc086d80](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/dc086d80-0fb3-4343-9c20-7f9f570c3da6), full APK rebuild.
- iOS `production`, build **15**: [build 462818a5](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/462818a5-0f60-42d7-84f7-67fe6380be3c).
- Automatic TestFlight submission: [bc5adfa3](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/bc5adfa3-b2c1-46a5-be7d-ac18e37a2357). Do not submit this binary again manually.
- Both native builds finished successfully. iOS automatic submission also returned `FINISHED` with no error; Apple may still process the build before displaying it in TestFlight. [Download the Android APK](https://expo.dev/artifacts/eas/IY5XSJkmFSJF_HSmGwY_VFsnKxE6qIPOwKYBrWrUdko.apk). EAS reported 97% of included build credits used at launch and pay-as-you-go billing beyond allowance.


### Latest builds — November 2, 2026 (Pacific, Round 3)

| Target | Result | Reference |
| --- | --- | --- |
| Android 1.1.0 (`preview-arm64`, build `5`) | `FINISHED` | [EAS build](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/4ca994b5-54e5-4330-a40c-2e0fa8937bf8) · [APK](https://expo.dev/artifacts/eas/iG-U4stwTugrJRUaelf4Aa1SsihSXAhyUo_6AByOd5k.apk) |
| iOS 1.1.0 (build `14`, `production`) | `FINISHED` / TestFlight auto-submitted | [EAS build](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/cba76d98-6f9f-459d-bca0-61c20996f612) · [IPA](https://expo.dev/artifacts/eas/1k4LoFGmO6wMcoNEZK7eb-I1Kys8EjIbUu_BEzotzQs.ipa) · [Submission](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/3e954b64-b36e-4533-b352-742f742ba427) |

### Latest builds — November 2–3, 2026 (Pacific, Round 3)

| Target | Result | Reference |
| --- | --- | --- |
| Android 1.1.0 (`preview-arm64`, build `5`) | Finished | [EAS build](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/4ca994b5-54e5-4330-a40c-2e0fa8937bf8) |
| iOS 1.1.0 (build `14`, `production`) | Finished | [EAS build](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/cba76d98-6f9f-459d-bca0-61c20996f612) · [Submission](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/d88be2ff-8533-4f93-bc42-df8e16ea7731) |

### Previous builds — November 2, 2026 (Pacific, Round 2)

| Target | Result | Reference |
| --- | --- | --- |
| Android 1.1.0 (`preview-arm64`, build `4`) | Finished | [EAS build](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/e0211458-bc25-455c-961c-0507edd9093f) |
| iOS 1.1.0 (build `13`, `production`) | Finished | [EAS build](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/92e3039c-c959-473d-9807-141f81091617) · [Submission](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/e94f0640-0fcd-40b9-bf81-97eb55e6b3a5) |

### Previous completed builds — November 2, 2026 (Pacific, Round 1)

| Target | Result | Reference |
| --- | --- | --- |
| Android 1.1.0 (`preview-arm64`, build `3`) | `FINISHED` | [EAS build](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/a9fe3ee0-e392-4308-b1b7-facc67642d26) · [APK](https://expo.dev/artifacts/eas/Tgs7Qxp1rI4AhU-h2QF7Xploi-suzaMcS6cZg6HoJE4.apk) |
| iOS 1.1.0 (build `12`, `production`) | `FINISHED` | [EAS build](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/0a349cae-f337-422b-97cd-4f301c76b746) · [IPA](https://expo.dev/artifacts/eas/Kqi0_hD61H4x-cY2ilQbPzFs26O4j9t4Y27AviAuDVU.ipa) · [Submission](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/9b46eb51-7535-48b7-98b4-4f2ef23d629c) |

### What changed in the November 2, 2026 builds

1. **Bottom Navigation Bar (`himnario/app/(tabs)/_layout.tsx`, `himnario/components/HomeTabIcon.tsx`, `himnario/assets/images/tab-home-*.png`, `himnario/theme/ThemeContext.tsx`)**:
   - Replaced the Home (`Inicio`) tab icon on both iOS (`NativeTabs` bottom-aligned template PNGs `@1x`/`@2x`/`@3x`) and Android (`HomeTabIcon` SVG) with the custom rounded house with an arched doorway.
   - Fixed initial iOS tab label dropping by unifying `sharedTriggerOptions` with native bold typography (`fontWeight: '700'`, `fontSize: 11`) and negative vertical title position adjustment (`vertical: -3.5`).
   - Styled Android bottom bar in the clean Hallow app style (`PublicSans_700Bold`, `11.5px`, positioned tightly `1px` underneath the icons).
   - Synced native OS appearance so nav bars switch cleanly between dark and light mode.
2. **Apple Books-style Home Header & Larger Glassmorphic Search Button (`himnario/app/(tabs)/home.tsx`)**:
   - Left-aligned bold serif **`Himnario`** title with smooth scroll fade-out.
   - Enlarged top-right glassmorphic search button (`50×50`, `borderRadius: 25`, `26px` icon).
3. **Instagram-Style Horizontal Tab Swiping (`himnario/components/TabSwipeWrapper.tsx`)**:
   - Swiping left/right transitions smoothly between `Inicio` ↔ `Himnos` ↔ `Favoritos` ↔ `Ajustes`.
4. **Android Projector Modal Toolbar Overflow Fix (`himnario/components/ProjectorModal.tsx`)**:
   - Compacted font-size stepper and utility button layout so all buttons (including fullscreen on the far right) fit cleanly within Android screens.
5. **Cleaned Up Search & Filter Chips (`himnario/app/(tabs)/hymns.tsx`)**:
   - Removed `Todo / Título / Letra / #` scope chips and `Con audio` filter, leaving only the category chips and results count pill.
6. **`Himnos | Coritos` Switch in `Índice` (`himnario/app/(tabs)/hymns.tsx`)**:
   - Segmented toggle at the top of Índice switches both the alphabetical index list and the right A–Z scrollbar between Hymns and Choruses.
7. **Lyric Fixes (`himnario/data/alabanzasPaginas.js`, `docs/data/hymns-data.js`, `docs/hymn/`)**:
   - Fixed lowercase singular `"dios"` references in Hymns 6, 204, 222, 248, 249, and the Chorus of Hymn 409.

See [Google Play status](guides/GOOGLE-PLAY-RELEASE-PLAN.md) and the [project overview](README.md).


## Security & Email-Auth Rebuild (`runtimeVersion: "2.0.0-securestore-1"`, November 15, 2026)

- **Why a new `runtimeVersion` (`2.0.0-securestore-1`) was required:** Adding `expo-secure-store` introduces native iOS Keychain / Android Keystore code. Setting `runtimeVersion` to `2.0.0-securestore-1` keeps the user-facing version at `2.0.0` while preventing earlier `2.0.0` binaries from downloading an incompatible OTA bundle.
- **Android (`preview-arm64` APK):** `45c31c43-e36e-4952-a15a-238ac2c1521c` — `https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/45c31c43-e36e-4952-a15a-238ac2c1521c`
- **iOS (`production`, Build `22`):** `a72551f5-58d3-403c-b8d6-589f048c0ad6` — `https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/a72551f5-58d3-403c-b8d6-589f048c0ad6`
- **iOS App Store Connect Auto-Submit:** `c1d9bbc6-4df7-4301-bb98-965a42c4d974` — `https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/c1d9bbc6-4df7-4301-bb98-965a42c4d974`
- **Post-Build-22 OTA (`production` & `preview`, runtime `2.0.0-securestore-1`):** `f2dae896-2d5b-4ad6-96c9-b49e3249ae4a` — `https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/f2dae896-2d5b-4ad6-96c9-b49e3249ae4a`
- **Next Native Build Recommendation (`Build 23+`):** Rebuild Android/iOS natively whenever convenient so the binary itself is free of the now-deleted `assets/fonts/ios/` files (`ITMS-91182` clean) and natively embeds OTA `f2dae896`.
