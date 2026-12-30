# App editing

## December 29, 2026 — Unified iOS 26 Apple Music MiniPlayer, Universal Sideways MusicPlayer Orientation & Oyelo/iPhone Duo 2-Pane Companion Stage (Pending Native iOS Build)

- **Changes:**
  - **Unified iOS 26 Mini-Player & Hymn Reader Dock (`himnario/components/MiniPlayer.tsx`, `himnario/app/_layout.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/utils/playerPresentation.ts`, `himnario/utils/gestureMotion.ts`):**
    - Unified `MiniPlayer` (`variant="floating"`, `variant="accessory"`, and new `variant="inline-dock"`) on iOS to share the sleek iOS 26 Apple Music Liquid Glass capsule aesthetic (`borderRadius: 27`, `34×34` rounded artwork, crisp SF Pro title, `#/E · credit` subtitle, borderless `play/pause` + `forward` SF Symbols), adding an Oyelo-inspired `MarqueeTitle` for long hymn names and an isolated `MiniPlayerProgressHairline`.
    - Centered wide/landscape floating capsules using asymmetric safe-area bounds (`computeSafeCenteredHorizontalFrame`, `maxWidth: 480`) to stay clear of Dynamic Island and iPhone Duo's vertical control rail.
    - Eliminated the duplicate stacked Play button on Portrait Hymn Reader (`AnimatedEqualizer` when the open hymn is already active in `MiniPlayer`) and replaced the stacked landscape floating bar with a single unified low-profile horizontal `<GlassGroup>` dock (`< prev` · `inline-dock MiniPlayer` · `AA | 🌙` · `next >`).
  - **Universal Sideways Orientation Coordinator (`himnario/utils/readerOrientationSync.ts`, `himnario/app/_layout.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/ProjectorModal.tsx`, `himnario/components/MusicPlayer.tsx`):**
    - Added single-source-of-truth priority arbiter (`resolveEffectiveOrientationMode`: `ProjectorModal > Full-Screen MusicPlayer > Focused Hymn Reader > Portrait`) so opening the MusicPlayer from any tab or pushed screen unlocks smooth sideways rotation (plus 1-tap *"Girar a horizontal"* in portrait `•••` menu when iOS Rotation Lock is ON) and hidden `<ProjectorModal visible={false} />` mounts never clobber orientation.
  - **Native SwiftUI Sideways & iPhone Duo Player (`himnario/modules/native-music-player/ios/*`, `himnario/modules/native-music-player/index.ts`, `himnario/components/MusicPlayer.tsx`, `himnario/context/LanguageContext.tsx`):**
    - Added `lyricsStanzas`, `onSwitchLandscape`, `NativePlayerLyricsStage` (scrollable church-legible serif lyrics with gentle playback stanza highlight, 3.2s user-scroll pause, soft vertical edge mask, and 1-tap `Proyectar` / `Abrir lectura` chips), `NativeEmbeddedQueueStage` (inline Up Next hymn list with live equalizer), `NativePlayerMarqueeTitle`, and `NativeSystemVolumeControl` (`MPVolumeView` hardware volume slider linked via `MediaPlayer`).
    - Added compile-safe iOS 27.1+ iPhone Duo `ArrangementView` + `reservedRegions(kind: .division)` fold support (`HAS_ARRANGEMENT_VIEW` enabled automatically via `NativeMusicPlayer.podspec` on `iphoneos27.1+` SDKs) for seated/tabletop horizontal folds (lyrics above hinge, controls below) and unfolded book poses, with a seamless 2-pane `HStack` + `.scrollBounceBehavior(.basedOnSize)` controls deck on iOS 26 / standard iPhones.
    - Brought the React Native fallback (`MusicPlayer.tsx`) to full sideways 2-pane parity (`Letra` / `En cola` / `Portada`) and added bilingual `es`/`en` keys in `LanguageContext.tsx`.
  - **Tests (`scripts/test-player-presentation.cjs`, `scripts/test-gesture-motion.cjs`):** Added regression tests for asymmetric safe-area centering, dual-pane sideways geometry, orientation priority arbitration, and SwiftUI/podspec Duo structural checks.
- **Published:** Not yet published — native Swift changes in `himnario/modules/native-music-player/ios/` require a new iOS EAS build (`runtimeVersion` bump if shipping alongside existing TestFlight builds).
- **Verification:** `tsc --noEmit` (`0` errors), all `scripts/test-*.cjs` suites (`PASS`), `node scripts/test-web-search.js` (`761/761 PASS`), `python scripts/audit-secrets.py` (`PASS`), and `eslint` across all 10 changed TypeScript files (`0` errors). Swift compilation (`NativeMusicPlayer`) and physical device / iPhone Duo Simulator verification remain pending the next iOS native build.

---

## December 22, 2026 — Exclude Signed-In User from `My church` Friends Tab & Scope `Pending` Badge Strictly to Outgoing Requests (`2.1.0-sdk58-1` iOS OTA #63)

- **Changes (`himnario/components/screens/FriendsScreen.tsx`, `himnario/components/FriendsPanel.tsx`):**
  - Filtered out the signed-in user (`person.id !== user?.id && person.friendStatus !== 'self'`) from `churchMembers` in both `FriendsScreen.tsx` and `FriendsPanel.tsx`, and restricted the `Pending` pill strictly to `status === 'outgoing'`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #63 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29fb1-45a6-79fc-a18e-38544ca18ea0`** (group `e0c2b9cc-a286-4a61-8d37-4c1e4e17469e`, commit `d24c1be`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint --quiet` (`0` errors), and Metro iOS export (`2,700` modules, `8.5 MB` HBC bundle, `144` assets).

---

## December 22, 2026 — 1-Tap Notifications & Friend Requests in Account Sheet, Direct Profile Tap & Complete Notification Routing (`2.1.0-sdk58-1` iOS OTA #62)

- **Changes (`himnario/components/AuthSheetSwiftUI.tsx`, `himnario/components/AuthSheet.tsx`, `himnario/components/screens/MyProfileOverview.ios.tsx`, `himnario/app/my-profile.tsx`):**
  - Added a direct **`Notificaciones`** row (with live red count & `bell.badge`) and conditional **`Solicitudes de amistad`** row (whenever pending friend requests exist) immediately below the account card in `Cuenta` (`AuthSheetSwiftUI.tsx` & `AuthSheet.tsx`), wired tapping your name card straight to `/member/[id]`, and refreshed notifications on sheet open.
  - Replaced `"Ver cómo me ven otros"` in `MyProfileOverview.ios.tsx` with **`Mi perfil`** + live-badged **`Notificaciones`** and **`Amistades`** rows so there is no dead end when navigating from **Ajustes**, and completed `community` and `home` notification tap routing in `app/my-profile.tsx`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #62 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29fac-778c-725a-a336-38d5297f6950`** (group `d1255f9a-3963-4ccb-bfe9-dc2fbe60345c`, commit `306282b`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint --quiet` (`0` errors), all **23/23** `node --test scripts/test-*.cjs` suites, and Metro iOS export (`2,700` modules, `8.5 MB` HBC bundle, `144` assets).

---

## December 22, 2026 — Fix `FriendsScreen` iOS Crash (Remove Circular `.ios.tsx` Self-Re-Export, Remove Nested Pressables & Add Permanent CI Guard) (`2.1.0-sdk58-1` iOS OTA #61)

- **Changes (`himnario/components/screens/FriendsScreen.ios.tsx` [deleted], `himnario/components/screens/FriendsScreen.tsx`, `himnario/app/my-profile.tsx`, `himnario/app/member/[id].tsx`, `scripts/test-platform-self-imports.cjs`, `scripts/test-community-chat.cjs`):**
  - Deleted `FriendsScreen.ios.tsx` so Metro on iOS no longer resolves `'./FriendsScreen'` back to itself (`undefined` export causing an instant Hermes crash when opening **Amistades**).
  - Hardened `FriendsScreen.tsx` & `my-profile.tsx` by removing nested `<Pressable>` elements in friend rows, adding defensive array/null guards across friend/request/church lists, returning a clean `<>` fragment on iOS so UIKit binds scroll-under blur directly to `ScrollView`, and pruning unused styles from `app/member/[id].tsx`.
  - Added permanent CI guard `scripts/test-platform-self-imports.cjs` (scanning all `*.ios.*` / `*.android.*` files for circular runtime self-imports) and synced `scripts/test-community-chat.cjs`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #61 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29f82-6b35-7d43-9dd9-213a9f15ba26`** (group `94277aae-ca1c-4135-a0a7-3eb40eb78cfc`, commits `e804fa8` + `db15ff3`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint --quiet` (`0` errors), all **23/23** `node --test scripts/test-*.cjs` suites + `test-web-search.js` (`761/761`), and Metro iOS export (`2,700` modules, `8.5 MB` HBC bundle, `144` assets).

---

## December 22, 2026 — Concise Instagram-Style Profile & Friends List, Unified Edit Profile, Clean My Church & Single-Card Iglesia Hub (`2.1.0-sdk58-1` iOS OTA #60)

- **Changes (`himnario/app/member/[id].tsx`, `himnario/components/screens/FriendsScreen.tsx`, `himnario/components/screens/FriendsScreen.ios.tsx`, `himnario/app/my-profile.tsx`, `himnario/components/screens/ProfileSubPages.ios.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Simplified `app/member/[id].tsx` by removing the permanent `[ Como amistad | Como público ]` segmented bar, floating role pill, and `"Miembro desde…"` date noise; added a floating Notification bell (with live unread badge) on own profile, switched self actions to an equal 2-button `[ Editar perfil ]` + `[ Compartir perfil ]` bar, wired tapping `Amistades` in the 3-column stats card straight to `/my-profile/friends`, and narrowed own profile tabs to just `Favoritos` and `Iglesia`.
  - Rebuilt `FriendsScreen.tsx` (re-exported by `FriendsScreen.ios.tsx`) and `my-profile.tsx` into a clean flat Instagram-style Friends screen with a top-right `+👤` Invite/QR button (replacing the shield button and giant Invite/QR pills), full-width underline tabs (`N Amistades` | `N Mi iglesia`), single pill search bar filtering both tabs, pinned expandable `Solicitudes de amistad` row, and flat edge-to-edge rows (`Ver` / `Agregar` + `×`).
  - Consolidated Photo, Name, `Mi iglesia`, `Ministerio`, `Coro`, 3 concise 1-line `Privacidad` switches, and `Bloqueados` inside `Editar perfil` (`ProfileSubPages.ios.tsx` & `my-profile.tsx`); simplified `Mi iglesia` by removing `"United States · "`, verbose helper paragraphs, and duplicate `VISIBILIDAD` controls; and collapsed `Iglesia` (`CommunityHub.tsx`) from 7 rows to 1 single `MI PERFIL` card plus a top-right Notification bell.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #60 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29f79-daa9-7a03-8599-dca300b46828`** (group `8b8fd119-04e4-4551-8097-0050b1cef5e9`, commit `e07ae87`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint --quiet` (`0` errors across all 7 touched files; `0` warnings on `FriendsScreen.tsx` & `FriendsScreen.ios.tsx`), and Metro iOS export (`2,700` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 22, 2026 — Music-Free Title-Only Community SVGs, Reddish Sacred Ink Templo Mayor Sky, Unified Profile + Amistades Card & Member Swipe-Back Stack Fix (`2.1.0-sdk58-1` iOS OTA #59)

- **Changes (`himnario/components/CommunityChannelArtwork.tsx`, `himnario/components/CommunityChatShowcaseCard.tsx`, `himnario/components/TemploMayorArtwork.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/app/member/[id].tsx`, `scripts/test-community-chat.cjs`):**
  - Removed all music note symbols and staff curves from the **Himnos** open-book SVG (`variant="banner"` and `variant="icon"` in `CommunityChannelArtwork.tsx`), warmed **Testimonios** dark mode toward charcoal-burgundy, and stripped the `COMUNIDAD` eyebrow and card subtitles from `CommunityChatShowcaseCard.tsx` leaving clean editorial titles (`Testimonios`, `Himnos`, `Peticiones`) and top-right badges.
  - Replaced the purple-ish dark sky and cool blue light sky in `TemploMayorArtwork.tsx` (and matching `skyTopColor` in `CommunityHub.tsx` + `ProfileCoverBanner` in `app/member/[id].tsx`) with warm Sacred Ink reddish-burgundy palettes (`#260B0E → #431318 → #702429` Dark / `#EAD8D5 → #F2E5E1 → #F8ECE4` Light).
  - Combined the separate `CÓMO TE VEN OTROS` card and `Amistades` / `Notificaciones` card on **Iglesia** (`CommunityHub.tsx`) into one concise `COMUNIDAD` card (Profile row + `Amistades` + `Notificaciones`), added a 1-tap `Agregar amistad` shortcut inside own profile's `Amistades` tab (`app/member/[id].tsx`), removed `Privacidad` from the `···` menu, and switched `openOtherMember` from `router.replace()` to `router.push()` so swipe-back returns cleanly to the previous member's profile.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #59 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29f45-90e8-79e6-b147-8250bc415d01`** (group `9a0f88d7-feee-4c78-b3fb-82e818f816b1`, commit `2703bdd`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all touched files; `0` warnings on `CommunityChannelArtwork.tsx`, `CommunityChatShowcaseCard.tsx`, `TemploMayorArtwork.tsx`, `CommunityHub.tsx`), all 22 `scripts/test-*.cjs` suites (`258/258 PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,551` files), and Metro iOS export (`2,700` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 19, 2026 — Full-Width Scrollable `Índice` Pills, Swipeable Editorial Community SVG Carousel & Reworked Member Profile (`2.1.0-sdk58-1` iOS OTA #58)

- **Changes (`himnario/app/(tabs)/hymns.tsx`, `himnario/components/CommunityChannelArtwork.tsx`, `himnario/components/CommunityChatShowcaseCard.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/app/member/[id].tsx`, `himnario/context/LanguageContext.tsx`):**
  - Moved the `Índice` `[Todos | Himnos | Estribillos | Coritos]` horizontal pill bar out of `FlatList.ListHeaderComponent` to full screen width directly above `indiceBody` (eliminating the 36pt right-edge clip beside the A–Z sidebar), adjusted `indexLayouts` (`offset = 0`) & `scrubberTopClearance = 8`, removed `isInteractive` from the pill `GlassSurface` so UIKit doesn't hijack horizontal drags, enabled `directionalLockEnabled`/`nestedScrollEnabled`/`alwaysBounceHorizontal`, auto-centered tapped pills, and expanded `TabSwipeWrapper`'s ignored header zone (`insets.top + ipadTopOffset + 210`).
  - Added full-bleed landscape `variant="banner"` (`280×176`, cross-free, adaptive Light & Dark) editorial SVG illustrations to `CommunityChannelArtwork.tsx` (`Testimonios`, `Himnos`, `Peticiones`) and redesigned `CommunityChatShowcaseCard.tsx` into a full-bleed horizontal snapping carousel (`~72%` viewport card width with clean peeking cards, editorial serif section header + `Ver todo`, live top-right message-count pills, 1-tap open into `/community-chat`, and `TabSwipeWrapper` swipe guard in `CommunityHub.tsx`).
  - Reworked `app/member/[id].tsx` into a calm, simplified user profile layout: full-bleed cross-free misty-horizon SVG banner (`ProfileCoverBanner`) with floating `<` and `···` Liquid Glass circles, left-aligned overlapping `82pt` avatar (with verified Obispo seal or self camera edit badge), single optional role badge, bold left-aligned name + 1-line subtitle, full-width primary action pill + circular native Share button, preserved native SwiftUI `Como amistad | Como público` self-preview bar, unified tappable stats card (`Favoritos` · `Amistades` · `Iglesia`), editorial underline tab bar with inline counts, soft circular-icon empty states, and on-demand inline filter only for lists > 6 items.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #58 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29250-3ca5-7e8f-b263-414e981fc3e9`** (group `3930aee4-a0fe-4c6d-b1de-2f0dd8985565`, commit `c856e13`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all touched files; `0` warnings on `CommunityChatShowcaseCard.tsx`, `CommunityChannelArtwork.tsx`, `CommunityHub.tsx`), all 22 `scripts/test-*.cjs` suites (`258/258 PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,551` files), and Metro iOS export (`2,700` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 19, 2026 — Snackbar Colors & Natural Copy, Native Inset-Grouped `VerseCard` Sheet, Liquid Glass Hymnal Cover Picker & `Índice` `Todos` Pill (`2.1.0-sdk58-1` iOS OTA #57)

- **Changes (`himnario/components/ToastCapsule.tsx`, `himnario/components/AddHymnsPickerModal.tsx`, `himnario/components/HymnRowLink.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/components/AppShareSheet.tsx`, `himnario/components/CommunityModeration.tsx`, `himnario/components/CommunityProfile.tsx`, `himnario/components/VerseCard.tsx`, `himnario/components/HymnCoverPopover.tsx`, `himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/PlaylistDetailScreen.tsx`, `himnario/context/FavoritesContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/app/(tabs)/hymns.tsx`):**
  - Polished snackbar surfaces & colors across `ToastCapsule` and inline sheets (`#1C1C1E` charcoal + white `#6E1619` Undo pill in Light Mode; `#F8F5F0` warm white + solid Sacred Ink `#6E1619` Undo pill in Dark Mode), replaced `"Quitado"` with natural Spanish (`"Eliminado de Favoritos"` / `"Eliminado de la lista"`, explicit `"Restaurado"` toasts, and destination-specific add banners), and added idempotent `addFavorite`/`removeFavorite` in `FavoritesContext.tsx`.
  - Redesigned all 3 pages of `VerseCard.tsx`'s customization sheet into clean native iOS inset-grouped cards, fixed header title collision & bottom scroll clipping, rebuilt offline storage cards into clean 2-row cards with full-width actions, placed `Usar fondo predeterminado (tema)` cleanly at the top of the backgrounds list, and switched 3D emblem cover thumbnails (`is3D`) to transparent `contain` rendering.
  - Added floating iOS 26 Liquid Glass `HymnCoverPopover.tsx` wired to tapping the hero hymnal cover in `FavoritesScreen.tsx`, letting users preview and 1-tap switch between the bundled leather cover and all 4 Cloudflare R2 cloud covers (`expo-image` disk cache, offline/cloud status, 3D `contain` hero rendering).
  - Added **`Todos`** (`All`) as the first and default category pill in `Índice` (`himnario/app/(tabs)/hymns.tsx`, `LanguageContext.tsx`), merging all hymns, estribillos, and coritos alphabetically with `E`-prefixed chorus numbers (`E1`, `E27`), balanced 4-pill spacing, and a vertically centered `ÍNDICE ALFABÉTICO GENERAL` header.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #57 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29168-cff4-73da-b4ff-4df1dd9c9bd1`** (group `7640638a-86b8-4453-8a53-150c0aeff140`, commit `c5a3f25`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all touched files; `0` warnings on `HymnCoverPopover.tsx`), all 22 `scripts/test-*.cjs` suites (`258/258 PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,551` files), and Metro iOS export (`2,700` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 19, 2026 — Restored Community SVG Illustrations & Classic MusicPlayer Feel w/ Chat Bridged to Community Hymns (`2.1.0-sdk58-1` iOS OTA #56)

- **Changes (`himnario/components/CommunityChannelArtwork.tsx`, `himnario/app/community-chat.tsx`, `himnario/components/CommunityChatShowcaseCard.tsx`, `himnario/components/MusicPlayer.tsx`, `scripts/test-community-chat.cjs`):**
  - Restored `CommunityChannelArtwork.tsx` (the 3 cross-free sanctuary/hymnal SVG illustrations for `Testimonios`, `Himnos`, `Peticiones`) across `app/community-chat.tsx` and `CommunityChatShowcaseCard.tsx` with a crisp white/Sacred Ink active ring, keeping the cleaner de-AI'd layout (top-right `info.circle` Guidelines button, no left-accent serif quote block, single compact count + `Recientes · Populares` row, Apple-style hymn link cards, and neutral iMessage composer).
  - Restored the classic `MusicPlayer.tsx` layout and feel (containerless evenly-spaced engagement row with `👍`, `👎`, `💬` Chat, `Projector` + `42pt` `❝ Lyrics` pill, `74×74` Play/Pause button, full-size transport controls, and classic bottom bar with `🌙` Sleep Timer) while bridging the **`💬` Chat** button directly to `/community-chat?channel=church-himnos&hymnId=<id>` (zero `VerseDiscussionSheet`).
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #56 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29037-5eed-78f4-b325-8933638866fd`** (group `0e4ddd10-04d7-4d28-9740-66ade0991b26`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 22 `scripts/test-*.cjs` suites (`258/258 PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,550` files), and Metro iOS export (`2,699` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 19, 2026 — MusicPlayer Sleep Timer & SF Symbols, Full-Width High-Contrast Reversible Undo Snackbars, Native iOS Segmented `Comunidad` & Clean `Iglesia`/`Profile` Polish (`2.1.0-sdk58-1` iOS OTA #55)

- **Changes (`himnario/components/MusicPlayer.tsx`, `himnario/components/ToastCapsule.tsx`, `himnario/utils/toast.ts`, `himnario/components/ActionToast.tsx`, `himnario/app/_layout.tsx`, `himnario/components/AddHymnsPickerModal.tsx`, `himnario/components/AddToPlaylistModal.tsx`, `himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/PlaylistDetailScreen.tsx`, `himnario/components/HymnRowLink.tsx`, `himnario/context/PlaylistsContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/components/AppShareSheet.tsx`, `himnario/components/CommunityModeration.tsx`, `himnario/components/CommunityProfile.tsx`, `himnario/components/screens/ProfileSubPages.ios.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/app/community-chat.tsx`, `himnario/components/CommunityChatShowcaseCard.tsx`, deleted `himnario/components/CommunityChannelArtwork.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/app/member/[id].tsx`, `scripts/test-community-chat.cjs`):**
  - Moved `MusicPlayer` Sleep Timer (`moon`/`moon.fill`) up into the top action pill strip alongside Like/Dislike and Lyrics, moved Projector (`tv`) down to the bottom utility row, and unified all player icons to crisp native SF Symbols (`AppMenuIcon`) with refined transport and utility sizing.
  - Redesigned `ToastCapsule.tsx` and every pop-up/modal confirmation across the app (`ActionToast`, `AddHymnsPickerModal`, `AddToPlaylistModal`, `ShareSheet`, `AppShareSheet`, `CommunityModeration`, `CommunityProfile`, `ProfileSubPages.ios`) into full-width high-contrast inverted rounded snackbar cards (`#F5F1EA` Warm Ivory on Dark Mode / `#1C191A` Espresso on Light Mode) with bidirectional reversible Undo (remove and fetch right back) across Add Hymns, Add to Playlist, Favorites, Playlists, and context menus; fixed sync-error toast in `hymn/[id].tsx` to `showErrorToast`.
  - Replaced clip-art SVG tiles (deleted `CommunityChannelArtwork.tsx`) and left-accent serif quote blocks across `community-chat.tsx` and `CommunityChatShowcaseCard.tsx` with a native iOS Segmented Control (`Testimonios` · `Himnos` · `Peticiones`), top-right `info.circle` Guidelines button, single compact count + `Recientes · Populares` sort row, Apple-style hymn link cards, and a clean neutral iOS Messages composer; included native SwiftUI segmented `Picker` in `member/[id].tsx` and clean native Apple Maps & split-row `"Cómo te ven otros"` footer in `CommunityHub.tsx`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #55 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a29025-dc04-73af-af21-fa74742b27bf`** (group `edcb1eca-aab7-4331-b8f2-de22c0ec7c01`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all touched files), all 22 `scripts/test-*.cjs` suites (`258/258 PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,549` files), and Metro iOS export (`2,698` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 18, 2026 — Retired Shared Playlists, 3-Channel `Comunidad` + Hymn Comment Bridge, 2-Tab `Amistades` w/ QR & Search, & `Iglesia` Self-Preview (`2.1.0-sdk58-1` iOS OTA #54)

- **Changes (`himnario/utils/friendsStore.ts`, `himnario/components/screens/PlaylistDetailScreen.tsx`, `himnario/components/screens/FriendsScreen.ios.tsx`, `himnario/components/FriendsPanel.tsx`, `himnario/components/MyProfileQrModal.tsx`, `himnario/utils/communityChat.ts`, `himnario/components/CommunityChannelArtwork.tsx`, `himnario/app/community-chat.tsx`, `himnario/components/CommunityChatShowcaseCard.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/MusicPlayer.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/app/member/[id].tsx`, `himnario/context/LanguageContext.tsx`, `scripts/test-community-chat.cjs`):**
  - Retired Shared Playlists from mobile stores & UI (`friendsStore.ts` no longer queries `/playlists/shared`; removed share-playlist buttons/modals/inbox rows from `PlaylistDetailScreen.tsx`, `member/[id].tsx`, `FriendsScreen.ios.tsx`, and `FriendsPanel.tsx`; Worker routes left passively intact for `v2.0.0`).
  - Streamlined `Comunidad` from 5 to 3 symmetric non-scrolling SVG bookplate channels (`Testimonios`, `Himnos`, `Peticiones`, routing legacy `church-gratitud` deep links safely to `church-testimonios`).
  - Kept `👍`/`👎` Likes on hymns & `MusicPlayer`, removed the empty per-hymn `VerseDiscussionSheet` from `app/hymn/[id].tsx` and `MusicPlayer.tsx`, and bridged the hymn Cloud menu's **`Comentar en Comunidad`** straight to `Comunidad → Himnos` with `hymnId` pre-tagged.
  - Upgraded `Amistades` (iOS & Android) to 2 clean tabs (`Mis amistades` & `Mi iglesia`), pinned incoming requests at the top, added 1-tap `Invitar enlace` + pure-SVG `MyProfileQrModal.tsx`, non-dead-end empty states, and live congregation search.
  - Added a live **`Cómo te ven otros`** identity card inside `CommunityHub.tsx` (`Iglesia` tab) and replaced the subtle self-preview chip in `app/member/[id].tsx` with a prominent iOS 26 segmented switcher (`Como amistad` | `Como público`) + live visibility explanation + 1-tap `Privacidad ›` shortcut.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #54 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28b52-eaaf-709a-a0d2-50e91948a981`** (group `83fd8e2a-1335-4ab4-aa39-64f23ee26f8f`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 14 touched files), all 22 `scripts/test-*.cjs` suites (`PASS`, including 5/5 in `test-community-chat.cjs`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,550` files), and Metro iOS export (`2,699` modules, `144` assets). On-device TestFlight `2.1.0` verification pending owner check.

---

## December 18, 2026 — Fixed `Populares` Chat Crash, Bespoke Editorial SVG Community Chat Redesign & Aligned Customize Text Chorus Preview (`2.1.0-sdk58-1` iOS OTA #53)

- **Changes (`himnario/components/CommunityChannelArtwork.tsx`, `himnario/utils/communityChat.ts`, `himnario/app/community-chat.tsx`, `himnario/components/CommunityChatShowcaseCard.tsx`, `himnario/components/CustomizeReadingSheet.tsx`, `himnario/app/_layout.tsx`, `scripts/test-community-chat.cjs`):**
  - Fixed fatal `Populares` tap crash by adding type-safe `rankPopularHymns()` (properly wrapping raw hymns in `{ hymn }` before `rankByLikes`), added defensive `createRequestId()` fallback, guarded `router.canGoBack()`, eliminated nested `Pressable`s inside `CommunityChatShowcaseCard`, and migrated `/community-chat` pushes to typed Expo Router params.
  - Replaced rainbow gradient circles and colored pastel gradient boxes with 5 bespoke cross-free architectural/bookplate SVG illustrations (`CommunityChannelArtwork.tsx`, matching `TemploMayorArtwork.tsx`'s adaptive Light/Dark palette with `useId()`-unique gradient IDs) inside continuous-squircle frames.
  - Redesigned `app/community-chat.tsx` and `CommunityChatShowcaseCard.tsx` with a serene Apple Books / Substack Notes aesthetic: centered frosted nav bar, left-ruled book-serif prompt masthead directly on paper/OLED canvas, underlined `Recientes`/`Populares` sort strip, miniature printed-hymnal-slip hymn tag cards, minimalist ghost actions, SVG empty states, and an iOS Messages–style bottom composer.
  - Fixed `CustomizeReadingSheet.tsx` preview so **Verse Numbers → Beside** + **Chorus → Centered** centers the chorus across the full preview width identically to `app/hymn/[id].tsx`, and localized the mini-diagram chorus word.
  - Added `scripts/test-community-chat.cjs` (5 regression tests).
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #53 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28a5a-7d2f-7d49-a05d-0e3b6d64dcf1`** (group `6e215dc8-5cc1-4d48-b302-13766014f2e4`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 22 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,549` files), and Metro iOS export (`2,698` modules, `144` assets). On-device TestFlight `2.1.0` verification pending owner check.

---

## December 18, 2026 — Church Community & Testimonies Chat, Apple Settings `Ajustes` Header, Swipe-Right `Reproducir` & Visual Verse Numbers / Chorus Cards (`2.1.0-sdk58-1` iOS OTA #52)

- **Changes (`himnario/utils/communityChat.ts`, `himnario/app/community-chat.tsx`, `himnario/components/CommunityChatShowcaseCard.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/utils/notifications.ts`, `himnario/app/_layout.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/PlaylistDetailScreen.tsx`, `himnario/components/CustomizeReadingSheet.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Built live Sacred Ink × Liquid Glass **Comunidad y Testimonios** showcase card inside `CommunityHub.tsx` and full-screen `/community-chat` screen (`app/community-chat.tsx`) over existing live Cloudflare Worker `/verses/:channelId/(summary|comments)` + `/hymns/top` endpoints (4 chat channels: `Testimonios`, `Himnos`, `Gratitud`, `Oración`; `Recientes` / `Populares` sort toggle; `+` Hymn Tagging `[Himno #364]` rendered as tappable hymn cards; likes, threaded replies, report/block/edit/delete, UGC terms gate, push notification routing; and 5th `Populares` hub opening each hymn's live `VerseDiscussionSheet`).
  - Matched Apple's native iOS 26 Settings header in `Settings.ios.tsx` (`headerProminence('increased')`, explicit pure `#000000`/`#FFFFFF` text, removed intermediate `Cuenta y nube` heading).
  - Unified swipe-right across **Mis Favoritos**, **Listas**, and **PlaylistDetailScreen** to emerald **Reproducir** (`play.fill`).
  - Upgraded `CustomizeReadingSheet.tsx` **Verse Numbers** (`Arriba` / `Al lado`, `Above` / `Beside`) and **Chorus** (`Igual` / `Centrado` / `Al lado`, `Same` / `Centered` / `Beside`) to matching visual mini-diagram cards.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #52 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28a36-def4-7c99-9dbc-4df6ef9f78ba`** (group `f2e2b075-422a-4916-a9e0-e7f2ac5aa274`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,547` files), and Metro iOS export (`2,697` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 18, 2026 — Aligned `Ajustes` over `Cuenta y nube`, Bottom Liquid Glass Undo Snackbar, Asymmetric Swipe-Right Quick Actions, Seamless Home/Tablet Surfaces & Muted Apple Maps Bento Card (`2.1.0-sdk58-1` iOS OTA #51)

- **Changes (`himnario/components/screens/Settings.ios.tsx`, `himnario/app/(tabs)/settings/_layout.tsx`, `himnario/app/_layout.tsx`, `himnario/components/ToastCapsule.tsx`, `himnario/utils/toast.ts`, `himnario/components/SwipeToDeleteRow.tsx`, `himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/PlaylistDetailScreen.tsx`, `himnario/app/(tabs)/home.tsx`, `himnario/app/(tabs)/hymns.tsx`, `himnario/app/(tabs)/favorites/_layout.tsx`, `himnario/app/church-identity.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Combined `Ajustes` and `Cuenta y nube` in a shared leading `<VStack>` inside the first SwiftUI `<Section header={...}>` on iOS 26 (keeping `leading: 20` fallback on pre-iOS 26) so `Ajustes` sits 0.0pt flush directly over `Cuenta y nube` with tight vertical spacing.
  - Moved global `<Toaster>` to `position="bottom-center"` dynamically clearing the bottom tab bar and `MiniPlayer` (swipe down to dismiss), and redesigned `ToastCapsule` into an iOS 26 Liquid Glass bottom bar with contextual icons, single-line `message · description` text, bold `↩ Deshacer` pill, and a 4.2s Reanimated countdown hairline.
  - Upgraded `SwipeToDeleteRow` to asymmetric actions: swipe left deletes (`#FF3B30` + Undo toast), while swipe right triggers a distinct spring-back quick action (`Lista` on Mis Favoritos hymns, `Reproducir` on Listas playlists, and `Favorito` toggle on PlaylistDetailScreen hymns).
  - Fixed the Home bottom color mismatch on iPhone & tablets (`rootBackgroundColor = #EAEAEF/#000000`, `flexGrow: 1` on `ScrollView` & last `Himnos Recientes` band, `-600pt` top `#FFFFFF/#010101` overscroll cap) plus matched backgrounds across `Settings`, `Favorites`, `Hymns`, `CommunityHub`, and `church-identity`.
  - Upgraded `CommunityHub`'s Map Bento Card to native iOS `mapType="mutedStandard"` with Light/Dark adaptive styling, generous `* 2.15` framing, top-right non-colliding Liquid Glass count chip, bottom fade gradient into the `24pt` rounded footer (`MAPA VERIFICADO · EBP`, `Tu iglesia · <name>`, compact `Explorar ↗`), and scroll-faded hero text preventing Dynamic Island overlap.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #51 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28a15-60ef-78cd-9c79-d91dc097952e`** (group `3b39cc00-4450-4ab7-8e02-cc1fb0ff702b`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,544` files), and Metro iOS export (`2,694` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 18, 2026 — Decluttered `Mi perfil` & Member Preview Buttons, Fixed `Ajustes` Alignment & Durable On-Device Playlist Covers (`2.1.0-sdk58-1` iOS OTA #50)

- **Changes (`himnario/app/my-profile.tsx`, `himnario/components/screens/MyProfileOverview.ios.tsx`, `himnario/components/screens/ProfileSubPages.ios.tsx`, `himnario/app/member/[id].tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/utils/playlistCovers.ts`, `himnario/components/CreatePlaylistModal.tsx`, `himnario/context/PlaylistsContext.tsx`, `himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/PlaylistDetailScreen.tsx`):**
  - Removed duplicate top-right `👁️`/`✏️` buttons, duplicate `Cambiar foto de perfil`, dead read-only `Estado`/`Favoritos` rows, and duplicated `Comunidad`/Admin sections from `Mi perfil` (`MyProfileOverview.ios.tsx` / `app/my-profile.tsx`), plus duplicate `Eliminar cuenta` & read-only `Estado` cards from `Información de perfil` (`ProfileSubPages.ios.tsx`).
  - Removed duplicate `👁️` icon and fixed the unresponsive `···` menu in `app/member/[id].tsx` by using a reliable native `Pressable` action sheet.
  - Fixed `Ajustes` large title alignment (`leading: 0`, `top: 12`, `bottom: 4`) and account row avatar spacing (`frame: 42`, `spacing: 14`) in `Settings.ios.tsx`.
  - Added `utils/playlistCovers.ts` to persist captured/picked custom playlist covers permanently in `FileSystem.documentDirectory/playlist-covers/` with Undo-safe lazy orphan cleanup on app mount and `onError` default-cover fallback in `FavoritesScreen` & `PlaylistDetailScreen`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #50 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a289f9-7b15-7aee-ae4d-fe4544ab4168`** (group `5164e58a-4555-4165-8a09-82b2524afb11`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,544` files), and Metro iOS export (`2,694` modules, `144` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 17, 2026 — `v2.0.0` Tab Bar + 5th `Iglesia` Tab, Standard Apple Maps Layer, Simplified Default-ON Privacy/Notifications, YouTube Music Swipe-to-Delete & Apple Music Playlist/Add-Hymns Sheets (`2.1.0-sdk58-1` iOS OTA #49)

- **Changes (`himnario/app/(tabs)/_layout.tsx`, `himnario/assets/images/ios-tabs/*.png`, `himnario/app/churches.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/components/screens/ProfileSubPages.ios.tsx`, `himnario/components/screens/FriendsScreen.ios.tsx`, `himnario/components/screens/NotificationsScreen.ios.tsx`, `himnario/context/AuthContext.tsx`, `himnario/context/PlaylistsContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/components/SwipeToDeleteRow.tsx`, `himnario/components/CreatePlaylistModal.tsx`, `himnario/components/AddHymnsPickerModal.tsx`, `himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/PlaylistDetailScreen.tsx`):**
  - Restored exact `v2.0.0` `outline`/`filled` 32pt PNG tab bar icons, `10.5pt` Bold font, and colors plus the 5th `Iglesia` tab with hidden zero badge.
  - Upgraded `/churches` default layer and `CommunityHub`'s Bento Map Card to Apple Maps Standard (`mapType="standard"`, `userInterfaceStyle="light"`) framing all verified congregations cleanly like `himnarioebp.com`.
  - Simplified `Mi iglesia` (`VISIBILIDAD` → 1 unified switch), `Amistades` (`Privacidad` → 3 switches + 1-sentence footer), and `Notificaciones` (`Preferencias` → crisp 1-line toggles), and defaulted all visibility/privacy/notification switches ON initially via once-per-user `AuthContext` init (and on first church link).
  - Added `SwipeToDeleteRow` (YouTube Music bidirectional left/right swipe-to-delete with haptic & Undo toast across `Listas`, `Mis Favoritos`, and `PlaylistDetailScreen`).
  - Added Apple Music top-right corner-expanding `CreatePlaylistModal` (custom photo cover + `Lista creada` toast) and native `pageSheet` `AddHymnsPickerModal` (live `Agregado`/`Quitado` pill banner inside the sheet) wired to `Mis Favoritos`'s `+` button and `PlaylistDetailScreen`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #49 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28788-ab97-7cdd-a79d-e649e752e166`** (group `fe05053e-6719-4c2b-be94-6cf3df93aeee`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,543` files), and Metro iOS export (`2,693` modules, `144` assets). On-device TestFlight `2.1.0` verification pending owner check.

---

## December 17, 2026 — Maximized Always-Filled 32pt Tab Icons, Stretchy Overscroll Church Hero, Live Web-Style Map Bento Card & Duplicate Cleanup (`2.1.0-sdk58-1` iOS OTA #48)

- **Changes (`himnario/app/(tabs)/_layout.tsx`, `himnario/assets/images/ios-tabs/tab-*-filled*.png`, `himnario/components/TemploMayorArtwork.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/components/AuthSheetSwiftUI.tsx`, `himnario/components/AuthSheet.tsx`, `himnario/components/screens/MyProfileOverview.ios.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Normalized all 5 filled tab PNGs (`home`, `hymns`, `favorites`, `church`, `settings`) to maximum crisp optical size (`88–92px` in `96×96` `@3x`) and switched all 5 tabs on iOS and Android to always-filled icons with native iOS 26 system font.
  - Replaced `<RefreshControl>` on `CommunityHub` with silent focus refresh + infinite top sky cap + stretchy overscroll animation, and raised `TemploMayorArtwork` sky headroom (`viewTop = -252`, `heroHeight 516pt+`) so Motto & chip sit cleanly above the roof crown with zero overlap.
  - Added a live web-style Apple Maps Bento Card (`MapView` + Fabric-safe `church-pin` markers + `Mapa verificado · EBP` badge + `Abrir mapa →` footer) directly below the hero fade, and removed duplicate church buttons from `CommunityHub`, `AuthSheetSwiftUI`, `AuthSheet`, and `MyProfileOverview.ios`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #48 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28758-02dd-7285-a4f1-be6a180b5c0b`** (group `e69b0bba-43cc-4fe1-8340-d3e949a06664`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors; `0` warnings on `CommunityHub.tsx`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,540` files), and Metro iOS export (`2,685` modules, `129` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 17, 2026 — Restore Full-Size 32pt PNG Tab Icons, Always-Filled Apple Books Home & Native iOS Tab Bar Font (`2.1.0-sdk58-1` iOS OTA #47)

- **Changes (`himnario/app/(tabs)/_layout.tsx`):**
  - Restored full-size 32pt template PNG icons (`outline` default / `filled` selected) for **Hymns**, **Favorites**, **Church**, and **Settings** while keeping **Home** always filled (`tab-home-filled.png`) like Apple Books, tinting to Sacred Ink burgundy-red (`theme.primary`) when active in Light Mode and `#ffffff` in Dark Mode.
  - Omitted custom `fontSize` / `fontWeight` overrides in `labelStyle` (keeping only `color`) so UIKit uses Apple's native iOS 26 `UITabBarItem` system font & weight.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #47 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28734-1958-718e-98b1-a6fb92eb0c69`** (group `302eaa40-009f-442e-b4cd-f9c59a936ae5`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), and Metro iOS export (`2,689` modules, `141` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 17, 2026 — Apple Books–Style Always-Filled SF Symbol Tab Icons, Lighter Medium Labels, Zero-Badge Fix & Hero Sky Clearance (`2.1.0-sdk58-1` iOS OTA #46)

- **Changes (`himnario/app/(tabs)/_layout.tsx`, `himnario/components/TemploMayorArtwork.tsx`, `himnario/components/screens/CommunityHub.tsx`):**
  - Replaced all 5 oversized 32pt tab PNGs with native always-filled iOS SF Symbols (`house.fill`, `book.fill`, `bookmark.fill`, `building.columns.fill`, `gearshape.fill`) that remain filled when unselected (`#1c1c1e` Light / `#aeaeb2` Dark) and tint to Sacred Ink burgundy-red (`theme.primary`) in Light Mode / `#ffffff` in Dark Mode when selected, paired with Apple Books–style lighter `500` medium `10pt` labels (and matching filled Android icons).
  - Conditionally rendered `<NativeTabs.Trigger.Badge>` only when `communityBadge > 0` (fixing the stray red `0` badge), and raised `TemploMayorArtwork` `heroMode` sky headroom (`viewTop = -208`) + `CommunityHub` hero height so the Motto floats cleanly above the sanctuary crown.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #46 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28724-0030-75a5-a1e4-cf0299bbb88e`** (group `04a11d15-7778-4dc0-b6bd-7016ffb053a8`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), and Metro iOS export (`2,680` modules, `114` assets). On-device TestFlight `2.1.0` visual check pending owner verification.

---

## December 17, 2026 — 5th `Iglesia` Tab with Full-Bleed Templo Mayor SVG Fade Hero & 1-Tap Community Hub (`2.1.0-sdk58-1` iOS OTA #45)

- **Changes (`himnario/app/(tabs)/_layout.tsx`, `himnario/app/(tabs)/community.tsx`, `himnario/components/screens/CommunityHub.tsx`, `himnario/components/TemploMayorArtwork.tsx`, `himnario/components/TabSwipeWrapper.tsx`, `himnario/app/(tabs)/home.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/assets/images/ios-tabs/tab-church-{outline,filled}{,@2x,@3x}.png`):**
  - Added a dedicated 5th tab (**Iglesia** / **Church**) at position 4 on both iOS 26 Liquid Glass `NativeTabs` (32pt `@1x/@2x/@3x` cross-free sanctuary columns template PNGs + native `<NativeTabs.Trigger.Badge>`) and Android `AndroidPagerTabs` (`TabSwipeWrapper` updated to 5 tabs + unread badge).
  - Upgraded `TemploMayorArtwork` with `heroMode` (sky headroom bleeding behind the iOS status bar) and `fadeToColor` (seamless multi-stop bottom gradient melt into the Light/Dark page background).
  - Built `CommunityHub` featuring a smooth entrance fade, 120Hz scroll-linked parallax/fade, floating blur sticky header, centered Motto (`“Verdad, honestidad, justicia, santidad y caridad”` → `/church-identity`), floating white **`Buscar tu iglesia`** pill → `/churches`, and 1-tap inset-grouped sections for **Amistades**, **Notificaciones**, **Mi iglesia**, **Ministerio**, **Coro**, **Bloqueados**, **Mapa de Iglesias**, **Nombre/Lema/Fundamento/Finalidad**, and Admin **Moderación** (with a guest sign-in prompt when signed out).
  - Removed the duplicate Motto SVG band from `home.tsx` to keep **Inicio** focused and clean.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #45 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a2870e-6edc-749e-b6c5-0c91c329de08`** (group `814723db-8f87-4524-8e76-b51f86b9efad`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,540` files), and Metro iOS export (`2,690` modules, `144` assets). On-device TestFlight `2.1.0` visual check pending owner verification.

---

## December 16, 2026 — Visual Stanza Layout Cards (`Centrado`/`Bloque`/`Himnario`), Hanging Margin Numbers & Chorus Options + Full Website `v63` Parity (`2.1.0-sdk58-1` iOS OTA #44 + Pages `fe396f0c`)

- **Mobile Changes (`himnario/theme/ThemeContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/components/CustomizeReadingSheet.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/hymn/[id].tsx`, `scripts/test-reader-layout-fit.cjs`):**
  - Added persisted `readerVerseNumberStyle` (`'top' | 'margin'`) and `readerChorusStyle` (`'match' | 'center' | 'margin'`) to `ThemeContext` (and `resetReaderTypography` + `TextSizeSheet` reset state).
  - Replaced stacked alignment toggles in `CustomizeReadingSheet` with 3 visual mini-diagram preset cards (**Centrado**, **Bloque**, **Himnario**) plus 2 segmented pickers (**Números de estrofa:** `Arriba | Al margen`, **Estilo de coro:** `Igual | Centrado | Al margen`), updating live preview and live reader (`app/hymn/[id].tsx` + 3-layer paper-curl previews + Auto-Fit gutter reserve).
- **Website `v63` Changes (`docs/index.html`, `docs/identidad.html`, `docs/js/library.js`, `docs/js/customize-reading.js`, `docs/js/projection.js`, `docs/css/reading-player.css`, `docs/css/projection.css`, `docs/css/unified.css`):**
  - Swapped `Apariencia` quick-font middle tile from `Moderna` to **`Palatino`**, added `Auto` single-line fit (`computeAutoFitPx`) + `Ajustar a una línea`, and implemented full parity for the 3 visual layout cards + `Números`/`Coro` segmented pickers and hanging-margin printed-hymnal layout.
  - Fixed Fullscreen reading mode hover bug (removed `reader-focus-peek` that hid `Salir · F` and popped chrome back on top-edge hover; replaced with a calm floating Liquid Glass focus bar with `‹`/`›`, theme toggle, and rock-solid `Salir · F` plus clear top padding).
  - Upgraded desktop Proyector (`projection.js` + `projection.css`) to full mobile parity: Eye (`Pantalla` / `D`) display visibility popover (Hero Blackout `O`/`B` + 6 persisted visibility toggles + Reset + dot badge) and full `Configurar Texto` (`Aa` / `T`) popover (all fonts strip, 4 labeled theme tiles, Center/Left/Block alignment, `Sin saltos` 1-line fit, `MAYÚS` `U`, and expandable `Espaciado y márgenes` steppers).
  - Refined `/identidad` (`docs/identidad.html` + `unified.css`) to printed-book editorial typography matching `church-identity.tsx` (100% verbatim text).
  - Exported Adobe Illustrator–ready Light & Dark `.svg` templates of `TemploMayorArtwork` in `guides/artwork/`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #44 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28201-a0e0-75d2-b6d1-51ede7e2bdc5`** (group `d04cc1f4-28c3-423e-bc84-bb17d9c6d8c9`)
  - Cloudflare Pages `v63` (`ebp-himnario` → `https://himnarioebp.com/`, `-SkipAudioUpload`): **`fe396f0c`** (`https://fe396f0c.ebp-himnario.pages.dev`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), `node --check` on `library.js`/`customize-reading.js`/`projection.js`, all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,538` files), and Metro iOS export (`2,686` modules, `138` assets). On-device TestFlight `2.1.0` & live web visual check pending owner verification.

---

## December 16, 2026 — Full-Screen Editorial Church Identity Page (`2.1.0-sdk58-1` iOS OTA #43)

- **Changes (`himnario/app/church-identity.tsx`, `himnario/app/_layout.tsx`, `himnario/app/(tabs)/home.tsx`, removed `himnario/assets/images/templo-mayor-banner.jpg`):**
  - Replaced the bottom-sheet doctrine modal & hero photo with a dedicated full-screen editorial reading page (`app/church-identity.tsx`, native `slide_from_right` with swipe-back and floating Liquid Glass `✕` + scroll-reveal frosted title).
  - Removed all card boxes, square icon badges, tinted left-bar callout box, and `templo-mayor-banner.jpg` (`401 KB`); organized the page like a printed hymnal preface with a quiet `Nombre · Lema · Fundamento · Finalidad` chapter jump bar, centered epigraph between hairlines, and four continuous Roman-numeral chapters (`I`–`IV`) keeping 100% of the text verbatim.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #43 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a281ab-05d5-7e67-b0f4-2832f769ec26`** (group `a2cae931-5042-4a3c-a8d6-b98add6faf00`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors; `0` warnings on `church-identity.tsx`), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,536` files), and Metro iOS export (`2,686` modules, `138` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 16, 2026 — Swap `Moderna` to `Palatino` Quick-Font Tile in `Configurar Texto` (`2.1.0-sdk58-1` iOS OTA #42)

- **Changes (`himnario/components/TextSizeSheet.tsx`):**
  - Replaced the middle quick-font preset tile (`sans` / `Moderna`) with **`palatino`** (`Palatino`) so the 3 quick tiles (`Clásica`, `Palatino`, `Suave`) look visibly distinct, and updated `isExtraFontActive` accordingly (keeping `Moderna` / San Francisco available in `Personalizar`).
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #42 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28190-7c99-7483-9eb5-aabf2eb60840`** (group `350f485b-f862-49ee-b031-00538fa69ed6`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` on `TextSizeSheet.tsx` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,535` files), and Metro iOS export (`2,686` modules, `139` assets). On-device TestFlight `2.1.0` check pending owner verification.

---

## December 16, 2026 — Full-Bleed Adaptive SVG Templo Mayor Home Stage with SF Pro Rounded Typography & Floating Pill (`2.1.0-sdk58-1` iOS OTA #41)

- **Changes (`himnario/components/TemploMayorArtwork.tsx`, `himnario/app/(tabs)/home.tsx`):**
  - Expanded `TemploMayorArtwork` (`viewBox="0 -60 360 378"`) and replaced the entire Home motto section band (`LinearGradient` wrapper + redundant section header + inner rounded box) with a single edge-to-edge full-bleed SVG sanctuary stage (`height: 418` iPhone / `456` iPad, Light & Dark Mode palettes).
  - Replaced the thin book-italic serif with native **SF Pro Rounded** (`fonts.roundedBold` for the centered motto quote and sentence-case `fonts.roundedSemiBold` for `t.homeOurChurchMotto`) and anchored a floating white capsule CTA (`t.doctrineCardTitle` + temple icon + chevron) over the sanctuary steps.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #41 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a28183-8846-733f-a5f5-812153d777bf`** (group `c9e07511-31df-4f23-9b07-b94a8651a01e`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors on `home.tsx` & `TemploMayorArtwork.tsx`), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,535` files), and Metro iOS export (`2,686` modules, `139` assets — zero new raster uploads). On-device TestFlight `2.1.0` visual verification pending owner check.

---

## December 15, 2026 — Hand-Coded Hallow-Style Adaptive Flat-Vector Templo Mayor Home Motto Card (`2.1.0-sdk58-1` iOS OTA #40)

- **Changes (`himnario/components/TemploMayorArtwork.tsx`, `himnario/app/(tabs)/home.tsx`, removed `himnario/assets/images/templo-mayor-illustrated.jpg`):**
  - Built a pure handcrafted `react-native-svg` lineless flat-vector illustration (`TemploMayorArtwork.tsx`) zoomed in on the iconic center of **Templo Mayor El Buen Pastor** (cross-free belvedere crown, warm amber glowing sanctuary windows, open Bible with sandstone cover backing, 4-arch pointed portico, smooth cypress silhouettes, wide steps, and a crisp Hallow-style diagonal foreground shadow).
  - Wired live Light & Dark Mode palette switching into `home.tsx` (soft morning sky + espresso serif / Sacred Crimson eyebrow in Light Mode; deep twilight dusk + moonlit cream temple + white serif / champagne eyebrow in Dark Mode), removed the `345 KB` raster illustration, and kept the real renewed `16:9` photo (`templo-mayor-banner.jpg`) inside `doctrineModal`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #40 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a27dcc-2cd5-7290-9bcd-db711f093bf2`** (group `5d4d5cff-736f-4e77-b7db-397efaee3f0c`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors on `home.tsx` & `TemploMayorArtwork.tsx`), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,535` files), and Metro iOS export (`2,686` modules, `139` assets — zero new raster uploads). On-device TestFlight `2.1.0` visual verification pending owner check.

---

## December 15, 2026 — Option B Editorial Daylight Split Card for Home Motto (`2.1.0-sdk58-1` iOS OTA #39)

- **Changes (`himnario/assets/images/templo-mayor-illustrated.jpg`, `himnario/app/(tabs)/home.tsx`):**
  - Swapped `templo-mayor-illustrated.jpg` to the cross-free `1920 × 1080` (`337.4 KB`) matte-gouache daylight illustration of the renewed **Templo Mayor El Buen Pastor**.
  - Refactored the Home `mottoCard` into a zero-overlay Apple Books / Bible App–inspired split card (`16:9` art header on iPhone / `21:9` on iPad + subtle `12%` dark tint in Dark Mode, paired with a hairline-separated `#FCF9F3` / `#1C1C1E` footer holding the centered italic serif motto and Sacred Crimson `t.churchMottoLabel`), keeping the real renewed `16:9` photo (`templo-mayor-banner.jpg`) inside `doctrineModal`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #39 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a27ce0-b2ce-7c4d-9113-96cf4b061997`** (group `c625ed71-2900-4514-80ef-09551efe7c4a`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` on `home.tsx` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,534` files), and Metro iOS export (`2,686` modules, `140` assets). On-device TestFlight `2.1.0` visual verification pending owner check.

---

## December 15, 2026 — Option A Hallow-Style Painterly Templo Mayor Home Motto Card (`2.1.0-sdk58-1` iOS OTA #38)

- **Changes (`himnario/assets/images/templo-mayor-illustrated.jpg`, `himnario/app/(tabs)/home.tsx`):**
  - Replaced the Home motto card's raw photo + dark bottom scrim with a custom cross-free painterly twilight gouache illustration of **Templo Mayor El Buen Pastor** (`1600 × 1296`, `345.6 KB`) with glowing amber sanctuary windows and extended indigo sky headroom.
  - Centered `t.churchMottoLabel` and the italic serif motto quote cleanly in the upper twilight sky (zero text over the temple, subtle top-only atmospheric tint), aligned the wrapped section header chevron cleanly to the right edge, and kept the real renewed `16:9` photo (`templo-mayor-banner.jpg`) unobstructed inside `doctrineModal`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #38 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a27cd9-b7bc-7f7b-bf21-d85391e7e709`** (group `d639f83f-5178-4bf3-93e0-2e7ee21cd9ea`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` on `home.tsx` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,534` files), and Metro iOS export (`2,686` modules, `140` assets). On-device TestFlight `2.1.0` visual verification pending owner check (Option B editorial daylight split card ready as fallback if desired).

---

## December 15, 2026 — High-Resolution Templo Mayor Banner on Home Motto Card & Doctrine Sheet (`2.1.0-sdk58-1` iOS OTA #37)

- **Changes (`himnario/assets/images/templo-mayor-banner.jpg`, `himnario/app/(tabs)/home.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Added bundled offline-first `1920 × 1080` progressive JPEG (`391.6 KB`, cross-free) of the renewed white / warm sandstone-tan / cool blue-grey **Templo Mayor El Buen Pastor** facade & courtyard with crisp Spanish signage (`TEMPLO MAYOR / EL BUEN PASTOR` and Gothic `Jesucristo es el Señor`).
  - Upgraded the Home *Name, Motto, Foundation & Purpose* card (`mottoCard` in `home.tsx`) into a photo banner card using `expo-image` (`contentFit="cover"`, `contentPosition={{ top: '22%' }}`) with Light/Dark-tuned bottom `LinearGradient` scrims so the white facade stays clear above and the motto text remains high-contrast below.
  - Added a framed full-bleed `16:9` unobstructed Templo Mayor hero banner at the top of the `doctrineModal` scroll sheet with localized `doctrineTempleCaption` (`LanguageContext.tsx`).
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #37 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a27cb5-5c0a-711e-ab27-6330bbf54b68`** (group `5836b308-bbc2-4d6a-a9bd-677c199cc7c3`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` on `home.tsx` & `LanguageContext.tsx` (`0` errors), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,534` files), and Metro iOS export (`2,685` modules, `139` assets). On-device TestFlight `2.1.0` visual verification pending owner check.

---

## December 15, 2026 — Repeat Long-Press Crash Fix, Unified Offline Audio Row, Projector Display/Text Popovers, Native `Idioma` Menu, Simplified Search Results & Redesigned `Reportar error` Sheet (`2.1.0-sdk58-1` iOS OTA #36)

- **Changes (`himnario/components/HymnRowLink.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/utils/projectorDisplayPrefs.ts`, `himnario/components/ProjectorModal.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/HymnSearchOverlay.tsx`, `himnario/utils/feedbackComposer.ts`, `himnario/utils/feedback.ts`, `himnario/app/feedback-sheet.tsx`, `himnario/context/LanguageContext.tsx`, `scripts/test-recent-searches.cjs`, `scripts/test-reader-layout-fit.cjs`, `scripts/test-feedback-composer.cjs`):**
  - **Repeat Long-Press Crash Fix:** Removed `<Link.Preview>` from `HymnRowLink.tsx` (bypassing upstream `expo-router` `LinkPreviewNativeView.swift` fatal `UIViewControllerHierarchyInconsistency` when re-pressing the same hymn during UIKit dismissal) while keeping native iOS 26 Liquid Glass `<Link.Trigger>` + `<Link.Menu>`.
  - **Settings Offline Audio Merge:** Combined the redundant status and download rows in `Settings.ios.tsx` into one interactive native SwiftUI `<Button>` with live `monospacedDigit` `numericText` progress and `checkmark.circle.fill` completed state.
  - **Projector Eye & Full Text Popovers:** Built floating Liquid Glass Eye (`Pantalla`) popover with 1-tap blackout pill, long-press instant blackout shortcut, and 6 persisted visibility switches (`projectorDisplayPrefs.ts`) mirrored to AirPlay/HDMI; upgraded inline `Configurar Texto` with all 9 native iOS fonts, Alignment (`Centrado/Izquierda/Bloque`), `Sin saltos` 1-line auto-fit, `MAYÚS` ALL CAPS, and expandable `Espaciado y márgenes` steppers.
  - **Native `Idioma` Popup & Simplified Search:** Wrapped reader Cloud popover `Idioma` row in native `<MenuView>` (`@react-native-menu/menu`) for iOS 26 Liquid Glass `UIMenu` / Android `PopupMenu`; removed duplicate white `Abrir Himno #N` card and floating `N resultados` pill in `HymnSearchOverlay.tsx` in favor of flat hairline rows, Sacred Crimson exact-number badges, quiet headers, and auto-hidden category chips on pure-number queries.
  - **Redesigned `Reportar error` Sheet:** Rebuilt `feedback-sheet.tsx` + `feedbackComposer.ts` with dual native iOS 26 `<Stack.Toolbar>` (`xmark` left + prominent `arrow.up` Send right), clean editorial hymn badge/title header, 3-way `Letra · Audio · Otro` segmented bar, one unified crisp elevated white/charcoal composer card on Liquid Glass, dynamic 1-tap hymn stanza chips and 2-tap audio presets (`Falta audio`, `No reproduce`, `Se corta`, `Audio incorrecto`), and a built-in reply-email footer.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #36 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a27b9e-c313-76d2-bb7b-6c30c56e7802`** (group `e40a7c2f-9bcc-4011-882b-828ab864b830`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 10 files), all 21 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,534` files), and Metro iOS export (`2,684` modules, `138` assets). On-device TestFlight `2.1.0` verification pending owner check.

---

## December 15, 2026 — Strict 3-Phase Zero-Flash Page-Flip Handoff (`2.1.0-sdk58-1` iOS OTA #35)

- **Changes (`himnario/utils/pageFlipHandoff.ts`, `himnario/components/PageFlipTransition.tsx`, `scripts/test-gesture-motion.cjs`):**
  - Eliminated the every-page old-hymn flash from OTA #34 (caused by calling `svActive.set(0)` synchronously in `notifyFlipComplete()` before React painted `settledCover` or updated `activeId`) as well as the Fabric vs. Reanimated underlay swap race.
  - Added pure 3-phase handoff state machine `pageFlipHandoff.ts` (`painting` with curl frozen at `t = 1` → 2 RAFs until opaque `zIndex: 8` cover is composited → `committing` resets `svActive = 0` & dispatches `onSwipeFlip` hidden behind the cover → `unmasking` clears cover 2 RAFs after `pageKey` commits) and memoized `panGesture` so cover removal never cancels an active swipe.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #35 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a27b7d-3864-7c0d-b6e3-3ff0a0c339ef`** (group `de60ee8d-c444-4d24-a3fc-0fc714fda07a`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 20 `scripts/test-*.cjs` (`PASS`, incl. `14/14` `test-gesture-motion.cjs`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,531` files), and Metro iOS export (`2,682` modules, `138` assets). On-device TestFlight `2.1.0` page-flip verification pending owner check.

---

## December 15, 2026 — Simplified Search & Índice Peek Fix, Simplified Churches Schedule/Upload/Lightbox, Frosted Hymn Header & Zero-Glitch Page Flip, Auto-Fit & Center Block Typography (`2.1.0-sdk58-1` iOS OTA #34)

- **Changes (`himnario/utils/recentSearches.ts`, `himnario/components/HymnPeekPreview.tsx`, `himnario/components/HymnRowLink.tsx`, `himnario/components/HymnSearchOverlay.tsx`, `himnario/app/(tabs)/hymns.tsx`, `himnario/components/ChurchScheduleEditor.tsx`, `himnario/utils/churchName.ts`, `himnario/utils/churchPhotoUpload.ts`, `himnario/utils/communityApi.ts`, `himnario/components/churches/ChurchPhotoManager.tsx`, `himnario/components/churches/AdminChurchPhotosModal.tsx`, `himnario/components/CommunityModeration.tsx`, `himnario/utils/photoViewerMath.ts`, `himnario/components/churches/ChurchPhotoLightbox.tsx`, `himnario/app/churches.tsx`, `himnario/utils/hymnRouteSync.ts`, `himnario/components/PageFlipTransition.tsx`, `himnario/utils/readerLayoutFit.ts`, `himnario/components/AutoFitMeasureProbe.tsx`, `himnario/theme/ThemeContext.tsx`, `himnario/components/CustomizeReadingSheet.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/context/LanguageContext.tsx`, `scripts/test-recent-searches.cjs`, `scripts/test-reader-layout-fit.cjs`, `scripts/test-church-sheet.cjs`, `scripts/test-gesture-motion.cjs`):**
  - **Simplified Search & Índice Long-Press Crash Fix:** Built structured 1-tap hymn recents (`recentSearches.ts`), sleek `44 pt` full-pill search overlay (`HymnSearchOverlay.tsx`) with `GlassCloseButton` and single category row; eliminated intermittent iOS Índice long-press crashes via featherweight bounded `HymnPeekPreview.tsx`, re-render-free `HymnRowLink.tsx`, memoized `IndiceHymnRow`, and `isFocused`-gated modals/community hooks in `app/hymn/[id].tsx`.
  - **Churches Schedule, City Abbreviations, 5-Photo Upload & Apple Photos Lightbox:** Simplified `ChurchScheduleEditor.tsx` to direct 1-tap `Lun`–`Dom` pills + SDK 58 `<DatePicker>` (no starter templates or 2-step batch box); added `abbreviateCityName()` for narrow iPhone headers; rebuilt `churchPhotoUpload.ts` with `quality: 1` fast copy, SDK 58 hardware `1400 px` downsampling, sequential retryable `runPhotoUploadBatch` (`45 s` timeout, live progress, explicit partial-failure alerts); built 120Hz `ChurchPhotoLightbox.tsx` (pinch `1×–4×`, focal double-tap `2.5×`, aspect-clamped pan, swipe-dismiss, tap-to-hide chrome, thumbnail filmstrip, and Liquid Glass Zoom / Share-Save / Directions / Look Around toolbar).
  - **Frosted Liquid Glass Hymn Header & Zero-Glitch Page Flip:** Added frosted `BlurView` Liquid Glass top container behind the hymn reader's `✕` / logo / Cloud header; eliminated multi-forward-then-back flash glitches via `evaluateExternalRouteId()` (`450 ms` settled `router.setParams` echo guard) and a 2-frame `settledCover` handoff in `PageFlipTransition.tsx`.
  - **Auto-Fit Single-Line Font, Center Block & Scrollable Preview:** Added persisted `readerAutoFitWidth` (`Ajustar a una línea` + `AutoFitMeasureProbe.tsx` + `TextSizeSheet` `Auto` pill) and `readerCenterBlock` (`Centrar bloque` under centered verse numbers across reader, page curls, and peeks); made the pinned top preview in `CustomizeReadingSheet.tsx` independently scrollable through all stanzas & choruses.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #34 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a27b6a-87d1-76bb-8ecd-45c122485b26`** (group `9dc88faf-7040-46df-afe7-a367c29c6425`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 20 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,530` files), and Metro iOS export (`2,681` modules, `138` assets). On-device TestFlight `2.1.0` verification of Auto-fit probe, Center Block, scrollable preview, 5-photo batch upload, and 120Hz church photo lightbox pending owner check.

---

## December 12, 2026 — Cloudflare R2 Audio Edge Cache Rule (`HIT`) & Cloud Sync for Verse Backgrounds & Hymnal Covers (`2.1.0-sdk58-1` iOS OTA #33 + Worker `0259f993`)

- **Changes (`workers/ebp-auth-sync/security.js`, `workers/ebp-auth-sync/index.js`, `himnario/data/verseBackgrounds.ts`, `himnario/data/hymnCovers.ts`, `himnario/components/VerseCard.tsx`, `himnario/context/AuthContext.tsx`, `scripts/test-auth-security.cjs`, `scripts/test-mobile-auth.cjs`, `scripts/test-mobile-auth-email.cjs`):**
  - **Cloudflare Edge Cache Rule (`audio.himnarioebp.com/*.m4a`):** Added zone rule `66eea5ae9e4247c4b747301f11688eec` (ruleset `b49f021a4cef4bc0a92804ba6336e2e4`) enabling edge caching for R2 `.m4a` hymn audio (`cache: true`, honoring `Cache-Control: public, max-age=86400` and `?v=2`). Verified live `hymn_1.m4a?v=2` flipped `DYNAMIC` → `MISS` → **`HIT`**.
  - **Cloud Sync for Verse Backgrounds & Hymnal Covers:** Added 6 strictly validated optional preference fields (`verseBackgroundId`, `verseBackgroundFavorites`, `verseBackgroundRotation`, `verseTextColorMode`, `hymnCoverId`, `hymnCoverFavorites`) to `user_data.preferences_json` (zero D1 migration needed), preserved them when older `v2.0.0`/web clients omit them on `PUT /sync`, extracted reactive `verseBackgroundPrefs` in `verseBackgrounds.ts` (keeping existing `AsyncStorage` keys intact), added `applyCloudHymnCoverPrefs()` in `hymnCovers.ts`, and wired `VerseCard.tsx` + `AuthContext.tsx` for instant push and cross-device/reinstall restore.
- **Published:**
  - Cloudflare Cache Rule (`himnarioebp.com` zone `227c5782`): ruleset **`b49f021a4cef4bc0a92804ba6336e2e4`**, rule **`66eea5ae9e4247c4b747301f11688eec`**
  - Cloudflare Worker `ebp-himnario-sync`: **`0259f993-f140-4b9f-8468-11b433a3fecd`** (`0259f993`)
  - `2.1.0-sdk58-1` iOS OTA #33 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched, commit `d964eec`): **`01a26a0d-d4f7-715d-b1d1-3e6d5c39e00c`** (group `c709b50c-0232-42f1-a7ff-b33d2418dcc2`)
- **Verification:** `node --check`, `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 18 `scripts/test-*.cjs` suites (`PASS`), `test-web-search.js` (`761/761`), live R2 `cf-cache-status: HIT`, live Worker `/health` (`200 OK`), and Metro iOS export (`2,674` modules, `138` assets). On-device TestFlight `2.1.0` reinstall/cross-device check of background & cover sync pending owner test.

---

## December 11, 2026 — Expo SDK 58 Native Time/Calendar Search, Multi-Day Schedule, Admin Direct-Publish Photo Pop-Up & SwiftUI Drag-to-Reorder Photos (`2.1.0-sdk58-1` iOS OTA #32 + Worker `92809180` + Pages `v62`)

- **Changes (`himnario/components/ChurchScheduleEditor.tsx`, `himnario/components/churches/ChurchPhotoManager.tsx`, `himnario/components/churches/AdminChurchPhotosModal.tsx`, `himnario/components/churches/ChurchDetailActionBar.tsx`, `himnario/components/screens/ModerationScreen.ios.tsx`, `himnario/app/churches.tsx`, `himnario/utils/churchPhotoOrder.ts`, `himnario/utils/churchPhotoUpload.ts`, `himnario/context/LanguageContext.tsx`, `workers/ebp-auth-sync/community.js`, `docs/churches/index.html`, `docs/js/churches-pro.js`, `docs/css/churches-pro.css`, `docs/js/login.js`, `docs/login.html`, `scripts/test-church-sheet.cjs`):**
  - **Simpler Schedules & SDK 58 iOS Calendar Search:** Upgraded `ChurchScheduleEditor.tsx` with native SwiftUI compact `<DatePicker displayedComponents={['hourAndMinute']} />` pills (any minute), multi-day batch composer, `"Sin hora de fin"` toggle, hidden `+ Nota` until tapped, and 2 one-tap week starter templates; added a **`Calendario`** filter chip next to **`Culto hoy`** opening Expo SDK 58's native graphical Apple Calendar (`datePickerStyle('graphical')`) to filter churches by any chosen date.
  - **Admin Direct-Publish Photo Pop-Up & Zero Self-Verification:** Added 1-tap **`Fotos`** buttons in `ModerationScreen.ios.tsx` opening `AdminChurchPhotosModal` (`Publicación directa · Sin verificación` → `Publicar ahora`), routed Admin church detail footer straight to live `Editar iglesia`, hid `"Sugerir actualización"` & the private verification box from Admin, added a sticky green **`Publicar ahora`** bar on photo edits, bypassed `email_unverified` for Admin on `/churches/photos/upload`, and added **`Admin · Editar directo ↗`** on desktop `/churches/`.
  - **Effortless Photo Reordering & Concise Church Form:** Built reusable `ChurchPhotoManager.tsx` (parallel 2-worker uploads + instant local preview spinners, numbered `★ 1 / 2 / 3` pills, `‹ ★ ›` controls, and **`Ordenar`** native iOS SwiftUI `List.ForEach` `onMove` drag-to-reorder modal); collapsed optional sections on `Nueva iglesia` into 1-tap rows while keeping `Editar iglesia` expanded with top **Quick Jump Pills**, 1-tap **`Mi ubicación`** GPS, and inline address search; added matching drag-and-drop + `‹ ★ ›` photo reordering & direct Admin `+ Subir foto` on Desktop Web `v62`.
- **Published:**
  - Cloudflare Worker `ebp-himnario-sync`: **`92809180-3fe5-4eb9-89d9-3717d4223075`** (`92809180`)
  - Cloudflare Pages `v62` (`ebp-himnario` → `https://himnarioebp.com/`, `-SkipAudioUpload`): **`e8e6ba60`** (`https://e8e6ba60.ebp-himnario.pages.dev`)
  - `2.1.0-sdk58-1` iOS OTA #32 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a268f8-bbcb-72c2-86dc-9b1c9a61faf4`** (group `85010d2c-2f0c-45dd-a97f-0b9a63da9479`)
- **Verification:** `node --check`, `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 18 `scripts/test-*.cjs` (`PASS`, incl. `32/32` `test-church-sheet.cjs` & `37/37` `test-verse-community.cjs`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,521` files), live Pages `v62` HTML check (`CHURCHES_V62=true CSS_V62=true LOGIN_V62=true`), and Metro iOS export (`2,674` modules, `138` assets). On-device TestFlight `2.1.0` check of native DatePicker, graphical Calendar filter, drag-reorder & Admin Photo Pop-Up pending owner test.

---

## December 11, 2026 — Church Photo Upload Fix (64 KB Cap), Solid-on-Expand Churches Sheets, Opaque Church Form, Public Visitor Contact & Mobile "Sugerir actualización" Parity (`2.1.0-sdk58-1` iOS OTA #31 + Worker `bef43565` + D1 `0024` + Pages `v61`)

- **Changes (`workers/ebp-auth-sync/migrations/0024_church_public_contact.sql`, `workers/ebp-auth-sync/schema.sql`, `workers/ebp-auth-sync/community.js`, `workers/ebp-auth-sync/web-forms.js`, `himnario/utils/churchPhotoUpload.ts`, `himnario/utils/communityApi.ts`, `himnario/utils/churchDraft.ts`, `himnario/components/DetentSheet.tsx`, `himnario/components/ChurchScheduleEditor.tsx`, `himnario/components/churches/ChurchDetailActionBar.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/app/churches.tsx`, `himnario/components/screens/ModerationScreen.{ios,android}.tsx`, `himnario/components/CommunityModeration.tsx`, `docs/churches/index.html`, `docs/js/churches-pro.js`, `docs/css/churches-pro.css`, `docs/js/login.js`, `docs/login.html`, `scripts/test-verse-community.cjs`, `scripts/test-web-forms.cjs`, `scripts/test-church-sheet.cjs`):**
  - **Fixed Church Photo Uploads (`community.js`, `churchPhotoUpload.ts`, `communityApi.ts`, `churches.tsx`):** Replaced `bodyOf(request)`'s 64 KB `parseJsonBody()` cap on `POST /churches/photos/upload` with `readBoundedBytes(request, 5_000_000)` (`3.5 MB` decoded cap matching `/auth/avatar`) + bounded raw binary uploads; clamped longest edge (`1400 px @ 0.78` JPEG with `1080 px @ 0.65` fallback if `base64 > 2 MB`); increased upload timeout to `30 s`; added bilingual `communityError()` mappings so real upload/permission errors surface clearly.
  - **Solid-on-Expand Churches Sheets & Opaque Form (`DetentSheet.tsx`, `churches.tsx`):** Added UI-thread `solidBackgroundColor` crossfade on `DetentSheet` (Liquid Glass at peek/half → crisp opaque `#FAF6F0` / `#141213` at top detent); rebuilt the `Nueva iglesia` / `Editar iglesia` / `Sugerir actualización` modal on an opaque `#F4EFE7` / `#141213` editorial surface with zero satellite map bleed-through, `GlassCloseButton` header, and zero-lag `dismissSheetFromJS`.
  - **Public Visitor Contact & Mobile "Sugerir actualización" Parity (`0024_church_public_contact.sql`, `community.js`, `web-forms.js`, `churches.tsx`, `ChurchScheduleEditor.tsx`, `ChurchDetailActionBar.tsx`, `ModerationScreen.{ios,android}.tsx`, `CommunityModeration.tsx`, `docs/churches/*`, `docs/js/login.js`):** Added 4 nullable public contact fields (`public_phone`, `public_whatsapp`, `public_email`, `public_website`, keeping `contact_info` admin-private), authenticated mobile `POST /churches/:id/update-request` with `Modificado` section badges + `Conservar/Agregar/Reemplazar` photo modes + optional note, 1-tap `Contacto` cards (`tel:`, `wa.me`, `mailto:`, website + long-press copy), `"Culto hoy"` quick filter chip, 1-tap schedule presets, live formatted Name/Servant previews, Moderation diff previews, and full Desktop Web + Admin Console parity.
- **Published:**
  - Remote D1 `0024_church_public_contact.sql` applied on `ebp-himnario-db` (`4 queries in 6.48 ms`)
  - Cloudflare Worker `ebp-himnario-sync`: **`bef43565-1862-48bc-9666-538de172296f`** (`bef43565`)
  - Cloudflare Pages `v61` (`ebp-himnario` → `https://himnarioebp.com/`, `-SkipAudioUpload`): **`a35c0200`** (`https://a35c0200.ebp-himnario.pages.dev`)
  - `2.1.0-sdk58-1` iOS OTA #31 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a26886-53aa-7c55-be33-aedc0f2aec05`** (group `4abeab39-b78e-4482-ac67-9b5304609e91`)
- **Verification:** `node --check` on all 4 edited JS files, `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 11 edited mobile files), all 18 `scripts/test-*.cjs` suites (`PASS`, incl. `37/37` `test-verse-community.cjs` & `9/9` `test-web-forms.cjs`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,518` files), live Worker `GET /churches` smoke test (`200`, `publicPhone` exposed, `contactInfo` private), and Metro iOS export (`2,671` modules, `138` assets). On-device TestFlight `2.1.0` photo upload & solid-on-expand check pending owner test.

---

## December 10, 2026 — Zero-Lag 120 Hz Virtualized Search, Progressive Sanctuary Projector (`Mobile` + `Web v60`) & Cloud Pop-up Polish (`2.1.0-sdk58-1` iOS OTA #30 + Pages `v60`)

- **Changes (`himnario/utils/search-engine.ts`, `himnario/components/HymnSearchOverlay.tsx`, `himnario/app/(tabs)/hymns.tsx`, `himnario/components/ProjectorModal.tsx`, `himnario/components/GlassCloseButton.tsx`, `himnario/components/LikeSparkBurst.tsx`, `himnario/components/MusicPlayer.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/context/LanguageContext.tsx`, `docs/js/projection.js`, `docs/css/projection.css`, `docs/index.html`, `scripts/test-android-playback.cjs`):**
  - **Zero-Lag 120 Hz Search:** Decoupled `<TextInput>` into local-state `HymnSearchBar` (no root `HymnFilterContext` or `HymnListScreen` keystroke re-renders), moved results into a single virtualized `<FlashList>` (`HymnSearchOverlay.tsx`) with lightweight `React.memo` rows, 1-tap Play, and lazy on-demand `extractLyricSnippet()` (`includeSnippets: false`), optimized `search-engine.ts` (pre-joined combined string, ASCII `normalize()` fast-path, zero-alloc `Uint8Array` `near()`, `findDidYouMean()`), fixed the pre-typing *"Sin resultados"* bug with a clean Discovery sheet (removable Recent Searches + Quick Themes), upgraded No Results with concentric `text.magnifyingglass` emblem + Filter Rescue + *"¿Quisiste decir…?"*, and split `×` clear (keeps keyboard open) from `Cancelar` + `Return` exact-number jump.
  - **Progressive Sanctuary Projector (`Mobile` + `Web v60`):** Slide 1 renders the full opening header (`HIMNO N` + display title + hairline rule) and Slides 2+ collapse into a one-line running header (`HIMNO N · Title`); replaced pill badges around `ESTROFA N` / `CORO` with borderless tracked uppercase typography and flanking hairlines; rebuilt mobile `ProjectorModal` dock into 2 full-width rows + inline **`Aa` `Configurar Texto`** popover + fixed `GlassCloseButton` `forceDark={false}` light contrast; added single-row Keynote dock, top-right slide counter, inline **`Aa` `Configurar Texto`** (`T`), radial stage glow, and edge-to-edge overflow lock on desktop web `v60`.
  - **Cloud Quick-Actions Reorder & Animations:** Grouped actions into `Listas → Compartir → Comentarios` | `Proyector → Pantalla completa → Idioma` and added shared `LikeSparkBurst` + `MusicPlayer`-matched micro-animations for `Guardar`, `👍 Like`, and `👎 Dislike`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #30 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a263ef-1375-706e-9fd8-6d84678a00a9`** (group `7b20a095-25c9-4765-af3a-208c3827cf5a`)
  - Cloudflare Pages `v60` (`ebp-himnario` → `https://himnarioebp.com/`, `-SkipAudioUpload`): **`29eb6266`** (`https://29eb6266.ebp-himnario.pages.dev`)
- **Verification:** `node --check docs/js/projection.js`, `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 18 `scripts/test-*.cjs` suites (`PASS`, including new lazy-snippet benchmark & `findDidYouMean` checks), `audit-secrets.py` (`0` findings across `3,516` files), desktop browser QA verified on both **Obsidiana** & **Marfil**, and Metro iOS export (`2,671` modules, `138` assets). On-device TestFlight `2.1.0` feel check of zero-lag search & progressive Projector pending owner confirmation.

---

## December 10, 2026 — Calmer Sheet Swipe-Down Glide & Zero-Lag Bottom Hymn Arrows (`2.1.0-sdk58-1` iOS OTA #29)

- **Changes (`himnario/utils/gestureMotion.ts`, `himnario/app/hymn/[id].tsx`, `himnario/components/PageFlipTransition.tsx`, `scripts/test-gesture-motion.cjs`):**
  - Tuned `sheetDismissDurationMs` one notch calmer (`150–255 ms`, speed floor `1250 px/s`, `velocityY * 0.85`, instant `0 ms` at `>= 94%`) for smoother swipe-down glide on `Configurar Texto` and shared sheets without bringing back spring-tail lag.
  - Replaced `router.replace('/hymn/...')` with synchronous in-place `activeId` updates + debounced `router.setParams({ id })` (`150 ms`), dropped the wasted `flipDirection` pre-curl re-render, tightened arrow curls to `155 ms` `Easing.out(Easing.quad)` (`W - 44` / `-W + 52`), switched lookups to O(1) `ALL_HYMNS_BY_ID`, capped non-scrolled curl previews at `5` stanzas, and upgraded `< prev` / `next >` arrows to `<Pressable>` with `14 pt` hitSlop.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #29 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a263b4-89ef-7011-a17d-fdcacf9b36d2`** (group `0ad1b91d-a872-4694-8442-876806a457cf`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 18 `scripts/test-*.cjs` suites (`PASS`), `audit-secrets.py` (`0` findings across `3,514` files), and Metro iOS export (`138` assets).

---

## December 10, 2026 — Floating Transparent Hymn Header, Full-Bleed Edge-to-Edge Canvas & Clear Fullscreen Exit (`2.1.0-sdk58-1` iOS OTA #28)

- **Changes (`himnario/app/hymn/[id].tsx`):**
  - Replaced the solid flex-flow top header (`backgroundColor: theme.background`) with a floating transparent overlay (`position: 'absolute', top: 0, pointerEvents="box-none"`) and a soft see-through feather gradient (`0.74 → 0.34 → 0`) that fades completely to `0%` in Fullscreen Focus mode.
  - Extended `<PageFlipTransition>` and `<ScrollView>` edge-to-edge from `y = 0` with synced `readerTopPad` (`insets.top + 52` normal, `Math.max(insets.top, 18) + 8` fullscreen, shared with page-curl previews) so lyrics pass visibly behind the header and fill the full screen in Fullscreen Focus mode with zero opaque white/cream box.
  - Switched the Fullscreen Focus exit circle to `glassEffectStyle="clear"` (`intensity={42}`) on iOS and a translucent circle on Android.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #28 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a26392-2428-7315-87d8-09e316fbd2ca`** (group `605a491a-c96a-40a1-b570-704ff16c875d`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 18 `scripts/test-*.cjs` suites (`PASS`), `audit-secrets.py` (`0` findings across `3,514` files), and Metro iOS export (`138` assets).

---

## December 10, 2026 — `v2.1.0` UI/UX Micro-Interaction & Zero-Lag Sheet Polish (`2.1.0-sdk58-1` iOS OTA #27)

- **Changes (`himnario/utils/gestureMotion.ts`, `himnario/utils/useSheetBackdropGesture.ts`, `himnario/components/CustomizeReadingSheet.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/components/AddToPlaylistModal.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/components/AppShareSheet.tsx`, `himnario/components/AuthSheet.tsx`, `himnario/components/MiniPlayer.tsx`, `himnario/components/MusicPlayer.tsx`, `himnario/components/ProjectorModal.tsx`, `himnario/app/hymn/[id].tsx`, `scripts/test-gesture-motion.cjs`):**
  - **`CustomizeReadingSheet.tsx` Micro-UX Fixes:** Made small `A` / big `A` interactive (`±1 px`, haptics, endpoint dimming), lifted the live preview ceiling from `28 pt` → `44 pt` (and title to `30 pt`) so font scaling stays live across `12–64 px`, added `−`/`+` nudges + top-right tap-to-reset values to Character Spacing (`±1%`), Word Spacing (`±2%`), and Margins (`±5%`), and made full switch rows tappable.
  - **Zero-Lag Swipe-Down Sheet Engine (`gestureMotion.ts`, `useSheetBackdropGesture.ts`, `TextSizeSheet.tsx` + shared modals):** Added worklet `sheetDismissDurationMs()` + `dismissSheetFromJS()` (`0 ms` immediate close at `progress >= 0.92`, velocity-matched `85–185 ms` cubic-out `withTiming` otherwise) eliminating overdamped `withSpring` bottom-settling lag across `TextSizeSheet`, `AddToPlaylistModal`, `ShareSheet`, `AppShareSheet`, and `AuthSheet`; added `onLayout` exact `travel`, immediate `pointerEvents="none"` pass-through, memoized gestures (downward-only `bodyPan`), pending `draftPx` commit + `Keyboard.dismiss()` on close, tappable `1.65×` Interlineado reset, and reliable `onDismiss` modal handoff into `CustomizeReadingSheet`.
  - **Player, Projector & Fullscreen Polish:** Switched `MiniPlayer` swipe commit to velocity-matched `70–145 ms` cubic-out (instant at `>= 90%`), memoized `MusicPlayer` gestures, converted `ProjectorModal`'s top bar, Keynote dock, and watermark to smooth `210 ms` fading absolute overlays (zero vertical lyrics jump), and faded `< prev`/`next >` arrows + top scrim cleanly with `flexGrow: 1` canvas tap in Fullscreen Focus mode.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #27 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a26365-c8a2-70a8-b899-57d95750f1ba`** (group `4c3662d3-1e9c-4625-b534-6bacc69e5fc8`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 12 edited mobile files), all 18 `scripts/test-*.cjs` suites (`PASS`, including new `sheetDismissDurationMs` tests in `test-gesture-motion.cjs`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,514` files), and Metro iOS export (`2,669` modules, `138` assets). On-device TestFlight `2.1.0` test of small/big `A`, zero-lag `Configurar Texto` swipe-down, and `ProjectorModal` fade pending owner confirmation.

---

## December 10, 2026 — Flicker-Free Player Swipes/Expand, Fullscreen Focus Reader & Liquid Glass 4-Theme `ProjectorModal` (`2.1.0-sdk58-1` iOS OTA #26 + Web `v58`–`v59`)

- **Changes (`himnario/audio/android-playback-controller.ts`, `himnario/audio/native-player.ts`, `himnario/components/MiniPlayer.tsx`, `himnario/components/MusicPlayer.tsx`, `himnario/context/NowPlayingContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/app/_layout.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/ProjectorModal.tsx`, `scripts/test-android-playback.cjs`):**
  - **Flicker-Free Player Swipes & Expand (`android-playback-controller.ts`, `native-player.ts`, `MiniPlayer.tsx`, `MusicPlayer.tsx`):** Introduced intent-driven `desiredPlaying` state so `startTrackLoad` / `load` preserve `isPlaying: true` and transient native `Buffering`/`Loading`/`Ready` events never flip `❚❚` to `▶` (only explicit `Paused`/`Stopped`/`Ended`/interruption/error clears `isPlaying`); removed `MiniPlayer`'s vertical bounce on track swaps/horizontal swipes; added a `450 ms` grace delay before showing the Play/Pause loading spinner in `MusicPlayer` (without dimming or disabling); and stopped `ProgressSection` from snapping to `0:00` during brief `isLoading` pulses.
  - **Fullscreen Focus Reading Mode (`NowPlayingContext.tsx`, `app/_layout.tsx`, `app/hymn/[id].tsx`, `LanguageContext.tsx`):** Single-tap lyrics canvas OR tap **`Pantalla completa` / `Fullscreen`** in the Cloud popover to smoothly animate away top chrome, bottom reading pill/arrows, `MiniPlayer`, and iOS Status Bar via 120Hz Reanimated while preserving horizontal page-curl swiping and offering a subtle top-right translucent exit circle (auto-exiting cleanly on blur or modal open).
  - **Liquid Glass 4-Theme `ProjectorModal` (`ProjectorModal.tsx`, `app/hymn/[id].tsx`, `LanguageContext.tsx`):** Rebuilt `ProjectorModal` to match web `v59`: 4 persisted editorial paper themes (`Obsidiana`, `Pizarra`, `Sepia`, `Marfil` mirrored to AirPlay/HDMI `ExternalProjector`), `2.5 pt` Sacred Ink top progress bar, unified `GlassCloseButton`, floating `GlassSurface` Keynote dock with `4 s` auto-hide, inherited `Personalizar Texto` font family, operator-only **`Siguiente` / `Next`** stanza whisper inside the dock, SF Symbols (`AppMenuIcon`), and in-modal **Quick Hymn Jump** search that switches hymns without dropping AirPlay/HDMI (syncing the reader via `router.replace` on close; zero `ScreenOrientation.lockAsync` calls on iOS).
  - **Web `v58`–`v59` (Commits `f4b126a`, `e042531`):** Collapsed `.reader-smart-rail` cleanly to its `60px` icon pill while the `Apariencia` popover is open (`v58`), fixed `F` / `#reader-focus` fullscreen + Zen Focus lock, and upgraded web Proyector with a floating Keynote glass dock, 4 themes, `?` shortcuts, next-stanza whisper, and `G` quick hymn jump (`v59`). Legacy GitHub Pages disabled (`Branch: None` + unpublished) so Cloudflare Pages serves `himnarioebp.com` exclusively.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #26 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a2634e-03c1-7ccc-abd3-531145a4b0cc`** (group `2aa72efa-65f0-42d3-951d-c2dc4cf04964`)
  - Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`): `v58` **`dbe842d1`** (`https://dbe842d1.ebp-himnario.pages.dev`) · `v59` **`d519e582`** (`https://d519e582.ebp-himnario.pages.dev`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors across all 9 modified mobile files), all 16 `scripts/test-*.cjs` suites (`PASS`, including 20/20 in `test-android-playback.cjs`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,514` files), and Metro iOS export (`2,669` modules, `138` assets). On-device TestFlight `2.1.0` check of `MiniPlayer` swipes, Fullscreen Focus mode, and `ProjectorModal` (including AirPlay/HDMI) pending owner confirmation.

---

## December 10, 2026 — Option B Lossless R2 Silence-Trim (`612/655` `v2` Tracks), Throttled 2-Worker Offline Refresh & Zero-Seek Playback (`2.1.0-sdk58-1` iOS OTA #25 + Pages `v57`)

- **Changes (`himnario/data/audioRegistry.native.ts`, `himnario/audio/offline-audio.ts`, `himnario/audio/native-player.ts`, `himnario/audio/android-playback-controller.ts`, `scripts/test-android-playback.cjs`, `docs/index.html`, `docs/js/audio-player.js`, `AGENTS.md`, `CLAUDE.md`, `EAS.md`; deleted `himnario/data/audioLeadTrim.ts` & `docs/js/audio-lead-trim.js`):**
  - **Lossless R2 Silence Trim (`ebp-himnario-audio`):** Scanned all `655` registered `.m4a` masters at `-52 dB` (`80 ms` leading attack cushion, `600 ms` trailing reverb decay cushion; middle pauses untouched), losslessly trimmed all `612` affected tracks (`325` start + `581` end, removing `2,092 s` / `34.9 min` of dead air total, `0` anomalies) via `ffmpeg -c copy -avoid_negative_ts make_zero -movflags +faststart`, verified `612/612` via `ffprobe` + full-file zero-error AAC decode + `+faststart` box verification, and uploaded `612/612` to R2 (`0` failures). Untouched original masters remain safely in `docs/audio/` in git (never bulk-reupload `docs/audio/` to R2).
  - **Automatic Throttled v2 Refresh (`audioRegistry.native.ts`, `offline-audio.ts`):** Bumped those `612` IDs to revision `2` (`?v=2`) in `AUDIO_REVISIONS` and replaced the unbounded `staleIdsToRedownload` loop in `refreshOfflineAudio()` with a bounded 2-worker background queue (`STALE_REFRESH_CONCURRENCY = 2`, cancelled cleanly on `deleteSavedHymnAudio()` and skipped while `downloadAllHymnAudio()` runs).
  - **Zero-Seek Native & Web Playback + Agent Handoff Notes:** Retired temporary OTA #24 JS seek-offset maps (`audioLeadTrim.ts` / `audio-lead-trim.js`), wired `?v=2` cache-busting on web R2 URLs in `docs/js/audio-player.js`, and added explicit agent notes in `audioRegistry.native.ts`, `native-player.ts`, `offline-audio.ts`, `audio-player.js`, `AGENTS.md`, and `CLAUDE.md`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #25 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a2626e-9eb3-7748-9bea-8fac6c5fcbea`** (group `b03cd256-2c38-4ad9-be59-9445f8d278bd`)
  - Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`, `v57`): **`aaebbad3`** (`https://aaebbad3.ebp-himnario.pages.dev`)
  - Cloudflare R2 (`ebp-himnario-audio`): `612/612` losslessly trimmed `+faststart` `.m4a` tracks uploaded (`0` failures; live `hymn_1.m4a?v=2` verified at `176.41 s`, `hymn_384.m4a?v=2` at `175.75 s`, both `start_time=0.000000`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), `node --check docs/js/audio-player.js`, all 16 `scripts/test-*.cjs` suites (`PASS`, including 20/20 in `test-android-playback.cjs`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings across `3,515` files), and Metro iOS export (`2,669` modules, `138` assets).

---

## December 10, 2026 — `v2.1.0` Liquid Glass Cloud Button & Instant-Skip Audio Engine (`2.1.0-sdk58-1` iOS OTA #24), 89 Lossless `+faststart` R2 Uploads & Web `v56` (`Apariencia` / `Personalizar lectura` + Silence Trim & Prefetch)

- **Changes (`himnario/app/hymn/[id].tsx`, `himnario/audio/native-player.ts`, `himnario/audio/android-playback-controller.ts`, `himnario/audio/offline-audio.ts`, `himnario/data/audioLeadTrim.ts`, `scripts/test-android-playback.cjs`, `docs/index.html`, `docs/css/reading-player.css`, `docs/js/library.js`, `docs/js/customize-reading.js`, `docs/js/audio-lead-trim.js`, `docs/js/audio-player.js`):**
  - **Symmetrical Liquid Glass Cloud Header Button (`app/hymn/[id].tsx`):** Wrapped the top-right Cloud quick-actions trigger in a `36×36` interactive native iOS 26/27 `GlassSurface` circle (`glassEffectStyle="regular"`, `intensity={65}`, matching `GlassCloseButton`'s shadow and contrast, subtle active tint when open, and outer-rim `#34C759` sync dot) with an Android/Web circular tonal fallback.
  - **Zero-Teardown Instant-Skip Native Audio Engine (`native-player.ts`, `android-playback-controller.ts`, `offline-audio.ts`):** Enabled `waitForBuffer: false` (`AVPlayer.automaticallyWaitsToMinimizeStalling = false`) + `playBuffer: 0.5` in `TrackPlayer.setupPlayer()`, replaced per-skip `TrackPlayer.reset() + add()` (which deactivated AirPods `AVAudioSession` on every skip) with a 3-slot sliding native queue (`[prev?, current, next?]`) via `skipToNext()` / `skipToPrevious()` / in-place `TrackPlayer.load()` + `Event.PlaybackActiveTrackChanged` gapless transition sync, added rapid-skip coalescing ("latest target wins"), replaced random-on-tap shuffle with a deterministic Fisher-Yates shuffle deck, delayed self-caching by `1.2s` to eliminate startup bandwidth contention, and added `+1/+2/-1` background prefetching that upgrades pre-queued `https://` items to local `file://`.
  - **Leading-Silence Skip Map (`audioLeadTrim.ts`, `docs/js/audio-lead-trim.js`, `docs/js/audio-player.js`):** Scanned all `655` registered `.m4a` tracks via `ffmpeg silencedetect` at `-50 dB` with an `80 ms` natural attack cushion (`336/655` trims, skipping `2.04 s`–`6.40 s` of dead air on tracks such as Hymns `#1–#8`, `#154`, `#186`, `#257`, `#532`), wired into mobile (with a one-shot `State.Ready`/`Playing` guard cleared on manual user seeks) and `himnarioebp.com` web audio (alongside next-track `<audio>` preloading & deterministic web shuffle).
  - **Lossless `+faststart` R2 Remux (`ebp-himnario-audio`):** Losslessly remuxed (`ffmpeg -c copy -movflags +faststart`) all `89` non-faststart recordings (`Hymns #1–#91`) and uploaded `89/89` to Cloudflare R2 (`Cache-Control: public, max-age=86400`), verified live via `Range: bytes=0-1023` (`moov in first 1KB: true`).
  - **Web `v56` Polish (`docs/index.html`, `docs/js/library.js`, `docs/js/customize-reading.js`, `docs/css/reading-player.css`):** Renamed reader popover & rail to `Apariencia` / `Appearance` and studio modal to `Personalizar lectura` / `Customize Reading`, and replaced the rectangular mouse-click focus outline on reader sliders with a circular keyboard-only `:focus-visible` halo.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #24 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a26255-97dc-7642-b1da-9b0998a08ef9`** (group `ede5730b-3164-4383-9883-1bf6357b26dd`)
  - Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`, `v56`): **`dd9fe0eb`** (`https://dd9fe0eb.ebp-himnario.pages.dev`)
  - Cloudflare R2 (`ebp-himnario-audio`): `89/89` lossless `+faststart` `.m4a` files (`Hymns #1–#91`) uploaded (`0` failures)
- **Verification & Remaining Manual Step:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), `node --check` on all 4 web JS files, all 16 `scripts/test-*.cjs` suites (`PASS`, including 19/19 in `test-android-playback.cjs`), `test-web-search.js` (`761/761`), `audit-secrets.py` (`0` findings), Metro iOS export (`2,670` modules), and live R2 `moov`-in-first-1KB check (`true`). On-device AirPods/TestFlight `2.1.0` test + adding the 4-click Cloudflare Dashboard Cache Rule (`Hostname == audio.himnarioebp.com` AND `URI Path ends with .m4a` → Eligible for cache, since Wrangler OAuth only has `zone (read)`) pending owner action.

---

## December 10, 2026 — Phase 1 Web Admin Console Facilitation, Top Trusted-Device Banner & Reader Studio Outside-Click Auto-Save (`himnarioebp.com` Pages `v55`)

- **Changes (`docs/js/customize-reading.js`, `docs/index.html`, `docs/account.html`, `docs/js/account.js`, `docs/login.html`, `docs/css/login.css`, `docs/js/login.js`):**
  - **Reader Studio Auto-Save on Outside Click (`customize-reading.js`):** Clicking the dimmed backdrop outside `#customize-reading-dialog` now automatically saves `{ ...draft }` and closes, while the top-left `✕` button explicitly discards changes without saving.
  - **Prominent Top Trusted-Device Banner (`login.html`, `login.css`, `login.js`):** Surfaces a 1-click **`Confiar (90 días)`** banner at the top of the Admin Console across all 8 tabs whenever the current admin browser is not yet trusted (editable device name pre-filled, dismissible for the session, auto-hides once trusted).
  - **Full Desktop Church, Update & Choir Management (`login.js`, `login.css`):** Unlocked already-live Worker endpoints (`POST/PUT/DELETE /mod/churches`, `PUT /mod/choirs/:slug`, `DELETE /mod/choirs/:slug`, `PUT /mod/choirs/repertoire`) via a right-anchored slide-over editorial drawer (`#adm-drawer`) with **`+ Nueva iglesia`**, **Edit-and-Approve**, **Edit-and-Publish**, live Apple/Google/Street View links, photo deletion, a structured **Service Times Builder** matching `himnario/utils/churchSchedule.ts` (`serializeSchedule()`), searchable Approved Churches, and Choir Rename/Delete + Repertoire Editor with live `HYMNS_DB` hymn title chips.
  - **High-Speed Triage, Bulk Bar, Optimistic Undo Toast, Keyboard Shortcuts & Smarter Tabs:** Added bottom-left optimistic action toast (`#adm-toast`) with 5-second **Undo** on reversible comment hide/restore, checkboxes + floating bottom bulk command bar (`#adm-bulk-bar`) for Feedback/Reports/Comments, `J`/`K`/`A`/`R`/`E`/`?`/`Esc` keyboard triage + `#adm-shortcuts-dialog` cheat sheet, Accounts **Card/Table view toggle** + 1-click **`Ver comentarios`** (`userId` filter chip) + **`Perfil ↗`**, Feedback category filters/search + **`Abrir Himno ↗`** + pre-filled bilingual `mailto:` reply templates, and Hymn Reactions sort pills (`Más «No me gusta»` default) with real hymn titles & fixed `/himnos/:id` links.
  - **Unified Admin Entry (`account.html`, `account.js`):** Redirected legacy production `/account?admin=1` cleanly to `/login#admin` while preserving `#action=verify` / `#action=reset` and `?env=security` flows untouched.
- **Published:**
  - Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`, `v55`): **`49a5d929`** (`https://49a5d929.ebp-himnario.pages.dev`)
- **Verification:** `node --check` on `customize-reading.js`, `account.js`, `login.js` (`0` errors), `node scripts/test-web-search.js` (`761/761`), all 16 `scripts/test-*.cjs` suites (`224/224 PASS`, including strict R2 avatar `referrerPolicy`, ID regex, open-redirect, and trusted-device Worker tests), and `python scripts/audit-secrets.py` (`0` findings across `1,918` files).

---

## December 10, 2026 — Desktop Hymn Reader Editorial Upgrade: Fluid Wide Container & Smart Margins, 4 Apple Books Paper Themes, 12 Editorial Fonts & Zen Focus Mode (`himnarioebp.com` Pages `v54`)

- **Changes (`docs/index.html`, `docs/js/customize-reading.js`, `docs/js/library.js`, `docs/css/reading-player.css`, `docs/css/unified.css`):**
  - **Fluid Wide Desktop Reading Container & Zero-Cutoff Margins:** Raised desktop `#reader .reading` canvas from `840px` → `min(1480px, 100%)` with symmetric `92px` left/right rail clearance, widened `#title` from `780px` → `min(1260px, 100%)` with `text-wrap: balance`, raised default `#lyrics` `--reader-max-w` from `760px` → `min(1180px, 100%)` across both `reading-player.css` and `unified.css`, recalibrated custom Margins (`-50%..+150%`) cleanly from `1560px` full-bleed down to a `320px` safe floor (eliminating cramped centered wrap cutoffs), widened preview stanzas inside `#customize-reading-dialog`, and tightened desktop `.ebp-curl-edge` from `clamp(96px, 24vw, 340px)` → `clamp(56px, 8.5vw, 128px)` so wide lyrics stay 100% text-selectable.
  - **4 Apple Books–Style Paper Themes (`ivory`, `sepia`, `slate`, `obsidian`):** Added persisted paper palettes (`ebp-paper-theme`, remembering preferred light & dark paper on `#theme`/`#reader-theme` toggles), instant zero-flash `<head>` boot paint for Sepia/Slate reloads, live 4-swatch strips in both `#reader-text-settings` (`#reader-quick-themes`) and `#customize-reading-dialog` (`#cr-theme-grid`), and full paper cascade into `.reader-header`, `#reader-text-settings`, `.audio-dock`, and 3D `.ebp-curl-*` layers.
  - **12 Curated Editorial Fonts (3×4 Grid):** Expanded `FONTS` from 9 → 12 by adding **Cormorant Garamond**, **Playfair Display**, and **Atkinson Hyperlegible** (`Accesible` / `Legible`) in `docs/index.html` and `docs/js/customize-reading.js`.
  - **Zen / Focus Reading Mode & `2px` Progress Hairline:** Added `#reader-focus` button + `F` hotkey + `Escape` exit + mouse-edge peek (`body.reader-focus-peek`) + subtle floating `#reader-focus-exit` pill (`Salir de enfoque · F`), paired with a delicate `2px` top `#reader-progress` scroll progress hairline (hidden on short 1-screen hymns and in print/projection).
- **Published:**
  - Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`, `v54`): **`915249e7`** (`https://915249e7.ebp-himnario.pages.dev`)
- **Verification:** `node --check docs/js/customize-reading.js` & `docs/js/library.js` (`0` errors), `node scripts/test-web-search.js` (`761/761`), all 16 `scripts/test-*.cjs` suites (`224/224 PASS`), `python scripts/audit-secrets.py` (`0` findings across `3,514` files). Live Chrome visual verification skipped (Chrome remote debugging prompt not used).

---

## December 10, 2026 — Live `v2.0.0` Blank Report/Contact Sheet Fix (`2.0.0-sdk58-1` iOS OTA #11 + Android OTA #7) & Desktop Zero-Flash Route Guard (Pages `v53`)

- **Changes:**
  - **Live `v2.0.0` (`2.0.0-sdk58-1`) Report/Contact Fix:** Backported the verified working `feedback-sheet.tsx` (fixing the blank iOS 26/27 `formSheet` regression from OTA #10 `01a25785` via Reanimated root `interpolateColor`, direct `<ScrollView>` child, `<Stack.Toolbar>` Liquid Glass `✕`, and clean `_layout.tsx` `formSheet` options) + `useAccessibilityPrefs.ts` + Hymn #364 fix, and updated all web fallback/contact URLs on both `2.0.0` and `main` (`utils/feedback.ts`, `AuthSheet.tsx`, `VerseCard.tsx`, `LanguageContext.tsx`) from `/feedback.html` (`308`) to `https://himnarioebp.com/feedback` with a `Linking.openURL` fallback inside `AuthSheet.openExternalLink`.
  - **Desktop Zero-Flash Route Guard (`docs/index.html`, `docs/js/library.js`):** Added a synchronous `<head>` boot script + style hiding `#home-view` before first paint on `/himnos`, `/indice`, `/favoritos`, and `/himnos/:id` (plus instant `#0b0a0a` dark-mode boot paint), cleared automatically in `library.js` once `resolveRoute()` mounts.
- **Published:**
  - `2.0.0-sdk58-1` iOS OTA #11 (App Store Build #49, branch `production`, platform `ios`; `2.1.0-sdk58-1` untouched): **`01a261e4-4e8b-7105-84d4-d3a81294f904`** (group `289acc5a-59e9-4235-b320-a6fd45fc1831`)
  - `2.0.0-sdk58-1` Android OTA #7 (`versionCode 5`, branch `production`, platform `android`): **`01a261e5-aeb4-7cd7-92fc-750c38d06428`** (group `24937aca-96f1-4f19-94f0-ab333061e1c7`)
  - Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`, `v53`): **`e83140e3`** (`https://e83140e3.ebp-himnario.pages.dev`)
- **Verification:** `tsc --noEmit` (`0` errors on both `2.0.0` worktree and `main`), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings across `3,514` files), `node --check docs/js/library.js`, and Metro iOS (`2,656` modules) + Android (`2,725` modules) bundle exports. On-device App Store `v2.0.0` relaunch verification pending owner test.

---

## December 9, 2026 — Desktop Web Parity: `Personalizar Texto` Studio Modal, 3×3 Squircle `Aa` Font Grid & Quick `Aa` Reader Tiles (`himnarioebp.com` Pages `v48`)

- **Changes (`docs/js/customize-reading.js`, `docs/index.html`, `docs/js/library.js`, `docs/js/page-flip.js`, `docs/css/reading-player.css`):**
  - Ported the full Apple Books–style **`Personalizar Texto` / `Customize Text`** studio modal (`#customize-reading-dialog`) to the desktop companion website (`himnarioebp.com`): pinned live current-hymn preview at top with circular `✕`/`✓` + independent Light/Dark preview toggle chip, 3×3 visual squircle `Aa` font grid with all 9 fonts (native Apple fonts first + non-blocking Google Webfont fallbacks for Windows/Chrome) reflecting **Texto en negrita** live, single-line `Aa` badge, Sacred Ink burgundy toggles, interactive horizontal tick ruler for Line Spacing (`0.85×–2.80×`), Character Spacing (`-10%..+20%`), Word Spacing (`-20%..+20%`), Margins (`-50%..+80%`), Left-Align Lyrics with centered hymn title & verse numbers (`1`, `2`, `3`, `CORO`), click-value-pill reset, and bilingual `ebp:langchange` sync.
  - Upgraded the compact reader `#reader-text-settings` popover with 3 quick `Aa` squircle tiles (`Clásica`, `Moderna`, `Suave`) + bottom **`Personalizar`** deep-link pill, persisted all 9 typography fields in `localStorage`, and cascaded CSS variables automatically into 3D page-turn previews.
- **Published:**
  - **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** **`a07850eb`** (`https://a07850eb.ebp-himnario.pages.dev`, `v52` — dedicated wide `1060px` 2-column desktop editorial typography studio with `420px` left controls sidebar + open-by-default 3×3 `Aa` grid + sleek thin scrollbars, right live hymnal page sheet showing full untruncated title + multiple stanzas + italic chorus + live specs footer, full-width header bar w/ `Restablecer`, Light/Dark preview pill & `✓ Guardar`, and responsive `<860px` mobile stacked fallback; supersedes `5ad14c68` `v51`)
- **Verification:** `node --check` on `customize-reading.js`, `library.js`, `page-flip.js` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,513` files). Live Chrome visual verification skipped because Chrome remote debugging prompt timed out; verified deploy live via Wrangler Pages.

---

## December 9, 2026 — `Personalizar Texto` Polish: 3×3 Squircle `Aa` Visual Font Grid, Zero-Wrap `Aa` Badge & Clean Settings Row (`2.1.0-sdk58-1` iOS OTA #23)

- **Changes (`himnario/components/CustomizeReadingSheet.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/components/screens/Settings.android.tsx`):**
  - Replaced the vertical font list inside `CustomizeReadingSheet` with a 3×3 visual squircle `Aa` grid (all 9 native iOS fonts visible at once with live Bold reflection when `Texto en negrita` is toggled).
  - Widened `glyphBadge`/`glyphBadgeBold` to `30pt` with `numberOfLines={1}` + `adjustsFontSizeToFit` so `Aa` never wraps across two lines.
  - Removed the `Clásica · 22 px` summary label from the `Personalizar Texto` row in both `Settings.ios.tsx` and `Settings.android.tsx`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #23 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25d93-fb1b-7044-aaea-e0ebfaa201fd`** (`https://u.expo.dev/update/01a25d93-fb1b-7044-aaea-e0ebfaa201fd`, group `5ef05cc7-641f-42ec-b5cb-29fc8132a6e6`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,512` files), and Metro iOS bundle export (`2,669` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — `Personalizar Texto` Studio v2: 9 Native iOS Fonts w/ Inline Preview Drawer, Word/Char Spacing, `DialRuler`, Sacred Ink Palette & `Configurar Texto` Deep-Link (`2.1.0-sdk58-1` iOS OTA #22)

- **Changes (9 files across `himnario/`):**
  - Expanded `ReaderFontStyle` to 9 genuine built-in native iOS fonts (`Clásica`, `Moderna (San Francisco)`, `Suave`, `Avenir Next`, `Iowan`, `Seravek`, `Charter`, `Georgia`, `Palatino`) and replaced the `CustomizeReadingSheet` dropdown with an Apple Books–style inline expanding font preview drawer right below the pinned preview.
  - Expanded Character Spacing to `-10%..+20%`, added persisted Word Spacing (`-20%..+20%`) via `himnario/utils/wordSpacing.tsx`, switched Line Spacing to our tactile horizontal-locked `DialRuler`, and replaced default green switches/accents with **Sacred Ink** (`#6E1619` / `#9E2F34`).
  - Kept verse numbers (`1`, `2`, `3`) & `CORO` centered in Left-Align mode, added a bottom `Personalizar` / `Customize` pill in `TextSizeSheet` launching `CustomizeReadingSheet` with a live preview of the current hymn, fixed `TextSizeSheet`'s floating grabber pill hover gap, added a Light/Dark preview chip in the pinned preview stage, and made every individual numeric readout tappable to reset.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #22 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25d7f-c4bf-7b39-b4f7-8e9a52344f13`** (`https://u.expo.dev/update/01a25d7f-c4bf-7b39-b4f7-8e9a52344f13`, group `146fd1d4-f633-4a37-8569-daa678401162`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,512` files), and Metro iOS bundle export (`2,669` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Apple Books `Personalizar Texto` Studio in Settings, Cloud Popover 1-Tap Language Switch & Unified Native Liquid Glass `✕` Buttons (`2.1.0-sdk58-1` iOS OTA #21)

- **Changes (14 files across `himnario/`):**
  - Built `CustomizeReadingSheet.tsx` (Apple Books `Customize Theme` layout: pinned live hymn preview at top with circular `✕`/`✓`, grouped `Texto` + `Accesibilidad y diseño` cards with Font, independent Bold Text, Size, and collapsible `Customize` master toggle for Line Spacing, Character Spacing, Margins & Left-Align Lyrics) and replaced the tall inline Settings sliders on iOS & Android with one clean `Personalizar Texto ›` row.
  - Added `Idioma` / `Language` 1-tap hymn language toggle (`Español` / `English` pill) in the Hymn Reader's top-right Cloud popover and refined `Configurar Texto` / `Configure Text` to `17pt` `SemiBold`.
  - Created shared `GlassCloseButton.tsx` (native iOS 26/27 interactive Liquid Glass circular `✕` matching `Send Feedback`'s Sacred Ink `xmark`) and unified all 8 close buttons across `TextSizeSheet`, `CustomizeReadingSheet`, Hymn Reader, `AddToPlaylistModal`, `AppShareSheet`, `PdfEditor`, `ShareSheet`, and `MusicPlayer`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #21 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25d66-6fc6-7e39-a24b-f2171ec09401`** (`https://u.expo.dev/update/01a25d66-6fc6-7e39-a24b-f2171ec09401`, group `d6c48206-791c-443b-9d7c-5eca22f9023e`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,511` files), and Metro iOS bundle export (`2,668` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — `Configurar texto` Polish: Apple SF Rounded (`Suave`) 3rd Font Tile, Top-Left Circular `✕` Header & Taller Popover (`2.1.0-sdk58-1` iOS OTA #20)

- **Changes (`himnario/theme/fonts.ts`, `himnario/theme/ThemeContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/components/TextSizeSheet.tsx`):**
  - Replaced the 3rd font preset with Apple's native **`ui-rounded`** (SF Rounded — **`Suave` / `Rounded`**) so the three tiles offer three unmistakably distinct native designs (**Clásica** · **Moderna** · **Suave**), migrating any saved `'bold'` preference automatically.
  - Added an Apple Books–style circular `✕` dismiss button on the top-left next to **`Configurar texto` / `Configure text`** and gave the floating glass card taller, airier vertical spacing (`80pt` `Aa` tiles, `36pt` header row, `12–13pt` vertical rhythm).
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #20 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25d50-8ff7-701a-8315-8031048bb18f`** (`https://u.expo.dev/update/01a25d50-8ff7-701a-8315-8031048bb18f`, group `06b61831-b9a4-485c-a897-670b6c3181d1`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — `AA Texto` Polish: 3 Apple Books `Aa` Font Tiles, Swipe-Down from Middle, Bottom-Bar Tap Dismiss & `22 px` Spacing (`2.1.0-sdk58-1` iOS OTA #19)

- **Changes (`himnario/theme/fonts.ts`, `himnario/theme/ThemeContext.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/hymn/[id].tsx`):**
  - Replaced the preview box in `TextSizeSheet` with 3 Apple Books–style `Aa` font tiles (**Clásica** / **Moderna** / **Negrita**) persisted in `ThemeContext` + `AsyncStorage` and applied live to hymn titles, lyrics, and page-curl previews.
  - Added downward swipe-to-dismiss across the grabber and entire left/middle body (`bodyPan` with horizontal fail offset so sliders and `BrightnessPillBar` remain uninterrupted), fixed bottom-bar tap-to-dismiss via `pointerEvents="box-none"` on `sheetHost`/`iosPopoverWrap`, and increased `rowBlock` vertical gap so `22 px` never overlaps the larger `A` icon.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #19 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25d42-f269-7474-b16b-58db22c8e6c0`** (`https://u.expo.dev/update/01a25d42-f269-7474-b16b-58db22c8e6c0`, group `b8e8afce-8793-4d27-bd3f-b977e96f6b38`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Apple Books Inverted Left-Spine Page Unfold (`2.1.0-sdk58-1` iOS OTA #18)

- **Changes (`himnario/components/PageFlipTransition.tsx`, `himnario/app/hymn/[id].tsx`):**
  - Re-architected backward page turns (`dir < 0`, swipe left-to-right & `< prev` button) in `PageFlipTransition.tsx` so the book spine remains anchored on the left edge (`isLeft = false`): the current hymn remains stationary underneath while the previous hymn unfolds rightward from `-W → W - 1` on top, casting a diagonal shadow onto the current page and showing the previous hymn's mirrored ink bleed-through (`prevBackPreview` via `renderPrevBack`) on the curled reverse paper flap.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #18 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25d37-24b9-74fb-ab16-ef5eab3bc310`** (`https://u.expo.dev/update/01a25d37-24b9-74fb-ab16-ef5eab3bc310`, group `d54bc31e-9f56-43cd-9837-a27f368acf53`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Clean Buttonless iOS `Link.Preview` Lyrics Card & Top Cloud Sync Header in Quick-Actions Popover (`2.1.0-sdk58-1` iOS OTA #17)

- **Changes (`himnario/app/hymn/[id].tsx`):**
  - Wired Expo Router's `useIsPreview()` so long-press Peek previews render clean editorial lyrics with a compact centered `El Buen Pastor` mark and gentle `54pt` bottom fade — hiding the overlapping `AA TEXTO | CLARO` bar, `▶ Play` button, `< prev / next >` arrows, `✕`/`☁️` header buttons, and `addRecent` side effect during peeks.
  - Moved the flush 1-tap Cloud sync row (`Isaac Duran / Sincronizar ↻` or Sign In) to the **top** of the Cloud quick-actions popover above `Guardado / 👍 / 👎` and the 4 single-word menu items.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #17 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25d03-e90b-7633-a054-eeadcf2a8798`** (`https://u.expo.dev/update/01a25d03-e90b-7633-a054-eeadcf2a8798`, group `5bf48fb7-9852-4ab6-8cb3-876d244cfc50`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Single-Slot Compact Liquid Glass Toast Capsules, Popup Restraint & Full `30:00` Sleep Timer Badge (`2.1.0-sdk58-1` iOS OTA #16)

- **Changes (`himnario/components/ToastCapsule.tsx`, `himnario/utils/toast.ts`, `himnario/app/_layout.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/MusicPlayer.tsx`):**
  - Replaced full-width stacking `sonner-native` banners with a compact, auto-sized centered iOS 26/27 Liquid Glass capsule (`ToastCapsule.tsx`) modeled on FrameKit's `StatusToastView` & Deargrain's Dynamic Island HUD, reusing a single fixed toast ID (`ebp-status-capsule`) with `visibleToasts={1}` and `enableStacking={false}` so toasts never pile up over menus or album art.
  - Removed redundant toasts from self-evident in-place toggles: **Guardar** inside the Hymn Reader Cloud popover (`app/hymn/[id].tsx`) and **Sleep Timer** inside `MusicPlayer.tsx` (matching `1x` Speed: crisp haptic + instant visual morph).
  - Fixed the truncated `🌙 30...` Sleep Timer pill in `MusicPlayer.tsx` by switching the Sleep Timer wrapper from fixed `width: 52` to flexible `sleepActionWrap` (`minWidth: 52`) + `paddingHorizontal: 10` on `sleepBadgeActive`, so `🌙 30:00` displays cleanly in full.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #16 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25ce1-5fce-7aae-8c13-b5e7aacca612`** (`https://u.expo.dev/update/01a25ce1-5fce-7aae-8c13-b5e7aacca612`, group `4062d5fe-491a-4f15-949c-f3db848deda1`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,509` files), and Metro iOS bundle export (`2,666` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Comprehensive `v2.1.0` Reader Fixes + IA/UI/UX/IxD Audit Polish (`2.1.0-sdk58-1` iOS OTA #15)

- **Changes (19 files across `himnario/`):**
  - **Page-Curl Shadow & `reduceMotion` (`PageFlipTransition.tsx`):** Eliminated the phone corner bowtie/triangle shadow glitch by replacing the 4-strip edge gradients (`Layer 3A`) with a transparent `fwrapShadowHost` using native iOS `CALayer` alpha-silhouette drop shadow around the exact clipped leaf (matching Desktop `filter: drop-shadow(...)` without changing fold math), plus `reduceMotion` support.
  - **Zero Line-1 Clipping at `0.85×` + Proportional Compact Rhythm (`app/hymn/[id].tsx`):** Kept `0.85×–2.60×` intact while rendering stanza lines individually with safe CoreText height (`>= 1.24×`) and negative `marginTop` on lines 2+ so Line 1 Spanish capitals/accents never clip, and scaled all 4 vertical gaps (`HIMNO N.º → Title`, `Title → Verse 1`, `Label → Line 1`, `Stanza → Stanza`) proportionally as `Interlineado` tightens.
  - **Option 1 `AA Texto` (`TextSizeSheet.tsx`, `BrightnessPillBar.tsx`):** Added a compact live 2-line preview of the current hymn on top of `Tamaño` & `Interlineado` paired with a sleek, tall (`52pt` wide, full-height) Control Center vertical `Brillo` pillar.
  - **IA / 120Hz IxD / Devotional UX (`IA-UX-IXD-SKILLS-AUDIT.md`):** Added React Navigation `<ThemeProvider>`, `unstable_settings` root anchor, bilingual `app/+not-found.tsx`, `NativeTabs` `tabPress` haptic, semantic `utils/haptics.ts`, `TactilePressable` `reduceMotion`, Reanimated v4 scroll migrations (`home`, `hymns`, `FavoritesScreen`, `PlaylistDetailScreen`), persisted Recent Searches + instant hymn-number jump in `Himnos`, 1-tap Undo `sonner-native` toasts on Favorite/Playlist removals, Oyelo-style session-only `moon`/`moon.fill` Sleep Timer in `NowPlayingContext` & `MusicPlayer`, and `selectable` address/servant text in `churches.tsx`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #15 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25cd3-f778-7dad-b289-35cb2249dbd5`** (`https://u.expo.dev/update/01a25cd3-f778-7dad-b289-35cb2249dbd5`, group `b5008134-7dd2-4edc-8c44-1e4d8b6746c3`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,508` files), and Metro iOS bundle export (`2,665` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Minor UI Polish Sweep: Proportional Vertical `Brillo` Pillar, Cleaner `Inicio` Front Page, Unified SF Symbols & Smooth Settings Liquid Glass Sliders (`2.1.0-sdk58-1` iOS OTA #14)

- **Changes (`himnario/components/BrightnessPillBar.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/(tabs)/home.tsx`, `himnario/components/HomeHeaderActions.tsx`, `himnario/app/(tabs)/hymns.tsx`, `himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/app/churches.tsx`):**
  - Enlarged the vertical Apple Control Center `Brillo` pillar (`60pt` wide, `118pt` min height, `22pt` sun icon, `12.5pt` bold tabular `%`) and separated it cleanly from **Tamaño** & **Interlineado** with a vertical hairline divider and aligned `Brillo` eyebrow.
  - Decluttered `Inicio` (`home.tsx` & `HomeHeaderActions.tsx`): removed redundant Hero brand line, Motto bottom CTA, and verbose `Recientes` subtitle; upgraded cards to `borderRadius: 20, borderCurve: 'continuous'` + tactile spring press; swapped icons to native SF Symbols (`AppMenuIcon`) and wired *Reduce Transparency* fallback on top-right header circles.
  - Unified remaining `MaterialIcons` across `Himnos` and `Favoritos` onto native SF Symbols (`AppMenuIcon`), added `borderCurve: 'continuous'` on grouped search cards/inputs, added `tabular-nums` on `Himnos` and `Iglesias` distance/summary readouts, and removed discrete `step` props on `Settings.ios.tsx` SwiftUI sliders so iOS 26/27 renders smooth Liquid Glass magnifying thumbs.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #14 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25ca4-9396-7312-8732-41b60eadd0e9`** (`https://u.expo.dev/update/01a25ca4-9396-7312-8732-41b60eadd0e9`, group `f9da6177-c8fb-44d3-b924-433c40119770`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,507` files), and Metro iOS bundle export (`2,664` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Vertical Apple Control Center `Brillo` Pillar & Strictly Horizontal Zero-Wobble `DialRuler` (`2.1.0-sdk58-1` iOS OTA #13)

- **Changes (`himnario/components/BrightnessPillBar.tsx`, `himnario/components/DialRuler.tsx`, `himnario/components/TextSizeSheet.tsx`):**
  - Converted `BrightnessPillBar` into an upright `50pt`-wide Apple Control Center vertical brightness pillar placed in a clean 2-column layout beside **Tamaño** (Liquid Glass slider) and **Interlineado** (`DialRuler`), making the floating card noticeably shorter and keeping ~80% of the hymn visible.
  - Eliminated vertical wobble/bounce on **Interlineado** (`DialRuler.tsx`) by locking `alwaysBounceVertical={false}`, `directionalLockEnabled`, `contentInsetAdjustmentBehavior="never"`, `automaticallyAdjustContentInsets={false}`, and removing extra vertical `tickSlot` padding.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #13 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25b18-fc8d-7824-9b35-57fd0e119825`** (`https://u.expo.dev/update/01a25b18-fc8d-7824-9b35-57fd0e119825`, group `83fe8ad2-f3b4-4dc2-b106-015cbe184392`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Redesigned Cloud Quick-Actions Popover: Larger `17pt` Typography, 1-Word Labels & Flush Cloud Sync Footer (`2.1.0-sdk58-1` iOS OTA #12)

- **Changes (`himnario/app/hymn/[id].tsx`, `himnario/context/LanguageContext.tsx`):**
  - Reordered the top-right Liquid Glass quick-actions popover so immediate hymn reactions (**Guardar / 👍 / 👎**, `44pt` tall, `15pt` SemiBold) appear first at the top, followed by `17pt` Apple `.body`-sized menu rows (`48pt` tall, inset hairline dividers) and a flush bottom Cloud sync footer (removing the heavy nested dark card box).
  - Simplified labels in both `es` and `en` to eliminate repetition (`Guardar en lista` → `Listas` / `Playlists`, `Compartir y PDF` → `Compartir` / `Share`, `Sincronizado en la nube` → `Sincronizado` / `Synced`).
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #12 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25b11-5ff3-7ecd-9b46-5a8d832fa237`** (`https://u.expo.dev/update/01a25b11-5ff3-7ecd-9b46-5a8d832fa237`, group `b45b0052-deb1-4566-9516-2ed111012063`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Unified Hybrid `TextSizeSheet`: Liquid Glass Size Slider + `DialRuler` Line Spacing + Left-Right `BrightnessPillBar` (`2.1.0-sdk58-1` iOS OTA #11)

- **Changes (`himnario/components/TextSizeSheet.tsx`, `himnario/components/DialRuler.tsx`, `himnario/components/BrightnessPillBar.tsx`):**
  - Combined all three controls in one compact floating Liquid Glass card with a single top-right `Restablecer` word (no tab switching, no `Compacto`/`Normal`/`Amplio` pills):
    - **Tamaño:** Continuous native iOS 26/27 SwiftUI Liquid Glass `Slider` (glass circle thumb on touch) with `textformat.size.smaller`/`larger` step buttons and inline tappable `px` input.
    - **Interlineado:** Compact `38pt` recessed magnifying `DialRuler` with rigid/selection haptics and `minus`/`plus` step buttons.
    - **Brillo:** Compact `38pt` left-to-right interactive `BrightnessPillBar` with auto-contrasting left/right sun icons and `10%` haptic ticks.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #11 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25b0c-2b5b-7fe8-99b4-ac2318e6d491`** (`https://u.expo.dev/update/01a25b0c-2b5b-7fe8-99b4-ac2318e6d491`, group `a15f903a-7cdb-435d-a1ce-e8cdb086667b`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Unified Compact 3-Slider Liquid Glass `TextSizeSheet` with Single `Restablecer` Word (`2.1.0-sdk58-1` iOS OTA #10)

- **Changes (`himnario/components/TextSizeSheet.tsx`, removed unused `DialRuler.tsx` & `BrightnessPillBar.tsx`):**
  - Replaced tabbed switcher and preset pills (`Compacto`/`Normal`/`Amplio`) with one compact floating Liquid Glass card displaying **Tamaño**, **Interlineado**, and **Brillo** together over clean hairline dividers.
  - Wired all three rows to continuous native iOS 26/27 SwiftUI `<Slider>` controls (`@expo/ui/swift-ui` without `step` jitter) so Apple's native Liquid Glass thumb circle blooms on touch, flanked by tappable SF Symbol step buttons (`textformat.size.smaller`/`larger`, `minus`/`plus`, `sun.min`/`sun.max.fill`).
  - Added a single top-right `Restablecer` word that resets font size, line spacing, and brightness together, while keeping inline tappable `px` editing.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #10 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25b06-a34b-7c99-b2f1-2d4c9f60223b`** (`https://u.expo.dev/update/01a25b06-a34b-7c99-b2f1-2d4c9f60223b`, group `5930d8c8-a4cc-414c-8575-7c493c024623`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`2,662` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Refined `TextSizeSheet` UI: Recessed `DialRuler` with Seamless Edge Fade, Centered Readout & Apple-Style Left-Right `BrightnessPillBar` (`2.1.0-sdk58-1` iOS OTA #9)

- **Changes (`himnario/components/DialRuler.tsx`, `himnario/components/BrightnessPillBar.tsx`, `himnario/components/TextSizeSheet.tsx`):**
  - Seated `DialRuler` inside a soft recessed `44pt` continuous pill capsule with top pointer dot + center needle, and tuned tick opacity falloff (`0%` at edges) to eliminate rectangular clipping over transparent Liquid Glass.
  - Built `BrightnessPillBar.tsx` — a full-width `44pt` Control Center–style horizontal left-to-right pill scroller (tap-anywhere + 120Hz pan, pill-capped fill, auto-contrasting left/right sun icons, `10%` & endpoint haptics) for the **Brillo** tab.
  - Simplified `TextSizeSheet.tsx` with a mathematically centered bold tabular value pill (`22 px`, `1.40×`, `77%`) and unobtrusive right `Restablecer`/`Automático` pill when overridden.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #9 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25afd-ab5c-774c-b115-cc8d2c961b9c`** (`https://u.expo.dev/update/01a25afd-ab5c-774c-b115-cc8d2c961b9c`, group `5af4b0e7-028a-45ff-a1f2-20616fe75aff`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `python scripts/audit-secrets.py` (`0` findings), and Metro iOS bundle export (`138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 9, 2026 — Tactile `DialRuler` Text Controls, Native `<Stack.Toolbar>` `formSheet` Headers, `MiniPlayer` Swipe Haptics/Pulse & Global `Reduce Transparency` Safeguard (`2.1.0-sdk58-1` iOS OTA #8)

- **Changes (`himnario/components/DialRuler.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/utils/useAccessibilityPrefs.ts`, `himnario/components/GlassSurface.tsx`, `himnario/components/MiniPlayer.tsx`, `himnario/app/_layout.tsx`, `himnario/app/about-sheet.tsx`, `himnario/app/feedback-sheet.tsx`, `himnario/components/AuthSheet.tsx`):**
  - **Tactile Magnifying `DialRuler`:** Replaced sliders inside `TextSizeSheet` (`Tamaño` | `Espacio` | `Brillo`) with a 120Hz Reanimated `DialRuler` featuring Gaussian bell-curve magnifying ticks, center accent needle, velocity-throttled `Rigid` haptics on whole stops & `selection` on minor ticks, two-way button/preset sync, and full VoiceOver `adjustable` actions.
  - **Native `<Stack.Toolbar>` on `formSheet` Modals:** Upgraded `/about-sheet`, `/feedback-sheet`, and native-sheet `/auth-sheet` headers to Expo Router SDK 58 `<Stack.Toolbar>` + `<Stack.Toolbar.Button>` Liquid Glass buttons, standardized `sheetCornerRadius: 28`, and added swipe-up translucent-to-solid detent transition on `/about-sheet`.
  - **`MiniPlayer` Polish:** Added threshold-crossing swipe haptic (`ImpactFeedbackStyle.Light`), commit selection tick, neighbor slot opacity crossfade during horizontal track swipes, and an Oyelo-inspired subtle attention pulse on track start/change (skipped under `reduceMotion`).
  - **Global `Reduce Transparency` & `Reduce Motion` Store:** Added `useAccessibilityPrefs.ts` (`useSyncExternalStore`) wired into `GlassSurface`, `TextSizeSheet`, `MiniPlayer`, `_layout.tsx`, `about-sheet.tsx`, and `feedback-sheet.tsx` so iOS *Reduce Transparency* cleanly swaps glass surfaces to solid opaque cards.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #8 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25abe-63e1-7dfc-958a-85ac3d62531b`** (`https://u.expo.dev/update/01a25abe-63e1-7dfc-958a-85ac3d62531b`, group `92901bf2-fbdd-424f-8e3a-f7fe46508b51`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 16 `scripts/test-*.cjs` suites (`PASS`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,506` files), and Metro iOS bundle export (`2,663` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 8, 2026 — Reader & Settings Polish: One-Line Titles, Direct 1-Tap Cloud Sync, Fast Interruptible Arrows, Native iOS 26/27 Segmented `TextSizeSheet`, Settings `Interlineado` & Crisp `ShareSheet` PNG Icons (`2.1.0-sdk58-1` iOS OTA #7)

- **Changes (`himnario/app/hymn/[id].tsx`, `himnario/components/PageFlipTransition.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/components/screens/Settings.ios.tsx`, `himnario/components/screens/Settings.android.tsx`, `himnario/context/LanguageContext.tsx`, `himnario/assets/images/share-icon-{pdf,lyrics,qr,link}.png`):**
  - **One-Line Hymn Titles:** Added `computeSingleLineTitleSize()` + `numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.58}` across both active hymn header and curl underlays so every hymn title fits cleanly centered on 1 line.
  - **Direct 1-Tap Cloud Sync & Simplified Popover:** Wired signed-in Cloud card taps directly to `syncNow()` / `resolveSyncConflict('local')` with an inline spinner + toast (`Sincronizado con la nube`) instead of launching a second Auth modal; narrowed popover (`268pt`) and removed `…` truncation (`Guardar en lista`, `Compartir y PDF`).
  - **Fast Interruptible `<` / `>` Arrows:** Added `cancel()` + monotonic `turnToken` to `PageFlipTransition.tsx`, lowered single-tap curl duration to `250ms`, removed the `navDisabled` `120ms` cooldown, and made consecutive taps interrupt and step straight through `hymnList` with zero dropped taps.
  - **Smarter iOS 26/27 `TextSizeSheet`:** Replaced 3 vertically stacked sliders with a compact native SwiftUI `@expo/ui` segmented Liquid Glass switcher (`Tamaño` | `Espacio` | `Brillo`) driving a single native SwiftUI Liquid Glass `Slider` + `−`/`+` step buttons, editable `px` pill, top `<SheetGrabber />`, and quick `Interlineado` presets (`1.00×`, `1.40×`, `1.85×`).
  - **Settings `Interlineado` (`0.85×–2.60×`):** Added `Interlineado` slider + live 2-line preview `lineSpacing` in `Settings.ios.tsx` and `Settings.android.tsx`, and fixed `Tamaño de Fuente` wrapping on iOS by moving `Restablecer` cleanly beneath the preview.
  - **Crisp `ShareSheet` PNG Icons & Restored `v2.0.0` Order:** Pre-rendered 4 `@3x` (`132×132`) PNG icons using `imessage-brand.png`'s exact Apple continuous squircle mask and restored `v2.0.0`'s chronological order (**Más apps** → **WhatsApp** → **Crear PDF** → **Código QR** → **Copiar letra** → **Copiar enlace**).
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #7 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a25815-637e-77bd-8b79-f45dd2fe2703`** (`https://u.expo.dev/update/01a25815-637e-77bd-8b79-f45dd2fe2703`, group `5a2f58b8-02e1-4fc9-b5a3-9ea96a78a7b3`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings across all edited files), all 18 `scripts/test-*.cjs` suites (`TOTAL_FAILED=0`), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), side-by-side visual check of all 6 ShareSheet PNG icons on dark & light strips, and Metro iOS bundle export (`2,661` modules, `138` assets). On-device TestFlight verification pending owner relaunch.

---

## December 8, 2026 — TestFlight QA Batch (7 Screenshots): Blank `/feedback-sheet`, `v2.0.0` Liquid Glass Churches & `TextSizeSheet` (`0.85×`), Desktop Web Header Logo & ShareSheet Badges (`2.1.0-sdk58-1` iOS OTA #6)

- **Root Causes & Fixes (from owner's 7 TestFlight screenshots):**
  - **Blank `/feedback-sheet` (`25900.jpg`, `31144.jpg`):** `RNSScreen.mm`'s `tryFindDescendantScrollView` traverses `subviews[0]` to size a `formSheet` `ScrollView`; the sibling `<Animated.View>` placed before `<KeyboardAvoidingView><ScrollView>` intercepted `subviews[0]` and collapsed the form to `0px`. Fixed `himnario/app/feedback-sheet.tsx` by animating the translucent-to-solid swipe-up backdrop directly on the root `<Animated.View>` via Reanimated `interpolateColor` with `<ScrollView automaticallyAdjustKeyboardInsets>` as `subviews[0]` (both form & success views inside), and removed `scrollEdgeEffects` glare from `himnario/app/_layout.tsx`.
  - **Churches Liquid Glass Sheets (`75659.jpg`):** Removed `stableBackdrop` from all three Churches sheets (`selectedCard`, `detailSheet`, `submitSheet`) in `himnario/app/churches.tsx` so they render `v2.0.0`'s native iOS 26 `GlassView` (`glassEffectStyle="regular"`, `intensity={74/76}`) instead of an opaque `BlurView` slab.
  - **`v2.0.0` `TextSizeSheet` & Lower Line Spacing (`80843.jpg`, `1625.jpg`):** Restored `v2.0.0`'s top `<SheetGrabber />` pill, editable `[ 22 px ]` input + `Restablecer` header, and slider scrollers in `himnario/components/TextSizeSheet.tsx`; lowered `MIN_LINE_HEIGHT_MULTIPLIER` in `himnario/theme/ThemeContext.tsx` from `1.10×` to `0.85×` with a full `0.85×–2.60×` `Interlineado` slider scroller and smooth stanza-gap scaling in `himnario/app/hymn/[id].tsx`.
  - **Desktop Web Header Logo (`93694.jpg`):** Rasterized official desktop web SVG logos (`docs/images/branding/ebp-logo-{light,dark}-on-web.svg`) to crisp trimmed PNGs (`himnario/assets/images/ebp-logo-{light,dark}-header.png`, `628×134`) and centered them in `himnario/app/hymn/[id].tsx` (`146×31`).
  - **ShareSheet Option Badges (`57084.jpg`):** Added `38×38` Apple-style squircle SVG badges (`ShareOptionGraphic`) for **Crear PDF** (crimson folded page + `PDF` ribbon), **Copiar enlace** (blue link), **Copiar letra** (Sacred Ink burgundy lyric sheet), and **Código QR** (slate QR grid) in `himnario/components/ShareSheet.tsx` matching WhatsApp & Messages.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #6 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a257d6-ce43-782e-be17-4ad8615fbdaa`** (`https://u.expo.dev/update/01a257d6-ce43-782e-be17-4ad8615fbdaa`, group `67d8aebc-2935-480f-929e-1e19ac890763`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings on `feedback-sheet.tsx`, `TextSizeSheet.tsx`, `hymn/[id].tsx`, `ThemeContext.tsx`), all 18 `scripts/test-*.cjs` suites (`TOTAL_FAILED=0`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), visual verification of rasterized header logos & ShareSheet SVG badges, and Metro iOS bundle export (`2,657` modules, `134` assets). On-device TestFlight verification pending owner relaunch.

---

## December 8, 2026 — Apple Books Opaque Page-Curl Overlap Fix & Live Scroll Sync (`2.1.0-sdk58-1` iOS OTA #5)

- **Root Cause (TestFlight screenshot `89969.jpg`):** `PageFlipTransition.tsx` Layer 2 (`styles.front`) and the active `<SafeAreaView>`/`<ScrollView>` in `himnario/app/hymn/[id].tsx` had no opaque `backgroundColor`, causing the revealed incoming hymn underlay (`zIndex: 1`) to bleed directly through the un-curled half of the active hymn (`zIndex: 3`).
- **Fixes (`himnario/components/PageFlipTransition.tsx`, `himnario/app/hymn/[id].tsx`):**
  - Added solid opaque `pageBackgroundColor` (`theme.background`) to `styles.container`, Layer 1 underlays, Layer 2 `styles.front`, and `<SafeAreaView>`/`<ScrollView>` with `collapsable={false}` on rotated clip layers so current and incoming hymns never overlap.
  - Replaced nested preview `ScrollView`s with lightweight clipped views, memoized `prevPagePreview`/`nextPagePreview`/`currentBackPreview`, synced the subtle reverse-paper mirrored bleed-through (`opacity: 0.08` dark / `0.09` light, transparent background) to live `scrollOffsetY` via React Compiler-safe `.set()`, and synchronously reset scroll to `y: 0` on hymn commit (`useLayoutEffect`).
  - Refined Apple Books matte reverse-paper tones (`#1B1B1E` dark / `#F1EAE0` light), `68px` cast shadow, `26px` feathered underside shadow, `88px` cylindrical specular sheen, 1:1.42 corner tracking, and `onFinalize` gesture recovery.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #5 (TestFlight Build #51, branch `production`, platform `ios`; `2.0.0-sdk58-1` untouched): **`01a257cb-4f85-739b-a59e-fc4c200f294c`** (`https://u.expo.dev/update/01a257cb-4f85-739b-a59e-fc4c200f294c`, group `20c32e4b-d044-4389-aef4-9ee5538f129b`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors, `0` warnings), all 18 `scripts/test-*.cjs` suites (`TOTAL_FAILED=0`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), Node sweep check (`0` uncurled-side clip leaks across all 4 corners), and Metro iOS export (`2,655` modules). On-device TestFlight verification pending owner relaunch.

---

## December 8, 2026 — `v2.1.0` UI Overhaul: 3-Layer Paper Curl, 1-Icon Reader Bar, Floating `AA TEXTO` Popover, Desktop PDF Studio, 1-Tap `Mirar` & Liquid Glass Sheet Frost (`2.1.0-sdk58-1` iOS OTA #4)

- **Hymn Reader, 3-Layer Paper Curl & Floating `AA TEXTO` Popover (`himnario/app/hymn/[id].tsx`, `himnario/components/PageFlipTransition.tsx`, `himnario/components/TextSizeSheet.tsx`, `himnario/app/text-size-sheet.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Removed permanent static left grey `<BookSpine />` bar at rest and built a 120fps Reanimated Turn.js/Heyzine 3-layer physical paper-curl engine (revealed incoming hymn underlay + seam-locked cast shadow + dynamic turn-only spine shadow, diagonal fold-clipped foreground page preserving `ScrollView` scroll offset, and curled reverse-paper leaf with mirrored bleed-through, 3D cylindrical specular sheen, and 4-edge feathered drop shadow) across corner/mid-side swipes and `< prev`/`next >` button taps, with verse numbers rendered in curl underlays.
  - Replaced the 4 crowded top-right icons with 1 top-right Cloud / Quick-Actions button (`40×40` balanced against left `✕`) + absolute dead-center `Himnario EBP` (`left: 56, right: 56`) opening a floating Liquid Glass popover (Cloud Sync status, Favorite/Like/Dislike chips, Save to Playlist, Projector, Share / Print PDF, Comments).
  - Eliminated the double stanza gap (`lyricsArea.gap: 48` removed, `hymnHeader.marginBottom: 24`), compensated iOS CoreText trailing `letterSpacing` via matching `paddingLeft` on `HIMNO N.°` (`2.6`) and `CORO` (`2.2`), set crisp tabular verse numbers (`letterSpacing: 0, opacity: 0.85, fontSize: 12`), and restored `2.0.0`'s compact floating `AA TEXTO` Liquid Glass hover popover (`marginHorizontal: 18` flush with `floatWrap`, `rgba(0,0,0,0.08)` iOS backdrop, no `/text-size-sheet` push or dummy preview card).
- **Desktop-Style iPhone PDF Studio (`himnario/components/PdfEditor.tsx`, `himnario/components/ShareSheet.tsx`):**
  - Eliminated the cold `#F2F2F7` SwiftUI `Form` in favor of a cohesive Sacred Ink Light (`#FAF6EF`/`#FFFFFF` cards) & Dark (`#111010`/`#1A1818` cards) studio matching desktop `v46`, with centered header (`34×34` `<` / `✕`), aspect-framed `<NativePdfView displayDirection="horizontal">` inside a darkroom studio mat + corner `Vista previa` Quick Look/Markup pill (eliminating vertical `.singlePageContinuous` width-fit lyric cropping), 3 visual `Aa` font cards, compact `Tamaño` & `Interlineado` cards, 2-up segmented rows + tabular inch/mm notes, custom Sacred Ink checkboxes, sticky footer, and `ShareSheet.tsx` `isPdf` `paddingHorizontal: 0` edge-to-edge fix.
- **Churches 1-Tap Smart `Mirar`, Sheet Header Centering & Translucent Liquid Glass Frost (`himnario/components/churches/ChurchDetailActionBar.tsx`, `himnario/app/churches.tsx`, `himnario/components/GlassSurface.tsx`, `himnario/components/ShareSheet.tsx`, `himnario/app/_layout.tsx`):**
  - Removed the 2-option `MenuView` popup from `Mirar` and restored `2.0.0`'s 1-tap smart behavior (opens native in-app `AppleLookAround` via Build #51 `MKLocalSearch` when accurate, or auto-falls back to Maps / 360° Street View).
  - Mathematically centered `Nueva iglesia`/`Editar iglesia` (`submitTitleCenterOverlay`) and `ShareSheet` headers via absolute centering overlays and removed duplicate inner grabber bars.
  - Updated iOS `GlassSurface` `stableBackdrop` to `BlurView` (`systemThickMaterialLight`/`Dark`, `intensity >= 82`, `rgba(255,255,255,0.52)` / `rgba(22,22,25,0.62)` frost) + `0.22` modal scrims so Satellite maps never turn sheets muddy khaki-grey; preserved `/feedback-sheet` in `_layout.tsx`.
- **Published:**
  - `2.1.0-sdk58-1` iOS OTA #4 (TestFlight Build #51, branch `production`, platform `ios`): **`01a257ba-de60-72e7-b389-9334ae73a58f`** (`https://u.expo.dev/update/01a257ba-de60-72e7-b389-9334ae73a58f`, group `531634f0-8f78-4962-aff5-104742dde79c`)
- **Verification:** `tsc --noEmit` (`0` errors), `eslint` (`0` errors), all 18 `scripts/test-*.cjs` suites, `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), and Metro iOS production export (`2,655` modules). On-device TestFlight visual pass pending owner review.

---

## December 8, 2026 — `/feedback-sheet` Bold Music-Player Font & Swipe-Up Opaque Background

- **Changes (`himnario/app/feedback-sheet.tsx`, `himnario/app/_layout.tsx`):**
  - Applied `fonts.sansBold` (SF Pro `700`, matching MusicPlayer's title font) across header title, hymn badge, category pills, `Cambiar`, and primary submit button, plus `fonts.sansMedium` for inputs.
  - Added smooth `210ms` `Animated.View` solid backdrop (`#FFFFFF` Light / `#141414` Dark) triggered on layout height `> 76%` of window height so swiping the sheet up transitions cleanly out of translucent iOS 26 Liquid Glass (and back when dragged down). Adjusted light-mode field fills (`rgba(23,18,17,0.055)`) for crisp contrast on both Liquid Glass and solid white.
- **Published:**
  - `2.0.0-sdk58-1` iOS OTA #10 (App Store Build #49): **`01a25785-aaff-78b1-a9fb-be10ac36daf5`**
  - `2.0.0-sdk58-1` Android OTA #6 (`versionCode 5`): **`01a25787-1873-761e-aa89-86703a91af9f`**
  - `2.1.0-sdk58-1` iOS OTA #3 (TestFlight Build #51): **`01a25785-9b6f-7cc0-8f5c-dbc76237fbd4`**
- **Verification:** `tsc --noEmit` (`0` errors) on both `main` and isolated `2.0.0-sdk58-1` worktree.

---

## December 8, 2026 — Native Feedback Sheet (`/feedback-sheet`) UI/UX & Typography Polish

- **Typography & Layout Simplification (`himnario/app/feedback-sheet.tsx`, `himnario/app/_layout.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Switched all UI labels, pills, inputs, hints, and buttons from book serif (`fonts.regular`/`fonts.bold`) to native platform sans-serif (`fonts.sansRegular`/`fonts.sansSemiBold`/`fonts.sansBold` → Apple San Francisco on iOS, Roboto on Android).
  - Fixed header title override (`headerTitle` in `feedback-sheet.tsx`) so hymn reports display **"Reportar error"** instead of **"Enviar comentario"**, and tuned sheet detents to `[0.68, 0.96]`.
  - Removed the redundant intro paragraph, uppercase field headers, and `0/2000` counter; aligned hymn report options into a clean 2×2 pill grid (*Letra*, *Audio*, *Falta audio*, *Otro*); collapsed signed-in contact email into a quiet 1-line `Responder a <email> · Cambiar` row; upgraded Dark Mode active chips & primary CTA to crisp white-on-dark Apple sheet contrast; and added interactive swipe-down keyboard dismiss without jarring initial `autoFocus`.
- **Published (`2.0.0-sdk58-1`):**
  - iOS OTA #9 (`2.0.0-sdk58-1`, App Store Build #49): **`01a2575a-36bb-7afb-a03f-b837fc2ea076`** (group `0beba582-7760-4003-ad5e-a4fbfbab5b81`)
  - Android OTA #5 (`2.0.0-sdk58-1`, `versionCode 5`): **`01a2575b-7ad9-7565-b373-820d74443010`** (group `e09c9b97-9144-4dc0-b952-6e635ed3cf6c`)
- **Verification:** `tsc --noEmit` (`0` errors) on both `main` and isolated `2.0.0-sdk58-1` worktree.

---

## December 8, 2026 — Server-Backed Trusted Admin Devices (90-Day Persistence + Remote Revoke on Web & iOS)

- **Cloudflare D1 & Worker (`workers/ebp-auth-sync/migrations/0023_admin_trusted_devices.sql`, `schema.sql`, `community.js`, `index.js`):**
  - Added `admin_trusted_devices` table and 6 admin-only `/mod/trusted-devices` endpoints (`GET`, `POST`, `POST /bind`, `PATCH /:id`, `DELETE /:id`, `DELETE ?keepCurrent=1`) with SHA-256 hashed 32-byte device tokens, 5-device cap, 90-day rolling TTL (extending the linked `sessions` row), and immediate session deletion on remote revoke.
  - Added `PATCH` and `X-EBP-Device-Token` to Worker `CORS_HEADERS`.
- **Website Auth & Admin Console (`docs/js/web-auth.js`, `docs/js/login.js`, `docs/css/login.css`, `docs/login.html`, core HTML `web-auth.js?v=20261208-v47`):**
  - Untrusted/shared computers remain strictly `sessionStorage`-only for Admin logins (auto-clearing on tab close).
  - Explicitly trusted devices (PC, Laptop, Phone, Tablet) persist Admin sessions in `localStorage` (`ebp_web_admin_trusted_v1`) across tabs & restarts for 90 days, auto-rebind on fresh sign-in via `ebp_web_admin_device_v1`, sync across tabs via `storage` events, and wipe immediately on remote `401` revocation.
  - Added **Dispositivos de confianza (Admin)** card to Admin Console Overview with auto-detected device label/type picker, **Confiar en este dispositivo (90 días)**, rename, revoke, and **Revocar los demás**.
- **iOS Moderation Remote Revoke (`himnario/components/screens/ModerationScreen.ios.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Added native SwiftUI **Dispositivos web de confianza** section in iOS Moderation listing trusted web browsers with swipe-to-revoke and **Revocar todos los dispositivos web**.
- **Published:**
  - Remote Cloudflare D1 (`ebp-himnario-db`): Applied `0023_admin_trusted_devices.sql` (`25` tables).
  - Cloudflare Worker (`ebp-himnario-sync`): **`3d9619da-7447-41ce-a3c9-8114d00e2c00`**
  - Cloudflare Pages (`ebp-himnario`): **`b7e15106`** (`https://b7e15106.ebp-himnario.pages.dev`, `v20261208-v47`)
  - EAS iOS Production OTA #2 (`2.1.0-sdk58-1`): **`01a2574b-582c-79ef-aaf2-fdfc8987465c`** (group `69be258e-bdd2-4fd3-ba40-1ba52d31b10c`)
  - Backport `2.0.0-sdk58-1` OTAs for Hymn #364 & native `/feedback-sheet`: iOS OTA #8 **`01a25744-6731-7e8e-838d-9919c4fd7276`**, Android OTA #4 **`01a25745-df93-745c-b03a-b1ffd78e5a70`**.
- **Verification:** `node --check`, `tsc --noEmit` (`0` errors), all 18 `scripts/test-*.cjs` suites (including new SQLite end-to-end test in `scripts/test-web-hymn-comments.cjs`, `4/4` passed), `python scripts/audit-secrets.py` (`0` findings across `3,504` files), live Worker `GET /mod/trusted-devices` (`HTTP 403` anon), and live `https://himnarioebp.com/login` (`HAS_CARD=True`, `HAS_V47=True`).

---

## December 7, 2026 — Hymn #364 Duplicate Header Fix & Native In-App Feedback Sheet (`POST /app/feedback`)

- **Hymn #364 Lyric Cleanup (`himnario/data/alabanzasPaginas.js`, `docs/data/hymns-data.js`, `docs/hymn/364/index.html`, `docs/himno/364/index.html`):**
  - Removed the duplicated leading title line (`364 ¿Saber Quieres Por Qué Canto Tan Gozoso?`) from the lyrics of Hymn #364 (the only hymn out of 761 with this bug), fixing off-by-one stanza numbering and duplicate SEO/Open Graph descriptions across app and web.
- **Native In-App Report & Feedback Sheet (`himnario/app/feedback-sheet.tsx`, `himnario/utils/feedback.ts`, `himnario/app/_layout.tsx`, `himnario/app/hymn/[id].tsx`, `himnario/components/screens/Settings.*.tsx`, `himnario/context/LanguageContext.tsx`):**
  - Replaced the old `mailto:` placeholder flow (which let users send empty `[Por favor describe el error de letra o audio aquí]` emails and exposed the personal admin Gmail in client code) with a native iOS 26 Liquid Glass `formSheet` (`/feedback-sheet`) and Android fallback.
  - Requires selecting a report type (`Error de letra`, `Error de audio`, `Falta grabación`, `Sugerencia`, `Fallo técnico`, `Proyector`, `Otro`) and typing at least 10 characters before Submit is enabled; pre-fills hymn context when opened from a hymn and optional contact email when signed in; falls back to the web form if offline.
- **Worker Endpoint (`workers/ebp-auth-sync/web-forms.js`, `workers/ebp-auth-sync/index.js`, `scripts/test-web-forms.cjs`):**
  - Added `POST /app/feedback` (rejects browser `Origin`, requires `X-EBP-Client`, supports optional Bearer auth, enforces honeypot + elapsed time + IP/user rate limits + 10-character minimum) storing directly into D1 `web_feedback` (visible in Moderation → Feedback) and sending `[App Feedback]` email notifications to `ADMIN_EMAIL`. Added `audio_error` category.
- **Published:**
  - Cloudflare Worker (`ebp-himnario-sync`): **`1ac3e253-fbc8-448b-8117-c15fc0bd8d42`**
  - Cloudflare Pages (`ebp-himnario`): **`5d71ec1a`** (`https://5d71ec1a.ebp-himnario.pages.dev`)
  - EAS iOS Production OTA #1 (`2.1.0-sdk58-1`): **`01a252df-8df2-73c5-804a-5e64b9d53179`** (group `9c22aa1b-b0df-439c-97bf-552049335ed6`)
  - Confirmed EAS iOS Build #51 (`e91c493f`, `2.1.0-sdk58-1`) **`FINISHED`** cleanly.
- **Verification:** `tsc --noEmit` (`0` errors), all 18 `scripts/test-*.cjs` suites (including new Test 9 on `POST /app/feedback`, `9/9` passed), `scripts/test-web-search.js` (`761/761`), `python scripts/audit-secrets.py` (`0` findings across `3,503` files), live Worker `POST /app/feedback` check (`HTTP 400` on `<10` chars), and live `https://himnarioebp.com/hymn/364/` check (`DUP_FOUND=False`, `STANZA1_OK=True`).

---

## December 6, 2026 — iOS `v2.1.0` Native Build #51 (`2.1.0-sdk58-1`, `NativePdfKit` + `ExternalProjector` + `MKLocalSearch` Look Around + Desktop Parity)

- **EAS iOS Production Build #51 (`v2.1.0`, runtime `2.1.0-sdk58-1`):** Queued **`e91c493f-3c29-4c95-bdfc-e6a9704c006e`** (`commit dff52e2`) with scheduled TestFlight auto-submission **`e3b4f3c7-469b-411c-93c8-66a0722eed81`** *(do not run manual `eas submit`)*:
  - Added 2 new zero-bloat local Apple Swift modules (`himnario/modules/native-pdf-kit/` for `UIGraphicsPDFRenderer`, inline `PDFKit.PDFView`, `QLPreviewController` Quick Look/Apple Pencil Markup, and AirPrint; `himnario/modules/external-projector/` for `UIWindowScene`/`UIScreen` AirPlay & HDMI church projection with operator next-stanza preview in `ProjectorModal.tsx`) and upgraded `AppleLookAroundModule.swift` with `MKLocalSearch` street-front resolution.
  - Shipped all 6 desktop-to-iOS parity workstreams: rebuilt `pdfLayout.ts` & native iOS 26 SwiftUI `PdfEditor.tsx` (Carta/A4 inches notes, strict `1 col.` default + balanced manual `2 col.`, 3 native fonts, `7–36 pt`, `Interlineado`, alignment, Classic/Mono ink, multi-page large print, Title + Lyrics-only defaults), Reader `Interlineado` + Apple Books non-dimmed `/text-size-sheet`, reordered SF Symbols `ShareSheet.tsx`, Churches dual `Mirar` native `UIMenu` (`Apple Look Around` + `Google Street View`), iOS Admin Moderation parity (`church-updates`, `web_feedback`, `revoke-sessions`), and strict R2 avatar allowlist + deep-link entity ID validation.
- **Verification:** `tsc --noEmit` (`0` errors), all 18 `scripts/test-*.cjs` suites (`223/223` passed including new `scripts/test-pdf-layout.cjs`), `scripts/test-web-search.js` (`761`), `python scripts/audit-secrets.py` (`0` findings across `3,502` files), and local Metro iOS production export (`expo export --platform ios`, `2,656` modules) passed. Swift compilation & TestFlight upload are running on EAS cloud (`e91c493f`).

---

## December 6, 2026 — Share Modal Ordering & PDF Studio Paper Inches / Title-Only Defaults (`himnarioebp.com` `v20261206-v46`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`c1ebd917`** (`https://c1ebd917.ebp-himnario.pages.dev`) *(supersedes `9c6e7e87`, `v20261206-v46`)*:
  - **Share Modal (`docs/js/sharing.js`, `docs/css/sharing.css`):** Grouped actions into clean pairs (**Copiar enlace** · **Imprimir / PDF**, **Copiar letra** · **Archivo TXT**, **WhatsApp** · **Facebook**) with `.share-options .share-option:last-child:nth-child(odd) { grid-column: 1 / -1; }` so **Más opciones** spans full width cleanly without an orphan gap.
  - **PDF Studio (`docs/js/pdf-export.js`, `docs/css/sharing.css`, `docs/index.html`):**
    - Added live inch + mm paper dimension helper beneath **Papel** and in the bottom summary (`8.5 × 11 in (215.9 × 279.4 mm)` Carta, `8.27 × 11.69 in (210 × 297 mm)` A4, plus landscape + half-sheet inches in `2 copias`).
    - Removed automatic `2 col.` switching so `Columnas` always stays `1 col.` by default (even on 31-line hymns like Hymn 1), and added balanced 2-column stanza splitting when a user explicitly chooses `2 col.`.
    - Split content toggles independently (`Ajustar automáticamente a 1 página`, `Incluir título`, `Encabezado (Himnario · número)`, `Línea separadora`, `Mostrar autor y categoría`, `Pie de página (himnarioebp.com)`) and bumped storage key to `ebp-pdf-prefs-v2` so defaults and `Restablecer valores` check only auto-fit + title and render Title + Lyrics cleanly with no divider line.
- **Verification:** `node --check`, `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`216/216`), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local Dark Mode QA on `/himnos/1` verified Share order, strict `1 col.`, inch/mm notes, balanced manual `2 col.`, Title + Lyrics-only sheet, reset behavior, and `488 KB` PDF download with `0` console errors.

---

## December 6, 2026 — Unified `Ctrl+P` & PDF Studio + `/churches/` Duplicate `Mirar` Cleanup (`himnarioebp.com` `v20261206-v45`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`9c6e7e87`** (`https://9c6e7e87.ebp-himnario.pages.dev`) *(supersedes `c7f5354c`, `v20261206-v45`)*:
  - **Unified `Ctrl+P` & PDF Studio (`docs/js/pdf-export.js`, `docs/js/library.js`, `docs/js/sharing.js`, `docs/css/sharing.css`, `docs/css/reading-player.css`, `docs/index.html`):**
    - `library.js` now emits `ebp:hymnchange` & `ebp:typography-change` and exposes `EBPApp.getCurrentHymn()` / `EBPApp.getTypography()`.
    - `pdf-export.js` builds one shared WYSIWYG layout plan powering `#ebp-print-root` + dynamic `@page { size: <letter|A4> <portrait|landscape>; margin: 0; }` (`Ctrl+P` & **Imprimir (Ctrl+P)**), the live scaled 2-column Studio preview, and high-DPI multi-page `%PDF-1.4` download (**Descargar PDF**).
    - Eliminated Dark Mode light-grey print bleed (`@media print` forces `#ffffff` paper and `#171211` / `#6e1619` crisp ink, hides open `<dialog>` and `::backdrop`, and isolates sheet tags as `div`s immune to global `header`/`footer` CSS rules).
    - Added all reader font & print controls (persisted in `localStorage` `'ebp-pdf-prefs-v1'`, bilingual ES/EN): visual Font family cards (`Newsreader`, `Clásica` Georgia, `Moderna` Host Grotesk), Size (`7–36 pt` slider + `−`/`+` + numeric pill + `Máximo 1 pág.` + `Como lector`), **Interlineado** (`0.85×–2.80×`), Alignment (`Centrado` / `Izquierda`), Format (`1 página` / `2 copias` landscape with dashed cut line), Columns (`1 col.` / `2 col.`), Paper (`Carta` / `A4`), Ink (`Clásico` / `Blanco y negro`), multi-page large-print toggle, header/meta/footer checkboxes, and sticky action footer.
    - Selecting **Imprimir / PDF** inside Share closes the Share dialog cleanly before opening the PDF Studio.
  - **`/churches/` Duplicate `Mirar` Tile Removed (`docs/js/churches-pro.js`, `docs/css/churches-pro.css`, `docs/churches/index.html`):** Removed the redundant top `[data-look-tile]` action button and `.ch-look-chooser` dropdown so the top action row displays 4 clean tiles (`App | Copiar | Compartir | QR`) and the single compact `Mirar` card (`Apple` | `Google ↗`) sits cleanly below `Horarios de culto`.
- **Verification:** `node --check` (`library.js`, `pdf-export.js`, `sharing.js`, `churches-pro.js`), `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`216/216`), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local Dark & Light browser QA verified `/churches/` and `/himnos/186` PDF Studio (including 1-page, 2-up landscape, multi-page `24 pt`, monochrome ink, live `Ctrl+P` print root, and `386 KB` `application/pdf` download) with zero console errors.

---

## December 6, 2026 — Navbar Duplicate Cleanup, Full Desktop Friend Requests & Web Security Hardening (`himnarioebp.com` `v20261206-v44`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`c7f5354c`** (`https://c7f5354c.ebp-himnario.pages.dev`) *(supersedes `89b68573`, `v20261206-v44`)*:
  - **Removed Duplicate In-Page Nav Controls (`docs/member/index.html`, `docs/app/index.html`, `docs/support.html`, `docs/feedback.html`, `docs/privacy.html`, `docs/terms.html`, `docs/css/unified.css`):** Removed duplicate in-page `Español | English` `.lang-seg-pill` toggles across all 6 pages (and redundant `← Inicio` / `← Volver al inicio` bars on `/member/` and `/app/`) so the unified top navbar `ES / EN` dropdown (`ebp:langchange`) is the single source of truth; removed unused `.lang-seg-pill` / `.lang-seg-btn` CSS rules and aligned all `unified.css` (`v=20261206-v44`) & `web-auth.js` (`v=20261205-v33`) tags.
  - **Full Desktop Friend Requests (`docs/js/login.js`, `docs/css/login.css`, `docs/login.html`, `docs/member/index.html`, `docs/js/churches-pro.js`, `docs/support.html`):**
    - **`/login` (Mi cuenta → Amistades):** Upgraded `#ws-comm-friends-list` to render incoming requests (**`Aceptar`** via `POST /friends/requests/:id/accept`, **`Rechazar`** via `DELETE /friends/:id`), outgoing requests (**`Cancelar`** via `DELETE /friends/:id`), and accepted friends (with 2-step inline **`Quitar` → `¿Quitar? Sí / No`** confirmation), plus per-user concurrency locks and localized safe feedback for `403` (unverified email) / `429` (rate limit).
    - **`/member/?id=<id>`:** Added `DOMContentLoaded`-sequenced `EBPAuth.apiFetch` loading when signed in so `/users/:id/public-profile` returns server-verified `friendStatus` (`self | none | incoming | outgoing | friends`), rendering interactive desktop **`Agregar amistad`**, **`Aceptar solicitud` / `Rechazar`**, **`Cancelar solicitud`**, 2-step **`Quitar amistad`**, or signed-out **`Iniciar sesión para agregar amistad`** (`/login?next=/member/?id=<id>`).
    - **`/churches/` & `/support`:** Updated `churches-pro.js` incoming accept to use `POST /friends/requests/:id/accept` with localized `403`/`429` toast feedback, and updated `/support` FAQ (ES & EN) to reflect desktop friend request support.
  - **Cybersecurity & Breach Hardening (`docs/js/login.js`, `docs/js/churches-pro.js`, `docs/member/index.html`, `docs/_headers`, `scripts/test-web-hymn-comments.cjs`):**
    - Restricted avatar rendering across `login.js`, `churches-pro.js`, and `member/index.html` strictly to the trusted R2 CDN origin (`https://audio.himnarioebp.com/`) with `referrerPolicy = 'no-referrer'` (eliminating external SSRF/IP-tracking avatar URLs).
    - Enforced strict UUID/ID regex validation (`/^[a-z0-9-]{8,64}$/i`) before any profile fetch or friend mutation (`0` outbound Worker calls on malformed `?id=`).
    - Hardened `getSafeNextPath()` in `login.js` with `new URL(trimmed, location.origin)` + backslash (`/\`) & control-character rejection against open-redirect attacks.
    - Added `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, and `X-Robots-Tag: noindex, nofollow, noarchive` on `/member` and `/member/*` in `docs/_headers` so member UUIDs never leak in referrers or search indexes.
    - Added automated security regression tests in `scripts/test-web-hymn-comments.cjs`.
- **Verification:** `node --check` (`login.js`, `churches-pro.js`), `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (**`216/216`** passed including new security assertions), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; live production QA on `https://himnarioebp.com/` (`/member/`, `/member/?id=bad..%2Fprobe`, `/app/`, `/support`, `/privacy`, `/terms`, `/login`, `/churches/?id=church-riverbank-ca`, `1440×900`, Dark Mode) verified `v20261206-v44` assets HTTP `200`, `0` `.lang-seg-pill` duplicates, `0` JS errors, `/member/` security headers live, `0` outbound API calls on malformed member IDs, and navbar `es` ↔ `en` switching across pages.

---

## December 6, 2026 — Compact Street View (`Mirar`) Alternatives: Apple Look Around + Google Street View (`himnarioebp.com` `v20261206-v43`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`89b68573`** (`https://89b68573.ebp-himnario.pages.dev`) *(supersedes `ee4c806e`, `v20261206-v43`)*:
  - **Removed Large Inline Look Around Banner (`docs/js/churches-pro.js`, `docs/css/churches-pro.css`):** Replaced the `166px` auto-mounted inline Apple Look Around preview card (`.ch-lookaround-card`) in the church detail panel with a compact single-row **`Mirar`** / **`Look`** card (`.ch-look-wrap` / `.ch-look-card`) offering two small-icon alternatives side-by-side:
    - **Apple** (`[data-look-apple="1"]`, crisp Apple SVG icon): opens interactive Apple Look Around PiP (`#ch-la-pip`) on-demand over the live Apple Map (with `.is-look-active` toggle state and Apple Maps fallback link when MapKit isn't loaded).
    - **Google** (4-color Google SVG icon + `↗`): launches 360° Google Street View directly at the congregation's coordinates (`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=<lat>,<lng>`).
  - **Single-Line Disclaimer & Top `Mirar` Chooser:** Tightened `.ch-lookaround-note` (`"Apple Mapas puede no apuntar exactamente al templo."` / `"Apple Maps may not point directly at the church."`) to sit cleanly on one line below `.ch-look-card`, and upgraded the top `[data-look-tile]` action button to toggle a compact `.ch-look-chooser` offering both Apple and Google alternatives.
  - **Cache bust (`docs/churches/index.html`):** Bumped `churches-pro.css` and `churches-pro.js` to `v=20261206-v43`.
- **Verification:** `node --check docs/js/churches-pro.js`, `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`215/215` tests passed), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local (`127.0.0.1:4196`, Dark & Light, ES ↔ EN) and live production (`https://himnarioebp.com/churches/?id=church-riverbank-ca`, `1440×900`) QA verified `v20261206-v43` assets HTTP `200`, `0` `.ch-lookaround-card` elements, single-line `.ch-lookaround-note` (`15.53px`), interactive Apple Look Around PiP open/close, `.ch-look-chooser` open/close, Google Street View URL, and `0` JS console errors.

---

## December 6, 2026 — Church Brothers Directory & Apple Maps Look Around Disclaimer (`himnarioebp.com` `v20261206-v42`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`ee4c806e`** (`https://ee4c806e.ebp-himnario.pages.dev`) *(supersedes `8243c757`, `v20261206-v42`)*:
  - **Church Brothers Directory (`docs/js/churches-pro.js`, `docs/css/churches-pro.css`):** Added collapsible `"Hermanos en esta iglesia"` / `"Members at this church"` card (`buildChurchMembersCard`) inside the church detail panel right between Apple Look Around and `"Sugerir actualización"`, powered by the existing privacy-safe `GET /churches/:id/members` endpoint via `window.EBPAuth.apiFetch` (auto-expanded when signed in; zero unauthenticated `/members` calls when signed out, showing a clean `"Iniciar sesión"` link to `/login?next=/churches/?id=<churchId>`). Includes 3-avatar header stack, verified bishop badge, ministry/choir role metadata, clickable `/member/?id=<id>` rows, interactive friend request actions (`Agregar` / `Aceptar` / `Pendiente` cancel / `Amistades` / `Tú`), `"Ver más hermanos"` pagination, and live `ebp:authchange` refresh.
  - **Apple Maps Look Around Disclaimer (`docs/js/churches-pro.js`, `docs/css/churches-pro.css`):** Wrapped `.ch-lookaround-card` and a subtle muted one-liner (`.ch-lookaround-note`: `"La vista de Apple Mapas puede no apuntar exactamente al templo."` / `"Apple Maps Look Around may not point directly at the church."`) inside `.ch-lookaround-wrap` so the note automatically hides whenever Look Around is unavailable or popped into floating PiP/fullscreen.
  - **Cache bust (`docs/churches/index.html`):** Bumped `unified.css` (`v=20261206-v41`), `web-auth.js` (`v=20261205-v33`), and `churches-pro.css` / `churches-pro.js` (`v=20261206-v42`).
- **Verification:** `node --check docs/js/churches-pro.js`, `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`215/215` tests passed), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local (`127.0.0.1:4196`) and live production (`https://himnarioebp.com/churches/?id=church-riverbank-ca`, `1440×900`) QA verified `v20261206-v42` assets HTTP `200`, Apple Look Around + `.ch-lookaround-note` rendering above `.ch-members-card` and `.ch-suggest-update-card`, bilingual `es` ↔ `en` switching, signed-out `/login?next=` link with `0` unauthenticated `/members` `401`s, and `0` JS console errors.

---

## December 6, 2026 — Mid-Side Realistic Page Flip, Unified Scripture Verse Typography & Compact Single-Line Bottom Prev/Next Pills (`himnarioebp.com` `v20261206-v41`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`8243c757`** (`https://8243c757.ebp-himnario.pages.dev`) *(supersedes `6dcd5ceb`, `v20261206-v41`)*:
  - **Mid-Side / Center-Edge Realistic Page Flipping (`docs/js/page-flip.js`, `docs/css/reading-player.css`):** Removed the center-edge hover dead zone (`24%–74%` height) so hovering the vertical middle of either side lifts a realistic near-vertical curved paper edge that smoothly morphs into top/bottom corner curls; widened desktop grab zones (`clamp(96px, 24vw, 340px)`) and added horizontal drag support across open page whitespace (preserving native mouse text selection over hymn lyrics) with relative pull distance and gentle directional tilt.
  - **Unified Scripture Verse UI & Typography (`docs/js/library.js`, `docs/css/unified.css`, `docs/identidad.html`, `docs/index.html`):** Upgraded `.end-verse` to a clean, container-less editorial composition (subtle hairline + 4-point star divider, high-contrast italic optical **Newsreader** `500`, and bold **Host Grotesk** `SALMO 100:1` / `SALMOS 136:1` pill badge), aligned Homepage `.verse-widget` and `/identidad` `.identity-quote` to the same typography and citation-pill language, and moved `.end-verse` + `#report` into `#reader-footer` outside `#lyrics` and `<article class="reading">` so neither ever renders inside the flipping page.
  - **Compact Single-Line Bottom Navigation (`docs/index.html`, `docs/js/library.js`, `docs/css/reading-player.css`):** Replaced the tall two-line `Anterior` / `Siguiente` boxes with slim `36px` single-line Host Grotesk pills (`‹ 1 · Title` / `3 · Title ›`) with gliding SVG chevrons and Light burgundy / Dark warm-ivory hover states.
  - **Cache bust (`docs/index.html`, `docs/identidad.html`):** Bumped `reading-player.css`, `unified.css`, `page-flip.js`, and `library.js` to `v=20261206-v41`.
- **Verification:** `node --check`, `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`215/215` tests passed), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local (`127.0.0.1:4196`) and live production (`https://himnarioebp.com/himnos/2` and `https://himnarioebp.com/identidad`, `1440×900`) QA verified `v20261206-v41` assets, `0` JS console errors, middle-right curl hover with `0` verse/report leaks inside `.ebp-curl-overlay`, `36px` single-line prev/next pills, container-less `.end-verse` + `#report` inside `#reader-footer`, and clean `/identidad` `.identity-quote`.

---

## December 6, 2026 — Simplified Text Settings (`8–96 px` / `0.85×–2.80×`), Redesigned Listas Modal & Page, and Proyector 3D Stanza Page Curl (`himnarioebp.com` `v20261206-v40`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`6dcd5ceb`** (`https://6dcd5ceb.ebp-himnario.pages.dev`) *(supersedes `8508d69c`, `v20261206-v40`)*:
  - **Simplified Text & Leading Popover (`docs/index.html`, `docs/js/library.js`, `docs/css/reading-player.css`):** Removed the `Compacto` / `Normal` / `Amplio` preset pill row, expanded font size from `12–64 px` to **`8–96 px`**, and expanded `Interlineado` from `1.05×–2.00×` to **`0.85×–2.80×`** (with coupled stanza/label gap scaling).
  - **Redesigned Listas Modal & `/favoritos` → Listas Page (`docs/js/audio-player.js`, `docs/js/library.js`, `docs/css/reading-player.css`, `docs/css/catalog.css`):** Narrowed the `"Guardar en lista"` dialog to `480px` (`580px` for playlist/queue detail) with Host Grotesk header, compact selected-hymn pill, pill create-list bar, 1-tap toggle picker rows (`＋` / filled `✓` + `›`), and single-line track rows (`#1`, serif title, circular `▶`, `↑`/`↓`, `×`). Upgraded `/favoritos` tabs to a segmented pill switcher (`Favoritos` | `Listas`) with live list count, flush-aligned grid, and elevated Light/Dark playlist cards (`▶ Reproducir`, rename pencil, trash delete with inline confirmation).
  - **Proyector 3D Physical Page-Curl Stanza Transitions (`docs/js/page-flip.js`, `docs/js/projection.js`, `docs/css/projection.css`):** Extracted shared `EBPPageFlip.animatePageTurn(...)` and wired Proyector's `show()` to curl stanzas (`500ms`, bottom-right forward / bottom-left backward) right above `.projection-controls`, respecting Proyector's independent Light/Dark (`M`) toggle, rapid interruptible flips, and `prefers-reduced-motion`.
  - **Cache bust (`docs/index.html`):** Bumped `reading-player.css`, `catalog.css`, `projection.css`, `library.js`, `audio-player.js`, `page-flip.js`, and `projection.js` to `v=20261206-v40`.
- **Verification:** `node --check`, `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`215/215` tests passed), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local (`127.0.0.1:4196`) and live production (`https://himnarioebp.com/himnos/2` and `https://himnarioebp.com/favoritos`, `1440×900`) QA verified all 7 `v20261206-v40` assets, `0` JS console errors, `8–96 px` / `0.85×–2.80×` text controls, `480px` picker modal, Proyector 3D stanza curl (`Estrofa 1 → CORO`, Light & Dark + backward + rapid double-flip), and flush-aligned `/favoritos` → `Listas` (`196.56px`).

---

## December 6, 2026 — Leak-Proof 3-Layer Triangle & Flipped-Page Curl Shadow (`himnarioebp.com` `v20261206-v39`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`8508d69c`** (`https://8508d69c.ebp-himnario.pages.dev`) *(supersedes `84aaa525`, `v20261206-v39`)*:
  - **Directional Silhouette Drop-Shadow (`docs/css/reading-player.css`, `docs/js/page-flip.js`):** Upgraded `.ebp-curl-fwrap` (`overflow: hidden`, `z-index: 5`) with directional `.is-right`/`.is-left` 2-layer `filter: drop-shadow(...)` strictly bounded to the clipped curled triangle / flipped page.
  - **Inverse-Transformed 3D Cylindrical Curl Lighting (`docs/js/page-flip.js`, `docs/css/reading-player.css`):** Added `.ebp-curl-flap-shade` / `.ebp-curl-flap-band` **inside** `.ebp-curl-fpage` using the exact algebraic inverse of `fpage`'s transform so the curved specular ridge + fold shading stay locked to the crease at every angle while `fpage`'s `overflow: hidden` clips it 100% inside the folded flap (fading to `transparent` so full-page drags never show a hard seam).
  - **Masked Revealed-Page Cast Shadow (`docs/js/page-flip.js`, `docs/css/reading-player.css`):** Added `.ebp-curl-cast-wrap` / `.ebp-curl-cast-band` at `z-index: 2` (beneath opaque `z-index: 3` `.ebp-curl-clip`) so it casts a soft shadow strictly onto the uncovered corner of the incoming next page without ever touching the flat current page, scaling smoothly with lift distance.
  - **Cache bust (`docs/index.html`):** Bumped `reading-player.css` and `page-flip.js` to `v=20261206-v39`.
- **Verification:** `node --check`, `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`215/215` tests passed), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; local (`127.0.0.1:4196/himnos/2`) and live production (`https://himnarioebp.com/himnos/2`, `1440×900`) QA verified `v20261206-v39` assets, `0` JS console errors, crisp 3D curled-paper lighting and revealed-page cast shadow during hover and mid-drag flips, and `0` diagonal streaks across the flat page.

---

## December 6, 2026 — Clean Physical Page Curl (No Diagonal Shadow Bands), Bold Stepper Label & Single-Line `/login` Subtitle (`himnarioebp.com` `v20261206-v38`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`84aaa525`** (`https://84aaa525.ebp-himnario.pages.dev`) *(supersedes `b0da2f15`, `v20261206-v38`)*:
  - **Realistic Physical Page Curl (`docs/js/page-flip.js`, `docs/css/reading-player.css`, `docs/index.html`):** Removed the three full-width diagonal shadow/sheen bands (`.ebp-curl-front-crease`, `.ebp-curl-cast-wrap` / `.ebp-curl-cast-band`, `.ebp-curl-seam-sheen`) that extended past the curled paper triangle onto empty page space, replacing them with a silhouette `filter: drop-shadow(...)` directly on `.ebp-curl-fwrap` plus a natural paper-back gradient and `1px` edge rim on `.ebp-curl-fpage` for Light and Dark modes.
  - **Bold Stepper Pill Label (`docs/css/reading-player.css`):** Upgraded `.reader-stepper .step-cur` (`Himno N`) from `600 13px` to **`700 14px`** (`-0.025em` tracking in `Host Grotesk`, `12.5px` on mobile) to match the `/login` heading weight.
  - **Single-Line `/login` Subtitle (`docs/login.html`, `docs/js/login.js`, `docs/css/login.css`):** Simplified `#auth-lead` to `"Sincroniza tus favoritos y listas."` / `"Sync your favorites and playlists."` (plus concise register and password-reset leads) and widened `.auth-lead` to `max-width: 360px` so it stays cleanly on one line.
- **Verification:** `node --check` (`page-flip.js`, `login.js`), `tsc --noEmit`, all 17 `scripts/test-*.cjs` suites (`215/215` tests passed), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; live production QA on `https://himnarioebp.com/himnos/2` and `https://himnarioebp.com/login` (`1440×900`) verified `v20261206-v38` assets, `0` JS console errors, bold centered `"Himno 2"` stepper, `0` diagonal curl shadow streaks, and single-line `#auth-lead` (`21.74px` height).

---

## December 6, 2026 — Bold Hymn Number Above Title in Spotify-Style Audio Dock (`himnarioebp.com` `v20261206-v37`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`b0da2f15`** (`https://b0da2f15.ebp-himnario.pages.dev`) *(supersedes `ea240441`, `v20261206-v37`)*:
  - Moved `.dock-sub` (`Himno N` / `Estribillo N`) above `.dock-title` in `docs/js/audio-player.js` and styled it bolder (`700`, `0.03em` tracking, `#6e1619` burgundy in Light Mode / `rgba(252, 249, 242, 0.88)` warm ivory in Dark Mode) in `docs/css/reading-player.css`.
- **Verification:** `node --check`, `scripts/test-seo.cjs` (`2/2`), `scripts/test-web-hymn-comments.cjs` (`2/2`), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed; live production QA on `https://himnarioebp.com/himnos/1` (`1440×900`) verified `v20261206-v37` assets, `0` JS console errors, and bold `"Himno 1"` positioned above `"He Aquí Que Tú Eres Hermoso"` in both Light and Dark mode.

---

## December 6, 2026 — Spotify-Inspired 3-Zone Audio Dock, Hover Timestamp Scrubber & Single Speed Display (`himnarioebp.com` `v20261206-v36`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`ea240441`** (`https://ea240441.ebp-himnario.pages.dev`) *(supersedes `86524323`, `v20261206-v36`)*:
  - **Spotify-Style 3-Zone Floating Dock (`docs/js/audio-player.js`, `docs/css/reading-player.css`, `docs/index.html`):**
    - Simplified left identity to artwork + serif title + calm `Himno N` subtitle on desktop, removing the `REPRODUCIENDO` eyebrow and the redundant `· 1×` speed readout next to the timestamp so speed (`1×`) appears once.
    - Centered `Shuffle · Prev · Play · Next · Repeat` (with subtle active indicator dots under Shuffle and Repeat) above left elapsed and right duration timestamps (`0:00 ———— 3:00`).
    - Added a hover-reveal circular scrubber thumb and a live floating `m:ss` timestamp preview bubble tracking the cursor along the seek bar in both the bottom floating dock (`.dock-scrub-tip`) and the full pop-up player (`.full-scrub-tip`), while keeping the mobile (`<= 700px`) bar at a compact `68px` height (`16px` gap below `#mob-menu-fab`).
- **Verification:** `node --check`, `tsc --noEmit`, all 16 `scripts/test-*.cjs` suites, `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed. Local (`127.0.0.1:4196`) and live production (`https://himnarioebp.com/himnos/1`, `1440×900`) QA verified `v20261206-v36` assets, `0` JS console errors, `0` logged-out Worker calls, single `1×` readout, unclipped live hover timestamp bubbles on both the dock and full player, and clean `68px` mobile layout.

---

## December 5, 2026 — Wide-Screen Header Centering, Darker Paper Curl, Zero Dead Space + Leading Control & Active Favorites Color Fix (`himnarioebp.com` `v20261205-v35`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`86524323`** (`https://86524323.ebp-himnario.pages.dev`) *(supersedes `f4e895be`, `v20261205-v35`)*:
  - **Exact Centering Across All Viewports (`docs/css/reading-player.css`):** Added `width: 100%; max-width: none;` and `minmax(0, 1fr) auto minmax(0, 1fr)` on `#reader .reader-header` (overriding `library.css`'s legacy `header { max-width: 1360px }`) plus symmetric `76px` horizontal padding at `701–1060px` so `.reader-stepper` and `#title` align within `< 0.01px` from `390px` mobile to `1600px+` ultrawide.
  - **More Noticeable Paper-Curl Shading (`docs/css/reading-player.css`, `docs/js/page-flip.js`):** Replaced the `2*W` shadow opacity curve (which crushed corner peels to `14%`) with a distance-aware `liftPx / 65` ramp, widened hover peek to `116×74px`, and enriched Light (`#e5dac8` + hairline + `0.42` cast shadow) and Dark (`#2c2527` + ivory rim + `0.36` ridge + `0.82` shadow) shading.
  - **Zero Dead Space & User-Adjustable Leading + Coupled Stanza Gaps (`docs/index.html`, `docs/css/reading-player.css`, `docs/css/unified.css`, `docs/js/library.js`):** Reduced top dead space (`62px` → `22px` desktop / `14px` mobile), lowered default line-height (`1.92` → `1.40`) and stanza gaps (`54px` → `22px`), and added a persisted `↕ A/A` **Interlineado** slider (`1.05×–2.00×`) + `Compacto` (`1.15×`) / `Normal` (`1.40×`) / `Amplio` (`1.75×`) presets inside `#reader-text-settings` that dynamically scale `--leading`, `--stanza-gap`, `--stanza-lbl-gap`, and `--meta-gap` on `#reader` (including page-curl clones).
  - **Active Favorites Colors (`docs/css/reading-player.css`, `docs/css/unified.css`):** Fixed the `#reader .reader-smart-rail #favorite` specificity override so saved favorites and active rail controls display sacred EBP burgundy (`#6e1619` + soft burgundy tint) in Light Mode and warm ivory (`#fcf9f2` + elevated translucent pill) in Dark Mode, matching updated catalog `.fav[aria-pressed="true"]` states.
- **Verification:** `node --check`, `tsc --noEmit`, all 16 `scripts/test-*.cjs` suites, `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed. Live production QA on `https://himnarioebp.com/himnos/4` (`1600×900`) verified `v20261205-v35` assets, `0` JS console errors, `0.0045px` header/title centering, Light burgundy & Dark warm-ivory active `#favorite`, `22px` top gap + live `Compacto` shrinking (`-160.49px`), and darker bottom-right paper curl.

---

## December 5, 2026 — Reader Polish, On-Demand Audio Dock, Bright Hover Contrast, Interactive Theme Pill & Short `/login` Help Link (`himnarioebp.com` `v20261205-v34`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`f4e895be`** (`https://f4e895be.ebp-himnario.pages.dev`) *(supersedes `87ccbdfe`, `v20261205-v34`)*:
  - **On-Demand Audio Dock (`docs/js/audio-player.js`, `docs/css/reading-player.css`):** Stopped `.audio-dock` and `#reopen-audio` from auto-popping when opening or flipping hymns; audio opens cleanly on demand from the accented `#reader-listen` (`"Escuchar audio"`) button in the desktop left rail or `"Reproducir audio"` in the mobile 3-line `#mob-tools-menu`.
  - **Brighter White Button Hover Contrast (`docs/css/reading-player.css`):** Fixed the CSS specificity override where `.full-player button:hover:not(:disabled)` turned white `.full-play` and active `.full-pill-btn.is-fast` (`1.5×`) buttons black on hover; hovered white buttons across `.full-player`, `.audio-dock`, and dark-mode mobile FAB/menu now brighten cleanly to pure `#ffffff` with a soft halo and crisp dark text/icons.
  - **Single Top `Himno N` & Interactive Reader Top Bar (`docs/index.html`, `docs/css/reading-player.css`, `docs/css/unified.css`, `docs/js/unified.js`, `docs/js/library.js`):** Hid duplicate `#number` / `.flip-number` below the header on screen (preserved for Projector mode and `@media print`), simplified the centered stepper to a symmetrical `‹ Himno N ›` pill, wired `.reader-brand` (`href="/"`) to the vector wordmark hover overlay (`#6E1619` burgundy in Light / `#C8BFB2` warm stone in Dark, keeping the full-color crest untouched), and styled `< Himnos` (`#close`) with matching Light red / Dark warm-stone hover transitions and chevron glide.
  - **Interactive 3-Way Theme Pill Site-Wide (`docs/css/unified.css`, `docs/js/unified.js`, all core HTML pages bumped to `v20261205-v34`):** Added a spring-sliding `.theme-seg-thumb`, hover highlights, icon micro-animations, localized ES/EN hover tooltips (`Oscuro`/`Sistema`/`Claro` · `Dark`/`System`/`Light`), pointer drag-scrub, arrow-key navigation, and smooth theme cross-fade.
  - **Shortened `/login` Help Prompt (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`):** Replaced the 2-line footer help sentence with a crisp single-line `"¿Necesitas ayuda? Contáctanos"` (`"Need help? Contact us"` in English) linking to `/support`.
- **Verification:** `node --check`, `tsc --noEmit`, all 16 `scripts/test-*.cjs` suites (`test-seo.cjs` `2/2`, `test-web-hymn-comments.cjs` `2/2`, `test-web-forms.cjs` `8/8`), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across `3,491` files) passed. Local (`127.0.0.1:4196`) and live production (`https://himnarioebp.com`) browser QA confirmed `v20261205-v34` assets, `0` JS console errors, `0` logged-out Worker calls, hidden audio dock on open, bright white `1.5×` & `.full-play` hovers, single `< Himno 9 >` header + Light/Dark brand/back hover colors, single-line `/login` help row, and sliding 3-way theme pill.

---

## December 5, 2026 — Concept 22 Web Hymn Reader, 120 fps Paper-Curl Page Turn, Mobile 3-Line Tools Menu & Clean `/login` Header (`himnarioebp.com` `v20261205-v33`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`87ccbdfe`** (`https://87ccbdfe.ebp-himnario.pages.dev`) *(supersedes `edc192bd`, `v20261205-v33`)*:
  - **Concept 22 "Separación Pura" Web Hymn Reader (`docs/index.html`, `docs/css/reading-player.css`, `docs/css/hymn-comments.css`, `docs/css/projection.css`, `docs/css/unified.css`, `docs/js/library.js`, `docs/js/projection.js`, `docs/js/web-auth.js`, `docs/js/hymn-comments.js`):**
    - Simplified 3-zone `.reader-header` (`‹ Himnos` + Light/Dark El Buen Pastor logo, centered hymn stepper `< Prev | Himno N | Next >`, circular Theme toggle + real account avatar/sign-in button `#reader-auth-slot`). Removed the `VOZ:` narrator metadata line so `#meta` shows only author, scripture reference, and categories.
    - Added hover-expandable left Smart Rail (`#reader-smart-rail`: `60px → 204px` desktop, `54px → 196px` on `701–1060px`) cleanly separating community controls (Like with 8-spark radial burst, Dislike with Admin-only count, Comments opening the 440px right slide-over glass sheet) from reading tools (Proyector, Listas, Favorito, Compartir, Tamaño del texto `#reader-text-settings` popover). Kept `CORO` stanzas transparent to match the editorial reader surface.
    - Strictly preserved login-only community gating (0 Worker requests for anonymous visitors; sign-in prompt links to `/login?next=/himnos/<id>`).
  - **120 fps Spine-Hinge Paper-Curl Engine (`docs/js/page-flip.js`, `docs/css/reading-player.css`):** Replaced mid-screen arrow bubbles with a GPU-composited Turn.js/Heyzine two-circle spine-hinge curl supporting corner hover peek, margin drag + quick tap, and smooth `410 ms` parabolic turns while blocking accidental flips when dialogs, text settings, comments, or mobile tools are open.
  - **Concept 19 Audio-Only Dock & Upgraded Full Player (`docs/js/audio-player.js`, `docs/css/reading-player.css`):** Pure audio dock (`~82px` desktop with deep burgundy `#6e1619` Play circle in Light Mode / ivory `#fcf9f2` in Dark Mode, `1× → 1.25× → 1.5× → 0.75×` speed cycle, volume, expand, dismissible `×` + desktop `#reopen-audio` pill, and lazy-ready paused state fetching zero audio until Play) paired with the dark radial-burgundy full-screen player pop-up featuring synced Like (8-spark), Dislike, Comments, and playback speed controls.
  - **Mobile (`<= 700px`) 3-Line Tools Menu & Compact Audio Dock (`docs/index.html`, `docs/css/reading-player.css`, `docs/js/library.js`):** Replaced stacked bottom action pills and `#reopen-audio` with a single-line `68px` mobile audio dock and a floating 3-line Tools FAB (`#mob-menu-fab`) positioned `16px` above the open dock (gliding smoothly to `bottom: 18px` when dismissed) opening a frosted `#mob-tools-menu` dialog with all actions (including `"Reproducir audio"` when the dock is dismissed).
  - **Cleaned `/login` Card (`docs/login.html`, `docs/css/login.css`):** Removed `.auth-brand-mark` (`El Buen Pastor` crest/wordmark) inside the sign-in card and switched `.auth-card-head h1` (`Iniciar sesión`) to bold `Host Grotesk` (`700`, `-0.03em` tracking).
- **Verification:** `node --check` passed on all `docs/js/*.js` and `workers/ebp-auth-sync/*.js`; `tsc --noEmit` passed; all 16 `scripts/test-*.cjs` suites (including `test-seo.cjs` `2/2`, `test-web-hymn-comments.cjs` `2/2`, `test-web-forms.cjs` `8/8`), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across 3,491 files) passed. Live production browser QA on `https://himnarioebp.com` verified Desktop (`1366×900`) and Mobile (`390×844`) `/himnos/1` (`v20261205-v33`, 0 JS console errors, 0 logged-out Worker calls, `60px` rail, `83px` desktop / `68px` mobile dock with `16px` FAB clearance, working `#mob-tools-menu`), `/login` (no logo mark, bold `Host Grotesk` heading, 0 console errors), and `/` (HTTP 200, 0 console errors). Note: live authenticated reaction/comment submission on `himnarioebp.com` requires the owner's real signed-in browser session.

---

## December 5, 2026 — Official Doctrinal Entity & Branded Keyword SEO Upgrade (`himnarioebp.com` `v20261205-v32`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`edc192bd`** (`https://edc192bd.ebp-himnario.pages.dev`) *(supersedes `9925037a`, `v20261205-v32`)*:
  - Unified the exact doctrinal name **`Iglesia del Dios Vivo, Columna y Apoyo de la Verdad «El Buen Pastor»`** across `<title>`, `<meta description>`, OG/Twitter tags, visible footers, `Organization` / `WebSite` / `MobileApplication` / `AboutPage` / `CollectionPage` / `MusicComposition` JSON-LD, `docs/llms.txt`, and `docs/.well-known/ard.json` (plus `alternateName` aliases for `"Himnario El Buen Pastor"`, `"IDDV El Buen Pastor"`, and `"El Buen Pastor"`).
  - Added static `Church` `ItemList` JSON-LD entries (`PostalAddress` + `/churches/?id=...` deep links) for Riverbank, CA and San Diego, CA on `docs/churches/index.html`, regenerated all 761 `/hymn/` & `/himno/` pages + `/catalogo/`, and added an entity regression guard in `scripts/test-seo.cjs`.
- **Verification:** `test-seo.cjs` (`2/2`), `test-web-search.js` (`761`), `test-web-hymn-comments.cjs` (`2/2`), `test-web-forms.cjs` (`8/8`), and `audit-secrets.py` (`0` findings across 3,491 files) passed; live production verification on `https://himnarioebp.com` confirmed HTTP `200`, valid JSON-LD, and official entity alignment on `/`, `/identidad`, `/churches/`, `/app/`, `/catalogo/`, `/hymn/186/`, `/llms.txt`, and `/.well-known/ard.json`.

---

## December 5, 2026 — Custom Illustrator Favicons, PageSpeed Performance, Accessibility & Agentic Discovery (`himnarioebp.com` `v20261205-v31`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`9925037a`** (`https://9925037a.ebp-himnario.pages.dev`) *(supersedes `1991ac8f`, `v20261205-v31`)*:
  - **Custom Illustrator Favicon Suite (`docs/favicon.ico`, `docs/favicon.svg`, `docs/favicon-48x48.png`, `docs/favicon-96x96.png`, `docs/favicon-192x192.png`, `docs/favicon-512x512.png`, `docs/apple-touch-icon.png`, `docs/site.webmanifest`, `docs/images/branding/fav-ebp.ico`, all HTML pages + `scripts/generate-hymn-pages.js`):** Imported the owner's custom vector Adobe Illustrator El Buen Pastor favicon (`512×512` PNG, self-contained vector `.svg`, multi-size `16/32/48/256` `.ico`), sliced crisp `48×48`, `96×96`, `180×180` (`apple-touch-icon.png`), and `192×192` PNGs, and wired the complete `<link rel="icon">` + `<link rel="manifest" href="/site.webmanifest">` set across all core pages and all 761 `/hymn/` & `/himno/` pages.
  - **PageSpeed Mobile Performance (`docs/index.html`, `docs/_headers`, responsive WebP variants):** Generated 2× Retina WebP assets (`hymnal-3d-light/dark-440w.webp`, `mockups/v2/*-480w.webp`, `mockups/ipad/*-560w.webp`), added LCP `fetchpriority="high"` preload for hero iPhone + responsive `srcset`/`sizes` + `loading="lazy"` on below-fold carousel slides and dark-mode assets, converted the 8 secondary reader/library stylesheets to non-blocking `media="print" onload="this.media='all'"` while keeping `unified.css?v=20261205-v31` last in `<head>` (guarded in `scripts/test-seo.cjs`), and added immutable/long-lived `Cache-Control` headers in `docs/_headers`.
  - **Accessibility & Agentic Discovery (`docs/llms.txt`, `docs/.well-known/ard.json`, `docs/css/unified.css`, `docs/js/unified.js`, all HTML pages):** Resolved all 4 Lighthouse accessibility-tree failures (`inert` on closed `#cwb-drawer` synced with `drawer.inert = !open`, removed `aria-hidden` from `#theme`, added `aria-label` on `#quick-search`, added semantic ARIA roles to all labeled `<div>` landmarks), enlarged mobile tap targets & spacing (`.car-dot`, `.verse-widget-nav`, `.theme-seg-btn`, footer links), and published `/llms.txt` and `/.well-known/ard.json` (`<link rel="ard">`).
- **Verification:** `scripts/test-seo.cjs` (`2/2`), `scripts/test-web-search.js` (`761`), `scripts/test-web-hymn-comments.cjs` (`2/2`), `scripts/test-web-forms.cjs` (`8/8`), and `python scripts/audit-secrets.py` (`0` findings across 3,487 files) passed; local browser QA verified Light/Dark responsive WebP downloads, `/himnos` navbar clearance, `inert` drawer toggle on `375×667`, and touch targets; live HTTP verification on `https://himnarioebp.com` confirmed all favicon, `/llms.txt`, `/.well-known/ard.json`, and responsive WebP endpoints return `200`.

---

## December 5, 2026 — Technical SEO & Core Web Vitals Overhaul (`himnarioebp.com` `v20261205-v30`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`1991ac8f`** (`https://1991ac8f.ebp-himnario.pages.dev`) *(supersedes `aea759be`, `v20261205-v30`)*:
  - **Crawlability (`docs/robots.txt`, `docs/sitemap.xml`, `docs/catalogo/index.html`, `docs/_headers`, `scripts/generate-hymn-pages.js`):** Created `robots.txt` (pointing to `sitemap.xml`, blocking `/login`, `/account`, `/README.md` while keeping `/mockups/` crawlable), auto-generated 770-URL canonical `sitemap.xml`, and generated static crawlable `/catalogo/` directory with all 761 canonical `/hymn/{id}/` links (avoiding collision with the existing `/indice` A–Z SPA route; fixing `315 A`/`315 B` numeric grouping and URL encoding).
  - **Structured Data (`JSON-LD`) & Metadata (`docs/index.html`, `docs/app/index.html`, `docs/churches/index.html`, `docs/support.html`, `docs/identidad.html`, `docs/feedback.html`, `docs/privacy.html`, `docs/terms.html`, `scripts/generate-hymn-pages.js`):** Added valid Schema.org JSON-LD (`Organization`, `WebSite`/`SearchAction`, `MobileApplication`, `MusicComposition` + `AudioObject`, `FAQPage`, `CollectionPage`, `AboutPage`, `BreadcrumbList`), visible breadcrumbs & `"Letra y Audio"` titles across all 761 hymn pages (refreshed to `v20261205-v30` navbar/auth), and completed missing descriptions and Open Graph/Twitter cards.
  - **Homepage Core Web Vitals (`docs/index.html`, `docs/js/unified.js`):** Lazy-loaded Apple MapKit via `IntersectionObserver` (`rootMargin: '450px'`) on `#home-ios-map` with on-demand MapLibre GL fallback (0 eager map requests above the fold) and fixed the stray `window.ebpOnMapKitReady` overwrite.
- **Verification:** Added `scripts/test-seo.cjs` (`2/2` pass), passed `test-web-search.js` (`761`), `test-web-hymn-comments.cjs` (`2/2`), `test-web-forms.cjs` (`8/8`), and `audit-secrets.py` (`0` findings across 3,480 files). Live browser QA on `https://himnarioebp.com` confirmed `/robots.txt`, `/sitemap.xml` (`770` URLs), `/catalogo/` (Light & Dark, `761` rows, live filter), `/hymn/186/`, `/` (0 eager map calls + clean lazy MapKit load on scroll), and `/indice` (A–Z SPA route preserved) with zero console errors.

---

## December 5, 2026 — 8-Section Admin Command Center, Member Profile App Parity & Privacy/Support Web Cloud-Sync Docs (`himnarioebp.com` `v20261205-v29`)

- **Cloudflare Worker (`ebp-himnario-sync`):** Deployed Version **`3c1e7873-9c50-4b01-bb25-bd2a1029f1f9`** *(supersedes `41ed27f6`, no D1 schema migration required)*:
  - Enriched `GET /mod/overview` (`activeSessions`, `activeLoggedInUsers`, `pendingChurchUpdates`, `webFeedbackCount`) and `GET /mod/users` (`filter=active_sessions`, limit `100`, broader search across church/ministry/choir/id, `activeSessions`, `lastLoginAt`, `lastSyncAt`, `hasPassword`, `ugcTermsAccepted`), and added admin-only `POST /mod/users/:id/revoke-sessions` (with self-moderation `400` guard).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`aea759be`** (`https://aea759be.ebp-himnario.pages.dev`) *(supersedes `f3ff7990`, `v20261205-v29`)*:
  - **Member Profile App Parity (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`, `docs/js/web-auth.js`):** Added full mobile profile overview (`MyProfileOverview.ios.tsx` parity): Obispo verified seal, Admin/Verified/Ministerio/Coro/Iglesia header pills, 4-card stats bento (Favoritos, Listas, Amistades, Notificaciones), `Tu perfil en la app` read card + inline `PUT /auth/profile` editor (16 ministries, live choirs, live churches with legacy `churchName` preservation, location, 8 privacy/notification switches), and tabbed `Actividad y amistades` card.
  - **8-Section Admin Command Center (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`):** Rebuilt Admin IA/IxD with sticky grouped sidebar (`General`, `Personas y accesos`, `Moderación`, `Contenido`; horizontal pill rail `< 960px`), deep-linkable `#admin/<section>` hashes, clickable Urgent Action Queue, 9 KPIs, Apple/Google/Email provider breakdown bar, full `Cuentas y accesos` explorer with live session counts and 1-click actions (verify email/Obispo, revoke sessions, clear avatar, suspend/restore), plus `Actualizaciones`, `Iglesias`, `Coros`, `Comentarios`, `Buzón web`, and `Reacciones`.
  - **Bilingual Privacy & Support Web Cloud-Sync Documentation (`docs/privacy.html`, `docs/support.html`):** Updated both ES & EN pages (`December 5, 2026`) explaining how web visitors merge/load/upload local browser favorites and playlists to the cloud via `/login`, how web hymn comments and Turnstile forms work, and which account/native actions still require the mobile app (profile photo upload/removal, permanent account deletion, friend requests/blocking/shared playlists, suggesting choirs, offline audio, push notifications, widgets).
- **Verification:** `node --check`, `scripts/test-web-hymn-comments.cjs` (`2/2`), `scripts/test-oauth-security.cjs` (`2/2`), `scripts/test-web-forms.cjs` (`8/8`), `scripts/test-verse-community.cjs` (`37/37`), `scripts/test-web-search.js` (`761`), and `python scripts/audit-secrets.py` (`0` findings across 1,888 files) passed. Local full-stack browser QA against real Worker + SQLite D1 verified Member Profile editing and all 8 Admin views in Light (`1366×900`), Obsidian Dark (`1366×900`), and Mobile (`375×667`, zero horizontal overflow); live production QA verified `/privacy`, `/support` (ES & EN), and `/login` (`v29` Light & Dark) on `https://himnarioebp.com` with zero console errors. Note: live authenticated `/login` admin session on `himnarioebp.com` requires the owner's Google/Apple/email credentials in their own browser.

---

## December 5, 2026 — UI/UX Polish: Google Pill Framing, Android Modal Hover Fix, Icon-Only Auth Circle & Fluid Navbar Search Bar (`himnarioebp.com` `v20261205-v28`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`f3ff7990`** (`https://f3ff7990.ebp-himnario.pages.dev`) *(supersedes `e5407a4d`, `v20261205-v28` site-wide)*.
  - **Google Sign-In Pill Framing (`docs/css/login.css`, `docs/js/login.js`):** Clipped `#google-signin-wrap` to `100% × 40px` pill (`border-radius: 999px; overflow: hidden`) with `::after` hairline ring, removed iframe `max-width: 100%` crushing, and added `ResizeObserver` exact-width re-rendering so both personalized and default Google pills match `#apple-signin-btn` edge-to-edge (`378.86×40px` desktop, `291.19×40px` iPhone SE) with zero right-edge clipping and zero white corners in Dark mode.
  - **Android Install Modal & Link CTA Hover Contrast (`docs/css/unified.css`, `docs/css/hymn-comments.css`):** Fixed `library.css`'s `a:hover{color:var(--accent)}` override by specifying crisp Light & Dark `:hover` / `:focus-visible` rules on `a.tester-step-btn-primary`, `a.tester-step-btn-secondary`, `.tester-dialog-close`, and `a.hc-banner-cta`.
  - **Circular Icon-Only Sign-In & Adaptive Fluid Search Bar (`docs/css/unified.css`, `docs/js/unified.js`, `docs/js/web-auth.js`):** Removed text from `#ebp-nav-auth` (`38×38px` circular icon/avatar button), switched `.cwb-grid` to `auto auto minmax(0, 1fr)` with responsive `1024–1240px` / `1241–1380px` scaling, added `flex-shrink: 0` on `.lang-toggle`, and injected live localized `"Buscar himnos…"` / `"Search hymns…"` / `"Buscar iglesias…"` labels into desktop `.cwb-search-btn` so the search bar expands dynamically to fill available width (`152px` at `1040px`, `306px` at `1366px`, wider on ultrawide) with zero overlap.
- **Verification:** `node --check`, `scripts/test-web-hymn-comments.cjs` (`2/2`), `scripts/test-web-search.js`, and `python scripts/audit-secrets.py` (`0` findings across 1,888 files) passed; local QA (`1040px`, `1280px`, `1366px`, `1440px`, `768px`, `375px`) and live production QA on `https://himnarioebp.com` verified zero collisions, crisp Android modal hover text, edge-to-edge `40px` Google & Apple pills in Light & Dark mode, and zero console errors.

---

## December 5, 2026 — Tailored EBP `/login` (Google + Apple Pills) & Login-Only Hymn Likes & Comments (`himnarioebp.com` `v20261205-v27`)

- **Cloudflare Worker (`ebp-himnario-sync`):** Deployed Version **`41ed27f6-6e37-47a0-8515-afe01d97302e`** *(supersedes `8f7138b3`)* binding `APPLE_CLIENT_IDS="com.elbuenpastor,com.elbuenpastor.web"`.
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`e5407a4d`** (`https://e5407a4d.ebp-himnario.pages.dev`) *(supersedes `d2f7f15c`, `v20261205-v27` site-wide)*.
- **Tailored EBP `/login` Redesign & Sign in with Apple Web Wiring (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`, `docs/js/web-auth.js`, `workers/ebp-auth-sync/wrangler.jsonc`):**
  - Replaced segmented top tabs with a centered EBP editorial card featuring the official El Buen Pastor crest/wordmark, Newsreader title, twin matching 40px full-width centered pill buttons (**Continue with Google** with `logo_alignment: 'center'` + high-contrast **Continue with Apple** — zero Facebook), uppercase micro-labeled inputs, full-width EBP Burgundy pill CTA, underlined `Reset password · Create new account` links, and bottom support link to `/support`.
  - Wired `AppleID.auth.signIn({ usePopup: true })` with SHA-256 nonce binding (`APPLE_CLIENT_ID = 'com.elbuenpastor.web'`, `APPLE_CLIENT_IDS = 'com.elbuenpastor,com.elbuenpastor.web'`).
  - Added safe same-origin `?next=` return redirect on `/login` so signing in from a hymn returns directly to that hymn.
- **Strictly Login-Only Hymn Likes & Comments (`docs/js/hymn-comments.js`, `docs/css/hymn-comments.css`, `docs/js/web-auth.js`, `docs/index.html`):**
  - Fixed `POST /auth/ugc-terms/accept` payload in `web-auth.js` to send `{ version: '2026-11-17' }` (matching Worker validation).
  - Strictly gated `/hymns/:slug/summary`, `/verses/hymn-:slug/comments`, liking, commenting, replying, editing (`PUT /verse-comments/:id`), deleting, and reporting behind `isSignedIn()`. Logged-out visitors trigger **zero** hymn-community Worker calls and see only a calm sign-in prompt linking to `/login?next=/himnos/<id>`.
  - Added in-flight like guard, inline comment editing with `(editado)` / `(edited)` badge, duplicate-comment error handling (`409`), and bumped asset versions to `v20261205-v27`.
- **Verification:** `node --check` passed on all `docs/js/*.js` and `workers/ebp-auth-sync/*.js`; all 16 `scripts/test-*.cjs` suites (including new `scripts/test-web-hymn-comments.cjs` 2/2 against real Worker + SQLite D1 schema) and `scripts/test-web-search.js` passed; `python scripts/audit-secrets.py` returned `0` findings across 1,888 files; live production QA on `https://himnarioebp.com` verified `/login` Desktop `1366×900` & iPhone SE `375×667` (zero `[GSI_LOGGER]`/console errors, zero horizontal overflow) and `/himnos/186` logged-out gating (`0` hymn-community Worker calls, clean `/login?next=%2Fhimnos%2F186` prompt). Note: interactive Google/Apple OAuth login + posting a live comment on `himnarioebp.com` requires the owner's real browser session (and `com.elbuenpastor.web` Services ID registered in Apple Developer Portal for Apple Sign-In).

---

## December 5, 2026 — Dedicated Web `/login`, 5-Tab Admin Console, Live Synced Hymn Comments, Dedicated Web Google OAuth & Fullscreen Look Around Exit (`himnarioebp.com` `v20261205-v25` / `v26`)

- **Cloudflare Worker (`ebp-himnario-sync` → `https://ebp-himnario-sync.himnario.workers.dev`):** Deployed Version **`8f7138b3-a6ed-43ca-80d1-da2250138c86`** (supersedes `ea5b2496`, no D1 schema migration required):
  - **Dedicated Web Google OAuth Client ID (`workers/ebp-auth-sync/wrangler.jsonc`):** Added dedicated Web OAuth Client ID (`242867050819-6o5j0qalrhv9db32vgon8ks4km19cnkj.apps.googleusercontent.com`) alongside the existing mobile Client ID in `GOOGLE_CLIENT_IDS` so `POST /auth/google` verifies RS256 Google ID tokens from `https://himnarioebp.com` and `https://www.himnarioebp.com` via Google's public JWKS (zero client secret stored in repo or Worker).
  - **Admin Web Feedback Moderation (`workers/ebp-auth-sync/community.js`, `scripts/test-web-forms.cjs`):** Added admin-only `GET /mod/feedback` and `DELETE /mod/feedback/:id` over the existing D1 `web_feedback` table with test coverage (`8/8` tests passing).
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`d2f7f15c`** (`https://d2f7f15c.ebp-himnario.pages.dev`; supersedes `7ddb5060` / `fd144563`, `v20261205-v25` site-wide + `v20261205-v26` on `/churches/`):
  - **Dedicated Web `/login` Page, Navbar Auth & 5-Tab Admin Console (`docs/login.html`, `docs/css/login.css`, `docs/js/login.js`, `docs/js/web-auth.js`, `docs/css/unified.css`, `docs/_headers`):**
    - Clean Light & Obsidian Dark sign-in / register / forgot-password page isolated from `/account` (keeping `/account` under strict zero-CDN CSP), with 1-click Google Sign-In (`accounts.google.com/gsi/client`, responsive width capped cleanly on `375px` iPhone SE), `Cache-Control: no-store`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, and `X-Robots-Tag: noindex, nofollow, noarchive`.
    - Shared session helper `web-auth.js` wired across all site pages (`Entrar` button / signed-in avatar popover, automatic Favorites & Playlists cloud sync via `GET/PUT /sync` merged on sign-in with zero Worker requests for anonymous visitors, and safe offline `fetch` fallback).
    - Server-verified 5-tab Admin Console (Overview KPIs, Church Updates, New Churches, App Comments & Reports, Web Feedback Inbox) unlocked strictly when `role === 'admin'` signs in, with tab-scoped `sessionStorage` tokens.
  - **Live 1:1 Mobile-Synced Hymn Likes & Comments in Web Reader (`docs/css/hymn-comments.css`, `docs/js/hymn-comments.js`, `docs/index.html`, `docs/js/library.js`, `docs/js/audio-player.js`):**
    - Centered `Me gusta` button + expandable `Comentarios` drawer inside `#reader`, reading and posting to the exact same `hymn-<slug>` threads as the mobile app (`GET /hymns/:slug/summary`, `POST /hymns/:slug/reaction`, `GET/POST /verses/hymn-:slug/comments`, `POST /verse-comments/:id/like|report`, `DELETE /verse-comments/:id`, 1-click UGC rules acceptance via `POST /auth/ugc-terms/accept`). Auto-hidden in Projector mode, 3D page-flip, and Print view.
  - **Fullscreen Apple Look Around Exit & Minimize Controls (`docs/churches/index.html`, `docs/css/churches-pro.css`, `docs/js/churches-pro.js`):**
    - Replaced Apple's modal `openDialog` (which hid close buttons) with instant 0 ms viewport fullscreen (`#ch-la-pip.is-fullscreen` + `body.is-la-fullscreen`), hiding `.ch-float-sheet`, `.ch-mobile-mode-bar`, `.ch-map-toolbar`, and `.ch-layers-popover` cleanly while displaying top-left `× Salir`/`× Exit` + `⤡` minimize buttons, top-center address pill, unobstructed top-right Compass & bottom-left `Maps Legal | Imagery | Report`, and `Escape` exit.
- **Verification:** `node --check` passed on all modified Worker and web JS files; `scripts/test-web-forms.cjs` (`8/8`), `scripts/test-oauth-security.cjs` (`2/2`), and all other `scripts/test-*.cjs` suites passed; `python scripts/audit-secrets.py` returned `0` findings across 1,887 files. Live browser QA on `https://himnarioebp.com` verified: `/login` desktop (`1366×900`) & iPhone SE (`375×667`) with zero `[GSI_LOGGER]` origin errors and zero horizontal overflow; `/himnos/186` live `GET /hymns/186/summary` (`200`, `Me gusta 1`) + `GET /verses/hymn-186/comments` (`200`) with zero CORS/console errors; `/churches/` fullscreen Look Around filling `1366×900` edge-to-edge with `#ch-float-sheet` hidden and crisp `× Salir` + `⤡` controls. Note: end-to-end live Google OAuth sign-in with the owner's Gmail account (to exercise live Admin Console tabs and posting a live web comment) requires the owner's Google session in their own browser.

---

## December 4, 2026 — Mobile iPhone SE Sheet, 0 ms Apple Look Around + Side Binoculars, Language Popover, Live Map Language Switch & Music Player Redesign (`himnarioebp.com` `v20261204-v23` / `v24`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`fd144563`** (`https://fd144563.ebp-himnario.pages.dev`; supersedes `8cbc0d19` / `316de0b7`):
  - **Mobile Churches Sheet (iPhone SE `375×667` + iPhone 16 Pro `402×874`):** Viewport-locked `100dvh` full-bleed map + rounded-top sliding overlay sheet (`160px` ↔ `484px` on SE, `214px` ↔ `651px` on 16 Pro) with tap + vertical swipe on `Expandir lista` / `Contraer lista`, tap-map-to-collapse, single mobile `+ Agregar iglesia` button, and `16px` search input.
  - **Apple Maps Side Binoculars & 0 ms Look Around PiP:** Added filled Apple Maps binoculars button (`#ch-map-look-btn`) stacked below `+`/`−` right above the unobstructed `N` Compass; reparents a single persistent `sharedLookAround` WebGL view between `.ch-lookaround-card` and `#ch-la-pip` for 0 ms instant handoff; always passes `new mk.Coordinate(lat, lng)` (preventing Apple MapKit JS `5.81.72` `PlaceStorefront` WASM `Aborted()` crashes on church addresses); cleaned `#ch-la-pip` header/controls so `Mapas Legal | Imágenes | Reportar` and the Compass never overlap.
  - **Live Apple Maps Tile Language Switching:** `applyChurchesLang()` rebuilds the Apple Map instance via `createAppleMapInstance(prevRegion)` after updating `mapkit.language` (`es-MX` ↔ `en-US`), preserving viewport, layer, pins, route overlay, user dot, and Look Around marker while switching all vector map labels live (`San José` ↔ `San Jose`, `Monte Whitney 4,421 m` ↔ `Mount Whitney 14,505 ft`, `Los Ángeles` ↔ `Los Angeles`, `Mapas` ↔ `Maps`).
  - **Site-Wide Language Picker Popover (`#ebp-lang-popover`):** Clicking `#lang-toggle` or `#cwb-drawer-lang` opens a clean `Español` / `English` selector with checkmark, rotating chevron, and mobile drawer upward flip across all routes.
  - **Redesigned Music Player (`docs/css/reading-player.css`, `docs/js/audio-player.js`):** Slim `88px` floating centered dock (circular Play/Pause, SVG repeat, mute icon + volume slider, circular expand/close); scrollbar-free expanded player with horizontal `Ver letra del himno ↗` pill; removed redundant `K`/`M` shortcuts, shortcut hint bar, and `"Audio silenciado."` dock banner.
  - **Deferred per owner:** Admin Feedback moderation tab inside `/account?admin=1` remains saved for a later session.
- **Verification:** `node --check` passed on all 4 modified JS bundles; `scripts/audit-secrets.py` 0 findings across 1,881 files; live browser QA on `https://himnarioebp.com/churches/` passed (iPhone SE sheet expand/collapse, live ES ↔ EN ↔ ES Apple Maps vector tile switch, Riverbank & San Diego Look Around with zero WASM aborts and 0 ms `[data-look-tile]` PiP handoff); local & live QA passed on `#ebp-lang-popover` and redesigned audio dock/expanded player. Note: physical iPhone Safari hardware touch-swipe check on iPhone SE remains a quick device-side check.

---

## December 4, 2026 — Universal `文A` Language Icon & iOS-Parity Apple Look Around PiP (`himnarioebp.com` `v20261204-v21` / `v22`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`316de0b7`** (`https://316de0b7.ebp-himnario.pages.dev`; supersedes `cbc2fdce` / `6c8242e4`):
  - **`文A` Language Toggle Icon (`docs/css/unified.css`, `docs/js/unified.js`, `docs/js/simple-shared.js`, 9 HTML pages):** Added a crisp `16×16` `文A` translate SVG (`svg.lang-toggle-ico`) beside `EN` / `ES` in desktop `#lang-toggle` and mobile drawer `#cwb-drawer-lang`, kept in sync across Home SPA (`simple-shared.js`) and all subpages (`unified.js`).
  - **iOS-Parity Apple Look Around PiP, Binoculars Tile & Live Drive-Time CTA (`docs/churches/index.html`, `docs/css/churches-pro.css`, `docs/js/churches-pro.js`):**
    - Fixed MapKit JS v5 `new mk.LookAround(el, coordOrScene, opts)` / `new mk.LookAroundPreview(el, coordOrScene, opts)` signature and enforced Apple's 1-active-LookAround-instance limit (destroying the inline sidebar preview before mounting `#ch-la-pip`, forwarding the resolved `.scene`, using Apple's native zero-reload `openDialog = true` for fullscreen `⤢` expand, and restoring the inline preview on `Listo`/`Done`, church switch, detail close, and `Escape`).
    - Added Binoculars **`Mirar` / `Look`** tile (auto-hides on uncovered locations, highlights active), floating Apple Maps–style interactive Look Around PiP (`#ch-la-pip`) with blue binoculars street pin (`.ch-la-map-marker`) and mobile auto-switch to map view, plus dynamic **`Cómo llegar · XX min`** / **`Directions · XX min`** primary button synced with live Apple Maps driving ETA.
  - **Deferred per owner:** Admin Feedback moderation tab inside `/account?admin=1` saved for a later session.
- **Verification:** `node --check`, 60-asset local preview suite, and `scripts/audit-secrets.py` (`0` findings across 1,881 files) passed; live Chromium QA on `https://himnarioebp.com/` and `https://himnarioebp.com/churches/` visually verified `文A` icon ES↔EN switching, live `Cómo llegar · 2 hr 34 min`, real panoramic Apple Look Around street imagery in `#ch-la-pip` and fullscreen `openDialog`, blue binoculars street marker, and zero console errors. Note: physical iPhone mobile viewport Look Around PiP tap check remains a quick phone-side verification.

---

## December 4, 2026 — Churches Autocomplete & Satellite Mini-Map, Progressive-Disclosure Update Modal, Doc TOC & Brand Hover Polish (`himnarioebp.com` `v20261204-v18`)

- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`6c8242e4`** (`https://6c8242e4.ebp-himnario.pages.dev`; supersedes `bbc6ee72` / `71f5d206` / `aaf9f6d7`, `v20261204-v20`):
  - **Churches Autocomplete, Exact House Number, Mini-Map Wheel Zoom & Vector Layers (`docs/churches/index.html`, `docs/css/churches-pro.css`, `docs/js/churches-pro.js`, `docs/images/map/layer-*.svg`):** Live Apple MapKit JS v5 `mk.Search.autocomplete()` (+ Photon/Nominatim fallback), `preserveSelectedStreet()`, Chrome `autocomplete="one-time-code"` + on-demand Update modal address loading, cursor-anchored mouse-wheel zoom on main map and both modal mini-maps, `240px` crosshair `Standard | Satellite` mini-map with `+`/`−` buttons and smart reverse geocoding, plus 5 infinite-DPI vector SVG layer swatches (`standard`, `night`, `muted`, `hybrid`, `satellite`) in a centered 3+2 popover.
  - **Simplified `/feedback` & Warm Stone-Grey `#C8BFB2` Dark-Mode Accents (`docs/feedback.html`, `docs/images/branding/ebp-wordmark-hover-dark.svg`, `docs/css/churches-pro.css`, `docs/css/refinements.css`):** Removed redundant top category tabs and platform selector on `/feedback` for one unified 5-topic card; replaced every light-red/pink dark-mode accent with `#C8BFB2` (matching the hero's *"Praise God wherever you are."* warm stone-grey).
  - **Simplified Update Church Modal & Desktop Detail Layout:** Styled `.ch-add-head .eyebrow` to match the website eyebrow font (`10.5px` bold uppercase burgundy), switched `#ch-update-dialog` to progressive disclosure (only checked sections expand, clean `churchDisplayName()` prefill, localized EN/ES placeholders), renamed the modal schedule row class to `.ch-sched-edit-row` to stop overriding `.ch-sched-row` on the detail card (single-line Service Times), and tightened detail header typography.
  - **Doc Button Contrast, TOC Scroll-Spy & Brand Hover Tint (`docs/css/unified.css`, `docs/js/unified.js`, `docs/identidad.html`, `docs/privacy.html`, `docs/terms.html`, `docs/images/branding/ebp-wordmark-hover-{light,dark}.svg`):** Scoped `.doc-article a:not(.ch-btn-primary):not(.ch-btn-secondary)` for crisp Light/Dark CTA legibility on `/identidad`; upgraded TOC scroll-spy with bottom-of-page detection and click-selection locking so short bottom sections (`Privacidad Infantil`, `Cambios a esta Política`, `Contacto`) highlight accurately; added 4 KB wordmark hover overlays (`#171211 → #6E1619` Light, `#FCF9F2 → #E07A7E` Dark) on `.cwb-brand` across all pages.
  - **Local Preview Proxy (`scripts/preview-web.js`):** Added read-only `/__local_api/churches` and `/__local_api/turnstile/config` proxy so local previews load live verified congregations cleanly on any desktop without relaxing production Worker CORS.
- **Verification:** `node --check` passed; `211/211` unit tests, `761` search checks, `tsc --noEmit`, and `scripts/audit-secrets.py` (0 findings) passed; live desktop browser QA passed on `/churches/`, `/identidad`, and `/privacy`; `14/14` live production checks passed on `https://himnarioebp.com/`.

---

## December 4, 2026 — Apple Maps Web `/churches/` Overhaul, Global Top-Nav `EN/ES` + `Ctrl K`, Safe Church Photo Uploads & Live Church Update Flow (`himnarioebp.com`)

- **Cloudflare D1 (`ebp-himnario-db`):** Applied `0022_church_update_requests.sql` live (`24` tables, `success: true`).
- **Cloudflare Worker (`ebp-himnario-sync`):** Deployed version **`ea5b2496-8d81-4312-afa3-9ff01537966a`** *(supersedes `98d70202`)*:
  - Added atomic `multipart/form-data` photo upload support to `POST /churches/public-submit` and new `POST /churches/:id/public-update-request` (Turnstile + IP rate-limit + 30-item pending queue cap enforced *before* writing to R2; max 3 photos, `≤ 1.5 MB`/file, `≤ 4 MB` total, JPEG/PNG/WebP magic-byte verification, stored under `church-photos/pending/`).
  - Added Before → After diff emails to `isaacduran167@gmail.com` with direct photo links & `https://himnarioebp.com/account?admin=1` link, plus admin endpoints `GET /mod/church-updates`, `POST /mod/church-updates/:id/approve`, and `POST /mod/church-updates/:id/reject` with automatic R2 pending/replaced photo deletion.
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`aaf9f6d7`** (`https://aaf9f6d7.ebp-himnario.pages.dev`; supersedes `33745571`, `1,539` new files uploaded):
  - Removed broken/redundant `^ Menu` (`#ch-nav-reveal`) and duplicate inline language buttons; replaced raw `↔`/`−`/`‹` sidebar controls with 2 crisp Apple SF-style SVGs (panel width expand/shrink + `sidebar.left` compact-pill toggle); docked fullscreen sidebar flush to edge with wider bottom-right compass clearance; added Apple Maps Web-style sidebar footer (*Actualizar iglesia ↗*) + dynamic `map.language` sync.
  - Added global top-navbar `#lang-toggle` (`window.EBPLang`) + OS-aware `Ctrl K` / `⌘ K` search keycaps across `/churches/`, `/support`, `/privacy`, `/terms`, `/identidad`, `/feedback`, `/app/`, `/member/`, and all 1,522 regenerated `/hymn/` & `/himno/` pages (`scripts/generate-hymn-pages.js`), with `Ctrl+K`/`⌘+K` focusing church search directly on `/churches/`.
  - Added client-side `<canvas>` photo compression (`≤ 1400 px` WebP/JPEG ~150–250 KB, max 3 photos) to both `+ Agregar iglesia` and the new pre-filled `Sugerir actualización` modal (live church detail card + sidebar footer + `/churches/?id=<id>&update=1` deep-link).
  - Added strict-CSP admin moderation console at `/account?admin=1` (in-memory token only, hidden during email verify/reset flows, `img-src 'self' data: https://audio.himnarioebp.com`).
  - **Workspace & Cross-Desktop Local Web Polish:** Added zero-dependency cross-platform `scripts/preview-web.js` (`node scripts/preview-web.js` → `http://127.0.0.1:4173`, mirroring Cloudflare Pages clean URLs + automatic R2 audio fallback if `docs/audio/` is absent), upgraded `docs/js/storage-config.js` & `docs/js/audio-player.js` so `/himnos/{id}` deep routes resolve `/audio/` locally and `https://audio.himnarioebp.com/` on live domains, removed 4 unused legacy files (`docs/css/{feedback,identity,legal}.css`, `docs/js/legal.js`), cleaned stale `.cloudflare-pages-stage/`, and synced `README.md`, `ARCHITECTURE.md`, `docs/README.md`, `CLAUDE.md`, `AGENTS.md`, `EAS.md`, and `guides/CLOUDFLARE-DEPLOYMENT.md`.
- **Verification:** `node --check` passed on 24 JS files; `tsc --noEmit` 0 errors; 15/15 `scripts/test-*.cjs` (including 7/7 `scripts/test-web-forms.cjs`) + 761 web search checks passed; `scripts/audit-secrets.py` 0 findings; 16/16 live production HTTP checks passed on `himnarioebp.com` & Worker. Note: live browser visual screenshot pass skipped at user's request (`Yes publish`) after Chrome's remote debugging dialog blocked MCP connection; recommend a quick live human check of `/churches/` (light & dark mode, photo picker, update modal) and `/account?admin=1`. Git commit/push remains uncommitted pending owner confirmation.

---

## December 4, 2026 — Clean Hash-Free URLs, Churches Map Pro v2, Native Turnstile Forms, Self-Hosted Auth UI & Dark-Mode Smart QR (`himnarioebp.com`)

- **Cloudflare Turnstile (Managed):** Created widget *"Himnario El Buen Pastor Web Forms"* (`TURNSTILE_SITE_KEY=0x4AAAAAAGge8Q8PR1ew1yX2` in `wrangler.jsonc`; `TURNSTILE_SECRET` stored exclusively as encrypted Cloudflare Worker secret).
- **Cloudflare D1 (`ebp-himnario-db`):** Applied `0021_web_feedback.sql` live (`23` tables, `success: true`).
- **Cloudflare Worker (`ebp-himnario-sync`):** Deployed version **`98d70202-700c-4df8-b7ad-1fc44886b1f2`** *(supersedes `2d55f089`)* adding `workers/ebp-auth-sync/web-forms.js` (`GET /turnstile/config`, `POST /feedback`, `POST /churches/public-submit`), unit-tested in `scripts/test-web-forms.cjs`, plus `#E5DFD7` link tint polish in `email-auth.js`.
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`33745571`** (`https://33745571.ebp-himnario.pages.dev`; supersedes `9c7afabf`):
  - Clean hash-free History API URLs (`/`, `/himnos`, `/indice`, `/favoritos`, `/himnos/{id}`) with silent backwards-compatible normalization of `#` links + regenerated all 1,522 `/hymn/` & `/himno/` share pages + fixed double navbar pill highlight.
  - Churches Map Pro v2: distinct `Pantalla completa` pill (real Fullscreen API) vs `Ver todas`, default ON `Brújula`/`POIs`/`Escala`, cursor-anchored mouse-wheel zoom on Apple MapKit JS v5, expandable/contractible/drag-resizable sidebar + mobile detents, and Turnstile-protected `+ Agregar iglesia` (`status='pending', verified=0` + admin email).
  - Restored full `docs/identidad.html`, fixed `docs/support.html` Google Group link (`himnario-app-testers`) + `Copiar correo`, unified sub-nav order & scroll-spy TOC on `privacy.html`/`terms.html`, and replaced Google Forms on `docs/feedback.html` with native Turnstile form.
  - Self-hosted `Host Grotesk` `.woff2` (`docs/fonts/`) for strict zero-CDN CSP `docs/account.html` + modernized friendly direct-visit UI; scaled floating QR to `144px` (`176px` card) with light (`ebp-smart-app-qr.png`) + Obsidian dark (`ebp-smart-app-qr-dark.png`) automatic theme switching pointing to Smart Instant Router `https://himnarioebp.com/app/?go=1`.
- **Verification:** `tsc --noEmit` 0 errors; 15/15 `scripts/test-*.cjs` + 761 web search checks passed; `scripts/audit-secrets.py` 0 findings across 3,455 files; live Chromium QA on `https://himnarioebp.com/` confirmed Dark Mode QR switching, `/himnos#favoritos` → `/favoritos`, `/himnos/186`, live Apple Maps + compass + scale + single fullscreen icon, native Turnstile `/feedback`, restored `/identidad`, canonical `/privacy` TOC, and `/account` loading self-hosted `Host Grotesk` (`HTTP 200`, `20,296` bytes; Cloudflare's dashboard Web Analytics beacon remains intentionally blocked by `/account`'s strict `script-src 'self'` CSP). Physical iPhone QR scan & live human Turnstile form submission remain quick phone-side checks. Git commit/push left uncommitted pending owner confirmation.

---

## December 4, 2026 — Production Website v2 Redesign (`himnarioebp.com`) & Apple Maps (`MapKit JS v5`) Live

- **Cloudflare Worker (`ebp-himnario-sync`):** Deployed version **`2d55f089-b50f-4b06-8ad8-21bcb682c86d`** *(supersedes `5f26cecb`)* adding zero-D1 `GET /mapkit/token` (`workers/ebp-auth-sync/mapkit.js` + `index.js` + `wrangler.jsonc` vars `MAPKIT_TEAM_ID=VV6BQ35L5N`, `MAPKIT_KEY_ID=M6TFB983YL`, and encrypted Cloudflare secret `MAPKIT_PRIVATE_KEY`). Covered by new `scripts/test-mapkit.cjs`.
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deployed **`9c7afabf`** (`https://9c7afabf.ebp-himnario.pages.dev`; supersedes `5d9d01bf` / `5f5882ea`) promoting all 10 redesigned templates, **Churches Pro Apple Maps v5** (`docs/css/churches-pro.css`, `docs/js/churches-pro.js`, bundled local `docs/js/qr-svg.js` matching `himnario/utils/qrPath.ts`), and upgraded `scripts/generate-hymn-pages.js` (1,522 `/hymn/` & `/himno/` pages + `apple-app-site-association`) into `docs/`.
- **What Changed:**
  - Unified `docs/css/unified.css`, `docs/css/preview-page.css`, `docs/css/account.css`, `docs/js/unified.js`, and `docs/js/simple-shared.js`, preserving `docs/index.html` line-6 SPA Universal-Link redirector, `docs/js/storage-config.js`, and strict zero-CDN CSP on `docs/account.html`.
  - Live **Apple MapKit JS v5** on `/` and `/churches/` with Light/Dark/Satellite Hybrid layers, cross-free custom sanctuary pins (`docs/images/map/church-pin*.png`), `mapkit.Padding` sidebar clearance, street-level zoom, and live verified Cloudflare D1 churches.
  - Minimal 2-column bilingual `docs/support.html`, redesigned `docs/app/index.html`, `docs/member/index.html`, `docs/privacy.html`, `docs/terms.html`, `docs/identidad.html`, `docs/feedback.html`, and updated `docs/_headers` (`geolocation=(self)`).
- **Verification:** `tsc --noEmit` 0 errors; all 14 `scripts/test-*.cjs` suites + 761 web search checks passed; `scripts/audit-secrets.py` 0 findings across 3,436 files; `scripts/verify_live_pages.py` passed; live Chromium QA on `https://himnarioebp.com/` verified `apple-mapkit` + live D1 churches, `0` broken images, and `0` app console errors across all tested routes (note: Cloudflare's dashboard-injected Web Analytics beacon on `/account` is intentionally blocked by `/account`'s strict `script-src 'self'` CSP). Physical iOS Universal Link tap test remains a phone-side check. Git commit/push left uncommitted pending owner confirmation.

---

## December 3, 2026 — Restore Official Printed Hymns #176–#184 (ES+EN), Fix #86 & #109, & iOS OTA #7

- **Branch & Commit:** `main` (`0846910`, synced to `app-web-parity` and `sdk-58`).
- **Live SDK 58 `2.0.0` iOS OTA #7 (`2.0.0-sdk58-1`):** Group [`52809324-c7c0-4834-af0f-1c503e46c5a5`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/52809324-c7c0-4834-af0f-1c503e46c5a5) (`01a23e88-cbbe-76eb-8cac-5c09902c838a`; supersedes OTA #6 `55df3a8a`; iOS only).
- **What Changed:**
  - Diagnosed the `#176–#184` audio/lyric mismatch (present since initial commit `401ee10`): the audio files on R2 were in the right order, while `#176–#184` had fabricated placeholder lyrics and `#181–#184` had wrong titles.
  - Downloaded `Himnario-EBP.pdf` from Google Drive (`pp. 94–98`), cross-checked every stanza against R2 audio `hymn_176.m4a`–`hymn_184.m4a`, and restored official titles & lyrics for **#176–#184** in both `himnario/data/alabanzasPaginas.js` and `himnario/data/alabanzasEnglish.ts` (correcting titles for **#179**, **#181** *Los Fieles Defensores De La Fe*, **#182** *A La Lucha Soldados De Cristo*, **#183** *Cristo Busca Corazones*, and **#184** *Los Militantes De Jesús*).
  - Fixed the final stray English words in Spanish lyrics: **#86** (`Siempre active` → `Siempre activo`) and **#109** (`Party va caminando,` → `Porque va caminando,`, verified against `hymn_109.m4a`).
  - Regenerated `docs/data/hymns-data.js` and all affected `/himno/` + `/hymn/` static HTML pages.
- **Verification:** `tsc --noEmit` 0 errors, all 13 `scripts/test-*.cjs` suites passed, `node scripts/test-web-search.js` passed against all 761 hymns and estribillos, and English-word scan confirmed 0 stray English words remain. Cloudflare Pages deploy for `docs/` and marking the 3 Gmail reports as read remain pending owner confirmation.

---

## December 3, 2026 — Hymn Lyric Fixes (20 Hymns: Gmail Reports + OCR `ti`-Ligature Sweep) & iOS OTA #6

- **Branch & Commit:** `main` (`b97b6c0`, synced to `app-web-parity` and `sdk-58`).
- **Live SDK 58 `2.0.0` iOS OTA #6 (`2.0.0-sdk58-1`):** Group [`55df3a8a-6b87-4fc1-9fe4-5674e5903df3`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/55df3a8a-6b87-4fc1-9fe4-5674e5903df3) (`01a23e5c-bf9e-7eb8-abe7-2f21e67c0e0d`; supersedes OTA #5 `77c28119`; iOS only).
- **What Changed:**
  - Pulled the 3 unread Nov 29, 2026 alabanza error reports from Gmail and fixed **#82**, **#352**, and **#394** in `himnario/data/alabanzasPaginas.js`.
  - Audited all 761 hymns for standalone `do`/`dos` and dropped-`ti` PDF OCR ligature typos, fixing 17 additional hymns: **#10, #11, #19, #28, #46, #48, #55, #60, #66, #67, #69, #72, #85, #89, #90, #96, #452**.
  - Regenerated `docs/data/hymns-data.js` and all 40 corresponding `/himno/` + `/hymn/` static HTML pages via `scripts/extract-hymns.js` and `scripts/generate-hymn-pages.js`.
- **Verification:** `tsc --noEmit` 0 errors, all 13 `scripts/test-*.cjs` suites passed, and `node scripts/test-web-search.js` passed against all 761 hymns and estribillos. Cloudflare Pages deploy for `docs/` and marking the 3 Gmail reports as read left pending owner confirmation.

---

## December 2, 2026 — Server-Driven iOS App Store Update Prompt (`1.0.0`, `1.1.0`, Legacy SDK 54 `2.0.0`, Live SDK 58 `2.0.0+`)

- **Branch & Commit:** `main` (`c9fcb0b`, synced to `app-web-parity` and `sdk-58`).
- **Cloudflare Worker (`ebp-himnario-sync`):** Deployed version **`5f26cecb-de61-4fb1-8bfc-a8e10ec739db`** *(supersedes `f77d276b`)* adding public, zero-D1 `GET /app/version` (`workers/ebp-auth-sync/app-version.js` + `security.js` cache allowlist returning `Cache-Control: public, max-age=300`). Configured `ios.mode = "soft"` (**12-hour snooze** targeting `2.0.0` / `2.0.0-sdk58-1`) and `android.mode = "none"` (Android intentionally left untouched while Google Play testing continues).
- **Live SDK 58 `2.0.0` iOS OTA #5 (`2.0.0-sdk58-1`):** Group [`77c28119-33fe-41fd-930d-b632ef36b6eb`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/77c28119-33fe-41fd-930d-b632ef36b6eb) (`01a238d4-eac6-797a-b6ac-c86ebb85c7aa`; supersedes OTA #4 `f9abe76d`). Added `himnario/utils/appVersionCheck.ts`, native iOS 26 SwiftUI `himnario/components/AppUpdateSheet.tsx` (matching `WhatsNewSheet.tsx` Sacred Ink styling, cross-free SF Symbols, capsule CTA + quiet "Later"), `LanguageContext.tsx` `es`/`en` keys, `_layout.tsx` polite auto-presentation (never collides with `WhatsNewSheet`, `AuthSheet`, `MusicPlayer`, or active audio playback), and conditional "Update Available" rows in `Settings.ios.tsx` and `Settings.legacy.tsx`.
- **Legacy iOS Update Prompt OTAs (v3 — Dec 3, 2026: adds persistent Sacred Ink Home update banner + Settings update card that re-open the full update sheet even while snoozed, plus retroactive `snoozedAt` snooze cap; built from isolated detached worktrees, cleaned up after publish):**
  - **`1.1.0`** (`a076d17`): Group [`758781c8-1adf-41e3-8681-b4bfd9577390`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/758781c8-1adf-41e3-8681-b4bfd9577390) (`01a23db3-9e0b-7361-85ba-c810ab06cc6f`; supersedes `64361aa3`) — verified live on `1.1.0` TestFlight.
  - **`1.0.0`** (`d4234ff`): Group [`f1d59707-5b60-4cf2-8633-d7916c2ad476`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/f1d59707-5b60-4cf2-8633-d7916c2ad476) (`01a23db6-bfc6-7d80-a5e1-40448eb9f7be`; supersedes `bf8fc606`) — downloads on launch #1, applies on launch #2; also adds foreground `Updates.checkForUpdateAsync()` for instant future updates.
  - **`2.0.0-release-5`** (tag `v2.0.0-sdk54-legacy` `0a63612`): Group [`40a71b45-20bf-4469-b915-3e213001712f`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/40a71b45-20bf-4469-b915-3e213001712f) (`01a23db9-2e23-7764-a65f-2be0a191cc32`; supersedes `2a6b54e6`) — nudges legacy SDK 54 Build `#34` users to live SDK 58 `v2.0.0`.
- **Verification & Notes:** `tsc --noEmit` 0 errors on `main` and all 3 legacy worktrees; ESLint 0 errors / 0 warnings on all new files; all 13 `scripts/test-*.cjs` suites (including `scripts/test-app-update.cjs`) + 761 web search checks passed; live `GET /app/version` returned HTTP `200` + `Cache-Control: public, max-age=300`. Could not physically launch an installed `1.0.0`/`1.1.0` device on this Windows workstation; logic, icons, font compatibility, and Metro bundling were verified via automated tests and clean Hermes iOS exports.

---

## December 1, 2026 — `v2.0.0` (iOS Build #49, SDK 58) LIVE on App Store, `sdk-58` Fast-Forwarded to `main` & `app-web-parity`, All Agent Docs Synced

- **Store Status:** **iOS `v2.0.0` Build #49** ([`953d1c0e`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/953d1c0e-d391-45e3-a2a1-76dac2499eca), `runtimeVersion: "2.0.0-sdk58-1"`, Xcode 27 / Expo SDK 58) is **LIVE on the Apple App Store**.
- **Git & Release Hygiene:**
  - Tagged the final SDK 54 (`2.0.0-release-5`) commit `0a63612` as **`v2.0.0-sdk54-legacy`** so legacy SDK 54 stays cleanly accessible without blocking `main`.
  - Fast-forwarded **`main`** and **`app-web-parity`** to **`sdk-58`**, tagged the live App Store release as **`v2.0.0`**, and pushed all branches + tags to `origin`.
  - Synced every agent & architecture markdown file (`AGENTS.md`, `CLAUDE.md`, `README.md`, `ARCHITECTURE.md`, `EAS.md`, `guides/APP-EDITING-ANALYSIS.md`, `guides/SDK-58-UPGRADE-PLAN.md`) so Claude, Codex, and Antigravity all share the exact live SDK 58 `v2.0.0` state.
- **Cloudflare Health Check (Nov 29, 2026):** Verified live Worker `85a01e3e` (`HTTP 200`), R2 `ebp-himnario-audio` (`audio.himnarioebp.com`, `669` objects / `1.42 GB`, `verse-backgrounds/{1,2}.png` and `hymn-covers/*.png` all `HTTP 200`), and D1 `ebp-himnario-db` (`0020`, active writes). Confirmed that verse backgrounds & hymnal cover selections/favorites currently persist in local `AsyncStorage` only (candidate for future `user_data.preferences_json` cloud sync).
- **Next Steps:** Upload finished **Android `versionCode 5` AAB (`4953ac9c`)** to Google Play Console; optionally add cloud sync for verse backgrounds/covers and a server-driven update prompt for remaining SDK 54 users.

---

## November 27, 2026 — SDK 58 `v2.0.0` iOS Build #49 (`2.0.0-sdk58-1`): Localized iOS Permissions, OS Language Auto-Detection & Restored Native Look Around (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`0f6e767`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`) until store sign-off.**
- **iOS Production Build #49 (`FINISHED` & Auto-Submitted):** [`953d1c0e-d391-45e3-a2a1-76dac2499eca`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/953d1c0e-d391-45e3-a2a1-76dac2499eca) · IPA `CssLiVqmshm3uPZ90tq6a5p0ICe64s28LH6649MnYWU.ipa` · Auto-Submit [`4c4e7cb7-d2a4-4c38-bb35-445e1f59235c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/4c4e7cb7-d2a4-4c38-bb35-445e1f59235c) (uploaded to App Store Connect `6794435414`; build #48 skipped after cancelling an oversized `.git` tarball).
- **What Changed (`.easignore`, `himnario/locales/en.json`, `himnario/locales/es.json`, `himnario/app.json`, `himnario/context/LanguageContext.tsx`):**
  - Fixed App Review Guideline 4 localization rejection: added `en.lproj/InfoPlist.strings` and `es.lproj/InfoPlist.strings` via `expo.locales` + `CFBundleAllowMixedLocalizations: true` + `CFBundleLocalizations: ["en", "es"]` covering Camera, Photo Library, and Location permission descriptions.
  - Added first-launch OS language auto-detection in `LanguageContext.tsx` so new installs match the device's OS language (and therefore iOS system permission popups) while keeping hymn lyrics Spanish by default and keeping Settings manual selection.
  - Restored native **in-app Apple Look Around (`Mirar`)** and **Apple Maps driving time/distance** (`AppleLookAroundModule.swift`) and fixed `.git` exclusion in root `.easignore` (reducing EAS archive upload from `1.3 GB` to `2.8 MB`).
  - Bakes in OTA #3 (Audio-only filter & steady scroller) directly into the binary.
- **Verification:** Compiled `.ipa` unpacked and verified directly: `Payload/HimnarioElBuenPastor.app/en.lproj/InfoPlist.strings` and `es.lproj/InfoPlist.strings` both present with all 3 keys, `HAS_AppleLookAround=True`, `HAS_presentLookAround=True`, `HAS_getDrivingEstimate=True`.
- **Next Steps:** Select **Build `#49`** under version `2.0.0` in App Store Connect (`https://appstoreconnect.apple.com/apps/6794435414`) once Apple finishes processing (~5–10 min), reply to the Guideline 4 thread, and resubmit for App Review.

---

## November 26, 2026 — SDK 58 `v2.0.0` OTA #3 (`2.0.0-sdk58-1`): Audio-Only Filter & Steady Scroller Count (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`46a53c5`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Published OTAs (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"`):**
  - **iOS OTA #3 (Build `#47` & Simulator `e2993de9`):** Group [`ddbaef75-bea4-406a-ae89-a7245d94f7d0`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/ddbaef75-bea4-406a-ae89-a7245d94f7d0) · update `01a21983-4d5c-77de-a396-0b0816bdc048`.
  - **Android OTA #3 (`versionCode 5`):** Group [`60894b28-b22e-4a4d-ad68-493f71f6fb5d`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/60894b28-b22e-4a4d-ad68-493f71f6fb5d) · update `01a21984-1413-7e68-a63b-0fc7e66836d4`.
- **What Changed (`himnario/app/(tabs)/hymns.tsx`, `himnario/utils/hymnScrollerLabel.ts`, `himnario/context/LanguageContext.tsx`, `scripts/test-church-sheet.cjs`):**
  - Switched **Audio** mode in Himnos & Estribillos from "audio first, then non-audio" to strictly filtering to items with audio (`hasHymnAudio`), sorted by hymn/chorus number.
  - Simplified `getHymnScrollerLabel()` so the side-scroller pill stays steady from start to finish (`1/609 → 609/609` in Himnos, `1/48 → 48/48` in Estribillos) instead of jumping from `48` to `124` (or `609` to `636`).
  - Updated sort menu labels to `"Solo con audio"` / `"With audio only"` (compact chip remains `"Audio"`).
- **Verification:** 31/31 `scripts/test-church-sheet.cjs` passed, `tsc --noEmit` 0 errors, ESLint 0 errors, iOS & Android OTAs published cleanly.

---

## November 26, 2026 — SDK 58 `v2.0.0` OTA #2 (`2.0.0-sdk58-1`): Smart Hymns Scroller Pill Labels (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`9b1c4fd`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Published OTAs (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"`):**
  - **iOS OTA #2 (Build `#47` & Simulator `e2993de9`):** Group [`91894307-fa6f-41ec-b9d3-6b68ec759994`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/91894307-fa6f-41ec-b9d3-6b68ec759994) · update `01a218ff-d8e8-7e5c-9a22-f517552e4459`.
  - **Android OTA #2 (`versionCode 5`):** Group [`e69b2608-6400-48ea-8d9f-62a94c77c903`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/e69b2608-6400-48ea-8d9f-62a94c77c903) · update `01a21900-9dbc-7cec-a6c0-c801cc19b279`.
- **What Changed (`himnario/utils/hymnScrollerLabel.ts`, `himnario/app/(tabs)/hymns.tsx`, `scripts/test-church-sheet.cjs`):**
  - Replaced hardcoded `filtered[last].number` on the Himnos / Estribillos side-scroller pill (which displayed `.../113` in A–Z sort) with `getHymnScrollerLabel()` while keeping the slim vertical slider untouched (Índice remains the dedicated A–Z rail).
  - **Number sort:** `1/636` · **A–Z sort:** live `A/Z` (`currentLetter/lastLetter`) · **Audio First sort:** `1/609` (`1/48` in Estribillos; switches to `pos/total` below non-audio rows). Also resets scroll fraction to `0` on sort or sub-tab change.
- **Verification:** 31/31 `scripts/test-church-sheet.cjs` passed, `tsc --noEmit` 0 errors, ESLint 0 errors, iOS & Android OTAs published cleanly.
- **Follow-up Fix Committed for `v2.0.1` Native Build (`.easignore`):** Anchored `/ios/`, `/android/`, `/himnario/ios/`, and `/himnario/android/` in root `.easignore` so EAS Build stops stripping `himnario/modules/apple-look-around/ios/` (`AppleLookAroundModule.swift`). The next native iOS build (`v2.0.1`) will automatically restore in-app Apple Look Around (`Mirar`) and Apple Maps road driving time/distance.

---

## November 26, 2026 — SDK 58 `v2.0.0` iOS Build #47 (`2.0.0-sdk58-1`) + Worker `85a01e3e`: Sign in with Apple Fix (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`1123d7d`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`) until store sign-off.**
- **Cloudflare Worker (`ebp-himnario-sync`):** Version `85a01e3e-5ff8-4fa1-8b39-67b5e64c9d27` (`https://ebp-himnario-sync.himnario.workers.dev`, `/health` verified).
- **iOS Production Build #47 (`FINISHED` & Auto-Submitted):** [`21187e07-b2c1-4843-84a1-c7bd6afcf365`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/21187e07-b2c1-4843-84a1-c7bd6afcf365) · IPA `KI7fQFdIam7B5A-vpR40bWkf6x1KpL1_msuwZ01_0Ak.ipa` · Auto-Submit [`343e90b5-39ef-4ae8-80c4-af05e74c572b`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/343e90b5-39ef-4ae8-80c4-af05e74c572b) (uploaded to App Store Connect `6794435414`).
- **What Was Fixed (Resolves App Review Guideline 2.1(a) on iPad Air 11-inch / iPadOS 27.2):**
  - Fixed Sign in with Apple `invalid_oauth_nonce`: `workers/ebp-auth-sync/oauth.js` now accepts both `body.rawNonce` and `body.nonce` (case-insensitive hex SHA-256) and both `body.givenName`/`familyName` and nested `body.fullName`; `himnario/context/AuthContext.tsx` sends both forms cleanly.
  - Fixed `oauth.js` edge cases: Apple repeat sign-in without email after account deletion now marks the synthetic `.local` identity verified cleanly, and malformed cached `localData` falls back to empty sync data instead of blocking OAuth signup.
  - Mapped all Worker OAuth error codes (`invalid_oauth_nonce`, `oauth_token_expired`, `oauth_email_unverified`, `oauth_not_configured`) in `himnario/components/AuthSheet.tsx`, cleared password drafts on OAuth success, and broadened Apple cancel handling in `himnario/utils/oauthClient.ts`.
  - Bakes in all OTA #1 fixes directly on launch #1 (password eye toggle, foreground verification refresh, amber warning banner).
- **Verification:** `node --check workers/ebp-auth-sync/oauth.js`, 106/106 Node auth/OAuth/church tests passed, 761/761 `scripts/test-web-search.js` passed, `tsc --noEmit` 0 errors, ESLint 0 errors, Worker deployed & verified, Build #47 `FINISHED` & uploaded to App Store Connect.
- **Next Steps:** Select **Build `#47`** under version `2.0.0` in App Store Connect once Apple finishes processing (~5–10 min), verify Sign in with Apple once via TestFlight Build `#47`, and re-submit for App Review.

---

## November 25, 2026 — SDK 58 `v2.0.0` OTA #1 (`2.0.0-sdk58-1`) + Pages `5f5882ea` + iOS Simulator Build `e2993de9` (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`05cd1e3`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Published OTAs (`production` branch, `runtimeVersion: "2.0.0-sdk58-1"`):**
  - **iOS OTA #1 (Build `#46` & Simulator `e2993de9`):** Group [`ea2c0ce8-c4ed-4908-8043-f160b3ad2672`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/ea2c0ce8-c4ed-4908-8043-f160b3ad2672) · update `01a216b6-5934-7a97-9929-43beb4a8bd69`.
  - **Android OTA #1 (`versionCode 5`):** Group [`228a4d96-ae7c-4e28-adee-1f3fa5a783b1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/228a4d96-ae7c-4e28-adee-1f3fa5a783b1) · update `01a216b7-1b09-786b-9a79-b33897e90d89`.
- **Cloudflare Pages (`ebp-himnario` / `himnarioebp.com`):** Deployment [`5f5882ea`](https://5f5882ea.ebp-himnario.pages.dev) (`docs/_headers` adds `/account` security headers matching `/account.html`, and `docs/js/account.js` ignores harmless email-client tracking query params while preserving strict fragment token validation).
- **iOS Simulator Build:** [`e2993de9-3bf7-4401-8c34-a190b80f7c2a`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/e2993de9-3bf7-4401-8c34-a190b80f7c2a) (`ios-simulator-release`, `v2.0.0`, `2.0.0-sdk58-1`, verified on Expo Simulators `iPhone 18 Pro` session `01a21688-9529-7cf5-98b5-a57a5f5cc94f`).
- **What Changed:**
  - Fixed SwiftUI password visibility toggle erasing the password in `AuthSheetSwiftUI.tsx` by sharing persistent `@expo/ui` `useNativeState` across `<SecureField>` and `<TextField>` (plus `name`/`email` fields), and guarded `ui?.useNativeState` in `expoSwiftUI.ts`.
  - Added automatic `AppState === 'active'` email verification status refresh in `_layout.tsx` for signed-in unverified users returning from email/web verification.
  - Updated `ProfileSubPages.ios.tsx` status banner to show an amber warning icon/haptic instead of a green checkmark when verification is still pending.
- **Verification:** `node --check docs/js/account.js`, 76/76 auth/security/OAuth tests passed, `tsc --noEmit` 0 errors, ESLint 0 errors, live `/account` headers confirmed (`HTTP 200`, `no-store`, CSP, `no-referrer`), and both iOS + Android OTAs published cleanly.

---

## November 25, 2026 — SDK 58 `v2.0.0` (`2.0.0-sdk58-1`) App Store & Play Store Release Builds: iOS Build #46 & Android `versionCode 5` (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`dbe6904`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`) until store release sign-off.**
- **Store Production Builds (`version: "2.0.0"`, `runtimeVersion: "2.0.0-sdk58-1"`, `production` channel):**
  - **iOS Build #46 (`FINISHED`):** [`f5400b46-3659-4ce3-92e3-ee44b1702952`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/f5400b46-3659-4ce3-92e3-ee44b1702952) · IPA `H57rUTyt3hkT0LeynCJ9hZmyIvoiozy5P0232AVhfnw.ipa` · **Auto-Submitted & uploaded to App Store Connect** [`2676a4bc-8eaa-4e3f-a238-8f2e907aecb4`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/2676a4bc-8eaa-4e3f-a238-8f2e907aecb4).
  - **Android `versionCode 5` (`FINISHED`):** [`4953ac9c-a90c-402f-82b6-5db879d305c1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/4953ac9c-a90c-402f-82b6-5db879d305c1) · AAB `dVhmESOlFezxXKZhj0ND9PT6F71gkQHcNhL8chV5Zyg.aab`.
- **What's Baked In:** All SDK 58 native upgrades (Moonlitt-grade realistic 3D MapKit patch, Apple App Intents for Siri/Shortcuts/Spotlight, Android Daily Verse widget, Android Material 3 Compose Settings & Moderation, Universal Links / App Links / WebCredentials / Predictive Back) plus OTA #1 (Satellite default, full-contrast Dark 3D Night layer with auto-tilt, crisp `320×320` map layer thumbnails) and OTA #2 (Oyelo-aligned Member Profile & upgraded Admin Moderation with live Comments Inspector backed by Worker `bc2bb4d2`), versioned cleanly at **`2.0.0`** (`WHATS_NEW_VERSION: '2.0.0'`).
- **Next Steps:** Attach Build `#46` (`2.0.0`) to the `2.0.0` release in App Store Connect (`https://appstoreconnect.apple.com/apps/6794435414`), submit for App Review, upload Android `versionCode 5` AAB to Google Play Console, and merge `sdk-58` into `main` once approved.

---

## November 25, 2026 — SDK 58 `v2.3.0` OTA #2 (`2.3.0-sdk58-1`) + Worker `bc2bb4d2`: Oyelo Member Profile & Admin Moderation Comments Inspector (`sdk-58` branch)

- **Branch & Commits:** `sdk-58` (`4e36d86` + `58e67db`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Cloudflare Worker (`ebp-himnario-sync`):** Version `bc2bb4d2-4ff4-4e89-8c95-1f7aecf8a469` (adds admin-only `GET /mod/comments`, `POST /mod/comments/:id/restore`, `c.verse_id` on `GET /mod/reports`, and per-member `commentsCount` on `GET /mod/users`).
- **Live OTAs (`production` branch, `runtimeVersion: "2.3.0-sdk58-1"`):**
  - **iOS OTA #2 (Build `#45`):** Group [`30d09a07-46bd-4706-a6cb-828c6c8b0678`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/30d09a07-46bd-4706-a6cb-828c6c8b0678) · update `01a215d8-2cb9-7a87-a860-17532d66f2d6`.
  - **Android OTA #2 (`versionCode 4`):** Group [`cf43d1ed-b198-4f70-882b-56685c72e060`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/cf43d1ed-b198-4f70-882b-56685c72e060) · update `01a215d8-eead-7805-8947-5c94d9b8bf11`.
- **What Changed:**
  - **Oyelo-Consistent Member Profile (`himnario/app/member/[id].tsx`):** Floating Liquid Glass `<` + 2–3 icon capsule (`🔍 👁 •••`), soft scroll-under scrim, compact 1-tap `👁 As a Friend` preview pill, centered `84 pt` avatar + tight-leading centered name + localized clean location (`Riverbank, CA`), centered soft neutral pills, Oyelo `[ Primary Capsule ] [ ○ ]` action row, and native iOS 26 SwiftUI Segmented Picker (`Favorites | Friends | Church`).
  - **Upgraded Admin Moderation + Live Comments Inspector (`himnario/components/screens/ModerationScreen.{ios,android}.tsx`, `himnario/utils/modComments.ts`, `himnario/context/LanguageContext.tsx`, `workers/ebp-auth-sync/community.js`):** Calm 4-metric summary (`Pending`, `Comments`, `Accounts`, `Churches`), roomy 4-tab switcher (`Inbox | Comments | Members | Insights`), unified Inbox with Recent Comments preview, searchable/filterable Comments feed across Daily Verses & Hymns with per-member `View Comments` filtering, and 1-tap Hide / Restore.
- **Verification:** `node --check community.js`, `tsc --noEmit` 0 errors, ESLint 0 errors, 30/30 `scripts/test-church-sheet.cjs` passed, 761/761 `scripts/test-web-search.js` passed, Worker deployed (`bc2bb4d2`), and both iOS + Android OTAs published cleanly.

---

## November 25, 2026 — SDK 58 `v2.3.0` OTA #1 (`2.3.0-sdk58-1`): Moonlitt Satellite Default, Full-Contrast Dark 3D Night Layer & Crisp Map Thumbnails (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`96adf53`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live OTAs (`production` branch, `runtimeVersion: "2.3.0-sdk58-1"`):**
  - **iOS OTA #1 (Build `#45`):** Group [`3ccb8c23-ee27-4794-a871-848a712e6d49`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/3ccb8c23-ee27-4794-a871-848a712e6d49) · update `01a215ae-f8ad-7f4f-9dcf-a0a8bc05f608`.
  - **Android OTA #1 (`versionCode 4`):** Group [`698f6573-4c72-4685-8098-d4a15f6dcaa3`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/698f6573-4c72-4685-8098-d4a15f6dcaa3) · update `01a215af-b641-7742-a93b-390361e2f254`.
- **What Changed (`himnario/app/churches.tsx`, `himnario/components/churches/MapLayersPopover.tsx`, `himnario/assets/images/map-layer-*.jpg`):**
  - Made **Satellite** (`MKImageryMapConfiguration(elevationStyle: .realistic)`) the default Churches map layer on first open (bumped storage key to `@himnario_church_map_layer_v2`).
  - Fixed **Night 3D** on iOS to use `mapType="standard"` (`MKStandardMapConfiguration(elevationStyle: .realistic, emphasisStyle: .default)`) + `userInterfaceStyle="dark"` instead of washed-out `mutedStandard`, and added smooth auto-tilt to `pitch: 60°` (`altitude <= 1800m`) on selection.
  - Made floating chrome contrast (`isDarkMapChrome = mapLayer !== "standard"`, explicit `mapChromeInk` & `mapChromeAccent`) safe across both Light and Dark app themes so `Standard`, `Night 3D`, and `Satellite` are always visually distinct and legible.
  - Replaced hand-drawn vector layer preview tiles in `MapLayersPopover` with 3 bundled, cross-free `320×320` Apple-Maps-style thumbnails (`map-layer-standard.jpg`, `map-layer-night3d.jpg`, `map-layer-satellite.jpg`).
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 29/29 `scripts/test-church-sheet.cjs` passed, 761/761 `scripts/test-web-search.js` passed, iOS & Android OTAs published cleanly. Verify on TestFlight Build `#45` after force-quitting & reopening twice to pull OTA #1.

---

## November 25, 2026 — SDK 58 `v2.3.0` (`2.3.0-sdk58-1`) Native Dual Rebuild: iOS Build #45 (TestFlight) & Android `versionCode 4` (`sdk-58` branch)

- **Branch & Commits:** `sdk-58` (`a096d2c` + `f10ce96`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Native Production Builds (`runtimeVersion: "2.3.0-sdk58-1"`, `production` channel):**
  - **iOS Build #45 (`FINISHED`):** [`6fe3cb15-d41a-4d5b-8ea2-dea5188ce86c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/6fe3cb15-d41a-4d5b-8ea2-dea5188ce86c) · Auto-submitted to TestFlight [`edf2e77d-9152-4d32-a8dd-b4198b4039f8`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/edf2e77d-9152-4d32-a8dd-b4198b4039f8). *(Prior Build #44 `f1c1dce2` failed on `@Property` init order in `HymnEntity.swift`, fixed immediately in `f10ce96`.)*
  - **Android `versionCode 4` (`FINISHED`):** [`784f9b68-1dff-404a-a7f3-e38b681b8a0c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/784f9b68-1dff-404a-a7f3-e38b681b8a0c) · AAB ready for Google Play upload (`2k5pzC35EqGsL79K1X3IK_tcMiOYb29hwzmXelwy4ig.aab`).
- **What Changed:**
  - **Moonlitt-Grade Native 3D MapKit Patch (`himnario/patches/react-native-maps+1.29.11.patch`, `himnario/app/churches.tsx`):** Patched `RNMapsMapView.mm` & `AIRMap.mm` for iOS 16+ `MKImageryMapConfiguration(elevationStyle: .realistic)` (Satellite) and `MKStandardMapConfiguration(elevationStyle: .realistic)` (Standard/Night 3D), preserving `showsTraffic`, `pointOfInterestFilter`, and `handleMemoryWarning`, and removed the flat `rgba(6, 13, 24, 0.16)` satellite tint overlay.
  - **Apple App Intents — Siri, Shortcuts & Spotlight (`expo-app-intents@0.5.18`, `himnario/app-intents/*`, `himnario/utils/appIntentsSync.ts`, `himnario/components/AppIntentHandler.tsx`, `himnario/app/_layout.tsx`):** Added Swift inline module with `HymnEntity` (`IndexedEntity` Spotlight indexing on iOS 18+, `IndexedEntityQuery` on iOS 27), `OpenHymnIntent`, `ShowDailyVerseIntent`, `OpenChurchesIntent`, and bilingual `AppShortcutsProvider`, synced with all 761 hymns/choruses (favorites & recents prioritized).
  - **Android Daily Verse Home Screen Widget (`himnario/widgets/DailyVerseWidget.android.tsx`, `himnario/utils/widgetSync.android.ts`, `himnario/app.json`):** Enabled `expo-widgets` `enableAndroid: true` with a Glance/Compose Sacred Ink Daily Verse widget.
  - **Android Material 3 Expressive Compose UI (`himnario/components/screens/Settings.android.tsx`, `ModerationScreen.android.tsx`, `himnario/app/my-profile.tsx`):** Added native Jetpack Compose Settings and Admin Command Center screens with full parity to iOS.
  - **Deep Links, AutoFill & Predictive Back (`himnario/app.json`):** Added `webcredentials:himnarioebp.com` on iOS, enabled Android `predictiveBackGestureEnabled: true`, and added Android `intentFilters` for `/h/`, `/hymn/`, `/himno/`, `/member`, and `/churches`.
- **Verification & Next Steps:** All checks passed (`tsc`, ESLint, 29/29 Node tests, 761/761 search checks, dual Hermes export, Android widget layout registry dry-run, both EAS production builds `FINISHED`). Pending physical device verification on iOS TestFlight Build `#45` (3D realistic Satellite, Siri/Shortcuts/Spotlight, refreshed Universal Links AASA) and uploading Android AAB `versionCode 4` to Google Play closed testing / production before merging `sdk-58` into `main`.

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #10 (`2.2.0-sdk58-1`): Two Home Liquid Glass Circles with Razor-Thin `1.5pt` Avatar Rim (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`24249ae`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #10:** Group [`c9927961-9bfe-4bed-a263-cd38982fea32`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/c9927961-9bfe-4bed-a263-cd38982fea32) · iOS update `01a21507-1560-7ce0-8ac6-2f6f38fe5c0f`.
- **What Changed (`himnario/components/HomeHeaderActions.tsx`):**
  - Restored the two separate `46×46` Liquid Glass circles (`Search` + `Profile`) inside iOS 26 `GlassContainer` (`spacing={8}`) with the magnetic pan gesture.
  - Enlarged `UserAvatar` to `43pt` (`borderWidth={0}`) inside the `46pt` circle so the circular photo sits cleanly inside a razor-thin `1.5pt` luminous Liquid Glass rim instead of the older `4pt` dark gap, with a ringed unread badge dot on the rim.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, iOS Hermes export clean (`2,642` modules, `7.8 MB`, 129 assets).

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #9 (`2.2.0-sdk58-1`): Unified Home Header Liquid Glass Pill Capsule & Full-Bleed Circular Profile Photo (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`b1c8ec1`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #9:** Group [`a2fa380e-ae26-4580-ae91-ffad24ab084d`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/a2fa380e-ae26-4580-ae91-ffad24ab084d) · iOS update `01a21500-c8e9-7bf0-9467-03907a86976e`.
- **What Changed (`himnario/components/HomeHeaderActions.tsx`):**
  - Combined Home's top-right Search and Profile buttons into a single unified `46pt` (`borderRadius: 23`) interactive `GlassSurface` pill capsule.
  - Expanded `UserAvatar` to `size={46}` flush to the right semicircular end (`paddingRight: 0`, `borderWidth: 0`) so profile photos fill 100% edge-to-edge inside the circle with no dark ring gap; kept a subtle vertical divider when showing monogram initials or the guest icon, and added a crisp ringed unread badge on the avatar rim.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, iOS Hermes export clean (`2,642` modules, `7.8 MB`, 129 assets).

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #8 (`2.2.0-sdk58-1`) & Cloudflare Pages `e313a270`: Universal Links (`+native-intent`), Shareable Member & Church Web Pages, Homepage/App Upgrade & Updated Legal Policies (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`145565c`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live Website (Cloudflare Pages `ebp-himnario` -> `https://himnarioebp.com/`):**
  - **Deployment:** [`e313a270`](https://e313a270.ebp-himnario.pages.dev) (live-verified HTTP 200 on AASA `application/json`, `/member/?id=...`, `/churches/?id=...`, `/privacy.html`, `/terms.html`, `/app/`, and `/`).
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #8:** Group [`610c5538-1fe2-4da5-817f-58c23f835fce`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/610c5538-1fe2-4da5-817f-58c23f835fce) · iOS update `01a214f6-efc2-7b8e-a0c1-2c9991c45459`.
- **What Changed:**
  - **Universal Links & Share URLs (`himnario/utils/deepLinks.ts`, `himnario/app/+native-intent.tsx`, `himnario/app/member/[id].tsx`, `himnario/app/churches.tsx`):** Fixed member profile sharing to emit real `https://himnarioebp.com/member/?id=<id>` URLs instead of root `https://himnarioebp.com`, added Expo Router `+native-intent.tsx` deep-link normalization for member, church, hymn (`/hymn/`, `/himno/`, `/h/`), `/app`, and `notification.click` URLs, and updated the QR scanner to support `/member`, `/himno/`, and `/h/` links.
  - **AASA & Dedicated Public Web Pages (`scripts/generate-hymn-pages.js`, `docs/.well-known/apple-app-site-association`, `docs/member/index.html`, `docs/churches/index.html`, `docs/index.html`):** Upgraded AASA to modern iOS 13–27 `appIDs` + `components` covering hymns, `/member/*`, `/member?id=?*`, `/member/?id=?*`, and `/churches*`; shipped bilingual Light/Dark live public Member Profile (`/member/`) and live Verified Churches Directory (`/churches/`) web pages fetching live data from `ebp-himnario-sync` with `Open in App` deep links, Apple Smart App Banner, and store fallback, plus a `<head>` fallback redirect in `docs/index.html` for `/member/<id>` and `/churches/<id>` paths.
  - **Website UI & Legal Policies (`docs/index.html`, `docs/css/refinements.css`, `docs/app/index.html`, `docs/privacy.html`, `docs/terms.html`):** Added **Iglesias** to nav/footer and a 4th **Directorio de iglesias** card in `.home-links`; added feature pills + `"¿Ya tienes la app? Abrir ahora"` button on `/app/`; updated bilingual Privacy Policy and Terms of Service to **November 25, 2026** covering Apple/Google OAuth, R2 cloud profile photos & Google PFP recovery, iOS Daily Verse Widget (`group.com.elbuenpastor`), and shareable profile/church links + `"View as others see me"`.
- **Verification & Device Note:** `tsc --noEmit` 0 errors, ESLint 0 errors, 28/28 `scripts/test-church-sheet.cjs` passed, 761/761 `scripts/test-web-search.js` passed, live `curl` checks passed across all Pages endpoints, iOS Hermes export clean (`2,642` modules, `7.8 MB`, 129 assets). Note: Apple's AASA CDN refreshes periodically on already-installed iOS builds; if a device still opens `/member/` in Safari immediately after deploy, reinstalling TestFlight Build `#43` or waiting for Apple's CDN refresh activates Universal Links for the new routes.

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #7 (`2.2.0-sdk58-1`): iOS 26 Monochrome Member Profile, Favorites/Playlists Top-Left Titles, Full Playlist Detail Icons & Signed-In Churches Quick Access (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`05aaa7b`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #7:** Group [`f8161256-fe94-4bf5-aa92-f6c0458ccf25`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/f8161256-fe94-4bf5-aa92-f6c0458ccf25) · iOS update `01a214e5-ba3a-7e14-bc42-d37eb59d27e8`.
- **What Changed:**
  - **iOS 26 Monochrome Member Profile (`himnario/app/member/[id].tsx`):** Switched to a calm Apple system monochrome palette (`#FFFFFF`/`#000000`, neutral chips/avatars, red reserved for destructive actions), added Liquid Glass `<` circle + `[ 🔍 | 🏛️ | ↑ | ··· ]` top capsule + Liquid Glass inline search takeover, native SwiftUI segmented `As a Friend | As Public Member` preview picker, sans-serif bold `27pt` display name, monochrome capsule action buttons, and quiet muted tabular Favorites rows.
  - **Favorites & Playlists Header Titles (`himnario/components/screens/FavoritesScreen.tsx`, `himnario/context/LanguageContext.tsx`):** Pinned `My Favorites` / `Playlists` on top-left across from the glass capsule, set `Saved Hymns` / `Himnos Guardados` under the leather cover, and switched Playlists' lower heading to a slim `YOUR PLAYLISTS` / `TUS LISTAS` eyebrow.
  - **Playlist Detail Icons & Clearance (`himnario/components/screens/PlaylistDetailScreen.tsx`):** Enlarged `[ Share | ··· ]` icons to full `22pt` (`containerSize={26}`, `scale="large"`) inside `44×42` targets and added `contentInsetAdjustmentBehavior="never"` + clean cover top padding.
  - **Signed-In Churches Quick Access (`himnario/components/AuthSheetSwiftUI.tsx`, `himnario/components/AuthSheet.tsx`):** Kept **Churches (`Map`)** at the top of **Quick Access** when signed in.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, `git diff --check` clean, iOS Hermes export clean (`2,640` modules, `7.8 MB`, 129 assets).

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #6 (`2.2.0-sdk58-1`): Near Me Close-Up Above 52% Half-Sheet & Compact Minimalist Playlists Rows (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`7b4ba50`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #6:** Group [`3a83d9ba-4499-49e0-9873-d5fa0f5b6ec0`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/3a83d9ba-4499-49e0-9873-d5fa0f5b6ec0) · iOS update `01a214d5-0d1b-7c2d-aad3-4a5b3e105f7f`.
- **What Changed:**
  - **Near Me & Church Close-Up Framing (`himnario/app/churches.tsx`):** Capped `sheetHalf` at `52%` of screen height so tall church detail cards don't auto-expand near full-screen; replaced `requestNearMe`'s `fitToCoordinates` with shared `animateChurchFocus` (`0.0024` delta / `340m` 3D altitude, delayed `140ms` for `mapPadding.bottom`) so **Near Me**, pin taps, and church header swipes all center an enlarged view of the church cleanly above the half-sheet grabber.
  - **Compact Minimalist Playlists Rows (`himnario/components/screens/FavoritesScreen.tsx`):** Switched Playlists from giant 2-column cards to sleek compact Apple Music horizontal rows (`54×54` tinted album artwork + title/count + subtle chevron + inset hairlines + matching compact `+ New Playlist` row), preserving `<Link.AppleZoom>` and `<Link.Menu>`.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 27/27 `scripts/test-church-sheet.cjs` passed, `git diff --check` clean, iOS Hermes export clean (`2,640` modules, `7.8 MB`, 129 assets).

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #5 (`2.2.0-sdk58-1`): Playlists AppleZoom Card Fix, Moonlitt Map Shade/Scrim Fix, Bottom-Left 3D Placement & 3-Icon Chromatic Swipe Bubble (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`09afd72`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #5:** Group [`5133811c-3b8c-4f40-9b22-fd9d101e6ee1`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/5133811c-3b8c-4f40-9b22-fd9d101e6ee1) · iOS update `01a214c1-03d9-7fca-bf27-4c697fc25c50`.
- **What Changed:**
  - **Playlists Cover Card Fix (`himnario/components/screens/FavoritesScreen.tsx`):** Fixed production Radix `<Slot>` array/function style stripping inside `<Link.AppleZoom>` and `<Link.Trigger>` so playlist cover cards render clipped cleanly at `gridColumnWidth × gridColumnWidth` aligned with **New Playlist**.
  - **Moonlitt Satellite Shade, Uniform Smoked Glass & Top Scrim (`himnario/app/churches.tsx`):** Switched Satellite to pure `satelliteFlyover` with a subtle twilight overlay (`rgba(6, 13, 24, 0.16)`) and Night 3D to `mutedStandard` dark on iOS; updated `topStatusScrim` to track `isDarkMapChrome` with tight status-bar-only height plus dynamic white `<Stack.Screen statusBarStyle>` / focused `<StatusBar>` on dark maps; removed `<GlassGroup>` around the top search row and bottom-left controls so all pills render uniform dark smoked glass.
  - **Bottom-Left `3D` Placement & 3-Icon Native Swipe Bubble (`himnario/components/DetentSheet.tsx`, `himnario/app/churches.tsx`):** Added animated `accessoryFloor` to `DetentSheet` so `3D`/compass rests cleanly above `Maps Legal` (or `MiniPlayer`) when collapsed and tracks above the sheet when open; restored native SwiftUI `Picker` (`pickerStyle("segmented")`, `controlSize("large")`, `170×44`, interactive capsule `glassEffect`) with larger `22pt` SF Symbols (`map.fill | list.bullet | square.3.layers.3d.top.filled`) and bumped map toolbar icon sizes (`21pt` Back/QR/`+`/Compass, `18pt` Search, `16pt` Near Me, `15pt` bold `3D`/`2D`).
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, 27/27 `scripts/test-church-sheet.cjs` passed, `git diff --check` clean, iOS Hermes export clean (`2,640` modules, `7.8 MB`, 129 assets).

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #4 (`2.2.0-sdk58-1`): Threads Profile, View As, Moonlitt Map Layers & 2D/3D, Apple Music Favorites/Playlists, Google PFP Recovery & Native SwiftUI Admin Command Center (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`18aab5b`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live Cloudflare Backend:**
  - **D1 (`ebp-himnario-db`):** `0020_google_avatar_recovery.sql` applied remotely (`google_avatar_url` + `avatar_removed_at` on `users`; bookmark `00000200-00000006-0000512e-4ddd97c0d14b68c78b9e97ccfec6ecb7`).
  - **Worker (`ebp-himnario-sync`):** Deployed version `16659432-0df0-45d8-b574-14ababd23d1f` (verified live `/health` `200 OK`).
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #4:** Group [`99c63884-038f-496a-bb56-c8a08e7aa0f7`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/99c63884-038f-496a-bb56-c8a08e7aa0f7) · iOS update `01a214a0-a5d1-7f29-b8f3-610b1e1e5a6d`.
- **What Changed:**
  - **Threads-Style Member Profile & `"View As Others See Me"` (`himnario/app/member/[id].tsx`, `himnario/app/my-profile.tsx`, `himnario/components/screens/MyProfileOverview.ios.tsx`):** Rebuilt member profiles on an open Sacred Ink canvas with minimal top bar (`Back`, inline live `Search`, `Church`, `Share`, native SwiftUI `···` menu with Admin moderation shortcuts), `68pt` avatar + lightbox + Obispo seal, `Ministry` / `Coro` / `Church` pills, overlapping mini-avatars + counts, dual action buttons (with Share Playlist modal), full-width underline tabs (`Favorites | Friends | Church`), and live `"View as others see me"` (`As a Friend` | `As Public Member`) preview in `Mi Perfil`.
  - **Moonlitt-Inspired Churches Map & Polish (`himnario/app/churches.tsx`, `himnario/components/churches/MapLayersPopover.tsx`, `himnario/components/churches/ChurchDetailActionBar.tsx`, `himnario/components/DetentSheet.tsx`, `himnario/components/screens/ProfileSubPages.ios.tsx`):** Unified `44pt` true iOS 26 Liquid Glass 3-icon capsule (`Map | List | Layers`) with dark-map-adaptive chrome, floating Moonlitt-style `MapLayersPopover` (`Standard` · `Night 3D` · `Satellite` visual tiles + circular `✓` close + `AsyncStorage` persistence), bottom-left circular Liquid Glass `2D`/`3D` pill (auto-zooming smoothly so 3D buildings appear immediately, plus auto-appearing North compass reset pill) anchored via `DetentSheet` `accessoryLeft`, SF Symbols on `ChurchDetailActionBar`'s `More` SwiftUI `<Menu>`, overlapping member avatars on `Members at this church`, Title Case `Profile Details`, `17pt` icons, and singular/plural `1 playlist` grammar.
  - **Google PFP Recovery (`workers/ebp-auth-sync/migrations/0020_google_avatar_recovery.sql`, `oauth.js`, `index.js`, `community.js`, `himnario/utils/avatarUpload.ts`, `himnario/utils/useAvatarPicker.ts`, `himnario/context/AuthContext.tsx`, `himnario/components/screens/ProfileSubPages.ios.tsx`):** Saves Google OIDC `picture` (`google_avatar_url`) and tracks manual removals (`avatar_removed_at`) so re-login respects removals while enabling 1-tap `POST /auth/avatar/restore-google` (with `410 google_avatar_expired` handling) in Profile Details and the avatar action menu.
  - **Native SwiftUI Admin Command Center (`himnario/components/screens/ModerationScreen.ios.tsx`, `ModerationScreen.tsx`, `workers/ebp-auth-sync/community.js`, `himnario/utils/communityApi.ts`):** Added `GET /mod/overview`, upgraded `GET /mod/users` (`q` + `recent` / `pending_obispo` / `suspended` / `all`), `POST /mod/users/:id/verify-email`, and `POST /mod/users/:id/clear-avatar`, driving a native SwiftUI `<Form>` Admin console with pull-to-refresh, 4-tile live KPI strip, 5 tabs (Reports, Churches, Members, Choirs, Live Analytics & Hymn Reactions), `SwipeActions`, `ContentUnavailableView`, and 1-tap member actions.
  - **Apple Music iOS 26 Favorites & Playlists (`himnario/components/screens/FavoritesScreen.tsx`, `himnario/components/screens/PlaylistDetailScreen.tsx`, `himnario/components/AnimatedEqualizer.tsx`, `himnario/components/TrackEllipsisMenu.tsx`):** Fixed status-bar title overlap with pinned floating Liquid Glass top bar, atmospheric burgundy/parchment top cover wash, compact `156×156` parallax hero cover synced to `hymnCoversStore`, 3-button `Shuffle | ▶ Play | +` cluster, open borderless tracklist with wider crisp non-italic sans-serif titles (tap title = lyrics, tap number/equalizer = audio), `AnimatedEqualizer` 3-bar animation, single trailing SwiftUI `···` menu (`TrackEllipsisMenu`), 2-column visual Playlists grid, editorial footer, and matching `PlaylistDetailScreen` upgrade.
- **Verification & Pending Device Checks:** `tsc --noEmit` 0 errors, ESLint 0 errors, 199/199 Node tests passed (extended `scripts/test-oauth-security.cjs` covering Google PFP recovery, `410`, `/mod/overview`, `/mod/users` filters, `verify-email`, `clear-avatar`), `test-web-search.js` (761 items) passed, iOS Hermes export clean (`2,640` modules, `7.8 MB`). Physical iPhone TestFlight verification pending on: Threads member profile + `View As`, Moonlitt 3-icon capsule + Layers popover + bottom-left `2D`/`3D` & compass, Apple Music Favorites + Playlists + Playlist Detail (Light & Dark Mode), Google PFP remove & restore, and SwiftUI Admin Command Center.

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #3 (`2.2.0-sdk58-1`): Church Sheets, Mi iglesia, Amistades & Notificaciones UX Simplification (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`4c09d5a`, pushed to `origin/sdk-58`).
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #3:** Group [`a0b1a54b-f50f-4b20-b5f6-04f8fd7be41f`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/a0b1a54b-f50f-4b20-b5f6-04f8fd7be41f) · iOS update `01a21455-d535-71f7-b788-f95e3038c9b9`.
- **What Changed:**
  - **Church Detail & Submit Sheets (`himnario/components/churches/ChurchDetailActionBar.tsx`, `himnario/app/churches.tsx`, `himnario/utils/churchSchedule.ts`):** Kept the owner's preferred Liquid Glass sheet backdrops intact; replaced the clipped 2-row action buttons (`Mirar alrededo`, `Código Q`, green-on-green `Tu iglesia`) with a full-width primary `Cómo llegar · <time>` pill + 4 equal icon-over-label Liquid Glass tiles (`Mirar`, `Tu iglesia`/`Mi iglesia`, `QR`, `Más` native menu with Copy Address, Share, Admin Edit/Delete); added live `Hoy` / `Próximo` service pill; fixed `"1 miembros visibles"` singular/plural grammar; gave bottom safe-area breathing room; shortened Add/Edit Church sheet titles (`Nueva iglesia`/`Editar iglesia`/`Revisar iglesia`), removed duplicate bottom `Verificar y publicar` button, and tucked the cloud photo URL input behind a glass-matched `Enlace` toggle.
  - **Mi iglesia (`himnario/components/screens/ProfileSubPages.ios.tsx`):** Collapsed redundant manual location fields behind native SwiftUI `DisclosureGroup` when linked to a verified church, unified all 3 church-visibility toggles under `VISIBILIDAD` with immediate auto-save, and hid the bottom `Guardar` button unless manual fields are edited.
  - **Native SwiftUI Amistades & Notificaciones (`himnario/components/screens/FriendsScreen.ios.tsx`, `NotificationsScreen.ios.tsx`, `himnario/app/my-profile.tsx`, `FriendsPanel.tsx`, `NotificationsPanel.tsx`, `LanguageContext.tsx`):** Ported both screens on iOS to native SwiftUI `<Form>` with `ContentUnavailableView` and `SwipeActions`, moved Privacy (4 toggles + note) and Notification Preferences (push status + 3 toggles) behind top-right `shield` / `slider.horizontal.3` buttons opening native Liquid Glass `<BottomSheet>`s, removed the redundant green push-enabled status banner, and aligned Spanish notification copy to `Amistades`.
- **Verification & Pending Device Checks:** `tsc --noEmit` 0 errors, ESLint 0 errors, 199/199 Node tests passed (`scripts/test-church-sheet.cjs` extended with `getNextServiceSummary`), `test-web-search.js` (761 items) passed, iOS Hermes export clean (`2,636` modules, `7.7 MB`). Physical iPhone TestFlight verification pending on all 5 updated screens.

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #2 (`2.2.0-sdk58-1`): Longer Hymns Number Scroller & Índice A–Z Glass Carousel (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`33c52e0`, pushed to `origin/sdk-58`).
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #2:** Group [`89a7a35a-6b93-4135-a00e-9ea6f051e8d5`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/89a7a35a-6b93-4135-a00e-9ea6f051e8d5) · iOS update `01a21436-6714-7182-8815-78be6b846d48`.
- **What Changed (`himnario/app/(tabs)/hymns.tsx`):** Lengthened both the **Himnos/Estribillos vertical number scroller** (`top: 58`, dynamic `bottomNavClearance` + active MiniPlayer offset, slimmer `right: 2`/`width: 54` alignment, automatic track re-measurement) and the **Índice A–Z glass carousel** (`scrubberTopClearance = 54`, `Math.min(580, scrubberAvailableHeight)`, `11pt` letters) so both extend cleanly across the full safe vertical zone without overlapping filter chips, `[Himnos | Estribillos | Coritos]` pills, the floating tab bar, or the MiniPlayer.
- **Verification:** `tsc --noEmit` 0 errors, ESLint 0 errors, `test-web-search.js` (761 items) passed, `git diff --check` clean, iOS Hermes export clean (`7.6 MB`).

---

## November 25, 2026 — SDK 58 iOS Build #43 OTA #1 (`2.2.0-sdk58-1`): Official Sign in with Apple & 4-Color Google Buttons + Cloud-Synced Profile Photos (`sdk-58` branch)

- **Branch & Commit:** `sdk-58` (`8af1ad4`, pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Live Cloudflare Backend:**
  - **D1 (`ebp-himnario-db`):** `0019_user_avatars.sql` applied remotely (`ALTER TABLE users ADD COLUMN avatar_url TEXT`).
  - **Worker (`ebp-himnario-sync`):** Deployed version `d5f8cd5b-aefe-43de-b75a-40a3141180c5` (verified live `/health` `200`, unauthenticated `DELETE /auth/avatar` `401`).
- **Live iOS OTA (`production` branch, `runtimeVersion: "2.2.0-sdk58-1"`, Build `#43` only):**
  - **OTA #1:** Group [`8aa629c1-508d-4b9c-98f3-b8aee0ce5f4c`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/8aa629c1-508d-4b9c-98f3-b8aee0ce5f4c) · iOS update `01a2142a-6f24-7c00-a4d2-7cc9b1f2afd5`.
- **What Changed:**
  - **Social-First Official OAuth Buttons (`himnario/components/OAuthButtonsStack.tsx`, `AuthSheetSwiftUI.tsx`, `AuthSheet.tsx`):** Moved Apple & Google sign-in to the top of the login sheet directly below `Iniciar sesión | Crear cuenta` (hosted via `@expo/ui/swift-ui` `<RNHostView matchContents={{ vertical: true }}>` on iOS 26 and shared in RN fallback), with Apple HIG dark/light contrast, official 4-color Google "G" SVG (`#4285F4`/`#34A853`/`#FBBC05`/`#EA4335`), zero trailing chevrons, and a clean `o con tu correo` / `or with email` divider.
  - **Cloud-Synced Profile Photos (`workers/ebp-auth-sync/oauth.js`, `community.js`, `index.js`, `himnario/components/UserAvatar.tsx`, `utils/avatarUpload.ts`, `utils/useAvatarPicker.ts`, `context/AuthContext.tsx`):** Automatic Google OIDC `picture` import mirrored into Cloudflare R2 (`avatars/<userId>/<uuid>.<ext>`, SSRF-guarded `*.googleusercontent.com`, magic-byte validated, never overwrites existing custom avatar); `POST /auth/avatar` & `DELETE /auth/avatar` (`<= 512 KB`, R2 cleanup on overwrite/remove/account-delete); 1-tap camera/library square-crop picker in **Mi Perfil** (`MyProfileOverview.ios.tsx`, `ProfileSubPages.ios.tsx`, `app/my-profile.tsx`); circular `<UserAvatar>` rendered across `HomeHeaderActions.tsx` (top-right Liquid Glass circle), Account sheet, Settings (`Settings.ios.tsx`, `Settings.legacy.tsx`), `app/member/[id].tsx`, `FriendsPanel.tsx`, `VerseDiscussionSheet.tsx`, and `app/churches.tsx`.
- **Verification & Pending Device Checks:** `tsc --noEmit` 0 errors, ESLint 0 errors, 198/198 Node tests passed (`scripts/test-oauth-security.cjs` extended for Google PFP R2 import, SSRF allowlist, `/auth/avatar` upload/delete, and account-delete R2 cleanup) + `test-web-search.js` (761 items), iOS Hermes export clean (`2,633` modules, `7.6 MB`). Pending on-device TestFlight Build `#43` check: verify official Apple & 4-color Google buttons in Light & Dark Mode, Google login PFP auto-import, and 1-tap photo upload/removal in **Mi Perfil** updating the Home header circle and community views.

---

## November 25, 2026 — SDK 58 iOS Build #43 (`2.2.0` / `2.2.0-sdk58-1`) Upgrade Suite & Live Cloudflare OAuth Backend (`sdk-58` branch)

### Handoff for continuing on another desktop

- **Branch & Latest Commit:** Start on `sdk-58` (`git fetch origin && git checkout sdk-58 && git pull --ff-only`). Feature code is `36f86af`, `.easignore` updates are `f650c50` & `f0e9260` (all pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Native Build Queued for TestFlight:** iOS `production` **Build `#43` (`2.2.0 (43)`, runtime `2.2.0-sdk58-1`)** — EAS Build [`6790dff2-42cc-40fa-a7d4-9e5e99d88894`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/6790dff2-42cc-40fa-a7d4-9e5e99d88894), auto-submit scheduled ([`c72875c8-fbb0-41a8-9dc8-607c04fe0b20`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/submissions/c72875c8-fbb0-41a8-9dc8-607c04fe0b20); never run manual `eas submit`). Targets provisioned on Apple Developer Portal & EAS: `com.elbuenpastor` (Profile `ZM5HK4A7JT` — `App Groups` `group.com.elbuenpastor` + `Sign In with Apple`) and `com.elbuenpastor.ExpoWidgetsTarget` (Profile `Z3WL2VAXMT` — `App Groups`). Previous Build `#39` (`85ea3bf4`, `2.1.0-sdk58-2`, OTA `#14` `46c740a8`) will not receive `2.2.0-sdk58-1` OTAs.
- **Live Cloudflare Backend:** D1 `ebp-himnario-db` migrated with `0018_oauth_identities.sql` (`num_tables: 22`); Worker `ebp-himnario-sync` deployed as version `046972c7-11e0-4d1f-8802-a678c13376c7` (`APPLE_CLIENT_IDS=com.elbuenpastor`, `GOOGLE_CLIENT_IDS=242867050819-vgirqp4m77rrthvhis46kbiajmcg9qce.apps.googleusercontent.com`; verified live `/health` `200` and `/auth/oauth/google` invalid-token rejection `401`).
- **What Changed:** Native pull-down Sort Menus (`ListSortMenu.tsx` on Hymns, Churches, Playlist Detail), one-time bilingual `WhatsNewSheet` + SwiftUI `numericText` transitions, Sign in with Apple + Google OAuth (Worker RS256 JWKS + native client PKCE), `expo-widgets` "Versículo del Día" widget (`systemSmall`, `systemMedium`, `systemLarge`, `accessoryRectangular` + 7-day midnight timeline sync + `withWidgetContainerBackground.js`), Sanctuary `expo-brightness` slider with auto-restore, `pressto` + `react-native-keyboard-controller` + `sonner-native` toasts, `expo-store-review`, iPad/tablet clearance & width polish, and root `.easignore`.
- **Verification & Pending Device Checks:** `tsc --noEmit` (0 errors), ESLint (0 errors), 13/13 Node test suites (including new `scripts/test-oauth-security.cjs`), `expo config --type introspect` clean, iOS Hermes export (`2,629` modules, `8.8 MB`). Once Build `#43` lands on TestFlight, verify on physical **iPhone + iPad**: Sign in with Apple, Google OAuth (add test Gmail in Google Auth Platform → Audience → Test users), Home/Lock Screen `Versículo del Día` widgets (`Small`/`Medium`/`Large`/Lock Screen), Sanctuary brightness slider auto-restore, `WhatsNewSheet`, pull-down Sort Menus, `numericText` animations, and `sonner-native` toasts. Matching Android `2.2.0-sdk58-1` native rebuild also remains before merging `sdk-58` → `main`.

---

## November 24–25, 2026 — Expo SDK 58 / iOS 26 Native Liquid Glass Polish & TestFlight Build #39 (`sdk-58` branch)

### Handoff for continuing on another desktop

- **Branch & Latest Commit:** Start on `sdk-58` (`git fetch origin && git checkout sdk-58 && git pull --ff-only`). Latest code commit is `4c72b92` (pushed to `origin/sdk-58`). **`main` and `app-web-parity` remain untouched on Expo SDK 54 (`2.0.0-release-5`, Build `#34`).**
- **Native Build Live on TestFlight:** iOS `production` **Build `#39` (`2.1.0 (39)`, runtime `2.1.0-sdk58-2`)** — EAS Build [`85ea3bf4-1464-450a-8ac3-a4214dc4902a`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/builds/85ea3bf4-1464-450a-8ac3-a4214dc4902a), auto-submitted (`2ff03642-7c40-4f72-84fc-fa202635d082`; never run manual `eas submit`). Built on `macos-tahoe-26.6-xcode-27.1-sdk-58` (Xcode 27.1). Adds `@expo/ui@~58.0.29` (SwiftUI bridge) and keeps all 3 active patches (`@react-native-menu+menu+2.0.0.patch`, `react-native+0.88.1.patch`, `react-native-track-player+4.1.2.patch`). Reusable `ios-simulator` dev-client build: `ab730373-e05a-40aa-ad4e-71b99553354b`.
- **Latest Live iOS OTA (`production` branch, `runtimeVersion: "2.1.0-sdk58-2"`, Build `#39` only):**
  - **OTA #14 (current live):** Group [`46c740a8-0a35-4dce-aff3-3b68b738c173`](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/46c740a8-0a35-4dce-aff3-3b68b738c173) · iOS update `01a2139b-1031-7f93-ab32-716ad95d0577` (commit `4c72b92`) — Fixed Índice left pill clipping and made `[Himnos] [Estribillos] [Coritos]` smoothly horizontal-swipeable (`hymns.tsx`), and aligned `AuthSheetSwiftUI.tsx` to Oyelo's exact `GenerationReviewView.swift`: dead-center `principal` title, soft neutral opaque card polarity (`#E9E9EE` Light / `#262629` Dark), opaque mode-switcher card without muddy dark bleed-through or excess gap, compact Oyelo-style grouped action row card fitting cleanly in `.medium` detent, and calm monochrome `Cancelar`/`Cerrar`. Physical iPhone TestFlight verification pending.
  - **Earlier SDK 58 OTAs (superseded by `#14`, full details in [EAS.md](../EAS.md)):**
    - OTA `#13` `5e9bcc8f` (`ac194b9`): Centered Índice A–Z glass carousel, Coritos Índice pill (`27–124`), Settings large-to-blur title (`useScrollGeometryChange`), opaque AuthSheet cards, native Share sheet header, and permanently mounted SwiftUI `<Host><BottomSheet>` fixing Profile reopen white-screen.
    - OTA `#12` `25ad0eb7` (`e56cced`): Account card tap fix inside SwiftUI `<BottomSheet>`, tight Oyelo top alignment, and major iOS 26 native SwiftUI Profile/Ministry/Choir/Church/Friends/Notifications/Admin Moderation overhaul.
    - OTA `#11` `3ec1e78f` (`f4d687c`): Oyelo native SwiftUI `<BottomSheet>` translucent Light-Mode glass, Sign-In UI redesign, Settings compact soft blur & larger preview title, and scrolling Índice pills.
    - OTA `#10` `8a06a50a` (`8f59624`): Native SwiftUI chromatic Liquid Glass `map.fill | list.bullet` segmented picker on Maps (`app/churches.tsx`).
    - OTA `#9` `47062829` (`7990c2f`): Maps Liquid Glass swipe bubble + icons, classic printed-hymnal Índice + leveled pills, Apple Music nested Favorites tab `<Stack>` + `EBP_HYMN_COVER.png` playlist artwork, Sacred Ink Light/Dark palette alignment, and Option A Apple Books split Liquid Glass Hymn Reader bar.
    - OTA `#8` `03f8b07c` (`b1067b6`): Fixed production Radix `<Slot>` array-style row collapse in `HymnRowLink.tsx` & `favorites.tsx`, single-tap `×` close, flush `TextSizeSheet` & `< N`/`N >`, Oyelo SwiftUI `/auth-sheet`, and Maps Liquid Glass pop-ups.
    - OTA `#7` `374dd6a9` (`006b8e7`): `HymnRowLink` `<Link.Preview />` + `<Link.Menu>` and Playlist `Link.AppleZoom`.
    - OTA `#6` `77864022` (`1ec5ffe`): Native iOS 26 Liquid Glass `formSheet` route (`app/auth-sheet.tsx`) for the entire Auth & Account sheet with `Stack.Toolbar` Liquid Glass pills and Sacred Ink burgundy prominent circular CTA.
    - OTA `#5` `4ecb18c5` (`5a90281`): Disabled tab bar 4 → 1 collapse (`minimizeBehavior="never"`), restored classic underline sub-tabs on `hymns.tsx`, restored floating `TextSizeSheet` popover, restored translucent Liquid Glass + floating `SheetGrabber` on Churches `DetentSheet`, merged Favorites header icons into one connected Liquid Glass capsule with Search on far left, restored custom sliding pill with count badges in `LiquidGlassSegmented.tsx`, and redesigned Settings 5-star card in Sacred Ink burgundy.
    - OTA `#4` `4df30934` (`aff8654`): Sacred Ink theme tint on Settings Dark Mode `<Toggle>` (`#525252` in Dark Mode, `#6e1619` in Light Mode).
    - OTA `#3` `6b1a8c22` (`8402ec7`): Restored original Hymn Reader top bar & prev/next controls, original Hymns search bar, and original non-glass buttons on MusicPlayer/MiniPlayer/Projector/Churches sheets; switched Settings Appearance dropdown to native iOS `<Toggle>` switch.
    - OTA `#2` `85d0b1c5` (`2dd989c`): Upgraded `GlassSurface` + exported `GlassGroup` (`UIGlassContainerEffect`) for `expo-glass-effect@58` (`sanitizeNativeGlassStyle`, `borderCurve: 'continuous'`, `tintColor`, removed SDK 54 focus/AppState remount hacks).
    - OTA `#1` `55086d4d` (`cffa278`): Fixed Fabric invisible church map pins, Churches top scrim & frosted `DetentSheet`, Settings large-title scroll collapse & `NativeTabs` scroll minimization, Light-Mode status bar visibility, and restored classic iOS warm-gold 5-star rating card.

### Summary of everything changed on `sdk-58`

1. **Expo SDK 54 → 58 Upgrade (commits `828176e`..`8873fea`):**
   - Upgraded stepwise through SDK 55/56/57/58 (`expo@^58.0.26`, React Native `0.88.1`, React `19.3.0`, Reanimated `4.7.1`, Gesture Handler `~3.3.0`, `react-native-screens@~4.30.1`, `expo-router/native-tabs` stable, UIKit `SceneDelegate` lifecycle).
   - Removed unused `sharp` devDependency (`922407d`), patched `@react-native-menu/menu` `#import "RCTBridge.h"` for RN 0.88 (`825db8d`), regenerated `react-native+0.88.1.patch`, retired `react-native-screens+4.16.0.patch`.
2. **iOS 26 Native SwiftUI (`@expo/ui`) Settings, Profile, Segmented Pickers & `formSheet`s (`143b1d3`, `cffa278`, `8402ec7`, `aff8654`):**
   - Added Android/Web/Node-safe loader `himnario/utils/expoSwiftUI.ts` (`getExpoSwiftUI`, `isIOSLiquidGlassAvailable`).
   - Built native SwiftUI Settings (`himnario/components/screens/Settings.ios.tsx`, `app/(tabs)/settings/_layout.tsx` & `index.tsx`; Android/Web keep `Settings.legacy.tsx`): direct `<Host><Form>` root so UIKit binds large-title collapse and `NativeTabs` `minimizeBehavior="onScrollDown"`, native `<Toggle>` for Dark Mode with Sacred Ink theme tint (`#525252` dark / `#6e1619` light), live serif hymn font preview + native `Slider`, inline `Picker`s for App & Hymn Languages, offline audio status/download/delete, interactive warm-gold 5-star rating card (4–5 stars → App Store review; 1–3 stars → feedback), Share & About links, and centered signature footer.
   - Built native SwiftUI Profile overview (`himnario/components/screens/MyProfileOverview.ios.tsx` + transparent large-title stack in `app/my-profile.tsx` & `app/_layout.tsx`).
   - Adopted native SwiftUI `Picker(.segmented)` in `LiquidGlassSegmented.tsx` across `hymns.tsx`, `favorites.tsx`, `churches.tsx`, `AuthSheet.tsx`, `AppShareSheet.tsx`, `FriendsPanel.tsx`, `member/[id].tsx`.
   - Added translucent iOS 26 Liquid Glass `formSheet` routes `app/text-size-sheet.tsx` and `app/about-sheet.tsx`.
   - Fixed Light-Mode status bar contrast (`statusBarStyle` on root, settings, and hymn `<Stack>` `screenOptions`).
3. **Churches Map Pins & UI Fixes (`cffa278`, `2dd989c`, `8402ec7`):**
   - Replaced `<Marker image={...}>` (invisible under RN `0.88.1` Bridgeless Fabric) with `<ChurchPinMarker>` explicit-sized child `<Image>` (`app/churches.tsx`), added initial camera framing for nearest church + user dot, top status-bar scrim, frosted `DetentSheet` backing, inside grabber (`components/DetentSheet.tsx`), half-sheet default for `<= 3` churches, and `LiquidGlassSegmented` for `Mapa | Lista`.
4. **SDK 58 `expo-glass-effect@58` Upgrade on Existing Liquid Glass Surfaces (`2dd989c`, `8402ec7`):**
   - Upgraded `components/GlassSurface.tsx` (removed SDK 54 `AppState`/focus forced-remount `key` hack, added `sanitizeNativeGlassStyle()` to strip `overflow: 'hidden'` / synthetic borders / opaque backgrounds on iOS 26+ while enforcing `borderCurve: 'continuous'`, forwarded `tintColor`, exported `GlassGroup` wrapping `GlassContainer`).
   - Upgraded existing Liquid Glass controls in `HomeHeaderActions.tsx`, `favorites.tsx` (unified on `GlassGroup` + `GlassSurface` without forced remount keys), `churches.tsx` top bar (`GlassGroup`), `hymns.tsx` existing glass chips/scrubber, `VerseDiscussionSheet.tsx` (`GlassGroup`), `VerseCard.tsx`, `ActionToast.tsx`, and `LiquidGlassSegmented.tsx`.

### Owner UI Preferences Locked In During Testing (Do Not Regress)

- **Only keep Liquid Glass on controls that were already Liquid Glass** (Home header `🔍`/`ID`, Favorites top capsules & search takeover, Churches top map bar, existing chips/scrubber, sheet close circles, MiniPlayer, VerseCard/Discussion).
- **Keep original Hymn Reader (`app/hymn/[id].tsx`)** top bar (no glass circles squeezing `"Himnario..."`), original bottom `< N` / `N >` prev/next pills, and original floating pill; **keep original Hymns search bar (`app/(tabs)/hymns.tsx`)**; **keep original non-glass buttons** on `MusicPlayer.tsx`, `ProjectorModal.tsx`, and Churches sheet `✕` / photo viewer / QR overlays.
- **Settings Dark Mode:** Keep as a native SwiftUI `<Toggle>` switch (not a 3-choice dropdown) tinted with Sacred Ink theme colors (`isDarkMode ? theme.surfaceVariants.containerHighest : theme.primary`). Keep the classic warm-gold 5-star rating card in Settings.

### Verification & Remaining Work Before Merging `sdk-58` → `main`

- **Verified automated:** `npx tsc --noEmit` (0 errors), all 11 `scripts/test-*.cjs` suites (196/196) + `test-web-search.js` (761 items), `git diff --check` (0), `npx expo lint` (0 errors), iOS & Android Hermes exports clean.
- **Verified on owner's iPhone (TestFlight Build `#39`):** Settings large-title collapse, `NativeTabs` scroll minimization, Dark Mode switch layout, existing Liquid Glass Home header circles.
- **Still pending:**
  1. Final iPhone check on OTA `4df30934` (Dark Mode switch tint `#525252`/`#6e1619`, restored Hymn Reader & Hymns search bar, Churches pins & Look Around, audio playback & lock-screen controls, QR/photo upload, account sync & Friends).
  2. Matching **Android native rebuild** on `2.1.0-sdk58-2` (Android is still on `2.0.0-securestore-1`).
  3. Merging `sdk-58` into `main` & `app-web-parity` once TestFlight sign-off is complete.

---

## November 24, 2026 — Swipe-down Home doctrine sheet & editorial cards (released)

- **Source:** commit `b3581eb` (pushed to `app-web-parity` and `main`).
- **iOS OTA (`production`, runtime `2.0.0-release-5`):** group [3a5900b7-2500-454a-94a1-f4b5dffd1c8f](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/3a5900b7-2500-454a-94a1-f4b5dffd1c8f), iOS update `01a20ede-44ad-7b54-af63-cbfd1fdf7d81`.
- **What changed (`himnario/app/(tabs)/home.tsx`):** Replaced the static Church Motto modal with a Reanimated + Gesture Handler swipe-down sheet (`buildSheetBackdropGesture` + `buildSheetPanGesture` on backdrop, floating grabber, and sticky header), redesigned the layout with a sticky Liquid Glass `X` header, left-accented Scripture callout card, and 4 icon-badged editorial cards (`Nombre`, `Lema`, `Fundamento`, `Finalidad` — zero crosses), plus English title localization for Recently Viewed hymns on Home.
- **Verification:** `tsc --noEmit` 0 errors, `expo lint` 0 errors (0 warnings in `home.tsx`), `git diff --check` clean, iOS Hermes export clean. Physical iOS device swipe check pending.

## November 24, 2026 — Profile navigation and sign-out (released)

Source `8ed9f84`. iOS production OTA group [7c22b4d8-75cd-4d1c-9cb0-0ff211130233](https://expo.dev/accounts/isaacduran/projects/ElBuenPastorHimnario/updates/7c22b4d8-75cd-4d1c-9cb0-0ff211130233), iOS update `01a20ed7-e20b-79a0-82a6-4e60f1dcdbc1`, runtime `2.0.0-release-5` for Build #34. Profile sections use native stack entries. Member browsing replaces the current member, tapping oneself returns to the overview, and returning from a verse author reopens the discussion. Sign-out closes the account sheet and clears profile history. TypeScript, 196 tests, search checks and iOS export passed. Physical iOS swipe, notification and offline sign-out checks pending.

## November 24, 2026 — Glorify sheet swipe, full member profiles, Liquid Glass Favorites/Playlists, swipeable player artwork, and full Admin coro controls (released)

- **Source:** commit `1787731` (pushed to `main` and `app-web-parity` before OTA).
- **Published live IDs:**
  - **D1 (`ebp-himnario-db`):** `0017_friends_list_visibility.sql` applied remotely (`show_friends_list INTEGER NOT NULL DEFAULT 1`).
  - **Worker (`ebp-himnario-sync`):** `e8b6bbc6-06ef-4c9a-bf97-b84bf4e08eec`.
  - **Pages (`ebp-himnario`):** `60dba153` (`https://60dba153.ebp-himnario.pages.dev`).
  - **iOS OTA (`production`, runtime `2.0.0-release-5`):** latest group `90ef7b68-c3fb-496d-9d81-07e935286dd7` · iOS update `01a20ebe-0a5d-724a-a2e5-d5614bf73b98` (commit `2c530cf`: full-screen `/my-profile` + Admin Moderation hub, streamlined `AuthSheet`, Apple Music top search takeover, `MenuView` Fabric `imageColor` SF Symbols fix, English hymn title localization across lists & players, live Favorites sort `setQueue` sync). Earlier Nov 24 groups: `144045be-5b87-4892-a5a7-5e34bad89dbb` (`6ecd690`) and `154a6e7f-f46f-4e29-bba3-0e660aca5099` (`1787731`).
- **What changed:**
  - **Glorify backdrop swipe:** Added `himnario/utils/useSheetBackdropGesture.ts` and wired backdrop + grabber swipe-down across all bottom sheets (`AuthSheet`, `VerseDiscussionSheet`, `DetentSheet`, `AppShareSheet`, `ShareSheet`, `TextSizeSheet`, `AddToPlaylistModal`, `VerseCard`, `churches.tsx`, `favorites.tsx`, `playlist/[id].tsx`).
  - **Full-screen member profiles + offline cache:** Created `himnario/app/member/[id].tsx` + `himnario/utils/memberProfileCache.ts` (`AsyncStorage` stale-while-revalidate cache); wired member taps from `FriendsPanel`, `churches.tsx`, and `VerseDiscussionSheet` while keeping `Cuenta` as a bottom sheet. Added `GET /users/:id/friends` + `showFriendsList` privacy switch + `docs/privacy.html` updates.
  - **Admin coro edit/delete for all coros:** Unlocked `PUT /mod/choirs/:slug` and `DELETE /mod/choirs/:slug` for all approved choirs (including built-ins) in `community.js`, `choirsStore.ts`, `CommunityProfile.tsx`, and `CommunityModeration.tsx`.
  - **Favorites queue fix + Apple Music Liquid Glass redesign:** Wired `source: 'favorites'` in `hymn/[id].tsx` and `queueLabel`/`setShuffle` in `NowPlayingContext.tsx` so skipping and page-flipping stay inside Favorites; redesigned `favorites.tsx` and `playlist/[id].tsx` with Liquid Glass action capsules, spring-sliding segmented control, 1-tap Play/Shuffle pills, inline Search/Sort `MenuView`, Create/Rename sheets, and `+ Add Hymns` picker.
  - **YouTube Music swipeable artwork:** Added `clampArtworkDrag` & `artworkSwipeDirection` (`gestureMotion.ts`) and 3-card horizontal cover swipe with peeking `#number · Title` captions in `MusicPlayer.tsx` while preserving the MiniPlayer morph.
- **Verification:** `tsc --noEmit` 0 errors, `196/196` Node tests passing, `test-web-search.js` passing, `expo lint` 0 errors (49 baseline warnings), iOS Hermes export clean (`8.33 MB`), `audit-secrets.py` 0 findings. Physical iOS device testing on TestFlight Build #34 remains.

## November 23, 2026 — Friendships, cross-church directory, choir editing (released)

### Antigravity pickup: what is live and where to continue

- **Start from Git commit `5128813` or newer on `main` / `app-web-parity`.** Feature code is `e505fcc`; `791683d` fixes the Pages deployment helper to use Wrangler's active OAuth session. Both branches pointed to `5128813` when this handoff was written. Pull before editing or publishing so an older OTA does not replace the current app.
- **App files:** `himnario/components/FriendsPanel.tsx` contains the compact Amistades/Solicitudes/De mi iglesia tabs and counts; `AuthSheet.tsx` displays the account count and the cross-church visibility choice; `VerseDiscussionSheet.tsx` displays the count on public comment profiles; `himnario/app/churches.tsx` displays the church directory and visible-member count; `CommunityModeration.tsx` edits approved coro names; `SheetGrabber.tsx` sets the shared `60×12` pill. All new labels are in both languages in `LanguageContext.tsx`.
- **Backend and site files:** `workers/ebp-auth-sync/community.js` implements the visitor directory, friend counts, and `PUT /mod/choirs/:slug`; `index.js` routes them. Migration `workers/ebp-auth-sync/migrations/0016_public_church_directory.sql` and `schema.sql` define `directory_visible_to_all` with default `0`. `docs/privacy.html` describes the behavior in Spanish and English. `scripts/test-verse-community.cjs` covers consent, exclusions, counts, and editing.
- **Privacy rule:** Same-church suggestions use the existing opt-in; visitors from another church require the separate, off-by-default `directory_visible_to_all` opt-in. Only signed-in viewers can query the directory. Keep blocked, suspended, unverified, and opted-out users excluded. An accepted friendship and public friend count do not bypass directory consent. Coro edits change displayed Spanish/English names only; keep slug and existing user associations stable.
- **Release already completed:** remote D1 `0016`, Worker `1329687d-69be-44ea-acb1-e4b92ed01215`, Pages `d13b5c7d`, then iOS OTA group `d8d19cab-07a9-4449-b6f8-efbe6eb5f919` on production runtime `2.0.0-release-5` (Build #34). These IDs are the current recorded release, so do not deploy them a second time. No Android release was made; its `2.0.0-securestore-1` runtime cannot receive this iOS OTA.
- **Still needs physical verification:** On Build #34, compare two signed-in accounts in the same church and an outsider account. Check default hidden status, both consent switches, member count, blocked/unverified exclusions, accepted-friend count on account and public comment profile, the iOS glass tabs, `60×12` grabber, and Admin coro-name edits without lost selections. The automated checks and anonymous endpoint checks passed; signed-in end-to-end device behavior was not verified. Record any follow-up release in `EAS.md`.

- **People UI:** The account profile shows a tappable accepted-friend count; public comment profiles show the same count. The friends panel now groups Amistades/Friends, Solicitudes/Requests, and De mi iglesia/From my church in a compact segmented control. The iOS control uses the existing native glass surface; Android keeps a tonal surface. Spanish friendship labels are inclusive.
- **Church card:** Any signed-in account can open the visible member list for an approved, verified church, including a church other than their own. The card shows a viewer-specific visible count. Guests see a sign-in prompt. Existing same-church suggestions still work. Blocked, suspended, unverified, and opted-out accounts are filtered.
- **Fresh consent for visitors:** D1 migration `0016_public_church_directory.sql` adds `directory_visible_to_all` defaulting to off. The old «Sugerirme a mi iglesia» setting still controls same-church visibility; the new «Visible para otras iglesias» switch is required before a member appears to signed-in visitors from another church. Do not broaden the old switch implicitly. `docs/privacy.html` was updated in Spanish and English to describe this and the visible friendship count.
- **Grabber and moderation:** The shared `SheetGrabber` pill is now `60×12`. Admins can edit Spanish and English names of approved custom and built-in coros through `PUT /mod/choirs/:slug`; the slug, assignments, and repertoire stay stable. The moderation list has inline edit fields, save/cancel, and a success toast.
- **Verification:** `npx tsc --noEmit` passes; `npx expo lint` has 0 errors and 49 existing warnings; all 11 Node test suites pass, including new directory consent, count, block, and coro edit assertions. `npx expo export --platform ios` bundled 2,114 modules successfully. `git -c core.whitespace=cr-at-eol diff --check` passes. Live Worker health/guest access and bilingual privacy content passed; signed-in directory and physical iOS UI still need device verification.
- **Released in order:** D1 migration `0016`, Worker `1329687d-69be-44ea-acb1-e4b92ed01215`, Pages `d13b5c7d`, and iOS production OTA group `d8d19cab-07a9-4449-b6f8-efbe6eb5f919` (update `01a2082b-080e-72d5-8728-d484beeb7ca1`) on runtime `2.0.0-release-5`. Source commits `e505fcc` and `791683d` were pushed to both branches before publication. No native rebuild or Android update was published.

## November 23, 2026 — Hermanos church directories and legacy links

- The Worker repairs a missing church ID when the saved name matches exactly one approved, verified church. Unrelated profile saves preserve the ID. Ambiguous names go through the map selection flow.
- **Hermanos** now shows the linked church's directory and an empty state with a map action. The linked church card also opens the directory. Both views support paging and friendship status. An explicit directory opt-out hides the member even if already a friend.
- The shared sheet grabber measures `47×12`. The app uses iOS runtime `2.0.0-release-5`.
- Source commit `4ffa8f4`, Worker `8376daf2-d1cd-4991-823e-60ea2e3d6718`, and iOS production OTA `e27859f1-fcb2-4317-af1e-a8a1f43e064b`. See [EAS.md](../EAS.md) for release verification. On TestFlight Build #34, check a legacy Riverbank link, an opted-in friend, and an account that opted out. This signed-in device check is pending.

## November 23, 2026 (late night 4) — Admin Choir Removal UI (OTA `54f32fc2` on `2.0.0-release-5`)

### What changed (commit `5a58f5b`, iOS OTA `54f32fc2-2b66-4974-b86b-51732df0cd3c`)
- **Account → Coro (`CommunityProfile.tsx`):** Added an Admin-only destructive trash button on every custom approved choir row (separate sibling `Pressable` beside the selection row, confirmation `Alert`, calls `DELETE /mod/choirs/:slug`, refreshes `approvedChoirs` + clears/refreshes user profile if they had that choir selected, and shows the inline confirmation toast).
- **Moderation → Coros (`CommunityModeration.tsx`):** Added a dedicated **Coros publicados / Published choirs** list showing all approved choirs with a `"Base"` / `"Built-in"` badge on the 3 server-protected built-ins (`esmirna`, `maranatha`, `filadelfia`) and a destructive **Eliminar / Remove** button on custom choirs (plus toast feedback on the repertoire delete button).
- **Bilingual strings (`LanguageContext.tsx`):** Added `choirRemoveTitle`, `choirRemoveBody`, `choirRemoveAction`, `choirRemovedToast`, `choirPublishedListTitle`, and `choirBuiltinBadge` (`es` & `en`).

### Published live IDs
- **iOS OTA (`production`, runtime `2.0.0-release-5`):** Group `54f32fc2-2b66-4974-b86b-51732df0cd3c`, iOS update `01a207e5-4611-7908-9477-d98a9a7f4a4a`.

### Verification & not verified
- Verified: `tsc --noEmit` 0 errors, `npx expo lint` 0 errors / 49 warnings, all 11 Node test suites pass, `test-web-search.js` passes, `audit-secrets.py` clean.
- Not verified on physical hardware: test removing a custom choir from **Cuenta → Coro** and **Moderación → Coros** on TestFlight Build #34 after pulling OTA `54f32fc2`.

---

## November 23, 2026 (late night 3) — Native MapKit Driving ETA, `40×12` SheetGrabber & Pre-App-Store Audit (iOS Build #34 `d1f054c9`, `2.0.0-release-5`)

### What changed (commit `63c7307`, Pages `94eaed5a`, iOS Build #34 `d1f054c9-2609-46c8-8b90-c92ea369d04c`)
1. **Native Apple MapKit Driving Distance & Travel Time (`AppleLookAroundModule.swift`, `apple-look-around/index.ts`, `churchMapUtils.ts`, `churches.tsx`):**
   - Added `AsyncFunction("getDrivingEstimate")` in `AppleLookAroundModule.swift` using `MKDirections.calculateETA` (with fresh `MKDirections.calculate` fallback) returning road driving distance and traffic-aware ETA matching Apple Maps (`44 mi (71 km) · 56 min` with a car icon instead of straight-line `38 mi`).
   - Added ~200 m origin-grid caching in `churches.tsx` and graceful fallback to `~38 mi (61 km)` when offline or outside iOS.
2. **Standardized `40×12` `SheetGrabber` Pill (`himnario/components/SheetGrabber.tsx`):**
   - Set shared pill width from `33` → **`40`** (`40×12`, `borderRadius: 999`) across all bottom sheets.
3. **Dependency Audit & Fixes (`himnario/package.json`, `himnario/package-lock.json`):**
   - Caught and pinned missing direct dependency `expo-file-system` (imported as `expo-file-system/legacy` in 4 files, previously only working via accidental hoisting).
   - Updated SDK 54 patches (`expo@~54.0.37`, `expo-asset@~12.0.14`, `expo-constants@~18.0.14`, `expo-updates@~29.0.20`); verified all 3 `patch-package` patches apply cleanly.
4. **Pre-App-Store Compliance & Stability Fixes (`app.json`, `CommunityProfile.tsx`, `VerseDiscussionSheet.tsx`, `AuthSheet.tsx`, `hymnCommunity.ts`, `theme.js`, `churches.tsx`, `_layout.tsx`, `pushNotifications.ts`, `VerseCard.tsx`, `churchPhotoUpload.ts`, `ChoirRepertoire.tsx`, `MusicPlayer.tsx`, `hymn/[id].tsx`, `favorites.tsx`, `hymns.tsx`, `LanguageContext.tsx`, `docs/privacy.html`, `docs/terms.html`):**
   - Cleaned `ios.infoPlist` via plugin config to drop unused `NSMicrophoneUsageDescription`, `NSLocationAlways*`, and `NSFaceIDUsageDescription`; added explicit `ios.privacyManifests` (`NSPrivacyTracking: false`, `UserDefaults` `CA92.1`, `FileTimestamp` `C617.1`) and `CFBundleLocalizations: ["es", "en"]`.
   - Removed silent background `acceptUgcTerms()` in `hymnCommunity.ts`, added explicit inline & alert Guideline 1.2 UGC Community Rules gate in `VerseDiscussionSheet.tsx`, and added clickable Terms & Privacy links during registration in `AuthSheet.tsx`.
   - Replaced nested iOS `<Modal>` choir suggestion dialog in `CommunityProfile.tsx` with an inline expandable card (prevents UIKit Fabric freeze inside `AuthSheet` Modal); moved `VerseCard` full-screen → picker handoff to `onDismiss`.
   - Changed `darkTheme.outlineVariant` from `rgba(...)` to `#38383A` (fixing 25 invalid `+ '<hex>'` dark-mode colors), fixed dark-mode white-on-cream badge contrast, fixed broken `/(tabs)` notification route to `/(tabs)/home`, deduplicated cold-start notification taps, guarded QR `decodeURIComponent`, prevented GPS fix from re-fetching `/churches`, removed `"TestFlight"` user-facing fallback error string, fixed auth success banner cancellation, and aligned English labels.
   - Updated `docs/privacy.html` & `docs/terms.html` (ES & EN, administrator anonymous) for Choir suggestions/moderation and foreground MapKit driving estimates.

### Published live IDs
- **Pages (`ebp-himnario`):** Deploy `94eaed5a` (`https://94eaed5a.ebp-himnario.pages.dev` → `https://himnarioebp.com/`, verified `privacy.html` & `terms.html` live).
- **iOS Build #34 (`production`, runtime `2.0.0-release-5`):** EAS Build `d1f054c9-2609-46c8-8b90-c92ea369d04c` · Auto-Submission `ba24a1c2-cb7a-4d3c-8b96-e3c14a5f1f31` (finished & uploaded to App Store Connect).

### Verification & remaining manual checks
- Verified: `tsc --noEmit` 0 errors, `npx expo install --check` up to date, `npx expo lint` 0 errors / 49 warnings, all 11 Node test suites (191/191 passed), `test-web-search.js` (761 items), `audit-secrets.py` (0 findings across 3,339 files), `npx expo export --platform ios` (2,114 modules, 8.22 MB Hermes bundle, zero Apple fonts), `npx expo config --type introspect` (verified exact 3 `UsageDescription` keys & privacy manifest), EAS Build #34 compiled & submitted cleanly.
- Manual checks on TestFlight Build #34 before clicking Submit for App Store Review: verify driving distance + ETA on church cards (`44 mi (71 km) · 56 min`), `40×12` grabber pill across sheets, explicit UGC rules gate on a fresh/unaccepted test account, inline Suggest Choir card inside Account → Coro, Dark Mode card borders & badges, and supply a test member account in App Store Connect Review Notes.

---

## November 23, 2026 (late night 2) — `33×12` SheetGrabber Standard, Church Draft Guard, Coro Filadelfia & Choir Submissions/Moderation (OTA `dc4ca9aa`)

### What changed (commit `6d5e969`, D1 `0015_choirs.sql`, Worker `d0008031`, iOS OTA `dc4ca9aa-232d-465a-a7a6-890babd35f38`)
1. **Standardized `33×12` `SheetGrabber` Pill (`himnario/components/SheetGrabber.tsx`, `TextSizeSheet.tsx`):**
   - Set the shared floating pill across all bottom sheets to **`width: 33, height: 12, borderRadius: 999`**, `SHEET_GRABBER_CLEARANCE = 24`, and removed the leftover duplicate inner grabber from `TextSizeSheet.tsx`.
2. **Unsaved-Draft Confirmation on Church Add/Edit Sheet (`himnario/utils/churchDraft.ts`, `himnario/app/churches.tsx`):**
   - Added pure `hasUnsavedChurchDraft()` check (detects any non-default input on new church, or any field/photo change vs. initial snapshot when editing an existing church).
   - Intercepts `X`, backdrop tap, swipe-down, and back press with a native discard dialog (`¿Descartar borrador?` / `Discard draft?`), while allowing clean instant close when empty/unchanged or after successful submission.
3. **Coro Filadelfia + User Choir Submissions & Admin Moderation (`migrations/0015_choirs.sql`, `workers/ebp-auth-sync/community.js`, `communityRules.js`, `utils/choirsStore.ts`, `CommunityProfile.tsx`, `CommunityModeration.tsx`, `ChoirRepertoire.tsx`, `AuthSheet.tsx`, `FriendsPanel.tsx`, `VerseDiscussionSheet.tsx`):**
   - Added D1 `choirs` table seeded with **Coro Esmirna**, **Coro Maranatha**, and **Coro Filadelfia**, and relaxed the legacy 2-choir `CHECK` on `choir_repertoires` so Filadelfia and any approved custom choir support pinned repertoires.
   - Added Worker routes `GET /choirs`, `POST /choirs/submit` (pending for verified members, immediate approval for admin), `GET /mod/choirs`, `POST /mod/choirs/:slug/approve`, `POST /mod/choirs/:slug/reject`, and `DELETE /mod/choirs/:slug`.
   - Upgraded **Account → Coro** (`CommunityProfile.tsx`) with dynamic approved choirs, a **Suggest / Add Choir** bottom sheet using `33×12` `SheetGrabber`, inset-grouped `AnimatedField` inputs, unsaved-draft guard, and `ActionToast`.
   - Upgraded **Moderation → Coros** (`CommunityModeration.tsx`) with live pending count badge (`Coros (N)`), editable `AnimatedField` Spanish/English names + Approve/Reject actions, and `AnimatedField` repertoire inputs across all approved choirs.

### Published live IDs
- **D1 (`ebp-himnario-db`):** Migration `0015_choirs.sql` applied remotely.
- **Worker (`ebp-himnario-sync`):** Version `d0008031-4669-4541-bd68-55f7e6ee3770` (`/health` = `200`, `/choirs` = `200` with Esmirna, Maranatha, Filadelfia).
- **iOS OTA (`production`, runtime `2.0.0-notif-4`):** Group `dc4ca9aa-232d-465a-a7a6-890babd35f38`, iOS update `01a207a2-2cc6-7b50-b035-988586dc8596`.

### Verification & not verified
- Verified: `tsc --noEmit` clean, all 11 Node suites pass (`test-verse-community.cjs` 35/35, `test-church-sheet.cjs` 24/24, `test-verse-discussion.cjs` 18/18), `test-web-search.js`, `audit-secrets.py` (0 findings across 3,341 files), live Worker `/health` and `/choirs` return 200.
- Not verified on physical hardware: test the `33×12` pill across sheets, Church draft-discard popup, Coro Filadelfia selection, Suggest Choir modal, and Moderation → Coros approval flow on TestFlight Build #33 after pulling OTA `dc4ca9aa`.

---

## November 23, 2026 (late night) — Bigger SheetGrabber, Church Form ActionToast & “Coritos” → “Estribillos” (OTA `8d7718d5`)

### What changed (commit `07de4a3`, Pages `3cc47454`, iOS OTA `8d7718d5-7db4-43c2-88db-b7fc0639bc6d`)
1. **Bigger, High-Contrast Floating Sheet Pill (`himnario/components/SheetGrabber.tsx`):**
   - Resized the shared pill across all bottom sheets from `46×5` (`rgba(255,255,255,0.78)`, clearance `16`) to **`64×7`, `borderRadius: 999`, `rgba(255,255,255,0.92)`** with subtle hairline edge + crisper drop shadow and `SHEET_GRABBER_CLEARANCE = 22`.
2. **Auto-Dismissing Toast & Status Polish in Church Form (`himnario/components/ActionToast.tsx`, `himnario/app/churches.tsx`, `himnario/context/LanguageContext.tsx`):**
   - Added reusable `ActionToast` (Reanimated `FadeInUp`/`FadeOutUp`, Liquid Glass pill, green icon badge, auto-dismisses after 2.6 s without blocking touches).
   - Fires on confirming a new pin on the map (`"Ubicación actualizada"` / `"Location updated"` with coordinate subtitle), pasting valid new coordinates/Maps links, adding photos via Camera, Gallery, or Cloud URL (`"Foto agregada"` / `"{count} fotos agregadas"`), and switching cover photo (`"Portada actualizada"`).
   - Added a persistent green `"Actualizada"` / `"Updated"` badge + soft green border tint on the Location card once changed, plus a green-tinted photo counter pill (`N/10`) and `"Subiendo…"` / `"Uploading…"` upload indicator in the Photos card.
3. **Renamed “Coritos” → “Estribillos” Everywhere (`LanguageContext.tsx`, `hymns.tsx`, `alabanzasPaginas.js`, `docs/`):**
   - Replaced all visible Spanish `"Coritos"` labels (Índice segmented tab, Índice title, search section headers, Home card subtitle, share copy, and `E73` tag `'Corito Clásico'` → `'Estribillo Clásico'`) across both mobile app and website (`docs/js/library.js`, `docs/index.html`, `docs/app/index.html`).
   - Regenerated `docs/data/hymns-data.js` and all 761 static hymn pages (`scripts/extract-hymns.js`, `scripts/generate-hymn-pages.js`).

### Published live IDs
- **Pages (`ebp-himnario`):** Deploy `3cc47454` (`https://3cc47454.ebp-himnario.pages.dev`).
- **iOS OTA (`production`, runtime `2.0.0-notif-4`):** Group `8d7718d5-7db4-43c2-88db-b7fc0639bc6d`, iOS update `01a2078d-b263-7a2a-adf3-904d5004df73`.

### Verification & not verified
- Verified: `tsc --noEmit` clean, all 11 Node suites pass, `test-web-search.js` (761 hymns/choruses), `audit-secrets.py` (0 findings across 3,338 files), `git grep` confirmed zero remaining user-facing `"corito"` strings in `himnario/` or `docs/`.
- Not verified on physical hardware: check the larger `SheetGrabber`, Church pin/photo `ActionToast` timing, and updated `"Estribillos"` labels on TestFlight Build #33 after pulling OTA `8d7718d5`.

---

## November 23, 2026 (night) — iOS Build #33 Finished + Animated Forms, Cleaner Auth/Church UI & 8-Char Passwords (OTA `6382c472`)

### Build #33 resolution
- iOS Build #32 (`448311eb-f325-4d93-a68c-1fce3c481f19`) errored at `Run fastlane` (0 EAS build credits used) because `--non-interactive` reused the pre-push provisioning profile `ZM5HK4A7JT` without `aps-environment`.
- Confirmed APNs Push Key via `eas credentials -p ios` and ran interactive `eas build --platform ios --profile production --auto-submit`, producing **iOS Production Build #33 (`1f834da7-0481-4481-b29a-8464a531f880`, runtime `2.0.0-notif-4`, status `finished`)** auto-submitted to App Store Connect / TestFlight.

### What changed (commit `614cb15` and iOS OTA `6382c472-bd5f-414b-a049-70da51aeadd6`)
1. **Reusable Animated Input (`himnario/components/AnimatedField.tsx`) + Password Strength Helper (`himnario/utils/passwordStrength.ts`):**
   - Floating label springs smoothly from centered placeholder to top-left label on focus/value, animating a burgundy focus ring (`theme.primary`), soft shadow, and `Haptics.selectionAsync()`.
   - Supports `grouped` mode (borderless row inside an iOS Contacts-style inset card with animated 3px left focus accent bar and hairline dividers) and `rightElement` forwarding.
2. **AuthSheet UI Overhaul (`himnario/components/AuthSheet.tsx`, `himnario/context/LanguageContext.tsx`):**
   - Cut word clutter: replaced 3 stacked paragraphs (removing the 4-line sync-replacement banner) with 1 concise subtitle and compact `"Opcional · Funciona sin conexión"` / `"Optional · Works offline"` footer.
   - Added Reanimated sliding pill on the Sign In / Create Account tabs, `AnimatedField` inputs with `Next` → `Done` keyboard chaining, gentle error shake on validation/auth failures, and a 3-segment visual password strength bar (*Débil / Buena / Fuerte* / *Weak / Good / Strong*) during registration.
3. **Church Add/Edit Form Redesign (`himnario/app/churches.tsx`):**
   - Removed the 3-line intro paragraph (eliminating the internal `"(R2)"` wording).
   - Slimmed the Location block into a compact single-row card (`✓ address` + crisp `"Cambiar"` / `"Mapa"` pill) with admin-only raw coordinates/Maps URL input tucked behind a collapsible toggle.
   - Replaced 5 stacked text boxes with a single 3-row iOS Contacts-style grouped address card (`Dirección`, `Ciudad | Estado / Prov.`, `País | Código postal`) using `AnimatedField` (`grouped` mode) and keyboard `Next` chaining, and upgraded optional fields to `AnimatedField`.
4. **Minimum Password Length Lowered `12` → `8` Characters Across Stack:**
   - Updated Worker (`workers/ebp-auth-sync/index.js`, `email-auth.js`), mobile app (`AuthContext.tsx`, `AuthSheet.tsx`, `LanguageContext.tsx`), web reset page (`docs/account.html`, `docs/js/account.js`), and tests (`test-mobile-auth.cjs`, `test-auth-security.cjs`, `test-church-sheet.cjs`). Max length remains `128`; existing accounts unaffected.

### Published live IDs
- **Worker (`ebp-himnario-sync`):** Version `c21e262a-d339-4407-a061-70dec6c94b51` (`/health` = `200`).
- **Pages (`ebp-himnario`):** Deploy `1b9a25e1` (`https://1b9a25e1.ebp-himnario.pages.dev`).
- **iOS Build #33 (`production`, runtime `2.0.0-notif-4`):** EAS Build `1f834da7-0481-4481-b29a-8464a531f880`.
- **iOS OTA (`production`, runtime `2.0.0-notif-4`):** Group `6382c472-bd5f-414b-a049-70da51aeadd6`, iOS update `01a20775-be7c-746f-8f05-b017a25299b1`.

### Verification & not verified
- Verified: `tsc --noEmit` clean, all 11 Node test suites pass (including new 8-char Worker registration test and `getPasswordStrength` test), `test-web-search.js` (761 hymns/choruses), `audit-secrets.py` (0 findings across 3,337 files), live Worker `/health` = 200.
- Not verified on physical hardware: inspect the new `AnimatedField` animations, sliding Auth tabs, password strength bar, and grouped Church address card in light & dark mode on TestFlight Build #33 after pulling OTA `6382c472`.

---

## November 23, 2026 (late evening) — 127 Daily Verses & Notifications Phase 1 + 2 (iOS Build #32, `2.0.0-notif-4`)

### What changed (commits `a948821` and `1751815`)
1. **Expanded Daily Verses (`himnario/data/dailyVerses.ts`):**
   - Expanded from 27 → **127 public-domain bilingual verses** (Reina-Valera 1909 + WEB/KJV) while keeping all 27 original `id` slugs intact.
   - Switched `getDailyVerse()` to `getLocalDayNumber()` (`Date.UTC(y, m, d) / 86_400_000 % length`) so verses step strictly +1 per day across month boundaries and leap years.
2. **Notifications Phase 1 (In-App Inbox) + Phase 2 (Native Expo Push):**
   - D1 migrations `0013_notifications.sql` (`notifications` table + unique dedupe index + 3 per-user toggle columns) and `0014_push_tokens.sql` (`push_tokens` table).
   - Worker (`community.js`, `index.js`): triggers on `comment_like`, `comment_reply`, `friend_request`, `friend_accepted`, and `shared_playlist`; self/block/preference guards; Expo Push Service (`https://exp.host/--/api/v2/push/send`) dispatch via `ctx.waitUntil()` with automatic `DeviceNotRegistered` token pruning; `POST /auth/logout` deletes device push token; block/hide/delete cleanup.
   - App: installed `expo-notifications` + `expo-device`, added plugin with cross-free Android icon (`android-monochrome-app-logo.png`), bumped `runtimeVersion` to `2.0.0-notif-4`, added `NotificationsPanel.tsx`, `utils/notifications.ts`, `utils/notificationsStore.ts`, `utils/pushNotifications.ts`, Account sheet row + unread badge, header avatar dot, and lock-screen push deep-linking in `app/_layout.tsx`.
   - Privacy: updated `docs/privacy.html` (Spanish & English, administrator anonymous).

### Published live IDs
- **D1 (`ebp-himnario-db`):** `0013_notifications.sql` & `0014_push_tokens.sql` applied remotely.
- **Worker (`ebp-himnario-sync`):** Version `79656977-059a-4765-b3b3-33a2ecc87136`.
- **Pages (`ebp-himnario`):** Deploy `466a89e2` (`https://466a89e2.ebp-himnario.pages.dev`).
- **iOS Build #32 (`production`, runtime `2.0.0-notif-4`):** EAS Build `448311eb-f325-4d93-a68c-1fce3c481f19` · Auto-Submission `d3ef3366-a4b9-4201-bf5f-ec3b6e5c7984`.

### Verification & remaining manual checks
- Verified: `tsc --noEmit` clean, all Node suites pass (`test-verse-community.cjs` 34/34, `test-church-sheet.cjs` 21/21, `test-mobile-auth.cjs`, `test-mobile-auth-email.cjs`, `test-verse-discussion.cjs` 18/18), `test-web-search.js`, `audit-secrets.py` (0 findings across 3,335 files), live Worker smoke test (`200`/`401`).
- Manual check needed: confirm Build #32 succeeds on EAS (if provisioning profile `ZM5HK4A7JT` lacks `aps-environment`, run `eas credentials -p ios` interactively to add Push Notifications + APNs Push Key and re-run build), then test lock-screen delivery between two accounts on TestFlight.

---

## November 23, 2026 — Verse comment fixes, comment liking & Friends Phase 3 shared playlists (OTA `369019dc`)

Completed everything left in progress after Claude hit its limit, verified end-to-end, and deployed in strict order (D1 → Worker → Pages → iOS OTA).

### What changed (all live in commit `2aaa2fe` and iOS OTA `369019dc-4640-4979-a539-7295465e3e38`)
1. **Verse Card Commenting Fixes (`himnario/components/VerseDiscussionSheet.tsx`, `himnario/utils/communityApi.ts`):**
   - Separated `loadFailed` from send `error` so a failed post (e.g., `rate_limited`, `duplicate_comment`, `invalid_parent`) no longer flips an empty comment list into saying *"Comentarios disponibles con conexión"*.
   - Auto-recovers from `invalid_parent` (drops stale deleted parent while keeping text), `idempotency_conflict` / `invalid_request_id` (regenerates `requestId` so retry works), and missing `editId` (`not_found` drops edit mode and keeps text).
   - Replaced `new URLSearchParams()` in `load()` with plain query-string assembly and mapped `idempotency_conflict`, `not_found`, `not_friends`, and `invalid_playlist` in `communityError()`.
2. **Comment Liking (`migrations/0012_comment_likes.sql`, `workers/ebp-auth-sync/community.js`, `VerseDiscussionSheet.tsx`):**
   - Added `verse_comment_likes` table, `POST /verse-comments/:id/like`, per-comment `likesCount` / `likedByMe` on `GET /verses/:id/comments`, and updated `sort=top` ("Destacados") to rank by `likes + replies`.
   - Added optimistic heart toggle + count beside Reply on every comment and reply (with rollback on error and account-deletion cleanup).
3. **Friends ("Hermanos") Phase 3 — Shared Playlists (`migrations/0011_shared_playlists.sql`, `community.js`, `utils/friends.ts`, `utils/friendsStore.ts`, `FriendsPanel.tsx`, `CommunityProfile.tsx`, `HomeHeaderActions.tsx`, `PlaylistsContext.tsx`, `app/playlist/[id].tsx`):**
   - Added `shared_playlists` table and routes `POST /friends/:userId/playlists`, `GET /playlists/shared`, `POST /playlists/shared/:id/seen`, and `DELETE /playlists/shared/:id` (rate-limited, accepted friends only, cleaned up on block and account deletion).
   - Added **"Compartir con un hermano" / "Share with a Friend"** picker modal inside `app/playlist/[id].tsx`, **"Listas compartidas" / "Shared Playlists"** inbox inside `FriendsPanel.tsx` with **"Guardar en mis listas" / "Save to My Playlists"** (`importPlaylist()`), combined badge count (`incoming + unseen shared playlists`) on `CommunityProfile` + subtle header avatar dot with foreground refresh.
4. **Bilingual Privacy & Terms (`docs/privacy.html`, `docs/terms.html`):**
   - Documented comment likes and shared playlists in both Spanish and English while keeping the administrator anonymous.

### Published live IDs
- **D1 (`ebp-himnario-db`):** `0011_shared_playlists.sql` and `0012_comment_likes.sql` applied remotely.
- **Worker (`ebp-himnario-sync`):** Version `5c474ce7-4a59-40cf-a72f-cbb11a0428c7`.
- **Pages (`ebp-himnario`):** Deploy `a6f62e3a` (`https://a6f62e3a.ebp-himnario.pages.dev`).
- **iOS OTA (`production`, runtime `2.0.0-media-3`):** Group `369019dc-4640-4979-a539-7295465e3e38`, iOS update `01a206e7-8cd7-7146-affc-1d2255b46af5`.

### Verification & not verified
- Verified: `tsc --noEmit` clean, all Node test suites pass (`test-verse-community.cjs` 33/33, `test-verse-discussion.cjs` 18/18, `test-church-sheet.cjs` 19/19, plus playback/auth/sharing/search), `audit-secrets.py` 0 findings, live Worker smoke checks (`200`/`200`/`401`).
- Not verified on physical hardware: UI layout and two-account friend playlist sharing / comment liking should be checked on the owner's iPhone after pulling OTA `369019dc`.

---

## November 22, 2026 (evening) — Handoff for Claude, Codex & Antigravity (iOS Build 31, OTA `d351bb27`)

This entry is the current state. The entry below it describes the morning of the same day (Build 30) and is kept for its rules and commands.

### What changed (all live in OTA `d351bb27` and iOS Build 31)
1. **Cleanup (`3c314f5`):** deleted unreferenced components (`HomeMenuSheet`, `BottomNavBar`, `HymnListItem`, `IosStreamingNotice`, `audio/android-player.ts`) and Expo template leftovers; removed `shaka-player` and `@gorhom/bottom-sheet`; added `.github/workflows/ci.yml`.
2. **String table (`6c46ea0`):** 337 inline `es ? '…' : '…'` pairs moved into `context/LanguageContext.tsx`. Keys were generated from the English text with a per-screen prefix (`churchCameraPermission`); a few are clumsy and can be renamed. A few dozen strings with interpolated values are still inline.
3. **Churches screen (`c53253f`, `20b1a01`, `b47d491`):** `app/churches.tsx` is a full-screen map with two rows of Liquid Glass controls and one bottom sheet (`components/DetentSheet.tsx`) that is hidden at rest. It rises when the search field is focused, "Lista" is chosen or a pin is tapped. The church card shows service times as one row per day (`utils/churchSchedule.ts`), with today highlighted. The QR share modal was removed; QR scanning stays.
4. **Church wording (`3b12817`, `b47d491`):** names are shown without "IDDV El Buen Pastor" and leaders as `SDD <name>` (`utils/churchName.ts`). "Vincular mi iglesia" became "Esta es mi iglesia", and the green "Tu iglesia" button now offers to remove the link.
5. **Church form (`8e003aa`, `082e5e8`):** name and location first; the pin fills in the address; pastor, service times, contact and photos sit behind "Más detalles (opcional)"; service times use `components/ChurchScheduleEditor.tsx`; the coordinates box is admin-only; the keyboard dismisses on drag.
6. **Account sheet (`c53253f`, `082e5e8`):** one "Mi iglesia" row. Opening the map or scanner from the sheet while already on the map no longer stacks a second map, and cancelling a scan opened from Account goes back.
7. **Sheets (`c53253f`):** `components/SheetGrabber.tsx` floats above every bottom sheet.
8. **Typography (`8e003aa`):** native system fonts through `theme/fonts.ts`; 364 `fontFamily` references now spread a token.
9. **Look Around (`8e003aa`, native):** presented directly and requested by map item. Only in Build 31.

### Not verified
- No simulator or device run by the agent. The owner checked on a phone and reported the keyboard and scanner bugs, which were then fixed; the fixes themselves were not re-confirmed.
- Whether Look Around now opens scrollable and facing the building on Build 31.
- Android: nothing here has run on Android (it is on an older runtime).

### Deferred
- **Expo SDK 54 → 58 for Xcode 27** (Apple ITMS-90725, deadline April 2027): see [SDK-58-UPGRADE-PLAN.md](SDK-58-UPGRADE-PLAN.md).

---

## November 22, 2026 — Comprehensive Handoff for Claude & Codex (`2.0.0`, `runtimeVersion: "2.0.0-media-3"`, iOS Build 30 Live on TestFlight)

All November 20–22 changes have been verified, deployed to Cloudflare (D1 + Worker + R2 + Pages), and compiled into **iOS Production Build #30** (`b6501dac-6ab5-4a5f-86e1-1740ce1036d3`, auto-submitted via `8a54ce14-8c49-4b9f-a352-20a9306cc064`).

### Non-Negotiable Product, Doctrinal & Operational Rules
1. **ZERO Crosses (Doctrinal Rule):** IDDV El Buen Pastor **never** uses crosses on church map pins, icons, logos, or branding. Keep all sanctuary artwork (`church-pin*.png`, `church-pin-selected*.png`) strictly cross-free.
2. **Administrator Anonymity in Public Policies:** Do **not** place the administrator's personal name in `docs/privacy.html`, `docs/terms.html`, or user-facing policy/moderation labels (use `"El administrador designado de Himnario El Buen Pastor"` / `"The designated administrator of Himnario El Buen Pastor"`). Note: `isaacduran167@gmail.com` is still the internal sole-admin check in `workers/ebp-auth-sync/community.js` (`ADMIN_EMAIL`) and contact link in `docs/privacy.html`/`docs/terms.html`/`docs/feedback.html`; if the user sets up a forwarding address like `soporte@himnarioebp.com` via Cloudflare Email Routing, only swap the public contact links (keep `ADMIN_EMAIL` unless migrating the admin login account).
3. **Church Photo Caps:** Maximum **5 photos** for regular user church requests; maximum **10 photos** for Admin. Enforced both in UI (`churches.tsx`, `CommunityModeration.tsx`) and Worker (`parseChurchInput` in `workers/ebp-auth-sync/community.js`).
4. **Windows `[03]` Brackets & Wrangler CLI Quirk:**
   - Always use PowerShell `-LiteralPath` when navigating paths with `[03]`.
   - Always set `$env:WRANGLER_CACHE_DIR = "C:\Users\isaac\Desktop\[03] IDDV EL BUEN PASTOR\[01] APP\EBP APP\.wrangler-cache"` before running `npx wrangler ...`.
   - Do **NOT** load `.env.cloudflare` when running Wrangler CLI (it contains an outdated account/token returning `code: 7403`); Wrangler's default logged-in OAuth session works cleanly for D1, R2, Worker, and Pages.
   - Apply new D1 SQL migrations remotely via `npx wrangler d1 execute ebp-himnario-db --remote --file "migrations/000X_....sql"` (do not use `d1 migrations apply` because `0004`–`0008` were executed directly).
5. **EAS CLI on Windows:** Always set `$env:EAS_NO_VCS = '1'; $env:EAS_PROJECT_ROOT = (Get-Location).Path` from `himnario/`. Never run a separate `eas submit` after `--auto-submit` (causes Apple `ITMS-90189`).
6. **iOS `ScreenOrientation` Rule:** Never call `ScreenOrientation.lockAsync` / `unlockAsync` on iOS (`ProjectorModal.tsx` uses pure `90deg` view transform on iOS).

### Summary of Everything Implemented & Shipped (November 22, 2026)
1. **Audio End-of-Track Freeze Deadlock + 24 App-Wide Stability Fixes + Sync Conflict Resolution:**
   - Fixed circular Promise deadlock in `himnario/audio/android-playback-controller.ts` (`ended()` calling `advance(1)` → `startTrackLoad()` → nested `command()`), fixed replay at collection end (`reachedTrackEnd`), fixed iOS cache-eviction fallback in `offline-audio.ts`, fixed `CommunityModeration.tsx` React Hooks order, fixed `_layout.tsx` splash freeze race, fixed `.onFinalize` close-button race across all 8 modal sheets, added hydration guards across `FavoritesContext`/`PlaylistsContext`/`RecentHymnsContext`/`LanguageContext`, fixed `hymnCommunity.ts` `inFlightOpRef` deadlock, fixed `ProjectorModal.tsx` horizontal swipe & tap zones, and added `resolveSyncConflict('local' | 'cloud')` in `AuthContext.tsx` + bilingual Alert in `AuthSheet.tsx`.
2. **Verified Churches Map, Seeded Riverbank Church & Custom Cross-Free Sanctuary Pins (`churches.tsx`, `utils/churchMapUtils.ts`):**
   - Seeded `church-riverbank-ca` (`IDDV El Buen Pastor — Riverbank`, `Co-Pastor Azael Tapia`, `3109 Santa Fe St, Riverbank, CA 95367`, `37.736108061398205, -120.93872212946533`, Tuesday/Thursday/Friday Jóvenes/Sunday schedule, 2 optimized R2 photos `riverbank-ca-1.jpg` and `riverbank-ca-2.jpg`) via `migrations/0008_church_gallery_and_link.sql`.
   - Generated transparent `@1x / @2x / @3x` cross-free ivory & burgundy sanctuary pins (`assets/images/church-pin*.png`, `church-pin-selected*.png`) + viewport clustering & Maps URL/coordinate parser (`churchMapUtils.ts`).
3. **True Native In-App Apple Maps Look Around (iOS 16+) + Android Google Street View (`modules/apple-look-around/`):**
   - Built custom local Expo Swift module (`AppleLookAroundModule.swift`, `AppleLookAround.podspec`, `expo-module.config.json`, `package.json`, `index.ts`) autolinked via `himnario/package.json` `expo.autolinking.searchPaths`. Presents full-screen native `MKLookAroundViewController` with translucent `Listo / Done` pill and frosted bottom address bar, falling back to Google Street View (`google.streetview:cbll=...` on Android / web pano URL).
4. **Multi-Photo Camera & Gallery Uploader + Admin Photo Manager (`utils/churchPhotoUpload.ts`, `churches.tsx`, `CommunityModeration.tsx`, `workers/ebp-auth-sync/community.js`):**
   - Users pick from Camera or Photo Library (resized ≤1400px JPEG, EXIF stripped) and upload to `POST /churches/photos/upload` (magic-byte verified for JPEG/PNG/WebP, stored in R2 `env.MEDIA_BUCKET` under `church-photos/uploads/<uuid>.<ext>`).
   - Pending submissions stay quarantined from `GET /churches` until admin approves. Admin can reorder cover (`★ Portada`), delete individual photos (`✕`), or add new photos anytime; removed/rejected R2 upload keys are automatically deleted from R2.
   - Selected church card renders a swipeable horizontal photo carousel with pagination dots + tap-to-view fullscreen gallery modal.
5. **In-App QR Code Scanner & Church QR Sharing (`churches.tsx`, `AuthSheet.tsx`):**
   - `expo-camera` `CameraView` scans hymn (`/hymn/:id`) and church (`/churches?id=:id`) QR codes from the Churches top bar or Account menu ("Escanear código QR"). Verified church cards include a **"Código QR"** share modal.
6. **Unified "Mi iglesia" & "Iglesias (Mapa)" + Cloud Profile Sync (`users.church_id`):**
   - `AuthUser.churchId` synced via `PUT /auth/profile` and `GET /users/:id/public-profile` (gated by `showChurchLocation`).
   - Placed `Mi iglesia` and `Iglesias (Mapa)` together inside `COMUNIDAD` in `CommunityProfile.tsx`, with a 1-tap **"Elegir mi iglesia en el mapa"** banner inside `Mi iglesia` and **"✓ Tu iglesia"** green verified state on linked church cards.
7. **YouTube Music-Style Comments Sheet (`VerseDiscussionSheet.tsx` + `GET /verses/:id/comments?sort=top|newest`):**
   - Full-sheet swipe-down from anywhere inside the comments `ScrollView` when `scrollOffset <= 4` via `Gesture.Simultaneous(bodyPan, Gesture.Native())`.
   - Top-right `(i)` info button next to `✕`, `Destacados (Top)` vs `Más recientes (Newest)` sort pills, respectful church Community Guidelines banner linking to `https://himnarioebp.com/terms.html#community`, and centered YouTube Music-style empty state.
8. **Repository Cleanup (Nov 22):**
   - Deleted ~15+ MB of unused/duplicate local PNGs, raw cover/background folders already hosted on R2 (`front cover on app hymn options/`, `verse background/`), unused images (`black-ios-logo.png`, `tinted-ios-logo.png`, `imessage.svg`, `theme-mode.svg`), legacy `vercel.json`, `verify_hymns.py`, `translations.json`, and `scratch/` caches.

### Verification Commands (All Passing as of Nov 22, 2026)
```powershell
Set-Location -LiteralPath "C:\Users\isaac\Desktop\[03] IDDV EL BUEN PASTOR\[01] APP\EBP APP"
npx --prefix himnario tsc -p himnario/tsconfig.json --noEmit
Get-ChildItem -LiteralPath "scripts" -Filter "test-*.cjs" | ForEach-Object { node --test ("scripts/" + $_.Name) }
node scripts/test-web-search.js
```
*(10 test suites / 143 tests pass; TypeScript passes with 0 errors.)*

### Next Steps for Claude / Codex
1. **Physical Device Verification on iOS Build #30 (TestFlight):**
   - Verify Riverbank church pin, 2-photo carousel + fullscreen tap, **Apple Maps Look Around** (`MKLookAroundViewController`), Camera/Gallery photo upload, QR Scanner + Church QR Share, **"Vincular mi iglesia" → "✓ Tu iglesia"** sync, and YouTube Music comments swipe-down from body + `Destacados`/`Más recientes` sorting.
2. **Android Native Rebuild (`2.0.0-media-3`):**
   - Current Android preview APK is still on `2.0.0-securestore-1`. Run `eas build --platform android --profile preview-arm64` (or `production` for Play Store `.aab`) when ready to ship Maps, Camera, Photo Picker, and QR Scanner to Android.
3. **Optional Anonymous Support Email:**
   - If the user configures Cloudflare Email Routing (e.g. `soporte@himnarioebp.com` → private Gmail), replace public `mailto:isaacduran167@gmail.com` links in `docs/privacy.html`, `docs/terms.html`, and `docs/feedback.html` and redeploy Cloudflare Pages.

---

Older entries: [APP-EDITING-HISTORY.md](APP-EDITING-HISTORY.md).
