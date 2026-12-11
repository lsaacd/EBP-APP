/* =========================================================================
   EBP Web Proyector — Editorial Sanctuary Display (Apple Keynote / Liquid Glass)
   - Floating glass dock with 3.5s mouse-stillness auto-hide
   - 4 synced paper themes: Obsidiana, Pizarra, Sepia, Marfil
   - Fullscreen on BOTH F and P + Esc exit + G Quick Hymn Jump + ? Shortcuts
   - Operator-only Next-Stanza whisper + 3D EBPPageFlip stanza curl
   ========================================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.id = 'reader-project';
  launch.setAttribute('aria-label', 'Proyectar alabanza');
  launch.title = 'Proyectar: mostrar las estrofas para la congregación';
  const projSvg = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h18M4 3v13h16V3M12 16v5m-4 0 4-3 4 3"/><path d="m10 7 5 3-5 3Z"/></svg>';
  const railTools = document.getElementById('reader-rail-tools');
  if (railTools) {
    launch.className = 'sr-btn';
    launch.innerHTML = `<span class="sr-ico">${projSvg}</span><span class="sr-lbl">Proyector</span>`;
    const listenBtn = document.getElementById('reader-listen');
    if (listenBtn && listenBtn.parentNode === railTools) listenBtn.after(launch);
    else railTools.prepend(launch);
  } else {
    launch.innerHTML = projSvg;
    document.querySelector('.reader-header-actions')?.prepend(launch);
  }

  const THEMES = ['obsidiana', 'pizarra', 'sepia', 'marfil'];
  const THEME_LABELS = { obsidiana: 'Obsidiana', pizarra: 'Pizarra', sepia: 'Sepia', marfil: 'Marfil' };
  const PAPER_MAP = { obsidian: 'obsidiana', slate: 'pizarra', sepia: 'sepia', ivory: 'marfil' };
  const DARK_THEMES = new Set(['obsidiana', 'pizarra']);
  const DEFAULT_LEADING = 1.34;
  const FONT_TILES = [
    { id: 'serif', label: 'Clásica', fallbackStack: "'Newsreader', 'New York', ui-serif, Georgia, serif" },
    { id: 'sans', label: 'Moderna', fallbackStack: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Host Grotesk', 'Segoe UI', sans-serif" },
    { id: 'rounded', label: 'Suave', fallbackStack: "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif" },
  ];

  const ICONS = {
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    prev: '<path d="m15 18-6-6 6-6"/>',
    next: '<path d="m9 18 6-6-6-6"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    compress: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-6 0-10-7-10-7a21.8 21.8 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c6 0 10 7 10 7a21.8 21.8 0 0 1-2.16 3.19M1 1l22 22"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4"/><path d="M12 17.5h.01"/>',
    hide: '<path d="m6 9 6 6 6-6"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  // Build root container
  const screen = document.createElement('div');
  screen.className = 'projection-screen';
  document.body.append(screen);

  const view = document.createElement('section');
  view.hidden = true;
  view.className = 'projection';
  view.setAttribute('role', 'dialog');
  view.setAttribute('aria-modal', 'true');
  view.setAttribute('aria-label', 'Proyección de alabanzas');

  // Top progress hairline
  const progressBar = document.createElement('div');
  progressBar.className = 'proj-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  const progressFill = document.createElement('span');
  progressFill.className = 'proj-progress-fill';
  progressBar.append(progressFill);

  // Top-left Exit pill
  const exitBtn = document.createElement('button');
  exitBtn.type = 'button';
  exitBtn.className = 'proj-exit';
  exitBtn.innerHTML = `${svg('close')}<span>Salir</span><kbd>Esc</kbd>`;
  exitBtn.setAttribute('aria-label', 'Salir de la presentación');
  exitBtn.title = 'Salir · Esc';
  exitBtn.onclick = () => closeProjection();

  // Top-right Slide Counter pill (balances Exit pill & auto-hides on idle)
  const counterPill = document.createElement('div');
  counterPill.className = 'proj-counter';
  counterPill.setAttribute('aria-hidden', 'true');

  // Stage
  const stage = document.createElement('div');
  stage.className = 'projection-stage';
  const heading = document.createElement('p');
  heading.className = 'projection-title';
  const numberLabel = document.createElement('span');
  numberLabel.className = 'projection-title-number';
  const titleSep = document.createElement('span');
  titleSep.className = 'projection-title-sep';
  titleSep.setAttribute('aria-hidden', 'true');
  titleSep.textContent = '·';
  const titleLabel = document.createElement('span');
  titleLabel.className = 'projection-title-main';
  heading.append(numberLabel, titleSep, titleLabel);

  const titleRule = document.createElement('span');
  titleRule.className = 'projection-title-rule';
  titleRule.setAttribute('aria-hidden', 'true');

  const metaLabel = document.createElement('div');
  metaLabel.className = 'projection-slide-label';

  const text = document.createElement('div');
  text.className = 'projection-lyrics';
  text.setAttribute('aria-live', 'polite');
  text.tabIndex = -1;
  const lyricsLines = document.createElement('div');
  lyricsLines.className = 'projection-lyrics-lines';
  text.append(lyricsLines);
  stage.append(heading, titleRule, metaLabel, text);

  // Subtle Sanctuary Watermark
  const branding = document.createElement('p');
  branding.className = 'projection-branding';
  branding.innerHTML = '<span>El Buen Pastor</span><span class="projection-branding-domain">· himnarioebp.com</span>';

  // Floating Toast
  const toast = document.createElement('div');
  toast.className = 'proj-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');

  // Floating Dock + Popovers
  const dockWrap = document.createElement('div');
  dockWrap.className = 'proj-dock-wrap';

  const shortcutsPop = document.createElement('div');
  shortcutsPop.className = 'proj-shortcuts-pop';
  shortcutsPop.hidden = true;
  shortcutsPop.setAttribute('aria-label', 'Atajos de teclado');
  [
    ['← / → / Espacio', 'Cambiar estrofa'],
    ['1–9 / C', 'Estrofa o Coro'],
    ['T', 'Configurar texto'],
    ['+ / −', 'Tamaño de letra'],
    ['F / P', 'Pantalla completa'],
    ['G', 'Cambiar himno'],
    ['M', 'Cambiar tema'],
    ['O', 'Ocultar letra'],
    ['H', 'Ocultar barra'],
  ].forEach(([k, lbl]) => {
    const item = document.createElement('span');
    item.className = 'proj-shortcut';
    item.innerHTML = `<kbd>${k}</kbd><span>${lbl}</span>`;
    shortcutsPop.append(item);
  });

  const makeBtn = (html, label, title, onClick, extraCls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `proj-btn ${extraCls}`.trim();
    b.innerHTML = html;
    b.setAttribute('aria-label', label);
    b.title = title || label;
    b.onclick = onClick;
    return b;
  };
  const sep = () => { const s = document.createElement('span'); s.className = 'proj-sep'; s.setAttribute('aria-hidden', 'true'); return s; };

  // Inline Floating Configurar Texto Popover (mirrors mobile ProjectorModal)
  const textPop = document.createElement('div');
  textPop.className = 'proj-text-pop';
  textPop.hidden = true;
  textPop.setAttribute('role', 'dialog');
  textPop.setAttribute('aria-label', 'Configurar Texto');

  const textPopHead = document.createElement('div');
  textPopHead.className = 'proj-text-head';
  const textPopTitle = document.createElement('span');
  textPopTitle.className = 'proj-text-title';
  textPopTitle.textContent = 'Configurar Texto';
  const textPopHeadRight = document.createElement('div');
  textPopHeadRight.className = 'proj-text-head-right';
  const boldToggleBtn = makeBtn('<strong>B</strong>', 'Texto en negrita', 'Negrita', () => toggleProjBold(), 'proj-bold-btn');
  const textPopClose = makeBtn(svg('close'), 'Cerrar configuración de texto', 'Cerrar · Esc', () => setTextPopOpen(false), 'proj-pop-close');
  textPopHeadRight.append(boldToggleBtn, textPopClose);
  textPopHead.append(textPopTitle, textPopHeadRight);

  const fontTilesRow = document.createElement('div');
  fontTilesRow.className = 'proj-font-tiles';
  const fontTileBtns = {};
  FONT_TILES.forEach((opt) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'proj-font-tile';
    tile.dataset.font = opt.id;
    const stack = window.EBPCustomizeReading?.getFont?.(opt.id)?.stack || opt.fallbackStack;
    tile.innerHTML = `<span class="proj-font-aa" style="font-family:${stack.replace(/"/g, '&quot;')}">Aa</span><span class="proj-font-lbl">${opt.label}</span>`;
    tile.onclick = () => applyProjFont(opt.id);
    fontTileBtns[opt.id] = tile;
    fontTilesRow.append(tile);
  });

  const metricsRow = document.createElement('div');
  metricsRow.className = 'proj-metrics-row';

  // Size Pill inside Configurar Texto
  const fontPill = document.createElement('div');
  fontPill.className = 'proj-font-pill';
  fontPill.setAttribute('role', 'group');
  fontPill.setAttribute('aria-label', 'Tamaño de letra');
  const decFontBtn = makeBtn('A−', 'Reducir letra', 'Reducir letra · −', () => setFont(Math.max(16, currentFontPx() - 4)));
  const fontInput = document.createElement('input');
  fontInput.type = 'number';
  fontInput.min = '16';
  fontInput.step = '1';
  fontInput.inputMode = 'numeric';
  fontInput.className = 'proj-size-input';
  fontInput.setAttribute('aria-label', 'Tamaño de letra en píxeles');
  fontInput.onchange = () => setFont(Number(fontInput.value));
  const incFontBtn = makeBtn('A+', 'Aumentar letra', 'Aumentar letra · +', () => setFont(currentFontPx() + 4));
  const autoFontBtn = makeBtn('Auto', 'Ajustar automáticamente', 'Tamaño automático', () => { manualFont = null; cancelTurn(); render(); });
  fontPill.append(decFontBtn, fontInput, incFontBtn, autoFontBtn);

  // Line Spacing Pill inside Configurar Texto
  const leadingPill = document.createElement('div');
  leadingPill.className = 'proj-font-pill proj-leading-pill';
  leadingPill.setAttribute('role', 'group');
  leadingPill.setAttribute('aria-label', 'Interlineado');
  const decLeadingBtn = makeBtn('−', 'Reducir interlineado', 'Reducir interlineado', () => setProjLeading(projLeading - 0.08));
  const leadingValBtn = makeBtn('1.34×', 'Restablecer interlineado', 'Clic para restablecer', () => setProjLeading(DEFAULT_LEADING), 'proj-leading-val');
  const incLeadingBtn = makeBtn('+', 'Aumentar interlineado', 'Aumentar interlineado', () => setProjLeading(projLeading + 0.08));
  leadingPill.append(decLeadingBtn, leadingValBtn, incLeadingBtn);

  metricsRow.append(fontPill, leadingPill);
  textPop.append(textPopHead, fontTilesRow, metricsRow);

  const dock = document.createElement('div');
  dock.className = 'proj-dock';
  dock.id = 'projection-controls';

  const nextWhisper = document.createElement('div');
  nextWhisper.className = 'proj-next-whisper';

  const dockRow = document.createElement('div');
  dockRow.className = 'proj-dock-row';

  // Nav + Tabs
  const navGroup = document.createElement('div');
  navGroup.className = 'proj-group';
  const prevBtn = makeBtn(svg('prev'), 'Estrofa anterior', 'Anterior · ←', () => showSlide(index - 1));
  const tabs = document.createElement('div');
  tabs.className = 'proj-tabs';
  const nextBtn = makeBtn(svg('next'), 'Estrofa siguiente', 'Siguiente · → / Espacio', () => showSlide(index + 1));
  navGroup.append(prevBtn, tabs, nextBtn);

  // Sleek Aa Configurar Texto button in Dock
  const textCfgBtn = makeBtn('<span class="proj-aa-glyph">Aa</span><span class="proj-aa-px">48</span>', 'Configurar texto', 'Configurar texto · T', () => {
    setTextPopOpen(textPop.hidden);
  }, 'proj-aa-btn');
  const textCfgPx = textCfgBtn.querySelector('.proj-aa-px');

  // 4 Theme Swatches
  const themeDots = document.createElement('div');
  themeDots.className = 'proj-theme-dots';
  themeDots.setAttribute('role', 'group');
  themeDots.setAttribute('aria-label', 'Tema de proyección');
  const swatchBtns = {};
  THEMES.forEach((key) => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'proj-swatch';
    sw.dataset.theme = key;
    sw.setAttribute('aria-label', `Tema ${THEME_LABELS[key]}`);
    sw.title = `${THEME_LABELS[key]} · M`;
    sw.onclick = () => applyTheme(key, true);
    swatchBtns[key] = sw;
    themeDots.append(sw);
  });

  // Action Buttons
  const actionsGroup = document.createElement('div');
  actionsGroup.className = 'proj-group';
  const jumpBtn = makeBtn(svg('search'), 'Cambiar himno', 'Cambiar himno · G', () => openJump());
  const blankBtn = makeBtn(svg('eye'), 'Ocultar letra', 'Ocultar letra · O', () => { cancelTurn(); blank = !blank; render(); });
  const fsBtn = makeBtn(svg('expand'), 'Pantalla completa', 'Pantalla completa · F / P', () => toggleFullscreen());
  const helpBtn = makeBtn(svg('help'), 'Atajos de teclado', 'Atajos · ?', () => {
    const nextOpen = shortcutsPop.hidden;
    if (nextOpen) setTextPopOpen(false);
    shortcutsPop.hidden = !nextOpen;
    helpBtn.setAttribute('aria-pressed', String(nextOpen));
    pokeIdle();
  });
  const hideBtn = makeBtn(svg('hide'), 'Ocultar barra', 'Ocultar barra · H', () => setControls(false));
  actionsGroup.append(jumpBtn, blankBtn, fsBtn, helpBtn, hideBtn);

  dockRow.append(navGroup, sep(), textCfgBtn, sep(), themeDots, sep(), actionsGroup);
  dock.append(nextWhisper, dockRow);
  dockWrap.append(textPop, shortcutsPop, dock);

  // Reveal pill (when manually hidden via H)
  const revealBtn = document.createElement('button');
  revealBtn.type = 'button';
  revealBtn.className = 'proj-reveal';
  revealBtn.textContent = 'Mostrar barra · H';
  revealBtn.hidden = true;
  revealBtn.onclick = () => setControls(true);

  // Quick Hymn Jump Modal (G)
  const jumpBackdrop = document.createElement('div');
  jumpBackdrop.className = 'proj-jump-backdrop';
  jumpBackdrop.hidden = true;
  const jumpCard = document.createElement('div');
  jumpCard.className = 'proj-jump-card';
  const jumpHead = document.createElement('div');
  jumpHead.className = 'proj-jump-head';
  const jumpIcon = document.createElement('span');
  jumpIcon.innerHTML = svg('search');
  jumpIcon.style.opacity = '0.6';
  const jumpInput = document.createElement('input');
  jumpInput.type = 'search';
  jumpInput.className = 'proj-jump-input';
  jumpInput.placeholder = 'Saltar a himno (ej. 186, E12 o título)…';
  jumpInput.setAttribute('aria-label', 'Buscar himno para proyectar');
  const jumpClose = makeBtn(svg('close'), 'Cerrar buscador', 'Cerrar · Esc', () => closeJump());
  jumpHead.append(jumpIcon, jumpInput, jumpClose);
  const jumpList = document.createElement('div');
  jumpList.className = 'proj-jump-list';
  jumpCard.append(jumpHead, jumpList);
  jumpBackdrop.append(jumpCard);
  jumpBackdrop.addEventListener('pointerdown', (e) => {
    if (e.target === jumpBackdrop) closeJump();
  });

  view.append(progressBar, exitBtn, counterPill, stage, branding, dockWrap, revealBtn, toast, jumpBackdrop);
  screen.append(view);

  // State
  let slides = [];
  let index = 0;
  let blank = false;
  let projTheme = 'obsidiana';
  let projLeading = (() => {
    try {
      const saved = parseFloat(localStorage.getItem('ebp-proj-leading') || '');
      if (Number.isFinite(saved) && saved >= 1.12 && saved <= 1.84) return saved;
    } catch {}
    return DEFAULT_LEADING;
  })();
  let projFontId = 'serif';
  let projBold = false;
  let manualFont = null;
  let idleTimer = 0;
  let toastTimer = 0;
  let activeCurl = null;
  let jumpMatches = [];
  let jumpSel = 0;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const usePageFullscreen = () =>
    window.matchMedia('(pointer: coarse)').matches ||
    !document.fullscreenEnabled ||
    typeof screen.requestFullscreen !== 'function';

  function showToast(msg) {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.classList.add('is-visible');
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
  }

  function setTextPopOpen(open) {
    if (open) {
      shortcutsPop.hidden = true;
      helpBtn.setAttribute('aria-pressed', 'false');
    }
    textPop.hidden = !open;
    textCfgBtn.setAttribute('aria-pressed', String(open));
    pokeIdle();
  }

  function applyTheme(nextTheme, persist = false) {
    projTheme = THEMES.includes(nextTheme) ? nextTheme : 'obsidiana';
    view.dataset.projTheme = projTheme;
    const isLight = !DARK_THEMES.has(projTheme);
    view.classList.toggle('projection-light', isLight);
    THEMES.forEach((k) => swatchBtns[k].setAttribute('aria-pressed', String(k === projTheme)));
    if (persist) {
      try { localStorage.setItem('ebp-proj-theme', projTheme); } catch {}
    }
  }

  function syncTextControlsUI() {
    FONT_TILES.forEach((opt) => {
      fontTileBtns[opt.id]?.setAttribute('aria-pressed', String(projFontId === opt.id));
    });
    boldToggleBtn.setAttribute('aria-pressed', String(projBold));
    view.classList.toggle('is-bold', projBold);
    view.style.setProperty('--proj-leading', projLeading.toFixed(2));
    leadingValBtn.textContent = `${projLeading.toFixed(2)}×`;
    leadingValBtn.classList.toggle('is-modified', Math.abs(projLeading - DEFAULT_LEADING) >= 0.01);
  }

  function applyProjFont(id) {
    projFontId = id;
    const stack =
      window.EBPCustomizeReading?.getFont?.(id)?.stack ||
      FONT_TILES.find((f) => f.id === id)?.fallbackStack;
    if (stack) {
      view.style.setProperty('--proj-font-body', stack);
      view.style.setProperty('--proj-font-title', stack);
    }
    window.EBPApp?.setTypography?.({ fontStyle: id });
    syncTextControlsUI();
    fitStage();
  }

  function toggleProjBold() {
    projBold = !projBold;
    window.EBPApp?.setTypography?.({ boldText: projBold });
    syncTextControlsUI();
    fitStage();
  }

  function setProjLeading(next) {
    const clamped = Math.max(1.12, Math.min(1.84, Math.round(next * 100) / 100));
    projLeading = clamped;
    try { localStorage.setItem('ebp-proj-leading', clamped.toFixed(2)); } catch {}
    syncTextControlsUI();
    fitStage();
  }

  function syncReaderFont() {
    const typo = window.EBPApp?.getTypography?.();
    if (typo) {
      if (typo.fontStyle) projFontId = typo.fontStyle;
      projBold = Boolean(typo.boldText);
    }
    const resolvedStack =
      window.EBPCustomizeReading?.getFont?.(projFontId)?.stack ||
      FONT_TILES.find((f) => f.id === projFontId)?.fallbackStack;
    const readerEl = document.getElementById('reader');
    const cs = readerEl ? getComputedStyle(readerEl) : null;
    const bodyFont = resolvedStack || cs?.getPropertyValue('--reader-font-body')?.trim();
    const titleFont = resolvedStack || cs?.getPropertyValue('--reader-font-title')?.trim();
    if (bodyFont) view.style.setProperty('--proj-font-body', bodyFont);
    if (titleFont) view.style.setProperty('--proj-font-title', titleFont);
    syncTextControlsUI();
  }

  function cancelTurn() {
    activeCurl?.cancel?.();
    activeCurl = null;
  }

  function currentFontPx() {
    return parseFloat(getComputedStyle(text).fontSize) || 48;
  }

  function setFont(value) {
    if (!Number.isFinite(value) || value < 16) return;
    cancelTurn();
    manualFont = Math.round(value);
    render();
  }

  function pokeIdle() {
    clearTimeout(idleTimer);
    view.classList.remove('is-idle');
    if (view.hidden || !jumpBackdrop.hidden || !shortcutsPop.hidden || !textPop.hidden) return;
    idleTimer = setTimeout(() => {
      if (
        view.hidden ||
        !jumpBackdrop.hidden ||
        !shortcutsPop.hidden ||
        !textPop.hidden ||
        dockWrap.matches(':hover') ||
        exitBtn.matches(':hover') ||
        document.activeElement === fontInput
      ) {
        return;
      }
      view.classList.add('is-idle');
    }, 3500);
  }

  view.addEventListener('pointermove', () => pokeIdle(), { passive: true });
  dockWrap.addEventListener('pointerleave', () => pokeIdle(), { passive: true });
  exitBtn.addEventListener('pointerleave', () => pokeIdle(), { passive: true });

  view.addEventListener('click', (e) => {
    if (
      view.hidden ||
      !jumpBackdrop.hidden ||
      e.target.closest('button,a,input,select,textarea,.proj-dock-wrap,.proj-exit,.proj-reveal')
    ) {
      return;
    }
    if (!textPop.hidden) {
      setTextPopOpen(false);
      return;
    }
    if (!shortcutsPop.hidden) {
      shortcutsPop.hidden = true;
      helpBtn.setAttribute('aria-pressed', 'false');
      return;
    }
    if (view.classList.contains('controls-hidden') || view.classList.contains('is-idle')) {
      const x = e.clientX / window.innerWidth;
      if (x < 0.28) showSlide(index - 1);
      else if (x > 0.72) showSlide(index + 1);
      else {
        if (view.classList.contains('controls-hidden')) setControls(true);
        else pokeIdle();
      }
    }
  });

  function setControls(visible) {
    view.classList.toggle('controls-hidden', !visible);
    revealBtn.hidden = visible;
    if (!visible) {
      textPop.hidden = true;
      textCfgBtn.setAttribute('aria-pressed', 'false');
      shortcutsPop.hidden = true;
      helpBtn.setAttribute('aria-pressed', 'false');
      text.focus({ preventScroll: true });
    } else {
      pokeIdle();
    }
  }

  function cloneStageAtRect() {
    const r = stage.getBoundingClientRect();
    const vr = view.getBoundingClientRect();
    const copy = stage.cloneNode(true);
    copy.querySelector('[aria-live]')?.removeAttribute('aria-live');
    Object.assign(copy.style, {
      position: 'absolute',
      left: `${Math.round(r.left - vr.left)}px`,
      top: `${Math.round(r.top - vr.top)}px`,
      width: `${Math.round(r.width)}px`,
      height: `${Math.round(r.height)}px`,
      margin: '0',
    });
    return copy;
  }

  function showSlide(i) {
    if (!slides.length) return;
    const next = Math.max(0, Math.min(slides.length - 1, i));
    const direction = next >= index ? 1 : -1;
    const animate =
      !view.hidden &&
      !blank &&
      next !== index &&
      !reducedMotion.matches &&
      typeof window.EBPPageFlip?.animatePageTurn === 'function';
    cancelTurn();
    const frontNode = animate ? cloneStageAtRect() : null;
    index = next;
    blank = false;
    render();
    if (frontNode) {
      const underNode = cloneStageAtRect();
      activeCurl = window.EBPPageFlip.animatePageTurn({
        host: view,
        frontNode,
        underNode,
        direction,
        topOffset: 0,
        bottomOffset: 0,
        isDark: DARK_THEMES.has(projTheme),
        durationMs: 460,
        onComplete: () => { activeCurl = null; },
      });
      const ov = view.querySelector('.ebp-curl-overlay.ebp-curl-proj');
      if (ov) ov.classList.add(`is-${projTheme}`);
    }
  }

  function fitStage() {
    if (view.hidden || blank) return;
    const lines = (slides[index]?.text || '').split('\n').length;
    if (manualFont !== null) {
      text.style.fontSize = `${manualFont}px`;
      fontInput.value = String(manualFont);
      if (textCfgPx) textCfgPx.textContent = String(manualFont);
      return;
    }
    const maxStageH = view.clientHeight - 165;
    let sz = Math.min(68, Math.max(24, Math.round((window.innerHeight * 0.52) / Math.max(lines, 3.8))));
    text.style.fontSize = `${sz}px`;
    let guard = 0;
    while (stage.scrollHeight > maxStageH && sz > 18 && guard++ < 36) {
      sz -= 2;
      text.style.fontSize = `${sz}px`;
    }
    const rounded = String(Math.round(currentFontPx()));
    fontInput.value = rounded;
    if (textCfgPx) textCfgPx.textContent = rounded;
  }

  function render() {
    view.classList.toggle('is-blank', blank);
    blankBtn.innerHTML = svg(blank ? 'eyeOff' : 'eye');
    blankBtn.setAttribute('aria-pressed', String(blank));
    blankBtn.setAttribute('aria-label', blank ? 'Mostrar letra' : 'Ocultar letra');
    blankBtn.title = `${blank ? 'Mostrar letra' : 'Ocultar letra'} · O`;

    const cur = slides[index];
    const isChorus = Boolean(cur?.chorus);
    const isContinuation = index > 0;
    stage.classList.toggle('is-continuation', isContinuation);
    stage.classList.toggle('is-chorus-slide', isChorus);
    lyricsLines.textContent = cur?.text || '';
    text.classList.toggle('is-chorus', isChorus);
    metaLabel.classList.toggle('is-chorus', isChorus);
    metaLabel.textContent = isChorus ? 'CORO' : `ESTROFA ${cur?.label || index + 1}`;

    numberLabel.textContent = document.querySelector('#number')?.textContent || '';
    titleLabel.textContent = document.querySelector('#title')?.textContent || '';
    counterPill.textContent = slides.length ? `${index + 1} / ${slides.length}` : '';

    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    prevBtn.disabled = index <= 0;
    nextBtn.disabled = index >= slides.length - 1;

    const ratio = slides.length ? (index + 1) / slides.length : 0;
    progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;

    const nextSlide = slides[index + 1];
    if (nextSlide) {
      const firstLine = (nextSlide.text || '').split('\n')[0].trim();
      const tag = nextSlide.chorus ? 'Coro' : `Estrofa ${nextSlide.label}`;
      nextWhisper.innerHTML = `<strong>Siguiente</strong><span>${tag} — ${firstLine.replace(/[<>&]/g, '')}</span>`;
      nextWhisper.hidden = false;
    } else {
      nextWhisper.innerHTML = '<strong>Fin</strong><span>Última estrofa de esta alabanza</span>';
      nextWhisper.hidden = slides.length <= 1;
    }

    autoFontBtn.setAttribute('aria-pressed', String(manualFont === null));
    decFontBtn.disabled = manualFont !== null && manualFont <= 16;
    fitStage();
  }

  function loadSlidesFromReader() {
    slides = [...document.querySelectorAll('#lyrics .stanza')].map((s) => ({
      label: s.querySelector('h3')?.textContent?.trim() || '',
      chorus: s.classList.contains('chorus'),
      text: s.querySelector('p')?.textContent || '',
    }));
    if (!slides.length) return false;
    tabs.replaceChildren();
    slides.forEach((s, i) => {
      const lbl = s.chorus ? 'C' : s.label;
      const b = makeBtn(
        lbl,
        s.chorus ? 'Mostrar coro' : `Mostrar estrofa ${s.label}`,
        s.chorus ? 'Coro · C' : `Estrofa ${s.label}`,
        () => showSlide(i),
        s.chorus ? 'is-chorus' : '',
      );
      tabs.append(b);
    });
    return true;
  }

  async function toggleFullscreen() {
    if (usePageFullscreen()) {
      setControls(view.classList.contains('controls-hidden'));
      return;
    }
    try {
      if (document.fullscreenElement === screen) await document.exitFullscreen();
      else await screen.requestFullscreen();
      text.focus({ preventScroll: true });
    } catch {
      showToast('El navegador no permitió pantalla completa. Puedes seguir proyectando aquí.');
    }
  }

  document.addEventListener('fullscreenchange', () => {
    const expanded = document.fullscreenElement === screen;
    fsBtn.innerHTML = svg(expanded ? 'compress' : 'expand');
    fsBtn.setAttribute('aria-pressed', String(expanded));
    fsBtn.setAttribute('aria-label', expanded ? 'Salir de pantalla completa' : 'Pantalla completa');
    fsBtn.title = `${expanded ? 'Salir de pantalla completa' : 'Pantalla completa'} · F / P`;
  });

  // Quick Hymn Jump (G)
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  function renderJumpResults() {
    const db = window.HYMNS_DB?.hymns || [];
    const q = norm(jumpInput.value.trim());
    if (!q) {
      jumpMatches = db.slice(0, 12);
    } else {
      const exactNum = db.filter((h) => norm(h.id) === q || String(h.number) === q);
      const prefixNum = db.filter((h) => !exactNum.includes(h) && (norm(h.id).startsWith(q) || String(h.number).startsWith(q)));
      const titleHit = db.filter((h) => !exactNum.includes(h) && !prefixNum.includes(h) && norm(h.title).includes(q));
      jumpMatches = [...exactNum, ...prefixNum, ...titleHit].slice(0, 14);
    }
    jumpSel = Math.min(jumpSel, Math.max(0, jumpMatches.length - 1));
    jumpList.replaceChildren();
    if (!jumpMatches.length) {
      const empty = document.createElement('div');
      empty.className = 'proj-jump-empty';
      empty.textContent = 'Sin coincidencias. Prueba con otro número o título.';
      jumpList.append(empty);
      return;
    }
    jumpMatches.forEach((h, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `proj-jump-item${i === jumpSel ? ' is-selected' : ''}`;
      const num = document.createElement('span');
      num.className = 'proj-jump-num';
      num.textContent = String(h.id).startsWith('E') ? `E${h.number}` : `#${h.number}`;
      const tit = document.createElement('span');
      tit.className = 'proj-jump-title';
      tit.textContent = h.title;
      btn.append(num, tit);
      btn.onclick = () => selectJumpHymn(h.id);
      jumpList.append(btn);
    });
  }

  function openJump() {
    textPop.hidden = true;
    textCfgBtn.setAttribute('aria-pressed', 'false');
    shortcutsPop.hidden = true;
    helpBtn.setAttribute('aria-pressed', 'false');
    jumpBackdrop.hidden = false;
    view.classList.remove('is-idle');
    clearTimeout(idleTimer);
    jumpInput.value = '';
    jumpSel = 0;
    renderJumpResults();
    setTimeout(() => jumpInput.focus({ preventScroll: true }), 10);
  }

  function closeJump() {
    jumpBackdrop.hidden = true;
    text.focus({ preventScroll: true });
    pokeIdle();
  }

  function selectJumpHymn(id) {
    closeJump();
    if (typeof window.EBPApp?.openHymn === 'function') {
      window.EBPApp.openHymn(String(id));
    }
    // Reader DOM updates synchronously inside openHymn()
    if (loadSlidesFromReader()) {
      index = 0;
      blank = false;
      manualFont = null;
      render();
      showToast(`${document.querySelector('#number')?.textContent || ''} · ${document.querySelector('#title')?.textContent || ''}`);
    }
  }

  jumpInput.addEventListener('input', () => { jumpSel = 0; renderJumpResults(); });
  jumpInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeJump(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); jumpSel = Math.min(jumpMatches.length - 1, jumpSel + 1); renderJumpResults(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); jumpSel = Math.max(0, jumpSel - 1); renderJumpResults(); return; }
    if (e.key === 'Enter' && jumpMatches[jumpSel]) { e.preventDefault(); selectJumpHymn(jumpMatches[jumpSel].id); }
  });

  // Launch & Close
  launch.onclick = () => {
    window.EBPApp?.setFocusMode?.(false);
    const saved = (() => { try { return localStorage.getItem('ebp-proj-theme'); } catch { return null; } })();
    const readerPaper = PAPER_MAP[document.body.dataset.paperTheme] || (document.body.classList.contains('dark') ? 'obsidiana' : 'marfil');
    applyTheme(saved && THEMES.includes(saved) ? saved : readerPaper, false);
    syncReaderFont();
    if (!loadSlidesFromReader()) return;
    index = 0;
    blank = false;
    manualFont = null;
    textPop.hidden = true;
    textCfgBtn.setAttribute('aria-pressed', 'false');
    shortcutsPop.hidden = true;
    helpBtn.setAttribute('aria-pressed', 'false');
    jumpBackdrop.hidden = true;
    setControls(true);
    view.hidden = false;
    document.body.classList.add('projecting');
    const readerEl = document.querySelector('#reader');
    if (readerEl) readerEl.inert = true;
    render();
    text.focus({ preventScroll: true });
    pokeIdle();
    if (!usePageFullscreen()) void toggleFullscreen();
  };

  async function closeProjection() {
    cancelTurn();
    clearTimeout(idleTimer);
    jumpBackdrop.hidden = true;
    textPop.hidden = true;
    textCfgBtn.setAttribute('aria-pressed', 'false');
    shortcutsPop.hidden = true;
    helpBtn.setAttribute('aria-pressed', 'false');
    view.classList.remove('is-idle', 'controls-hidden', 'is-blank');
    view.hidden = true;
    document.body.classList.remove('projecting');
    const readerEl = document.querySelector('#reader');
    if (readerEl) readerEl.inert = false;
    if (document.fullscreenElement === screen) {
      try { await document.exitFullscreen(); } catch {}
    }
    launch.focus();
  }

  window.addEventListener('resize', () => {
    cancelTurn();
    if (!view.hidden) render();
  });
  reducedMotion.addEventListener('change', cancelTurn);

  document.addEventListener('keydown', (e) => {
    if (view.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!jumpBackdrop.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeJump(); }
      return;
    }
    if (e.target.closest('input,textarea,select') && e.key !== 'Escape') return;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!textPop.hidden) {
        setTextPopOpen(false);
      } else if (!shortcutsPop.hidden) {
        shortcutsPop.hidden = true;
        helpBtn.setAttribute('aria-pressed', 'false');
      } else {
        closeProjection();
      }
      return;
    }
    if (['=', '+', '-', '_'].includes(key)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      setFont(key === '=' || key === '+' ? currentFontPx() + 4 : Math.max(16, currentFontPx() - 4));
      return;
    }
    if (key === '?') {
      e.preventDefault();
      e.stopImmediatePropagation();
      helpBtn.click();
      return;
    }
    if (['arrowright', 'arrowleft', ' ', 'c', 'f', 'p', 'g', 'm', 'h', 'o', 't', ...'123456789'].includes(key)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (key === 'h') setControls(view.classList.contains('controls-hidden'));
      else if (key === 't') setTextPopOpen(textPop.hidden);
      else if (key === 'o') blankBtn.click();
      else if (key === 'f' || key === 'p') toggleFullscreen();
      else if (key === 'g') openJump();
      else if (key === 'm') applyTheme(THEMES[(THEMES.indexOf(projTheme) + 1) % THEMES.length], true);
      else if (key === 'arrowright' || key === ' ') showSlide(index + 1);
      else if (key === 'arrowleft') showSlide(index - 1);
      else {
        const i = slides.findIndex((s) => (key === 'c' ? s.chorus : s.label.toLowerCase() === key));
        if (i >= 0) showSlide(i);
      }
    }
  }, true);
});
