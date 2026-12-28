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
      id: 'cormorant',
      es: 'Cormorant',
      en: 'Cormorant',
      stack: "'Cormorant Garamond', Georgia, serif",
    },
    {
      id: 'playfair',
      es: 'Playfair',
      en: 'Playfair',
      stack: "'Playfair Display', Georgia, serif",
    },
    {
      id: 'atkinson',
      es: 'Accesible',
      en: 'Legible',
      stack: "'Atkinson Hyperlegible', -apple-system, 'Segoe UI', sans-serif",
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

  const PAPER_THEMES = [
    {
      id: 'ivory',
      dark: false,
      es: 'Marfil',
      en: 'Ivory',
      bg: '#fcf9f2',
      ink: '#171211',
      title: '#6e1619',
      muted: 'rgba(23, 18, 17, 0.54)',
      chorus: '#6e1619',
      swatch: '#fcf9f2',
      swatchBorder: 'rgba(23, 18, 17, 0.16)',
    },
    {
      id: 'sepia',
      dark: false,
      es: 'Sepia',
      en: 'Sepia',
      bg: '#f4ead5',
      ink: '#2b2016',
      title: '#6e1619',
      muted: 'rgba(43, 32, 22, 0.58)',
      chorus: '#6e1619',
      swatch: '#efe0c1',
      swatchBorder: 'rgba(92, 65, 36, 0.25)',
    },
    {
      id: 'slate',
      dark: true,
      es: 'Pizarra',
      en: 'Slate',
      bg: '#1b1d21',
      ink: '#f4f1ea',
      title: '#fcf9f2',
      muted: 'rgba(244, 241, 234, 0.58)',
      chorus: '#fcf9f2',
      swatch: '#262a31',
      swatchBorder: 'rgba(255, 255, 255, 0.2)',
    },
    {
      id: 'obsidian',
      dark: true,
      es: 'Obsidiana',
      en: 'Obsidian',
      bg: '#0b0a0a',
      ink: '#fcf9f2',
      title: '#fcf9f2',
      muted: 'rgba(252, 249, 242, 0.54)',
      chorus: '#fcf9f2',
      swatch: '#0b0a0a',
      swatchBorder: 'rgba(255, 255, 255, 0.22)',
    },
  ];

  const FONT_BY_ID = new Map(FONTS.map((f) => [f.id, f]));
  const THEME_BY_ID = new Map(PAPER_THEMES.map((th) => [th.id, th]));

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
    autoFitWidth: false,
    centerBlock: false,
    verseNumberStyle: 'top',
    chorusStyle: 'match',
    repeatMarkStyle: 'slash-colon',
    paperTheme: 'ivory',
  });

  const REPEAT_MARK_SYMBOLS = Object.freeze({
    'slash-colon': '/:/',
    slashes: '//',
    colons: '::',
  });

  const REPEAT_TOKEN_RE =
    /https?:\/\/|\b(?:coro|chorus)[ \t]*:|\/{3,}|:{3,}|\/:\/|\/\/:|:[ \t]?\/\/|\/\/|::|\/:|:[ \t]?\//gi;
  const PRESERVE_TOKEN_RE = /^(?:https?:\/\/|\/{3,}|:{3,}|(?:coro|chorus)[ \t]*:)$/i;

  function isValidRepeatMarkStyle(val) {
    return val === 'slash-colon' || val === 'slashes' || val === 'colons';
  }

  function formatRepeatMarks(text, style = DEFAULTS.repeatMarkStyle) {
    if (!text) return text;
    const sym = REPEAT_MARK_SYMBOLS[style] || REPEAT_MARK_SYMBOLS[DEFAULTS.repeatMarkStyle];
    return String(text).replace(REPEAT_TOKEN_RE, (tok) =>
      PRESERVE_TOKEN_RE.test(tok) ? tok : sym,
    );
  }

  const CORO_RE =
    /^((?:(?:\d+\s*(?:[º°ª]|er|do|ro|to|ndo|st|nd|rd|th)?\.?\s*|(?:primer[oa]?|segund[oa]|tercer[oa]?|first|second|third)\s+))?(?:coro|chorus)(?:\s*:?\s*\(\d+\)|\s+\d+)?)(?=\s*[:\n]|\s+$|$|\s+)(?:\s*:)?[ \t]*(?:\r?\n)?/i;

  function extractChorusOrdinal(rawLabel) {
    if (!rawLabel) return null;
    const s = String(rawLabel).trim();
    const numMatch = s.match(/(\d+)/);
    if (numMatch) {
      const n = parseInt(numMatch[1], 10);
      if (n >= 1 && n <= 9) return n;
    }
    if (/^(?:primer[oa]?|first)\b/i.test(s)) return 1;
    if (/^(?:segund[oa]|second)\b/i.test(s)) return 2;
    if (/^(?:tercer[oa]?|third)\b/i.test(s)) return 3;
    return null;
  }

  function formatChorusLabel(rawLabel, hymnLang, fallbackOrdinal) {
    const lang = hymnLang || (rawLabel && /\bchorus\b/i.test(rawLabel) ? 'en' : 'es');
    const ord = extractChorusOrdinal(rawLabel) ?? fallbackOrdinal ?? null;
    if (lang === 'en') {
      if (!ord) return 'CHORUS';
      const suf = ord === 1 ? 'ST' : ord === 2 ? 'ND' : ord === 3 ? 'RD' : 'TH';
      return `${ord}${suf} CHORUS`;
    }
    if (!ord) return 'CORO';
    return `${ord}° CORO`;
  }

  function parseHymnStanzas(lyrics, hymnLang) {
    if (!lyrics) return [];
    const blocks = String(lyrics)
      .split(/\r?\n\s*\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    let verse = 0;
    let chorusCount = 0;
    let firstChorusNorm = null;
    return blocks.map((block) => {
      const m = block.match(CORO_RE);
      if (m) {
        chorusCount += 1;
        const body = block.slice(m[0].length).trim() || block;
        const normBody = body.toLowerCase().replace(/\s+/g, ' ');
        if (firstChorusNorm === null) firstChorusNorm = normBody;
        const explicitOrd = extractChorusOrdinal(m[1]);
        const inferredOrd =
          explicitOrd === null && chorusCount >= 2 && normBody !== firstChorusNorm
            ? chorusCount
            : null;
        const coroOrdinal = explicitOrd ?? inferredOrd;
        return {
          chorus: true,
          coroOrdinal,
          label: formatChorusLabel(m[1], hymnLang, inferredOrd),
          verseNum: 0,
          text: body,
        };
      }
      verse += 1;
      return {
        chorus: false,
        coroOrdinal: null,
        label: String(verse),
        verseNum: verse,
        text: block,
      };
    });
  }

  const LIMITS = Object.freeze({
    minSize: 8,
    maxSize: 96,
    minLeading: 0.85,
    maxLeading: 2.8,
    minLetterSpacing: -10,
    maxLetterSpacing: 20,
    minWordSpacing: -20,
    maxWordSpacing: 20,
    minMarginOffset: -10,
    maxMarginOffset: 10,
  });

  const COPY = {
    es: {
      title: 'Personalizar lectura',
      sectionTheme: 'Papel y ambiente',
      sectionText: 'Texto',
      fontRow: 'Fuente',
      boldRow: 'Texto en negrita',
      sizeLabel: 'TAMAÑO DE TEXTO',
      autoFitRow: 'Ajustar a una línea',
      autoFitSub: 'Ajusta el tamaño para que cada verso quepa en 1 línea',
      sectionLayout: 'Accesibilidad y diseño',
      customizeRow: 'Personalizar',
      leadingLabel: 'INTERLINEADO',
      charSpacingLabel: 'ESPACIADO ENTRE CARACTERES',
      wordSpacingLabel: 'ESPACIADO ENTRE PALABRAS',
      marginsLabel: 'MÁRGENES',
      leftAlignRow: 'Alinear letra a la izquierda',
      centerBlockRow: 'Centrar bloque',
      centerBlockSub: 'Centra el margen bajo el número de estrofa',
      stanzaLayoutLabel: 'DISEÑO DE ESTROFAS',
      layoutCentered: 'Centrado',
      layoutBlock: 'Bloque',
      layoutHymnal: 'Himnario',
      verseNumbersLabel: 'NÚMEROS DE ESTROFA',
      numbersTop: 'Arriba',
      numbersMargin: 'Al margen',
      chorusStyleLabel: 'ESTILO DE CORO',
      chorusMatch: 'Igual',
      chorusCentered: 'Centrado',
      chorusMargin: 'Al margen',
      repeatMarksLabel: 'REPETICIONES',
      repeatSlashColon: 'Clásico',
      repeatSlashes: 'Diagonales',
      repeatColons: 'Himnario',
      resetBtn: 'Restablecer estilo',
      resetShort: 'Restablecer',
      saveBtn: 'Guardar',
      cancelAria: 'Cancelar sin guardar',
      saveAria: 'Guardar estilo',
      previewModeAria: 'Alternar vista previa clara u oscura',
      previewLight: 'Claro',
      previewDark: 'Oscuro',
      boldShort: 'Negrita',
      autoFitShort: 'Auto',
      alignLeftShort: 'Izquierda',
      centerBlockShort: 'Bloque',
      marginsShort: 'Márgenes',
      resetHint: 'Clic para restablecer',
      customizeBtn: 'Personalizar',
      fallbackEyebrow: 'HIMNO DE MUESTRA',
      fallbackTitle: '¡Cuán Grande es Él!',
      fallbackStanzas: [
        {
          label: '1',
          chorus: false,
          text: 'Señor, mi Dios, al contemplar los cielos,\nEl firmamento y las estrellas mil;\nAl oír tu voz en los potentes truenos\nY ver brillar al sol en su cenit.',
        },
        {
          label: 'CORO',
          chorus: true,
          text: 'Mi corazón entona la canción,\n¡Cuán grande es Él! ¡Cuán grande es Él!\nMi corazón entona la canción,\n¡Cuán grande es Él! ¡Cuán grande es Él!',
        },
      ],
    },
    en: {
      title: 'Customize Reading',
      sectionTheme: 'Paper & Ambience',
      sectionText: 'Text',
      fontRow: 'Font',
      boldRow: 'Bold Text',
      sizeLabel: 'FONT SIZE',
      autoFitRow: 'Fit to One Line',
      autoFitSub: 'Scales text uniformly to the longest line',
      sectionLayout: 'Accessibility & Layout Options',
      customizeRow: 'Customize',
      leadingLabel: 'LINE SPACING',
      charSpacingLabel: 'CHARACTER SPACING',
      wordSpacingLabel: 'WORD SPACING',
      marginsLabel: 'MARGINS',
      leftAlignRow: 'Left-Align Lyrics',
      centerBlockRow: 'Center Block',
      centerBlockSub: 'Centers left-aligned lines under verse number',
      stanzaLayoutLabel: 'STANZA LAYOUT',
      layoutCentered: 'Centered',
      layoutBlock: 'Block',
      layoutHymnal: 'Hymnal',
      verseNumbersLabel: 'VERSE NUMBERS',
      numbersTop: 'Above',
      numbersMargin: 'Left Margin',
      chorusStyleLabel: 'CHORUS STYLE',
      chorusMatch: 'Match',
      chorusCentered: 'Centered',
      chorusMargin: 'Left Margin',
      repeatMarksLabel: 'REPEAT MARKS',
      repeatSlashColon: 'Classic',
      repeatSlashes: 'Slashes',
      repeatColons: 'Hymnal',
      resetBtn: 'Reset Style',
      resetShort: 'Reset',
      saveBtn: 'Save',
      cancelAria: 'Cancel without saving',
      saveAria: 'Save style',
      previewModeAria: 'Toggle light or dark preview',
      previewLight: 'Light',
      previewDark: 'Dark',
      boldShort: 'Bold',
      autoFitShort: 'Auto',
      alignLeftShort: 'Left',
      centerBlockShort: 'Block',
      marginsShort: 'Margins',
      resetHint: 'Click to reset',
      customizeBtn: 'Customize',
      fallbackEyebrow: 'SAMPLE HYMN',
      fallbackTitle: 'How Great Thou Art!',
      fallbackStanzas: [
        {
          label: '1',
          chorus: false,
          text: 'O Lord my God, when I in awesome wonder\nConsider all the worlds Thy hands have made,\nI see the stars, I hear the rolling thunder,\nThy power throughout the universe displayed.',
        },
        {
          label: 'CHORUS',
          chorus: true,
          text: 'Then sings my soul, my Savior God, to Thee,\nHow great Thou art! How great Thou art!\nThen sings my soul, my Savior God, to Thee,\nHow great Thou art! How great Thou art!',
        },
      ],
    },
  };

  function getLang() {
    return document.documentElement.lang === 'en' ? 'en' : 'es';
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

  function getPaperTheme(id) {
    return THEME_BY_ID.get(id) || PAPER_THEMES[0];
  }

  function getPaperThemeName(id, lang) {
    const th = getPaperTheme(id);
    return (lang || getLang()) === 'en' ? th.en : th.es;
  }

  function isValidPaperTheme(id) {
    return THEME_BY_ID.has(id);
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function formatSignedPct(n) {
    return n > 0 ? `+${n}%` : `${n}%`;
  }

  function extractPreviewSample() {
    const c = COPY[getLang()];
    const hymn = window.EBPApp?.getCurrentHymn?.();
    if (!hymn || !hymn.lyrics) {
      return {
        eyebrow: c.fallbackEyebrow,
        number: '111',
        title: c.fallbackTitle,
        stanzas: c.fallbackStanzas,
      };
    }
    const stanzas = parseHymnStanzas(hymn.lyrics).slice(0, 3);
    const isChorus = String(hymn.id || '').startsWith('E');
    const eyebrow = `${isChorus ? 'ESTRIBILLO' : 'HIMNO'} ${hymn.number ?? ''}`.trim();
    return {
      eyebrow,
      number: String(hymn.number ?? ''),
      title: hymn.title || c.fallbackTitle,
      stanzas: stanzas.length ? stanzas : c.fallbackStanzas,
    };
  }

  let dialog = null;
  let draft = { ...DEFAULTS };
  let fontGridOpen = false;
  let rulerDrag = null;
  let lastSampleKey = '';
  let lastAutoFitPx = DEFAULTS.size;

  const SUN_SVG =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MOON_SVG =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  const CLOSE_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const CHECK_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  const CHEV_SVG =
    '<svg class="cr-chev" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
  const AUTOFIT_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg>';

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
        <header class="cr-header">
          <div class="cr-header-left">
            <button type="button" class="cr-circle-btn cr-close-btn" id="cr-cancel">${CLOSE_SVG}</button>
            <div class="cr-header-copy">
              <h2 class="cr-title" id="cr-title">Personalizar lectura</h2>
              <p class="cr-subtitle" id="cr-subtitle"></p>
            </div>
          </div>
          <div class="cr-header-right">
            <button type="button" class="cr-ghost-btn" id="cr-reset-top">Restablecer</button>
            <button type="button" class="cr-mode-pill" id="cr-preview-mode">
              <span class="cr-mode-ico" id="cr-mode-ico">${MOON_SVG}</span>
              <span class="cr-mode-lbl" id="cr-mode-lbl">Oscuro</span>
            </button>
            <button type="button" class="cr-save-pill" id="cr-save">
              ${CHECK_SVG}
              <span class="cr-save-lbl" id="cr-save-lbl">Guardar</span>
            </button>
          </div>
        </header>

        <div class="cr-workspace">
          <aside class="cr-body">
            <p class="cr-section-hdr" id="cr-sec-theme">Papel y ambiente</p>
            <div class="cr-card cr-theme-card">
              <div class="cr-theme-grid" id="cr-theme-grid" role="radiogroup" aria-label="Tema de papel"></div>
            </div>

            <p class="cr-section-hdr cr-section-sp" id="cr-sec-text">Texto</p>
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

              <div class="cr-slider-block" id="cr-size-block">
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

              <div class="cr-inset-div"></div>

              <div class="cr-row cr-row-sub">
                <span class="cr-row-left">
                  <span class="cr-glyph-badge cr-glyph-ico">${AUTOFIT_SVG}</span>
                  <span class="cr-row-stack">
                    <label class="cr-row-label" for="cr-autofit-switch" id="cr-lbl-autofit">Ajustar a una línea</label>
                    <span class="cr-row-sub-text" id="cr-sub-autofit">Ajusta el tamaño para que cada verso quepa en 1 línea</span>
                  </span>
                </span>
                <label class="cr-switch">
                  <input type="checkbox" id="cr-autofit-switch">
                  <span class="cr-switch-track"></span>
                </label>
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
                    <input type="range" class="cr-range" id="cr-range-margins" min="${LIMITS.minMarginOffset}" max="${LIMITS.maxMarginOffset}" step="1">
                    <button type="button" class="cr-step-btn" id="cr-margin-inc" aria-label="Aumentar márgenes">+</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="cr-card cr-layout-card">
              <div class="cr-layout-block">
                <span class="cr-eyebrow" id="cr-lbl-stanza-layout">DISEÑO DE ESTROFAS</span>
                <div class="cr-layout-cards" id="cr-layout-cards" role="radiogroup" aria-label="Diseño de estrofas">
                  <button type="button" class="cr-layout-preset" data-layout-preset="center" role="radio" aria-checked="true">
                    <span class="cr-diag cr-diag-center" aria-hidden="true">
                      <span class="cr-diag-dot"></span>
                      <span class="cr-diag-bar" style="width:88%"></span>
                      <span class="cr-diag-bar is-soft" style="width:68%"></span>
                      <span class="cr-diag-bar is-soft" style="width:78%"></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-preset-center">Centrado</span>
                  </button>
                  <button type="button" class="cr-layout-preset" data-layout-preset="block" role="radio" aria-checked="false">
                    <span class="cr-diag cr-diag-block" aria-hidden="true">
                      <span class="cr-diag-dot is-centered"></span>
                      <span class="cr-diag-bar" style="width:92%"></span>
                      <span class="cr-diag-bar is-soft" style="width:66%"></span>
                      <span class="cr-diag-bar is-soft" style="width:80%"></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-preset-block">Bloque</span>
                  </button>
                  <button type="button" class="cr-layout-preset" data-layout-preset="hymnal" role="radio" aria-checked="false">
                    <span class="cr-diag cr-diag-hymnal" aria-hidden="true">
                      <span class="cr-diag-hrow"><span class="cr-diag-num">1</span><span class="cr-diag-hlines"><span class="cr-diag-bar" style="width:94%"></span><span class="cr-diag-bar is-soft" style="width:72%"></span></span></span>
                      <span class="cr-diag-hrow"><span class="cr-diag-num is-accent">C</span><span class="cr-diag-hlines"><span class="cr-diag-bar is-accent" style="width:82%"></span><span class="cr-diag-bar is-accent is-soft" style="width:60%"></span></span></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-preset-hymnal">Himnario</span>
                  </button>
                </div>
              </div>

              <div class="cr-full-div"></div>

              <div class="cr-layout-block">
                <span class="cr-eyebrow" id="cr-lbl-verse-nums">NÚMEROS DE ESTROFA</span>
                <div class="cr-layout-cards is-two" id="cr-verse-nums-seg" role="radiogroup" aria-label="Números de estrofa">
                  <button type="button" class="cr-layout-preset" data-verse-num="top" role="radio" aria-checked="true">
                    <span class="cr-diag cr-diag-sub cr-diag-num-top" aria-hidden="true">
                      <span class="cr-diag-badge">1</span>
                      <span class="cr-diag-bar is-soft" style="width:78%"></span>
                      <span class="cr-diag-bar is-soft" style="width:62%"></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-vnum-top">Arriba</span>
                  </button>
                  <button type="button" class="cr-layout-preset" data-verse-num="margin" role="radio" aria-checked="false">
                    <span class="cr-diag cr-diag-sub cr-diag-num-side" aria-hidden="true">
                      <span class="cr-diag-badge is-side">1</span>
                      <span class="cr-diag-hlines">
                        <span class="cr-diag-bar is-soft" style="width:92%"></span>
                        <span class="cr-diag-bar is-soft" style="width:70%"></span>
                      </span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-vnum-margin">Al margen</span>
                  </button>
                </div>
              </div>

              <div class="cr-full-div"></div>

              <div class="cr-layout-block">
                <span class="cr-eyebrow" id="cr-lbl-chorus-style">ESTILO DE CORO</span>
                <div class="cr-layout-cards" id="cr-chorus-style-seg" role="radiogroup" aria-label="Estilo de coro">
                  <button type="button" class="cr-layout-preset" data-chorus-style="match" role="radio" aria-checked="true">
                    <span class="cr-diag cr-diag-sub cr-diag-chorus-match" aria-hidden="true">
                      <span class="cr-diag-badge is-tag">C</span>
                      <span class="cr-diag-bar is-soft" style="width:86%"></span>
                      <span class="cr-diag-bar is-soft" style="width:64%"></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-chorus-match">Igual</span>
                  </button>
                  <button type="button" class="cr-layout-preset" data-chorus-style="center" role="radio" aria-checked="false">
                    <span class="cr-diag cr-diag-sub cr-diag-num-top" aria-hidden="true">
                      <span class="cr-diag-badge is-tag" id="cr-diag-coro-word">CORO</span>
                      <span class="cr-diag-bar is-coro" style="width:84%"></span>
                      <span class="cr-diag-bar is-coro is-soft" style="width:60%"></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-chorus-center">Centrado</span>
                  </button>
                  <button type="button" class="cr-layout-preset" data-chorus-style="margin" role="radio" aria-checked="false">
                    <span class="cr-diag cr-diag-sub cr-diag-num-side" aria-hidden="true">
                      <span class="cr-diag-badge is-side is-coro">C</span>
                      <span class="cr-diag-hlines">
                        <span class="cr-diag-bar is-coro" style="width:90%"></span>
                        <span class="cr-diag-bar is-coro is-soft" style="width:68%"></span>
                      </span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-chorus-margin">Al margen</span>
                  </button>
                </div>
              </div>

              <div class="cr-full-div"></div>

              <div class="cr-layout-block">
                <span class="cr-eyebrow" id="cr-lbl-repeat-marks">REPETICIONES</span>
                <div class="cr-layout-cards" id="cr-repeat-marks-seg" role="radiogroup" aria-label="Repeticiones">
                  <button type="button" class="cr-layout-preset" data-repeat-style="slash-colon" role="radio" aria-checked="true">
                    <span class="cr-diag cr-diag-sub cr-diag-repeat" aria-hidden="true">
                      <span class="cr-diag-bar is-soft" style="width:68%"></span>
                      <span class="cr-diag-repeat-row"><span class="cr-diag-repeat-sym">/:/</span><span class="cr-diag-bar cr-diag-repeat-bar is-coro"></span><span class="cr-diag-repeat-sym">/:/</span></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-repeat-slash-colon">Clásico</span>
                  </button>
                  <button type="button" class="cr-layout-preset" data-repeat-style="slashes" role="radio" aria-checked="false">
                    <span class="cr-diag cr-diag-sub cr-diag-repeat" aria-hidden="true">
                      <span class="cr-diag-bar is-soft" style="width:68%"></span>
                      <span class="cr-diag-repeat-row"><span class="cr-diag-repeat-sym">//</span><span class="cr-diag-bar cr-diag-repeat-bar is-coro"></span><span class="cr-diag-repeat-sym">//</span></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-repeat-slashes">Diagonales</span>
                  </button>
                  <button type="button" class="cr-layout-preset" data-repeat-style="colons" role="radio" aria-checked="false">
                    <span class="cr-diag cr-diag-sub cr-diag-repeat" aria-hidden="true">
                      <span class="cr-diag-bar is-soft" style="width:68%"></span>
                      <span class="cr-diag-repeat-row"><span class="cr-diag-repeat-sym">::</span><span class="cr-diag-bar cr-diag-repeat-bar is-coro"></span><span class="cr-diag-repeat-sym">::</span></span>
                    </span>
                    <span class="cr-layout-lbl" id="cr-lbl-repeat-colons">Himnario</span>
                  </button>
                </div>
              </div>
            </div>

            <button type="button" class="cr-reset-pill" id="cr-reset">Restablecer estilo</button>
          </aside>

          <section class="cr-preview-desk" id="cr-preview-desk" aria-label="Vista previa en vivo">
            <div class="cr-preview-stage" id="cr-preview-stage">
              <div class="cr-preview-canvas" id="cr-preview-canvas">
                <p class="cr-preview-eyebrow" id="cr-preview-eyebrow"></p>
                <div class="cr-preview-title-row" id="cr-preview-title-row">
                  <span class="cr-preview-num" id="cr-preview-num"></span>
                  <h3 class="cr-preview-hymn-title" id="cr-preview-title"></h3>
                </div>
                <div class="cr-preview-stanzas" id="cr-preview-stanzas"></div>
              </div>
              <div class="cr-preview-fade" aria-hidden="true"></div>
            </div>
            <div class="cr-preview-meta" id="cr-preview-meta"></div>
          </section>
        </div>
      </div>
    `;

    // Build 4 Apple Books–style Paper Theme Swatches
    const themeGrid = d.querySelector('#cr-theme-grid');
    PAPER_THEMES.forEach((th) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cr-theme-swatch';
      btn.dataset.paperTheme = th.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.innerHTML = `<span class="cr-swatch-dot" style="background:${th.swatch};border-color:${th.swatchBorder};color:${th.ink}">Aa</span><span class="cr-swatch-name">${th.es}</span>`;
      btn.addEventListener('click', () => {
        draft.paperTheme = th.id;
        renderDialog();
      });
      themeGrid.appendChild(btn);
    });

    // Build 3×4 (12-font) squircle Aa visual grid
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

    // Clicking outside the box (backdrop) auto-saves & closes; explicit ✕ discards changes
    const saveAndClose = () => {
      window.EBPApp?.setTypography?.({ ...draft });
      closeDialog();
    };
    d.addEventListener('click', (e) => {
      if (e.target === d) saveAndClose();
    });
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeDialog();
    });

    d.querySelector('#cr-cancel').addEventListener('click', () => closeDialog());
    d.querySelector('#cr-save').addEventListener('click', saveAndClose);
    d.querySelector('#cr-preview-mode').addEventListener('click', () => {
      const cur = getPaperTheme(draft.paperTheme);
      draft.paperTheme = cur.dark ? 'ivory' : 'obsidian';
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

    d.querySelector('#cr-autofit-switch').addEventListener('change', (e) => {
      draft.autoFitWidth = Boolean(e.target.checked);
      renderDialog();
    });

    d.querySelector('#cr-custom-switch').addEventListener('change', (e) => {
      draft.customLayout = Boolean(e.target.checked);
      renderDialog();
    });

    // Visual 3-style Stanza Layout Preset Cards
    d.querySelectorAll('#cr-layout-cards .cr-layout-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.layoutPreset;
        if (preset === 'center') {
          draft.textAlign = 'center';
          draft.centerBlock = false;
          draft.verseNumberStyle = 'top';
          draft.chorusStyle = 'match';
        } else if (preset === 'block') {
          draft.customLayout = true;
          draft.textAlign = 'left';
          draft.centerBlock = true;
          draft.verseNumberStyle = 'top';
          if (draft.chorusStyle === 'margin') draft.chorusStyle = 'center';
        } else if (preset === 'hymnal') {
          draft.customLayout = true;
          draft.textAlign = 'left';
          draft.centerBlock = true;
          draft.verseNumberStyle = 'margin';
          draft.chorusStyle = 'margin';
        }
        renderDialog();
      });
    });

    // Verse Numbers Visual Diagram Cards (Arriba | Al margen)
    d.querySelectorAll('#cr-verse-nums-seg .cr-layout-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.verseNum;
        if (val === 'margin') {
          draft.customLayout = true;
          draft.textAlign = 'left';
          draft.centerBlock = true;
          draft.verseNumberStyle = 'margin';
        } else {
          draft.customLayout = true;
          draft.verseNumberStyle = 'top';
        }
        renderDialog();
      });
    });

    // Chorus Style Visual Diagram Cards (Igual | Centrado | Al margen)
    d.querySelectorAll('#cr-chorus-style-seg .cr-layout-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.chorusStyle;
        if (val === 'margin') {
          draft.customLayout = true;
          draft.textAlign = 'left';
          draft.centerBlock = true;
          draft.chorusStyle = 'margin';
        } else if (val === 'center' || val === 'match') {
          draft.customLayout = true;
          draft.chorusStyle = val;
        }
        renderDialog();
      });
    });

    // Repeat Marks Visual Diagram Cards (/:/ | // | ::)
    d.querySelectorAll('#cr-repeat-marks-seg .cr-layout-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.repeatStyle;
        if (isValidRepeatMarkStyle(val)) {
          draft.repeatMarkStyle = val;
          renderDialog();
        }
      });
    });

    // Font size controls
    d.querySelector('#cr-range-size').addEventListener('input', (e) => {
      draft.autoFitWidth = false;
      draft.size = clamp(Math.round(Number(e.target.value)), LIMITS.minSize, LIMITS.maxSize);
      renderDialog();
    });
    d.querySelector('#cr-size-dec').addEventListener('click', () => {
      const base = draft.autoFitWidth ? lastAutoFitPx : draft.size;
      draft.autoFitWidth = false;
      draft.size = clamp(base - 1, LIMITS.minSize, LIMITS.maxSize);
      renderDialog();
    });
    d.querySelector('#cr-size-inc').addEventListener('click', () => {
      const base = draft.autoFitWidth ? lastAutoFitPx : draft.size;
      draft.autoFitWidth = false;
      draft.size = clamp(base + 1, LIMITS.minSize, LIMITS.maxSize);
      renderDialog();
    });
    d.querySelector('#cr-val-size').addEventListener('click', () => {
      draft.autoFitWidth = false;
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
      draft.marginOffset = clamp(draft.marginOffset - 1, LIMITS.minMarginOffset, LIMITS.maxMarginOffset);
      renderDialog();
    });
    d.querySelector('#cr-margin-inc').addEventListener('click', () => {
      draft.marginOffset = clamp(draft.marginOffset + 1, LIMITS.minMarginOffset, LIMITS.maxMarginOffset);
      renderDialog();
    });
    d.querySelector('#cr-val-margins').addEventListener('click', () => {
      draft.marginOffset = DEFAULTS.marginOffset;
      renderDialog();
    });

    // Reset draft (preserve current light/dark side as ivory/obsidian default)
    const doReset = () => {
      const keepDark = document.body.classList.contains('dark');
      draft = { ...DEFAULTS, paperTheme: keepDark ? 'obsidian' : 'ivory' };
      renderDialog();
    };
    d.querySelector('#cr-reset').addEventListener('click', doReset);
    d.querySelector('#cr-reset-top').addEventListener('click', doReset);

    document.body.appendChild(d);
    dialog = d;
    return d;
  }

  function isDefaultDraft() {
    const defaultPaper = document.body.classList.contains('dark') ? 'obsidian' : 'ivory';
    return (
      draft.size === DEFAULTS.size &&
      Math.abs(draft.leading - DEFAULTS.leading) < 0.01 &&
      draft.fontStyle === DEFAULTS.fontStyle &&
      draft.boldText === DEFAULTS.boldText &&
      draft.customLayout === DEFAULTS.customLayout &&
      draft.letterSpacing === DEFAULTS.letterSpacing &&
      draft.wordSpacing === DEFAULTS.wordSpacing &&
      draft.marginOffset === DEFAULTS.marginOffset &&
      draft.textAlign === DEFAULTS.textAlign &&
      draft.autoFitWidth === DEFAULTS.autoFitWidth &&
      draft.centerBlock === DEFAULTS.centerBlock &&
      draft.verseNumberStyle === DEFAULTS.verseNumberStyle &&
      draft.chorusStyle === DEFAULTS.chorusStyle &&
      draft.repeatMarkStyle === DEFAULTS.repeatMarkStyle &&
      draft.paperTheme === defaultPaper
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
    const fontDisplayName = getFontName(draft.fontStyle, lang);
    const paper = getPaperTheme(draft.paperTheme);
    const paperName = getPaperThemeName(draft.paperTheme, lang);
    const isDesktop = window.innerWidth >= 860;

    // Localized copy
    dialog.querySelector('#cr-title').textContent = c.title;
    dialog.querySelector('#cr-sec-theme').textContent = c.sectionTheme;
    dialog.querySelector('#cr-sec-text').textContent = c.sectionText;
    dialog.querySelector('#cr-lbl-font').textContent = c.fontRow;
    dialog.querySelector('#cr-lbl-bold').textContent = c.boldRow;
    dialog.querySelector('#cr-lbl-size').textContent = c.sizeLabel;
    dialog.querySelector('#cr-lbl-autofit').textContent = c.autoFitRow;
    dialog.querySelector('#cr-sub-autofit').textContent = c.autoFitSub;
    dialog.querySelector('#cr-sec-layout').textContent = c.sectionLayout;
    dialog.querySelector('#cr-lbl-customize').textContent = c.customizeRow;
    dialog.querySelector('#cr-lbl-leading').textContent = c.leadingLabel;
    dialog.querySelector('#cr-lbl-char').textContent = c.charSpacingLabel;
    dialog.querySelector('#cr-lbl-word').textContent = c.wordSpacingLabel;
    dialog.querySelector('#cr-lbl-margins').textContent = c.marginsLabel;
    dialog.querySelector('#cr-lbl-stanza-layout').textContent = c.stanzaLayoutLabel;
    dialog.querySelector('#cr-lbl-preset-center').textContent = c.layoutCentered;
    dialog.querySelector('#cr-lbl-preset-block').textContent = c.layoutBlock;
    dialog.querySelector('#cr-lbl-preset-hymnal').textContent = c.layoutHymnal;
    dialog.querySelector('#cr-lbl-verse-nums').textContent = c.verseNumbersLabel;
    dialog.querySelector('#cr-lbl-vnum-top').textContent = c.numbersTop;
    dialog.querySelector('#cr-lbl-vnum-margin').textContent = c.numbersMargin;
    dialog.querySelector('#cr-lbl-chorus-style').textContent = c.chorusStyleLabel;
    dialog.querySelector('#cr-lbl-chorus-match').textContent = c.chorusMatch;
    dialog.querySelector('#cr-lbl-chorus-center').textContent = c.chorusCentered;
    dialog.querySelector('#cr-lbl-chorus-margin').textContent = c.chorusMargin;
    dialog.querySelector('#cr-lbl-repeat-marks').textContent = c.repeatMarksLabel;
    dialog.querySelector('#cr-lbl-repeat-slash-colon').textContent = c.repeatSlashColon;
    dialog.querySelector('#cr-lbl-repeat-slashes').textContent = c.repeatSlashes;
    dialog.querySelector('#cr-lbl-repeat-colons').textContent = c.repeatColons;
    const coroWordEl = dialog.querySelector('#cr-diag-coro-word');
    if (coroWordEl) coroWordEl.textContent = getLang() === 'en' ? 'CHORUS' : 'CORO';
    dialog.querySelector('#cr-reset').textContent = c.resetBtn;
    dialog.querySelector('#cr-reset-top').textContent = c.resetShort;
    dialog.querySelector('#cr-save-lbl').textContent = c.saveBtn;
    const cancelBtn = dialog.querySelector('#cr-cancel');
    cancelBtn.setAttribute('aria-label', c.cancelAria);
    cancelBtn.title = c.cancelAria;
    dialog.querySelector('#cr-save').setAttribute('aria-label', c.saveAria);

    const modeBtn = dialog.querySelector('#cr-preview-mode');
    modeBtn.setAttribute('aria-label', c.previewModeAria);
    dialog.querySelector('#cr-mode-ico').innerHTML = paper.dark ? SUN_SVG : MOON_SVG;
    dialog.querySelector('#cr-mode-lbl').textContent = paper.dark ? c.previewLight : c.previewDark;

    // Paper theme swatches
    dialog.querySelectorAll('.cr-theme-swatch').forEach((btn) => {
      const id = btn.dataset.paperTheme;
      const selected = id === draft.paperTheme;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
      const nm = btn.querySelector('.cr-swatch-name');
      if (nm) nm.textContent = getPaperThemeName(id, lang);
      const dot = btn.querySelector('.cr-swatch-dot');
      if (dot) dot.style.fontFamily = fontObj.stack;
    });

    // Preview stage exact paper palette
    const stage = dialog.querySelector('#cr-preview-stage');
    stage.dataset.paperTheme = paper.id;
    stage.classList.toggle('is-preview-dark', paper.dark);
    stage.classList.toggle('is-preview-light', !paper.dark);
    stage.style.backgroundColor = paper.bg;
    stage.style.color = paper.ink;
    stage.style.setProperty('--cr-stage-bg', paper.bg);
    stage.style.setProperty('--cr-stage-title', paper.title);
    stage.style.setProperty('--cr-stage-muted', paper.muted);
    stage.style.setProperty('--cr-stage-chorus', paper.chorus);

    // Live hymn sample & subtitle
    const sample = extractPreviewSample();
    dialog.querySelector('#cr-subtitle').textContent = `${sample.title} · ${paperName} · ${fontDisplayName}`;

    const previewEyebrowEl = dialog.querySelector('#cr-preview-eyebrow');
    const previewTitleRowEl = dialog.querySelector('#cr-preview-title-row');
    const previewNumEl = dialog.querySelector('#cr-preview-num');
    const previewTitleEl = dialog.querySelector('#cr-preview-title');
    const stanzasWrap = dialog.querySelector('#cr-preview-stanzas');

    const sampleKey = `${lang}|${sample.eyebrow}|${sample.number}|${sample.title}|${sample.stanzas.length}|${draft.repeatMarkStyle}`;
    if (lastSampleKey !== sampleKey) {
      lastSampleKey = sampleKey;
      stanzasWrap.replaceChildren();
      sample.stanzas.forEach((st) => {
        const sec = document.createElement('section');
        sec.className = st.chorus ? 'cr-pv-stanza is-chorus' : 'cr-pv-stanza';
        const lbl = document.createElement('h4');
        lbl.className = 'cr-pv-label';
        lbl.textContent = st.label;
        const p = document.createElement('p');
        p.className = 'cr-pv-lines';
        p.textContent = formatRepeatMarks(st.text, draft.repeatMarkStyle);
        sec.append(lbl, p);
        stanzasWrap.appendChild(sec);
      });
    }

    // Live typography metrics (wide fluid proportions — zero awkward cutoffs!)
    const activeLeading = draft.customLayout ? draft.leading : DEFAULTS.leading;
    const activeLetterEm = draft.customLayout ? draft.letterSpacing / 100 : 0;
    const activeWordEm = draft.customLayout ? (draft.wordSpacing / 100) * 0.42 : 0;
    const activeAlign = draft.customLayout ? draft.textAlign : 'center';
    const activeVerseNumStyle = draft.customLayout ? draft.verseNumberStyle : 'top';
    const activeChorusStyle = draft.customLayout ? draft.chorusStyle : 'match';
    const activeCenterBlock =
      draft.customLayout &&
      ((draft.textAlign === 'left' && draft.centerBlock) ||
        activeVerseNumStyle === 'margin' ||
        activeChorusStyle === 'margin');
    const activePreset =
      activeVerseNumStyle === 'margin'
        ? 'hymnal'
        : activeAlign === 'left'
          ? 'block'
          : 'center';

    const previewCanvasEl = dialog.querySelector('#cr-preview-canvas');
    const stageW = previewCanvasEl?.clientWidth || (isDesktop ? 560 : 360);
    const activeMargin = draft.customLayout ? clamp(draft.marginOffset, LIMITS.minMarginOffset, LIMITS.maxMarginOffset) : 0;
    const basePadH = isDesktop ? 34 : 26;
    const previewPadH =
      activeMargin === 0
        ? basePadH
        : activeMargin < 0
          ? Math.round(basePadH - ((basePadH - 10) * (-activeMargin / 10)))
          : Math.round(basePadH + ((Math.max(basePadH + 24, Math.min(Math.round(stageW * 0.22), Math.floor((stageW - 180) / 2))) - basePadH) * (activeMargin / 10)));
    if (previewCanvasEl) {
      previewCanvasEl.style.paddingLeft = `${previewPadH}px`;
      previewCanvasEl.style.paddingRight = `${previewPadH}px`;
    }
    const stanzasMaxWNum = Math.max(180, stageW - previewPadH * 2);
    const stanzasMaxW = `${stanzasMaxWNum}px`;

    const gutterReserve = activeChorusStyle === 'margin' ? 72 : activeVerseNumStyle === 'margin' ? 36 : 0;
    const previewAvailW = Math.max(160, stanzasMaxWNum - gutterReserve);
    const previewSampleLines = [];
    sample.stanzas.forEach((st) => {
      formatRepeatMarks(String(st.text || ''), draft.repeatMarkStyle)
        .split('\n')
        .forEach((ln) => {
          const clean = ln.trim();
          if (clean) previewSampleLines.push({ text: clean, chorus: Boolean(st.chorus) });
        });
    });
    const autoFitMaxPx = isDesktop ? 36 : 26;
    const computedAutoPx =
      draft.autoFitWidth && typeof window.EBPApp?.computeAutoFitPx === 'function'
        ? window.EBPApp.computeAutoFitPx(previewSampleLines, previewAvailW, {
            fontStack: fontObj.stack,
            boldText: draft.boldText,
            letterSpacing: draft.customLayout ? draft.letterSpacing : 0,
            wordSpacing: draft.customLayout ? draft.wordSpacing : 0,
            minPx: 12,
            maxPx: autoFitMaxPx,
          })
        : draft.size;
    lastAutoFitPx = draft.autoFitWidth ? computedAutoPx : draft.size;

    const previewPx = draft.autoFitWidth
      ? computedAutoPx
      : isDesktop
        ? clamp(Math.round(draft.size * 0.76), 12, 42)
        : clamp(Math.round(draft.size * 0.7), 13, 28);

    const ratioLeading = (activeLeading - LIMITS.minLeading) / (LIMITS.maxLeading - LIMITS.minLeading);
    const stanzaGapPx = Math.round((8 + ratioLeading * 34) * Math.max(0.55, Math.min(1.25, previewPx / 21)));

    const isPreviewHymnal = activeVerseNumStyle === 'margin';
    const baseTitlePx = isDesktop
      ? clamp(Math.round(previewPx * 1.24), 21, 34)
      : clamp(Math.round(previewPx * 1.12), 17, 25);
    if (previewEyebrowEl) {
      previewEyebrowEl.textContent = sample.eyebrow;
      previewEyebrowEl.hidden = isPreviewHymnal;
    }
    if (previewTitleRowEl) {
      previewTitleRowEl.classList.toggle('is-hymnal', isPreviewHymnal);
      previewTitleRowEl.style.maxWidth = isPreviewHymnal ? stanzasMaxW : '560px';
    }
    if (previewNumEl) {
      previewNumEl.hidden = !isPreviewHymnal;
      previewNumEl.textContent = sample.number;
      previewNumEl.style.fontFamily = fontObj.stack;
      previewNumEl.style.fontSize = `${baseTitlePx}px`;
      previewNumEl.style.fontWeight = '800';
      previewNumEl.style.letterSpacing = `${activeLetterEm}em`;
    }
    previewTitleEl.textContent = sample.title;
    previewTitleEl.style.fontFamily = fontObj.stack;
    previewTitleEl.style.fontSize = `${baseTitlePx}px`;
    previewTitleEl.style.fontWeight = draft.boldText ? '800' : '700';
    previewTitleEl.style.letterSpacing = `${activeLetterEm}em`;

    if (isPreviewHymnal && previewTitleRowEl) {
      const availRowW = previewTitleRowEl.clientWidth || Math.max(180, (previewCanvasEl?.clientWidth || (isDesktop ? 540 : 360)) - 68);
      if (availRowW > 100 && previewTitleRowEl.scrollWidth > availRowW + 1) {
        let fitPx = Math.max(11, Math.floor(baseTitlePx * (availRowW / Math.max(previewTitleRowEl.scrollWidth, 1))));
        if (previewNumEl) previewNumEl.style.fontSize = `${fitPx}px`;
        previewTitleEl.style.fontSize = `${fitPx}px`;
        let guard = 0;
        while (previewTitleRowEl.scrollWidth > availRowW + 1 && fitPx > 11 && guard++ < 24) {
          fitPx -= 1;
          if (previewNumEl) previewNumEl.style.fontSize = `${fitPx}px`;
          previewTitleEl.style.fontSize = `${fitPx}px`;
        }
      }
    }

    stanzasWrap.classList.toggle('is-center-block', activeCenterBlock);
    stanzasWrap.classList.toggle('is-verse-margin', activeVerseNumStyle === 'margin');
    stanzasWrap.classList.toggle('is-chorus-center', activeChorusStyle === 'center');
    stanzasWrap.classList.toggle('is-chorus-margin', activeChorusStyle === 'margin');
    stanzasWrap.classList.toggle(
      'has-numbered-chorus',
      sample.stanzas.some((s) => s.chorus && Boolean(s.coroOrdinal)),
    );
    stanzasWrap.classList.toggle(
      'is-en-chorus',
      sample.stanzas.some((s) => s.chorus && /\bCHORUS\b/.test(s.label || '')),
    );
    stanzasWrap.style.fontFamily = fontObj.stack;
    stanzasWrap.style.fontSize = `${previewPx}px`;
    stanzasWrap.style.fontWeight = draft.boldText ? '600' : '400';
    stanzasWrap.style.lineHeight = activeLeading.toFixed(2);
    stanzasWrap.style.letterSpacing = activeLetterEm === 0 ? '0px' : `${activeLetterEm.toFixed(4)}em`;
    stanzasWrap.style.wordSpacing = activeWordEm === 0 ? 'normal' : `${activeWordEm.toFixed(4)}em`;
    stanzasWrap.style.maxWidth = stanzasMaxW;
    stanzasWrap.style.setProperty('--cr-pv-align', activeAlign);
    stanzasWrap.style.setProperty('--cr-pv-gap', `${stanzaGapPx}px`);

    // Subtle live specs strip underneath desktop preview sheet
    const metaParts = [paperName, fontDisplayName];
    if (draft.boldText) metaParts.push(c.boldShort);
    metaParts.push(draft.autoFitWidth ? `${c.autoFitShort} · ${computedAutoPx} px` : `${draft.size} px`);
    metaParts.push(`${activeLeading.toFixed(2)}×`);
    if (draft.customLayout && draft.marginOffset !== 0) {
      metaParts.push(`${c.marginsShort} ${formatSignedPct(draft.marginOffset)}`);
    }
    if (activePreset === 'hymnal') {
      metaParts.push(c.layoutHymnal);
    } else if (activeCenterBlock) {
      metaParts.push(c.centerBlockShort);
    } else if (draft.customLayout && draft.textAlign === 'left') {
      metaParts.push(c.alignLeftShort);
    }
    if (activeChorusStyle === 'center') {
      metaParts.push(`${lang === 'en' ? 'Chorus' : 'Coro'}: ${c.chorusCentered}`);
    }
    dialog.querySelector('#cr-preview-meta').textContent = metaParts.join(' · ');

    // Font row & 12-font squircle grid
    const aaBadge = dialog.querySelector('#cr-aa-badge');
    aaBadge.style.fontFamily = fontObj.stack;
    aaBadge.style.fontWeight = draft.boldText ? '700' : '500';
    dialog.querySelector('#cr-font-detail').textContent = fontDisplayName;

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

    // Switches & Visual Layout Pickers
    dialog.querySelector('#cr-bold-switch').checked = draft.boldText;
    dialog.querySelector('#cr-autofit-switch').checked = draft.autoFitWidth;
    dialog.querySelector('#cr-custom-switch').checked = draft.customLayout;
    dialog.querySelector('#cr-custom-panel').hidden = !draft.customLayout;

    dialog.querySelectorAll('#cr-layout-cards .cr-layout-preset').forEach((btn) => {
      const selected = btn.dataset.layoutPreset === activePreset;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });
    dialog.querySelectorAll('#cr-verse-nums-seg .cr-layout-preset').forEach((btn) => {
      const selected = btn.dataset.verseNum === activeVerseNumStyle;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });
    const matchIsCentered = activeAlign === 'center' && !activeCenterBlock;
    const matchDiag = dialog.querySelector('.cr-diag-chorus-match');
    if (matchDiag) {
      matchDiag.classList.toggle('is-centered', matchIsCentered);
      matchDiag.classList.toggle('is-block', !matchIsCentered);
    }
    dialog.querySelectorAll('#cr-chorus-style-seg .cr-layout-preset').forEach((btn) => {
      const selected = btn.dataset.chorusStyle === activeChorusStyle;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });
    dialog.querySelectorAll('#cr-repeat-marks-seg .cr-layout-preset').forEach((btn) => {
      const selected = btn.dataset.repeatStyle === draft.repeatMarkStyle;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });

    // Sliders & resettable value pills
    const sizeBlock = dialog.querySelector('#cr-size-block');
    if (sizeBlock) sizeBlock.classList.toggle('is-auto-fit', draft.autoFitWidth);
    const displaySizeVal = draft.autoFitWidth ? computedAutoPx : draft.size;
    setRangeFill(dialog.querySelector('#cr-range-size'), displaySizeVal, LIMITS.minSize, LIMITS.maxSize);
    const valSize = dialog.querySelector('#cr-val-size');
    valSize.textContent = draft.autoFitWidth ? `${c.autoFitShort} · ${computedAutoPx} px` : `${draft.size} px`;
    valSize.title = c.resetHint;
    valSize.classList.toggle('is-modified', draft.autoFitWidth || draft.size !== DEFAULTS.size);
    dialog.querySelector('#cr-size-dec').disabled = !draft.autoFitWidth && draft.size <= LIMITS.minSize;
    dialog.querySelector('#cr-size-inc').disabled = !draft.autoFitWidth && draft.size >= LIMITS.maxSize;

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

    // Reset buttons
    const atDefault = isDefaultDraft();
    dialog.querySelector('#cr-reset').disabled = atDefault;
    dialog.querySelector('#cr-reset-top').disabled = atDefault;
  }

  function openDialog() {
    const d = ensureDialog();
    const current = window.EBPApp?.getTypography?.() || DEFAULTS;
    const fallbackPaper = document.body.classList.contains('dark') ? 'obsidian' : 'ivory';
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
      autoFitWidth: Boolean(current.autoFitWidth),
      centerBlock: Boolean(current.centerBlock),
      verseNumberStyle: current.verseNumberStyle === 'margin' ? 'margin' : 'top',
      chorusStyle:
        current.chorusStyle === 'center' || current.chorusStyle === 'margin'
          ? current.chorusStyle
          : 'match',
      repeatMarkStyle: isValidRepeatMarkStyle(current.repeatMarkStyle)
        ? current.repeatMarkStyle
        : DEFAULTS.repeatMarkStyle,
      paperTheme: isValidPaperTheme(current.paperTheme) ? current.paperTheme : fallbackPaper,
    };
    fontGridOpen = window.innerWidth >= 860;
    lastSampleKey = '';
    if (!d.open) d.showModal();
    renderDialog();
  }

  function closeDialog() {
    if (dialog && dialog.open) dialog.close();
    fontGridOpen = false;
  }

  window.addEventListener('ebp:langchange', () => {
    if (dialog && dialog.open) renderDialog();
  });
  window.addEventListener('resize', () => {
    if (dialog && dialog.open) renderDialog();
  });

  window.EBPCustomizeReading = {
    FONTS,
    PAPER_THEMES,
    DEFAULTS,
    LIMITS,
    REPEAT_MARK_SYMBOLS,
    isValidRepeatMarkStyle,
    formatRepeatMarks,
    CORO_RE,
    extractChorusOrdinal,
    formatChorusLabel,
    parseHymnStanzas,
    getFont,
    getFontName,
    isValidFont,
    getPaperTheme,
    getPaperThemeName,
    isValidPaperTheme,
    open: openDialog,
    close: closeDialog,
  };
})();
