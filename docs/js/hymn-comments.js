/* =========================================================================
   EBP Web Hymn Community — Concept 22 Left Rail + 3-Channel Community Chat Sheet
   1:1 synced with iOS v2.1.0 & Cloudflare Worker:
   - Per-hymn Likes (1) & Dislikes (-1, Admin-only count) via `/hymns/:slug/*`
     with exact YouTube-style cuff-less ThumbIcon + 8-Spark Radial Like Burst
   - Live 3-Channel Church Community Chat (`church-testimonios`, `church-himnos`,
     `church-oracion`) via `/verses/:channelId/comments` with automatic hymn
     pre-tagging (`[Himno #364]`), clickable Hymn Slip cards, and `+ Himno` picker
   - Zero Worker API calls while signed out (strict login-only gate)
   ========================================================================= */
(() => {
  'use strict';

  const API_BASE = 'https://ebp-himnario-sync.himnario.workers.dev';
  const AVATAR_PREFIX = 'https://audio.himnarioebp.com/';
  const SUMMARY_CACHE_MS = 30_000;
  const CHANNELS = ['church-testimonios', 'church-himnos', 'church-oracion'];
  const HYMN_TAG_PREFIX_RE = /^\s*\[(?:Himno|Hymn|Coro|Chorus)\s*#?\s*(E?\d+(?:\s*[A-Za-z])?)\]\s*/i;

  const THUMB_PATH = 'M3.8 10.6C2.8 11 2.2 11.9 2.2 13V18.2C2.2 19.5 3.1 20.6 4.4 20.8L7.4 21.4C9 21.8 10.8 22 12.8 22H17.4C19.1 22 20.4 20.9 20.7 19.3C20.8 18.7 20.7 18.1 20.4 17.6C21.3 17.1 21.9 16.2 21.9 15.1C21.9 14.2 21.5 13.5 20.9 12.9C21.6 12.3 22 11.3 21.8 10.2C21.6 8.8 20.4 7.8 18.9 7.8H14.8C15.3 6.2 15.6 4.4 15.3 3.1C15 1.9 14.1 1.3 12.9 1.3C12.1 1.3 11.5 1.8 11.2 2.6C10.4 5 8.8 7.7 6.3 9.5C5.4 10.1 4.6 10.4 3.8 10.6Z';

  function thumbUpSvg(filled, sz = 18) {
    return filled
      ? `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="currentColor" aria-hidden="true"><path d="${THUMB_PATH}"/></svg>`
      : `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${THUMB_PATH}"/></svg>`;
  }

  function thumbDownSvg(filled, sz = 18) {
    return filled
      ? `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="currentColor" style="transform:scaleY(-1)" aria-hidden="true"><path d="${THUMB_PATH}"/></svg>`
      : `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" style="transform:scaleY(-1)" aria-hidden="true"><path d="${THUMB_PATH}"/></svg>`;
  }

  const HEART_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  const HEART_FILLED_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  const COMMENT_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  const EXPAND_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  const TEXT = {
    es: {
      likeBtn: 'Me gusta',
      dislikeBtn: 'No me gusta',
      commentsBtn: 'Comunidad',
      eyebrow: 'COMUNIDAD EBP',
      heading: 'Comunidad y Testimonios',
      openFullPage: 'Abrir página completa',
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
        'church-himnos': 'Comparte una reflexión sobre este himno…',
        'church-oracion': 'Escribe tu petición de oración…',
      },
      sortNewest: 'Recientes',
      sortTop: 'Populares',
      signInPrompt: 'Inicia sesión para dar me gusta y participar en el chat de Comunidad con la hermandad.',
      signInCta: 'Iniciar sesión',
      ugcPrompt: 'Para participar en Comunidad, confirma que compartirás con respeto, sin enlaces externos ni lenguaje ofensivo.',
      ugcAccept: 'Aceptar normas',
      verifyPrompt: 'Verifica tu correo electrónico para poder dar me gusta o participar en Comunidad.',
      verifyCta: 'Ir a mi cuenta',
      tagHymnBtn: '+ Himno',
      tagPickerPlaceholder: 'Buscar himno o estribillo por número o título…',
      tagRemoveAria: 'Quitar himno etiquetado',
      hymnLabel: n => `Himno #${n}`,
      chorusLabel: n => `Coro ${n}`,
      replyPlaceholder: 'Escribe una respuesta…',
      postBtn: 'Publicar',
      postingBtn: 'Publicando…',
      saveBtn: 'Guardar',
      savingBtn: 'Guardando…',
      cancelBtn: 'Cancelar',
      replyBtn: 'Responder',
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
      likeBtn: 'Like',
      dislikeBtn: 'Dislike',
      commentsBtn: 'Community',
      eyebrow: 'EBP COMMUNITY',
      heading: 'Community & Testimonies',
      openFullPage: 'Open full page',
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
        'church-himnos': 'Share a reflection about this hymn…',
        'church-oracion': 'Write your prayer request…',
      },
      sortNewest: 'Newest',
      sortTop: 'Popular',
      signInPrompt: 'Sign in to like hymns and join the live Community chat with brothers and sisters.',
      signInCta: 'Sign in',
      ugcPrompt: 'To participate in Community, please agree to post respectfully without external links or offensive language.',
      ugcAccept: 'Accept guidelines',
      verifyPrompt: 'Verify your email address to like hymns or post in Community.',
      verifyCta: 'Go to my account',
      tagHymnBtn: '+ Hymn',
      tagPickerPlaceholder: 'Search hymn or chorus by number or title…',
      tagRemoveAria: 'Remove tagged hymn',
      hymnLabel: n => `Hymn #${n}`,
      chorusLabel: n => `Chorus ${n}`,
      replyPlaceholder: 'Write a reply…',
      postBtn: 'Post',
      postingBtn: 'Posting…',
      saveBtn: 'Save',
      savingBtn: 'Saving…',
      cancelBtn: 'Cancel',
      replyBtn: 'Reply',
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

  const getLang = () => (window.EBPLang?.get?.() === 'en' ? 'en' : 'es');
  const tr = () => TEXT[getLang()] || TEXT.es;
  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined && txt !== null) n.textContent = String(txt);
    return n;
  };

  function slugifyHymnId(rawId) {
    return String(rawId || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function makeRequestId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `web-${Date.now()}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 8)}`;
  }

  function countWords(s) {
    const trimmed = String(s || '').trim();
    return trimmed ? trimmed.split(/\s+/u).filter(Boolean).length : 0;
  }

  function parseHymnTagFromBody(rawBody) {
    if (!rawBody) return { hymnId: null, cleanBody: '' };
    const match = String(rawBody).match(HYMN_TAG_PREFIX_RE);
    if (!match) return { hymnId: null, cleanBody: String(rawBody) };
    const rawToken = match[1].trim().replace(/\s+/g, ' ');
    const isChorus = /^e\d+$/i.test(rawToken);
    const normalizedId = isChorus
      ? `E${rawToken.slice(1)}`
      : rawToken.replace(/^(\d+)\s*([a-z])$/i, (_m, n, l) => `${n} ${l.toUpperCase()}`);
    return {
      hymnId: normalizedId,
      cleanBody: String(rawBody).slice(match[0].length).trimStart(),
    };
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

  let hymnMapCache = null;
  function getHymnsList() {
    if (Array.isArray(window.HYMNS_DB?.hymns)) return window.HYMNS_DB.hymns;
    if (Array.isArray(window.HYMNS_DATA)) return window.HYMNS_DATA;
    return [];
  }

  function getHymnLookup() {
    if (hymnMapCache && hymnMapCache.size > 0) return hymnMapCache;
    const list = getHymnsList();
    const map = new Map();
    for (const h of list) {
      if (h && h.id != null) map.set(String(h.id).trim(), h);
    }
    if (map.size > 0) hymnMapCache = map;
    return map;
  }

  function findHymnById(rawId) {
    const clean = String(rawId || '').trim();
    if (!clean) return null;
    const map = getHymnLookup();
    return map.get(clean) || map.get(clean.toUpperCase()) || null;
  }

  function formatRelative(ts) {
    if (!ts) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
    const en = getLang() === 'en';
    if (diffSec < 60) return en ? 'now' : 'ahora';
    if (diffSec < 3600) {
      const m = Math.floor(diffSec / 60);
      return `${m}m`;
    }
    if (diffSec < 86400) {
      const h = Math.floor(diffSec / 3600);
      return `${h}h`;
    }
    const days = Math.floor(diffSec / 86400);
    if (days < 7) return `${days}d`;
    try {
      return new Date(Number(ts)).toLocaleDateString(en ? 'en-US' : 'es-MX', { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  }

  function triggerLikeSpark(host) {
    if (!host) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    host.classList.add('ebp-spark-host');
    const svg = host.querySelector('svg');
    if (svg) {
      svg.classList.remove('ebp-thumb-pop');
      void svg.getBoundingClientRect();
      svg.classList.add('ebp-thumb-pop');
    }
    const ring = document.createElement('span');
    ring.className = 'ebp-spark-ring';
    const colors = document.body.classList.contains('dark') || host.closest('.full-player')
      ? ['#fcf9f2', '#e8dfd1', '#c8bfb2', '#fcf9f2']
      : ['#6e1619', '#9a292d', '#b84247', '#6e1619'];
    for (let i = 0; i < 8; i++) {
      const dot = document.createElement('span');
      dot.className = 'ebp-spark-dot';
      const angle = (i * 45) * (Math.PI / 180);
      const radius = i % 2 === 0 ? 22 : 17;
      dot.style.setProperty('--sx', `${(Math.cos(angle) * radius).toFixed(1)}px`);
      dot.style.setProperty('--sy', `${(Math.sin(angle) * radius).toFixed(1)}px`);
      dot.style.background = colors[i % colors.length];
      ring.appendChild(dot);
    }
    host.appendChild(ring);
    setTimeout(() => ring.remove(), 560);
  }

  function triggerDislikePop(host) {
    if (!host) return;
    const svg = host.querySelector('svg');
    if (!svg) return;
    svg.classList.remove('ebp-thumb-pop');
    void svg.getBoundingClientRect();
    svg.classList.add('ebp-thumb-pop');
  }

  const summaryCache = new Map();
  let activeRawId = '';
  let activeSlug = '';
  let activeTitle = '';
  let activeChannel = 'church-himnos';
  let taggedHymnId = null;
  let currentSummary = { likesCount: 0, dislikesCount: null, commentsCount: 0, myReaction: 0 };
  let isOpen = false;
  let sortMode = 'newest';
  let comments = [];
  let nextCursor = null;
  let loadingComments = false;
  let loadErr = false;
  let likeInFlight = false;
  let reqSeq = 0;
  let pickerOpen = false;

  let railLikeBtn = null;
  let railLikeIco = null;
  let railLikeBadge = null;
  let railLikeCnt = null;
  let railLikeLbl = null;

  let railDislikeBtn = null;
  let railDislikeIco = null;
  let railDislikeCnt = null;
  let railDislikeLbl = null;

  let railCmtBtn = null;
  let railCmtBadge = null;
  let railCmtCnt = null;
  let railCmtLbl = null;

  let backdropEl = null;
  let sheetEl = null;
  let eyebrowEl = null;
  let headingEl = null;
  let subTitleEl = null;
  let fullPageLinkEl = null;
  let channelBarEl = null;
  let promptEl = null;
  let guestGateEl = null;
  let guestGateTextEl = null;
  let guestGateLinkEl = null;
  let barEl = null;
  let sheetLikeBtn = null;
  let sheetDislikeBtn = null;
  let statusEl = null;
  let gateSlot = null;
  let sheetFootEl = null;
  let tagRowEl = null;
  let tagPickerEl = null;
  let tagSearchInput = null;
  let tagResultsEl = null;
  let composerForm = null;
  let composerInput = null;
  let composerTagBtn = null;
  let composerWordEl = null;
  let composerSubmit = null;
  let listEl = null;
  let moreWrap = null;
  let moreBtn = null;

  async function apiCall(path, opts = {}) {
    if (window.EBPAuth?.apiFetch) {
      return window.EBPAuth.apiFetch(path, opts);
    }
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        method: opts.method || 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'omit',
      });
      const data = res.status === 204 ? null : await res.json().catch(() => null);
      return { ok: res.ok, status: res.status, data };
    } catch {
      return { ok: false, status: 0, data: null };
    }
  }

  function setStatus(msg, ok = false) {
    if (!statusEl) return;
    statusEl.textContent = msg || '';
    statusEl.hidden = !msg;
    statusEl.classList.toggle('is-ok', !!ok);
  }

  function isSignedIn() {
    return Boolean(window.EBPAuth?.isSignedIn?.());
  }

  function isAdmin() {
    return Boolean(window.EBPAuth?.isAdmin?.());
  }

  function loginUrlWithNext() {
    const target = activeRawId
      ? `/himnos/${encodeURIComponent(activeRawId)}`
      : `${window.location.pathname || '/himnos'}${window.location.search || ''}`;
    return `/login?next=${encodeURIComponent(target)}`;
  }

  function communityPageUrl() {
    const qs = new URLSearchParams({ channel: activeChannel });
    if (activeRawId) qs.set('hymnId', activeRawId);
    return `/comunidad/?${qs.toString()}`;
  }

  function notifyUpdate() {
    window.dispatchEvent(new CustomEvent('ebp:community-change', {
      detail: {
        rawId: activeRawId,
        slug: activeSlug,
        channel: activeChannel,
        signedIn: isSignedIn(),
        admin: isAdmin(),
        summary: { ...currentSummary },
        sheetOpen: isOpen,
      },
    }));
  }

  function navigateToHymn(hymnId) {
    const clean = String(hymnId || '').trim();
    if (!clean) return;
    closeSheet();
    const href = `/himnos/${encodeURIComponent(clean)}`;
    const link = document.createElement('a');
    link.href = href;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function renderTaggedChip() {
    if (!tagRowEl) return;
    tagRowEl.innerHTML = '';
    if (!taggedHymnId) {
      tagRowEl.hidden = true;
      return;
    }
    const d = tr();
    const hymn = findHymnById(taggedHymnId);
    const isChorus = /^E\d+$/i.test(taggedHymnId);
    const label = isChorus ? d.chorusLabel(taggedHymnId.toUpperCase()) : d.hymnLabel(taggedHymnId);
    const chip = el('div', 'hc-tag-chip');
    chip.append(el('span', 'hc-tag-num', label));
    if (hymn?.title) {
      chip.append(el('span', 'hc-tag-title', hymn.title));
    }
    const rm = el('button', 'hc-tag-rm');
    rm.type = 'button';
    rm.setAttribute('aria-label', d.tagRemoveAria);
    rm.innerHTML = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5"/></svg>';
    rm.addEventListener('click', () => {
      taggedHymnId = null;
      renderTaggedChip();
      updateWordCounter();
    });
    chip.appendChild(rm);
    tagRowEl.appendChild(chip);
    tagRowEl.hidden = false;
  }

  function renderTagPickerResults(query) {
    if (!tagResultsEl) return;
    tagResultsEl.innerHTML = '';
    const list = getHymnsList();
    const qRaw = String(query || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const q = qRaw.replace(/^#/, '');
    const filtered = !q
      ? list.slice(0, 12)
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
          .slice(0, 14)
          .map(x => x.h);
    if (!filtered.length) {
      tagResultsEl.appendChild(el('p', 'hc-picker-empty', getLang() === 'en' ? 'No matching hymns' : 'Sin coincidencias'));
      return;
    }
    filtered.forEach(h => {
      const btn = el('button', 'hc-picker-item');
      btn.type = 'button';
      btn.append(el('span', 'hc-picker-num', String(h.id)), el('span', 'hc-picker-title', h.title || ''));
      btn.addEventListener('click', () => {
        taggedHymnId = String(h.id);
        pickerOpen = false;
        if (tagPickerEl) tagPickerEl.hidden = true;
        renderTaggedChip();
        updateWordCounter();
        composerInput?.focus();
      });
      tagResultsEl.appendChild(btn);
    });
  }

  function updateWordCounter() {
    if (!composerWordEl || !composerInput) return;
    const composed = formatBodyWithHymnTag(taggedHymnId, composerInput.value);
    const w = countWords(composed);
    composerWordEl.textContent = tr().wordsLeft(w);
    composerWordEl.classList.toggle('is-over', w > 100 || composed.length > 1000);
  }

  function buildHymnSlipCard(hymnId) {
    const d = tr();
    const hymn = findHymnById(hymnId);
    const isChorus = /^E\d+$/i.test(hymnId);
    const card = el('a', 'hc-hymn-slip');
    card.href = `/himnos/${encodeURIComponent(hymnId)}`;
    card.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigateToHymn(hymnId);
    });
    const badge = el('span', 'hc-hymn-slip-badge', isChorus ? hymnId.toUpperCase() : `#${hymnId}`);
    const info = el('span', 'hc-hymn-slip-info');
    info.append(
      el('strong', 'hc-hymn-slip-title', hymn?.title || (isChorus ? d.chorusLabel(hymnId) : d.hymnLabel(hymnId))),
      el('small', 'hc-hymn-slip-sub', isChorus ? d.chorusLabel(hymnId.toUpperCase()) : d.hymnLabel(hymnId)),
    );
    const arrow = el('span', 'hc-hymn-slip-arrow', '→');
    card.append(badge, info, arrow);
    return card;
  }

  function ensureDom() {
    if (sheetEl) return sheetEl;

    // 1. Hydrate Concept 22 Left Rail Community Controls (ZERO duplicate controls in dock!)
    const railHost = document.getElementById('reader-rail-community');
    if (railHost && !railLikeBtn) {
      railHost.replaceChildren();

      railLikeBtn = el('button', 'sr-btn');
      railLikeBtn.id = 'hc-rail-like';
      railLikeBtn.type = 'button';
      railLikeBtn.setAttribute('aria-pressed', 'false');
      railLikeIco = el('span', 'sr-ico');
      railLikeIco.innerHTML = thumbUpSvg(false, 18);
      railLikeBadge = el('span', 'sr-badge-dot', '0');
      railLikeBadge.hidden = true;
      railLikeLbl = el('span', 'sr-lbl', tr().likeBtn);
      railLikeCnt = el('span', 'sr-cnt', '0');
      railLikeCnt.hidden = true;
      railLikeBtn.append(railLikeIco, railLikeBadge, railLikeLbl, railLikeCnt);

      railDislikeBtn = el('button', 'sr-btn');
      railDislikeBtn.id = 'hc-rail-dislike';
      railDislikeBtn.type = 'button';
      railDislikeBtn.setAttribute('aria-pressed', 'false');
      railDislikeIco = el('span', 'sr-ico');
      railDislikeIco.innerHTML = thumbDownSvg(false, 18);
      railDislikeLbl = el('span', 'sr-lbl', tr().dislikeBtn);
      railDislikeCnt = el('span', 'sr-cnt is-admin', '0');
      railDislikeCnt.hidden = true;
      railDislikeBtn.append(railDislikeIco, railDislikeLbl, railDislikeCnt);

      railCmtBtn = el('button', 'sr-btn');
      railCmtBtn.id = 'hc-rail-cmt';
      railCmtBtn.type = 'button';
      railCmtBtn.setAttribute('aria-expanded', 'false');
      const cmtIco = el('span', 'sr-ico');
      cmtIco.innerHTML = COMMENT_SVG;
      railCmtBadge = el('span', 'sr-badge-dot', '0');
      railCmtBadge.hidden = true;
      railCmtLbl = el('span', 'sr-lbl', tr().commentsBtn);
      railCmtCnt = el('span', 'sr-cnt', '0');
      railCmtCnt.hidden = true;
      railCmtBtn.append(cmtIco, railCmtBadge, railCmtLbl, railCmtCnt);

      railHost.append(railLikeBtn, railDislikeBtn, railCmtBtn);

      railLikeBtn.addEventListener('click', () => {
        if (!isSignedIn()) { openSheet(); return; }
        void handleToggleLike();
      });
      railDislikeBtn.addEventListener('click', () => {
        if (!isSignedIn()) { openSheet(); return; }
        void handleReaction(-1);
      });
      railCmtBtn.addEventListener('click', () => toggleSheet());
    }

    // 2. Build Right Slide-Over Glass Community Chat Sheet
    backdropEl = el('div', 'hc-backdrop');
    backdropEl.setAttribute('aria-hidden', 'true');
    backdropEl.addEventListener('click', () => closeSheet());

    sheetEl = el('aside', 'hc-sheet');
    sheetEl.id = 'hymn-comments-sheet';
    sheetEl.setAttribute('role', 'dialog');
    sheetEl.setAttribute('aria-modal', 'true');
    sheetEl.setAttribute('aria-labelledby', 'hc-sheet-title');
    sheetEl.setAttribute('aria-hidden', 'true');

    const grab = el('div', 'hc-sheet-grab');
    grab.setAttribute('aria-hidden', 'true');

    const head = el('div', 'hc-sheet-head');
    const topRow = el('div', 'hc-sheet-top');
    const titleWrap = el('div', 'hc-sheet-title-wrap');
    eyebrowEl = el('p', 'hc-sheet-eyebrow', tr().eyebrow);
    headingEl = el('h2', '', tr().heading);
    headingEl.id = 'hc-sheet-title';
    subTitleEl = el('p', 'hc-sheet-sub', '');
    titleWrap.append(eyebrowEl, headingEl, subTitleEl);

    const headActions = el('div', 'hc-head-actions');
    fullPageLinkEl = el('a', 'hc-sheet-expand');
    fullPageLinkEl.href = communityPageUrl();
    fullPageLinkEl.title = tr().openFullPage;
    fullPageLinkEl.setAttribute('aria-label', tr().openFullPage);
    fullPageLinkEl.innerHTML = EXPAND_SVG;

    const closeBtn = el('button', 'hc-sheet-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Cerrar comunidad');
    closeBtn.addEventListener('click', () => closeSheet());
    headActions.append(fullPageLinkEl, closeBtn);
    topRow.append(titleWrap, headActions);

    // 3-Channel Switcher (Testimonios · Himnos · Peticiones — synced 1:1 with iOS)
    channelBarEl = el('div', 'hc-channel-tabs');
    channelBarEl.setAttribute('role', 'tablist');
    CHANNELS.forEach(chId => {
      const btn = el('button', 'hc-channel-tab' + (chId === activeChannel ? ' is-active' : ''), tr().channels[chId]);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.dataset.hcChannel = chId;
      btn.setAttribute('aria-selected', String(chId === activeChannel));
      btn.addEventListener('click', () => {
        if (activeChannel === chId) return;
        activeChannel = chId;
        comments = [];
        nextCursor = null;
        setStatus('');
        syncChannelUI();
        if (isSignedIn()) void fetchComments(false);
      });
      channelBarEl.appendChild(btn);
    });

    promptEl = el('p', 'hc-channel-prompt', tr().prompts[activeChannel]);

    barEl = el('div', 'hc-sheet-bar');
    barEl.hidden = true;
    const barLeft = el('div', 'hc-bar-left');

    sheetLikeBtn = el('button', 'hc-pill-btn');
    sheetLikeBtn.type = 'button';
    sheetLikeBtn.setAttribute('aria-pressed', 'false');
    sheetLikeBtn.addEventListener('click', () => void handleToggleLike());

    sheetDislikeBtn = el('button', 'hc-pill-btn');
    sheetDislikeBtn.type = 'button';
    sheetDislikeBtn.setAttribute('aria-pressed', 'false');
    sheetDislikeBtn.addEventListener('click', () => void handleReaction(-1));

    barLeft.append(sheetLikeBtn, sheetDislikeBtn);

    const sortGroup = el('div', 'hc-sort-group');
    sortGroup.setAttribute('role', 'group');
    ['newest', 'top'].forEach(mode => {
      const b = el('button', 'hc-sort-btn' + (mode === sortMode ? ' is-active' : ''), mode === 'newest' ? tr().sortNewest : tr().sortTop);
      b.type = 'button';
      b.dataset.hcSort = mode;
      b.addEventListener('click', () => {
        if (sortMode === mode) return;
        sortMode = mode;
        syncSortUI();
        void fetchComments(false);
      });
      sortGroup.appendChild(b);
    });

    barEl.append(barLeft, sortGroup);
    head.append(topRow, channelBarEl, promptEl, barEl);

    const body = el('div', 'hc-sheet-body');

    // Login-only gate shown to signed-out visitors (0 Worker API calls!)
    guestGateEl = el('div', 'hc-login-only');
    guestGateEl.hidden = true;
    const gateLeft = el('div', 'hc-login-only-left');
    gateLeft.innerHTML = COMMENT_SVG;
    guestGateTextEl = el('span', '', tr().signInPrompt);
    gateLeft.appendChild(guestGateTextEl);
    guestGateLinkEl = el('a', 'hc-banner-cta', tr().signInCta);
    guestGateLinkEl.href = loginUrlWithNext();
    guestGateEl.append(gateLeft, guestGateLinkEl);

    statusEl = el('p', 'hc-status');
    statusEl.setAttribute('role', 'status');
    statusEl.hidden = true;

    gateSlot = el('div');
    listEl = el('div', 'hc-list');

    moreWrap = el('div', 'hc-more-wrap');
    moreWrap.hidden = true;
    moreBtn = el('button', 'hc-pill-btn', tr().loadMore);
    moreBtn.type = 'button';
    moreBtn.addEventListener('click', () => void fetchComments(true));
    moreWrap.appendChild(moreBtn);

    body.append(guestGateEl, statusEl, gateSlot, listEl, moreWrap);

    sheetFootEl = el('div', 'hc-sheet-foot');
    sheetFootEl.hidden = true;

    composerForm = el('form', 'hc-composer');
    composerForm.hidden = true;

    tagRowEl = el('div', 'hc-tag-row');
    tagRowEl.hidden = true;

    tagPickerEl = el('div', 'hc-tag-picker');
    tagPickerEl.hidden = true;
    tagSearchInput = el('input', 'hc-picker-search');
    tagSearchInput.type = 'search';
    tagSearchInput.placeholder = tr().tagPickerPlaceholder;
    tagResultsEl = el('div', 'hc-picker-results');
    tagSearchInput.addEventListener('input', () => renderTagPickerResults(tagSearchInput.value));
    tagPickerEl.append(tagSearchInput, tagResultsEl);

    composerInput = el('textarea', 'hc-textarea');
    composerInput.maxLength = 1000;
    composerInput.placeholder = tr().placeholders[activeChannel];
    composerInput.setAttribute('aria-label', tr().placeholders[activeChannel]);

    const foot = el('div', 'hc-composer-foot');
    const footLeft = el('div', 'hc-composer-foot-left');
    composerTagBtn = el('button', 'hc-tag-toggle', tr().tagHymnBtn);
    composerTagBtn.type = 'button';
    composerTagBtn.addEventListener('click', () => {
      pickerOpen = !pickerOpen;
      tagPickerEl.hidden = !pickerOpen;
      if (pickerOpen) {
        tagSearchInput.value = '';
        renderTagPickerResults('');
        tagSearchInput.focus();
      }
    });
    composerWordEl = el('span', 'hc-word-count', tr().wordsLeft(0));
    footLeft.append(composerTagBtn, composerWordEl);

    composerSubmit = el('button', 'hc-banner-cta', tr().postBtn);
    composerSubmit.type = 'submit';
    foot.append(footLeft, composerSubmit);
    composerForm.append(tagPickerEl, tagRowEl, composerInput, foot);
    sheetFootEl.appendChild(composerForm);

    sheetEl.append(grab, head, body, sheetFootEl);
    document.body.append(backdropEl, sheetEl);

    composerInput.addEventListener('input', updateWordCounter);

    composerForm.addEventListener('submit', e => {
      e.preventDefault();
      const bodyToSend = formatBodyWithHymnTag(taggedHymnId, composerInput.value);
      void handlePostComment(bodyToSend, null, composerSubmit, () => {
        composerInput.value = '';
        taggedHymnId = null;
        pickerOpen = false;
        if (tagPickerEl) tagPickerEl.hidden = true;
        renderTaggedChip();
        updateWordCounter();
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && isOpen && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        closeSheet();
      }
    });

    return sheetEl;
  }

  function openSheet(opts = {}) {
    ensureDom();
    if (!sheetEl) return;
    if (opts && CHANNELS.includes(opts.channel)) {
      activeChannel = opts.channel;
    } else if (activeRawId) {
      activeChannel = 'church-himnos';
    }
    if (opts && opts.hymnId !== undefined) {
      taggedHymnId = opts.hymnId || null;
    } else if (activeRawId && activeChannel === 'church-himnos') {
      taggedHymnId = activeRawId;
    }
    if (!activeSlug) activeSlug = activeChannel;
    isOpen = true;
    pickerOpen = false;
    if (tagPickerEl) tagPickerEl.hidden = true;
    backdropEl.classList.add('is-open');
    sheetEl.classList.add('is-open');
    sheetEl.setAttribute('aria-hidden', 'false');
    if (railCmtBtn) {
      railCmtBtn.setAttribute('aria-expanded', 'true');
      railCmtBtn.classList.add('is-active');
    }
    applyAuthVisibility();
    syncChannelUI();
    renderTaggedChip();
    updateWordCounter();
    syncBarUI();
    if (isSignedIn()) {
      renderGateAndComposer();
      void fetchComments(false);
    }
    notifyUpdate();
  }

  function closeSheet() {
    if (!isOpen) return;
    isOpen = false;
    pickerOpen = false;
    if (tagPickerEl) tagPickerEl.hidden = true;
    backdropEl?.classList.remove('is-open');
    sheetEl?.classList.remove('is-open');
    sheetEl?.setAttribute('aria-hidden', 'true');
    if (railCmtBtn) {
      railCmtBtn.setAttribute('aria-expanded', 'false');
      railCmtBtn.classList.remove('is-active');
    }
    notifyUpdate();
  }

  function toggleSheet() {
    if (isOpen) closeSheet();
    else openSheet();
  }

  function syncChannelUI() {
    if (!sheetEl) return;
    const d = tr();
    if (channelBarEl) {
      channelBarEl.querySelectorAll('[data-hc-channel]').forEach(btn => {
        const ch = btn.dataset.hcChannel;
        const active = ch === activeChannel;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
        btn.textContent = d.channels[ch] || ch;
      });
    }
    if (promptEl) promptEl.textContent = d.prompts[activeChannel] || '';
    if (composerInput) {
      const ph = d.placeholders[activeChannel] || '';
      composerInput.placeholder = ph;
      composerInput.setAttribute('aria-label', ph);
    }
    if (composerTagBtn) composerTagBtn.textContent = d.tagHymnBtn;
    if (tagSearchInput) tagSearchInput.placeholder = d.tagPickerPlaceholder;
    if (fullPageLinkEl) {
      fullPageLinkEl.href = communityPageUrl();
      fullPageLinkEl.title = d.openFullPage;
      fullPageLinkEl.setAttribute('aria-label', d.openFullPage);
    }
  }

  function syncSortUI() {
    if (!sheetEl) return;
    const d = tr();
    sheetEl.querySelectorAll('[data-hc-sort]').forEach(b => {
      const m = b.dataset.hcSort;
      b.classList.toggle('is-active', m === sortMode);
      b.textContent = m === 'newest' ? d.sortNewest : d.sortTop;
    });
  }

  function syncGuestGateUI() {
    if (!guestGateEl) return;
    const d = tr();
    if (guestGateTextEl) guestGateTextEl.textContent = d.signInPrompt;
    if (guestGateLinkEl) {
      guestGateLinkEl.textContent = d.signInCta;
      guestGateLinkEl.href = loginUrlWithNext();
    }
  }

  function syncBarUI() {
    syncGuestGateUI();
    syncChannelUI();
    const d = tr();
    const signed = isSignedIn();
    const adm = isAdmin();
    const liked = signed && currentSummary.myReaction === 1;
    const disliked = signed && currentSummary.myReaction === -1;
    const likesCount = signed ? Number(currentSummary.likesCount || 0) : 0;
    const showAdminDislikes = signed && adm && currentSummary.dislikesCount != null && Number(currentSummary.dislikesCount) > 0;
    const dislikesCount = showAdminDislikes ? Number(currentSummary.dislikesCount) : 0;

    if (eyebrowEl) eyebrowEl.textContent = d.eyebrow;
    if (headingEl) headingEl.textContent = d.heading;
    if (subTitleEl) {
      subTitleEl.textContent = activeTitle
        ? `${activeRawId ? `#${activeRawId} · ` : ''}${activeTitle}`
        : '';
    }

    if (railLikeBtn) {
      railLikeBtn.classList.toggle('is-active', liked);
      railLikeBtn.setAttribute('aria-pressed', String(liked));
      railLikeBtn.setAttribute('aria-label', d.likeBtn);
      if (railLikeIco) railLikeIco.innerHTML = thumbUpSvg(liked, 18);
      if (railLikeLbl) railLikeLbl.textContent = d.likeBtn;
      if (railLikeBadge) {
        railLikeBadge.hidden = !signed || likesCount === 0;
        railLikeBadge.textContent = String(likesCount);
      }
      if (railLikeCnt) {
        railLikeCnt.hidden = !signed;
        railLikeCnt.textContent = String(likesCount);
      }
    }

    if (railDislikeBtn) {
      railDislikeBtn.classList.toggle('is-active', disliked);
      railDislikeBtn.setAttribute('aria-pressed', String(disliked));
      railDislikeBtn.setAttribute('aria-label', d.dislikeBtn);
      if (railDislikeIco) railDislikeIco.innerHTML = thumbDownSvg(disliked, 18);
      if (railDislikeLbl) railDislikeLbl.textContent = d.dislikeBtn;
      if (railDislikeCnt) {
        railDislikeCnt.hidden = !showAdminDislikes;
        railDislikeCnt.textContent = String(dislikesCount);
      }
    }

    if (railCmtBtn) {
      railCmtBtn.setAttribute('aria-label', d.commentsBtn);
      if (railCmtLbl) railCmtLbl.textContent = d.commentsBtn;
      if (railCmtBadge) railCmtBadge.hidden = true;
      if (railCmtCnt) railCmtCnt.hidden = true;
    }

    const hasHymnCtx = Boolean(activeRawId);
    if (sheetLikeBtn) {
      sheetLikeBtn.hidden = !hasHymnCtx;
      sheetLikeBtn.classList.toggle('is-active', liked);
      sheetLikeBtn.setAttribute('aria-pressed', String(liked));
      sheetLikeBtn.setAttribute('aria-label', d.likeBtn);
      sheetLikeBtn.innerHTML = `${thumbUpSvg(liked, 15)}<span>${likesCount}</span>`;
    }

    if (sheetDislikeBtn) {
      sheetDislikeBtn.hidden = !hasHymnCtx;
      sheetDislikeBtn.classList.toggle('is-active', disliked);
      sheetDislikeBtn.setAttribute('aria-pressed', String(disliked));
      sheetDislikeBtn.setAttribute('aria-label', d.dislikeBtn);
      sheetDislikeBtn.innerHTML = `${thumbDownSvg(disliked, 15)}${showAdminDislikes ? `<span class="hc-admin-pill">${dislikesCount}</span>` : ''}`;
    }

    if (composerSubmit && !composerSubmit.disabled) composerSubmit.textContent = d.postBtn;
    if (moreBtn) moreBtn.textContent = d.loadMore;
    syncSortUI();
    notifyUpdate();
  }

  function applyAuthVisibility() {
    if (!sheetEl) return;
    const signed = isSignedIn();
    if (guestGateEl) guestGateEl.hidden = signed;
    if (barEl) barEl.hidden = !signed;
    if (sheetFootEl) sheetFootEl.hidden = !signed;
    if (!signed) {
      comments = [];
      nextCursor = null;
      if (gateSlot) gateSlot.innerHTML = '';
      if (listEl) listEl.innerHTML = '';
      if (moreWrap) moreWrap.hidden = true;
      if (composerForm) composerForm.hidden = true;
      setStatus('');
    }
  }

  function renderGateAndComposer() {
    if (!gateSlot || !composerForm) return;
    const d = tr();
    const u = window.EBPAuth?.getUser?.();
    gateSlot.innerHTML = '';

    if (!u) {
      composerForm.hidden = true;
      if (sheetFootEl) sheetFootEl.hidden = true;
      return;
    }
    if (!u.emailVerified) {
      composerForm.hidden = true;
      if (sheetFootEl) sheetFootEl.hidden = true;
      const box = el('div', 'hc-banner');
      box.appendChild(el('span', '', d.verifyPrompt));
      const a = el('a', 'hc-banner-cta', d.verifyCta);
      a.href = '/login';
      box.appendChild(a);
      gateSlot.appendChild(box);
      return;
    }
    if (!u.ugcTermsAccepted) {
      composerForm.hidden = true;
      if (sheetFootEl) sheetFootEl.hidden = true;
      const box = el('div', 'hc-banner');
      box.appendChild(el('span', '', d.ugcPrompt));
      const btn = el('button', 'hc-banner-cta', d.ugcAccept);
      btn.type = 'button';
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        const res = await window.EBPAuth.acceptUgcTerms();
        btn.disabled = false;
        if (res.ok) renderGateAndComposer();
        else setStatus(d.errGeneric, false);
      });
      box.appendChild(btn);
      gateSlot.appendChild(box);
      return;
    }
    if (sheetFootEl) sheetFootEl.hidden = false;
    composerForm.hidden = false;
    renderTaggedChip();
  }

  async function handleReaction(targetVal) {
    if (!activeSlug || !activeRawId || !isSignedIn() || likeInFlight) return { sparked: false, disliked: false };
    const d = tr();
    const u = window.EBPAuth?.getUser?.();
    if (!u) return { sparked: false, disliked: false };
    if (!u.emailVerified) {
      openSheet();
      renderGateAndComposer();
      setStatus(d.verifyPrompt, false);
      return { sparked: false, disliked: false };
    }

    likeInFlight = true;
    const prev = { ...currentSummary };
    const nextReaction = prev.myReaction === targetVal ? 0 : targetVal;
    let nextLikes = prev.likesCount || 0;
    let nextDislikes = prev.dislikesCount;

    if (prev.myReaction === 1) nextLikes = Math.max(0, nextLikes - 1);
    if (nextReaction === 1) nextLikes += 1;

    if (nextDislikes != null) {
      if (prev.myReaction === -1) nextDislikes = Math.max(0, nextDislikes - 1);
      if (nextReaction === -1) nextDislikes += 1;
    }

    currentSummary = {
      ...prev,
      myReaction: nextReaction,
      likesCount: nextLikes,
      dislikesCount: nextDislikes,
    };
    const sparked = nextReaction === 1;
    const disliked = nextReaction === -1;
    syncBarUI();
    if (sparked) {
      triggerLikeSpark(railLikeIco);
      if (isOpen) triggerLikeSpark(sheetLikeBtn);
    } else if (disliked) {
      triggerDislikePop(railDislikeIco);
      if (isOpen) triggerDislikePop(sheetDislikeBtn);
    }

    try {
      const res = await apiCall(`/hymns/${encodeURIComponent(activeSlug)}/reaction`, {
        method: 'POST',
        body: { reaction: nextReaction },
      });
      if (!res.ok) {
        currentSummary = prev;
        syncBarUI();
        setStatus(res.status === 429 ? d.errRate : d.errGeneric, false);
        return { sparked: false, disliked: false };
      }
      summaryCache.set(activeSlug, { ts: Date.now(), summary: { ...currentSummary } });
      return { sparked, disliked };
    } finally {
      likeInFlight = false;
    }
  }

  async function handleToggleLike() {
    if (!activeSlug || !isSignedIn() || likeInFlight) return;
    return handleReaction(1);
  }

  async function fetchSummary(slug) {
    if (!isSignedIn()) return;
    const cached = summaryCache.get(slug);
    if (cached && Date.now() - cached.ts < SUMMARY_CACHE_MS) {
      currentSummary = { ...cached.summary };
      syncBarUI();
      return;
    }
    const mySeq = reqSeq;
    const res = await apiCall(`/hymns/${encodeURIComponent(slug)}/summary`, { method: 'GET' });
    if (mySeq !== reqSeq || slug !== activeSlug || !isSignedIn()) return;
    if (res.ok && res.data) {
      currentSummary = {
        likesCount: Number(res.data.likesCount || 0),
        dislikesCount: res.data.dislikesCount == null ? null : Number(res.data.dislikesCount),
        commentsCount: Number(res.data.commentsCount || 0),
        myReaction: Number(res.data.myReaction || 0),
      };
      summaryCache.set(slug, { ts: Date.now(), summary: { ...currentSummary } });
      syncBarUI();
    }
  }

  async function fetchComments(append = false) {
    if (!activeSlug || !isSignedIn()) return;
    const channelToFetch = activeChannel;
    const mySeq = reqSeq;
    loadingComments = true;
    loadErr = false;
    if (!append) renderCommentsList();
    const qs = new URLSearchParams({ sort: sortMode, limit: '25' });
    if (append && nextCursor) qs.set('cursor', nextCursor);
    const res = await apiCall(`/verses/${encodeURIComponent(channelToFetch)}/comments?${qs.toString()}`, { method: 'GET' });
    if (mySeq !== reqSeq || channelToFetch !== activeChannel || !isSignedIn()) return;
    loadingComments = false;
    if (!res.ok || !Array.isArray(res.data?.comments)) {
      loadErr = true;
      renderCommentsList();
      return;
    }
    comments = append ? [...comments, ...res.data.comments] : res.data.comments;
    nextCursor = res.data.nextCursor || null;
    renderCommentsList();
  }

  async function handlePostComment(rawBody, parentId, btn, onSuccess) {
    if (!isSignedIn()) return;
    const d = tr();
    const body = String(rawBody || '').trim();
    if (!body) return;
    if (body.length > 1000 || countWords(body) > 100) {
      setStatus(d.errLimit, false);
      return;
    }
    setStatus('');
    btn.disabled = true;
    const prevLabel = btn.textContent;
    btn.textContent = d.postingBtn;
    const payload = { body, clientRequestId: makeRequestId() };
    if (parentId) payload.parentId = parentId;
    const res = await apiCall(`/verses/${encodeURIComponent(activeChannel)}/comments`, {
      method: 'POST',
      body: payload,
    });
    btn.disabled = false;
    btn.textContent = prevLabel;
    if (!res.ok) {
      const code = res.data?.error;
      if (code === 'comment_limit') setStatus(d.errLimit, false);
      else if (code === 'comment_content') setStatus(d.errContent, false);
      else if (code === 'duplicate_comment') setStatus(d.errDuplicate, false);
      else if (code === 'email_verification_required') setStatus(d.verifyPrompt, false);
      else if (res.status === 429) setStatus(d.errRate, false);
      else setStatus(d.errGeneric, false);
      return;
    }
    onSuccess?.();
    await fetchComments(false);
  }

  async function handleEditComment(commentId, rawBody, btn, onSuccess) {
    if (!isSignedIn()) return;
    const d = tr();
    const body = String(rawBody || '').trim();
    if (!body) return;
    if (body.length > 1000 || countWords(body) > 100) {
      setStatus(d.errLimit, false);
      return;
    }
    setStatus('');
    btn.disabled = true;
    const prevLabel = btn.textContent;
    btn.textContent = d.savingBtn;
    const res = await apiCall(`/verse-comments/${encodeURIComponent(commentId)}`, {
      method: 'PUT',
      body: { body },
    });
    btn.disabled = false;
    btn.textContent = prevLabel;
    if (!res.ok) {
      const code = res.data?.error;
      if (code === 'comment_limit') setStatus(d.errLimit, false);
      else if (code === 'comment_content') setStatus(d.errContent, false);
      else if (res.status === 429) setStatus(d.errRate, false);
      else setStatus(d.errGeneric, false);
      return;
    }
    onSuccess?.();
    setStatus(d.updatedMsg, true);
    await fetchComments(false);
  }

  function buildCommentNode(c, isReply = false) {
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
    const timeText = c.editedAt ? `${formatRelative(c.createdAt)} ${d.editedTag}` : formatRelative(c.createdAt);
    const authorEl = c.userId
      ? (() => {
          const a = el('a', 'hc-author hc-author-link', c.authorName || 'Miembro');
          a.href = `/member/?id=${encodeURIComponent(c.userId)}`;
          return a;
        })()
      : el('span', 'hc-author', c.authorName || 'Miembro');
    meta.append(authorEl, el('span', 'hc-time', timeText));
    head.append(av, meta);

    const parsed = isReply ? { hymnId: null, cleanBody: c.body || '' } : parseHymnTagFromBody(c.body || '');
    const slipCard = parsed.hymnId ? buildHymnSlipCard(parsed.hymnId) : null;
    const bodyEl = el('p', 'hc-body', parsed.cleanBody);
    if (!parsed.cleanBody) bodyEl.hidden = true;
    const actions = el('div', 'hc-actions');

    const cLike = el('button', 'hc-act-btn' + (c.likedByMe ? ' is-liked' : ''));
    cLike.type = 'button';
    cLike.innerHTML = `${c.likedByMe ? HEART_FILLED_SVG : HEART_SVG}<span>${c.likesCount || 0}</span>`;
    cLike.addEventListener('click', async () => {
      if (!canInteract) { setStatus(me ? d.verifyPrompt : d.signInPrompt, false); return; }
      const nextLiked = !c.likedByMe;
      c.likedByMe = nextLiked;
      c.likesCount = Math.max(0, (c.likesCount || 0) + (nextLiked ? 1 : -1));
      cLike.classList.toggle('is-liked', nextLiked);
      cLike.innerHTML = `${nextLiked ? HEART_FILLED_SVG : HEART_SVG}<span>${c.likesCount}</span>`;
      const res = await apiCall(`/verse-comments/${encodeURIComponent(c.id)}/like`, {
        method: 'POST',
        body: { liked: nextLiked },
      });
      if (res.ok && res.data) {
        c.likedByMe = !!res.data.liked;
        c.likesCount = Number(res.data.likesCount || 0);
        cLike.classList.toggle('is-liked', c.likedByMe);
        cLike.innerHTML = `${c.likedByMe ? HEART_FILLED_SVG : HEART_SVG}<span>${c.likesCount}</span>`;
      }
    });
    actions.appendChild(cLike);

    let replyBox = null;
    if (!isReply && canInteract && me?.ugcTermsAccepted) {
      const repBtn = el('button', 'hc-act-btn', d.replyBtn);
      repBtn.type = 'button';
      repBtn.addEventListener('click', () => {
        if (replyBox) {
          replyBox.remove();
          replyBox = null;
          return;
        }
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
          void handlePostComment(ta.value, c.id, sendB, () => {
            replyBox?.remove();
            replyBox = null;
          });
        });
        item.appendChild(replyBox);
        ta.focus();
      });
      actions.appendChild(repBtn);
    }

    const canEdit = Boolean(me && me.id === c.userId && me.emailVerified);
    let editBox = null;
    if (canEdit) {
      const editBtn = el('button', 'hc-act-btn', d.editBtn);
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => {
        if (editBox) {
          editBox.remove();
          editBox = null;
          if (parsed.cleanBody) bodyEl.hidden = false;
          return;
        }
        bodyEl.hidden = true;
        editBox = el('form', 'hc-reply-box');
        const ta = el('textarea', 'hc-textarea');
        ta.maxLength = 1000;
        ta.value = c.body || '';
        const eActs = el('div', 'hc-reply-actions');
        const cancelB = el('button', 'hc-act-btn', d.cancelBtn);
        cancelB.type = 'button';
        cancelB.addEventListener('click', () => {
          editBox?.remove();
          editBox = null;
          if (parsed.cleanBody) bodyEl.hidden = false;
        });
        const saveB = el('button', 'hc-banner-cta', d.saveBtn);
        saveB.type = 'submit';
        eActs.append(cancelB, saveB);
        editBox.append(ta, eActs);
        editBox.addEventListener('submit', e => {
          e.preventDefault();
          void handleEditComment(c.id, ta.value, saveB, () => {
            editBox?.remove();
            editBox = null;
            if (parsed.cleanBody) bodyEl.hidden = false;
          });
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
        const res = await apiCall(`/verse-comments/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
        if (res.ok) {
          setStatus(d.deletedMsg, true);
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
        const res = await apiCall(`/verse-comments/${encodeURIComponent(c.id)}/report`, {
          method: 'POST',
          body: { reason: 'abuse', details: '' },
        });
        setStatus(res.ok ? d.reportedMsg : d.errGeneric, res.ok);
      });
      actions.appendChild(repFlag);
    }

    item.append(head);
    if (slipCard) item.append(slipCard);
    item.append(bodyEl, actions);

    if (!isReply && Array.isArray(c.replies) && c.replies.length) {
      const repliesWrap = el('div', 'hc-replies');
      c.replies.forEach(r => repliesWrap.appendChild(buildCommentNode(r, true)));
      item.appendChild(repliesWrap);
    }

    return item;
  }

  function renderCommentsList() {
    if (!listEl) return;
    const d = tr();
    listEl.innerHTML = '';
    if (loadingComments && !comments.length) {
      listEl.appendChild(el('p', 'hc-empty', d.loading));
      moreWrap.hidden = true;
      return;
    }
    if (loadErr) {
      listEl.appendChild(el('p', 'hc-empty', d.errLoad));
      moreWrap.hidden = true;
      return;
    }
    if (!comments.length) {
      listEl.appendChild(el('p', 'hc-empty', d.empty));
      moreWrap.hidden = true;
      return;
    }
    comments.forEach(c => listEl.appendChild(buildCommentNode(c, false)));
    moreWrap.hidden = !nextCursor;
  }

  function setHymn(rawId, titleText = '') {
    const slug = slugifyHymnId(rawId);
    if (!slug) return;
    ensureDom();
    activeRawId = String(rawId || '').trim();
    activeTitle = titleText || document.getElementById('title')?.textContent || '';
    if (slug === activeSlug) {
      applyAuthVisibility();
      syncBarUI();
      return;
    }
    activeSlug = slug;
    if (activeChannel === 'church-himnos') {
      taggedHymnId = activeRawId;
    }
    reqSeq++;
    currentSummary = { likesCount: 0, dislikesCount: null, commentsCount: 0, myReaction: 0 };
    loadErr = false;
    setStatus('');
    applyAuthVisibility();
    renderTaggedChip();
    syncBarUI();
    if (isSignedIn()) {
      void fetchSummary(slug);
      if (isOpen) {
        renderGateAndComposer();
        void fetchComments(false);
      }
    }
  }

  async function react(val, sparkHost) {
    if (!isSignedIn()) {
      openSheet();
      return { sparked: false, disliked: false };
    }
    const res = val === 1 ? await handleToggleLike() : await handleReaction(-1);
    if (sparkHost && res?.sparked) triggerLikeSpark(sparkHost);
    if (sparkHost && res?.disliked) triggerDislikePop(sparkHost);
    return res || { sparked: false, disliked: false };
  }

  window.EBPHymnComments = {
    setHymn,
    openSheet,
    closeSheet,
    toggleSheet,
    react,
    parseHymnTagFromBody,
    formatBodyWithHymnTag,
    getSummary: () => ({
      ...currentSummary,
      signedIn: isSignedIn(),
      admin: isAdmin(),
      slug: activeSlug,
      channel: activeChannel,
    }),
    spark: triggerLikeSpark,
    popDislike: triggerDislikePop,
    icons: { thumbUp: thumbUpSvg, thumbDown: thumbDownSvg, comment: COMMENT_SVG },
  };

  window.addEventListener('ebp:langchange', () => {
    syncBarUI();
    renderTaggedChip();
    if (isSignedIn() && isOpen) {
      renderGateAndComposer();
      renderCommentsList();
    }
  });
  window.addEventListener('ebp:authchange', () => {
    summaryCache.clear();
    applyAuthVisibility();
    syncBarUI();
    if (activeSlug && isSignedIn()) {
      if (activeRawId) void fetchSummary(activeSlug);
      if (isOpen) {
        renderGateAndComposer();
        void fetchComments(false);
      }
    }
  });
})();
