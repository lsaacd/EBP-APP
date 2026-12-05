/* =========================================================================
   EBP Web Hymn Community — Likes & Synced Comments for #reader
   1:1 synced with iOS & Android app (verseId = "hymn-<slug>")
   ========================================================================= */
(() => {
  'use strict';

  const API_BASE = 'https://ebp-himnario-sync.himnario.workers.dev';
  const AVATAR_PREFIX = 'https://audio.himnarioebp.com/';
  const SUMMARY_CACHE_MS = 30_000;

  const TEXT = {
    es: {
      likeBtn: 'Me gusta',
      commentsBtn: 'Comentarios',
      heading: 'Reflexiones de la congregación',
      sortNewest: 'Recientes',
      sortTop: 'Destacados',
      signInPrompt: 'Inicia sesión para dar me gusta y ver o publicar comentarios en esta alabanza.',
      signInCta: 'Iniciar sesión',
      ugcPrompt: 'Para comentar, confirma que compartirás con respeto, sin enlaces externos ni lenguaje ofensivo.',
      ugcAccept: 'Aceptar normas',
      verifyPrompt: 'Verifica tu correo electrónico para poder dar me gusta o comentar.',
      verifyCta: 'Ir a mi cuenta',
      placeholder: 'Comparte una reflexión o testimonio sobre esta alabanza…',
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
      deletedMsg: 'Comentario eliminado.',
      updatedMsg: 'Comentario actualizado.',
      loading: 'Cargando comentarios…',
      empty: 'Aún no hay comentarios en esta alabanza. ¡Sé el primero en compartir una reflexión!',
      loadMore: 'Cargar más comentarios',
      wordsLeft: n => `${n} / 100 palabras`,
      errLimit: 'Máximo 100 palabras (1,000 caracteres).',
      errContent: 'Solo texto sin enlaces externos ni lenguaje inapropiado.',
      errDuplicate: 'Ya publicaste ese comentario hace un momento.',
      errRate: 'Has publicado muy rápido. Espera un momento e inténtalo de nuevo.',
      errGeneric: 'No pudimos completar esta acción ahora mismo.',
      errLoad: 'No se pudieron cargar los comentarios en este momento.',
      confirmDelete: '¿Eliminar este comentario?',
      confirmReport: '¿Reportar este comentario para revisión de administración?',
    },
    en: {
      likeBtn: 'Like',
      commentsBtn: 'Comments',
      heading: 'Congregation reflections',
      sortNewest: 'Newest',
      sortTop: 'Top',
      signInPrompt: 'Sign in to like and view or post comments on this hymn.',
      signInCta: 'Sign in',
      ugcPrompt: 'To comment, please agree to post respectfully without external links or offensive language.',
      ugcAccept: 'Accept guidelines',
      verifyPrompt: 'Verify your email address to like or post comments.',
      verifyCta: 'Go to my account',
      placeholder: 'Share a reflection or testimony about this hymn…',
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
      deletedMsg: 'Comment deleted.',
      updatedMsg: 'Comment updated.',
      loading: 'Loading comments…',
      empty: 'No comments on this hymn yet. Be the first to share a reflection!',
      loadMore: 'Load more comments',
      wordsLeft: n => `${n} / 100 words`,
      errLimit: 'Maximum 100 words (1,000 characters).',
      errContent: 'Plain text only — no external links or offensive language.',
      errDuplicate: 'You already posted that comment just a moment ago.',
      errRate: 'You are posting too quickly. Please wait a moment and try again.',
      errGeneric: 'Could not complete that action right now.',
      errLoad: 'Could not load comments right now.',
      confirmDelete: 'Delete this comment?',
      confirmReport: 'Report this comment for admin review?',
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

  function formatRelative(ts) {
    if (!ts) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
    const en = getLang() === 'en';
    if (diffSec < 60) return en ? 'just now' : 'ahora';
    if (diffSec < 3600) {
      const m = Math.floor(diffSec / 60);
      return en ? `${m}m ago` : `hace ${m} min`;
    }
    if (diffSec < 86400) {
      const h = Math.floor(diffSec / 3600);
      return en ? `${h}h ago` : `hace ${h} h`;
    }
    try {
      return new Date(Number(ts)).toLocaleDateString(en ? 'en-US' : 'es-MX', { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  }

  const HEART_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  const HEART_FILLED_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>';
  const COMMENT_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

  const summaryCache = new Map();
  let activeRawId = '';
  let activeSlug = '';
  let currentSummary = { likesCount: 0, commentsCount: 0, myReaction: 0 };
  let isOpen = false;
  let sortMode = 'newest';
  let comments = [];
  let nextCursor = null;
  let loadingComments = false;
  let loadErr = false;
  let likeInFlight = false;
  let reqSeq = 0;

  let rootEl = null;
  let guestGateEl = null;
  let guestGateTextEl = null;
  let guestGateLinkEl = null;
  let barEl = null;
  let likeBtn = null;
  let likeCountEl = null;
  let toggleBtn = null;
  let cmtCountEl = null;
  let panelEl = null;
  let headingEl = null;
  let statusEl = null;
  let gateSlot = null;
  let composerForm = null;
  let composerInput = null;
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

  function loginUrlWithNext() {
    const target = activeRawId
      ? `/himnos/${encodeURIComponent(activeRawId)}`
      : `${window.location.pathname || '/himnos'}${window.location.search || ''}`;
    return `/login?next=${encodeURIComponent(target)}`;
  }

  function ensureDom() {
    if (rootEl) return rootEl;
    const reading = document.querySelector('#reader .reading');
    const nav = reading?.querySelector('.reading-nav');
    if (!reading) return null;

    rootEl = el('section', 'hymn-community');
    rootEl.id = 'hymn-community-section';
    rootEl.setAttribute('aria-label', tr().commentsBtn);

    // Login-only gate shown to signed-out visitors (0 Worker API calls!)
    guestGateEl = el('div', 'hc-login-only');
    guestGateEl.hidden = true;
    const gateLeft = el('div', 'hc-login-only-left');
    gateLeft.innerHTML = `${COMMENT_SVG}`;
    guestGateTextEl = el('span', '', tr().signInPrompt);
    gateLeft.appendChild(guestGateTextEl);
    guestGateLinkEl = el('a', 'hc-banner-cta', tr().signInCta);
    guestGateLinkEl.href = loginUrlWithNext();
    guestGateEl.append(gateLeft, guestGateLinkEl);
    rootEl.appendChild(guestGateEl);

    barEl = el('div', 'hc-bar');
    barEl.hidden = true;
    likeBtn = el('button', 'hc-pill-btn');
    likeBtn.type = 'button';
    likeBtn.setAttribute('aria-pressed', 'false');
    likeBtn.innerHTML = `${HEART_SVG}<span data-hc-like-lbl></span><span class="hc-count" data-hc-like-cnt>0</span>`;
    likeCountEl = likeBtn.querySelector('[data-hc-like-cnt]');

    toggleBtn = el('button', 'hc-pill-btn');
    toggleBtn.type = 'button';
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.innerHTML = `${COMMENT_SVG}<span data-hc-cmt-lbl></span><span class="hc-count" data-hc-cmt-cnt>0</span>`;
    cmtCountEl = toggleBtn.querySelector('[data-hc-cmt-cnt]');

    barEl.append(likeBtn, toggleBtn);
    rootEl.appendChild(barEl);

    panelEl = el('div', 'hc-panel');
    panelEl.hidden = true;

    const head = el('div', 'hc-panel-head');
    headingEl = el('h2', '', tr().heading);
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
    head.append(headingEl, sortGroup);

    statusEl = el('p', 'hc-status');
    statusEl.setAttribute('role', 'status');
    statusEl.hidden = true;

    gateSlot = el('div');

    composerForm = el('form', 'hc-composer');
    composerForm.hidden = true;
    composerInput = el('textarea', 'hc-textarea');
    composerInput.maxLength = 1000;
    composerInput.placeholder = tr().placeholder;
    composerInput.setAttribute('aria-label', tr().placeholder);
    const foot = el('div', 'hc-composer-foot');
    composerWordEl = el('span', 'hc-word-count', tr().wordsLeft(0));
    composerSubmit = el('button', 'hc-banner-cta', tr().postBtn);
    composerSubmit.type = 'submit';
    foot.append(composerWordEl, composerSubmit);
    composerForm.append(composerInput, foot);

    listEl = el('div', 'hc-list');
    moreWrap = el('div', 'hc-more-wrap');
    moreWrap.hidden = true;
    moreBtn = el('button', 'hc-pill-btn', tr().loadMore);
    moreBtn.type = 'button';
    moreBtn.addEventListener('click', () => void fetchComments(true));
    moreWrap.appendChild(moreBtn);

    panelEl.append(head, statusEl, gateSlot, composerForm, listEl, moreWrap);
    rootEl.appendChild(panelEl);

    if (nav) reading.insertBefore(rootEl, nav);
    else reading.appendChild(rootEl);

    likeBtn.addEventListener('click', () => void handleToggleLike());
    toggleBtn.addEventListener('click', () => {
      if (!isSignedIn()) return;
      isOpen = !isOpen;
      panelEl.hidden = !isOpen;
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      toggleBtn.classList.toggle('is-active', isOpen);
      if (isOpen) {
        renderGateAndComposer();
        void fetchComments(false);
      }
    });

    composerInput.addEventListener('input', () => {
      const w = countWords(composerInput.value);
      composerWordEl.textContent = tr().wordsLeft(w);
      composerWordEl.classList.toggle('is-over', w > 100);
    });

    composerForm.addEventListener('submit', e => {
      e.preventDefault();
      void handlePostComment(composerInput.value, null, composerSubmit, () => {
        composerInput.value = '';
        composerWordEl.textContent = tr().wordsLeft(0);
        composerWordEl.classList.remove('is-over');
      });
    });

    return rootEl;
  }

  function syncSortUI() {
    if (!panelEl) return;
    const d = tr();
    panelEl.querySelectorAll('[data-hc-sort]').forEach(b => {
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
    if (!likeBtn || !toggleBtn) return;
    const d = tr();
    const liked = currentSummary.myReaction === 1;
    likeBtn.classList.toggle('is-active', liked);
    likeBtn.setAttribute('aria-pressed', String(liked));
    const oldSvg = likeBtn.querySelector('svg');
    if (oldSvg) oldSvg.outerHTML = liked ? HEART_FILLED_SVG : HEART_SVG;
    likeBtn.querySelector('[data-hc-like-lbl]').textContent = d.likeBtn;
    likeCountEl.textContent = String(currentSummary.likesCount || 0);

    toggleBtn.querySelector('[data-hc-cmt-lbl]').textContent = d.commentsBtn;
    cmtCountEl.textContent = String(currentSummary.commentsCount || 0);
    if (headingEl) headingEl.textContent = d.heading;
    if (composerInput) composerInput.placeholder = d.placeholder;
    if (composerSubmit && !composerSubmit.disabled) composerSubmit.textContent = d.postBtn;
    if (moreBtn) moreBtn.textContent = d.loadMore;
    syncSortUI();
  }

  function applyAuthVisibility() {
    if (!rootEl) return;
    const signed = isSignedIn();
    if (guestGateEl) guestGateEl.hidden = signed;
    if (barEl) barEl.hidden = !signed;
    if (!signed) {
      isOpen = false;
      comments = [];
      nextCursor = null;
      if (panelEl) panelEl.hidden = true;
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.classList.remove('is-active');
      }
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
      const box = el('div', 'hc-banner');
      box.appendChild(el('span', '', d.signInPrompt));
      const a = el('a', 'hc-banner-cta', d.signInCta);
      a.href = '/login';
      box.appendChild(a);
      gateSlot.appendChild(box);
      return;
    }
    if (!u.emailVerified) {
      composerForm.hidden = true;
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
    composerForm.hidden = false;
  }

  async function handleToggleLike() {
    if (!activeSlug || !isSignedIn() || likeInFlight) return;
    const d = tr();
    const u = window.EBPAuth?.getUser?.();
    if (!u) return;
    if (!u.emailVerified) {
      isOpen = true;
      panelEl.hidden = false;
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.classList.add('is-active');
      renderGateAndComposer();
      setStatus(d.verifyPrompt, false);
      return;
    }
    likeInFlight = true;
    const prev = { ...currentSummary };
    const nextReaction = prev.myReaction === 1 ? 0 : 1;
    currentSummary = {
      ...prev,
      myReaction: nextReaction,
      likesCount: Math.max(0, (prev.likesCount || 0) + (nextReaction === 1 ? 1 : -1)),
    };
    syncBarUI();
    try {
      const res = await apiCall(`/hymns/${encodeURIComponent(activeSlug)}/reaction`, {
        method: 'POST',
        body: { reaction: nextReaction },
      });
      if (!res.ok) {
        currentSummary = prev;
        syncBarUI();
        setStatus(res.status === 429 ? d.errRate : d.errGeneric, false);
      } else {
        summaryCache.set(activeSlug, { ts: Date.now(), summary: { ...currentSummary } });
      }
    } finally {
      likeInFlight = false;
    }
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
        commentsCount: Number(res.data.commentsCount || 0),
        myReaction: Number(res.data.myReaction || 0),
      };
      summaryCache.set(slug, { ts: Date.now(), summary: { ...currentSummary } });
      syncBarUI();
    }
  }

  async function fetchComments(append = false) {
    if (!activeSlug || !isSignedIn()) return;
    const mySeq = reqSeq;
    loadingComments = true;
    loadErr = false;
    if (!append) renderCommentsList();
    const qs = new URLSearchParams({ sort: sortMode, limit: '20' });
    if (append && nextCursor) qs.set('cursor', nextCursor);
    const res = await apiCall(`/verses/hymn-${encodeURIComponent(activeSlug)}/comments?${qs.toString()}`, { method: 'GET' });
    if (mySeq !== reqSeq || !isSignedIn()) return;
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
    const res = await apiCall(`/verses/hymn-${encodeURIComponent(activeSlug)}/comments`, {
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
    currentSummary.commentsCount = (currentSummary.commentsCount || 0) + 1;
    summaryCache.set(activeSlug, { ts: Date.now(), summary: { ...currentSummary } });
    syncBarUI();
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
      av.appendChild(img);
    } else {
      av.textContent = (c.authorInitials || 'U').slice(0, 2);
    }
    const meta = el('div', 'hc-author-wrap');
    const timeText = c.editedAt ? `${formatRelative(c.createdAt)} ${d.editedTag}` : formatRelative(c.createdAt);
    meta.append(el('span', 'hc-author', c.authorName || 'Miembro'), el('span', 'hc-time', timeText));
    head.append(av, meta);

    const bodyEl = el('p', 'hc-body', c.body || '');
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
          bodyEl.hidden = false;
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
          bodyEl.hidden = false;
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
            bodyEl.hidden = false;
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
          currentSummary.commentsCount = Math.max(0, (currentSummary.commentsCount || 1) - 1);
          summaryCache.set(activeSlug, { ts: Date.now(), summary: { ...currentSummary } });
          syncBarUI();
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

    item.append(head, bodyEl, actions);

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

  function setHymn(rawId) {
    const slug = slugifyHymnId(rawId);
    if (!slug) return;
    if (!ensureDom()) return;
    activeRawId = String(rawId || '').trim();
    if (slug === activeSlug) {
      applyAuthVisibility();
      syncBarUI();
      return;
    }
    activeSlug = slug;
    reqSeq++;
    currentSummary = { likesCount: 0, commentsCount: 0, myReaction: 0 };
    isOpen = false;
    comments = [];
    nextCursor = null;
    loadErr = false;
    panelEl.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.classList.remove('is-active');
    setStatus('');
    applyAuthVisibility();
    syncBarUI();
    if (isSignedIn()) {
      void fetchSummary(slug);
    }
  }

  window.EBPHymnComments = { setHymn };

  window.addEventListener('ebp:langchange', () => {
    syncBarUI();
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
      void fetchSummary(activeSlug);
      if (isOpen) {
        renderGateAndComposer();
        void fetchComments(false);
      }
    }
  });
})();
