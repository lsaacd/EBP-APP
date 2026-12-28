/* =========================================================================
   EBP Web Audio Player — Concept 22 ("Separación Pura")
   - Audio-only adaptive Light/Dark floating dock (ZERO duplicate reactions!)
   - Lazy-ready reader mode (0 wasted audio fetches until Play is clicked)
   - Dismissible (×) with clean bottom-right Audio reopen pill & left-rail trigger
   - Upgraded Dark Radial-Burgundy Full Pop-Up (+ Like 8-Spark, Dislike, Comments, 1× Speed)
   ========================================================================= */
window.EBPAudio = {
  create({ data, onRead, onFavorite, isFavorite }) {
    const $ = id => document.getElementById(id);
    const make = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    };

    const cover = '/images/hymn-cover.png';
    const byId = new Map(data.map(h => [h.id, h]));
    const audio = $('audio');
    audio.hidden = true;
    audio.controls = false;
    document.body.append(audio);

    const RATES = [1, 1.25, 1.5, 0.75];
    let current = null;       // actively loaded/playing track ID
    let previewId = null;     // ready-to-play hymn shown in reader dock before Play is pressed
    let queue = [];
    let shuffle = false;
    let repeat = 'off';
    let playbackRate = 1;
    let readerId = null;
    let readerSeq = [];
    let dockDismissed = false;
    let playVersion = 0;
    let listsHost = null;
    // AGENT NOTE (Dec 10, 2026): 612/655 recordings on Cloudflare R2 were losslessly
    // trimmed (leading + trailing silence) and remuxed with +faststart (v2), so ?v=2
    // busts browser/CDN caches cleanly and tracks start directly on byte 0 (no JS seek).
    const AUDIO_ASSET_REV = 2;
    // Per-hymn revision bumps for recordings replaced after the Dec 10 v2 batch.
    // • '459' (Dec 28, 2026): Replaced duplicate #460 audio with authentic #459 "Los Malos Tiempos".
    const AUDIO_TRACK_REVISIONS = { '459': 3 };
    let shuffleDeck = [];
    let shuffleKey = '';
    let prefetchTimer = null;
    let prefetchedUrl = '';
    const prefetchEl = typeof Audio !== 'undefined' ? new Audio() : null;
    if (prefetchEl) prefetchEl.preload = 'metadata';

    function releaseWebPrefetch() {
      if (prefetchTimer) { clearTimeout(prefetchTimer); prefetchTimer = null; }
      if (prefetchEl && prefetchedUrl) {
        prefetchedUrl = '';
        try {
          prefetchEl.removeAttribute('src');
          prefetchEl.load();
        } catch {}
      }
    }

    function audioUrlFor(h, { bypassRev = false, cacheBust = 0 } = {}) {
      const rawBase = window.EBP_AUDIO_BASE_URL || '/audio/';
      const base = new URL(rawBase.endsWith('/') ? rawBase : `${rawBase}/`, location.origin).href;
      const url = new URL(encodeURIComponent(h.audioFile), base);
      const rev = AUDIO_TRACK_REVISIONS[String(h.id)] ?? AUDIO_ASSET_REV;
      if (!bypassRev && rev > 1 && /^https?:/i.test(rawBase)) {
        url.searchParams.set('v', String(rev));
      }
      if (cacheBust && /^https?:/i.test(rawBase)) {
        url.searchParams.set('r', String(cacheBust));
      }
      return url.href;
    }

    function resetShuffleDeck() {
      shuffleDeck = [];
      shuffleKey = '';
    }

    function resolveNextTrackId(tid, activeQueue, direction) {
      if (!tid || !activeQueue.length) return null;
      if (shuffle && activeQueue.length > 1) {
        const key = activeQueue.join('\u0001');
        if (shuffleKey !== key || shuffleDeck.length !== activeQueue.length || !shuffleDeck.includes(tid)) {
          const rest = activeQueue.filter(x => x !== tid);
          for (let i = rest.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [rest[i], rest[j]] = [rest[j], rest[i]];
          }
          shuffleDeck = activeQueue.includes(tid) ? [tid, ...rest] : rest;
          shuffleKey = key;
        }
        const idx = shuffleDeck.indexOf(tid);
        return idx >= 0 ? shuffleDeck[(idx + direction + shuffleDeck.length) % shuffleDeck.length] : null;
      }
      let pos = activeQueue.indexOf(tid) + direction;
      if (pos < 0 || pos >= activeQueue.length) {
        if (repeat !== 'all') return null;
        pos = (pos + activeQueue.length) % activeQueue.length;
      }
      return activeQueue[pos] ?? null;
    }

    function scheduleWebPrefetch(fromId) {
      if (prefetchTimer) { clearTimeout(prefetchTimer); prefetchTimer = null; }
      if (!prefetchEl || !fromId) return;
      const activeQueue = queue.length ? queue : readerSeq.filter(x => byId.get(x)?.hasAudio);
      const nextId = resolveNextTrackId(fromId, activeQueue, 1);
      const nextHymn = nextId && nextId !== fromId ? byId.get(nextId) : null;
      if (!nextHymn?.hasAudio) return;
      const nextUrl = audioUrlFor(nextHymn);
      if (nextUrl === prefetchedUrl) return;
      prefetchTimer = setTimeout(() => {
        prefetchTimer = null;
        try {
          prefetchedUrl = nextUrl;
          prefetchEl.src = nextUrl;
          prefetchEl.load();
        } catch {}
      }, 900);
    }

    let lists = [];
    try {
      const raw = JSON.parse(localStorage.getItem('ebp-lists') || '[]');
      if (Array.isArray(raw)) {
        lists = raw
          .filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.ids))
          .map(p => ({ ...p, ids: p.ids.filter(id => byId.has(id)) }));
      }
    } catch {}

    const image = cls => {
      const img = make('img', cls);
      img.src = cover;
      img.alt = 'Portada de Himnario El Buen Pastor';
      img.width = 72;
      img.height = 72;
      return img;
    };

    const button = (label, text, action) => {
      const b = make('button', '');
      if (window.EBPUI?.label) window.EBPUI.label(b, text);
      else b.textContent = text;
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.onclick = action;
      return b;
    };

    const paths = {
      play: 'M8 4v16l12-8Z',
      pause: 'M7 4v16M17 4v16',
      previous: 'M5 4v16M19 5 7 12l12 7Z',
      next: 'M19 4v16M5 5l12 7-12 7Z',
      shuffle: 'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-2 5-5m2-2c2-3 3-5 5-5h3m-4-4 4 4-4 4',
      repeat: 'M4 9V6h15l-3-3m3 3-3 3M20 15v3H5l3 3m-3-3 3-3',
      list: 'M3 5h13M3 10h13M3 15h8m6-3v9m-4-4h8',
      queue: 'M3 5h18M3 10h13M3 15h8m6-2v7c0 3-5 3-5 0s5-3 5 0m0-7 4-1v5',
      share: 'M8 12 17 5M8 12l9 7M5 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M19 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6M19 16a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
      down: 'm5 9 7 7 7-7',
      expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
      close: 'M18 6 6 18M6 6l12 12',
      volume: 'M3 9h4l5-4v14l-5-4H3ZM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14',
      muted: 'M3 9h4l5-4v14l-5-4H3Zm13 0 5 6m0-6-5 6',
    };

    function icon(target, name) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('fill', name === 'play' ? 'currentColor' : 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', name === 'pause' ? '3.2' : '1.85');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      path.setAttribute('d', paths[name]);
      svg.append(path);
      target.replaceChildren(svg);
    }

    const activeTrackId = () => current || previewId;

    // ── 1. SPOTIFY-INSPIRED EBP FLOATING DOCK (CLEAN 3-ZONE + HOVER SCRUBBER) ──
    const dock = make('section', 'audio-dock');
    dock.hidden = true;
    dock.setAttribute('aria-label', 'Reproductor de alabanzas');

    const identity = button('Abrir reproductor completo', '', () => openFull());
    identity.className = 'dock-identity';
    const title = make('span', 'dock-title');
    const dockSub = make('span', 'dock-sub', '');
    const timeReadout = make('span', 'dock-mob-time', '0:00 / 0:00');
    const identityText = make('span', 'dock-id-text');
    identityText.append(dockSub, title, timeReadout);
    identity.append(image('dock-cover'), identityText);

    const dockCenter = make('div', 'dock-center');
    const transport = make('div', 'dock-transport');
    const dockRandom = button('Activar reproducción aleatoria', '', () => {
      shuffle = !shuffle;
      resetShuffleDeck();
      sync();
      if (current) scheduleWebPrefetch(current);
    });
    dockRandom.className = 'dock-mode-btn dock-shuffle';
    const prev = button('Audio anterior', '', () => skip(-1));
    const toggle = button('Reproducir', '', () => toggleAudio());
    const next = button('Audio siguiente', '', () => skip(1));
    const dockRepeat = button('Cambiar repetición', '', () => {
      repeat = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off';
      audio.loop = repeat === 'one';
      sync();
    });
    dockRepeat.className = 'dock-mode-btn dock-repeat';
    toggle.className = 'dock-play';
    transport.append(dockRandom, prev, toggle, next, dockRepeat);

    // Spotify-style timeline: Elapsed | Scrub Track + Hover Time Bubble | Duration
    const dockTimeline = make('div', 'dock-timeline');
    const dockElapsed = make('span', 'dock-ts is-elapsed', '0:00');
    const dockDuration = make('span', 'dock-ts is-duration', '0:00');
    const progWrap = make('div', 'dock-prog-wrap');
    const progTrack = make('div', 'dock-prog-track');
    const progFill = make('div', 'dock-prog-fill');
    const progThumb = make('span', 'dock-prog-thumb');
    progThumb.setAttribute('aria-hidden', 'true');
    const progTip = make('span', 'dock-scrub-tip', '0:00');
    progTip.setAttribute('aria-hidden', 'true');
    progTrack.append(progFill);
    const seek = make('input', '');
    seek.type = 'range';
    seek.min = '0';
    seek.max = '0';
    seek.step = '.1';
    seek.value = '0';
    seek.disabled = true;
    seek.setAttribute('aria-label', 'Posición del audio');
    seek.oninput = () => {
      if (Number.isFinite(audio.duration)) {
        audio.currentTime = Number(seek.value);
        syncTime();
      }
    };
    progWrap.append(progTip, progTrack, progThumb, seek);
    dockTimeline.append(dockElapsed, progWrap, dockDuration);
    dockCenter.append(transport, dockTimeline);

    const actions = make('div', 'dock-actions');
    const dockSpeed = button('Cambiar velocidad de reproducción', '1×', () => cycleRate());
    dockSpeed.className = 'dock-speed';

    const dockMute = button('Silenciar o activar audio', '', () => { audio.muted = !audio.muted; });
    dockMute.className = 'dock-mute';
    const volWrap = make('div', 'dock-volume-group');
    const volume = make('input', 'dock-volume');
    volume.type = 'range';
    volume.min = '0';
    volume.max = '1';
    volume.step = '.01';
    volume.value = '1';
    volume.setAttribute('aria-label', 'Volumen');
    volume.oninput = () => { audio.muted = false; audio.volume = Number(volume.value); };
    volWrap.append(dockMute, volume);

    const expandDock = button('Ampliar reproductor', '', () => openFull());
    expandDock.className = 'dock-expand';

    const close = button('Cerrar reproductor', '', () => dismissDock());
    close.className = 'dock-close';

    actions.append(dockSpeed, volWrap, expandDock, close);

    const message = make('p', 'dock-message');
    message.setAttribute('role', 'status');

    dock.append(identity, dockCenter, actions, message);
    document.body.append(dock);

    icon(dockRandom, 'shuffle');
    icon(prev, 'previous');
    icon(next, 'next');
    icon(dockRepeat, 'repeat');
    icon(expandDock, 'expand');
    icon(close, 'close');

    // ── 2. UPGRADED DARK RADIAL-BURGUNDY FULL POP-UP PLAYER ──
    const full = make('dialog', 'full-player');
    full.setAttribute('aria-label', 'Reproductor completo');

    const fullHeader = make('div', 'full-player-header');
    const fullHeading = make('div', '');
    fullHeading.append(make('p', 'full-eyebrow', 'REPRODUCIENDO'), make('p', '', 'Himnario El Buen Pastor'));
    const fullCloseBtn = button('Detener y cerrar reproductor', '', () => {
      full.close();
      dismissDock();
      if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    });
    const minimize = button('Minimizar reproductor', '', () => full.close());
    fullCloseBtn.className = 'full-header-btn';
    minimize.className = 'full-header-btn';
    icon(fullCloseBtn, 'close');
    icon(minimize, 'down');
    fullHeader.append(fullCloseBtn, fullHeading, minimize);

    const fullBody = make('div', 'full-player-body');
    const art = make('div', 'full-art');
    art.append(image('full-cover'));

    const fullInfo = make('div', 'full-info');
    const fullTitle = make('h2', 'full-title');
    const fullArtist = make('p', 'full-artist');

    const fullTimeline = make('div', 'full-timeline');
    const fullSeekWrap = make('div', 'full-seek-wrap');
    const fullTip = make('span', 'full-scrub-tip', '0:00');
    fullTip.setAttribute('aria-hidden', 'true');
    const fullSeek = make('input', '');
    const fullTimes = make('div', 'full-times');
    const fullElapsed = make('span', '', '0:00');
    const fullDuration = make('span', '', '0:00');
    fullSeek.type = 'range';
    fullSeek.min = '0';
    fullSeek.max = '0';
    fullSeek.step = '.1';
    fullSeek.value = '0';
    fullSeek.disabled = true;
    fullSeek.setAttribute('aria-label', 'Posición en el reproductor completo');
    fullSeek.oninput = () => {
      if (Number.isFinite(audio.duration)) {
        audio.currentTime = Number(fullSeek.value);
        syncTime();
      }
    };
    fullSeekWrap.append(fullTip, fullSeek);
    fullTimes.append(fullElapsed, fullDuration);
    fullTimeline.append(fullSeekWrap, fullTimes);

    const fullTransport = make('div', 'full-transport');
    const fullRandom = button('Activar reproducción aleatoria', '', () => {
      shuffle = !shuffle;
      resetShuffleDeck();
      sync();
      if (current) scheduleWebPrefetch(current);
    });
    const fullPrev = button('Audio anterior', '', () => skip(-1));
    const fullToggle = button('Reproducir', '', () => toggleAudio());
    const fullNext = button('Audio siguiente', '', () => skip(1));
    const fullRepeat = button('Cambiar repetición', '', () => {
      repeat = repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off';
      audio.loop = repeat === 'one';
      sync();
    });
    fullToggle.className = 'full-play';
    icon(fullRandom, 'shuffle');
    icon(fullPrev, 'previous');
    icon(fullNext, 'next');
    icon(fullRepeat, 'repeat');
    fullTransport.append(fullRandom, fullPrev, fullToggle, fullNext, fullRepeat);

    // New Upgraded Community & Speed Pill Row inside Full Pop-Up
    const fullCommunityBar = make('div', 'full-community-bar');
    const fullLike = button('Me gusta', '', async () => {
      const tid = activeTrackId();
      if (!tid) return;
      if (window.EBPHymnComments?.setHymn) {
        const h = byId.get(tid);
        window.EBPHymnComments.setHymn(tid, h?.title || '');
        if (!window.EBPAuth?.isSignedIn?.()) {
          full.close();
          window.EBPHymnComments.openSheet();
          return;
        }
        await window.EBPHymnComments.react(1, fullLike);
      }
    });
    fullLike.className = 'full-pill-btn';

    const fullDislike = button('No me gusta', '', async () => {
      const tid = activeTrackId();
      if (!tid) return;
      if (window.EBPHymnComments?.setHymn) {
        const h = byId.get(tid);
        window.EBPHymnComments.setHymn(tid, h?.title || '');
        if (!window.EBPAuth?.isSignedIn?.()) {
          full.close();
          window.EBPHymnComments.openSheet();
          return;
        }
        await window.EBPHymnComments.react(-1, fullDislike);
      }
    });
    fullDislike.className = 'full-pill-btn';

    const fullCmt = button('Abrir Comunidad y Testimonios', '', () => {
      const tid = activeTrackId();
      full.close();
      if (tid) {
        if (readerId !== tid) onRead(tid);
        window.EBPHymnComments?.openSheet?.({ channel: 'church-himnos', hymnId: tid });
      }
    });
    fullCmt.className = 'full-pill-btn';

    const fullSpeed = button('Velocidad de reproducción', '1×', () => cycleRate());
    fullSpeed.className = 'full-pill-btn';

    fullCommunityBar.append(fullLike, fullDislike, fullCmt, fullSpeed);

    const fullActions = make('div', 'full-actions');
    const fullAdd = button('Agregar a una lista', '', () => openLists(activeTrackId()));
    const fullFavorite = button('Guardar marcador', '', () => {
      const tid = activeTrackId();
      if (tid) { onFavorite(tid); sync(); }
    });
    const fullShare = button('Compartir esta alabanza', '', () => {
      const h = byId.get(activeTrackId());
      if (h) window.EBPSharing?.open?.(h);
    });
    const fullQueue = button('Ver cola de reproducción', '', () => openQueue());
    icon(fullAdd, 'list');
    icon(fullShare, 'share');
    icon(fullQueue, 'queue');
    fullActions.append(fullAdd, fullFavorite, fullShare, fullQueue);

    const readLyrics = button('Leer la letra de esta alabanza', '', () => {
      full.close();
      const tid = activeTrackId();
      if (tid) onRead(tid);
    });
    readLyrics.className = 'full-read';
    readLyrics.innerHTML = '<span>Ver letra del himno</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';

    const fullStatus = make('p', 'full-status');
    fullStatus.setAttribute('role', 'status');

    fullInfo.append(fullTitle, fullArtist, fullTimeline, fullTransport, fullCommunityBar, fullActions, readLyrics, fullStatus);
    fullBody.append(art, fullInfo);
    full.append(fullHeader, fullBody);
    document.body.append(full);

    toggle.title = fullToggle.title = 'Pausar o continuar';
    toggle.setAttribute('aria-keyshortcuts', 'Space');
    fullToggle.setAttribute('aria-keyshortcuts', 'Space');

    const fullVolume = make('div', 'full-volume');
    const fullVolumeRange = make('input', '');
    const volumeValue = make('output', '');
    fullVolumeRange.id = 'full-volume';
    fullVolumeRange.type = 'range';
    fullVolumeRange.min = '0';
    fullVolumeRange.max = '1';
    fullVolumeRange.step = '.01';
    const mute = button('Ajustar volumen', '', () => { audio.muted = !audio.muted; });

    function syncVolume() {
      const level = audio.muted ? 0 : audio.volume;
      const percent = `${Math.round(level * 100)}%`;
      const isMuted = audio.muted || !audio.volume;
      volume.value = fullVolumeRange.value = String(level);
      volume.style.setProperty('--volume-progress', percent);
      fullVolumeRange.style.setProperty('--volume-progress', percent);
      volumeValue.textContent = percent;
      volume.setAttribute('aria-valuetext', percent);
      fullVolumeRange.setAttribute('aria-valuetext', percent);
      mute.setAttribute('aria-label', 'Ajustar volumen: ' + percent);
      mute.title = 'Volumen · ' + percent;
      dockMute.setAttribute('aria-label', isMuted ? 'Activar sonido' : 'Silenciar audio');
      dockMute.setAttribute('aria-pressed', String(isMuted));
      dockMute.title = isMuted ? 'Activar sonido' : 'Silenciar';
      icon(mute, isMuted ? 'muted' : 'volume');
      icon(dockMute, isMuted ? 'muted' : 'volume');
    }

    const volumePopup = make('div', 'volume-popup');
    volumePopup.id = 'volume-popup';
    volumePopup.hidden = true;
    mute.setAttribute('aria-controls', volumePopup.id);
    mute.setAttribute('aria-expanded', 'false');
    function closeVolume() {
      volumePopup.hidden = true;
      mute.setAttribute('aria-expanded', 'false');
    }
    mute.onclick = () => {
      const open = volumePopup.hidden;
      volumePopup.hidden = !open;
      mute.setAttribute('aria-expanded', String(open));
      if (open) fullVolumeRange.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', e => { if (!fullVolume.contains(e.target)) closeVolume(); });
    fullVolume.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !volumePopup.hidden) {
        e.preventDefault();
        e.stopPropagation();
        closeVolume();
        mute.focus();
      }
    });
    full.addEventListener('close', closeVolume);
    fullVolumeRange.oninput = () => { audio.muted = false; audio.volume = Number(fullVolumeRange.value); };
    fullVolumeRange.setAttribute('aria-label', 'Volumen');
    volumePopup.append(fullVolumeRange, volumeValue);
    fullVolume.append(mute, volumePopup);
    fullActions.prepend(fullVolume);
    audio.addEventListener('volumechange', syncVolume);
    syncVolume();

    dock.tabIndex = 0;
    dock.setAttribute('aria-description', 'Haz clic en el reproductor o pulsa Intro para ampliarlo.');
    dock.addEventListener('click', e => {
      if (!e.target.closest('button,input,a,select,textarea,label,.dock-prog-wrap,.dock-timeline')) openFull();
    });

    function bindScrubHover(wrapEl, tipEl, rangeEl) {
      const showAt = clientX => {
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (!dur) { tipEl.classList.remove('is-visible'); return; }
        const rect = wrapEl.getBoundingClientRect();
        if (!rect.width) return;
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        tipEl.textContent = timestamp(ratio * dur);
        tipEl.style.left = `${(ratio * 100).toFixed(2)}%`;
        tipEl.classList.add('is-visible');
      };
      wrapEl.addEventListener('pointermove', e => showAt(e.clientX));
      wrapEl.addEventListener('pointerenter', e => showAt(e.clientX));
      wrapEl.addEventListener('pointerleave', () => tipEl.classList.remove('is-visible'));
      rangeEl.addEventListener('input', () => {
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        if (!dur) return;
        const ratio = Math.max(0, Math.min(1, Number(rangeEl.value) / dur));
        tipEl.textContent = timestamp(Number(rangeEl.value));
        tipEl.style.left = `${(ratio * 100).toFixed(2)}%`;
      });
    }
    bindScrubHover(progWrap, progTip, seek);
    bindScrubHover(fullSeekWrap, fullTip, fullSeek);
    dock.addEventListener('keydown', e => {
      if (e.target === dock && e.key === 'Enter') { e.preventDefault(); openFull(); }
    });

    let fullOpener = null;
    function openFull() {
      const tid = activeTrackId();
      if (!tid) return;
      sync();
      syncFullCommunity();
      if (!full.open) {
        fullOpener = document.activeElement;
        full.showModal();
        fullToggle.focus({ preventScroll: true });
      }
    }
    full.addEventListener('close', () => {
      if (fullOpener?.isConnected && fullOpener.getClientRects().length) fullOpener.focus({ preventScroll: true });
    });

    const ICO_CLOSE_SM = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    const ICO_PLAY_SM = '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M7.5 4.8v14.4L19.2 12 7.5 4.8Z"/></svg>';
    const ICO_CHECK_SM = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
    const ICO_CHEV_R = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
    const ICO_TRASH = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6h12Z"/></svg>';
    const ICO_EDIT = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    const ICO_LIST_EMPTY = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h14M3 12h14M3 18h9"/><circle cx="18.5" cy="17.5" r="2.5"/><path d="M21 17.5V10"/></svg>';

    const panel = make('dialog', 'audio-panel');
    panel.setAttribute('aria-labelledby', 'audio-panel-title');
    const panelTitle = make('h2', '', '');
    panelTitle.id = 'audio-panel-title';
    const panelClose = button('Cerrar listas', '', () => panel.close());
    panelClose.className = 'panel-close';
    panelClose.innerHTML = ICO_CLOSE_SM;
    const content = make('div', 'audio-panel-content');
    panel.append(panelClose, panelTitle, content);
    document.body.append(panel);

    let panelOpener = null;
    panel.addEventListener('close', () => {
      if (panelOpener?.isConnected && panelOpener.getClientRects().length) panelOpener.focus({ preventScroll: true });
    });

    function dismissOnBackdrop(dialog) {
      let startedOutside = false;
      const outside = e => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialog.addEventListener('pointerdown', e => { startedOutside = e.target === dialog && outside(e); });
      dialog.addEventListener('click', e => {
        if (dialog.open && startedOutside && e.target === dialog && outside(e)) dialog.close();
        startedOutside = false;
      });
      dialog.addEventListener('pointercancel', () => { startedOutside = false; });
      dialog.addEventListener('close', () => { startedOutside = false; });
    }
    dismissOnBackdrop(full);
    dismissOnBackdrop(panel);

    function openPanel(name, detail = false) {
      if (!panel.open) panelOpener = document.activeElement;
      panel.classList.toggle('is-detail', Boolean(detail));
      panelTitle.textContent = name;
      content.replaceChildren();
      if (!panel.open) panel.showModal();
    }

    function saveLists() {
      try { localStorage.setItem('ebp-lists', JSON.stringify(lists)); }
      catch { message.textContent = 'No se pudieron guardar tus listas. Se conservarán durante esta sesión.'; }
      window.EBPAuth?.scheduleSync?.();
      if (listsHost) renderLists(listsHost);
      window.dispatchEvent(new CustomEvent('ebp:lists-changed', { detail: { count: lists.length } }));
    }

    window.addEventListener('ebp:sync-updated', () => {
      try {
        const raw = JSON.parse(localStorage.getItem('ebp-lists') || '[]');
        if (Array.isArray(raw)) {
          lists = raw
            .filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.ids))
            .map(p => ({ ...p, ids: p.ids.filter(id => byId.has(id)) }));
        }
      } catch {}
      if (listsHost) renderLists(listsHost);
      sync();
    });

    function timestamp(value) {
      if (!Number.isFinite(value)) return '0:00';
      return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;
    }

    function mark(target, saved) {
      target.replaceChildren();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      path.setAttribute('d', 'M6 3h12v18l-6-4-6 4Z');
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '1.8');
      path.setAttribute('fill', saved ? 'currentColor' : 'none');
      svg.append(path);
      target.append(svg);
      target.setAttribute('aria-pressed', String(saved));
    }

    function cycleRate() {
      const idx = RATES.indexOf(playbackRate);
      playbackRate = RATES[(idx + 1) % RATES.length];
      audio.playbackRate = playbackRate;
      sync();
      syncTime();
    }

    function syncFullCommunity() {
      const hc = window.EBPHymnComments;
      if (!hc?.icons) return;
      const info = hc.getSummary();
      const signed = info.signedIn;
      const liked = signed && info.myReaction === 1;
      const disliked = signed && info.myReaction === -1;
      const likes = signed ? Number(info.likesCount || 0) : 0;
      const cmts = signed ? Number(info.commentsCount || 0) : 0;
      const showAdm = signed && info.admin && info.dislikesCount != null && Number(info.dislikesCount) > 0;

      fullLike.classList.toggle('is-active', liked);
      fullLike.setAttribute('aria-pressed', String(liked));
      fullLike.innerHTML = `${hc.icons.thumbUp(liked, 16)}${signed ? `<span>${likes}</span>` : '<span>Me gusta</span>'}`;

      fullDislike.classList.toggle('is-active', disliked);
      fullDislike.setAttribute('aria-pressed', String(disliked));
      fullDislike.innerHTML = `${hc.icons.thumbDown(disliked, 16)}${showAdm ? `<span class="full-admin-badge">${info.dislikesCount}</span>` : ''}`;

      const en = window.EBPLang?.get?.() === 'en';
      fullCmt.innerHTML = `${hc.icons.comment.replace('width="18" height="18"', 'width="16" height="16"')}<span>${en ? 'Community' : 'Comunidad'}</span>`;
    }
    window.addEventListener('ebp:community-change', syncFullCommunity);

    function syncReaderReopenButtons() {
      const inReader = !$('reader')?.hidden;
      const h = readerId ? byId.get(readerId) : null;
      const hasAudio = Boolean(h?.hasAudio);
      const reopen = $('reopen-audio');
      const railListen = $('reader-listen');
      const dockHidden = dock.hidden;

      if (reopen) {
        reopen.hidden = true;
      }
      if (railListen) {
        const showRailAudio = inReader && hasAudio && (dockHidden || (current && current !== readerId));
        railListen.hidden = !showRailAudio;
        railListen.disabled = !hasAudio;
        railListen.classList.toggle('is-audio-accent', showRailAudio);
        const lbl = railListen.querySelector('.sr-lbl');
        if (lbl) lbl.textContent = dockHidden ? 'Escuchar audio' : 'Escuchar este';
      }
      window.dispatchEvent(new CustomEvent('ebp:audio-dock-change', {
        detail: { dockOpen: !dockHidden, hasAudio, playingThis: Boolean(current && current === readerId) },
      }));
    }

    function dismissDock() {
      playVersion++;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      current = null;
      previewId = null;
      dockDismissed = true;
      dock.hidden = true;
      document.body.classList.remove('has-audio-player');
      sync();
      syncReaderReopenButtons();
    }

    function sync() {
      const tid = activeTrackId();
      const h = byId.get(tid);
      const playing = Boolean(current && h && !audio.paused);

      icon(toggle, playing ? 'pause' : 'play');
      icon(fullToggle, playing ? 'pause' : 'play');
      toggle.setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir');
      fullToggle.setAttribute('aria-label', playing ? 'Pausar' : 'Reproducir');

      const rateLabel = `${playbackRate}×`;
      dockSpeed.textContent = rateLabel;
      dockSpeed.classList.toggle('is-fast', playbackRate !== 1);
      fullSpeed.textContent = rateLabel;
      fullSpeed.classList.toggle('is-fast', playbackRate !== 1);

      if (h) {
        const credit = h.audioCredit?.name ? `@${h.audioCredit.name}` : (h.author || 'Himnario El Buen Pastor');
        const numLabel = String(h.id).startsWith('E') ? `Estribillo ${h.number}` : `Himno ${h.number}`;
        title.textContent = h.title;
        dockSub.textContent = numLabel;
        fullTitle.textContent = h.title;
        fullArtist.textContent = credit;
        mark(fullFavorite, isFavorite(tid));
      }

      const activeQueue = queue.length ? queue : readerSeq.filter(x => byId.get(x)?.hasAudio);
      const pos = activeQueue.indexOf(tid);
      prev.disabled = !h || (!shuffle && pos <= 0 && repeat !== 'all');
      next.disabled = !h || (!shuffle && (pos < 0 || pos >= activeQueue.length - 1) && repeat !== 'all');
      fullPrev.disabled = prev.disabled;
      fullNext.disabled = next.disabled;
      const repLabel = `Repetición: ${repeat === 'off' ? 'desactivada' : repeat === 'all' ? 'toda la lista' : 'un himno'}`;
      dockRandom.setAttribute('aria-pressed', String(shuffle));
      fullRandom.setAttribute('aria-pressed', String(shuffle));
      dockRepeat.setAttribute('aria-pressed', String(repeat !== 'off'));
      dockRepeat.dataset.repeat = repeat;
      dockRepeat.setAttribute('aria-label', repLabel);
      fullRepeat.setAttribute('aria-pressed', String(repeat !== 'off'));
      fullRepeat.dataset.repeat = repeat;
      fullRepeat.setAttribute('aria-label', repLabel);
      fullStatus.textContent = message.textContent;

      document.querySelectorAll('.track-cover').forEach(b => {
        const on = b.dataset.trackId === current;
        b.classList.toggle('is-playing', !!(on && playing));
        b.setAttribute('aria-pressed', String(!!(on && playing)));
        const ic = b.querySelector('.track-play-symbol');
        if (ic) ic.textContent = on && playing ? 'Ⅱ' : '▶';
      });
      syncReaderReopenButtons();
    }

    async function play(id, ids) {
      const h = byId.get(id);
      if (!h?.hasAudio) return false;
      const version = ++playVersion;
      dockDismissed = false;
      previewId = null;
      message.textContent = '';

      if (ids) queue = [...new Set(ids)].filter(x => byId.get(x)?.hasAudio);
      if (!queue.includes(id)) queue = [id];

      const needsReload =
        current !== id ||
        Boolean(audio.error) ||
        !audio.currentSrc ||
        audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE;

      if (needsReload) {
        releaseWebPrefetch();
        audio.pause();
        current = id;
        const targetUrl = audioUrlFor(h);
        const sameSrc = audio.src === targetUrl;
        audio.src = targetUrl;
        audio.playbackRate = playbackRate;
        // Setting audio.src already runs the HTML5 resource load; calling load()
        // right after can race with play() in Safari. Only call load() when retrying
        // the exact same URL after an earlier error.
        if (sameSrc) audio.load();
        seek.value = '0';
        progFill.style.setProperty('--seek-progress', '0%');
        seek.disabled = true;
      }

      dock.hidden = false;
      document.body.classList.add('has-audio-player');

      if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: h.title,
          artist: h.audioCredit?.name || h.author || 'Himnario El Buen Pastor',
          album: 'Himnario El Buen Pastor',
          artwork: [{ src: new URL(cover, document.baseURI).href, sizes: '1024x1024', type: 'image/png' }],
        });
      }

      sync();
      syncTime();
      const attemptPlay = async () => {
        await audio.play();
        if (version !== playVersion) return false;
        message.textContent = '';
        const errBanner = $('audio-error');
        if (errBanner) errBanner.hidden = true;
        audio.playbackRate = playbackRate;
        sync();
        scheduleWebPrefetch(id);
        return true;
      };
      try {
        return await attemptPlay();
      } catch (e) {
        if (version !== playVersion || e.name === 'AbortError') return false;
        if (e.name === 'NotAllowedError') {
          message.textContent = 'Pulsa reproducir para escuchar.';
          sync();
          return false;
        }
        // Retry once cleanly with a cache-busted R2 URL in case Chrome/Safari had a
        // locked/partial disk cache entry or transient range hiccup on ?v=2.
        const fallbackUrl = audioUrlFor(h, { bypassRev: true, cacheBust: Date.now() });
        if (version === playVersion && fallbackUrl) {
          try {
            releaseWebPrefetch();
            const sameFallback = audio.src === fallbackUrl;
            audio.src = fallbackUrl;
            audio.playbackRate = playbackRate;
            if (sameFallback) audio.load();
            return await attemptPlay();
          } catch (retryErr) {
            if (version !== playVersion || retryErr.name === 'AbortError') return false;
          }
        }
        message.textContent = 'No se pudo reproducir la grabación. Intenta de nuevo.';
        sync();
        return false;
      }
    }

    function toggleAudio() {
      const tid = activeTrackId();
      if (!tid) return;
      if (!current && previewId) {
        void play(previewId, readerSeq);
        return;
      }
      if (audio.paused) void play(current);
      else audio.pause();
    }

    document.addEventListener('keydown', e => {
      if (!activeTrackId() || dock.hidden || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing || panel.open) return;
      const ts = $('reader-text-settings');
      if (ts && !ts.hidden) return;
      if (document.querySelector('.hc-sheet.is-open')) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]')) return;
      const space = e.code === 'Space' || e.key === ' ';
      const mediaTarget = target?.closest('.dock-play,.full-play,#reader-listen,#reopen-audio');
      if (space && target?.closest('button,a,[role="button"]') && !mediaTarget) return;
      if (space) {
        e.preventDefault();
        if (!e.repeat) toggleAudio();
      } else if (full.open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && Number.isFinite(audio.duration)) {
        e.preventDefault();
        audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + (e.key === 'ArrowRight' ? 5 : -5)));
        syncTime();
      }
    });

    function skip(direction) {
      const tid = activeTrackId();
      const activeQueue = queue.length ? queue : readerSeq.filter(x => byId.get(x)?.hasAudio);
      if (!tid || !activeQueue.length) return;
      if (direction < 0 && current && audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
      }
      const nextId = resolveNextTrackId(tid, activeQueue, direction);
      if (!nextId) return;
      void play(nextId, activeQueue);
    }

    audio.addEventListener('play', sync);
    audio.addEventListener('pause', sync);
    audio.addEventListener('ended', () => { sync(); if (repeat !== 'one') skip(1); });
    audio.addEventListener('error', () => {
      if (current) {
        message.textContent = 'La grabación no está disponible en este momento. Puedes probar otra alabanza.';
        sync();
      }
    });

    function syncTime() {
      const hasDur = Boolean(current) && Number.isFinite(audio.duration) && audio.duration > 0;
      const curSec = hasDur ? audio.currentTime : 0;
      const pct = hasDur ? `${Math.min(100, Math.max(0, (curSec / audio.duration) * 100)).toFixed(2)}%` : '0%';
      for (const input of [seek, fullSeek]) {
        input.max = String(hasDur ? audio.duration : 0);
        input.disabled = !hasDur;
        input.value = String(curSec);
        input.style.setProperty('--seek-progress', pct);
        input.setAttribute('aria-valuetext', `${timestamp(curSec)} de ${hasDur ? timestamp(audio.duration) : '0:00'}`);
      }
      progWrap.style.setProperty('--seek-progress', pct);
      progFill.style.setProperty('--seek-progress', pct);
      const curStr = timestamp(curSec);
      const durStr = hasDur ? timestamp(audio.duration) : '0:00';
      dockElapsed.textContent = curStr;
      dockDuration.textContent = durStr;
      fullElapsed.textContent = curStr;
      fullDuration.textContent = durStr;
      timeReadout.textContent = hasDur ? `${curStr} / ${durStr}` : '0:00 / 0:00';
    }

    audio.addEventListener('loadedmetadata', syncTime);
    audio.addEventListener('durationchange', syncTime);
    audio.addEventListener('timeupdate', syncTime);
    audio.addEventListener('emptied', syncTime);

    if ('mediaSession' in navigator) {
      for (const [name, fn] of Object.entries({
        play: () => toggleAudio(),
        pause: () => audio.pause(),
        previoustrack: () => skip(-1),
        nexttrack: () => skip(1),
        seekto: e => { audio.currentTime = e.seekTime; },
      })) {
        try { navigator.mediaSession.setActionHandler(name, fn); } catch {}
      }
    }

    function trackRow(id, rowActions = [], ids = queue) {
      const h = byId.get(id);
      if (!h) return make('div', '', '');
      const row = make('div', 'playlist-track');
      const read = button(`Leer ${h.title}`, '', () => { panel.close(); onRead(id); });
      read.className = 'playlist-track-title';
      const numBadge = make('span', 'playlist-track-num', h.id.startsWith('E') ? `E${h.number}` : String(h.number));
      const titleEl = make('span', 'playlist-track-name', h.title);
      read.append(numBadge, titleEl);
      row.append(read);
      const actionsWrap = make('div', 'playlist-track-acts');
      if (h.hasAudio) {
        const pBtn = button(`Reproducir ${h.title}`, '', () => play(id, ids.length ? ids : [id]));
        pBtn.className = 'playlist-track-play';
        pBtn.innerHTML = ICO_PLAY_SM;
        actionsWrap.append(pBtn);
      } else {
        actionsWrap.append(make('small', 'playlist-no-audio', 'Sin audio'));
      }
      rowActions.forEach(b => actionsWrap.append(b));
      row.append(actionsWrap);
      return row;
    }

    function openQueue() {
      openPanel('Cola de reproducción', true);
      const activeQ = queue.length ? queue : readerSeq.filter(x => byId.get(x)?.hasAudio);
      content.append(make('p', 'panel-description', `${activeQ.length} ${activeQ.length === 1 ? 'grabación' : 'grabaciones'} en cola`));
      const listWrap = make('div', 'playlist-tracks');
      activeQ.forEach((id, i) => {
        const rm = button('Quitar de la cola', '', () => {
          queue = activeQ.filter((_, n) => n !== i);
          sync();
          openQueue();
        });
        rm.className = 'playlist-icon-btn playlist-remove';
        rm.innerHTML = ICO_CLOSE_SM;
        const row = trackRow(id, [rm], activeQ);
        if (id === activeTrackId()) row.classList.add('current-track');
        listWrap.append(row);
      });
      if (activeQ.length) content.append(listWrap);
      else {
        const empty = make('div', 'playlist-empty-box');
        empty.innerHTML = `<span class="playlist-empty-ico">${ICO_LIST_EMPTY}</span><strong>Tu cola está vacía</strong><p>Reproduce un himno para empezar.</p>`;
        content.append(empty);
      }
    }

    function announceList(target, text) {
      const notice = target.querySelector('.playlist-status');
      if (notice) notice.textContent = text;
    }

    function refreshLists(target, addId, focusId = null, action = null, notice = '') {
      const scroll = panel.scrollTop;
      renderLists(target, addId);
      panel.scrollTop = scroll;
      announceList(target, notice);
      if (focusId) [...target.querySelectorAll('[data-list-id]')].find(b => b.dataset.listId === focusId && b.dataset.listAction === action)?.focus({ preventScroll: true });
      else if (panel.open && panel.contains(target)) panelClose.focus({ preventScroll: true });
    }

    function confirmListDelete(p, host, after, opener) {
      if (host.querySelector('.playlist-delete-confirm')) return;
      const confirmation = make('div', 'playlist-delete-confirm');
      const description = make('p', '', `¿Eliminar «${p.name}»?`);
      const rowActs = make('div', 'playlist-confirm-acts');
      const cancel = button('Cancelar eliminación', 'Cancelar', () => {
        confirmation.remove();
        if (opener?.isConnected) opener.focus({ preventScroll: true });
      });
      cancel.className = 'playlist-btn-ghost';
      const remove = button(`Confirmar eliminación de ${p.name}`, 'Eliminar', () => {
        lists = lists.filter(x => x.id !== p.id);
        saveLists();
        after();
      });
      remove.className = 'playlist-danger solid';
      rowActs.append(cancel, remove);
      confirmation.append(description, rowActs);
      host.append(confirmation);
      remove.focus({ preventScroll: true });
    }

    function openLists(addId = null) {
      openPanel(addId ? 'Guardar en lista' : 'Mis listas', false);
      renderLists(content, addId);
    }

    function renderLists(target, addId = null) {
      target.replaceChildren();
      const selected = byId.get(addId);
      const isPage = target === listsHost;
      if (selected) {
        const context = make('div', 'playlist-selected-track');
        const label = make('div', 'playlist-selected-meta');
        label.append(
          make('span', 'playlist-context-label', `${addId.startsWith('E') ? 'ESTRIBILLO' : 'HIMNO'} ${selected.number}`),
          make('strong', '', selected.title)
        );
        context.append(image('playlist-context-cover'), label);
        target.append(context);
      }
      const form = make('form', 'playlist-create');
      const input = make('input', '');
      input.required = true;
      input.maxLength = 70;
      input.placeholder = isPage ? 'Nueva lista…' : 'Nombre de la nueva lista…';
      input.setAttribute('aria-label', 'Nombre de la nueva lista');
      const create = make('button', 'playlist-create-btn', isPage ? 'Crear lista' : 'Crear');
      create.type = 'submit';
      form.append(input, create);
      form.onsubmit = e => {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) return;
        const id = `list-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        lists.push({ id, name, ids: addId ? [addId] : [] });
        saveLists();
        refreshLists(target, addId, id, selected ? 'membership' : 'open', `Lista «${name}» creada${selected ? ' y guardada' : ''}.`);
      };
      target.append(form);
      const notice = make('p', 'playlist-status');
      notice.setAttribute('role', 'status');
      target.append(notice);
      if (!lists.length) {
        const empty = make('div', 'playlist-empty-box');
        empty.innerHTML = `<span class="playlist-empty-ico">${ICO_LIST_EMPTY}</span><strong>Sin listas todavía</strong><p>${selected ? 'Escribe un nombre arriba para crear tu primera lista.' : 'Crea tu primera lista para organizar tus alabanzas.'}</p>`;
        target.append(empty);
        return;
      }

      // 1. Sleek single-tap picker list when saving a hymn from the reader/player
      if (selected) {
        const pickList = make('div', 'playlist-pick-list');
        lists.forEach(p => {
          const added = p.ids.includes(addId);
          const row = make('div', `playlist-pick-row${added ? ' is-member' : ''}`);
          const toggle = button(
            `${added ? 'Quitar' : 'Agregar'} ${selected.title} ${added ? 'de' : 'a'} ${p.name}`,
            '',
            () => {
              p.ids = added ? p.ids.filter(id => id !== addId) : [...p.ids, addId];
              saveLists();
              refreshLists(target, addId, p.id, 'membership', added ? `Quitada de «${p.name}».` : `Guardada en «${p.name}».`);
            }
          );
          toggle.className = 'playlist-pick-main';
          toggle.dataset.listId = p.id;
          toggle.dataset.listAction = 'membership';
          toggle.setAttribute('aria-pressed', String(added));

          const info = make('div', 'playlist-pick-info');
          info.append(
            make('strong', '', p.name),
            make('span', '', `${p.ids.length} ${p.ids.length === 1 ? 'alabanza' : 'alabanzas'}`)
          );
          const check = make('span', `playlist-pick-check${added ? ' is-on' : ''}`);
          check.setAttribute('aria-hidden', 'true');
          check.innerHTML = added ? ICO_CHECK_SM : '＋';
          toggle.append(image('playlist-pick-cover'), info, check);

          const openBtn = button(`Ver lista ${p.name}`, '', () => openList(p.id, addId));
          openBtn.className = 'playlist-pick-open';
          openBtn.dataset.listId = p.id;
          openBtn.dataset.listAction = 'open';
          openBtn.innerHTML = ICO_CHEV_R;

          row.append(toggle, openBtn);
          pickList.append(row);
        });
        target.append(pickList);
        return;
      }

      // 2. Clean elevated cards for the Listas page (/favoritos -> Listas) & lists overview
      lists.forEach(p => {
        const audioCount = p.ids.filter(id => byId.get(id)?.hasAudio).length;
        const card = make('article', 'playlist-card');

        const mainBtn = button(`Abrir lista ${p.name}`, '', () => openList(p.id, addId));
        mainBtn.className = 'playlist-card-main';
        mainBtn.dataset.listId = p.id;
        mainBtn.dataset.listAction = 'open';
        const label = make('div', 'playlist-card-meta');
        const subText = audioCount
          ? `${p.ids.length} ${p.ids.length === 1 ? 'alabanza' : 'alabanzas'} · ${audioCount} con audio`
          : `${p.ids.length} ${p.ids.length === 1 ? 'alabanza' : 'alabanzas'}`;
        label.append(make('h3', '', p.name), make('p', '', subText));
        const chev = make('span', 'playlist-card-chev');
        chev.setAttribute('aria-hidden', 'true');
        chev.innerHTML = ICO_CHEV_R;
        mainBtn.append(image('playlist-cover'), label, chev);
        card.append(mainBtn);

        const tools = make('div', 'playlist-tools');
        const listen = button(`Reproducir ${p.name}`, '', () => {
          const ids = p.ids.filter(id => byId.get(id)?.hasAudio);
          if (ids.length) { void play(ids[0], ids); if (panel.open) panel.close(); }
        });
        listen.className = 'playlist-play-btn';
        listen.innerHTML = `${ICO_PLAY_SM}<span>Reproducir</span>`;
        listen.disabled = !audioCount;

        const rightActs = make('div', 'playlist-tools-right');
        const rename = button(`Renombrar ${p.name}`, '', () => openList(p.id, addId, true));
        rename.className = 'playlist-icon-btn';
        rename.title = 'Renombrar';
        rename.innerHTML = ICO_EDIT;

        const remove = button(`Eliminar lista ${p.name}`, '', () => confirmListDelete(p, card, () => refreshLists(target, addId, null, null, `Lista «${p.name}» eliminada.`), remove));
        remove.className = 'playlist-icon-btn playlist-danger';
        remove.dataset.listId = p.id;
        remove.dataset.listAction = 'delete';
        remove.title = 'Eliminar lista';
        remove.innerHTML = ICO_TRASH;

        rightActs.append(rename, remove);
        tools.append(listen, rightActs);
        card.append(tools);
        target.append(card);
      });
    }

    function openList(id, returnAddId = null, startRename = false) {
      const p = lists.find(x => x.id === id);
      if (!p) return;
      openPanel(p.name, true);
      const audioCount = p.ids.filter(x => byId.get(x)?.hasAudio).length;

      const topBar = make('div', 'playlist-detail-nav');
      const back = button('Volver a mis listas', '← Listas', () => {
        if (returnAddId !== null) openLists(returnAddId);
        else if (listsHost && !listsHost.closest('[hidden]')) panel.close();
        else openLists(null);
      });
      back.className = 'playlist-back-btn';
      topBar.append(back);
      content.append(topBar);

      const heading = make('div', 'playlist-detail-heading');
      const meta = make('div', 'playlist-detail-meta');
      meta.append(
        make('p', '', audioCount
          ? `${p.ids.length} ${p.ids.length === 1 ? 'alabanza' : 'alabanzas'} · ${audioCount} con audio`
          : `${p.ids.length} ${p.ids.length === 1 ? 'alabanza' : 'alabanzas'}`)
      );
      const toolbar = make('div', 'playlist-detail-tools');
      const listen = button('Reproducir lista', '', () => {
        const ids = p.ids.filter(x => byId.get(x)?.hasAudio);
        if (ids.length) { void play(ids[0], ids); panel.close(); }
      });
      listen.className = 'playlist-play-btn';
      listen.innerHTML = `${ICO_PLAY_SM}<span>Reproducir</span>`;
      listen.disabled = !audioCount;

      const openRenameForm = () => {
        if (content.querySelector('.playlist-rename-form')) return;
        rename.disabled = true;
        const form = make('form', 'playlist-create playlist-rename-form');
        const input = make('input', '');
        input.value = p.name;
        input.maxLength = 70;
        input.required = true;
        input.setAttribute('aria-label', 'Nuevo nombre de la lista');
        const submit = make('button', 'playlist-create-btn', 'Guardar');
        submit.type = 'submit';
        const cancel = button('Cancelar cambio de nombre', 'Cancelar', () => openList(id, returnAddId));
        cancel.className = 'playlist-btn-ghost';
        form.append(input, submit, cancel);
        form.onsubmit = e => {
          e.preventDefault();
          if (!input.value.trim()) return;
          p.name = input.value.trim();
          saveLists();
          openList(id, returnAddId);
        };
        heading.after(form);
        input.focus();
        input.select();
      };

      const rename = button('Renombrar lista', '', openRenameForm);
      rename.className = 'playlist-icon-btn';
      rename.title = 'Renombrar';
      rename.innerHTML = ICO_EDIT;

      const remove = button(`Eliminar lista ${p.name}`, '', () => confirmListDelete(p, content, () => {
        if (returnAddId !== null) { openLists(returnAddId); announceList(content, `Lista «${p.name}» eliminada.`); }
        else panel.close();
      }, remove));
      remove.className = 'playlist-icon-btn playlist-danger';
      remove.title = 'Eliminar lista';
      remove.innerHTML = ICO_TRASH;

      toolbar.append(listen, rename, remove);
      meta.append(toolbar);
      heading.append(image('playlist-detail-cover'), meta);
      content.append(heading);

      if (startRename) openRenameForm();

      const notice = make('p', 'playlist-status');
      notice.setAttribute('role', 'status');
      content.append(notice);

      if (!p.ids.length) {
        const empty = make('div', 'playlist-empty-box');
        empty.innerHTML = `<span class="playlist-empty-ico">${ICO_LIST_EMPTY}</span><strong>Lista vacía</strong><p>Abre cualquier himno y pulsa Listas para agregarlo.</p>`;
        content.append(empty);
        return;
      }

      const listWrap = make('div', 'playlist-tracks');
      p.ids.forEach((trackId, i) => {
        const h = byId.get(trackId);
        if (!h) return;
        const up = button(`Subir ${h.title}`, '↑', () => { [p.ids[i - 1], p.ids[i]] = [p.ids[i], p.ids[i - 1]]; saveLists(); openList(id, returnAddId); });
        const down = button(`Bajar ${h.title}`, '↓', () => { [p.ids[i + 1], p.ids[i]] = [p.ids[i], p.ids[i + 1]]; saveLists(); openList(id, returnAddId); });
        up.className = 'playlist-icon-btn playlist-move-btn';
        down.className = 'playlist-icon-btn playlist-move-btn';
        up.disabled = i === 0;
        down.disabled = i === p.ids.length - 1;
        const removeTrack = button(`Quitar ${h.title} de esta lista`, '', () => { p.ids = p.ids.filter(x => x !== trackId); saveLists(); openList(id, returnAddId); announceList(content, 'Alabanza quitada.'); });
        removeTrack.className = 'playlist-icon-btn playlist-remove';
        removeTrack.innerHTML = ICO_CLOSE_SM;
        listWrap.append(trackRow(trackId, [up, down, removeTrack], p.ids));
      });
      content.append(listWrap);
    }

    function openReaderAudio() {
      const h = readerId ? byId.get(readerId) : null;
      if (!h?.hasAudio) return;
      dockDismissed = false;
      void play(readerId, readerSeq);
    }

    const reopenBtn = $('reopen-audio');
    if (reopenBtn) reopenBtn.onclick = openReaderAudio;

    function setReader(id, ids) {
      readerId = id;
      readerSeq = Array.isArray(ids) ? ids : [];
      const h = byId.get(id);
      const listen = $('reader-listen');
      if (listen) {
        listen.onclick = openReaderAudio;
      }

      // Never auto-open the floating audio dock when opening a hymn:
      // keep the page serene until the user clicks Audio in the left rail or mobile tools menu.
      if (!current) {
        previewId = null;
        dock.hidden = true;
        document.body.classList.remove('has-audio-player');
      }
      sync();
      syncTime();
      syncFullCommunity();
    }

    function onLeaveReader() {
      readerId = null;
      if (!current) {
        previewId = null;
        dock.hidden = true;
        document.body.classList.remove('has-audio-player');
      }
      syncReaderReopenButtons();
    }

    function getListsSnapshot() {
      return lists.map(p => ({ id: p.id, name: p.name, ids: [...p.ids] }));
    }

    function createListWithIds(name, rawIds = []) {
      const cleanName = String(name || '').trim().slice(0, 70);
      if (!cleanName) return null;
      const validIds = [...new Set((Array.isArray(rawIds) ? rawIds : []).filter(id => byId.has(id)))];
      const id = `list-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const created = { id, name: cleanName, ids: validIds };
      lists.push(created);
      saveLists();
      return { ...created, ids: [...created.ids] };
    }

    function deleteListById(listId) {
      const before = lists.length;
      lists = lists.filter(x => x.id !== listId);
      if (lists.length !== before) {
        saveLists();
        return true;
      }
      return false;
    }

    function addIdsToList(listId, rawIds = []) {
      const p = lists.find(x => x.id === listId);
      if (!p) return null;
      const prevIds = [...p.ids];
      const existing = new Set(prevIds);
      const addedIds = [];
      for (const id of (Array.isArray(rawIds) ? rawIds : [])) {
        if (byId.has(id) && !existing.has(id)) {
          existing.add(id);
          p.ids.push(id);
          addedIds.push(id);
        }
      }
      if (addedIds.length) saveLists();
      return { list: { id: p.id, name: p.name, ids: [...p.ids] }, addedIds, prevIds };
    }

    function setListIds(listId, nextIds = []) {
      const p = lists.find(x => x.id === listId);
      if (!p) return false;
      p.ids = [...new Set((Array.isArray(nextIds) ? nextIds : []).filter(id => byId.has(id)))];
      saveLists();
      return true;
    }

    return {
      play,
      playFromList: (id, ids) => {
        if (current === id && !audio.paused) audio.pause();
        else void play(id, ids);
      },
      toggle: toggleAudio,
      setReader,
      onLeaveReader,
      sync,
      openLists,
      mountLists: host => { listsHost = host; renderLists(host); },
      getLists: getListsSnapshot,
      createListWithIds,
      deleteListById,
      addIdsToList,
      setListIds,
    };
  },
};
