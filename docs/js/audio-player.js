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
      sync();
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
      sync();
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

    const fullCmt = button('Abrir reflexiones y comentarios', '', () => {
      const tid = activeTrackId();
      full.close();
      if (tid) {
        if (readerId !== tid) onRead(tid);
        window.EBPHymnComments?.openSheet?.();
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

    const panel = make('dialog', 'audio-panel');
    panel.setAttribute('aria-labelledby', 'audio-panel-title');
    const panelTitle = make('h2', '', '');
    panelTitle.id = 'audio-panel-title';
    const panelClose = button('Cerrar listas', '✕', () => panel.close());
    panelClose.className = 'panel-close';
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

    function openPanel(name) {
      if (!panel.open) panelOpener = document.activeElement;
      panelTitle.textContent = name;
      content.replaceChildren();
      if (!panel.open) panel.showModal();
    }

    function saveLists() {
      try { localStorage.setItem('ebp-lists', JSON.stringify(lists)); }
      catch { message.textContent = 'No se pudieron guardar tus listas. Se conservarán durante esta sesión.'; }
      window.EBPAuth?.scheduleSync?.();
      if (listsHost) renderLists(listsHost);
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

      fullCmt.innerHTML = `${hc.icons.comment.replace('width="18" height="18"', 'width="16" height="16"')}${signed ? `<span>${cmts}</span>` : '<span>Comentar</span>'}`;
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

      if (current !== id) {
        audio.pause();
        current = id;
        const rawBase = window.EBP_AUDIO_BASE_URL || '/audio/';
        const base = new URL(rawBase.endsWith('/') ? rawBase : `${rawBase}/`, location.origin).href;
        audio.src = new URL(encodeURIComponent(h.audioFile), base).href;
        audio.playbackRate = playbackRate;
        audio.load();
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
      try {
        await audio.play();
        if (version !== playVersion) return false;
        audio.playbackRate = playbackRate;
        sync();
        return true;
      } catch (e) {
        if (version !== playVersion || e.name === 'AbortError') return false;
        message.textContent = e.name === 'NotAllowedError'
          ? 'Pulsa reproducir para escuchar.'
          : 'No se pudo reproducir la grabación. Intenta de nuevo.';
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
      if (shuffle && activeQueue.length > 1) {
        const others = activeQueue.filter(id => id !== tid);
        void play(others[Math.floor(Math.random() * others.length)], activeQueue);
        return;
      }
      let pos = activeQueue.indexOf(tid) + direction;
      if (pos < 0 || pos >= activeQueue.length) {
        if (repeat !== 'all') return;
        pos = (pos + activeQueue.length) % activeQueue.length;
      }
      void play(activeQueue[pos], activeQueue);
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
      read.append(image('playlist-track-cover'), make('span', '', `${h.id} · ${h.title}`));
      row.append(read);
      if (h.hasAudio) row.append(button(`Reproducir ${h.title}`, '▶', () => play(id, ids.length ? ids : [id])));
      else row.append(make('small', '', 'Sin audio'));
      rowActions.forEach(b => row.append(b));
      return row;
    }

    function openQueue() {
      openPanel('Reproduciendo · Cola');
      const activeQ = queue.length ? queue : readerSeq.filter(x => byId.get(x)?.hasAudio);
      content.append(make('p', 'panel-description', `${activeQ.length} grabaciones en esta cola.`));
      activeQ.forEach((id, i) => {
        const row = trackRow(id, [
          button('Quitar de la cola', '×', () => {
            queue = activeQ.filter((_, n) => n !== i);
            sync();
            openQueue();
          }),
        ], activeQ);
        if (id === activeTrackId()) row.classList.add('current-track');
        content.append(row);
      });
      if (!activeQ.length) content.append(make('p', '', 'Selecciona una grabación para comenzar.'));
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
      const description = make('p', '', `¿Eliminar la lista «${p.name}»? Se quitará de tus listas guardadas.`);
      const rowActs = make('div', 'playlist-tools');
      const remove = button(`Confirmar eliminación de ${p.name}`, 'Sí, eliminar', () => {
        lists = lists.filter(x => x.id !== p.id);
        saveLists();
        after();
      });
      remove.className = 'playlist-danger solid';
      rowActs.append(
        button('Cancelar eliminación', 'Cancelar', () => {
          confirmation.remove();
          if (opener?.isConnected) opener.focus({ preventScroll: true });
        }),
        remove
      );
      confirmation.append(description, rowActs);
      host.append(confirmation);
      remove.focus({ preventScroll: true });
    }

    function openLists(addId = null) {
      openPanel(addId ? 'Guardar en una lista' : 'Listas de reproducción');
      renderLists(content, addId);
    }

    function renderLists(target, addId = null) {
      target.replaceChildren();
      const selected = byId.get(addId);
      if (selected) {
        const context = make('div', 'playlist-selected-track');
        const label = make('div', '');
        label.append(make('span', 'playlist-context-label', `${addId.startsWith('E') ? 'ESTRIBILLO' : 'HIMNO'} ${selected.number}`), make('strong', '', selected.title));
        context.append(image('playlist-context-cover'), label);
        target.append(context);
      }
      target.append(make('p', 'panel-description', selected ? 'Agrega o quita esta alabanza de tus listas.' : 'Tus listas se guardan en este navegador. Organiza las alabanzas para cada ocasión.'));
      const form = make('form', 'playlist-create');
      const input = make('input', '');
      input.required = true;
      input.maxLength = 70;
      input.placeholder = 'Nombre de la nueva lista';
      input.setAttribute('aria-label', 'Nombre de la nueva lista');
      const create = make('button', '', '＋ Crear lista');
      create.type = 'submit';
      form.append(input, create);
      form.onsubmit = e => {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) return;
        const id = `list-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        lists.push({ id, name, ids: addId ? [addId] : [] });
        saveLists();
        refreshLists(target, addId, id, selected ? 'membership' : 'open', `Lista «${name}» creada${selected ? ' con esta alabanza' : ''}.`);
      };
      target.append(form);
      const notice = make('p', 'playlist-status');
      notice.setAttribute('role', 'status');
      target.append(notice);
      if (!lists.length) target.append(make('p', 'playlist-empty', 'Crea tu primera lista y agrega las alabanzas que te acompañan.'));
      lists.forEach(p => {
        const added = !!selected && p.ids.includes(addId);
        const card = make('article', `playlist-card${added ? ' is-member' : ''}`);
        const head = make('div', 'playlist-card-heading');
        const label = make('div', '');
        label.append(make('h3', '', p.name), make('p', '', `${p.ids.length} ${p.ids.length === 1 ? 'alabanza' : 'alabanzas'} · ${p.ids.filter(id => byId.get(id)?.hasAudio).length} con audio`));
        head.append(image('playlist-cover'), label);
        if (added) head.append(make('span', 'playlist-membership-badge', '✓ Guardado'));
        card.append(head);
        const tools = make('div', 'playlist-tools');
        const identify = (b, action) => { b.dataset.listId = p.id; b.dataset.listAction = action; return b; };
        if (selected) {
          const membership = button(
            `${added ? 'Quitar' : 'Agregar'} ${selected.title} ${added ? 'de' : 'a'} ${p.name}`,
            added ? '− Quitar de esta lista' : '＋ Agregar a esta lista',
            () => {
              p.ids = added ? p.ids.filter(id => id !== addId) : [...p.ids, addId];
              saveLists();
              refreshLists(target, addId, p.id, 'membership', added ? `Alabanza quitada de «${p.name}».` : `Alabanza agregada a «${p.name}».`);
            }
          );
          membership.className = 'playlist-membership-toggle';
          membership.setAttribute('aria-pressed', String(added));
          tools.append(identify(membership, 'membership'));
        }
        tools.append(identify(button(`Abrir ${p.name}`, 'Ver lista', () => openList(p.id, addId)), 'open'));
        if (!selected) {
          const listen = button(`Reproducir ${p.name}`, '▶ Reproducir', () => {
            const ids = p.ids.filter(id => byId.get(id)?.hasAudio);
            if (ids.length) { void play(ids[0], ids); if (panel.open) panel.close(); }
          });
          listen.disabled = !p.ids.some(id => byId.get(id)?.hasAudio);
          tools.append(listen);
        }
        const remove = button(`Eliminar lista ${p.name}`, 'Eliminar lista', () => confirmListDelete(p, card, () => refreshLists(target, addId, null, null, `Lista «${p.name}» eliminada.`), remove));
        remove.className = 'playlist-danger';
        tools.append(identify(remove, 'delete'));
        card.append(tools);
        target.append(card);
      });
    }

    function openList(id, returnAddId = null) {
      const p = lists.find(x => x.id === id);
      if (!p) return;
      openPanel(p.name);
      const heading = make('div', 'playlist-detail-heading');
      heading.append(image('playlist-detail-cover'), make('p', '', `${p.ids.length} ${p.ids.length === 1 ? 'alabanza' : 'alabanzas'} · Tu lista de alabanza`));
      content.append(heading);
      const toolbar = make('div', 'playlist-tools');
      const listen = button('Reproducir lista', '▶ Reproducir', () => {
        const ids = p.ids.filter(x => byId.get(x)?.hasAudio);
        if (ids.length) void play(ids[0], ids);
      });
      listen.disabled = !p.ids.some(x => byId.get(x)?.hasAudio);
      const rename = button('Cambiar nombre', 'Renombrar', () => {
        rename.disabled = true;
        const form = make('form', 'playlist-create');
        const input = make('input', '');
        input.value = p.name;
        input.maxLength = 70;
        input.required = true;
        input.setAttribute('aria-label', 'Nuevo nombre de la lista');
        const submit = make('button', '', 'Guardar');
        submit.type = 'submit';
        form.append(input, submit, button('Cancelar cambio de nombre', 'Cancelar', () => openList(id, returnAddId)));
        form.onsubmit = e => {
          e.preventDefault();
          if (!input.value.trim()) return;
          p.name = input.value.trim();
          saveLists();
          openList(id, returnAddId);
        };
        toolbar.after(form);
        input.focus();
      });
      const remove = button(`Eliminar lista ${p.name}`, 'Eliminar lista', () => confirmListDelete(p, content, () => { openLists(returnAddId); announceList(content, `Lista «${p.name}» eliminada.`); }, remove));
      remove.className = 'playlist-danger';
      toolbar.append(button('Volver a mis listas', '← Mis listas', () => openLists(returnAddId)), listen, rename, remove);
      content.append(toolbar);
      const notice = make('p', 'playlist-status');
      notice.setAttribute('role', 'status');
      content.append(notice);
      p.ids.forEach((trackId, i) => {
        const up = button(`Subir ${byId.get(trackId).title}`, '↑', () => { [p.ids[i - 1], p.ids[i]] = [p.ids[i], p.ids[i - 1]]; saveLists(); openList(id, returnAddId); });
        const down = button(`Bajar ${byId.get(trackId).title}`, '↓', () => { [p.ids[i + 1], p.ids[i]] = [p.ids[i], p.ids[i + 1]]; saveLists(); openList(id, returnAddId); });
        up.disabled = i === 0;
        down.disabled = i === p.ids.length - 1;
        const removeTrack = button(`Quitar ${byId.get(trackId).title} de esta lista`, 'Quitar', () => { p.ids = p.ids.filter(x => x !== trackId); saveLists(); openList(id, returnAddId); announceList(content, 'Alabanza quitada de esta lista.'); });
        removeTrack.className = 'playlist-remove';
        content.append(trackRow(trackId, [up, down, removeTrack], p.ids));
      });
      if (!p.ids.length) content.append(make('p', 'playlist-empty', 'Esta lista está vacía. Agrega alabanzas desde su letra o el reproductor.'));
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
    };
  },
};
