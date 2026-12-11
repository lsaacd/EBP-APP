# Himnario El Buen Pastor — Agent Handoff Guide (Claude / Codex / Antigravity)

> **Last Updated:** December 10, 2026 (**`main` / `app-web-parity` / `sdk-58` on Expo SDK 58 / Xcode 27 `v2.1.0` (`2.1.0-sdk58-1`)**: iOS Build #51 `e91c493f` `FINISHED` w/ auto-submit `e3b4f3c7` + iOS OTA #28 `01a26392`; live App Store `v2.0.0` iOS Build #49 `953d1c0e` + iOS OTA #11 `01a261e4` + Android `versionCode 5` AAB `4953ac9c` + Android OTA #7 `01a261e5` + legacy iOS update-prompt OTAs v3 `1.1.0` `758781c8`, `1.0.0` `f1d59707`, `2.0.0-release-5` `40a71b45`; Pages `d519e582` (`v59`; legacy GitHub Pages disabled); R2 `612/655` losslessly silence-trimmed `v2` + `100%` `+faststart`; Worker `3d9619da`; D1 `0023_admin_trusted_devices`)
> **Branches:** `main`, `app-web-parity`, and `sdk-58` are synced on Expo SDK 58 (`v2.0.0` / `2.0.0-sdk58-1`) (`origin`: `https://github.com/lsaacd/EBP-APP.git`). Legacy SDK 54 (`2.0.0-release-5`, Build #34 `d1f054c9`) is preserved at git tag `v2.0.0-sdk54-legacy`. Pull before working.
> **App Version & Runtime:** `2.0.0` / `2.0.0-sdk58-1` — iOS Build #49 (`953d1c0e`) **LIVE on the App Store**, Android `versionCode 5` (`4953ac9c`) built & ready for Google Play, latest iOS OTA #7 (`52809324`) / Android OTA #3 (`60894b28`).
> **Other agents:** Codex and Antigravity read [AGENTS.md](AGENTS.md), which summarises the rules below and lists open work.

## 1. Repository Layout

| Path | Purpose |
| --- | --- |
| `himnario/` | Expo SDK 58 (`^58.0.26`) / React 19.3 / React Native 0.88.1 / Expo Router `~58` / `@expo/ui` `~58` / TypeScript mobile app (iOS & Android) |
| `himnario/modules/apple-look-around/` | Local Swift Expo module presenting iOS 16+ `MKLookAroundViewController` directly and computing Apple Maps `MKDirections` road driving ETA (autolinked via `himnario/package.json`) |
| `himnario/app-intents/` & `himnario/widgets/` | Native iOS Siri / Shortcuts / Spotlight App Intents (`expo-app-intents`) and iOS + Android Daily Verse home/lock-screen widgets (`expo-widgets`) |
| `himnario/locales/` | Native iOS `InfoPlist.strings` localization sources (`en.json`, `es.json`) wired via `expo.locales` in `himnario/app.json` |
| `workers/ebp-auth-sync/` | Cloudflare Worker (`ebp-himnario-sync`) + D1 (`ebp-himnario-db`) + R2 (`env.MEDIA_BUCKET` → `ebp-himnario-audio`) + Email Sending (`env.EMAIL`) |
| `docs/` | Static companion website (`https://himnarioebp.com/`), deployed to Cloudflare Pages (`ebp-himnario`), including bilingual `privacy.html`, `terms.html`, `account.html`, `feedback.html`. **Everything here is served publicly** — put internal notes in `guides/`, never here |
| `guides/` | Internal handoff notes and plans (not published). Moved out of `docs/guides/` on November 22, 2026 because the website was serving them |
| `scripts/` | 16 Node regression test suites (`test-*.cjs`) + `test-web-search.js` (761 search checks), local web preview server (`preview-web.js`), hymn page generators (`extract-hymns.js`, `generate-hymn-pages.js`), secret auditor (`audit-secrets.py`), and Cloudflare Pages deploy script |
| `.github/workflows/ci.yml` | Runs the type check and all regression tests on pushes to `main` / `app-web-parity` and on pull requests |

For deep architecture and release records, see [ARCHITECTURE.md](ARCHITECTURE.md), [EAS.md](EAS.md), and [guides/APP-EDITING-ANALYSIS.md](guides/APP-EDITING-ANALYSIS.md).

---

## 2. Live Production State (December 4, 2026)

- **iOS Native Production Build #49 (`2.0.0`, runtime `2.0.0-sdk58-1`, Xcode 27 / Expo SDK 58) — LIVE on the App Store:**
  - EAS Build: `953d1c0e-d391-45e3-a2a1-76dac2499eca` · Auto-Submission: `4c4e7cb7-d2a4-4c38-bb35-445e1f59235c` (commit `0f6e767` — **do not** run manual `eas submit`).
  - Includes native iOS 26 SwiftUI & Liquid Glass (`@expo/ui`, `expo-glass-effect@58`), realistic 3D Apple MapKit patch (`react-native-maps+1.29.11.patch`) with Satellite default & Dark 3D Night auto-tilt, native in-app `AppleLookAround` (`MKLookAroundViewController` + `MKDirections` driving ETA), Sign in with Apple (`invalid_oauth_nonce` fixed) & Google OAuth with R2 avatar import, localized `en.lproj`/`es.lproj` `InfoPlist.strings` + first-launch OS UI language auto-detection, iOS Daily Verse Widget (`expo-widgets`), Siri/Spotlight App Intents (`expo-app-intents`), Universal Links & WebCredentials, Oyelo-aligned Member Profile, upgraded Admin Moderation with live Comments Inspector, and OTA #3 (Audio-only filter & steady scroller count) baked in on launch #1.
  - Resolves Apple warning **ITMS-90725** (built with Xcode 27 / iOS 27 SDK; satisfies the April 2027 requirement).
  - Standalone iOS Simulator release build on the same runtime: `e2993de9-3bf7-4401-8c34-a190b80f7c2a` (`ios-simulator-release` profile).
  - Latest published OTA on `2.0.0-sdk58-1` (`production` branch): **iOS OTA #7** Group `52809324-c7c0-4834-af0f-1c503e46c5a5` (`01a23e88-cbbe-76eb-8cac-5c09902c838a`, official printed hymns #176–#184 + #86 & #109) / **Android OTA #3** Group `60894b28-b22e-4a4d-ad68-493f71f6fb5d` (`01a21984-1413-7e68-a63b-0fc7e66836d4`). Legacy iOS update-prompt OTAs (v3, with Home banner + Settings card + retroactive `snoozedAt`) are also live on `1.1.0` (`758781c8`), `1.0.0` (`f1d59707`), and `2.0.0-release-5` (`40a71b45`).
- **Legacy iOS SDK 54 (`2.0.0-release-5`):** Preserved at git tag `v2.0.0-sdk54-legacy` (Build #34 `d1f054c9`, latest update-prompt OTA `40a71b45`). **Never** publish SDK 58 JavaScript onto runtime `2.0.0-release-5`.
- **Android Native Production Build (`versionCode 5`, `2.0.0`, runtime `2.0.0-sdk58-1`, Expo SDK 58):**
  - EAS Build: `4953ac9c-a90c-402f-82b6-5db879d305c1` (`FINISHED`, AAB `dVhmESOlFezxXKZhj0ND9PT6F71gkQHcNhL8chV5Zyg.aab`), including Android Material 3 Expressive Compose Settings & Moderation, Android Daily Verse widget, App Links, and Predictive Back. Ready for Google Play Console upload (already paired with Android OTA #3 `60894b28`). Firebase FCM v1 credentials remain optional if Android lock-screen pushes are enabled.
- **Cloudflare Worker (`ebp-himnario-sync`):** Version `8f7138b3-a6ed-43ca-80d1-da2250138c86` at `https://ebp-himnario-sync.himnario.workers.dev` (deployed December 5; adds dedicated Web Google OAuth Client ID alongside mobile client in `GOOGLE_CLIENT_IDS` and admin-only `GET /mod/feedback` + `DELETE /mod/feedback/:id` over D1 `web_feedback`; plus Turnstile-protected multipart photo uploads on `POST /churches/public-submit` & `POST /churches/:id/public-update-request`, admin `/mod/church-updates` approve/reject with R2 cleanup, `POST /feedback`, `GET /turnstile/config`, origin-locked ES256 `GET /mapkit/token`, `GET /app/version`, Sign in with Apple, Google OAuth + R2 avatar auto-import/recovery, Admin Comments Inspector, friends, churches, choirs, push notifications). **Always apply D1 migrations before deploying Workers.**
- **Cloudflare D1 (`ebp-himnario-db`, ID `ed683396-bfd7-43ff-b69e-f82cf4621c55`):** Migrations `0001`–`0022` (`0022_church_update_requests.sql`, 24 tables) applied live.
- **Cloudflare R2 (`ebp-himnario-audio` → `https://audio.himnarioebp.com/`):** Hosts hymn `.m4a` audio, `verse-backgrounds/{1,2}.png`, `hymn-covers/*.png`, `church-photos/` (`riverbank-ca-{1,2}.jpg`, member uploads under `church-photos/uploads/`, and auto-cleaned public web submissions/updates under `church-photos/pending/`), and `avatars/<userId>/<uuid>.<ext>`.
- **Cloudflare Pages (`ebp-himnario` → `https://himnarioebp.com/`):** Deploy `c1ebd917` (`https://c1ebd917.ebp-himnario.pages.dev`, December 6 `v20261206-v46`: reordered Share modal pairs + full-width odd last tile, inch/mm paper dimensions note, strict `1 col.` default with balanced manual `2 col.`, independent Title/Header/Divider/Meta/Footer toggles, and clean Title + Lyrics defaults; supersedes `9c6e7e87` `v45`). Stage `docs/` excluding `docs/audio/`, write `js/storage-config.js`, and deploy directly with Wrangler.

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

### TypeScript, Unit Tests (15 suites + 761 web search checks) & Local Website Preview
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
- Apply new remote D1 migrations with `d1 execute --remote --file` (not `d1 migrations apply`):
```powershell
$env:WRANGLER_CACHE_DIR = Join-Path (Get-Location).Path ".wrangler-cache"
Push-Location workers/ebp-auth-sync
npx wrangler d1 execute ebp-himnario-db --remote --file "migrations/0021_example.sql"
npx wrangler deploy
Pop-Location
```

### EAS Build & OTA Update (`2.0.0-sdk58-1`)
```powershell
Push-Location himnario

# OTA update for iOS Build #49 & Android versionCode 5 (runtime 2.0.0-sdk58-1, JS/asset changes only):
npx --yes eas-cli@latest update --branch production --environment production --platform ios --non-interactive --message "Your update message"
npx --yes eas-cli@latest update --branch production --environment production --platform android --non-interactive --message "Your update message"

# Undo the last OTA if it misbehaves:
npx --yes eas-cli@latest update:rollback --branch production

# Full native rebuild (only if native modules / app.json plugins / locales change):
npx --yes eas-cli@latest build --platform ios --profile production --auto-submit --non-interactive
npx --yes eas-cli@latest build --platform android --profile production --non-interactive

Pop-Location
```

---

## 5. Open / Next Tasks

1. **Google Play `v2.0.0` Release:** Upload finished Android `versionCode 5` AAB (`4953ac9c`, `2.0.0-sdk58-1`) to Google Play Console (and configure Firebase FCM v1 credentials if Android lock-screen pushes are enabled).
2. **Android Update Prompt Activation (post-Play launch):** Server-driven iOS update prompts are live across `1.0.0`, `1.1.0`, `2.0.0-release-5`, and `2.0.0-sdk58-1`. Once Android `versionCode 5` is live on Google Play, flip `android.mode` in `workers/ebp-auth-sync/app-version.js` and enable Android in `himnario/utils/appVersionCheck.ts`.
3. **Optional Cloud Sync for Verse Backgrounds & Hymnal Covers:** `VerseCard.tsx` (`@himnario_verse_background_v1`, favorites, rotation, text color) and `hymnCovers.ts` (`@himnario_hymn_cover_id_v1`, favorites) currently live in local `AsyncStorage` only. Syncing them through `user_data.preferences_json` in `AuthContext.tsx` would preserve selections across reinstalls/devices.
4. **Code Health (no user-visible change):** split `himnario/app/churches.tsx` (over 5,000 lines, one component); move remaining interpolated `es ? … : …` strings into `LanguageContext.tsx`; remove unused native packages at a future native bump; the hymn `.m4a` files remain tracked in git twice (`docs/audio`, `himnario/assets/audio`, ~1.3 GB of history).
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
