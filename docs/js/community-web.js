/* =========================================================================
   EBP Web Comunidad Hub (`/comunidad/`)
   Live 3-Channel Church Community & Testimonies (1:1 synced with iOS v2.1.0)
   - Channels: `church-testimonios`, `church-himnos`, `church-oracion`
   - Cross-free editorial SVG channel illustrations (zero crosses, zero music notes)
   - Clickable `[Himno #364]` / `[Coro E12]` Hymn Slip cards + `+ Himno` tag picker
   - Strict login-only gate (0 Worker API calls while signed out)
   ========================================================================= */
(() => {
  'use strict';

  const AVATAR_PREFIX = 'https://audio.himnarioebp.com/';
  const CHANNELS = ['church-testimonios', 'church-himnos', 'church-oracion'];
  const HYMN_TAG_PREFIX_RE = /^\s*\[(?:Himno|Hymn|Coro|Chorus)\s*#?\s*(E?\d+(?:\s*[A-Za-z])?)\]\s*/i;
  const HEART_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  const HEART_FILLED_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';

  const COPY = {
    es: {
      eyebrow: 'IGLESIA Y HERMANDAD',
      title: 'Comunidad y Testimonios',
      lead: 'Comparte testimonios, himnos que fortalecieron tu fe y peticiones de oración con la hermandad en tiempo real.',
      channels: {
        'church-testimonios': 'Testimonios',
        'church-himnos': 'Himnos',
        'church-oracion': 'Peticiones',
      },
      prompts: {
        'church-testimonios': 'Comparte un testimonio o motivo de gratitud con la iglesia.',
        'church-himnos': 'Comparte qué alabanza te fortaleció hoy o etiqueta un himno.',
        'church-oracion': 'Comparte una petición para que la hermandad ore contigo.',
      },
      placeholders: {
        'church-testimonios': 'Comparte un testimonio o agradecimiento…',
        'church-himnos': 'Comparte una reflexión sobre un himno…',
        'church-oracion': 'Escribe tu petición de oración…',
      },
      sortNewest: 'Recientes',
      sortTop: 'Populares',
      guestTitle: 'Inicia sesión para participar',
      guestBody: 'Entra con tu cuenta de Himnario El Buen Pastor para leer mensajes, dar me gusta, responder y compartir testimonios o peticiones.',
      guestCta: 'Iniciar sesión',
      verifyPrompt: 'Verifica tu correo electrónico para participar en Comunidad.',
      verifyCta: 'Ir a mi cuenta',
      ugcPrompt: 'Para publicar en Comunidad, confirma que compartirás con respeto, sin enlaces externos ni lenguaje ofensivo.',
      ugcAccept: 'Aceptar normas',
      tagHymnBtn: '+ Himno',
      tagPickerPlaceholder: 'Buscar himno o estribillo por número o título…',
      tagRemoveAria: 'Quitar himno etiquetado',
      hymnLabel: n => `Himno #${n}`,
      chorusLabel: n => `Coro ${n}`,
      postBtn: 'Publicar',
      postingBtn: 'Publicando…',
      saveBtn: 'Guardar',
      savingBtn: 'Guardando…',
      cancelBtn: 'Cancelar',
      replyBtn: 'Responder',
      replyPlaceholder: 'Escribe una respuesta…',
      editBtn: 'Editar',
      editedTag: '(editado)',
      deleteBtn: 'Eliminar',
      reportBtn: 'Reportar',
      reportedMsg: 'Reporte enviado para revisión.',
      deletedMsg: 'Mensaje eliminado.',
      updatedMsg: 'Mensaje actualizado.',
      loading: 'Cargando comunidad…',
      empty: 'Aún no hay mensajes en este canal. ¡Sé el primero en compartir!',
      loadMore: 'Cargar más mensajes',
      countLabel: n => `${n} ${n === 1 ? 'mensaje' : 'mensajes'}`,
      wordsLeft: n => `${n} / 100 palabras`,
      errLimit: 'Máximo 100 palabras (1,000 caracteres).',
      errContent: 'Solo texto sin enlaces externos ni lenguaje inapropiado.',
      errDuplicate: 'Ya publicaste ese mensaje hace un momento.',
      errRate: 'Has publicado muy rápido. Espera un momento e inténtalo de nuevo.',
      errGeneric: 'No pudimos completar esta acción ahora mismo.',
      errLoad: 'No se pudieron cargar los mensajes en este momento.',
      confirmDelete: '¿Eliminar este mensaje?',
      confirmReport: '¿Reportar este mensaje para revisión de administración?',
    },
    en: {
      eyebrow: 'CHURCH & FELLOWSHIP',
      title: 'Community & Testimonies',
      lead: 'Share testimonies, hymns that strengthened your faith, and prayer requests with brothers and sisters in real time.',
      channels: {
        'church-testimonios': 'Testimonies',
        'church-himnos': 'Hymns',
        'church-oracion': 'Prayer',
      },
      prompts: {
        'church-testimonios': 'Share a testimony or praise report with the congregation.',
        'church-himnos': 'Share a hymn that strengthened you today or tag one below.',
        'church-oracion': 'Share a prayer request so brothers and sisters can pray with you.',
      },
      placeholders: {
        'church-testimonios': 'Share a testimony or gratitude…',
        'church-himnos': 'Share a reflection about a hymn…',
        'church-oracion': 'Write your prayer request…',
      },
      sortNewest: 'Newest',
      sortTop: 'Popular',
      guestTitle: 'Sign in to join Community',
      guestBody: 'Sign in with your Himnario El Buen Pastor account to read posts, like, reply, and share testimonies or prayer requests.',
      guestCta: 'Sign in',
      verifyPrompt: 'Verify your email address to participate in Community.',
      verifyCta: 'Go to my account',
      ugcPrompt: 'To post in Community, please agree to share respectfully without external links or offensive language.',
      ugcAccept: 'Accept guidelines',
      tagHymnBtn: '+ Hymn',
      tagPickerPlaceholder: 'Search hymn or chorus by number or title…',
      tagRemoveAria: 'Remove tagged hymn',
      hymnLabel: n => `Hymn #${n}`,
      chorusLabel: n => `Chorus ${n}`,
      postBtn: 'Post',
      postingBtn: 'Posting…',
      saveBtn: 'Save',
      savingBtn: 'Saving…',
      cancelBtn: 'Cancel',
      replyBtn: 'Reply',
      replyPlaceholder: 'Write a reply…',
      editBtn: 'Edit',
      editedTag: '(edited)',
      deleteBtn: 'Delete',
      reportBtn: 'Report',
      reportedMsg: 'Report sent for moderation.',
      deletedMsg: 'Message deleted.',
      updatedMsg: 'Message updated.',
      loading: 'Loading community…',
      empty: 'No messages in this channel yet. Be the first to share!',
      loadMore: 'Load more messages',
      countLabel: n => `${n} ${n === 1 ? 'post' : 'posts'}`,
      wordsLeft: n => `${n} / 100 words`,
      errLimit: 'Maximum 100 words (1,000 characters).',
      errContent: 'Plain text only — no external links or offensive language.',
      errDuplicate: 'You already posted that message just a moment ago.',
      errRate: 'You are posting too quickly. Please wait a moment and try again.',
      errGeneric: 'Could not complete that action right now.',
      errLoad: 'Could not load messages right now.',
      confirmDelete: 'Delete this message?',
      confirmReport: 'Report this message for admin review?',
    },
  };

  // Cross-free architectural & bookplate SVG banners matching iOS CommunityChannelArtwork.tsx
  function channelBannerSvg(channelId, dark) {
    const s = `${channelId}-${dark ? 'd' : 'l'}`;
    if (channelId === 'church-testimonios') {
      const bgStart = dark ? '#2B191D' : '#F3EEE6';
      const bgEnd = dark ? '#160D0F' : '#E3D9CA';
      const facadeFill = dark ? '#3B272B' : '#FAF6EF';
      const facadeTrim = dark ? '#594045' : '#CFC2AF';
      const archFrame = dark ? '#26171A' : '#B5A590';
      const stepFill = dark ? '#2F1D21' : '#EFE7DA';
      return `<svg viewBox="0 0 280 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="bg-${s}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient>
          <linearGradient id="door-${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${dark ? '#F3C77C' : '#F5CE8E'}"/><stop offset="100%" stop-color="${dark ? '#C2733C' : '#D68D47'}"/></linearGradient>
        </defs>
        <rect width="280" height="176" fill="url(#bg-${s})"/>
        <polygon points="12,0 96,0 56,176 -28,176" fill="${dark ? '#F0C786' : '#FFFFFF'}" opacity="${dark ? '0.04' : '0.32'}"/>
        <g transform="translate(154,24)">
          <rect x="8" y="14" width="104" height="9" rx="2.5" fill="${facadeTrim}"/>
          <rect x="14" y="23" width="92" height="96" rx="3" fill="${facadeFill}"/>
          <rect x="20" y="28" width="11" height="91" rx="1.5" fill="${facadeTrim}" opacity="0.55"/>
          <rect x="89" y="28" width="11" height="91" rx="1.5" fill="${facadeTrim}" opacity="0.55"/>
          <path d="M 39 119 L 39 67 Q 40 46 60 39 Q 80 46 81 67 L 81 119 Z" fill="${archFrame}"/>
          <path d="M 44 119 L 44 69 Q 45 52 60 46 Q 75 52 76 69 L 76 119 Z" fill="url(#door-${s})"/>
          <ellipse cx="60" cy="76" rx="12" ry="18" fill="#FFF4D8" opacity="${dark ? '0.24' : '0.34'}"/>
          <rect x="4" y="119" width="112" height="8" rx="2" fill="${stepFill}"/>
          <rect x="-6" y="127" width="132" height="9" rx="2" fill="${facadeTrim}" opacity="0.65"/>
        </g>
      </svg>`;
    }
    if (channelId === 'church-himnos') {
      const bgStart = dark ? '#65161A' : '#7C1A20';
      const bgMid = dark ? '#4A0F13' : '#5E1115';
      const bgEnd = dark ? '#2D080A' : '#3E0A0D';
      const pageLeft = dark ? '#EFE7DC' : '#FCF8F1';
      const pageRight = dark ? '#DED3C4' : '#F0E6D8';
      return `<svg viewBox="0 0 280 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="bg-${s}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="55%" stop-color="${bgMid}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient>
        </defs>
        <rect width="280" height="176" fill="url(#bg-${s})"/>
        <g opacity="0.08" fill="#FDF9F2"><path d="M 10 -8 Q 48 22 68 68 Q 30 48 10 -8 Z"/><path d="M -12 36 Q 32 28 66 56 Q 28 68 -12 36 Z"/></g>
        <g transform="translate(154,42)">
          <ellipse cx="58" cy="104" rx="52" ry="10" fill="#180304" opacity="0.42"/>
          <path d="M 4 32 L 58 40 L 112 32 L 114 96 L 58 105 L 2 96 Z" fill="${dark ? '#290709' : '#3A090C'}"/>
          <path d="M 8 30 L 58 38 L 108 30 L 108 92 L 58 100 L 8 92 Z" fill="#551216"/>
          <path d="M 11 24 Q 34 21 58 32 L 58 91 Q 34 83 11 87 Z" fill="${pageLeft}"/>
          <path d="M 105 24 Q 82 21 58 32 L 58 91 Q 82 83 105 87 Z" fill="${pageRight}"/>
          <rect x="56.8" y="32" width="2.4" height="59" fill="#C5B5A2" opacity="0.8"/>
          <rect x="19" y="39" width="27" height="3" rx="1.5" fill="#8C7B6B" opacity="0.58"/>
          <rect x="19" y="47" width="23" height="2.6" rx="1.3" fill="#8C7B6B" opacity="0.42"/>
          <rect x="19" y="54" width="26" height="2.6" rx="1.3" fill="#8C7B6B" opacity="0.42"/>
          <rect x="68" y="39" width="26" height="3" rx="1.5" fill="#6E1619" opacity="0.62"/>
          <rect x="68" y="47" width="27" height="2.6" rx="1.3" fill="#8C7B6B" opacity="0.42"/>
          <rect x="68" y="54" width="22" height="2.6" rx="1.3" fill="#8C7B6B" opacity="0.42"/>
          <polygon points="49,89 56.5,91 56.5,112 52.8,106.5 49,112" fill="#E8BE78"/>
        </g>
      </svg>`;
    }
    const bgStart = dark ? '#9C5C24' : '#CA823D';
    const bgMid = dark ? '#743F15' : '#A66026';
    const bgEnd = dark ? '#4B260A' : '#7D3F15';
    const archStone = dark ? '#47250D' : '#6A3512';
    const sillFill = dark ? '#F0DFC8' : '#FCF7EE';
    return `<svg viewBox="0 0 280 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="bg-${s}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="55%" stop-color="${bgMid}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient>
        <linearGradient id="glass-${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFF2CE"/><stop offset="62%" stop-color="#F5C375"/><stop offset="100%" stop-color="#DB8A3E"/></linearGradient>
      </defs>
      <rect width="280" height="176" fill="url(#bg-${s})"/>
      <circle cx="216" cy="78" r="68" fill="none" stroke="#FFF4D8" stroke-width="1.2" opacity="0.16"/>
      <circle cx="216" cy="78" r="96" fill="none" stroke="#FFF4D8" stroke-width="1" opacity="0.1"/>
      <g transform="translate(168,22)">
        <path d="M 12 126 L 12 56 Q 14 26 48 12 Q 82 26 84 56 L 84 126 Z" fill="${archStone}" opacity="0.78"/>
        <path d="M 19 124 L 19 58 Q 21 33 48 21 Q 75 33 77 58 L 77 124 Z" fill="url(#glass-${s})"/>
        <rect x="37" y="29" width="3" height="95" fill="${archStone}" opacity="0.45"/>
        <rect x="56" y="29" width="3" height="95" fill="${archStone}" opacity="0.45"/>
        <rect x="4" y="124" width="88" height="8" rx="3" fill="${sillFill}" opacity="0.92"/>
      </g>
    </svg>`;
  }

  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined && txt !== null) n.textContent = String(txt);
    return n;
  };
  const getLang = () => (window.EBPLang?.get?.() === 'en' ? 'en' : 'es');
  const tr = () => COPY[getLang()] || COPY.es;
  const isDark = () => document.body.classList.contains('dark');
  const isSignedIn = () => Boolean(window.EBPAuth?.isSignedIn?.());
  const countWords = s => {
    const t = String(s || '').trim();
    return t ? t.split(/\s+/u).filter(Boolean).length : 0;
  };
  const makeRequestId = () =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `web-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

  function parseHymnTagFromBody(rawBody) {
    if (!rawBody) return { hymnId: null, cleanBody: '' };
    const m = String(rawBody).match(HYMN_TAG_PREFIX_RE);
    if (!m) return { hymnId: null, cleanBody: String(rawBody) };
    const rawToken = m[1].trim().replace(/\s+/g, ' ');
    const isChorus = /^e\d+$/i.test(rawToken);
    const normalizedId = isChorus
      ? `E${rawToken.slice(1)}`
      : rawToken.replace(/^(\d+)\s*([a-z])$/i, (_x, n, l) => `${n} ${l.toUpperCase()}`);
    return { hymnId: normalizedId, cleanBody: String(rawBody).slice(m[0].length).trimStart() };
  }

  function formatBodyWithHymnTag(hymnId, body) {
    const trimmed = String(body || '').trim();
    if (!hymnId) return trimmed;
    const cleanId = String(hymnId).trim();
    if (!cleanId) return trimmed;
    const isChorus = /^E\d+$/i.test(cleanId);
    const tag = isChorus ? `[Coro ${cleanId.toUpperCase()}]` : `[Himno #${cleanId}]`;
    return trimmed ? `${tag} ${trimmed}` : tag;
  }

  function getHymnsList() {
    if (Array.isArray(window.HYMNS_DB?.hymns)) return window.HYMNS_DB.hymns;
    if (Array.isArray(window.HYMNS_DATA)) return window.HYMNS_DATA;
    return [];
  }

  function findHymnById(rawId) {
    const clean = String(rawId || '').trim();
    const list = getHymnsList();
    if (!clean || !list.length) return null;
    const upper = clean.toUpperCase();
    return list.find(h => String(h.id) === clean || String(h.id).toUpperCase() === upper) || null;
  }

  function formatRelative(ts) {
    if (!ts) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
    const en = getLang() === 'en';
    if (diffSec < 60) return en ? 'now' : 'ahora';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
    const days = Math.floor(diffSec / 86400);
    if (days < 7) return `${days}d`;
    try {
      return new Date(Number(ts)).toLocaleDateString(en ? 'en-US' : 'es-MX', { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  }

  const params = new URLSearchParams(location.search);
  const rawParamChannel = params.get('channel');
  const rawParamHymn = (params.get('hymnId') || '').trim();
  let activeChannel = CHANNELS.includes(rawParamChannel)
    ? rawParamChannel
    : rawParamHymn
      ? 'church-himnos'
      : 'church-testimonios';
  let taggedHymnId = rawParamHymn || null;
  let sortMode = 'newest';
  let comments = [];
  let nextCursor = null;
  let loading = false;
  let loadErr = false;
  let pickerOpen = false;
  let seq = 0;
  const channelCounts = {};

  function setStatus(msg, ok = false) {
    const elStatus = $('cw-status');
    if (!elStatus) return;
    elStatus.textContent = msg || '';
    elStatus.hidden = !msg;
    elStatus.classList.toggle('is-ok', !!ok);
  }

  function updateUrlState() {
    try {
      const qs = new URLSearchParams();
      qs.set('channel', activeChannel);
      if (taggedHymnId && activeChannel === 'church-himnos') qs.set('hymnId', taggedHymnId);
      history.replaceState(null, '', `/comunidad/?${qs.toString()}`);
    } catch {}
  }

  function renderChannelCards() {
    const host = $('cw-channels');
    if (!host) return;
    const d = tr();
    const dark = isDark();
    host.replaceChildren();
    CHANNELS.forEach(chId => {
      const card = el(
        'button',
        `cw-ch-card ${chId === 'church-testimonios' ? 'is-light-art' : 'is-dark-art'}${chId === activeChannel ? ' is-active' : ''}`,
      );
      card.type = 'button';
      card.setAttribute('role', 'tab');
      card.setAttribute('aria-selected', String(chId === activeChannel));

      const art = el('span', 'cw-ch-art');
      art.innerHTML = channelBannerSvg(chId, dark);

      const ov = el('span', 'cw-ch-overlay');
      const count = channelCounts[chId];
      const pill = el('span', 'cw-ch-pill', typeof count === 'number' ? d.countLabel(count) : d.channels[chId]);
      if (typeof count !== 'number') pill.style.visibility = 'hidden';
      const title = el('span', 'cw-ch-title', d.channels[chId]);
      ov.append(pill, title);
      card.append(art, ov);

      card.addEventListener('click', () => {
        if (activeChannel === chId) return;
        activeChannel = chId;
        comments = [];
        nextCursor = null;
        setStatus('');
        updateUrlState();
        syncStaticCopy();
        renderChannelCards();
        if (isSignedIn()) void fetchComments(false);
      });
      host.appendChild(card);
    });
  }

  function renderTaggedChip() {
    const row = $('cw-tag-row');
    if (!row) return;
    row.replaceChildren();
    if (!taggedHymnId) {
      row.hidden = true;
      return;
    }
    const d = tr();
    const hymn = findHymnById(taggedHymnId);
    const isChorus = /^E\d+$/i.test(taggedHymnId);
    const label = isChorus ? d.chorusLabel(taggedHymnId.toUpperCase()) : d.hymnLabel(taggedHymnId);
    const chip = el('div', 'hc-tag-chip');
    chip.append(el('span', 'hc-tag-num', label));
    if (hymn?.title) chip.append(el('span', 'hc-tag-title', hymn.title));
    const rm = el('button', 'hc-tag-rm');
    rm.type = 'button';
    rm.setAttribute('aria-label', d.tagRemoveAria);
    rm.innerHTML = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5"/></svg>';
    rm.addEventListener('click', () => {
      taggedHymnId = null;
      renderTaggedChip();
      updateWordCount();
    });
    chip.appendChild(rm);
    row.appendChild(chip);
    row.hidden = false;
  }

  function renderTagPickerResults(query) {
    const box = $('cw-tag-results');
    if (!box) return;
    box.replaceChildren();
    const list = getHymnsList();
    const qRaw = String(query || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const q = qRaw.replace(/^#/, '');
    const filtered = !q
      ? list.slice(0, 14)
      : list
          .map(h => {
            const idLow = String(h.id || '').toLowerCase();
            const numLow = String(h.number || '').toLowerCase();
            const titleLow = String(h.title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            let rank = 99;
            if (idLow === q) rank = 0;
            else if (numLow === q) rank = 1;
            else if (idLow.startsWith(q) || numLow.startsWith(q)) rank = 2;
            else if (titleLow.includes(q)) rank = 3;
            return { h, rank };
          })
          .filter(x => x.rank < 99)
          .sort((a, b) => a.rank - b.rank)
          .slice(0, 16)
          .map(x => x.h);
    if (!filtered.length) {
      box.appendChild(el('p', 'hc-picker-empty', getLang() === 'en' ? 'No matching hymns' : 'Sin coincidencias'));
      return;
    }
    filtered.forEach(h => {
      const btn = el('button', 'hc-picker-item');
      btn.type = 'button';
      btn.append(el('span', 'hc-picker-num', String(h.id)), el('span', 'hc-picker-title', h.title || ''));
      btn.addEventListener('click', () => {
        taggedHymnId = String(h.id);
        pickerOpen = false;
        $('cw-tag-picker').hidden = true;
        renderTaggedChip();
        updateWordCount();
        $('cw-textarea')?.focus();
      });
      box.appendChild(btn);
    });
  }

  function updateWordCount() {
    const wc = $('cw-word-count');
    const ta = $('cw-textarea');
    if (!wc || !ta) return;
    const full = formatBodyWithHymnTag(taggedHymnId, ta.value);
    const w = countWords(full);
    wc.textContent = tr().wordsLeft(w);
    wc.classList.toggle('is-over', w > 100 || full.length > 1000);
  }

  function syncStaticCopy() {
    const d = tr();
    document.documentElement.lang = getLang();
    $('cw-eyebrow').textContent = d.eyebrow;
    $('cw-title').textContent = d.title;
    $('cw-lead').textContent = d.lead;
    $('cw-active-name').textContent = d.channels[activeChannel] || '';
    $('cw-active-prompt').textContent = d.prompts[activeChannel] || '';
    $('cw-guest-title').textContent = d.guestTitle;
    $('cw-guest-body').textContent = d.guestBody;
    $('cw-guest-cta').textContent = d.guestCta;
    $('cw-guest-cta').href = `/login?next=${encodeURIComponent(`/comunidad/?channel=${activeChannel}${taggedHymnId ? `&hymnId=${taggedHymnId}` : ''}`)}`;
    $('cw-textarea').placeholder = d.placeholders[activeChannel] || '';
    $('cw-tag-toggle').textContent = d.tagHymnBtn;
    $('cw-tag-search').placeholder = d.tagPickerPlaceholder;
    if (!$('cw-submit').disabled) $('cw-submit').textContent = d.postBtn;
    $('cw-more-btn').textContent = d.loadMore;
    document.querySelectorAll('[data-cw-sort]').forEach(b => {
      const m = b.dataset.cwSort;
      b.classList.toggle('is-active', m === sortMode);
      b.textContent = m === 'newest' ? d.sortNewest : d.sortTop;
    });
    const count = channelCounts[activeChannel];
    const pill = $('cw-count-pill');
    if (typeof count === 'number') {
      pill.textContent = d.countLabel(count);
      pill.hidden = false;
    } else {
      pill.hidden = true;
    }
    updateWordCount();
    renderTaggedChip();
  }

  function renderAuthGateAndComposer() {
    const signed = isSignedIn();
    const guest = $('cw-guest-gate');
    const comp = $('cw-composer');
    const slot = $('cw-gate-slot');
    guest.hidden = signed;
    slot.replaceChildren();
    if (!signed) {
      comp.hidden = true;
      $('cw-list').replaceChildren();
      $('cw-more-wrap').hidden = true;
      setStatus('');
      return;
    }
    const d = tr();
    const u = window.EBPAuth?.getUser?.();
    if (!u) {
      comp.hidden = true;
      return;
    }
    if (!u.emailVerified) {
      comp.hidden = true;
      const box = el('div', 'hc-banner');
      box.appendChild(el('span', '', d.verifyPrompt));
      const a = el('a', 'hc-banner-cta', d.verifyCta);
      a.href = '/login';
      box.appendChild(a);
      slot.appendChild(box);
      return;
    }
    if (!u.ugcTermsAccepted) {
      comp.hidden = true;
      const box = el('div', 'hc-banner');
      box.appendChild(el('span', '', d.ugcPrompt));
      const btn = el('button', 'hc-banner-cta', d.ugcAccept);
      btn.type = 'button';
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const res = await window.EBPAuth.acceptUgcTerms();
        btn.disabled = false;
        if (res.ok) renderAuthGateAndComposer();
        else setStatus(d.errGeneric, false);
      });
      box.appendChild(btn);
      slot.appendChild(box);
      return;
    }
    comp.hidden = false;
    renderTaggedChip();
  }

  async function fetchChannelCounts() {
    if (!isSignedIn() || !window.EBPAuth?.apiFetch) return;
    await Promise.all(
      CHANNELS.map(async chId => {
        const res = await window.EBPAuth.apiFetch(`/verses/${encodeURIComponent(chId)}/summary`, { method: 'GET' });
        if (res?.ok && res.data) {
          channelCounts[chId] = Number(res.data.commentsCount || 0);
        }
      }),
    );
    renderChannelCards();
    syncStaticCopy();
  }

  async function fetchComments(append = false) {
    if (!isSignedIn() || !window.EBPAuth?.apiFetch) return;
    const ch = activeChannel;
    const mySeq = ++seq;
    loading = true;
    loadErr = false;
    if (!append) renderList();
    const qs = new URLSearchParams({ sort: sortMode, limit: '25' });
    if (append && nextCursor) qs.set('cursor', nextCursor);
    const res = await window.EBPAuth.apiFetch(`/verses/${encodeURIComponent(ch)}/comments?${qs.toString()}`, { method: 'GET' });
    if (mySeq !== seq || ch !== activeChannel || !isSignedIn()) return;
    loading = false;
    if (!res?.ok || !Array.isArray(res.data?.comments)) {
      loadErr = true;
      renderList();
      return;
    }
    comments = append ? [...comments, ...res.data.comments] : res.data.comments;
    nextCursor = res.data.nextCursor || null;
    if (typeof res.data.commentsCount === 'number') {
      channelCounts[ch] = res.data.commentsCount;
      renderChannelCards();
      syncStaticCopy();
    }
    renderList();
  }

  async function postComment(rawBody, parentId, btn, onDone) {
    if (!isSignedIn() || !window.EBPAuth?.apiFetch) return;
    const d = tr();
    const body = String(rawBody || '').trim();
    if (!body) return;
    if (body.length > 1000 || countWords(body) > 100) {
      setStatus(d.errLimit, false);
      return;
    }
    setStatus('');
    btn.disabled = true;
    const prev = btn.textContent;
    btn.textContent = d.postingBtn;
    const payload = { body, clientRequestId: makeRequestId() };
    if (parentId) payload.parentId = parentId;
    const res = await window.EBPAuth.apiFetch(`/verses/${encodeURIComponent(activeChannel)}/comments`, {
      method: 'POST',
      body: payload,
    });
    btn.disabled = false;
    btn.textContent = prev;
    if (!res?.ok) {
      const code = res?.data?.error;
      if (code === 'comment_limit') setStatus(d.errLimit, false);
      else if (code === 'comment_content') setStatus(d.errContent, false);
      else if (code === 'duplicate_comment') setStatus(d.errDuplicate, false);
      else if (code === 'email_verification_required') setStatus(d.verifyPrompt, false);
      else if (res?.status === 429) setStatus(d.errRate, false);
      else setStatus(d.errGeneric, false);
      return;
    }
    onDone?.();
    void fetchChannelCounts();
    await fetchComments(false);
  }

  function buildHymnSlip(hymnId) {
    const d = tr();
    const hymn = findHymnById(hymnId);
    const isChorus = /^E\d+$/i.test(hymnId);
    const card = el('a', 'hc-hymn-slip');
    card.href = `/himnos/${encodeURIComponent(hymnId)}`;
    const badge = el('span', 'hc-hymn-slip-badge', isChorus ? hymnId.toUpperCase() : `#${hymnId}`);
    const info = el('span', 'hc-hymn-slip-info');
    info.append(
      el('strong', 'hc-hymn-slip-title', hymn?.title || (isChorus ? d.chorusLabel(hymnId) : d.hymnLabel(hymnId))),
      el('small', 'hc-hymn-slip-sub', isChorus ? d.chorusLabel(hymnId.toUpperCase()) : d.hymnLabel(hymnId)),
    );
    card.append(badge, info, el('span', 'hc-hymn-slip-arrow', '→'));
    return card;
  }

  function buildPostNode(c, isReply = false) {
    const d = tr();
    const me = window.EBPAuth?.getUser?.();
    const canDelete = Boolean(me && (me.id === c.userId || me.role === 'admin'));
    const canInteract = Boolean(me && me.emailVerified);

    const item = el('article', 'hc-item');
    const head = el('div', 'hc-item-head');
    const av = el('div', 'hc-avatar');
    if (typeof c.authorAvatarUrl === 'string' && c.authorAvatarUrl.startsWith(AVATAR_PREFIX)) {
      const img = document.createElement('img');
      img.src = c.authorAvatarUrl;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      av.appendChild(img);
    } else {
      av.textContent = (c.authorInitials || 'U').slice(0, 2);
    }
    const meta = el('div', 'hc-author-wrap');
    const authorEl = c.userId
      ? (() => {
          const a = el('a', 'hc-author hc-author-link', c.authorName || 'Miembro');
          a.href = `/member/?id=${encodeURIComponent(c.userId)}`;
          return a;
        })()
      : el('span', 'hc-author', c.authorName || 'Miembro');
    const timeText = c.editedAt ? `${formatRelative(c.createdAt)} ${d.editedTag}` : formatRelative(c.createdAt);
    meta.append(authorEl, el('span', 'hc-time', timeText));
    head.append(av, meta);

    const parsed = isReply ? { hymnId: null, cleanBody: c.body || '' } : parseHymnTagFromBody(c.body || '');
    const slip = parsed.hymnId ? buildHymnSlip(parsed.hymnId) : null;
    const bodyEl = el('p', 'hc-body', parsed.cleanBody);
    if (!parsed.cleanBody) bodyEl.hidden = true;

    const actions = el('div', 'hc-actions');
    const likeBtn = el('button', 'hc-act-btn' + (c.likedByMe ? ' is-liked' : ''));
    likeBtn.type = 'button';
    likeBtn.innerHTML = `${c.likedByMe ? HEART_FILLED_SVG : HEART_SVG}<span>${c.likesCount || 0}</span>`;
    likeBtn.addEventListener('click', async () => {
      if (!canInteract) { setStatus(d.verifyPrompt, false); return; }
      const next = !c.likedByMe;
      c.likedByMe = next;
      c.likesCount = Math.max(0, (c.likesCount || 0) + (next ? 1 : -1));
      likeBtn.classList.toggle('is-liked', next);
      likeBtn.innerHTML = `${next ? HEART_FILLED_SVG : HEART_SVG}<span>${c.likesCount}</span>`;
      const res = await window.EBPAuth.apiFetch(`/verse-comments/${encodeURIComponent(c.id)}/like`, {
        method: 'POST',
        body: { liked: next },
      });
      if (res?.ok && res.data) {
        c.likedByMe = !!res.data.liked;
        c.likesCount = Number(res.data.likesCount || 0);
        likeBtn.classList.toggle('is-liked', c.likedByMe);
        likeBtn.innerHTML = `${c.likedByMe ? HEART_FILLED_SVG : HEART_SVG}<span>${c.likesCount}</span>`;
      }
    });
    actions.appendChild(likeBtn);

    let replyBox = null;
    if (!isReply && canInteract && me?.ugcTermsAccepted) {
      const repBtn = el('button', 'hc-act-btn', d.replyBtn);
      repBtn.type = 'button';
      repBtn.addEventListener('click', () => {
        if (replyBox) { replyBox.remove(); replyBox = null; return; }
        replyBox = el('form', 'hc-reply-box');
        const ta = el('textarea', 'hc-textarea');
        ta.maxLength = 1000;
        ta.placeholder = d.replyPlaceholder;
        const rActs = el('div', 'hc-reply-actions');
        const cancelB = el('button', 'hc-act-btn', d.cancelBtn);
        cancelB.type = 'button';
        cancelB.addEventListener('click', () => { replyBox?.remove(); replyBox = null; });
        const sendB = el('button', 'hc-banner-cta', d.postBtn);
        sendB.type = 'submit';
        rActs.append(cancelB, sendB);
        replyBox.append(ta, rActs);
        replyBox.addEventListener('submit', e => {
          e.preventDefault();
          void postComment(ta.value, c.id, sendB, () => { replyBox?.remove(); replyBox = null; });
        });
        item.appendChild(replyBox);
        ta.focus();
      });
      actions.appendChild(repBtn);
    }

    if (Boolean(me && me.id === c.userId && me.emailVerified)) {
      let editBox = null;
      const editBtn = el('button', 'hc-act-btn', d.editBtn);
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => {
        if (editBox) { editBox.remove(); editBox = null; if (parsed.cleanBody) bodyEl.hidden = false; return; }
        bodyEl.hidden = true;
        editBox = el('form', 'hc-reply-box');
        const ta = el('textarea', 'hc-textarea');
        ta.maxLength = 1000;
        ta.value = c.body || '';
        const eActs = el('div', 'hc-reply-actions');
        const cancelB = el('button', 'hc-act-btn', d.cancelBtn);
        cancelB.type = 'button';
        cancelB.addEventListener('click', () => { editBox?.remove(); editBox = null; if (parsed.cleanBody) bodyEl.hidden = false; });
        const saveB = el('button', 'hc-banner-cta', d.saveBtn);
        saveB.type = 'submit';
        eActs.append(cancelB, saveB);
        editBox.append(ta, eActs);
        editBox.addEventListener('submit', async e => {
          e.preventDefault();
          const trimmed = ta.value.trim();
          if (!trimmed || trimmed.length > 1000 || countWords(trimmed) > 100) {
            setStatus(d.errLimit, false);
            return;
          }
          saveB.disabled = true;
          saveB.textContent = d.savingBtn;
          const res = await window.EBPAuth.apiFetch(`/verse-comments/${encodeURIComponent(c.id)}`, {
            method: 'PUT',
            body: { body: trimmed },
          });
          saveB.disabled = false;
          saveB.textContent = d.saveBtn;
          if (res?.ok) {
            editBox?.remove();
            editBox = null;
            setStatus(d.updatedMsg, true);
            await fetchComments(false);
          } else {
            setStatus(res?.data?.error === 'comment_content' ? d.errContent : d.errGeneric, false);
          }
        });
        item.insertBefore(editBox, actions);
        ta.focus();
      });
      actions.appendChild(editBtn);
    }

    if (canDelete) {
      const delBtn = el('button', 'hc-act-btn', d.deleteBtn);
      delBtn.type = 'button';
      delBtn.addEventListener('click', async () => {
        if (!window.confirm(d.confirmDelete)) return;
        delBtn.disabled = true;
        const res = await window.EBPAuth.apiFetch(`/verse-comments/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
        if (res?.ok) {
          setStatus(d.deletedMsg, true);
          void fetchChannelCounts();
          await fetchComments(false);
        } else {
          delBtn.disabled = false;
          setStatus(d.errGeneric, false);
        }
      });
      actions.appendChild(delBtn);
    } else if (canInteract && c.userId && c.userId !== me?.id) {
      const repFlag = el('button', 'hc-act-btn', d.reportBtn);
      repFlag.type = 'button';
      repFlag.addEventListener('click', async () => {
        if (!window.confirm(d.confirmReport)) return;
        repFlag.disabled = true;
        const res = await window.EBPAuth.apiFetch(`/verse-comments/${encodeURIComponent(c.id)}/report`, {
          method: 'POST',
          body: { reason: 'abuse', details: '' },
        });
        setStatus(res?.ok ? d.reportedMsg : d.errGeneric, !!res?.ok);
      });
      actions.appendChild(repFlag);
    }

    item.append(head);
    if (slip) item.append(slip);
    item.append(bodyEl, actions);

    if (!isReply && Array.isArray(c.replies) && c.replies.length) {
      const rw = el('div', 'hc-replies');
      c.replies.forEach(r => rw.appendChild(buildPostNode(r, true)));
      item.appendChild(rw);
    }
    return item;
  }

  function renderList() {
    const list = $('cw-list');
    const more = $('cw-more-wrap');
    if (!list || !more) return;
    list.replaceChildren();
    if (!isSignedIn()) {
      more.hidden = true;
      return;
    }
    const d = tr();
    if (loading && !comments.length) {
      list.appendChild(el('p', 'hc-empty', d.loading));
      more.hidden = true;
      return;
    }
    if (loadErr) {
      list.appendChild(el('p', 'hc-empty', d.errLoad));
      more.hidden = true;
      return;
    }
    if (!comments.length) {
      list.appendChild(el('p', 'hc-empty', d.empty));
      more.hidden = true;
      return;
    }
    comments.forEach(c => list.appendChild(buildPostNode(c, false)));
    more.hidden = !nextCursor;
  }

  function init() {
    document.querySelectorAll('[data-cw-sort]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.cwSort;
        if (!next || next === sortMode) return;
        sortMode = next;
        syncStaticCopy();
        if (isSignedIn()) void fetchComments(false);
      });
    });

    $('cw-tag-toggle')?.addEventListener('click', () => {
      pickerOpen = !pickerOpen;
      $('cw-tag-picker').hidden = !pickerOpen;
      if (pickerOpen) {
        $('cw-tag-search').value = '';
        renderTagPickerResults('');
        $('cw-tag-search').focus();
      }
    });

    $('cw-tag-search')?.addEventListener('input', e => renderTagPickerResults(e.target.value));
    $('cw-textarea')?.addEventListener('input', updateWordCount);

    $('cw-composer')?.addEventListener('submit', e => {
      e.preventDefault();
      const ta = $('cw-textarea');
      const composed = formatBodyWithHymnTag(taggedHymnId, ta.value);
      void postComment(composed, null, $('cw-submit'), () => {
        ta.value = '';
        taggedHymnId = null;
        pickerOpen = false;
        $('cw-tag-picker').hidden = true;
        renderTaggedChip();
        updateWordCount();
      });
    });

    $('cw-more-btn')?.addEventListener('click', () => void fetchComments(true));

    new MutationObserver(() => renderChannelCards()).observe(document.body, {
      attributes: true,
      attributeFilter: ['class'],
    });

    window.addEventListener('ebp:langchange', () => {
      syncStaticCopy();
      renderChannelCards();
      renderAuthGateAndComposer();
      renderList();
    });

    const onAuth = () => {
      syncStaticCopy();
      renderChannelCards();
      renderAuthGateAndComposer();
      if (isSignedIn()) {
        void fetchChannelCounts();
        void fetchComments(false);
      }
    };
    window.addEventListener('ebp:authchange', onAuth);
    onAuth();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
