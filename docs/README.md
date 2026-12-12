# Website Maintenance (`docs/`)

Static Website v2 in this directory (`v61`, Cloudflare Pages `a35c0200`; legacy GitHub Pages disabled). Live origin: `https://himnarioebp.com/`. See [Cloudflare deployment](../guides/CLOUDFLARE-DEPLOYMENT.md).

## Editing Map

| Feature | Files |
| --- | --- |
| Shared shell, navbar (`EN/ES` + `Ctrl K`/`⌘ K`), 3-way theme, mobile drawer, floating QR | `css/unified.css`, `js/unified.js` |
| Home landing page, iPhone/iPad carousels, ES/EN landing copy | `index.html`, `js/simple-shared.js`, `css/website.css`, `js/mockups.js` |
| Catalog, clean History API routing (`/himnos`, `/indice`, `/favoritos`, `/himnos/{id}`), bookmarks | `js/library.js`, `css/catalog.css`, `css/library.css`, `css/refinements.css` |
| Search engine | `js/search-engine.js` |
| Browser playback, floating audio dock, and R2/local audio URL selection | `js/audio-player.js`, `js/storage-config.js` |
| Reader, `Personalizar Texto`, Zen Focus (`F`), & 3D page turns | `css/reading-player.css`, `js/customize-reading.js`, `js/page-flip.js` |
| Sharing / TXT / Desktop PDF Studio preview & export | `js/sharing.js`, `js/pdf-export.js`, `css/sharing.css` |
| Sanctuary Proyector (`v60`: Slide 1/2+ header, borderless stanza cue, inline `Aa` text config, 4 themes, `G` jump, `?` shortcuts) | `js/projection.js`, `css/projection.css` |
| Interactive Apple Maps (`MapKit JS v5`) churches directory, public visitor contact (`tel:`/`wa.me`/`mailto:`/web), photo uploads & live update modal | `churches/index.html`, `css/churches-pro.css`, `js/churches-pro.js`, `js/qr-svg.js` |
| Support, Identity, Privacy, Terms & Native Turnstile Feedback | `support.html`, `identidad.html`, `privacy.html`, `terms.html`, `feedback.html` |
| Strict-CSP email verification/recovery, trusted-device web login & Admin console (`/account?admin=1`, `/login`) | `account.html`, `css/account.css`, `js/account.js`, `js/login.js`, `fonts/host-grotesk-*.woff2` |
| Smart App download page & public Member Profile page | `app/index.html`, `member/index.html` |
| Generated `/hymn/{id}/` & `/himno/{id}/` share pages + iOS AASA | `../scripts/generate-hymn-pages.js`, `css/preview-page.css` |

Preserve stylesheet order in `index.html`. Use **Host Grotesk** + **Newsreader** tokens from `css/unified.css` (and self-hosted `fonts/host-grotesk-*.woff2` on `account.html` to preserve strict zero-CDN CSP). All pages default to **Light Mode** on first visit and sync `ebp_theme_pref_v2`, `ebp-theme`, and `ebp-dark` in `localStorage`. Bump asset query versions (`?v=...`) when modifying cached scripts or styles.

## Local Preview (Works Out-of-the-Box on Any Desktop)

From the repository root (zero `npm install` needed):

```sh
node scripts/preview-web.js
```

Open `http://127.0.0.1:4173`. Why use `scripts/preview-web.js` instead of `python -m http.server`?
- Mirrors Cloudflare Pages **clean extensionless URLs** (`/support`, `/privacy`, `/terms`, `/identidad`, `/feedback`, `/account`) and **SPA routes** (`/himnos`, `/indice`, `/favoritos`, `/himnos/186`).
- Serves local `docs/audio/*.m4a` when present, or automatically redirects `/audio/*.m4a` to `https://audio.himnarioebp.com/` if the repo was pulled without the large `.m4a` folder.

## Regenerating Catalog & Share Pages

```sh
node scripts/extract-hymns.js
node scripts/generate-hymn-pages.js
node scripts/test-web-search.js
```

- Edit lyrics in `himnario/data/alabanzasPaginas.js`, never directly in generated `docs/data/hymns-data.js`.
- Edit `scripts/generate-hymn-pages.js` rather than hand-editing files under `docs/hymn/` or `docs/himno/`.
- Preserve canonical `https://himnarioebp.com/hymn/ID/` URLs, `/himno/ID/` aliases, and silent backwards-compatible normalization of legacy `#` links.

## PDF, Sharing & QR Codes

- PDF export supports single portrait Letter or 2-up landscape Letter (11 × 8.5 in with dashed center cut line).
- Browser favorites/playlists remain local (`ebp-lists`) and independent of mobile cloud sync.
- Smart App QR codes (`downloads/ebp-smart-app-qr.png` light & `downloads/ebp-smart-app-qr-dark.png` Obsidian dark → `https://himnarioebp.com/app/?go=1`) regenerate via `python scripts/generate-app-qr.py`.
- Keep branded assets in `images/branding/`, map assets in `images/map/`, mockups in `mockups/v2/` & `mockups/ipad/`, and `.nojekyll`.

## Native Web Forms & Moderation

- `feedback.html` submits directly to Cloudflare Worker `POST /feedback` protected by Cloudflare Turnstile Managed, IP rate limits, honeypot, and private D1 backup (`web_feedback`).
- `churches/index.html` supports both **+ Agregar iglesia** (`POST /churches/public-submit`) and **Sugerir actualización** (`POST /churches/:id/public-update-request`) with client-side `<canvas>` photo compression (max 3 photos, `≤ 1400 px`, hard server cap 1.5 MB/photo & 4 MB total, automatic R2 cleanup on rejection).
- Pending new churches and live update proposals can be reviewed and approved/rejected in one click at `/account?admin=1` (using the administrator's existing account credentials; session stays strictly in-memory).
