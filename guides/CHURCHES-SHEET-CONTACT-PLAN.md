# Plan: Churches Sheet Redesign, Solid-on-Expand Surface, Public Contact & Mobile "Sugerir Actualización" Parity

> **Status:** **SHIPPED** on December 11, 2026 — Remote D1 `0024_church_public_contact.sql` applied, Cloudflare Worker `bef43565` deployed, Cloudflare Pages `v61` (`a35c0200`, `-SkipAudioUpload`) deployed, and `2.1.0-sdk58-1` iOS OTA #31 published (bundled with the `POST /churches/photos/upload` 64 KB cap fix).
> **Rollout:** Zero native App Store rebuild needed. Live on SDK 58 `v2.1.0` (`2.1.0-sdk58-1` iOS OTA #31), Worker `bef43565`, D1 `0024`, and `himnarioebp.com` Pages `v61` (`a35c0200`).

---

## 1. Solid Surface When Expanded to the Top (Zero Muddy Map Bleed-Through)

**Files:** `himnario/app/churches.tsx`, `himnario/components/DetentSheet.tsx`

### Why it looks off today
- The **`Nueva iglesia` / `Editar iglesia` modal** (`churches.tsx`) stays semi-transparent Liquid Glass (`backgroundColor: "transparent"` + `<GlassSurface />`) even at `90%` screen height, letting the satellite map and top map buttons bleed behind the header and form cards.
- The draggable **`DetentSheet`** (churches list & church detail sheet) also stays semi-transparent Liquid Glass even when dragged all the way up to its top full-height detent.

### Fix (Exact Apple Maps / `/feedback-sheet` Pattern)
1. **Church Form Sheet (`Nueva iglesia` / `Editar iglesia` / `Sugerir cambio`):**
   - Use a **clean solid editorial surface** (`#F4EFE7` warm alabaster in Light Mode / `#141213` obsidian in Dark Mode — matching `CustomizeReadingSheet.tsx` and `feedback-sheet.tsx`) when open at full height, with crisp `#FFFFFF` / `#1F1C1D` grouped cards and zero satellite bleed-through.
   - Wire our zero-lag `dismissSheetFromJS` (`utils/gestureMotion.ts`) into the form sheet's swipe-down & close button so dismissing feels instant.
2. **Draggable `DetentSheet` (Churches List & Church Detail Card):**
   - Add a `solidBackgroundColor` prop to `DetentSheet.tsx` animated directly on the 120 Hz UI thread from `height.value`:
     - **Peek / Half detent:** Pure refractive Liquid Glass floating over the map.
     - **Dragged all the way up to top detent:** Smoothly crossfades (`opacity: interpolate(height.value, [midH, maxH], [0, 1])`) into a crisp solid opaque surface (`#FAF6F0` light / `#141213` dark), matching Apple Maps iOS 26.

---

## 2. Upgraded Church Fill-In Form UI (`Nueva iglesia` / `Editar` / `Sugerir cambio`)

**Files:** `himnario/app/churches.tsx`, `himnario/components/ChurchScheduleEditor.tsx`, `himnario/context/LanguageContext.tsx`

- **Unified iOS 26 Header:** Replace the pill `Cancelar` button with our unified circular `GlassCloseButton` (`✕`) on the left, clean centered `17 pt SemiBold` title, Sacred Ink circular confirm button (`✓` for admin / `paperplane.fill` for member) on the right, and a subtle inside top grabber bar so nothing collides with the map search bar behind it.
- **Clean Apple Grouped Sections with Clear Eyebrows:**
  1. **`IGLESIA Y UBICACIÓN`** — Name field (with subtle live preview of how `churchDisplayName()` renders it) + streamlined Pin Status & `Cambiar en mapa` card + grouped Address fields (`Dirección`, `Ciudad | Estado`, `País | Código postal`).
  2. **`SIERVO Y HORARIOS`** — Pastor/Minister field (with live `servantDisplayName()` preview chip, e.g. `SDD Hno ...`, preventing duplicate prefixes) + upgraded `ChurchScheduleEditor.tsx` with 1-tap quick presets (`+ Dom 10:00 AM`, `+ Mié 7:00 PM`, `+ Vie 7:00 PM`).
  3. **`CONTACTO PÚBLICO (OPCIONAL)`** — Dedicated grouped card for visitor-facing church contact (Phone, WhatsApp, Email, Website/Social — clearly marked as **public** on the church card).
  4. **`FOTOS Y VERIFICACIÓN`** — Multi-photo manager where tapping any thumbnail sets it as **Portada / Cover** (with a crisp star badge), followed by a visually distinct **private** verification card with a lock icon (`Contacto de verificación · Solo visible para administradores`) so users never confuse private verification contact with public church phone numbers.
- **Full-Width Bottom Submit Pill:** Add a comfortable Sacred Ink submit button at the bottom of the scroll view mirroring the top-right `✓` / send icon.

---

## 3. Public Church Phone Number & Ways to Reach Out (Full-Stack)

Currently D1's `churches.contact_info` is strictly **private** (admin-only verification). Visitors have no way to call, message, or visit a church's page.

### Backend (`workers/ebp-auth-sync/`)
- **New D1 Migration (`migrations/0024_church_public_contact.sql`):** Add 4 nullable columns to `churches`:
  - `public_phone TEXT` — Church phone number (formatted, ≤ 32 chars)
  - `public_whatsapp TEXT` — WhatsApp number (optional, or 1-tap toggle *"Mismo número para WhatsApp"*)
  - `public_email TEXT` — Public church email (regex-validated)
  - `public_website TEXT` — Church website / Facebook / Instagram / YouTube link (`https://` validated)
  - *(Existing `contact_info` remains 100% private and is never leaked to public clients.)*
- **Worker (`community.js` + `web-forms.js` + `schema.sql`):**
  - Return `publicPhone`, `publicWhatsapp`, `publicEmail`, `publicWebsite` in `serializeChurch()`.
  - Accept, validate, and persist all 4 fields across `POST /churches/submit`, `POST /mod/churches`, `PUT /mod/churches/:id`, `POST /churches/public-submit`, `POST /churches/:id/update-request`, `POST /churches/:id/public-update-request`, and `POST /mod/church-updates/:id/approve`.

### Mobile & Desktop UI
- **Church Detail Card (`himnario/app/churches.tsx` & `himnario/components/churches/ChurchDetailActionBar.tsx`):**
  - When a church has any public contact info, render a sleek **"Contacto"** grouped card with 1-tap action rows + long-press to copy:
    - **Llamar** (`phone.fill` → `tel:`)
    - **WhatsApp** (`message.fill` → `https://wa.me/...`)
    - **Correo** (`envelope.fill` → `mailto:`)
    - **Sitio / Redes** (`globe` → `https://...`)
- **Desktop Web Parity (`docs/churches/` & `docs/js/login.js`):** Mirror the same 4 optional public contact fields in the website's **+ Agregar iglesia**, **Sugerir actualización**, Church Detail cards, and Desktop Admin Console drawer.

---

## 4. Mobile "Sugerir Actualización" (Change Current Churches — Desktop Parity)

Desktop web (`himnarioebp.com/churches/`) already lets visitors propose edits to any existing church into D1 `church_update_requests`, and mobile iOS **Admin Moderation** (`ModerationScreen.ios.tsx`) already reviews & approves/rejects `/mod/church-updates` — only the **member submission UI + mobile auth endpoint** is missing.

### Backend (`workers/ebp-auth-sync/community.js`)
- Add authenticated **`POST /churches/:id/update-request`** (requires signed-in verified account, rate-limited `5/day` per user & `10/day` per IP, zero Turnstile friction on native iOS/Android):
  - Accepts `proposed` diff (`name`, `pastorName`, `address`, `city`, `state`, `country`, `postalCode`, `lat`, `lng`, `serviceTimes`, `publicPhone`, `publicWhatsapp`, `publicEmail`, `publicWebsite`), `photosMode` (`keep` / `add` / `replace`), `proposedPhotos` (using existing `POST /churches/photos/upload`), and optional `reason` note.
  - Inserts into `church_update_requests` (`status = 'pending'`) and sends the admin email notification — never mutates the live church row until admin approval.

### Mobile App UI (`himnario/app/churches.tsx`, `ChurchDetailActionBar.tsx`, `ModerationScreen.ios.tsx`)
- Add **"Sugerir actualización" / "Suggest update"** (`square.and.pencil`) to:
  1. `ChurchDetailActionBar`'s **`Más` (`…`)** menu on every verified church, AND
  2. A subtle, high-discoverability footer row at the bottom of the Church Detail card (*"¿Cambió algún dato? Sugerir actualización ›"*).
- Tapping it opens the redesigned solid-surface Church Form Sheet in **`suggest-update` mode**, pre-filled with that church's live data:
  - Automatically detects which fields changed and displays a green **"Modificado"** badge next to edited sections (disabling Submit until at least one field or photo actually changed).
  - Adds a clean **"Fotos"** segmented control (`Conservar` · `Agregar` · `Reemplazar`) and an optional **"¿Qué cambió? (nota)"** field.
  - Unauthenticated users get a friendly prompt to sign in before submitting.
- Update `ModerationScreen.ios.tsx` so pending update cards also preview any proposed `publicPhone` / `publicWhatsapp` / `publicEmail` / `publicWebsite` diffs cleanly before 1-tap Approve/Reject.

---

## 5. Additional High-Impact Churches UI / UX Enhancements Included

| # | Enhancement | Why It Improves UX |
| --- | --- | --- |
| **5.1** | **"Culto hoy" Quick Filter Chip** in the Churches list header | Visiting members traveling on a Sunday or Wednesday can filter to churches having service **today** in 1 tap. |
| **5.2** | **1-Tap Quick Schedule Presets** in `ChurchScheduleEditor.tsx` | Common schedules (`+ Dom 10:00 AM`, `+ Mié 7:00 PM`, `+ Vie 7:00 PM`) take 2 taps instead of 10. |
| **5.3** | **Tap-to-Set Cover Photo** in the form's photo strip | Lets submitters/admins pick which church photo leads the carousel with a star badge instead of deleting & re-uploading. |
| **5.4** | **Live Formatted Name & Servant Preview** | Subtle helper caption showing how `churchDisplayName()` and `servantDisplayName()` will render the entry (prevents accidental double prefixes). |

---

## 6. Execution & Rollout Order (Safe Production Sequence)
1. Apply D1 migration `0024_church_public_contact.sql` on live `ebp-himnario-db` (additive nullable columns — 100% backward-compatible with `v2.0.0` App Store users).
2. Update & test Worker (`community.js`, `web-forms.js`, `schema.sql`, plus regression tests in `scripts/test-church-sheet.cjs` & `scripts/test-web-forms.cjs`) → deploy Cloudflare Worker (`ebp-himnario-sync`).
3. Implement all mobile UI upgrades (`DetentSheet.tsx`, `churches.tsx`, `ChurchDetailActionBar.tsx`, `ChurchScheduleEditor.tsx`, `ModerationScreen.ios.tsx`, `LanguageContext.tsx`).
4. Implement matching desktop web public contact fields (`docs/churches/`, `docs/js/login.js`) → deploy Cloudflare Pages (`ebp-himnario` `v61` with `-SkipAudioUpload`).
5. Run full verification (`tsc --noEmit`, `eslint`, all `scripts/test-*.cjs`, `test-web-search.js`, `audit-secrets.py`), publish **`2.1.0-sdk58-1` iOS OTA #31** (`2.0.0-sdk58-1` untouched), update release docs, commit & push.
