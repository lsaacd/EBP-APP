/**
 * generate-hymn-pages.js
 * Generates static HTML preview pages for all 761 hymns and choruses in docs/hymn/{id}/ and docs/himno/{id}/.
 * Generates docs/.well-known/apple-app-site-association for iOS Universal Links.
 */
const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(REPO_ROOT, 'docs', 'data', 'hymns-data.js');
const DOCS_DIR = path.join(REPO_ROOT, 'docs');
const R2_AUDIO_BASE = 'https://audio.himnarioebp.com/';
const SITE_ORIGIN = 'https://himnarioebp.com';
const CACHE_VER = '20261204-v17';

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanExcerpt(lyrics) {
  if (!lyrics) return 'Himnario El Buen Pastor — 637 himnos y 124 estribillos con letra y audio.';
  const cleaned = lyrics
    .replace(/^((?:\d+\s*(?:er|do|ro|to|ndo|er\.|do\.|ro\.|to\.)?\s*)?coro)[:\s]*/gim, '')
    .replace(/[\/\:\*\#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 190) + (cleaned.length > 190 ? '…' : '');
}

function formatLyricsHtml(lyrics) {
  if (!lyrics) return '      <div class="hymn-share-stanza"><p>Letra disponible próximamente.</p></div>';
  const coroRegex = /^((?:\d+\s*(?:er|do|ro|to|ndo|er\.|do\.|ro\.|to\.)?\s*)?coro)[:\s]*/i;
  const stanzas = lyrics.split(/\n\s*\n/).filter(Boolean);
  let verseNum = 0;

  return stanzas.map(rawStanza => {
    const trimmed = rawStanza.trim();
    const isChorus = coroRegex.test(trimmed);
    const label = isChorus ? 'CORO' : String(++verseNum);
    const lines = isChorus ? trimmed.replace(coroRegex, '').trim() : trimmed;
    const escapedLines = escapeHtml(lines);

    return `      <div class="hymn-share-stanza${isChorus ? ' is-chorus' : ''}">
        <div class="hymn-share-stanza-lbl">${escapeHtml(label)}</div>
        <p>${escapedLines}</p>
      </div>`;
  }).join('\n');
}

const THEME_PILL_HTML = `<div class="theme-seg-pill" role="group" aria-label="Apariencia">
        <button type="button" class="theme-seg-btn" data-theme-value="dark" data-state="inactive" aria-label="Modo oscuro" title="Oscuro">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
        </button>
        <button type="button" class="theme-seg-btn" data-theme-value="system" data-state="inactive" aria-label="Tema del sistema" title="Sistema">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/></svg>
        </button>
        <button type="button" class="theme-seg-btn" data-theme-value="light" data-state="active" aria-label="Modo claro" title="Claro">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v1M12 20v1M3 12h1M20 12h1M18.364 5.636l-.707.707M6.343 17.657l-.707.707M5.636 5.636l.707.707M17.657 17.657l.707.707"/></svg>
        </button>
      </div>`;

function renderPage(hymn, prevHymn, nextHymn) {
  const isChorus = String(hymn.id).startsWith('E');
  const label = isChorus ? `Estribillo ${hymn.number}` : `Himno ${hymn.number}`;
  const fullTitle = `${label} · ${hymn.title}`;
  const excerpt = cleanExcerpt(hymn.lyrics);
  const canonicalUrl = `${SITE_ORIGIN}/hymn/${hymn.id}/`;
  const appSchemeUrl = `el-buen-pastor-himnario://hymn/${hymn.id}`;
  const webReaderUrl = `/himnos/${encodeURIComponent(hymn.id)}`;
  const coverUrl = `${SITE_ORIGIN}/images/hymn-cover.png`;
  const audioUrl = hymn.hasAudio && hymn.audioFile ? `${R2_AUDIO_BASE}${hymn.audioFile}` : null;
  const lyricsHtml = formatLyricsHtml(hymn.lyrics);
  const kickerParts = [label.toUpperCase(), ...(Array.isArray(hymn.categories) ? hymn.categories.slice(0, 2).map(c => String(c).toUpperCase()) : [])];
  const kicker = kickerParts.join(' · ');

  const prevLink = prevHymn
    ? `<a class="ch-btn-secondary" href="../${prevHymn.id}/" title="${escapeHtml(prevHymn.title)}">← ${String(prevHymn.id).startsWith('E') ? 'Estribillo' : 'Himno'} ${prevHymn.number}</a>`
    : '<span></span>';
  const nextLink = nextHymn
    ? `<a class="ch-btn-secondary" href="../${nextHymn.id}/" title="${escapeHtml(nextHymn.title)}">${String(nextHymn.id).startsWith('E') ? 'Estribillo' : 'Himno'} ${nextHymn.number} →</a>`
    : '<span></span>';

  const audioSectionHtml = audioUrl ? `
    <section class="hymn-audio-capsule" aria-label="Reproductor de grabación">
      <div class="hymn-audio-row">
        <button id="hp-play" class="hymn-audio-play" type="button" aria-label="Reproducir grabación">
          <svg id="hp-ico-play" viewBox="0 0 24 24"><polygon points="8,5 19,12 8,19"/></svg>
          <svg id="hp-ico-pause" viewBox="0 0 24 24" style="display:none"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
        </button>
        <div class="hymn-audio-mid">
          <span class="hymn-audio-label">GRABACIÓN DISPONIBLE</span>
          <input id="hp-seek" class="hymn-audio-range" type="range" min="0" max="100" value="0" aria-label="Progreso de audio">
          <div class="hymn-audio-times"><span id="hp-cur">0:00</span><span id="hp-dur">--:--</span></div>
        </div>
      </div>
      <audio id="hp-audio" preload="metadata" src="${escapeHtml(audioUrl)}"></audio>
      ${hymn.audioCredit?.name ? `
      <div class="hymn-audio-credit">
        <span>Voz: ${escapeHtml(hymn.audioCredit.name)}</span>
        ${hymn.audioCredit.url ? `<a href="${escapeHtml(hymn.audioCredit.url)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>` : ''}
      </div>` : ''}
    </section>` : '';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(fullTitle)} — Himnario El Buen Pastor</title>
  <meta name="description" content="${escapeHtml(excerpt)}">
  <link rel="canonical" href="${canonicalUrl}">
  <link rel="icon" href="/images/branding/fav-ebp.ico">

  <!-- Open Graph / WhatsApp / Facebook / iMessage -->
  <meta property="og:site_name" content="Himnario El Buen Pastor">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(excerpt)}">
  <meta property="og:type" content="music.song">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${coverUrl}">
  <meta property="og:image:width" content="1024">
  <meta property="og:image:height" content="1024">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:alt" content="Portada del Himnario El Buen Pastor">
  <meta property="og:locale" content="es_ES">
  ${audioUrl ? `<meta property="og:audio" content="${escapeHtml(audioUrl)}">
  <meta property="og:audio:type" content="audio/mp4">
  <meta property="music:musician" content="Himnario El Buen Pastor">` : ''}

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(fullTitle)} — Himnario El Buen Pastor">
  <meta name="twitter:description" content="${escapeHtml(excerpt)}">
  <meta name="twitter:image" content="${coverUrl}">
  <meta name="twitter:image:alt" content="Portada del Himnario El Buen Pastor">

  <!-- Apple Smart App Banner & Deep Linking -->
  <meta name="apple-itunes-app" content="app-id=6794435414, app-argument=${appSchemeUrl}">
  <meta name="theme-color" content="#6e1619">

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Host+Grotesk:ital,wght@0,400..800;1,700..800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400;1,6..72,600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/unified.css?v=${CACHE_VER}">
  <link rel="stylesheet" href="/css/preview-page.css?v=${CACHE_VER}">
  <script defer src="/js/unified.js?v=${CACHE_VER}"></script>
</head>
<body>
  <div class="cwb-nav-shell">
    <header class="website-header cwb-pill">
      <div class="cwb-grid">
        <div class="cwb-left">
          <a class="cwb-brand" href="/" aria-label="El Buen Pastor, inicio">
            <img class="cwb-brand-svg logo-light" src="/images/branding/ebp-logo-light-on-web.svg" alt="El Buen Pastor" width="207" height="42">
            <img class="cwb-brand-svg logo-dark" src="/images/branding/ebp-logo-dark-on-web.svg" alt="El Buen Pastor" width="207" height="42">
          </a>
        </div>
        <div class="cwb-center">
          <nav class="cwb-nav" aria-label="Principal">
            <span class="cwb-nav-pill-bg" aria-hidden="true"></span>
            <a data-page="inicio" href="/" data-i18n="nav_home">Inicio</a>
            <a data-page="himnos" href="/himnos" data-i18n="nav_hymns">Himnos</a>
            <a data-page="favoritos" href="/favoritos" data-i18n="nav_favorites">Favoritos</a>
            <a href="/churches/" data-i18n="nav_churches">Iglesias</a>
            <a href="/support" data-i18n="nav_support">Soporte</a>
          </nav>
        </div>
        <div class="cwb-right">
          <div class="cwb-desktop-actions">
            <a class="cwb-search-btn" href="/himnos" aria-label="Buscar en el himnario" style="text-decoration:none">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
              <span class="cwb-kbds"><kbd>⌘</kbd><kbd>K</kbd></span>
            </a>
            <button id="lang-toggle" class="lang-toggle" type="button" aria-label="Switch to English">EN</button>
            <a class="cwb-cta-desktop" href="/app/" data-i18n="nav_download">Descargar</a>
          </div>
          <div class="cwb-mobile-actions">
            <button id="cwb-menu-open" class="cwb-menu-trigger" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="cwb-drawer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  </div>

  <div id="cwb-backdrop" class="cwb-backdrop" aria-hidden="true"></div>
  <aside id="cwb-drawer" class="cwb-drawer" role="dialog" aria-modal="true" aria-label="Menú" aria-hidden="true">
    <div class="cwb-drawer-handle" aria-hidden="true"></div>
    <div class="cwb-drawer-head">
      <h2>Menú</h2>
      <button id="cwb-menu-close" class="cwb-drawer-close" type="button" aria-label="Cerrar menú">×</button>
    </div>
    <div class="cwb-drawer-body">
      <div class="cwb-drawer-group">
        <p class="cwb-drawer-label">Himnario</p>
        <a class="cwb-drawer-item" href="/"><span class="cwb-drawer-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg></span><span><strong>Inicio</strong><small>Vista principal</small></span></a>
        <a class="cwb-drawer-item" href="/himnos"><span class="cwb-drawer-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg></span><span><strong>Himnos e Índice</strong><small>637 himnos, 124 estribillos y A–Z</small></span></a>
        <a class="cwb-drawer-item" href="/favoritos"><span class="cwb-drawer-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg></span><span><strong>Favoritos</strong><small>Tus alabanzas y listas</small></span></a>
        <a class="cwb-drawer-item" href="/churches/"><span class="cwb-drawer-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></span><span><strong>Iglesias</strong><small>Mapa verificado y horarios</small></span></a>
        <a class="cwb-drawer-item" href="/support"><span class="cwb-drawer-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg></span><span><strong>Soporte</strong><small>Ayuda, preguntas y reportes</small></span></a>
      </div>
      <div class="cwb-drawer-group">
        <p class="cwb-drawer-label">Aplicación</p>
        <a class="cwb-drawer-item" href="/app/"><span class="cwb-drawer-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16"/></svg></span><span><strong>Descargar la aplicación</strong><small>iPhone, iPad y Android · v2.0</small></span></a>
      </div>
      <div class="cwb-drawer-group">
        <p class="cwb-drawer-label">Apariencia e idioma</p>
        <div class="cwb-drawer-row">${THEME_PILL_HTML}<button id="cwb-drawer-lang" class="cwb-drawer-lang" type="button">ES / EN</button></div>
      </div>
    </div>
  </aside>

  <main class="hymn-share-wrap">
    <article class="hymn-share-hero">
      <img class="hymn-share-art" src="/images/hymn-cover.png" alt="Portada Himnario El Buen Pastor" width="108" height="108">
      <p class="hymn-share-kicker">${escapeHtml(kicker)}</p>
      <h1 class="hymn-share-title">${escapeHtml(hymn.title)}</h1>
      ${(hymn.author || hymn.reference) ? `<p style="margin:0 0 16px;font:400 14px/1.5 var(--font-sans);color:var(--muted)">${[hymn.author ? `Autor: ${escapeHtml(hymn.author)}` : '', hymn.reference ? `Ref.: ${escapeHtml(hymn.reference)}` : ''].filter(Boolean).join(' · ')}</p>` : ''}
      <div class="hymn-share-actions">
        <a class="ch-btn-primary" href="${appSchemeUrl}" id="open-app-btn">Abrir en la app</a>
        <a class="ch-btn-secondary" href="${webReaderUrl}">Abrir en himnario web</a>
      </div>
    </article>

    ${audioSectionHtml}

    <section class="hymn-share-lyrics" aria-label="Letra de la alabanza">
${lyricsHtml}
    </section>

    <nav style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin:28px 0 8px" aria-label="Navegación de alabanzas">
      ${prevLink}
      ${nextLink}
    </nav>

    <section class="hymn-share-cta-foot">
      <h2>Lleva las 761 alabanzas sin conexión</h2>
      <p>Descarga la aplicación oficial gratis para leer y escuchar en cualquier lugar, o sigue explorando en la web.</p>
      <div class="platform-strip" aria-label="Plataformas disponibles">
        <p class="platform-strip-label">Disponible en iOS, iPadOS, Android y Web</p>
        <div class="platform-icons" aria-hidden="true">
          <span class="platform-ico" title="iPhone y Android"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.5 5.2h3"/><path d="M10.2 18.8h3.6"/></svg></span>
          <span class="platform-ico" title="iPad"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2.5" width="16" height="19" rx="2.6"/><path d="M10.2 18.8h3.6"/></svg></span>
          <span class="platform-ico" title="Web"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5V6.6A2.1 2.1 0 0 1 6.6 4.5h10.8a2.1 2.1 0 0 1 2.1 2.1v9.9"/><path d="M2.2 17.5h19.6a.7.7 0 0 1 .7.7v.3a1.5 1.5 0 0 1-1.5 1.5H3a1.5 1.5 0 0 1-1.5-1.5v-.3a.7.7 0 0 1 .7-.7Z"/><path d="M10.2 6.8h3.6"/></svg></span>
        </div>
      </div>
      <div class="hymn-share-actions">
        <a class="ch-btn-primary" href="/app/">Descargar la app</a>
        <a class="ch-btn-secondary" href="/himnos">Ver todos los himnos →</a>
      </div>
    </section>
  </main>

  <footer class="v2-footer">
    <div class="v2-footer-left">
      <span>© 2026 Himnario El Buen Pastor</span>
      <a href="/app/">App</a>
      <a href="/support">Soporte</a>
      <a href="/identidad">Identidad</a>
      <a href="/feedback">Comentarios</a>
      <a href="/privacy">Privacidad</a>
      <a href="/terms">Términos</a>
    </div>
    ${THEME_PILL_HTML}
  </footer>

  <script>
  (() => {
    const a = document.getElementById('hp-audio');
    const btn = document.getElementById('hp-play');
    const pIco = document.getElementById('hp-ico-play');
    const sIco = document.getElementById('hp-ico-pause');
    const seek = document.getElementById('hp-seek');
    const cur = document.getElementById('hp-cur');
    const dur = document.getElementById('hp-dur');
    const fmt = t => Number.isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '--:--';
    btn?.addEventListener('click', () => { if (!a) return; if (a.paused) a.play().catch(() => {}); else a.pause(); });
    a?.addEventListener('play', () => { if (pIco) pIco.style.display = 'none'; if (sIco) sIco.style.display = 'block'; btn?.setAttribute('aria-label', 'Pausar grabación'); });
    a?.addEventListener('pause', () => { if (pIco) pIco.style.display = 'block'; if (sIco) sIco.style.display = 'none'; btn?.setAttribute('aria-label', 'Reproducir grabación'); });
    a?.addEventListener('ended', () => { a.currentTime = 0; });
    a?.addEventListener('loadedmetadata', () => { if (dur) dur.textContent = fmt(a.duration); });
    a?.addEventListener('timeupdate', () => {
      if (cur) cur.textContent = fmt(a.currentTime);
      if (a.duration && seek && !seek.matches(':active')) seek.value = String((a.currentTime / a.duration) * 100);
    });
    seek?.addEventListener('input', () => { if (a && Number.isFinite(a.duration)) a.currentTime = (Number(seek.value) / 100) * a.duration; });
  })();
  </script>
</body>
</html>
`;
}

function generateAppleAssociation() {
  const wellKnownDir = path.join(DOCS_DIR, '.well-known');
  if (!fs.existsSync(wellKnownDir)) {
    fs.mkdirSync(wellKnownDir, { recursive: true });
  }

  // Modern Apple App Site Association (iOS 13–27 Universal Links)
  const aasa = {
    applinks: {
      apps: [],
      details: [
        {
          appIDs: ["VV6BQ35L5N.com.elbuenpastor"],
          components: [
            { "/": "/h/*", comment: "Short hymn deep links" },
            { "/": "/hymn/*", comment: "English hymn share links" },
            { "/": "/himno/*", comment: "Spanish hymn share links" },
            { "/": "/member/*", comment: "Member profile share links" },
            { "/": "/member", "?": { "id": "?*" }, comment: "Member profile query links" },
            { "/": "/member/", "?": { "id": "?*" }, comment: "Member profile query links (trailing slash)" },
            { "/": "/churches", comment: "Churches map & share links" },
            { "/": "/churches/", comment: "Churches directory & share links" },
            { "/": "/churches/*", comment: "Direct church path links" }
          ]
        }
      ]
    },
    webcredentials: {
      apps: [
        "VV6BQ35L5N.com.elbuenpastor"
      ]
    }
  };

  const aasaPath = path.join(wellKnownDir, 'apple-app-site-association');
  fs.writeFileSync(aasaPath, JSON.stringify(aasa, null, 2), 'utf8');
  console.log(`[OK] Generated Apple App Site Association: ${aasaPath}`);
}

function main() {
  console.log('Reading database from', DATA_FILE);
  const fileContent = fs.readFileSync(DATA_FILE, 'utf8');
  const jsonStr = fileContent.replace(/^\s*window\.HYMNS_DB\s*=\s*/, '').replace(/;\s*$/, '');
  const db = JSON.parse(jsonStr);
  const hymns = db.hymns;
  console.log(`Found ${hymns.length} total songs.`);

  let createdCount = 0;

  for (let i = 0; i < hymns.length; i++) {
    const hymn = hymns[i];
    const prevHymn = i > 0 ? hymns[i - 1] : null;
    const nextHymn = i < hymns.length - 1 ? hymns[i + 1] : null;

    const htmlContent = renderPage(hymn, prevHymn, nextHymn);

    // 1. docs/hymn/{id}/index.html
    const hymnDir = path.join(DOCS_DIR, 'hymn', String(hymn.id));
    if (!fs.existsSync(hymnDir)) fs.mkdirSync(hymnDir, { recursive: true });
    fs.writeFileSync(path.join(hymnDir, 'index.html'), htmlContent, 'utf8');

    // 2. docs/himno/{id}/index.html (Spanish alias)
    const himnoDir = path.join(DOCS_DIR, 'himno', String(hymn.id));
    if (!fs.existsSync(himnoDir)) fs.mkdirSync(himnoDir, { recursive: true });
    fs.writeFileSync(path.join(himnoDir, 'index.html'), htmlContent, 'utf8');

    createdCount++;
  }

  console.log(`[OK] Successfully generated ${createdCount} hymn pages in /hymn/ and /himno/!`);

  // Generate Apple App Site Association
  generateAppleAssociation();
}

main();
