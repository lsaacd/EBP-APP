# Website deployment

Cloudflare Pages project: `ebp-himnario` (latest deploy `e8e6ba60`, `v62`; legacy GitHub Pages disabled). R2 bucket: `ebp-himnario-audio`.
Website: `https://himnarioebp.com/`; audio base used by the native app: `https://audio.himnarioebp.com/`.

## Publish

From the repository root, after reviewing and testing the intended website changes:

```powershell
.\scripts\deploy-cloudflare.ps1 -AudioBaseUrl 'https://audio.himnarioebp.com/' -SkipAudioUpload
```

This is a publishing command. Use it for an authorized release, not as a local check.

The script regenerates share pages and the Apple association file, stages `docs/` without the large audio directory, injects the audio base into staged `js/storage-config.js`, and deploys Pages to branch `main`. Keep credentials out of source.
The script uses the active Wrangler OAuth session or an already configured process token. It does not read the stale `.env.cloudflare` file.

> **CRITICAL R2 AUDIO RULE:** Always pass `-SkipAudioUpload` for website deploys! On December 10, 2026, `612/655` live recordings in `ebp-himnario-audio` were losslessly trimmed for leading/trailing silence (`-52 dB`, `80 ms` start / `600 ms` tail cushions) and all `655` live files have `-movflags +faststart` (`AUDIO_REVISIONS` bumped to `v2`). On December 12, 2026, Cloudflare zone Cache Rule `66eea5ae9e4247c4b747301f11688eec` (ruleset `b49f021a4cef4bc0a92804ba6336e2e4`, phase `http_request_cache_settings`, matching `(http.host eq "audio.himnarioebp.com" and ends_with(http.request.uri.path, ".m4a"))`) was enabled so `.m4a` hymn audio is edge-cached (`cf-cache-status: HIT`). The raw untouched originals remain in `docs/audio/` in git — omitting `-SkipAudioUpload` would overwrite the trimmed `+faststart` production audio in R2! When uploading a single new/replaced track to R2, always prep it with `-movflags +faststart` (and trimmed ends) and upload just that object via `wrangler r2 object put`.

## Authentication

Wrangler uses either OAuth login or an API token:
1. **OAuth (Local Terminal)**:
   ```powershell
   npx wrangler login
   ```
2. **API Token (Automated / Headless / CI)**:
   Set the token in the environment before deploying:
   ```powershell
   $env:CLOUDFLARE_API_TOKEN = "<token>"
   .\scripts\deploy-cloudflare.ps1 -AudioBaseUrl 'https://audio.himnarioebp.com/' -SkipAudioUpload
   ```
   Required permissions for the token:
   - Account: `Cloudflare Pages: Edit`
   - Account: `Account Settings: Read`
   - User: `User Details: Read`
   - Account: `Workers R2 Storage: Edit` (if uploading audio)

## AI Agent Integration (Skills & MCP)

Cloudflare agent tooling is configured per official Cloudflare guidelines (`developers.cloudflare.com/agent-setup/prompt.md`):
- **19 Cloudflare Skills**: Installed globally at `~/.agents/skills` (wrangler, cloudflare, workers-best-practices, etc.).
- **Cloudflare Streamable HTTP MCP**: Configured at `https://mcp.cloudflare.com/mcp` in `~/.gemini/config/mcp_config.json`, `~/.codex/config.toml`, `.vscode/mcp.json`, and `.cursor/mcp.json`.

## Verify after deployment

- Check reader, playback, share pages, PDF preview/export and legal links at the public domain: `https://himnarioebp.com/`.
- Inspect the published Apple association file and generated preview-page audio URLs. Passing the deployment audio base updates staged storage config; it does not guarantee every generator uses that base.
- Test installed-app links on a phone before declaring Universal Links verified.
- Note: A source git commit alone does not deploy Pages because large audio files are separated and config is injected at deploy time. Run `deploy-cloudflare.ps1` to publish.

Staging: `.cloudflare-pages-stage/`; Wrangler cache: `.wrangler-cache/`. These are local deployment artifacts.

---

## Auth & Cloud Sync Worker + D1 Database (`workers/ebp-auth-sync/`)

Versions `2.0.0` / `2.1.0` of the mobile app include an optional Account & Cloud Sync backend running on **Cloudflare Workers** + **Cloudflare D1 (SQLite)**:
- **Worker Name**: `ebp-himnario-sync` (latest live version: `0259f993-f140-4b9f-8468-11b433a3fecd`)
- **Production URL**: `https://ebp-himnario-sync.himnario.workers.dev`
- **D1 Database Name**: `ebp-himnario-db`
- **D1 Database ID**: `ed683396-bfd7-43ff-b69e-f82cf4621c55`
- **Source Files**:
  - `workers/ebp-auth-sync/index.js` — Main router, CORS, auth/sync handlers (including verse background & hymnal cover prefs inside `user_data.preferences_json` with legacy-client preservation), and `admin_trusted_devices` web-session bind/rename/revoke.
  - `workers/ebp-auth-sync/security.js` — Streamed JSON body parser, bounded media uploads (`readBoundedBytes`), strict sync preference allowlist (`validateSync`), D1 rate limits, PBKDF2/SHA-256 helpers.
  - `workers/ebp-auth-sync/email-auth.js` — Email verification & password recovery (`env.EMAIL`).
  - `workers/ebp-auth-sync/oauth.js` — Sign in with Apple & Google OAuth + R2 avatar import.
  - `workers/ebp-auth-sync/app-version.js` — Server-driven update prompts (`GET /app/version`).
  - `workers/ebp-auth-sync/community.js` — Churches (including `5 MB` photo uploads, public visitor contact, authenticated mobile `POST /churches/:id/update-request`, admin `email_verified` bypass), friends, comments, hymn reactions, choirs, push notifications, and `/mod/churches` + `/mod/church-updates` + `/mod/feedback` admin moderation with R2 cleanup.
  - `workers/ebp-auth-sync/mapkit.js` — Zero-D1 Web Crypto ES256 `GET /mapkit/token` (origin-locked; `MAPKIT_TEAM_ID`, `MAPKIT_KEY_ID`, encrypted secret `MAPKIT_PRIVATE_KEY`).
  - `workers/ebp-auth-sync/web-forms.js` — Cloudflare Turnstile Managed (`TURNSTILE_SITE_KEY` + encrypted secret `TURNSTILE_SECRET`) `GET /turnstile/config`, `POST /feedback` (`web_feedback`), multipart photo `POST /churches/public-submit`, and `POST /churches/:id/public-update-request` (`church_update_requests`).
  - `workers/ebp-auth-sync/migrations/` — Remote D1 SQL migrations (`0001`–`0024` applied live via `wrangler d1 execute --remote --file`; latest: `0024_church_public_contact.sql`).
  - `workers/ebp-auth-sync/wrangler.jsonc` — Worker, D1 (`env.DB`), R2 (`env.MEDIA_BUCKET`), Email (`env.EMAIL`), MapKit, and Turnstile vars.

### Security & Anti-Bot Architecture (`index.js` & `schema.sql`)
1. **Password Hashing**: Uses Web Crypto `PBKDF2-HMAC-SHA256` with `100,000` iterations and a unique `16-byte` random salt per user (`password_salt`, `password_hash`). Raw passwords are never stored or logged. Password verification uses constant-time comparison (`timingSafeEqualHex`).
2. **Session Tokens**: `createSession` generates a `32-byte` (`64-char` hex) random bearer token and stores only its `SHA-256` hash (`token_hash`) in `sessions` (1-year expiry). Resetting a password (`POST /auth/reset-password`) automatically revokes all existing sessions (`DELETE FROM sessions WHERE user_id = ?1`).
3. **Rate Limiting & Brute-Force Lockout (`rate_limits` table)**:
   - Rate-limit bucket keys hash the client IP (`CF-Connecting-IP`) and target identifier with `SHA-256` (`rl:<scope>`).
   - `POST /auth/login`: Max **5 failed attempts** per `(IP, email)` within 15 minutes → progressive lockout (`1 min` → `5 min` → `15 min`), returning HTTP `429` with `Retry-After` and `retryAfterSeconds`. Successful login clears the failure bucket. Also caps total login attempts at **20 per IP per 15 minutes**.
   - `POST /auth/register`: Max **3 account creations** and **8 registration attempts** per IP per hour.
   - `POST /auth/reset-password`: Max **3 failed reset verifications** per `(IP, email)` per hour and **5 reset requests** per IP per hour.
   - `PUT /sync`: Max **60 sync writes** per user per minute.
4. **Payload & Timing Hardening**:
   - Rejects standard JSON payloads larger than `64 KB` (`MAX_BODY_BYTES = 65536`) with HTTP `413` (church photo and avatar upload routes use dedicated bounded streaming `readBoundedBytes` up to `5 MB` JSON / `3.5 MB` decoded image).
   - Rejects requests that fill the hidden `website` honeypot field with HTTP `429`.
   - Enforces a minimum `120ms` response duration (`ensureMinDuration`) on failed login/register/reset paths to prevent timing-based email enumeration.

### Deploying or Querying D1 from Windows PowerShell
> **Important Windows PowerShell Note for Agents**: Run `npx wrangler` from inside `himnario/` passing `-c "../workers/ebp-auth-sync/wrangler.jsonc"`. Running Wrangler from `workers/ebp-auth-sync/` without a local `node_modules` causes Wrangler to walk up to `C:\` and fail with a permission error on `C:\node_modules\.cache\wrangler`. Also use `[System.IO.Directory]::SetCurrentDirectory(...)` because the project path contains square brackets (`[03]`, `[01]`).

```powershell
$himnarioDir = 'C:\Users\isaac\Desktop\[03] IDDV EL BUEN PASTOR\[01] APP\EBP APP\himnario'
Set-Location -LiteralPath $himnarioDir
[System.IO.Directory]::SetCurrentDirectory($himnarioDir)

# Apply a new migration to remote D1 (always use d1 execute --remote --file, not d1 migrations apply):
npx wrangler d1 execute ebp-himnario-db --remote --yes -c "../workers/ebp-auth-sync/wrangler.jsonc" --file="../workers/ebp-auth-sync/migrations/0022_church_update_requests.sql"

# Deploy the Worker:
npx wrangler deploy -c "../workers/ebp-auth-sync/wrangler.jsonc"

# Preview docs/ locally on any desktop with clean URLs & R2 audio fallback:
node ../scripts/preview-web.js

# Inspect registered users (excluding password hashes):
npx wrangler d1 execute ebp-himnario-db --remote -c "../workers/ebp-auth-sync/wrangler.jsonc" --command "SELECT id, email, name, created_at FROM users;"
```

