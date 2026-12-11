# AGENTS.md — Himnario El Buen Pastor

Shared notes for every coding agent on this project: **Codex, Antigravity and Claude**. Codex and Antigravity both read this file automatically; Claude reads [CLAUDE.md](CLAUDE.md), which holds the full handoff (live state, rules, exact commands). Read CLAUDE.md before changing anything.

> **Last updated:** December 10, 2026 (**`main` / `app-web-parity` / `sdk-58` on Expo SDK 58 / Xcode 27 `v2.1.0` (`2.1.0-sdk58-1`)**: iOS Build #51 `e91c493f` `FINISHED` w/ auto-submit `e3b4f3c7` + iOS OTA #25 `01a2626e` (Option B physical lossless R2 silence-trim across `612/655` `.m4a` tracks at `-52 dB` w/ `80 ms` start / `600 ms` tail cushions + `+faststart` removing `34.9 min` of dead air, `AUDIO_REVISIONS` bumped to `v2` w/ throttled 2-worker background refresh in `offline-audio.ts`, retired temporary JS seek-offset maps, Liquid Glass circular Cloud header button matching `GlassCloseButton`, zero-teardown sliding native `TrackPlayer` queue w/ `skipToNext`/`skipToPrevious`/`load`, `waitForBuffer: false` + `playBuffer: 0.5`, rapid-skip coalescing, deterministic Shuffle deck, deferred self-cache & `+1/+2/-1` neighbor prefetch; plus `CustomizeReadingSheet` 3×3 squircle `Aa` visual font grid w/ live Bold preview, zero-wrap `Aa` badge, clean `Personalizar Texto` Settings row, 9 native iOS fonts, Word Spacing `-20%..+20%`, Char Spacing `-10%..+20%`, `DialRuler` Line Spacing, Sacred Ink toggles, Light/Dark preview chip, tap-value reset, centered verse numbers in Left-Align, `Personalizar` deep-link + tight grabber hover in `Configurar Texto`, 1-tap `Idioma` switch in Cloud popover, unified native Liquid Glass `GlassCloseButton` across all 8 close buttons, 3 Apple Books `Aa` font tiles `Clásica/Moderna/Suave` w/ native `ui-rounded`, `Configurar Texto` `17pt` SemiBold taller popover, middle swipe-down & bottom-bar tap-to-dismiss, Apple Books inverted left-spine previous-page unfold + mirrored previous-page bleed-through, clean buttonless `Link.Preview` hymn card via `useIsPreview`, Cloud sync header on top of quick-actions popover, single-slot compact Liquid Glass `ToastCapsule`, zero redundant Guardar/Sleep Timer popups, full `🌙 30:00` sleep badge, clean Desktop-style `CALayer` page-curl shadow + `reduceMotion`, zero Line-1 clipping at `0.85×` + proportional compact hymn rhythm, tall `52pt` vertical `Brillo` pillar in `AA Texto`, React Navigation `ThemeProvider` + `unstable_settings` anchor + `+not-found.tsx`, `NativeTabs` `tabPress` & semantic haptics, 120Hz Reanimated v4 scroll headers, Recent Searches + instant number jump, Undo toasts, Oyelo `moon`/`moon.fill` Sleep Timer in `MusicPlayer`, decluttered `Inicio`, unified SF Symbols & `tabular-nums`, horizontal-locked zero-wobble `DialRuler`, redesigned `17pt` 1-word Cloud quick-actions popover, native `<Stack.Toolbar>` `formSheet` headers, `MiniPlayer` swipe haptics/pulse, global `Reduce Transparency` safeguard, `NativePdfKit`, `ExternalProjector`, `MKLocalSearch` Look Around, 1-line hymn titles, desktop web logo & direct 1-tap Cloud sync, `@3x` Apple-squircle ShareSheet icons in `v2.0.0` order, desktop PDF Studio, 1-tap `Mirar`, `v2.0.0` native Liquid Glass Churches sheets, Hymn #364 fix, fixed `/feedback-sheet` & iOS remote-revoke web devices); live App Store `v2.0.0` iOS Build #49 `953d1c0e` + iOS OTA #11 `01a261e4` + Android `versionCode 5` AAB `4953ac9c` + Android OTA #7 `01a261e5` + legacy iOS update-prompt OTAs v3 `1.1.0` `758781c8`, `1.0.0` `f1d59707`, `2.0.0-release-5` `40a71b45`; Pages `aaebbad3` (`v57`); Worker `3d9619da`; D1 `0023_admin_trusted_devices`; legacy SDK 54 `2.0.0-release-5` preserved at git tag `v2.0.0-sdk54-legacy`).

## Before you start

1. **Pull first.** `git pull --ff-only` on the branch you are on. `main` and `app-web-parity` were fast-forwarded on December 1, 2026 to the live **Expo SDK 58 `v2.0.0` (iOS Build #49)** codebase. A checkout from before that is stale.
2. **Never publish an OTA from a stale checkout.** `eas update --branch production` replaces the JavaScript on every installed app with whatever is in your folder. Publishing from old code silently reverts the live app. Confirm `git log -1` matches `origin` before any `eas update`, pass `--environment production`, and run `--platform ios` and `--platform android` separately (never `--platform all`).
3. Read [CLAUDE.md](CLAUDE.md) sections 3 (non-negotiable rules) and 4 (exact Windows PowerShell commands).
4. Run the checks in CLAUDE.md section 4 before and after your change. They also run on GitHub for every push to `main` / `app-web-parity` (`.github/workflows/ci.yml`).

## Rules that are easy to break

- **No crosses** in any artwork, icon or map pin. Doctrinal rule.
- **No administrator name** in public policy pages or user-facing labels.
- **Fonts:** use the tokens in `himnario/theme/fonts.ts` and spread them: `{ ...fonts.bold, fontSize: 20 }`. Do not write `fontFamily: 'SomeName'`, and never bundle Apple font files (App Store rejection `ITMS-91182`).
- **Text:** user-facing strings go in `himnario/context/LanguageContext.tsx` (both `es` and `en`) and are read as `t.key`. Do not add inline `es ? '…' : '…'` strings. Keep native iOS permission strings localized in `himnario/locales/en.json` and `himnario/locales/es.json` (Guideline 4).
- **Church names** are displayed through `churchDisplayName()` and leaders through `servantDisplayName()` (`himnario/utils/churchName.ts`): "Riverbank", "SDD Hno Azael Tapia". Do not print `church.name` or `pastorName` directly.
- **Service times** are stored as one text field in the format `utils/churchSchedule.ts` parses. Write them with `serializeSchedule()`; do not invent another format.
- **`docs/` is the live website, not a documents folder.** Everything in it is served publicly at `himnarioebp.com` (and by a GitHub Pages copy). Internal notes, plans and handoffs belong in `guides/` at the repository root. The repository itself is public, so treat anything committed anywhere as readable by anyone.
- **Audio on Cloudflare R2 (`ebp-himnario-audio`) vs. `docs/audio/`:** On December 10, 2026, `612/655` live recordings on R2 were losslessly trimmed for leading + trailing silence (`-52 dB`, `80 ms` start / `600 ms` tail cushion, zero AAC re-encoding) and all `655` live files have `-movflags +faststart` (`AUDIO_REVISIONS` bumped to `v2` in `himnario/data/audioRegistry.native.ts`, auto-refreshed on existing devices via `offline-audio.ts`'s throttled 2-worker queue). The untouched original masters remain in `docs/audio/` in git (do NOT bulk-reupload `docs/audio/` to R2 or you will overwrite the trimmed `+faststart` production files!). Always prep any new `.m4a` with `-movflags +faststart` (and trimmed ends) before R2 upload, and NEVER add `TrackPlayer.reset()` between skips (it deactivates AirPods `AVAudioSession`).
- **Never call `ScreenOrientation.lockAsync` / `unlockAsync` on iOS**, keep all four SDK 58 `patch-package` patches (`@react-native-menu+menu+2.0.0`, `react-native+0.88.1`, `react-native-maps+1.29.11`, `react-native-track-player+4.1.2`), keep root `.easignore` rules anchored (`/ios/`, `/android/`, `/himnario/ios/`, `/himnario/android/`, and `.git`) so `AppleLookAroundModule.swift` compiles and uploads stay ~3 MB, and never run `eas submit` after `--auto-submit`.
- **Ask the owner before** `eas update`, any `production` build, any Cloudflare deploy, or any change to the live database. Say what you published afterwards, with its ID, and record it in [EAS.md](EAS.md).

## Open work any agent can take

| Task | Where to read | Notes |
| --- | --- | --- |
| **Google Play `v2.0.0` release** | [EAS.md](EAS.md) | Android `versionCode 5` AAB (`4953ac9c`, `2.0.0-sdk58-1`) is built and finished. Upload to Play Console and add Firebase FCM v1 credentials if Android lock-screen pushes are enabled. |
| **Android update prompt activation (post-Play launch)** | `workers/ebp-auth-sync/app-version.js`, `himnario/utils/appVersionCheck.ts` | Server-driven iOS update prompt is LIVE across `1.0.0`, `1.1.0`, `2.0.0-release-5`, and `2.0.0-sdk58-1`. Once Android `versionCode 5` is live on Google Play, flip `android.mode` in `app-version.js` and enable Android in `appVersionCheck.ts` if desired. |
| **Cloud sync for verse backgrounds & covers (optional)** | `himnario/components/VerseCard.tsx`, `himnario/data/hymnCovers.ts`, `himnario/context/AuthContext.tsx` | Background/cover selections and favorites currently live in local `AsyncStorage` only (not in Cloudflare `user_data.preferences_json`). |
| **Friends ("Amistades")** | [guides/FRIENDS-PLAN.md](guides/FRIENDS-PLAN.md) | Requests, profiles, favourites, church suggestions, and friend counts are live on iOS `v2.0.0`. Shared-playlist UX still needs owner confirmation. |
| **Remaining inline strings** | `git grep -n "es$" himnario/app himnario/components` | A few dozen strings with interpolated values are still inline `es ? … : …` pairs. |
| **Split `himnario/app/churches.tsx`** | ARCHITECTURE.md "Churches screen" | Over 5,000 lines in one component. |

## Working alongside other agents

- One agent per branch at a time. If two agents edit the same branch in different folders, the second `eas update` or push overwrites the first.
- Leave a dated entry in [guides/APP-EDITING-ANALYSIS.md](guides/APP-EDITING-ANALYSIS.md) when you finish: what changed, what you published, what you could not verify.
- Do not rewrite another agent's unfinished work. If the working tree has changes you did not make, stop and ask the owner.

## Quick links

- **Current handoff and rules:** [CLAUDE.md](CLAUDE.md)
- **Project overview:** [README.md](README.md)
- **Architecture and file map:** [ARCHITECTURE.md](ARCHITECTURE.md)
- **Builds, runtimes and OTA record:** [EAS.md](EAS.md)
- **Current editing handoff:** [guides/APP-EDITING-ANALYSIS.md](guides/APP-EDITING-ANALYSIS.md)
- **Older editing history:** [guides/APP-EDITING-HISTORY.md](guides/APP-EDITING-HISTORY.md)
- **Cloudflare deployment:** [guides/CLOUDFLARE-DEPLOYMENT.md](guides/CLOUDFLARE-DEPLOYMENT.md)
