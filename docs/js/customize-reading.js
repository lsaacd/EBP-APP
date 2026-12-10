'use strict';
(() => {
  const FONTS = [
    {
      id: 'serif',
      es: 'Clásica',
      en: 'Classic',
      stack: "'Newsreader', 'New York', ui-serif, Georgia, serif",
    },
    {
      id: 'sans',
      es: 'Moderna',
      en: 'Modern',
      stack: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Host Grotesk', 'Segoe UI', sans-serif",
    },
    {
      id: 'rounded',
      es: 'Suave',
      en: 'Rounded',
      stack: "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif",
    },
    {
      id: 'avenir',
      es: 'Avenir Next',
      en: 'Avenir Next',
      stack: "'Avenir Next', 'Plus Jakarta Sans', 'Segoe UI', sans-serif",
    },
    {
      id: 'iowan',
      es: 'Iowan',
      en: 'Iowan',
      stack: "'Iowan Old Style', 'Literata', Georgia, serif",
    },
    {
      id: 'seravek',
      es: 'Seravek',
      en: 'Seravek',
      stack: "'Seravek', 'Source Sans 3', 'Segoe UI', sans-serif",
    },
    {
      id: 'charter',
      es: 'Charter',
      en: 'Charter',
      stack: "'Charter', 'Bitstream Charter', 'Lora', Georgia, serif",
    },
    {
      id: 'georgia',
      es: 'Georgia',
      en: 'Georgia',
      stack: "Georgia, 'Times New Roman', serif",
    },
    {
      id: 'palatino',
      es: 'Palatino',
      en: 'Palatino',
      stack: "'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif",
    },
  ];

  const FONT_BY_ID = new Map(FONTS.map((f) => [f.id, f]));

  const DEFAULTS = Object.freeze({
    size: 26,
    leading: 1.4,
    fontStyle: 'serif',
    boldText: false,
    customLayout: false,
    letterSpacing: 0,
    wordSpacing: 0,
    marginOffset: 0,
    textAlign: 'center',
  });

  const LIMITS = Object.freeze({
    minSize: 8,
    maxSize: 96,
    minLeading: 0.85,
    maxLeading: 2.8,
    minLetterSpacing: -10,
    maxLetterSpacing: 20,
    minWordSpacing: -20,
    maxWordSpacing: 20,
    minMarginOffset: -50,
    maxMarginOffset: 150,
  });

  const COPY = {
    es: {
      title: 'Personalizar Texto',
      sectionText: 'Texto',
      fontRow: 'Fuente',
      boldRow: 'Texto en negrita',
      sizeLabel: 'TAMAÑO DE TEXTO',
      sectionLayout: 'Accesibilidad y diseño',
      customizeRow: 'Personalizar',
      leadingLabel: 'INTERLINEADO',
      charSpacingLabel: 'ESPACIADO ENTRE CARACTERES',
      wordSpacingLabel: 'ESPACIADO ENTRE PALABRAS',
      marginsLabel: 'MÁRGENES',
      leftAlignRow: 'Alinear letra a la izquierda',
      resetBtn: 'Restablecer estilo',
      cancelAria: 'Cancelar',
      saveAria: 'Guardar estilo',
      previewModeAria: 'Alternar vista previa clara u oscura',
      resetHint: 'Clic para restablecer',
      customizeBtn: 'Personalizar',
      fallbackTitle: '¡Cuán Grande es Él!',
      fallbackLines: [
        'Señor, mi Dios, al contemplar los cielos,',
        'El firmamento y las estrellas mil;',
        'Al oír tu voz en los potentes truenos',
        'Y ver brillar al sol en su cenit.',
      ],
    },
    en: {
      title: 'Customize Text',
      sectionText: 'Text',
      fontRow: 'Font',
      boldRow: 'Bold Text',
      sizeLabel: 'FONT SIZE',
      sectionLayout: 'Accessibility & Layout Options',
      customizeRow: 'Customize',
      leadingLabel: 'LINE SPACING',
      charSpacingLabel: 'CHARACTER SPACING',
      wordSpacingLabel: 'WORD SPACING',
      marginsLabel: 'MARGINS',
      leftAlignRow: 'Left-Align Lyrics',
      resetBtn: 'Reset Style',
      cancelAria: 'Cancel',
      saveAria: 'Save style',
      previewModeAria: 'Toggle light or dark preview',
      resetHint: 'Click to reset',
      customizeBtn: 'Customize',
      fallbackTitle: 'How Great Thou Art!',
      fallbackLines: [
        'O Lord my God, when I in awesome wonder',
        'Consider all the worlds Thy hands have made,',
        'I see the stars, I hear the rolling thunder,',
        'Thy power throughout the universe displayed.',
      ],
    },
  };

  function getLang() {
    return document.documentElement.lang === 'en' ? 'en' : 'es';
  }

  function getCopy() {
    return COPY[getLang()];
  }

  function getFont(id) {
    return FONT_BY_ID.get(id) || FONTS[0];
  }

  function getFontName(id, lang) {
    const f = getFont(id);
    return (lang || getLang()) === 'en' ? f.en : f.es;
  }

  function isValidFont(id) {
    return FONT_BY_ID.has(id);
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function formatSignedPct(n) {
    return n > 0 ? `+${n}%` : `${n}%`;
  }

  function extractPreviewSample() {
    const c = getCopy();
    const hymn = window.EBPApp?.getCurrentHymn?.();
    if (!hymn || !hymn.lyrics) {
      return { title: c.fallbackTitle, lines: c.fallbackLines };
    }
    const coro = /^((?:\d+\s*(?:er|do|ro|to|ndo|er\.|do\.|ro\.|to\.)?\s*)?coro)[:\s]*/i;
    const blocks = String(hymn.lyrics).split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
    const firstStanza = (blocks[0] || '').replace(coro, '').trim();
    const lines = firstStanza
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4);
    return {
      title: hymn.title || c.fallbackTitle,
      lines: lines.length ? lines : c.fallbackLines,
    };
  }

  let dialog = null;
  let draft = { ...DEFAULTS };
  let fontGridOpen = false;
  let previewDarkOverride = null;
  let rulerDrag = null;

  const SUN_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MOON_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  const CLOSE_SVG =
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const CHECK_SVG =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  const CHEV_SVG =
    '<svg class="cr-chev" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';

  function buildRulerTicksHtml() {
    const steps = Math.round((LIMITS.maxLeading - LIMITS.minLeading) / 0.05);
    const items = [];
    for (let i = 0; i <= steps; i++) {
      const val = LIMITS.minLeading + i * 0.05;
      const isMajor = Math.abs(Math.round(val * 4) - val * 4) < 0.01;
      items.push(`<span class="cr-tick${isMajor ? ' is-major' : ''}" data-tick-idx="${i}"></span>`);
    }
    return items.join('');
  }

  function ensureDialog() {
    if (dialog) return dialog;
    const d = document.createElement('dialog');
    d.id = 'customize-reading-dialog';
    d.className = 'cr-dialog';
    d.setAttribute('aria-labelledby', 'cr-title');
    d.innerHTML = `
      <div class="cr-shell">
        <div class="cr-preview-stage" id="cr-preview-stage">
          <div class="cr-topbar">
            <button type="button" class="cr-circle-btn cr-close-btn" id="cr-cancel">${CLOSE_SVG}</button>
            <h2 class="cr-title" id="cr-title">Personalizar Texto</h2>
            <div class="cr-topbar-right">
              <button type="button" class="cr-circle-btn cr-mode-btn" id="cr-preview-mode">${MOON_SVG}</button>
              <button type="button" class="cr-circle-btn cr-save-btn" id="cr-save">${CHECK_SVG}</button>
            </div>
          </div>
          <div class="cr-preview-canvas" id="cr-preview-canvas">
            <h3 class="cr-preview-hymn-title" id="cr-preview-title"></h3>
            <p class="cr-preview-verse-num">1</p>
            <div class="cr-preview-lines" id="cr-preview-lines"></div>
            <div class="cr-preview-fade" aria-hidden="true"></div>
          </div>
        </div>

        <div class="cr-body">
          <p class="cr-section-hdr" id="cr-sec-text">Texto</p>
          <div class="cr-card">
            <button type="button" class="cr-row cr-row-btn" id="cr-font-toggle" aria-expanded="false">
              <span class="cr-row-left">
                <span class="cr-glyph-badge" id="cr-aa-badge">Aa</span>
                <span class="cr-row-label" id="cr-lbl-font">Fuente</span>
              </span>
              <span class="cr-row-right">
                <span class="cr-row-detail" id="cr-font-detail">Clásica</span>
                ${CHEV_SVG}
              </span>
            </button>

            <div class="cr-font-grid-wrap" id="cr-font-grid-wrap" hidden>
              <div class="cr-full-div"></div>
              <div class="cr-font-grid" id="cr-font-grid" role="radiogroup" aria-label="Fuente"></div>
            </div>

            <div class="cr-inset-div"></div>

            <div class="cr-row">
              <span class="cr-row-left">
                <span class="cr-glyph-badge cr-glyph-bold">B</span>
                <label class="cr-row-label" for="cr-bold-switch" id="cr-lbl-bold">Texto en negrita</label>
              </span>
              <label class="cr-switch">
                <input type="checkbox" id="cr-bold-switch">
                <span class="cr-switch-track"></span>
              </label>
            </div>

            <div class="cr-inset-div"></div>

            <div class="cr-slider-block">
              <div class="cr-slider-head">
                <span class="cr-eyebrow" id="cr-lbl-size">TAMAÑO DE TEXTO</span>
                <button type="button" class="cr-val-pill" id="cr-val-size">26 px</button>
              </div>
              <div class="cr-slider-row">
                <button type="button" class="cr-step-btn" id="cr-size-dec" aria-label="Reducir tamaño">A</button>
                <input type="range" class="cr-range" id="cr-range-size" min="${LIMITS.minSize}" max="${LIMITS.maxSize}" step="1">
                <button type="button" class="cr-step-btn is-lg" id="cr-size-inc" aria-label="Aumentar tamaño">A</button>
              </div>
            </div>
          </div>

          <p class="cr-section-hdr cr-section-sp" id="cr-sec-layout">Accesibilidad y diseño</p>
          <div class="cr-card">
            <div class="cr-row">
              <span class="cr-row-left">
                <label class="cr-row-label" for="cr-custom-switch" id="cr-lbl-customize">Personalizar</label>
              </span>
              <label class="cr-switch">
                <input type="checkbox" id="cr-custom-switch">
                <span class="cr-switch-track"></span>
              </label>
            </div>

            <div class="cr-custom-panel" id="cr-custom-panel" hidden>
              <div class="cr-full-div"></div>

              <div class="cr-slider-block">
                <div class="cr-slider-head">
                  <span class="cr-eyebrow" id="cr-lbl-leading">INTERLINEADO</span>
                  <button type="button" class="cr-val-pill" id="cr-val-leading">1.40×</button>
                </div>
                <div class="cr-ruler-row">
                  <button type="button" class="cr-step-btn" id="cr-leading-dec" aria-label="Reducir interlineado">−</button>
                  <div class="cr-ruler" id="cr-ruler" role="slider" tabindex="0" aria-valuemin="${LIMITS.minLeading}" aria-valuemax="${LIMITS.maxLeading}" aria-valuenow="1.40" aria-label="Interlineado">
                    <div class="cr-ruler-track" id="cr-ruler-track">${buildRulerTicksHtml()}</div>
                    <span class="cr-ruler-needle" aria-hidden="true"></span>
                  </div>
                  <button type="button" class="cr-step-btn" id="cr-leading-inc" aria-label="Aumentar interlineado">+</button>
                </div>
              </div>

              <div class="cr-full-div"></div>

              <div class="cr-slider-block">
                <div class="cr-slider-head">
                  <span class="cr-eyebrow" id="cr-lbl-char">ESPACIADO ENTRE CARACTERES</span>
                  <button type="button" class="cr-val-pill" id="cr-val-char">0%</button>
                </div>
                <div class="cr-slider-row">
                  <button type="button" class="cr-step-btn" id="cr-char-dec" aria-label="Reducir espaciado entre caracteres">−</button>
                  <input type="range" class="cr-range" id="cr-range-char" min="${LIMITS.minLetterSpacing}" max="${LIMITS.maxLetterSpacing}" step="1">
                  <button type="button" class="cr-step-btn" id="cr-char-inc" aria-label="Aumentar espaciado entre caracteres">+</button>
                </div>
              </div>

              <div class="cr-full-div"></div>

              <div class="cr-slider-block">
                <div class="cr-slider-head">
                  <span class="cr-eyebrow" id="cr-lbl-word">ESPACIADO ENTRE PALABRAS</span>
                  <button type="button" class="cr-val-pill" id="cr-val-word">0%</button>
                </div>
                <div class="cr-slider-row">
                  <button type="button" class="cr-step-btn" id="cr-word-dec" aria-label="Reducir espaciado entre palabras">−</button>
                  <input type="range" class="cr-range" id="cr-range-word" min="${LIMITS.minWordSpacing}" max="${LIMITS.maxWordSpacing}" step="1">
                  <button type="button" class="cr-step-btn" id="cr-word-inc" aria-label="Aumentar espaciado entre palabras">+</button>
                </div>
              </div>

              <div class="cr-full-div"></div>

              <div class="cr-slider-block">
                <div class="cr-slider-head">
                  <span class="cr-eyebrow" id="cr-lbl-margins">MÁRGENES</span>
                  <button type="button" class="cr-val-pill" id="cr-val-margins">0%</button>
                </div>
                <div class="cr-slider-row">
                  <button type="button" class="cr-step-btn" id="cr-margin-dec" aria-label="Reducir márgenes">−</button>
                  <input type="range" class="cr-range" id="cr-range-margins" min="${LIMITS.minMarginOffset}" max="${LIMITS.maxMarginOffset}" step="5">
                  <button type="button" class="cr-step-btn" id="cr-margin-inc" aria-label="Aumentar márgenes">+</button>
                </div>
              </div>

              <div class="cr-full-div"></div>

              <div class="cr-row">
                <span class="cr-row-left">
                  <label class="cr-row-label" for="cr-align-switch" id="cr-lbl-align">Alinear letra a la izquierda</label>
                </span>
                <label class="cr-switch">
                  <input type="checkbox" id="cr-align-switch">
                  <span class="cr-switch-track"></span>
                </label>
              </div>
            </div>
          </div>

          <button type="button" class="cr-reset-pill" id="cr-reset">Restablecer estilo</button>
        </div>
      </div>
    `;

    // Build 3×3 squircle Aa font tiles
    const grid = d.querySelector('#cr-font-grid');
    FONTS.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cr-font-tile';
      btn.dataset.fontId = f.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.innerHTML = `<span class="cr-tile-aa" style="font-family:${f.stack}">Aa</span><span class="cr-tile-name">${f.es}</span>`;
      btn.addEventListener('click', () => {
        draft.fontStyle = f.id;
        renderDialog();
      });
      grid.appendChild(btn);
    });

    // Backdrop click cancels
    d.addEventListener('click', (e) => {
      if (e.target === d) closeDialog(false);
    });
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeDialog(false);
    });

    d.querySelector('#cr-cancel').addEventListener('click', () => closeDialog(false));
    d.querySelector('#cr-save').addEventListener('click', () => {
      window.EBPApp?.setTypography?.({ ...draft });
      closeDialog(true);
    });
    d.querySelector('#cr-preview-mode').addEventListener('click', () => {
      const effectiveDark = previewDarkOverride ?? document.body.classList.contains('dark');
      previewDarkOverride = !effectiveDark;
      renderDialog();
    });

    d.querySelector('#cr-font-toggle').addEventListener('click', () => {
      fontGridOpen = !fontGridOpen;
      renderDialog();
    });

    d.querySelector('#cr-bold-switch').addEventListener('change', (e) => {
      draft.boldText = Boolean(e.target.checked);
      renderDialog();
    });

    d.querySelector('#cr-custom-switch').addEventListener('change', (e) => {
      draft.customLayout = Boolean(e.target.checked);
      renderDialog();
    });

    d.querySelector('#cr-align-switch').addEventListener('change', (e) => {
      draft.textAlign = e.target.checked ? 'left' : 'center';
      renderDialog();
    });

    // Font size controls
    d.querySelector('#cr-range-size').addEventListener('input', (e) => {
      draft.size = clamp(Math.round(Number(e.target.value)), LIMITS.minSize, LIMITS.maxSize);
      renderDialog();
    });
    d.querySelector('#cr-size-dec').addEventListener('click', () => {
      draft.size = clamp(draft.size - 1, LIMITS.minSize, LIMITS.maxSize);
      renderDialog();
    });
    d.querySelector('#cr-size-inc').addEventListener('click', () => {
      draft.size = clamp(draft.size + 1, LIMITS.minSize, LIMITS.maxSize);
      renderDialog();
    });
    d.querySelector('#cr-val-size').addEventListener('click', () => {
      draft.size = DEFAULTS.size;
      renderDialog();
    });

    // Leading tactile ruler + nudges
    const setDraftLeading = (v) => {
      const snapped = Math.round(v * 20) / 20;
      draft.leading = clamp(snapped, LIMITS.minLeading, LIMITS.maxLeading);
      renderDialog();
    };
    d.querySelector('#cr-leading-dec').addEventListener('click', () => setDraftLeading(draft.leading - 0.05));
    d.querySelector('#cr-leading-inc').addEventListener('click', () => setDraftLeading(draft.leading + 0.05));
    d.querySelector('#cr-val-leading').addEventListener('click', () => setDraftLeading(DEFAULTS.leading));

    const ruler = d.querySelector('#cr-ruler');
    const PX_PER_STEP = 11;
    ruler.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      rulerDrag = { id: e.pointerId, startX: e.clientX, startVal: draft.leading };
      ruler.setPointerCapture(e.pointerId);
      ruler.classList.add('is-dragging');
    });
    ruler.addEventListener('pointermove', (e) => {
      if (!rulerDrag || e.pointerId !== rulerDrag.id) return;
      const dx = e.clientX - rulerDrag.startX;
      const deltaSteps = -dx / PX_PER_STEP;
      setDraftLeading(rulerDrag.startVal + deltaSteps * 0.05);
    });
    const endRulerDrag = () => {
      rulerDrag = null;
      ruler.classList.remove('is-dragging');
    };
    ruler.addEventListener('pointerup', endRulerDrag);
    ruler.addEventListener('pointercancel', endRulerDrag);
    ruler.addEventListener('lostpointercapture', endRulerDrag);
    ruler.addEventListener('wheel', (e) => {
      e.preventDefault();
      const dir = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      setDraftLeading(draft.leading + (dir > 0 ? 0.05 : -0.05));
    }, { passive: false });
    ruler.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        setDraftLeading(draft.leading - 0.05);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        setDraftLeading(draft.leading + 0.05);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setDraftLeading(LIMITS.minLeading);
      } else if (e.key === 'End') {
        e.preventDefault();
        setDraftLeading(LIMITS.maxLeading);
      }
    });

    // Character spacing controls
    d.querySelector('#cr-range-char').addEventListener('input', (e) => {
      draft.letterSpacing = clamp(Math.round(Number(e.target.value)), LIMITS.minLetterSpacing, LIMITS.maxLetterSpacing);
      renderDialog();
    });
    d.querySelector('#cr-char-dec').addEventListener('click', () => {
      draft.letterSpacing = clamp(draft.letterSpacing - 1, LIMITS.minLetterSpacing, LIMITS.maxLetterSpacing);
      renderDialog();
    });
    d.querySelector('#cr-char-inc').addEventListener('click', () => {
      draft.letterSpacing = clamp(draft.letterSpacing + 1, LIMITS.minLetterSpacing, LIMITS.maxLetterSpacing);
      renderDialog();
    });
    d.querySelector('#cr-val-char').addEventListener('click', () => {
      draft.letterSpacing = DEFAULTS.letterSpacing;
      renderDialog();
    });

    // Word spacing controls
    d.querySelector('#cr-range-word').addEventListener('input', (e) => {
      draft.wordSpacing = clamp(Math.round(Number(e.target.value)), LIMITS.minWordSpacing, LIMITS.maxWordSpacing);
      renderDialog();
    });
    d.querySelector('#cr-word-dec').addEventListener('click', () => {
      draft.wordSpacing = clamp(draft.wordSpacing - 2, LIMITS.minWordSpacing, LIMITS.maxWordSpacing);
      renderDialog();
    });
    d.querySelector('#cr-word-inc').addEventListener('click', () => {
      draft.wordSpacing = clamp(draft.wordSpacing + 2, LIMITS.minWordSpacing, LIMITS.maxWordSpacing);
      renderDialog();
    });
    d.querySelector('#cr-val-word').addEventListener('click', () => {
      draft.wordSpacing = DEFAULTS.wordSpacing;
      renderDialog();
    });

    // Margin offset controls
    d.querySelector('#cr-range-margins').addEventListener('input', (e) => {
      draft.marginOffset = clamp(Math.round(Number(e.target.value)), LIMITS.minMarginOffset, LIMITS.maxMarginOffset);
      renderDialog();
    });
    d.querySelector('#cr-margin-dec').addEventListener('click', () => {
      draft.marginOffset = clamp(draft.marginOffset - 5, LIMITS.minMarginOffset, LIMITS.maxMarginOffset);
      renderDialog();
    });
    d.querySelector('#cr-margin-inc').addEventListener('click', () => {
      draft.marginOffset = clamp(draft.marginOffset + 5, LIMITS.minMarginOffset, LIMITS.maxMarginOffset);
      renderDialog();
    });
    d.querySelector('#cr-val-margins').addEventListener('click', () => {
      draft.marginOffset = DEFAULTS.marginOffset;
      renderDialog();
    });

    // Reset draft
    d.querySelector('#cr-reset').addEventListener('click', () => {
      draft = { ...DEFAULTS };
      renderDialog();
    });

    document.body.appendChild(d);
    dialog = d;
    return d;
  }

  function isDefaultDraft() {
    return (
      draft.size === DEFAULTS.size &&
      Math.abs(draft.leading - DEFAULTS.leading) < 0.01 &&
      draft.fontStyle === DEFAULTS.fontStyle &&
      draft.boldText === DEFAULTS.boldText &&
      draft.customLayout === DEFAULTS.customLayout &&
      draft.letterSpacing === DEFAULTS.letterSpacing &&
      draft.wordSpacing === DEFAULTS.wordSpacing &&
      draft.marginOffset === DEFAULTS.marginOffset &&
      draft.textAlign === DEFAULTS.textAlign
    );
  }

  function setRangeFill(input, value, min, max) {
    input.value = String(value);
    const pct = ((value - min) / (max - min)) * 100;
    input.style.setProperty('--cr-pct', `${clamp(pct, 0, 100)}%`);
  }

  function renderDialog() {
    if (!dialog) return;
    const lang = getLang();
    const c = COPY[lang];
    const fontObj = getFont(draft.fontStyle);
    const previewDark = previewDarkOverride ?? document.body.classList.contains('dark');

    // Localized copy
    dialog.querySelector('#cr-title').textContent = c.title;
    dialog.querySelector('#cr-sec-text').textContent = c.sectionText;
    dialog.querySelector('#cr-lbl-font').textContent = c.fontRow;
    dialog.querySelector('#cr-lbl-bold').textContent = c.boldRow;
    dialog.querySelector('#cr-lbl-size').textContent = c.sizeLabel;
    dialog.querySelector('#cr-sec-layout').textContent = c.sectionLayout;
    dialog.querySelector('#cr-lbl-customize').textContent = c.customizeRow;
    dialog.querySelector('#cr-lbl-leading').textContent = c.leadingLabel;
    dialog.querySelector('#cr-lbl-char').textContent = c.charSpacingLabel;
    dialog.querySelector('#cr-lbl-word').textContent = c.wordSpacingLabel;
    dialog.querySelector('#cr-lbl-margins').textContent = c.marginsLabel;
    dialog.querySelector('#cr-lbl-align').textContent = c.leftAlignRow;
    dialog.querySelector('#cr-reset').textContent = c.resetBtn;
    dialog.querySelector('#cr-cancel').setAttribute('aria-label', c.cancelAria);
    dialog.querySelector('#cr-save').setAttribute('aria-label', c.saveAria);
    const modeBtn = dialog.querySelector('#cr-preview-mode');
    modeBtn.setAttribute('aria-label', c.previewModeAria);
    modeBtn.innerHTML = previewDark ? SUN_SVG : MOON_SVG;

    // Preview stage theme
    const stage = dialog.querySelector('#cr-preview-stage');
    stage.classList.toggle('is-preview-dark', previewDark);
    stage.classList.toggle('is-preview-light', !previewDark);

    // Live hymn preview metrics
    const sample = extractPreviewSample();
    const previewTitleEl = dialog.querySelector('#cr-preview-title');
    const previewLinesEl = dialog.querySelector('#cr-preview-lines');
    const previewCanvas = dialog.querySelector('#cr-preview-canvas');

    const previewPx = clamp(Math.round(draft.size * 0.72), 13, 34);
    const activeLeading = draft.customLayout ? draft.leading : DEFAULTS.leading;
    const activeLetterEm = draft.customLayout ? (draft.letterSpacing / 100) : 0;
    const activeWordEm = draft.customLayout ? ((draft.wordSpacing / 100) * 0.42) : 0;
    const activePadH = draft.customLayout
      ? draft.marginOffset <= 0
        ? clamp(Math.round(28 + draft.marginOffset * 0.36), 10, 28)
        : clamp(Math.round(28 + draft.marginOffset * 0.64), 28, 124)
      : 28;
    const activeAlign = draft.customLayout ? draft.textAlign : 'center';

    previewCanvas.style.paddingLeft = `${activePadH}px`;
    previewCanvas.style.paddingRight = `${activePadH}px`;

    previewTitleEl.textContent = sample.title;
    previewTitleEl.style.fontFamily = fontObj.stack;
    previewTitleEl.style.fontSize = `${clamp(Math.round(previewPx * 1.12), 17, 26)}px`;
    previewTitleEl.style.fontWeight = draft.boldText ? '800' : '700';
    previewTitleEl.style.letterSpacing = `${activeLetterEm}em`;

    previewLinesEl.style.fontFamily = fontObj.stack;
    previewLinesEl.style.fontSize = `${previewPx}px`;
    previewLinesEl.style.fontWeight = draft.boldText ? '600' : '400';
    previewLinesEl.style.lineHeight = activeLeading.toFixed(2);
    previewLinesEl.style.letterSpacing = `${activeLetterEm}em`;
    previewLinesEl.style.wordSpacing = activeWordEm === 0 ? 'normal' : `${activeWordEm.toFixed(3)}em`;
    previewLinesEl.style.textAlign = activeAlign;
    previewLinesEl.textContent = sample.lines.join('\n');

    // Font row & 3×3 squircle grid
    const aaBadge = dialog.querySelector('#cr-aa-badge');
    aaBadge.style.fontFamily = fontObj.stack;
    aaBadge.style.fontWeight = draft.boldText ? '700' : '500';
    dialog.querySelector('#cr-font-detail').textContent = getFontName(draft.fontStyle, lang);

    const fontToggle = dialog.querySelector('#cr-font-toggle');
    fontToggle.setAttribute('aria-expanded', String(fontGridOpen));
    fontToggle.classList.toggle('is-open', fontGridOpen);
    dialog.querySelector('#cr-font-grid-wrap').hidden = !fontGridOpen;

    dialog.querySelectorAll('.cr-font-tile').forEach((tile) => {
      const fId = tile.dataset.fontId;
      const selected = fId === draft.fontStyle;
      tile.classList.toggle('is-selected', selected);
      tile.setAttribute('aria-checked', String(selected));
      const aa = tile.querySelector('.cr-tile-aa');
      if (aa) aa.style.fontWeight = draft.boldText ? '700' : '400';
      const nameEl = tile.querySelector('.cr-tile-name');
      if (nameEl) nameEl.textContent = getFontName(fId, lang);
    });

    // Switches
    dialog.querySelector('#cr-bold-switch').checked = draft.boldText;
    dialog.querySelector('#cr-custom-switch').checked = draft.customLayout;
    dialog.querySelector('#cr-align-switch').checked = draft.textAlign === 'left';
    dialog.querySelector('#cr-custom-panel').hidden = !draft.customLayout;

    // Sliders & resettable value pills
    setRangeFill(dialog.querySelector('#cr-range-size'), draft.size, LIMITS.minSize, LIMITS.maxSize);
    const valSize = dialog.querySelector('#cr-val-size');
    valSize.textContent = `${draft.size} px`;
    valSize.title = c.resetHint;
    valSize.classList.toggle('is-modified', draft.size !== DEFAULTS.size);
    dialog.querySelector('#cr-size-dec').disabled = draft.size <= LIMITS.minSize;
    dialog.querySelector('#cr-size-inc').disabled = draft.size >= LIMITS.maxSize;

    // Tactile Leading Ruler position
    const valLeading = dialog.querySelector('#cr-val-leading');
    valLeading.textContent = `${draft.leading.toFixed(2)}×`;
    valLeading.title = c.resetHint;
    valLeading.classList.toggle('is-modified', Math.abs(draft.leading - DEFAULTS.leading) >= 0.01);
    dialog.querySelector('#cr-leading-dec').disabled = draft.leading <= LIMITS.minLeading + 0.001;
    dialog.querySelector('#cr-leading-inc').disabled = draft.leading >= LIMITS.maxLeading - 0.001;

    const ruler = dialog.querySelector('#cr-ruler');
    const rulerTrack = dialog.querySelector('#cr-ruler-track');
    const stepIdx = Math.round((draft.leading - LIMITS.minLeading) / 0.05);
    const PX_PER_STEP = 11;
    rulerTrack.style.transform = `translateX(${-stepIdx * PX_PER_STEP}px)`;
    ruler.setAttribute('aria-valuenow', draft.leading.toFixed(2));
    ruler.setAttribute('aria-valuetext', `${draft.leading.toFixed(2)}×`);

    // Char spacing
    setRangeFill(
      dialog.querySelector('#cr-range-char'),
      draft.letterSpacing,
      LIMITS.minLetterSpacing,
      LIMITS.maxLetterSpacing,
    );
    const valChar = dialog.querySelector('#cr-val-char');
    valChar.textContent = formatSignedPct(draft.letterSpacing);
    valChar.title = c.resetHint;
    valChar.classList.toggle('is-modified', draft.letterSpacing !== DEFAULTS.letterSpacing);
    dialog.querySelector('#cr-char-dec').disabled = draft.letterSpacing <= LIMITS.minLetterSpacing;
    dialog.querySelector('#cr-char-inc').disabled = draft.letterSpacing >= LIMITS.maxLetterSpacing;

    // Word spacing
    setRangeFill(
      dialog.querySelector('#cr-range-word'),
      draft.wordSpacing,
      LIMITS.minWordSpacing,
      LIMITS.maxWordSpacing,
    );
    const valWord = dialog.querySelector('#cr-val-word');
    valWord.textContent = formatSignedPct(draft.wordSpacing);
    valWord.title = c.resetHint;
    valWord.classList.toggle('is-modified', draft.wordSpacing !== DEFAULTS.wordSpacing);
    dialog.querySelector('#cr-word-dec').disabled = draft.wordSpacing <= LIMITS.minWordSpacing;
    dialog.querySelector('#cr-word-inc').disabled = draft.wordSpacing >= LIMITS.maxWordSpacing;

    // Margins
    setRangeFill(
      dialog.querySelector('#cr-range-margins'),
      draft.marginOffset,
      LIMITS.minMarginOffset,
      LIMITS.maxMarginOffset,
    );
    const valMargins = dialog.querySelector('#cr-val-margins');
    valMargins.textContent = formatSignedPct(draft.marginOffset);
    valMargins.title = c.resetHint;
    valMargins.classList.toggle('is-modified', draft.marginOffset !== DEFAULTS.marginOffset);
    dialog.querySelector('#cr-margin-dec').disabled = draft.marginOffset <= LIMITS.minMarginOffset;
    dialog.querySelector('#cr-margin-inc').disabled = draft.marginOffset >= LIMITS.maxMarginOffset;

    // Reset pill
    const resetBtn = dialog.querySelector('#cr-reset');
    resetBtn.disabled = isDefaultDraft();
  }

  function openDialog() {
    const d = ensureDialog();
    const current = window.EBPApp?.getTypography?.() || DEFAULTS;
    draft = {
      size: clamp(Number(current.size ?? DEFAULTS.size), LIMITS.minSize, LIMITS.maxSize),
      leading: clamp(Number(current.leading ?? DEFAULTS.leading), LIMITS.minLeading, LIMITS.maxLeading),
      fontStyle: isValidFont(current.fontStyle) ? current.fontStyle : DEFAULTS.fontStyle,
      boldText: Boolean(current.boldText),
      customLayout: Boolean(current.customLayout),
      letterSpacing: clamp(Number(current.letterSpacing ?? 0), LIMITS.minLetterSpacing, LIMITS.maxLetterSpacing),
      wordSpacing: clamp(Number(current.wordSpacing ?? 0), LIMITS.minWordSpacing, LIMITS.maxWordSpacing),
      marginOffset: clamp(Number(current.marginOffset ?? 0), LIMITS.minMarginOffset, LIMITS.maxMarginOffset),
      textAlign: current.textAlign === 'left' ? 'left' : 'center',
    };
    previewDarkOverride = null;
    fontGridOpen = false;
    renderDialog();
    if (!d.open) d.showModal();
  }

  function closeDialog() {
    if (dialog && dialog.open) dialog.close();
    previewDarkOverride = null;
    fontGridOpen = false;
  }

  window.addEventListener('ebp:langchange', () => {
    if (dialog && dialog.open) renderDialog();
  });

  window.EBPCustomizeReading = {
    FONTS,
    DEFAULTS,
    LIMITS,
    getFont,
    getFontName,
    isValidFont,
    open: openDialog,
    close: closeDialog,
  };
})();
