/* =========================================================================
   EBP Web Proyector — Editorial Sanctuary Display (Apple Keynote / Liquid Glass)
   - Floating glass dock with toggleable 3.5s mouse-stillness auto-hide
   - 4 synced paper themes: Obsidiana, Pizarra, Sepia, Marfil
   - Full Configurar Texto popover (all fonts, themes, size, leading, Center/Left/Block
     alignment, 1-Line Auto-Fit, ALL CAPS, expandable Letter/Word/Margins steppers)
   - Eye / Pantalla Display popover (Hero Blackout + 6 granular visibility switches)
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
  const THEME_LABELS_ES = { obsidiana: 'Obsidiana', pizarra: 'Pizarra', sepia: 'Sepia', marfil: 'Marfil' };
  const THEME_LABELS_EN = { obsidiana: 'Obsidian', pizarra: 'Slate', sepia: 'Sepia', marfil: 'Ivory' };
  const PAPER_MAP = { obsidian: 'obsidiana', slate: 'pizarra', sepia: 'sepia', ivory: 'marfil' };
  const DARK_THEMES = new Set(['obsidiana', 'pizarra']);
  const DEFAULT_LEADING = 1.34;
  const DISPLAY_PREFS_KEY = 'ebp-proj-display-prefs-v1';
  const DEFAULT_DISPLAY_PREFS = Object.freeze({
    showHeader: true,
    showStanzaLabel: true,
    showProgress: true,
    showWatermark: true,
    showNextWhisper: true,
    autoHideControls: true,
    uppercaseLyrics: false,
  });

  const FALLBACK_FONTS = [
    { id: 'serif', es: 'Clásica', en: 'Classic', stack: "'Newsreader', 'New York', ui-serif, Georgia, serif" },
    { id: 'palatino', es: 'Palatino', en: 'Palatino', stack: "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif" },
    { id: 'rounded', es: 'Suave', en: 'Rounded', stack: "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif" },
    { id: 'sans', es: 'Moderna', en: 'Modern', stack: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Host Grotesk', 'Segoe UI', sans-serif" },
  ];

  function getOrderedFonts() {
    const crFonts = window.EBPCustomizeReading?.FONTS;
    if (!Array.isArray(crFonts) || !crFonts.length) return FALLBACK_FONTS;
    const priority = ['serif', 'palatino', 'rounded', 'sans'];
    const byId = new Map(crFonts.map((f) => [f.id, f]));
    const ordered = [];
    priority.forEach((id) => {
      if (byId.has(id)) ordered.push(byId.get(id));
    });
    crFonts.forEach((f) => {
      if (!priority.includes(f.id)) ordered.push(f);
    });
    return ordered;
  }

  function isEn() {
    return document.documentElement.lang === 'en';
  }

  function themeLabel(key) {
    return (isEn() ? THEME_LABELS_EN : THEME_LABELS_ES)[key] || key;
  }

  function loadDisplayPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(DISPLAY_PREFS_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return { ...DEFAULT_DISPLAY_PREFS };
      return {
        showHeader: typeof raw.showHeader === 'boolean' ? raw.showHeader : true,
        showStanzaLabel: typeof raw.showStanzaLabel === 'boolean' ? raw.showStanzaLabel : true,
        showProgress: typeof raw.showProgress === 'boolean' ? raw.showProgress : true,
        showWatermark: typeof raw.showWatermark === 'boolean' ? raw.showWatermark : true,
        showNextWhisper: typeof raw.showNextWhisper === 'boolean' ? raw.showNextWhisper : true,
        autoHideControls: typeof raw.autoHideControls === 'boolean' ? raw.autoHideControls : true,
        uppercaseLyrics: typeof raw.uppercaseLyrics === 'boolean' ? raw.uppercaseLyrics : false,
      };
    } catch {
      return { ...DEFAULT_DISPLAY_PREFS };
    }
  }

  function hasCustomDisplayPrefs(prefs) {
    return (
      prefs.showHeader !== DEFAULT_DISPLAY_PREFS.showHeader ||
      prefs.showStanzaLabel !== DEFAULT_DISPLAY_PREFS.showStanzaLabel ||
      prefs.showProgress !== DEFAULT_DISPLAY_PREFS.showProgress ||
      prefs.showWatermark !== DEFAULT_DISPLAY_PREFS.showWatermark ||
      prefs.showNextWhisper !== DEFAULT_DISPLAY_PREFS.showNextWhisper ||
      prefs.autoHideControls !== DEFAULT_DISPLAY_PREFS.autoHideControls
    );
  }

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
    chevUp: '<path d="m18 15-6-6-6 6"/>',
    sliders: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
    headerIco: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
    stanzaIco: '<path d="M10 6h10M10 12h10M10 18h10M4 6h1v4M4 10h2M4 16h2v2H4"/>',
    progressIco: '<path d="M3 12h18"/><circle cx="10" cy="12" r="3" fill="currentColor"/>',
    watermarkIco: '<path d="M4 19h16M7 15c2-4 4-4 6 0s4-4 4-7"/>',
    nextIco: '<path d="M4 6h11M4 12h7M4 18h7M16 11l4 3-4 3Z"/>',
    timerIco: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/>',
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

  // Top-right Slide Counter pill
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
    ['D', 'Pantalla (visibilidad)'],
    ['+ / −', 'Tamaño de letra'],
    ['F / P', 'Pantalla completa'],
    ['G', 'Cambiar himno'],
    ['M', 'Cambiar tema'],
    ['O / B', 'Ocultar letra'],
    ['U', 'MAYÚSCULAS'],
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

  // =========================================================================
  // 1. Inline Floating Configurar Texto Popover (Full Parity with Mobile App)
  // =========================================================================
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

  const textPopScroll = document.createElement('div');
  textPopScroll.className = 'proj-pop-scroll';

  // All Fonts Horizontal Visual Aa Squircle Strip
  const fontStrip = document.createElement('div');
  fontStrip.className = 'proj-font-strip';
  fontStrip.setAttribute('role', 'radiogroup');
  fontStrip.setAttribute('aria-label', 'Tipo de letra');
  const fontTileBtns = {};
  const ORDERED_FONTS = getOrderedFonts();
  ORDERED_FONTS.forEach((opt) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'proj-font-tile';
    tile.dataset.font = opt.id;
    tile.setAttribute('role', 'radio');
    tile.setAttribute('aria-checked', 'false');
    tile.innerHTML = `<span class="proj-font-aa" style="font-family:${opt.stack.replace(/"/g, '&quot;')}">Aa</span><span class="proj-font-lbl">${opt.es}</span>`;
    tile.onclick = () => applyProjFont(opt.id);
    fontTileBtns[opt.id] = tile;
    fontStrip.append(tile);
  });
  fontStrip.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && fontStrip.scrollWidth > fontStrip.clientWidth) {
      e.preventDefault();
      fontStrip.scrollLeft += e.deltaY;
    }
  }, { passive: false });

  // 4 Labeled Paper Theme Tiles inside Configurar Texto
  const themeTilesRow = document.createElement('div');
  themeTilesRow.className = 'proj-theme-tiles';
  themeTilesRow.setAttribute('role', 'radiogroup');
  themeTilesRow.setAttribute('aria-label', 'Tema de proyección');
  const themeTileBtns = {};
  THEMES.forEach((key) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'proj-theme-tile';
    tile.dataset.theme = key;
    tile.setAttribute('role', 'radio');
    tile.setAttribute('aria-checked', 'false');
    tile.innerHTML = `<span class="proj-swatch-mini" data-theme="${key}"></span><span class="proj-font-lbl">${THEME_LABELS_ES[key]}</span>`;
    tile.onclick = () => applyTheme(key, true);
    themeTileBtns[key] = tile;
    themeTilesRow.append(tile);
  });

  // Size & Line Spacing Metrics Row
  const metricsRow = document.createElement('div');
  metricsRow.className = 'proj-metrics-row';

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

  const leadingPill = document.createElement('div');
  leadingPill.className = 'proj-font-pill proj-leading-pill';
  leadingPill.setAttribute('role', 'group');
  leadingPill.setAttribute('aria-label', 'Interlineado');
  const decLeadingBtn = makeBtn('−', 'Reducir interlineado', 'Reducir interlineado', () => setProjLeading(projLeading - 0.08));
  const leadingValBtn = makeBtn('1.34×', 'Restablecer interlineado', 'Clic para restablecer', () => setProjLeading(DEFAULT_LEADING), 'proj-leading-val');
  const incLeadingBtn = makeBtn('+', 'Aumentar interlineado', 'Aumentar interlineado', () => setProjLeading(projLeading + 0.08));
  leadingPill.append(decLeadingBtn, leadingValBtn, incLeadingBtn);
  metricsRow.append(fontPill, leadingPill);

  // Personalization Quick Row: Alignment (Center / Left / Block) + 1-Line Auto-Fit + ALL CAPS
  const quickChipsRow = document.createElement('div');
  quickChipsRow.className = 'proj-chips-row';

  const alignSeg = document.createElement('div');
  alignSeg.className = 'proj-align-seg';
  alignSeg.setAttribute('role', 'radiogroup');
  alignSeg.setAttribute('aria-label', 'Alineación de letra');
  const alignBtns = {};
  [
    { key: 'center', es: 'Centrado', en: 'Center' },
    { key: 'left', es: 'Izquierda', en: 'Left' },
    { key: 'block', es: 'Bloque', en: 'Block' },
  ].forEach((opt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'proj-align-btn';
    b.dataset.align = opt.key;
    b.setAttribute('role', 'radio');
    b.textContent = opt.es;
    b.onclick = () => applyProjAlign(opt.key);
    alignBtns[opt.key] = b;
    alignSeg.append(b);
  });

  const fitOneLineBtn = document.createElement('button');
  fitOneLineBtn.type = 'button';
  fitOneLineBtn.className = 'proj-toggle-pill';
  fitOneLineBtn.setAttribute('role', 'switch');
  fitOneLineBtn.textContent = '1 línea';
  fitOneLineBtn.title = 'Ajusta cada verso para que quepa en 1 línea';
  fitOneLineBtn.onclick = () => toggleProjAutoFit();

  const capsBtn = document.createElement('button');
  capsBtn.type = 'button';
  capsBtn.className = 'proj-toggle-pill';
  capsBtn.setAttribute('role', 'switch');
  capsBtn.textContent = 'MAYÚS';
  capsBtn.title = 'Mostrar letra en mayúsculas · U';
  capsBtn.onclick = () => {
    patchDisplayPrefs({ uppercaseLyrics: !displayPrefs.uppercaseLyrics });
    render();
  };

  quickChipsRow.append(alignSeg, fitOneLineBtn, capsBtn);

  // Expandable Spacing & Margins Accordion (Letras / Palabras / Márgenes)
  const advToggleBtn = document.createElement('button');
  advToggleBtn.type = 'button';
  advToggleBtn.className = 'proj-adv-toggle';
  advToggleBtn.setAttribute('aria-expanded', 'false');
  advToggleBtn.innerHTML = `<span class="proj-adv-left">${svg('sliders')}<span class="proj-adv-lbl">Espaciado y márgenes</span></span><span class="proj-adv-chev">${svg('hide')}</span>`;
  advToggleBtn.onclick = () => {
    advancedTextOpen = !advancedTextOpen;
    advToggleBtn.setAttribute('aria-expanded', String(advancedTextOpen));
    advToggleBtn.querySelector('.proj-adv-chev').innerHTML = svg(advancedTextOpen ? 'chevUp' : 'hide');
    advBody.hidden = !advancedTextOpen;
  };

  const advBody = document.createElement('div');
  advBody.className = 'proj-adv-body';
  advBody.hidden = true;

  function buildAdvSlider(id, labelEs, min, max, step, onInput, onDec, onReset, onInc) {
    const block = document.createElement('div');
    block.className = 'proj-slider-block';

    const head = document.createElement('div');
    head.className = 'proj-slider-head';
    const lbl = document.createElement('label');
    lbl.className = 'proj-adv-row-lbl';
    lbl.htmlFor = `proj-range-${id}`;
    lbl.textContent = labelEs;
    const val = makeBtn('0%', `Restablecer ${labelEs}`, 'Clic para restablecer', onReset, 'proj-val-btn');
    head.append(lbl, val);

    const row = document.createElement('div');
    row.className = 'proj-slider-row';
    const dec = makeBtn('−', `Reducir ${labelEs}`, '', onDec, 'proj-step-btn');
    const range = document.createElement('input');
    range.type = 'range';
    range.id = `proj-range-${id}`;
    range.className = 'proj-range';
    range.min = String(min);
    range.max = String(max);
    range.step = String(step);
    range.value = '0';
    range.setAttribute('aria-label', labelEs);
    range.addEventListener('input', () => onInput(Number(range.value)));
    const inc = makeBtn('+', `Aumentar ${labelEs}`, '', onInc, 'proj-step-btn');
    row.append(dec, range, inc);

    block.append(head, row);
    return { row: block, lbl, dec, range, val, inc, min, max };
  }

  const advLetter = buildAdvSlider(
    'letters',
    'Letras',
    -10,
    20,
    1,
    (v) => setProjLetter(v),
    () => nudgeProjLetter(-1),
    () => setProjLetter(0),
    () => nudgeProjLetter(1),
  );
  const advWord = buildAdvSlider(
    'words',
    'Palabras',
    -20,
    20,
    1,
    (v) => setProjWord(v),
    () => nudgeProjWord(-2),
    () => setProjWord(0),
    () => nudgeProjWord(2),
  );
  const advMargin = buildAdvSlider(
    'margins',
    'Márgenes',
    -10,
    10,
    1,
    (v) => setProjMargin(v),
    () => nudgeProjMargin(-1),
    () => setProjMargin(0),
    () => nudgeProjMargin(1),
  );
  advBody.append(advLetter.row, advWord.row, advMargin.row);

  textPopScroll.append(fontStrip, themeTilesRow, metricsRow, quickChipsRow, advToggleBtn, advBody);
  textPop.append(textPopHead, textPopScroll);

  // =========================================================================
  // 2. Inline Floating Eye / Pantalla Display Popover (Full Parity with Mobile)
  // =========================================================================
  const displayPop = document.createElement('div');
  displayPop.className = 'proj-text-pop proj-display-pop';
  displayPop.hidden = true;
  displayPop.setAttribute('role', 'dialog');
  displayPop.setAttribute('aria-label', 'Pantalla');

  const displayPopHead = document.createElement('div');
  displayPopHead.className = 'proj-text-head';
  const displayPopTitle = document.createElement('span');
  displayPopTitle.className = 'proj-text-title';
  displayPopTitle.textContent = 'Pantalla';
  const displayPopHeadRight = document.createElement('div');
  displayPopHeadRight.className = 'proj-text-head-right';
  const displayResetBtn = document.createElement('button');
  displayResetBtn.type = 'button';
  displayResetBtn.className = 'proj-display-reset';
  displayResetBtn.textContent = 'Restablecer';
  displayResetBtn.hidden = true;
  displayResetBtn.onclick = () => {
    blank = false;
    patchDisplayPrefs({
      showHeader: DEFAULT_DISPLAY_PREFS.showHeader,
      showStanzaLabel: DEFAULT_DISPLAY_PREFS.showStanzaLabel,
      showProgress: DEFAULT_DISPLAY_PREFS.showProgress,
      showWatermark: DEFAULT_DISPLAY_PREFS.showWatermark,
      showNextWhisper: DEFAULT_DISPLAY_PREFS.showNextWhisper,
      autoHideControls: DEFAULT_DISPLAY_PREFS.autoHideControls,
    });
    render();
  };
  const displayPopClose = makeBtn(svg('close'), 'Cerrar opciones de pantalla', 'Cerrar · Esc', () => setDisplayPopOpen(false), 'proj-pop-close');
  displayPopHeadRight.append(displayResetBtn, displayPopClose);
  displayPopHead.append(displayPopTitle, displayPopHeadRight);

  const displayPopScroll = document.createElement('div');
  displayPopScroll.className = 'proj-pop-scroll';

  const blankHeroBtn = document.createElement('button');
  blankHeroBtn.type = 'button';
  blankHeroBtn.className = 'proj-blank-hero';
  blankHeroBtn.setAttribute('role', 'switch');
  const blankHeroIco = document.createElement('span');
  blankHeroIco.className = 'proj-eye-ico';
  blankHeroIco.setAttribute('aria-hidden', 'true');
  const blankHeroLbl = document.createElement('span');
  const blankHeroKbd = document.createElement('kbd');
  blankHeroKbd.textContent = 'O';
  blankHeroBtn.append(blankHeroIco, blankHeroLbl, blankHeroKbd);
  let lastBlankHeroState = null;
  blankHeroBtn.onclick = (e) => {
    e?.stopPropagation?.();
    cancelTurn();
    blank = !blank;
    render();
  };

  const displaySwitchesCard = document.createElement('div');
  displaySwitchesCard.className = 'proj-switches-card';

  const DISPLAY_ROWS = [
    { key: 'showHeader', ico: 'headerIco', es: 'Título y número', en: 'Title & Number' },
    { key: 'showStanzaLabel', ico: 'stanzaIco', es: 'Etiqueta de estrofa', en: 'Verse Label' },
    { key: 'showProgress', ico: 'progressIco', es: 'Barra de progreso', en: 'Progress Bar' },
    { key: 'showWatermark', ico: 'watermarkIco', es: 'Marca de agua', en: 'Watermark' },
    { key: 'showNextWhisper', ico: 'nextIco', es: 'Vista «Siguiente»', en: 'Next Verse Preview' },
    { key: 'autoHideControls', ico: 'timerIco', es: 'Ocultar controles auto', en: 'Auto-Hide Controls' },
  ];
  const displayRowControls = {};
  DISPLAY_ROWS.forEach((item) => {
    const row = document.createElement('label');
    row.className = 'proj-switch-row';
    const left = document.createElement('span');
    left.className = 'proj-switch-left';
    const ico = document.createElement('span');
    ico.className = 'proj-switch-ico';
    ico.innerHTML = svg(item.ico);
    const lbl = document.createElement('span');
    lbl.className = 'proj-switch-lbl';
    lbl.textContent = item.es;
    left.append(ico, lbl);
    const sw = document.createElement('span');
    sw.className = 'proj-switch';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.onchange = () => {
      patchDisplayPrefs({ [item.key]: Boolean(input.checked) });
      render();
    };
    const track = document.createElement('span');
    track.className = 'proj-switch-track';
    sw.append(input, track);
    row.append(left, sw);
    displaySwitchesCard.append(row);
    displayRowControls[item.key] = { row, ico, lbl, input };
  });

  displayPopScroll.append(blankHeroBtn, displaySwitchesCard);
  displayPop.append(displayPopHead, displayPopScroll);

  // =========================================================================
  // 3. Floating Apple Keynote Dock
  // =========================================================================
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
  const textCfgBtn = makeBtn('<span class="proj-aa-glyph">Aa</span><span class="proj-aa-px">48</span>', 'Configurar texto', 'Configurar texto · T', (e) => {
    e?.stopPropagation?.();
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
    sw.setAttribute('aria-label', `Tema ${THEME_LABELS_ES[key]}`);
    sw.title = `${THEME_LABELS_ES[key]} · M`;
    sw.onclick = () => applyTheme(key, true);
    swatchBtns[key] = sw;
    themeDots.append(sw);
  });

  // Action Buttons
  const actionsGroup = document.createElement('div');
  actionsGroup.className = 'proj-group';
  const jumpBtn = makeBtn(svg('search'), 'Cambiar himno', 'Cambiar himno · G', () => openJump());
  const eyeBtn = makeBtn(`<span class="proj-eye-ico" aria-hidden="true">${svg('eye')}</span><span class="proj-eye-dot" hidden aria-hidden="true"></span>`, 'Pantalla y visibilidad', 'Pantalla · D (Shift+clic / O para ocultar letra)', (e) => {
    e?.stopPropagation?.();
    if (e && e.shiftKey) {
      cancelTurn();
      blank = !blank;
      setDisplayPopOpen(false);
      render();
      return;
    }
    setDisplayPopOpen(displayPop.hidden);
  }, 'proj-eye-btn');
  const eyeIconSlot = eyeBtn.querySelector('.proj-eye-ico');
  const eyeDotEl = eyeBtn.querySelector('.proj-eye-dot');
  let lastEyeBlankState = false;
  const fsBtn = makeBtn(svg('expand'), 'Pantalla completa', 'Pantalla completa · F / P', () => toggleFullscreen());
  const helpBtn = makeBtn(svg('help'), 'Atajos de teclado', 'Atajos · ?', (e) => {
    e?.stopPropagation?.();
    const nextOpen = shortcutsPop.hidden;
    if (nextOpen) {
      setTextPopOpen(false);
      setDisplayPopOpen(false);
    }
    shortcutsPop.hidden = !nextOpen;
    helpBtn.setAttribute('aria-pressed', String(nextOpen));
    pokeIdle();
  });
  const hideBtn = makeBtn(svg('hide'), 'Ocultar barra', 'Ocultar barra · H', () => setControls(false));
  actionsGroup.append(jumpBtn, eyeBtn, fsBtn, helpBtn, hideBtn);

  dockRow.append(navGroup, sep(), textCfgBtn, sep(), themeDots, sep(), actionsGroup);
  dock.append(nextWhisper, dockRow);
  dockWrap.append(textPop, displayPop, shortcutsPop, dock);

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

  // =========================================================================
  // State
  // =========================================================================
  let slides = [];
  let index = 0;
  let blank = false;
  let projTheme = 'obsidiana';
  let displayPrefs = loadDisplayPrefs();
  let projLeading = (() => {
    try {
      const saved = parseFloat(localStorage.getItem('ebp-proj-leading') || '');
      if (Number.isFinite(saved) && saved >= 1.12 && saved <= 1.84) return saved;
    } catch {}
    return DEFAULT_LEADING;
  })();
  let projFontId = 'serif';
  let projBold = false;
  let projCustomLayout = false;
  let projTextAlign = 'center';
  let projCenterBlock = false;
  let projAutoFit = false;
  let projLetterSpacing = 0;
  let projWordSpacing = 0;
  let projMarginOffset = 0;
  let advancedTextOpen = false;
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

  function patchDisplayPrefs(patch) {
    displayPrefs = { ...displayPrefs, ...patch };
    try { localStorage.setItem(DISPLAY_PREFS_KEY, JSON.stringify(displayPrefs)); } catch {}
    applyDisplayPrefsToDOM();
    if (!displayPrefs.autoHideControls) {
      clearTimeout(idleTimer);
      view.classList.remove('is-idle');
    } else {
      pokeIdle();
    }
  }

  function applyDisplayPrefsToDOM() {
    view.classList.toggle('hide-header', !displayPrefs.showHeader);
    view.classList.toggle('hide-stanza-label', !displayPrefs.showStanzaLabel);
    view.classList.toggle('hide-progress', !displayPrefs.showProgress);
    view.classList.toggle('hide-watermark', !displayPrefs.showWatermark);
    view.classList.toggle('is-uppercase', Boolean(displayPrefs.uppercaseLyrics));

    const en = isEn();
    displayPopTitle.textContent = en ? 'Display' : 'Pantalla';
    displayResetBtn.textContent = en ? 'Reset' : 'Restablecer';
    displayResetBtn.hidden = !(blank || hasCustomDisplayPrefs(displayPrefs));

    blankHeroBtn.setAttribute('aria-checked', String(blank));
    blankHeroBtn.classList.toggle('is-active', blank);
    if (lastBlankHeroState !== blank) {
      blankHeroIco.innerHTML = svg(blank ? 'eye' : 'eyeOff');
      lastBlankHeroState = blank;
    }
    blankHeroLbl.textContent = blank
      ? (en ? 'Show lyrics' : 'Mostrar letra')
      : (en ? 'Hide lyrics' : 'Ocultar letra');

    DISPLAY_ROWS.forEach((item) => {
      const ctrl = displayRowControls[item.key];
      if (!ctrl) return;
      const checked = Boolean(displayPrefs[item.key]);
      ctrl.input.checked = checked;
      ctrl.lbl.textContent = en ? item.en : item.es;
      ctrl.ico.classList.toggle('is-on', checked);
    });

    const eyeCustomized = hasCustomDisplayPrefs(displayPrefs);
    const eyeOpen = !displayPop.hidden;
    if (eyeIconSlot && lastEyeBlankState !== blank) {
      eyeIconSlot.innerHTML = svg(blank ? 'eyeOff' : 'eye');
      lastEyeBlankState = blank;
    }
    if (eyeDotEl) {
      eyeDotEl.hidden = !(!eyeOpen && !blank && eyeCustomized);
    }
    eyeBtn.setAttribute('aria-pressed', String(eyeOpen || blank));
    eyeBtn.setAttribute('aria-expanded', String(eyeOpen));
    eyeBtn.setAttribute('aria-label', en ? 'Display options' : 'Pantalla y visibilidad');
    eyeBtn.title = en
      ? 'Display · D (Shift+click or O to hide lyrics)'
      : 'Pantalla · D (Shift+clic u O para ocultar letra)';

    capsBtn.setAttribute('aria-checked', String(Boolean(displayPrefs.uppercaseLyrics)));
    capsBtn.classList.toggle('is-active', Boolean(displayPrefs.uppercaseLyrics));
    capsBtn.textContent = en ? 'CAPS' : 'MAYÚS';
  }

  function setTextPopOpen(open) {
    if (open) {
      displayPop.hidden = true;
      shortcutsPop.hidden = true;
      helpBtn.setAttribute('aria-pressed', 'false');
    }
    textPop.hidden = !open;
    textCfgBtn.setAttribute('aria-pressed', String(open));
    if (open) {
      const activeTile = fontTileBtns[projFontId];
      if (activeTile) {
        requestAnimationFrame(() => activeTile.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
      }
    }
    applyDisplayPrefsToDOM();
    pokeIdle();
  }

  function setDisplayPopOpen(open) {
    if (open) {
      textPop.hidden = true;
      textCfgBtn.setAttribute('aria-pressed', 'false');
      shortcutsPop.hidden = true;
      helpBtn.setAttribute('aria-pressed', 'false');
    }
    displayPop.hidden = !open;
    applyDisplayPrefsToDOM();
    pokeIdle();
  }

  function applyTheme(nextTheme, persist = false) {
    projTheme = THEMES.includes(nextTheme) ? nextTheme : 'obsidiana';
    view.dataset.projTheme = projTheme;
    const isLight = !DARK_THEMES.has(projTheme);
    view.classList.toggle('projection-light', isLight);
    THEMES.forEach((k) => {
      swatchBtns[k].setAttribute('aria-pressed', String(k === projTheme));
      themeTileBtns[k]?.setAttribute('aria-checked', String(k === projTheme));
      const lbl = themeTileBtns[k]?.querySelector('.proj-font-lbl');
      if (lbl) lbl.textContent = themeLabel(k);
    });
    if (persist) {
      try { localStorage.setItem('ebp-proj-theme', projTheme); } catch {}
    }
  }

  function fmtSignedPct(n) {
    return n > 0 ? `+${n}%` : `${n}%`;
  }

  function syncTextControlsUI() {
    const en = isEn();
    textPopTitle.textContent = en ? 'Configure Text' : 'Configurar Texto';
    ORDERED_FONTS.forEach((opt) => {
      const tile = fontTileBtns[opt.id];
      if (!tile) return;
      const on = projFontId === opt.id;
      tile.setAttribute('aria-checked', String(on));
      tile.classList.toggle('is-active', on);
      const aa = tile.querySelector('.proj-font-aa');
      if (aa) aa.style.fontWeight = projBold ? '700' : '500';
      const lbl = tile.querySelector('.proj-font-lbl');
      if (lbl) lbl.textContent = en ? opt.en : opt.es;
    });
    THEMES.forEach((k) => {
      const lbl = themeTileBtns[k]?.querySelector('.proj-font-lbl');
      if (lbl) lbl.textContent = themeLabel(k);
    });

    boldToggleBtn.setAttribute('aria-pressed', String(projBold));
    view.classList.toggle('is-bold', projBold);
    view.style.setProperty('--proj-leading', projLeading.toFixed(2));
    leadingValBtn.textContent = `${projLeading.toFixed(2)}×`;
    leadingValBtn.classList.toggle('is-modified', Math.abs(projLeading - DEFAULT_LEADING) >= 0.01);

    const effectiveAlign = projCustomLayout ? projTextAlign : 'center';
    const isBlock = projCustomLayout && projTextAlign === 'left' && projCenterBlock;
    const activeAlignKey = isBlock ? 'block' : effectiveAlign;
    [
      { key: 'center', es: 'Centrado', en: 'Center' },
      { key: 'left', es: 'Izquierda', en: 'Left' },
      { key: 'block', es: 'Bloque', en: 'Block' },
    ].forEach((opt) => {
      const b = alignBtns[opt.key];
      if (!b) return;
      b.textContent = en ? opt.en : opt.es;
      const active = activeAlignKey === opt.key;
      b.setAttribute('aria-checked', String(active));
      b.classList.toggle('is-active', active);
    });

    fitOneLineBtn.textContent = en ? '1 Line' : '1 línea';
    fitOneLineBtn.setAttribute('aria-checked', String(projAutoFit));
    fitOneLineBtn.classList.toggle('is-active', projAutoFit);

    const advLbl = advToggleBtn.querySelector('.proj-adv-lbl');
    if (advLbl) advLbl.textContent = en ? 'Spacing & Margins' : 'Espaciado y márgenes';
    const syncSlider = (ctrl, currentVal, labelText) => {
      ctrl.lbl.textContent = labelText;
      ctrl.range.setAttribute('aria-label', labelText);
      ctrl.range.value = String(currentVal);
      const pct = Math.max(0, Math.min(100, ((currentVal - ctrl.min) / (ctrl.max - ctrl.min)) * 100));
      ctrl.range.style.setProperty('--proj-pct', `${pct.toFixed(1)}%`);
      ctrl.val.textContent = fmtSignedPct(currentVal);
      ctrl.val.classList.toggle('is-modified', currentVal !== 0);
      ctrl.dec.disabled = currentVal <= ctrl.min;
      ctrl.inc.disabled = currentVal >= ctrl.max;
    };
    const effectiveLetter = projCustomLayout ? projLetterSpacing : 0;
    const effectiveWord = projCustomLayout ? projWordSpacing : 0;
    const effectiveMargin = projCustomLayout ? projMarginOffset : 0;
    syncSlider(advLetter, effectiveLetter, en ? 'Letters' : 'Letras');
    syncSlider(advWord, effectiveWord, en ? 'Words' : 'Palabras');
    syncSlider(advMargin, effectiveMargin, en ? 'Margins' : 'Márgenes');

    // Apply layout custom properties to stage
    const letterEm = projCustomLayout ? projLetterSpacing / 100 : 0;
    const wordEm = projCustomLayout ? (projWordSpacing / 100) * 0.42 : 0;
    const clampedMargin = Math.max(-10, Math.min(10, Math.round(projMarginOffset)));
    const maxW = projCustomLayout
      ? (clampedMargin <= 0
          ? Math.round(1120 + (-clampedMargin / 10) * 360)
          : Math.round(1120 - (clampedMargin / 10) * 600))
      : 1120;
    view.style.setProperty('--proj-letter-spacing', letterEm === 0 ? '0px' : `${letterEm.toFixed(4)}em`);
    view.style.setProperty('--proj-word-spacing', wordEm === 0 ? 'normal' : `${wordEm.toFixed(4)}em`);
    view.style.setProperty('--proj-align', effectiveAlign);
    view.style.setProperty('--proj-max-w', `min(90vw, ${maxW}px)`);
    text.classList.toggle('is-center-block', isBlock);
    applyDisplayPrefsToDOM();
  }

  function applyProjFont(id) {
    projFontId = id;
    const stack =
      window.EBPCustomizeReading?.getFont?.(id)?.stack ||
      ORDERED_FONTS.find((f) => f.id === id)?.stack;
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

  function applyProjAlign(mode) {
    if (mode === 'center') {
      projTextAlign = 'center';
      projCenterBlock = false;
      window.EBPApp?.setTypography?.({ textAlign: 'center', centerBlock: false });
    } else if (mode === 'left') {
      projCustomLayout = true;
      projTextAlign = 'left';
      projCenterBlock = false;
      window.EBPApp?.setTypography?.({ customLayout: true, textAlign: 'left', centerBlock: false });
    } else {
      projCustomLayout = true;
      projTextAlign = 'left';
      projCenterBlock = true;
      window.EBPApp?.setTypography?.({ customLayout: true, textAlign: 'left', centerBlock: true });
    }
    syncTextControlsUI();
    fitStage();
  }

  function toggleProjAutoFit() {
    projAutoFit = !projAutoFit;
    manualFont = null;
    window.EBPApp?.setTypography?.({ autoFitWidth: projAutoFit });
    syncTextControlsUI();
    render();
  }

  function setProjLetter(next) {
    projLetterSpacing = Math.max(-10, Math.min(20, Math.round(next)));
    if (projLetterSpacing !== 0) projCustomLayout = true;
    window.EBPApp?.setTypography?.({ customLayout: projCustomLayout, letterSpacing: projLetterSpacing });
    syncTextControlsUI();
    fitStage();
  }
  function nudgeProjLetter(delta) { setProjLetter(projLetterSpacing + delta); }

  function setProjWord(next) {
    projWordSpacing = Math.max(-20, Math.min(20, Math.round(next)));
    if (projWordSpacing !== 0) projCustomLayout = true;
    window.EBPApp?.setTypography?.({ customLayout: projCustomLayout, wordSpacing: projWordSpacing });
    syncTextControlsUI();
    fitStage();
  }
  function nudgeProjWord(delta) { setProjWord(projWordSpacing + delta); }

  function setProjMargin(next) {
    projMarginOffset = Math.max(-10, Math.min(10, Math.round(next)));
    if (projMarginOffset !== 0) projCustomLayout = true;
    window.EBPApp?.setTypography?.({ customLayout: projCustomLayout, marginOffset: projMarginOffset });
    syncTextControlsUI();
    fitStage();
  }
  function nudgeProjMargin(delta) { setProjMargin(projMarginOffset + delta); }

  function syncReaderTypography() {
    const typo = window.EBPApp?.getTypography?.();
    if (typo) {
      if (typo.fontStyle) projFontId = typo.fontStyle;
      projBold = Boolean(typo.boldText);
      projCustomLayout = Boolean(typo.customLayout);
      projTextAlign = typo.textAlign === 'left' ? 'left' : 'center';
      projCenterBlock = Boolean(typo.centerBlock);
      projAutoFit = Boolean(typo.autoFitWidth);
      projLetterSpacing = Number.isFinite(Number(typo.letterSpacing)) ? Number(typo.letterSpacing) : 0;
      projWordSpacing = Number.isFinite(Number(typo.wordSpacing)) ? Number(typo.wordSpacing) : 0;
      projMarginOffset = Number.isFinite(Number(typo.marginOffset)) ? Number(typo.marginOffset) : 0;
    }
    const resolvedStack =
      window.EBPCustomizeReading?.getFont?.(projFontId)?.stack ||
      ORDERED_FONTS.find((f) => f.id === projFontId)?.stack;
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
    if (
      view.hidden ||
      !displayPrefs.autoHideControls ||
      !jumpBackdrop.hidden ||
      !shortcutsPop.hidden ||
      !textPop.hidden ||
      !displayPop.hidden
    ) {
      return;
    }
    idleTimer = setTimeout(() => {
      if (
        view.hidden ||
        !displayPrefs.autoHideControls ||
        !jumpBackdrop.hidden ||
        !shortcutsPop.hidden ||
        !textPop.hidden ||
        !displayPop.hidden ||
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
      !(e.target instanceof Element) ||
      !e.target.isConnected ||
      e.target.closest('button,a,input,select,textarea,.proj-dock-wrap,.proj-exit,.proj-reveal')
    ) {
      return;
    }
    if (!textPop.hidden) {
      setTextPopOpen(false);
      return;
    }
    if (!displayPop.hidden) {
      setDisplayPopOpen(false);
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
      displayPop.hidden = true;
      shortcutsPop.hidden = true;
      helpBtn.setAttribute('aria-pressed', 'false');
      applyDisplayPrefsToDOM();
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
    const rawText = slides[index]?.text || '';
    const lineList = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const lines = Math.max(lineList.length, 1);
    if (manualFont !== null) {
      text.style.fontSize = `${manualFont}px`;
      fontInput.value = String(manualFont);
      if (textCfgPx) textCfgPx.textContent = String(manualFont);
      return;
    }
    const headerBonus = (displayPrefs.showHeader ? 0 : 48) + (displayPrefs.showStanzaLabel ? 0 : 28);
    const maxStageH = view.clientHeight - 175 + headerBonus;
    let sz = Math.min(68, Math.max(24, Math.round((window.innerHeight * 0.52) / Math.max(lines, 3.8))));

    if (projAutoFit && typeof window.EBPApp?.computeAutoFitPx === 'function') {
      const stageW = Math.min(
        text.clientWidth || Math.round(window.innerWidth * 0.88),
        Math.round(window.innerWidth * 0.9),
      );
      const stack =
        window.EBPCustomizeReading?.getFont?.(projFontId)?.stack ||
        ORDERED_FONTS.find((f) => f.id === projFontId)?.stack;
      const isChorus = Boolean(slides[index]?.chorus);
      const fitLines = lineList.map((ln) => ({
        text: displayPrefs.uppercaseLyrics ? ln.toUpperCase() : ln,
        chorus: isChorus,
      }));
      const byWidth = window.EBPApp.computeAutoFitPx(fitLines, stageW, {
        fontStack: stack,
        boldText: projBold,
        letterSpacing: projCustomLayout ? projLetterSpacing : 0,
        wordSpacing: projCustomLayout ? projWordSpacing : 0,
        minPx: 16,
        maxPx: 68,
        safetyPx: 20,
      });
      sz = Math.min(sz, byWidth);
    }

    text.style.fontSize = `${sz}px`;
    let guard = 0;
    while (stage.scrollHeight > maxStageH && sz > 16 && guard++ < 38) {
      sz -= 2;
      text.style.fontSize = `${sz}px`;
    }
    const rounded = String(Math.round(currentFontPx()));
    fontInput.value = rounded;
    if (textCfgPx) textCfgPx.textContent = rounded;
  }

  function render() {
    view.classList.toggle('is-blank', blank);
    applyDisplayPrefsToDOM();

    const cur = slides[index];
    const isChorus = Boolean(cur?.chorus);
    const isContinuation = index > 0;
    stage.classList.toggle('is-continuation', isContinuation);
    stage.classList.toggle('is-chorus-slide', isChorus);
    lyricsLines.textContent = cur?.text || '';
    text.classList.toggle('is-chorus', isChorus);
    metaLabel.classList.toggle('is-chorus', isChorus);
    metaLabel.textContent = isChorus
      ? (cur?.label || (isEn() ? 'CHORUS' : 'CORO'))
      : (isEn() ? `VERSE ${cur?.label || index + 1}` : `ESTROFA ${cur?.label || index + 1}`);

    numberLabel.textContent = document.querySelector('#number')?.dataset.fullLabel || document.querySelector('#number')?.textContent || '';
    titleLabel.textContent = document.querySelector('#title')?.textContent || '';
    counterPill.textContent = slides.length ? `${index + 1} / ${slides.length}` : '';

    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    prevBtn.disabled = index <= 0;
    nextBtn.disabled = index >= slides.length - 1;

    const ratio = slides.length ? (index + 1) / slides.length : 0;
    progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;

    const nextSlide = slides[index + 1];
    if (!displayPrefs.showNextWhisper || slides.length <= 1) {
      nextWhisper.hidden = true;
    } else if (nextSlide) {
      const firstLine = (nextSlide.text || '').split('\n')[0].trim();
      const tag = nextSlide.chorus
        ? (nextSlide.label || (isEn() ? 'Chorus' : 'Coro'))
        : (isEn() ? `Verse ${nextSlide.label}` : `Estrofa ${nextSlide.label}`);
      nextWhisper.innerHTML = `<strong>${isEn() ? 'Next' : 'Siguiente'}</strong><span>${tag} — ${firstLine.replace(/[<>&]/g, '')}</span>`;
      nextWhisper.hidden = false;
    } else {
      nextWhisper.innerHTML = isEn()
        ? '<strong>End</strong><span>Final verse of this hymn</span>'
        : '<strong>Fin</strong><span>Última estrofa de esta alabanza</span>';
      nextWhisper.hidden = false;
    }

    autoFontBtn.setAttribute('aria-pressed', String(manualFont === null));
    decFontBtn.disabled = manualFont !== null && manualFont <= 16;
    fitStage();
  }

  function loadSlidesFromReader() {
    slides = [...document.querySelectorAll('#lyrics .stanza')].map((s) => ({
      label: s.querySelector('h3')?.textContent?.trim() || '',
      chorus: s.classList.contains('chorus'),
      coroOrdinal: s.dataset.coroOrdinal ? Number(s.dataset.coroOrdinal) : null,
      text: s.querySelector('p')?.textContent || '',
    }));
    if (!slides.length) return false;
    tabs.replaceChildren();
    slides.forEach((s, i) => {
      const lbl = s.chorus ? (s.coroOrdinal ? `C${s.coroOrdinal}` : 'C') : s.label;
      const coroTitle = s.label || (isEn() ? 'Chorus' : 'Coro');
      const b = makeBtn(
        lbl,
        s.chorus ? `Mostrar ${coroTitle}` : `Mostrar estrofa ${s.label}`,
        s.chorus ? `${coroTitle} · C` : `Estrofa ${s.label}`,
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
    displayPop.hidden = true;
    shortcutsPop.hidden = true;
    helpBtn.setAttribute('aria-pressed', 'false');
    applyDisplayPrefsToDOM();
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
    if (loadSlidesFromReader()) {
      index = 0;
      blank = false;
      manualFont = null;
      render();
      showToast(`${document.querySelector('#number')?.dataset.fullLabel || document.querySelector('#number')?.textContent || ''} · ${document.querySelector('#title')?.textContent || ''}`);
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
    displayPrefs = loadDisplayPrefs();
    const saved = (() => { try { return localStorage.getItem('ebp-proj-theme'); } catch { return null; } })();
    const readerPaper = PAPER_MAP[document.body.dataset.paperTheme] || (document.body.classList.contains('dark') ? 'obsidiana' : 'marfil');
    applyTheme(saved && THEMES.includes(saved) ? saved : readerPaper, false);
    syncReaderTypography();
    if (!loadSlidesFromReader()) return;
    index = 0;
    blank = false;
    manualFont = null;
    advancedTextOpen = false;
    advToggleBtn.setAttribute('aria-expanded', 'false');
    advToggleBtn.querySelector('.proj-adv-chev').innerHTML = svg('hide');
    advBody.hidden = true;
    textPop.hidden = true;
    textCfgBtn.setAttribute('aria-pressed', 'false');
    displayPop.hidden = true;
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
    displayPop.hidden = true;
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
  window.addEventListener('ebp:langchange', () => {
    if (!view.hidden) {
      syncTextControlsUI();
      render();
    }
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
      } else if (!displayPop.hidden) {
        setDisplayPopOpen(false);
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
    if (['arrowright', 'arrowleft', ' ', 'c', 'f', 'p', 'g', 'm', 'h', 'o', 'b', 'd', 'u', 't', ...'123456789'].includes(key)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (key === 'h') setControls(view.classList.contains('controls-hidden'));
      else if (key === 't') setTextPopOpen(textPop.hidden);
      else if (key === 'd') setDisplayPopOpen(displayPop.hidden);
      else if (key === 'o' || key === 'b') { cancelTurn(); blank = !blank; render(); }
      else if (key === 'u') { patchDisplayPrefs({ uppercaseLyrics: !displayPrefs.uppercaseLyrics }); render(); }
      else if (key === 'f' || key === 'p') toggleFullscreen();
      else if (key === 'g') openJump();
      else if (key === 'm') applyTheme(THEMES[(THEMES.indexOf(projTheme) + 1) % THEMES.length], true);
      else if (key === 'arrowright' || key === ' ') showSlide(index + 1);
      else if (key === 'arrowleft') showSlide(index - 1);
      else if (key === 'c') {
        const chorusIndices = slides.reduce((acc, s, idx) => (s.chorus ? [...acc, idx] : acc), []);
        if (chorusIndices.length) {
          const nextIdx = chorusIndices.find((idx) => idx > index) ?? chorusIndices[0];
          showSlide(nextIdx);
        }
      } else {
        const i = slides.findIndex((s) => !s.chorus && s.label.toLowerCase() === key);
        if (i >= 0) showSlide(i);
      }
    }
  }, true);
});
