/* =========================================================================
   EBP Unified Print & PDF Studio (himnarioebp.com)
   - Single source of truth for Ctrl+P, "Imprimir", Preview, and "Descargar PDF"
   - Zero Dark-Mode print bleed · Zero browser header/footer clutter
   - Full typography controls: Font family, Size (pt), Interlineado, Columns,
     1-page / 2-up landscape, Alignment, Paper (Letter/A4), Ink style, Auto-fit
   - Multi-page large-print support & zero-dependency %PDF-1.4 export
   ========================================================================= */
'use strict';
(() => {
  const PREFS_KEY = 'ebp-pdf-prefs-v2';
  const CORO_RE =
    /^((?:(?:\d+\s*(?:[º°ª]|er|do|ro|to|ndo|st|nd|rd|th)?\.?\s*|(?:primer[oa]?|segund[oa]|tercer[oa]?|first|second|third)\s+))?(?:coro|chorus)(?:\s*:?\s*\(\d+\)|\s+\d+)?)(?=\s*[:\n]|\s+$|$|\s+)(?:\s*:)?[ \t]*(?:\r?\n)?/i;

  const FONTS = {
    newsreader: {
      css: "'Newsreader', Georgia, 'Times New Roman', serif",
      canvas: "'Newsreader', Georgia, serif",
      titleCss: "'Newsreader', Georgia, 'Times New Roman', serif",
      titleCanvas: "'Newsreader', Georgia, serif",
      es: 'Newsreader',
      en: 'Newsreader',
      subEs: 'Editorial',
      subEn: 'Editorial',
    },
    georgia: {
      css: "Georgia, 'Times New Roman', serif",
      canvas: "Georgia, 'Times New Roman', serif",
      titleCss: "Georgia, 'Times New Roman', serif",
      titleCanvas: "Georgia, 'Times New Roman', serif",
      es: 'Clásica',
      en: 'Classic',
      subEs: 'Georgia',
      subEn: 'Georgia',
    },
    grotesk: {
      css: "'Host Grotesk', system-ui, -apple-system, sans-serif",
      canvas: "'Host Grotesk', Arial, sans-serif",
      titleCss: "'Host Grotesk', system-ui, -apple-system, sans-serif",
      titleCanvas: "'Host Grotesk', Arial, sans-serif",
      es: 'Moderna',
      en: 'Modern',
      subEs: 'Sin serifa',
      subEn: 'Sans-serif',
    },
  };

  const PAPERS = {
    letter: {
      single: { w: 612, h: 792, copyW: 612, padX: 44, padTop: 38, padBot: 36, cssSize: 'letter portrait', cssW: '8.5in', cssH: '11in' },
      'two-up': { w: 792, h: 612, copyW: 396, padX: 24, padTop: 26, padBot: 26, cssSize: 'letter landscape', cssW: '11in', cssH: '8.5in' },
    },
    a4: {
      single: { w: 595.28, h: 841.89, copyW: 595.28, padX: 42, padTop: 38, padBot: 36, cssSize: 'A4 portrait', cssW: '210mm', cssH: '297mm' },
      'two-up': { w: 841.89, h: 595.28, copyW: 420.945, padX: 24, padTop: 26, padBot: 26, cssSize: 'A4 landscape', cssW: '297mm', cssH: '210mm' },
    },
  };

  const DEFAULTS = {
    layout: 'single',       // 'single' | 'two-up'
    columns: 1,             // 1 | 2 (never auto-switched to 2)
    paper: 'letter',        // 'letter' | 'a4'
    font: 'newsreader',     // 'newsreader' | 'georgia' | 'grotesk'
    fontSize: 13.5,         // 7..36 pt
    leading: 1.38,          // 0.85..2.80
    align: 'center',        // 'center' | 'left'
    ink: 'classic',         // 'classic' | 'mono'
    fitOnePage: true,
    includeTitle: true,
    includeEyebrow: false,
    includeRule: false,
    includeMeta: false,
    includeFooter: false,
    customLeading: false,
  };

  const I18N = {
    es: {
      heading: 'Preparar PDF e Imprimir',
      closeLabel: 'Cerrar vista previa de PDF',
      secLayout: 'Diseño de página',
      lblFormat: 'Formato',
      optSingle: '1 página',
      optTwoUp: '2 copias',
      lblCols: 'Columnas',
      optCol1: '1 col.',
      optCol2: '2 col.',
      lblPaper: 'Papel',
      optLetter: 'Carta',
      optA4: 'A4',
      paperNoteLetterSingle: '8.5 × 11 in (215.9 × 279.4 mm)',
      paperNoteLetterTwoUp: '11 × 8.5 in (279.4 × 215.9 mm) · 2 copias de 5.5 × 8.5 in',
      paperNoteA4Single: '8.27 × 11.69 in (210 × 297 mm)',
      paperNoteA4TwoUp: '11.69 × 8.27 in (297 × 210 mm) · 2 copias de 5.85 × 8.27 in',
      paperShortLetter: 'Carta (8.5×11 in)',
      paperShortA4: 'A4 (8.27×11.69 in)',
      secType: 'Tipografía',
      lblFont: 'Fuente',
      lblSize: 'Tamaño',
      lblLeading: 'Interlineado',
      lblAlign: 'Alineación',
      optCenter: 'Centrado',
      optLeft: 'Izquierda',
      btnAutoFit: 'Máximo 1 pág.',
      btnMatchReader: 'Como lector',
      secStyle: 'Estilo y contenido',
      lblInk: 'Tinta',
      optClassic: 'Clásico',
      optMono: 'Blanco y negro',
      chkFit: 'Ajustar automáticamente a 1 página',
      chkTitle: 'Incluir título',
      chkEyebrow: 'Encabezado (Himnario · número)',
      chkRule: 'Línea separadora',
      chkMeta: 'Mostrar autor y categoría',
      chkFooter: 'Pie de página (himnarioebp.com)',
      btnReset: 'Restablecer valores',
      btnPrint: 'Imprimir (Ctrl+P)',
      btnDownload: 'Descargar PDF',
      btnGenerating: 'Generando PDF…',
      stageTip: 'Vista previa real · Ctrl+P imprime exactamente esta hoja',
      pageSingular: '1 página',
      pagePlural: n => `${n} páginas`,
      twoCopies: '2 copias apaisadas',
      shrunkNote: 'Ajustado para caber en 1 página',
      hymnKind: n => `Himno ${n}`,
      chorusKind: n => `Estribillo ${n}`,
      brandHeader: 'HIMNARIO EL BUEN PASTOR',
      pageBadge: (i, total) => `Pág. ${i} / ${total}`,
    },
    en: {
      heading: 'Prepare PDF & Print',
      closeLabel: 'Close PDF preview',
      secLayout: 'Page layout',
      lblFormat: 'Format',
      optSingle: '1 page',
      optTwoUp: '2 copies',
      lblCols: 'Columns',
      optCol1: '1 col.',
      optCol2: '2 col.',
      lblPaper: 'Paper',
      optLetter: 'Letter',
      optA4: 'A4',
      paperNoteLetterSingle: '8.5 × 11 in (215.9 × 279.4 mm)',
      paperNoteLetterTwoUp: '11 × 8.5 in (279.4 × 215.9 mm) · two 5.5 × 8.5 in copies',
      paperNoteA4Single: '8.27 × 11.69 in (210 × 297 mm)',
      paperNoteA4TwoUp: '11.69 × 8.27 in (297 × 210 mm) · two 5.85 × 8.27 in copies',
      paperShortLetter: 'Letter (8.5×11 in)',
      paperShortA4: 'A4 (8.27×11.69 in)',
      secType: 'Typography',
      lblFont: 'Font',
      lblSize: 'Size',
      lblLeading: 'Line spacing',
      lblAlign: 'Alignment',
      optCenter: 'Centered',
      optLeft: 'Left',
      btnAutoFit: 'Max 1 page',
      btnMatchReader: 'Match reader',
      secStyle: 'Style & content',
      lblInk: 'Ink',
      optClassic: 'Classic',
      optMono: 'Black & white',
      chkFit: 'Auto-fit to 1 page',
      chkTitle: 'Include title',
      chkEyebrow: 'Header (Hymnal · number)',
      chkRule: 'Divider line',
      chkMeta: 'Show author & category',
      chkFooter: 'Footer (himnarioebp.com)',
      btnReset: 'Reset defaults',
      btnPrint: 'Print (Ctrl+P)',
      btnDownload: 'Download PDF',
      btnGenerating: 'Building PDF…',
      stageTip: 'True preview · Ctrl+P prints this exact sheet',
      pageSingular: '1 page',
      pagePlural: n => `${n} pages`,
      twoCopies: '2 landscape copies',
      shrunkNote: 'Auto-fitted to 1 page',
      hymnKind: n => `Hymn ${n}`,
      chorusKind: n => `Chorus ${n}`,
      brandHeader: 'HIMNARIO EL BUEN PASTOR',
      pageBadge: (i, total) => `Page ${i} / ${total}`,
    },
  };

  function getLang() {
    if (window.EBPLang?.get) return window.EBPLang.get() === 'en' ? 'en' : 'es';
    try {
      const s = localStorage.getItem('ebp_web_lang') || localStorage.getItem('ebp-lang');
      if (s === 'en' || s === 'es') return s;
    } catch {}
    return document.documentElement.lang === 'en' ? 'en' : 'es';
  }
  const tr = key => {
    const d = I18N[getLang()] || I18N.es;
    return d[key] !== undefined ? d[key] : I18N.es[key];
  };

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const roundHalf = v => Math.round(v * 2) / 2;
  const roundStep05 = v => Math.round(v * 20) / 20;

  function loadPrefs() {
    const out = { ...DEFAULTS };
    try {
      const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        if (raw.layout === 'single' || raw.layout === 'two-up') out.layout = raw.layout;
        if (raw.columns === 1 || raw.columns === 2) out.columns = raw.columns;
        if (raw.paper === 'letter' || raw.paper === 'a4') out.paper = raw.paper;
        if (Object.prototype.hasOwnProperty.call(FONTS, raw.font)) out.font = raw.font;
        if (Number.isFinite(Number(raw.fontSize))) out.fontSize = clamp(roundHalf(Number(raw.fontSize)), 7, 36);
        if (Number.isFinite(Number(raw.leading))) out.leading = clamp(roundStep05(Number(raw.leading)), 0.85, 2.80);
        if (raw.align === 'center' || raw.align === 'left') out.align = raw.align;
        if (raw.ink === 'classic' || raw.ink === 'mono') out.ink = raw.ink;
        if (typeof raw.fitOnePage === 'boolean') out.fitOnePage = raw.fitOnePage;
        if (typeof raw.includeTitle === 'boolean') out.includeTitle = raw.includeTitle;
        if (typeof raw.includeEyebrow === 'boolean') out.includeEyebrow = raw.includeEyebrow;
        if (typeof raw.includeRule === 'boolean') out.includeRule = raw.includeRule;
        if (typeof raw.includeMeta === 'boolean') out.includeMeta = raw.includeMeta;
        if (typeof raw.includeFooter === 'boolean') out.includeFooter = raw.includeFooter;
        if (typeof raw.customLeading === 'boolean') out.customLeading = raw.customLeading;
      }
    } catch {}
    return out;
  }

  let prefs = loadPrefs();
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }

  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined && txt !== null) n.textContent = String(txt);
    return n;
  };

  function kindLabel(h) {
    if (!h) return '';
    return String(h.id).startsWith('E') ? tr('chorusKind')(h.number) : tr('hymnKind')(h.number);
  }

  function metaLine(h) {
    if (!h) return '';
    const cats = Array.isArray(h.categories) ? h.categories : [];
    return [h.author, h.reference, ...cats].filter(Boolean).join(' · ');
  }

  function parseStanzas(h) {
    const stanzas = [];
    const repeatStyle = window.EBPApp?.getTypography?.()?.repeatMarkStyle || 'slash-colon';
    const rawLyrics = window.EBPCustomizeReading?.formatRepeatMarks
      ? window.EBPCustomizeReading.formatRepeatMarks(String(h?.lyrics || ''), repeatStyle)
      : String(h?.lyrics || '');
    if (window.EBPCustomizeReading?.parseHymnStanzas) {
      for (const st of window.EBPCustomizeReading.parseHymnStanzas(rawLyrics)) {
        const lines = String(st.text || '').split('\n').map(l => l.trim()).filter(Boolean);
        if (!lines.length) continue;
        stanzas.push({ chorus: st.chorus, label: st.label, lines });
      }
      return stanzas;
    }
    let verse = 0;
    const rawBlocks = rawLyrics.split(/\r?\n\s*\r?\n/).map(s => s.trim()).filter(Boolean);
    for (const block of rawBlocks) {
      const m = block.match(CORO_RE);
      const chorus = Boolean(m);
      const body = chorus ? block.slice(m[0].length).trim() : block;
      const lines = body.split('\n').map(l => l.trim()).filter(Boolean);
      if (!lines.length) continue;
      stanzas.push({
        chorus,
        label: chorus ? m[1].toUpperCase() : String(++verse),
        lines,
      });
    }
    return stanzas;
  }

  function getPageSpec(p = prefs) {
    const paper = PAPERS[p.paper] || PAPERS.letter;
    return paper[p.layout === 'two-up' ? 'two-up' : 'single'];
  }

  // Offscreen canvas for accurate text measurement & PDF rasterization
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');

  function canvasFontSpec(fontKey, pt, italic = false, bold = false) {
    const f = FONTS[fontKey] || FONTS.newsreader;
    const fam = bold && !italic ? f.titleCanvas : f.canvas;
    return `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${pt}px ${fam}`;
  }

  function wrapLines(text, maxWidth, fontSpec) {
    if (!mctx) return [text];
    mctx.font = fontSpec;
    const words = String(text || '').split(/\s+/).filter(Boolean);
    if (!words.length) return [''];
    const lines = [];
    let cur = '';
    for (const w of words) {
      const cand = cur ? `${cur} ${w}` : w;
      if (cur && mctx.measureText(cand).width > maxWidth) {
        lines.push(cur);
        cur = w;
      } else {
        cur = cand;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function layoutHymnAtSize(h, fontSizePt, p) {
    const spec = getPageSpec(p);
    const isTwoUp = p.layout === 'two-up';
    const colCount = p.columns === 2 ? 2 : 1;
    const colGap = isTwoUp ? 14 : 24;
    const innerW = spec.copyW - spec.padX * 2;
    const colW = (innerW - (colCount - 1) * colGap) / colCount;
    const footerReserve = p.includeFooter ? 28 : 4;
    const limitY = spec.h - spec.padBot - footerReserve;

    // Header measurement (Page 1 only — every element independently optional)
    const titleSize = isTwoUp ? 16 : 21;
    const titleLineH = titleSize * 1.18;
    const eyebrowSize = isTwoUp ? 7.5 : 8.5;
    const metaSize = isTwoUp ? 8 : 9;
    const metaText = p.includeMeta ? metaLine(h) : '';
    const titleLines = p.includeTitle
      ? wrapLines(h.title || '', innerW - 4, canvasFontSpec(p.font, titleSize, false, true))
      : [];
    const metaLines = metaText
      ? wrapLines(metaText, innerW - 8, `500 ${metaSize}px 'Host Grotesk', Arial, sans-serif`)
      : [];
    const hasHeader = Boolean(p.includeEyebrow || titleLines.length || metaLines.length || p.includeRule);

    let headerBottomY = spec.padTop;
    if (p.includeEyebrow) headerBottomY += eyebrowSize + (titleLines.length || metaLines.length ? 7 : 6);
    if (titleLines.length) headerBottomY += titleLines.length * titleLineH;
    if (metaLines.length) headerBottomY += (titleLines.length || p.includeEyebrow ? 5 : 0) + metaLines.length * (metaSize * 1.32);
    if (p.includeRule) headerBottomY += isTwoUp ? 16 : 20;
    else if (hasHeader) headerBottomY += isTwoUp ? 14 : 18;

    const lineStep = fontSizePt * p.leading;
    const labelSize = Math.max(6.5, fontSizePt * 0.66);
    const labelStep = labelSize + Math.max(2.5, fontSizePt * (0.24 + Math.max(0, p.leading - 0.9) * 0.22));
    const stanzaGap = Math.max(5.5, fontSizePt * (0.50 + Math.max(0, p.leading - 0.9) * 0.48));

    const stanzas = parseStanzas(h);
    const pages = [{ cols: Array.from({ length: colCount }, () => []) }];
    let pageIdx = 0;
    let colIdx = 0;
    let y = headerBottomY;

    const colTopForPage = idx => (idx === 0 ? headerBottomY : spec.padTop + (p.includeTitle || p.includeEyebrow ? 18 : 0));

    function advanceColumn() {
      colIdx += 1;
      if (colIdx >= colCount) {
        colIdx = 0;
        pageIdx += 1;
        pages.push({ cols: Array.from({ length: colCount }, () => []) });
      }
      y = colTopForPage(pageIdx);
    }

    for (const st of stanzas) {
      const fSpec = canvasFontSpec(p.font, fontSizePt, st.chorus, false);
      const wrapped = st.lines.flatMap(l => wrapLines(l, colW - 6, fSpec));
      const blockH = labelStep + wrapped.length * lineStep;
      const colStart = colTopForPage(pageIdx);
      const avail = limitY - colStart;

      // Keep stanza unbroken whenever it can fit in a fresh column
      if (y > colStart + 0.5 && y + blockH > limitY && blockH <= avail) {
        advanceColumn();
      }

      if (blockH <= limitY - y + 0.5 || y <= colTopForPage(pageIdx) + 0.5 && blockH <= avail + 0.5) {
        const startY = y;
        pages[pageIdx].cols[colIdx].push({
          chorus: st.chorus,
          label: st.label,
          lines: wrapped,
          y: startY,
          labelY: startY,
          linesStartY: startY + labelStep,
        });
        y = startY + blockH + stanzaGap;
      } else {
        // Extremely large stanza taller than a full column: split gracefully by line
        let remaining = wrapped.slice();
        let firstChunk = true;
        while (remaining.length) {
          const curStart = colTopForPage(pageIdx);
          if (y > curStart + 0.5 && y + (firstChunk ? labelStep : 0) + lineStep > limitY) {
            advanceColumn();
          }
          const startY = y;
          const headerH = firstChunk ? labelStep : 0;
          const maxLines = Math.max(1, Math.floor((limitY - startY - headerH) / lineStep));
          const chunk = remaining.splice(0, maxLines);
          pages[pageIdx].cols[colIdx].push({
            chorus: st.chorus,
            label: firstChunk ? st.label : '',
            lines: chunk,
            y: startY,
            labelY: startY,
            linesStartY: startY + headerH,
          });
          y = startY + headerH + chunk.length * lineStep + (remaining.length ? 0 : stanzaGap);
          firstChunk = false;
          if (remaining.length) advanceColumn();
        }
      }
    }

    // If user explicitly chose 2 columns and all stanzas fit in column 1, balance cleanly across both columns
    if (colCount === 2 && pages.length === 1 && pages[0].cols[0].length >= 2 && pages[0].cols[1].length === 0) {
      const items = pages[0].cols[0];
      const itemH = it => (it.label ? labelStep : 0) + it.lines.length * lineStep;
      const sumH = list => list.reduce((acc, it, i) => acc + itemH(it) + (i > 0 ? stanzaGap : 0), 0);
      let bestSplit = 1;
      let bestDiff = Infinity;
      for (let s = 1; s < items.length; s++) {
        const diff = Math.abs(sumH(items.slice(0, s)) - sumH(items.slice(s)));
        if (diff < bestDiff) { bestDiff = diff; bestSplit = s; }
      }
      const leftItems = items.slice(0, bestSplit);
      const rightItems = items.slice(bestSplit);
      let ry = headerBottomY;
      for (const it of rightItems) {
        const hh = it.label ? labelStep : 0;
        it.y = ry;
        it.labelY = ry;
        it.linesStartY = ry + hh;
        ry += hh + it.lines.length * lineStep + stanzaGap;
      }
      pages[0].cols[0] = leftItems;
      pages[0].cols[1] = rightItems;
    }

    return {
      spec,
      isTwoUp,
      colCount,
      colGap,
      innerW,
      colW,
      fontSize: fontSizePt,
      leading: p.leading,
      lineStep,
      labelSize,
      labelStep,
      stanzaGap,
      titleSize,
      titleLineH,
      eyebrowSize,
      metaSize,
      titleLines,
      metaLines,
      hasHeader,
      headerBottomY,
      limitY,
      pages,
      fitsOnePage: pages.length === 1,
    };
  }

  function findMaxOnePageSize(h, p, maxPt = 30) {
    let lo = 6;
    let hi = maxPt;
    let best = 6;
    for (let i = 0; i < 12; i++) {
      const mid = Math.round(((lo + hi) / 2) * 4) / 4;
      if (layoutHymnAtSize(h, mid, p).fitsOnePage) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return clamp(Math.floor(best * 2) / 2, 6, maxPt);
  }

  function computePlan(h, p = prefs) {
    let actual = clamp(roundHalf(p.fontSize), 6, 36);
    let plan = layoutHymnAtSize(h, actual, p);
    let wasShrunk = false;
    if (p.fitOnePage && !plan.fitsOnePage) {
      while (!plan.fitsOnePage && actual > 6) {
        actual = Math.max(6, Math.round((actual - 0.25) * 4) / 4);
        plan = layoutHymnAtSize(h, actual, p);
      }
      wasShrunk = actual < p.fontSize - 0.01;
    }
    plan.requestedSize = p.fontSize;
    plan.wasShrunk = wasShrunk;
    return plan;
  }

  // ── Shared Vector Sheet DOM Builder (Identical for Preview AND Ctrl+P!) ──
  function getInkPalette(inkMode) {
    if (inkMode === 'mono') {
      return {
        ink: '#111111',
        accent: '#111111',
        muted: '#4a4a4a',
        rule: '#c8c8c8',
        cut: '#888888',
      };
    }
    return {
      ink: '#171211',
      accent: '#6e1619',
      muted: '#5f5650',
      rule: '#ded7ca',
      cut: '#a89f96',
    };
  }

  function buildCopyDom(h, pageObj, pageIndex, totalPages, plan, p) {
    const fontInfo = FONTS[p.font] || FONTS.newsreader;
    const pal = getInkPalette(p.ink);
    const copy = el('div', 'ebp-sheet-copy');
    copy.style.width = `${plan.spec.copyW}pt`;
    copy.style.padding = `${plan.spec.padTop}pt ${plan.spec.padX}pt ${plan.spec.padBot}pt`;
    copy.style.fontFamily = fontInfo.css;
    copy.style.color = pal.ink;
    copy.style.textAlign = p.align === 'left' ? 'left' : 'center';

    if (plan.hasHeader && pageIndex === 0) {
      const head = el('div', 'ebp-sheet-head');
      if (!p.includeRule) head.style.marginBottom = `${plan.isTwoUp ? 14 : 18}pt`;
      if (p.includeEyebrow) {
        const eye = el('div', 'ebp-sheet-eyebrow', `${tr('brandHeader')} · ${kindLabel(h)}`);
        eye.style.fontSize = `${plan.eyebrowSize}pt`;
        eye.style.color = pal.muted;
        head.appendChild(eye);
      }

      if (p.includeTitle) {
        const h1 = el('div', 'ebp-sheet-title', h.title || '');
        h1.style.fontFamily = fontInfo.titleCss;
        h1.style.fontSize = `${plan.titleSize}pt`;
        h1.style.lineHeight = '1.18';
        h1.style.color = pal.accent;
        head.appendChild(h1);
      }

      const m = p.includeMeta ? metaLine(h) : '';
      if (m) {
        const metaEl = el('div', 'ebp-sheet-meta', m);
        metaEl.style.fontSize = `${plan.metaSize}pt`;
        metaEl.style.color = pal.muted;
        head.appendChild(metaEl);
      }

      if (p.includeRule) {
        const rule = el('div', 'ebp-sheet-rule');
        rule.style.background = pal.rule;
        head.appendChild(rule);
      }
      copy.appendChild(head);
    } else if ((p.includeTitle || p.includeEyebrow) && pageIndex > 0) {
      const cont = el('div', 'ebp-sheet-cont');
      cont.style.color = pal.muted;
      cont.style.borderBottomColor = pal.rule;
      const contLabel = p.includeEyebrow && p.includeTitle
        ? `${kindLabel(h)} · ${h.title || ''}`
        : p.includeTitle
          ? (h.title || '')
          : kindLabel(h);
      cont.append(
        el('span', '', contLabel),
        el('span', '', tr('pageBadge')(pageIndex + 1, totalPages)),
      );
      copy.appendChild(cont);
    }

    const colsWrap = el('div', 'ebp-sheet-cols');
    colsWrap.style.gridTemplateColumns = `repeat(${plan.colCount}, minmax(0, 1fr))`;
    colsWrap.style.columnGap = `${plan.colGap}pt`;

    for (const colStanzas of pageObj.cols) {
      const colEl = el('div', 'ebp-sheet-col');
      for (const st of colStanzas) {
        const block = el('div', 'ebp-sheet-stanza' + (st.chorus ? ' is-chorus' : ''));
        block.style.marginBottom = `${plan.stanzaGap}pt`;
        if (st.label) {
          const lbl = el('div', 'ebp-sheet-lbl', st.label);
          lbl.style.fontSize = `${plan.labelSize}pt`;
          lbl.style.color = st.chorus ? pal.accent : pal.muted;
          lbl.style.marginBottom = `${Math.max(2, plan.labelStep - plan.labelSize)}pt`;
          block.appendChild(lbl);
        }
        const pEl = el('div', 'ebp-sheet-lines');
        pEl.style.fontSize = `${plan.fontSize}pt`;
        pEl.style.lineHeight = String(plan.leading);
        pEl.style.color = st.chorus ? pal.accent : pal.ink;
        pEl.style.fontStyle = st.chorus ? 'italic' : 'normal';
        st.lines.forEach((line, idx) => {
          if (idx > 0) pEl.appendChild(document.createElement('br'));
          pEl.appendChild(document.createTextNode(line));
        });
        block.appendChild(pEl);
        colEl.appendChild(block);
      }
      colsWrap.appendChild(colEl);
    }
    copy.appendChild(colsWrap);

    if (p.includeFooter) {
      const foot = el('div', 'ebp-sheet-foot');
      foot.style.color = pal.muted;
      const leftTxt = `himnarioebp.com · ${kindLabel(h)}`;
      const rightTxt = totalPages > 1 ? tr('pageBadge')(pageIndex + 1, totalPages) : '';
      foot.appendChild(el('span', '', leftTxt));
      if (rightTxt) foot.appendChild(el('span', '', rightTxt));
      copy.appendChild(foot);
    }

    return copy;
  }

  function buildSheetsFragment(h, plan, p) {
    const frag = document.createDocumentFragment();
    const pal = getInkPalette(p.ink);
    const total = plan.pages.length;

    plan.pages.forEach((pg, idx) => {
      const sheet = el('div', 'ebp-print-page' + (plan.isTwoUp ? ' is-two-up' : ''));
      sheet.style.setProperty('--sheet-w', `${plan.spec.w}pt`);
      sheet.style.setProperty('--sheet-h', `${plan.spec.h}pt`);
      sheet.appendChild(buildCopyDom(h, pg, idx, total, plan, p));
      if (plan.isTwoUp) {
        const cut = el('div', 'ebp-sheet-cut');
        cut.style.borderLeftColor = pal.cut;
        sheet.appendChild(cut);
        sheet.appendChild(buildCopyDom(h, pg, idx, total, plan, p));
      }
      frag.appendChild(sheet);
    });
    return frag;
  }

  // ── Hidden Print Root & Dynamic @page Rule (Powers Ctrl+P & Imprimir!) ──
  const printStyleEl = document.createElement('style');
  printStyleEl.id = 'ebp-print-page-style';
  document.head.appendChild(printStyleEl);

  const printRoot = el('div', 'ebp-print-root');
  printRoot.id = 'ebp-print-root';
  printRoot.setAttribute('aria-hidden', 'true');
  document.body.appendChild(printRoot);

  let activeHymn = null;
  let lastPlan = null;

  function syncPrintSheet(h = activeHymn, p = prefs) {
    if (!h) {
      document.body.classList.remove('has-hymn-print-sheet');
      printRoot.replaceChildren();
      printStyleEl.textContent = '';
      return null;
    }
    const effective = { ...p };
    if (!effective.customLeading && window.EBPApp?.getTypography) {
      const typo = window.EBPApp.getTypography();
      if (Number.isFinite(typo?.leading)) {
        effective.leading = clamp(roundStep05(typo.leading), 0.85, 2.80);
      }
    }
    const plan = computePlan(h, effective);
    printStyleEl.textContent = `@media print { @page { size: ${plan.spec.cssSize}; margin: 0; } }`;
    printRoot.replaceChildren(buildSheetsFragment(h, plan, effective));
    document.body.classList.add('has-hymn-print-sheet');
    lastPlan = plan;
    return plan;
  }

  // ── Multi-Page High-DPI Canvas -> %PDF-1.4 Builder (Exact Match!) ──
  function drawCopyToCanvas(ctx, offsetX, h, pageObj, pageIndex, totalPages, plan, p) {
    const pal = getInkPalette(p.ink);
    const alignLeft = p.align === 'left';
    const xBase = offsetX + plan.spec.padX;
    const xCenter = offsetX + plan.spec.copyW / 2;

    ctx.textBaseline = 'top';
    ctx.textAlign = alignLeft ? 'left' : 'center';
    const headX = alignLeft ? xBase : xCenter;

    if (plan.hasHeader && pageIndex === 0) {
      let y = plan.spec.padTop;
      if (p.includeEyebrow) {
        ctx.fillStyle = pal.muted;
        ctx.font = `600 ${plan.eyebrowSize}px 'Host Grotesk', Arial, sans-serif`;
        ctx.fillText(`${tr('brandHeader')} · ${kindLabel(h)}`, headX, y);
        y += plan.eyebrowSize + (plan.titleLines.length || plan.metaLines.length ? 7 : 6);
      }

      if (plan.titleLines.length) {
        ctx.fillStyle = pal.accent;
        ctx.font = canvasFontSpec(p.font, plan.titleSize, false, true);
        for (const tl of plan.titleLines) {
          ctx.fillText(tl, headX, y);
          y += plan.titleLineH;
        }
      }

      if (plan.metaLines.length) {
        if (plan.titleLines.length || p.includeEyebrow) y += 5;
        ctx.fillStyle = pal.muted;
        ctx.font = `500 ${plan.metaSize}px 'Host Grotesk', Arial, sans-serif`;
        for (const ml of plan.metaLines) {
          ctx.fillText(ml, headX, y);
          y += plan.metaSize * 1.32;
        }
      }

      if (p.includeRule) {
        const ruleY = plan.headerBottomY - (plan.isTwoUp ? 9 : 11);
        ctx.strokeStyle = pal.rule;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(xBase, ruleY);
        ctx.lineTo(offsetX + plan.spec.copyW - plan.spec.padX, ruleY);
        ctx.stroke();
      }
    } else if ((p.includeTitle || p.includeEyebrow) && pageIndex > 0) {
      const y = plan.spec.padTop;
      ctx.fillStyle = pal.muted;
      ctx.font = `600 8px 'Host Grotesk', Arial, sans-serif`;
      ctx.textAlign = 'left';
      const contLabel = p.includeEyebrow && p.includeTitle
        ? `${kindLabel(h)} · ${h.title || ''}`
        : p.includeTitle
          ? (h.title || '')
          : kindLabel(h);
      ctx.fillText(contLabel, xBase, y);
      ctx.textAlign = 'right';
      ctx.fillText(tr('pageBadge')(pageIndex + 1, totalPages), offsetX + plan.spec.copyW - plan.spec.padX, y);
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(xBase, y + 12);
      ctx.lineTo(offsetX + plan.spec.copyW - plan.spec.padX, y + 12);
      ctx.stroke();
    }

    ctx.textAlign = alignLeft ? 'left' : 'center';
    pageObj.cols.forEach((colStanzas, colIdx) => {
      const colLeft = xBase + colIdx * (plan.colW + plan.colGap);
      const colX = alignLeft ? colLeft : colLeft + plan.colW / 2;
      for (const st of colStanzas) {
        if (st.label) {
          ctx.fillStyle = st.chorus ? pal.accent : pal.muted;
          ctx.font = `700 ${plan.labelSize}px 'Host Grotesk', Arial, sans-serif`;
          ctx.fillText(st.label, colX, st.labelY);
        }
        ctx.fillStyle = st.chorus ? pal.accent : pal.ink;
        ctx.font = canvasFontSpec(p.font, plan.fontSize, st.chorus, false);
        let ly = st.linesStartY;
        for (const line of st.lines) {
          ctx.fillText(line, colX, ly);
          ly += plan.lineStep;
        }
      }
    });

    if (p.includeFooter) {
      const fy = plan.spec.h - plan.spec.padBot - 9;
      ctx.fillStyle = pal.muted;
      ctx.font = `500 8px 'Host Grotesk', Arial, sans-serif`;
      if (totalPages > 1) {
        ctx.textAlign = 'left';
        ctx.fillText(`himnarioebp.com · ${kindLabel(h)}`, xBase, fy);
        ctx.textAlign = 'right';
        ctx.fillText(tr('pageBadge')(pageIndex + 1, totalPages), offsetX + plan.spec.copyW - plan.spec.padX, fy);
      } else {
        ctx.textAlign = alignLeft ? 'left' : 'center';
        ctx.fillText(`himnarioebp.com · ${kindLabel(h)}`, headX, fy);
      }
    }
  }

  async function buildPdfBlob(h, plan, p) {
    try { await document.fonts?.ready; } catch {}
    const scale = 3.5;
    const renderCanvas = document.createElement('canvas');
    renderCanvas.width = Math.round(plan.spec.w * scale);
    renderCanvas.height = Math.round(plan.spec.h * scale);
    const rctx = renderCanvas.getContext('2d');
    const pal = getInkPalette(p.ink);
    const total = plan.pages.length;
    const pageJpegs = [];

    for (let i = 0; i < total; i++) {
      rctx.setTransform(scale, 0, 0, scale, 0, 0);
      rctx.fillStyle = '#ffffff';
      rctx.fillRect(0, 0, plan.spec.w, plan.spec.h);
      drawCopyToCanvas(rctx, 0, h, plan.pages[i], i, total, plan, p);
      if (plan.isTwoUp) {
        drawCopyToCanvas(rctx, plan.spec.copyW, h, plan.pages[i], i, total, plan, p);
        rctx.save();
        rctx.setLineDash([5, 4]);
        rctx.strokeStyle = pal.cut;
        rctx.lineWidth = 0.8;
        rctx.beginPath();
        rctx.moveTo(plan.spec.copyW, 12);
        rctx.lineTo(plan.spec.copyW, plan.spec.h - 12);
        rctx.stroke();
        rctx.restore();
      }
      const dataUrl = renderCanvas.toDataURL('image/jpeg', 0.96);
      const bin = atob(dataUrl.split(',')[1]);
      const bytes = new Uint8Array(bin.length);
      for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
      pageJpegs.push(bytes);
    }

    // Assemble valid multi-page %PDF-1.4 document
    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let length = 0;
    const add = b => {
      const u8 = typeof b === 'string' ? enc.encode(b) : b;
      chunks.push(u8);
      length += u8.length;
    };
    const obj = (id, body) => {
      offsets[id] = length;
      add(`${id} 0 obj\n${body}\nendobj\n`);
    };

    const pageIds = pageJpegs.map((_, idx) => 3 + idx * 3);
    add('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);

    const pw = plan.spec.w.toFixed(2);
    const ph = plan.spec.h.toFixed(2);
    pageJpegs.forEach((bytes, idx) => {
      const pageId = 3 + idx * 3;
      const imgId = pageId + 1;
      const contentId = pageId + 2;
      obj(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`);
      offsets[imgId] = length;
      add(`${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${renderCanvas.width} /Height ${renderCanvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
      add(bytes);
      add('\nendstream\nendobj\n');
      const cmds = `q\n${pw} 0 0 ${ph} 0 0 cm\n/Im0 Do\nQ\n`;
      obj(contentId, `<< /Length ${enc.encode(cmds).length} >>\nstream\n${cmds}endstream`);
    });

    const totalObjs = 2 + pageJpegs.length * 3;
    const xref = length;
    add(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
    for (let id = 1; id <= totalObjs; id++) {
      add(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
    }
    add(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  // ── Build Modern Studio Modal UI ────────────────────────────────────────
  const modal = el('dialog', 'share-dialog pdf-dialog');
  modal.setAttribute('aria-labelledby', 'pdf-heading');

  const shell = el('div', 'pdf-studio-shell');

  // Header
  const head = el('div', 'pdf-studio-head');
  const headLeft = el('div', 'pdf-studio-head-copy');
  const titleEl = el('h2', '', tr('heading'));
  titleEl.id = 'pdf-heading';
  const subEl = el('p', 'pdf-studio-sub', '');
  headLeft.append(titleEl, subEl);
  const closeBtn = el('button', 'pdf-close-btn');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', tr('closeLabel'));
  closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  closeBtn.onclick = () => modal.close();
  head.append(headLeft, closeBtn);

  // Split Body: Left Controls + Right Live Paper Stage
  const body = el('div', 'pdf-studio-body');
  const sidebar = el('aside', 'pdf-sidebar');
  const stage = el('div', 'pdf-stage');
  const stageViewport = el('div', 'pdf-stage-viewport');
  const stageSheets = el('div', 'pdf-stage-sheets');
  const stageTip = el('p', 'pdf-stage-tip', tr('stageTip'));
  stageViewport.appendChild(stageSheets);
  stage.append(stageViewport, stageTip);

  function makeSegGroup(name, options, onSelect) {
    const seg = el('div', 'pdf-seg');
    seg.setAttribute('role', 'group');
    const btns = [];
    for (const opt of options) {
      const b = el('button', 'pdf-seg-btn');
      b.type = 'button';
      b.dataset.segVal = String(opt.value);
      if (opt.svg) b.innerHTML = `${opt.svg}<span></span>`;
      const sp = b.querySelector('span') || b;
      sp.textContent = opt.label;
      b.addEventListener('click', () => onSelect(opt.value));
      seg.appendChild(b);
      btns.push(b);
    }
    return { seg, btns };
  }

  function makeSection(labelKey) {
    const sec = el('div', 'pdf-ctrl-sec');
    const lbl = el('p', 'pdf-ctrl-sec-lbl', tr(labelKey));
    lbl.dataset.pdfI18n = labelKey;
    sec.appendChild(lbl);
    return sec;
  }

  // 1. Layout section
  const secLayout = makeSection('secLayout');
  const formatRow = el('div', 'pdf-ctrl-row');
  const formatLbl = el('span', 'pdf-ctrl-lbl', tr('lblFormat')); formatLbl.dataset.pdfI18n = 'lblFormat';
  const formatSeg = makeSegGroup('layout', [
    { value: 'single', label: tr('optSingle') },
    { value: 'two-up', label: tr('optTwoUp') },
  ], v => { prefs.layout = v; savePrefs(); updateAll(); });
  formatRow.append(formatLbl, formatSeg.seg);

  const colsRow = el('div', 'pdf-ctrl-row');
  const colsLbl = el('span', 'pdf-ctrl-lbl', tr('lblCols')); colsLbl.dataset.pdfI18n = 'lblCols';
  const colsSeg = makeSegGroup('columns', [
    { value: 1, label: tr('optCol1') },
    { value: 2, label: tr('optCol2') },
  ], v => { prefs.columns = Number(v); savePrefs(); updateAll(); });
  colsRow.append(colsLbl, colsSeg.seg);

  const paperRow = el('div', 'pdf-ctrl-row');
  const paperLbl = el('span', 'pdf-ctrl-lbl', tr('lblPaper')); paperLbl.dataset.pdfI18n = 'lblPaper';
  const paperSeg = makeSegGroup('paper', [
    { value: 'letter', label: tr('optLetter') },
    { value: 'a4', label: tr('optA4') },
  ], v => { prefs.paper = v; savePrefs(); updateAll(); });
  paperRow.append(paperLbl, paperSeg.seg);

  const paperNoteEl = el('p', 'pdf-paper-note', tr('paperNoteLetterSingle'));

  secLayout.append(formatRow, colsRow, paperRow, paperNoteEl);

  // 2. Typography section (All reader font features!)
  const secType = makeSection('secType');

  // Font Family visual cards
  const fontGrid = el('div', 'pdf-font-grid');
  fontGrid.setAttribute('role', 'group');
  const fontBtns = [];
  for (const [key, info] of Object.entries(FONTS)) {
    const fb = el('button', 'pdf-font-card');
    fb.type = 'button';
    fb.dataset.fontKey = key;
    const sample = el('span', 'pdf-font-aa', 'Aa');
    sample.style.fontFamily = info.css;
    const name = el('strong', '', getLang() === 'en' ? info.en : info.es);
    const sub = el('small', '', getLang() === 'en' ? info.subEn : info.subEs);
    fb.append(sample, name, sub);
    fb.addEventListener('click', () => { prefs.font = key; savePrefs(); updateAll(); });
    fontGrid.appendChild(fb);
    fontBtns.push(fb);
  }
  secType.appendChild(fontGrid);

  // Font Size slider + -/+ + numeric badge + Auto-fit & Match Reader shortcuts
  const sizeGroup = el('div', 'pdf-slider-group');
  const sizeHead = el('div', 'pdf-slider-head');
  const sizeLbl = el('span', 'pdf-ctrl-lbl', tr('lblSize')); sizeLbl.dataset.pdfI18n = 'lblSize';
  const sizeValWrap = el('label', 'pdf-num-pill');
  const sizeNum = el('input');
  sizeNum.type = 'number'; sizeNum.min = '7'; sizeNum.max = '36'; sizeNum.step = '0.5'; sizeNum.id = 'pdf-font';
  sizeNum.setAttribute('aria-label', tr('lblSize'));
  sizeValWrap.append(sizeNum, el('span', '', 'pt'));
  sizeHead.append(sizeLbl, sizeValWrap);

  const sizeTrack = el('div', 'pdf-slider-row');
  const sizeMinus = el('button', 'pdf-step-btn', '−'); sizeMinus.type = 'button';
  const sizeRange = el('input', 'pdf-range'); sizeRange.type = 'range'; sizeRange.min = '7'; sizeRange.max = '36'; sizeRange.step = '0.5';
  const sizePlus = el('button', 'pdf-step-btn', '+'); sizePlus.type = 'button';
  sizeTrack.append(sizeMinus, sizeRange, sizePlus);

  const sizeShortcuts = el('div', 'pdf-shortcut-row');
  const autoFitBtn = el('button', 'pdf-chip-btn', tr('btnAutoFit')); autoFitBtn.type = 'button'; autoFitBtn.dataset.pdfI18n = 'btnAutoFit';
  const matchReaderBtn = el('button', 'pdf-chip-btn', tr('btnMatchReader')); matchReaderBtn.type = 'button'; matchReaderBtn.dataset.pdfI18n = 'btnMatchReader';
  sizeShortcuts.append(autoFitBtn, matchReaderBtn);
  sizeGroup.append(sizeHead, sizeTrack, sizeShortcuts);
  secType.appendChild(sizeGroup);

  // Leading (Interlineado) slider + -/+
  const leadGroup = el('div', 'pdf-slider-group');
  const leadHead = el('div', 'pdf-slider-head');
  const leadLblWrap = el('span', 'pdf-ctrl-lbl pdf-lbl-ico');
  leadLblWrap.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4v16m0-16-2.5 2.5M5 4l2.5 2.5M5 20l-2.5-2.5M5 20l2.5-2.5"/><path d="M12.5 10 15.5 3.5 18.5 10m-5-2h4"/><path d="M12.5 20.5 15.5 14 18.5 20.5m-5-2h4"/><path d="M10.5 11.8h10"/></svg><span></span>';
  const leadLbl = leadLblWrap.querySelector('span');
  leadLbl.textContent = tr('lblLeading');
  leadLbl.dataset.pdfI18n = 'lblLeading';
  const leadVal = el('span', 'pdf-val-badge', '1.38×');
  leadHead.append(leadLblWrap, leadVal);

  const leadTrack = el('div', 'pdf-slider-row');
  const leadMinus = el('button', 'pdf-step-btn', '−'); leadMinus.type = 'button';
  const leadRange = el('input', 'pdf-range'); leadRange.type = 'range'; leadRange.min = '0.85'; leadRange.max = '2.80'; leadRange.step = '0.05';
  const leadPlus = el('button', 'pdf-step-btn', '+'); leadPlus.type = 'button';
  leadTrack.append(leadMinus, leadRange, leadPlus);
  leadGroup.append(leadHead, leadTrack);
  secType.appendChild(leadGroup);

  // Alignment segmented control
  const alignRow = el('div', 'pdf-ctrl-row');
  const alignLbl = el('span', 'pdf-ctrl-lbl', tr('lblAlign')); alignLbl.dataset.pdfI18n = 'lblAlign';
  const ALIGN_CENTER_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M5 18h14"/></svg>';
  const ALIGN_LEFT_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h14"/></svg>';
  const alignSeg = makeSegGroup('align', [
    { value: 'center', label: tr('optCenter'), svg: ALIGN_CENTER_SVG },
    { value: 'left', label: tr('optLeft'), svg: ALIGN_LEFT_SVG },
  ], v => { prefs.align = v; savePrefs(); updateAll(); });
  alignRow.append(alignLbl, alignSeg.seg);
  secType.appendChild(alignRow);

  // 3. Style & Content section
  const secStyle = makeSection('secStyle');
  const inkRow = el('div', 'pdf-ctrl-row');
  const inkLbl = el('span', 'pdf-ctrl-lbl', tr('lblInk')); inkLbl.dataset.pdfI18n = 'lblInk';
  const inkSeg = makeSegGroup('ink', [
    { value: 'classic', label: tr('optClassic') },
    { value: 'mono', label: tr('optMono') },
  ], v => { prefs.ink = v; savePrefs(); updateAll(); });
  inkRow.append(inkLbl, inkSeg.seg);
  secStyle.appendChild(inkRow);

  function makeToggle(id, labelKey, onChange) {
    const lbl = el('label', 'pdf-check-row');
    const cb = el('input'); cb.type = 'checkbox'; cb.id = id;
    cb.addEventListener('change', () => onChange(cb.checked));
    const span = el('span', '', tr(labelKey)); span.dataset.pdfI18n = labelKey;
    lbl.append(cb, span);
    return { lbl, cb };
  }

  const fitToggle = makeToggle('pdf-fit-one', 'chkFit', v => { prefs.fitOnePage = v; savePrefs(); updateAll(); });
  const titleToggle = makeToggle('pdf-include-title', 'chkTitle', v => { prefs.includeTitle = v; savePrefs(); updateAll(); });
  const eyebrowToggle = makeToggle('pdf-include-eyebrow', 'chkEyebrow', v => { prefs.includeEyebrow = v; savePrefs(); updateAll(); });
  const ruleToggle = makeToggle('pdf-include-rule', 'chkRule', v => { prefs.includeRule = v; savePrefs(); updateAll(); });
  const metaToggle = makeToggle('pdf-include-meta', 'chkMeta', v => { prefs.includeMeta = v; savePrefs(); updateAll(); });
  const footerToggle = makeToggle('pdf-include-footer', 'chkFooter', v => { prefs.includeFooter = v; savePrefs(); updateAll(); });
  const checksWrap = el('div', 'pdf-checks');
  checksWrap.append(fitToggle.lbl, titleToggle.lbl, eyebrowToggle.lbl, ruleToggle.lbl, metaToggle.lbl, footerToggle.lbl);
  secStyle.appendChild(checksWrap);

  const resetBtn = el('button', 'pdf-reset-btn', tr('btnReset'));
  resetBtn.type = 'button';
  resetBtn.dataset.pdfI18n = 'btnReset';
  resetBtn.addEventListener('click', () => {
    prefs = { ...DEFAULTS };
    savePrefs();
    updateAll();
  });

  sidebar.append(secLayout, secType, secStyle, resetBtn);
  body.append(sidebar, stage);

  // Sticky Footer Actions
  const footer = el('div', 'pdf-studio-foot');
  const statusOut = el('output', 'pdf-fit-status');
  statusOut.setAttribute('aria-live', 'polite');
  const actBtns = el('div', 'pdf-actions');
  const printBtn = el('button', 'pdf-btn-secondary');
  printBtn.type = 'button';
  printBtn.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg><span>${tr('btnPrint')}</span>`;
  const downloadBtn = el('button', 'pdf-btn-primary');
  downloadBtn.type = 'button';
  downloadBtn.innerHTML = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>${tr('btnDownload')}</span>`;
  actBtns.append(printBtn, downloadBtn);
  footer.append(statusOut, actBtns);

  shell.append(head, body, footer);
  modal.appendChild(shell);
  document.body.appendChild(modal);

  // ── Control Bindings ────────────────────────────────────────────────────
  function setFontSize(v) {
    if (!Number.isFinite(v)) return;
    prefs.fontSize = clamp(roundHalf(v), 7, 36);
    savePrefs();
    updateAll();
  }
  function setLeading(v) {
    if (!Number.isFinite(v)) return;
    prefs.leading = clamp(roundStep05(v), 0.85, 2.80);
    prefs.customLeading = true;
    savePrefs();
    updateAll();
  }

  sizeMinus.onclick = () => setFontSize((lastPlan?.fontSize || prefs.fontSize) - 0.5);
  sizePlus.onclick = () => setFontSize(prefs.fontSize + 0.5);
  sizeRange.oninput = () => setFontSize(Number(sizeRange.value));
  sizeNum.onchange = () => setFontSize(Number(sizeNum.value));

  leadMinus.onclick = () => setLeading(prefs.leading - 0.05);
  leadPlus.onclick = () => setLeading(prefs.leading + 0.05);
  leadRange.oninput = () => setLeading(Number(leadRange.value));

  autoFitBtn.onclick = () => {
    if (!activeHymn) return;
    prefs.fitOnePage = true;
    prefs.fontSize = findMaxOnePageSize(activeHymn, prefs, 30);
    savePrefs();
    updateAll();
  };

  matchReaderBtn.onclick = () => {
    const typo = window.EBPApp?.getTypography?.();
    if (typo) {
      prefs.font = 'newsreader';
      if (Number.isFinite(typo.size)) prefs.fontSize = clamp(roundHalf(typo.size * 0.56), 8, 32);
      if (Number.isFinite(typo.leading)) {
        prefs.leading = clamp(roundStep05(typo.leading), 0.85, 2.80);
        prefs.customLeading = true;
      }
      savePrefs();
      updateAll();
    }
  };

  printBtn.onclick = () => {
    if (!activeHymn) return;
    syncPrintSheet(activeHymn, prefs);
    window.print();
  };

  let downloading = false;
  downloadBtn.onclick = async () => {
    if (!activeHymn || downloading) return;
    downloading = true;
    const sp = downloadBtn.querySelector('span');
    if (sp) sp.textContent = tr('btnGenerating');
    downloadBtn.disabled = true;
    try {
      const plan = syncPrintSheet(activeHymn, prefs) || computePlan(activeHymn, prefs);
      const blob = await buildPdfBlob(activeHymn, plan, prefs);
      const url = URL.createObjectURL(blob);
      const a = el('a');
      a.href = url;
      const safeName = (`${kindLabel(activeHymn)} - ${activeHymn.title || ''}`).replace(/[<>:"/\\|?*\x00-\x1f]/g, '').slice(0, 150) || 'himno';
      a.download = `${safeName}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } finally {
      downloading = false;
      downloadBtn.disabled = false;
      if (sp) sp.textContent = tr('btnDownload');
    }
  };

  function scalePreviewSheets() {
    if (!modal.open || !lastPlan) return;
    const cs = getComputedStyle(stageViewport);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const vpW = Math.max(200, stageViewport.clientWidth - padX - 16);
    const vpH = Math.max(220, stageViewport.clientHeight - padY - 12);
    // Convert pt -> CSS px (96 / 72 = 1.3333)
    const rawW = lastPlan.spec.w * (96 / 72);
    const rawH = lastPlan.spec.h * (96 / 72);
    const fitW = vpW / rawW;
    const fitH = lastPlan.pages.length === 1 ? (vpH / rawH) : fitW;
    const scale = clamp(Math.min(fitW, fitH, 1.02), 0.22, 1.02);

    stageSheets.querySelectorAll('.pdf-sheet-frame').forEach(frame => {
      frame.style.width = `${Math.floor(rawW * scale)}px`;
      frame.style.height = `${Math.floor(rawH * scale)}px`;
      const inner = frame.firstElementChild;
      if (inner) inner.style.transform = `scale(${scale})`;
    });
  }

  function syncSegActive(segObj, val) {
    segObj.btns.forEach(b => {
      const on = b.dataset.segVal === String(val);
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function syncControlsUI(plan) {
    const isEn = getLang() === 'en';
    titleEl.textContent = tr('heading');
    closeBtn.setAttribute('aria-label', tr('closeLabel'));
    stageTip.textContent = tr('stageTip');
    if (activeHymn) subEl.textContent = `${kindLabel(activeHymn)} · ${activeHymn.title || ''}`;

    modal.querySelectorAll('[data-pdf-i18n]').forEach(n => {
      const k = n.dataset.pdfI18n;
      if (k) n.textContent = tr(k);
    });
    const setSegLabels = (segObj, keys) => {
      segObj.btns.forEach((b, i) => {
        const sp = b.querySelector('span') || b;
        sp.textContent = tr(keys[i]);
      });
    };
    setSegLabels(formatSeg, ['optSingle', 'optTwoUp']);
    setSegLabels(colsSeg, ['optCol1', 'optCol2']);
    setSegLabels(paperSeg, ['optLetter', 'optA4']);
    setSegLabels(alignSeg, ['optCenter', 'optLeft']);
    setSegLabels(inkSeg, ['optClassic', 'optMono']);

    fontBtns.forEach(fb => {
      const info = FONTS[fb.dataset.fontKey];
      const on = fb.dataset.fontKey === prefs.font;
      fb.classList.toggle('is-active', on);
      fb.setAttribute('aria-pressed', String(on));
      if (info) {
        fb.querySelector('strong').textContent = isEn ? info.en : info.es;
        fb.querySelector('small').textContent = isEn ? info.subEn : info.subEs;
      }
    });

    syncSegActive(formatSeg, prefs.layout);
    syncSegActive(colsSeg, prefs.columns);
    syncSegActive(paperSeg, prefs.paper);
    syncSegActive(alignSeg, prefs.align);
    syncSegActive(inkSeg, prefs.ink);

    const shownPt = plan ? plan.fontSize : prefs.fontSize;
    sizeRange.value = String(shownPt);
    sizeNum.value = String(shownPt);
    sizeRange.style.setProperty('--pct', `${((shownPt - 7) / (36 - 7)) * 100}%`);
    sizeMinus.disabled = shownPt <= 7;
    sizePlus.disabled = prefs.fontSize >= 36;

    leadRange.value = prefs.leading.toFixed(2);
    leadVal.textContent = `${prefs.leading.toFixed(2)}×`;
    leadRange.style.setProperty('--pct', `${((prefs.leading - 0.85) / (2.80 - 0.85)) * 100}%`);
    leadMinus.disabled = prefs.leading <= 0.855;
    leadPlus.disabled = prefs.leading >= 2.795;

    fitToggle.cb.checked = prefs.fitOnePage;
    titleToggle.cb.checked = prefs.includeTitle;
    eyebrowToggle.cb.checked = prefs.includeEyebrow;
    ruleToggle.cb.checked = prefs.includeRule;
    metaToggle.cb.checked = prefs.includeMeta;
    footerToggle.cb.checked = prefs.includeFooter;

    const isTwoUp = prefs.layout === 'two-up';
    paperNoteEl.textContent = prefs.paper === 'a4'
      ? tr(isTwoUp ? 'paperNoteA4TwoUp' : 'paperNoteA4Single')
      : tr(isTwoUp ? 'paperNoteLetterTwoUp' : 'paperNoteLetterSingle');

    const pSp = printBtn.querySelector('span');
    if (pSp) pSp.textContent = tr('btnPrint');
    const dSp = downloadBtn.querySelector('span');
    if (dSp && !downloading) dSp.textContent = tr('btnDownload');

    if (plan) {
      const countText = plan.isTwoUp
        ? tr('twoCopies')
        : plan.pages.length === 1
          ? tr('pageSingular')
          : tr('pagePlural')(plan.pages.length);
      const paperTxt = prefs.paper === 'a4' ? tr('paperShortA4') : tr('paperShortLetter');
      const parts = [countText, paperTxt, `${plan.fontSize} pt`, `${prefs.leading.toFixed(2)}×`];
      if (plan.wasShrunk) parts.push(tr('shrunkNote'));
      statusOut.textContent = parts.join(' · ');
    }
  }

  function updateAll() {
    if (!activeHymn) return;
    const plan = syncPrintSheet(activeHymn, prefs);
    syncControlsUI(plan);
    if (modal.open && plan) {
      stageSheets.replaceChildren();
      const frag = buildSheetsFragment(activeHymn, plan, prefs);
      [...frag.children].forEach(sheetEl => {
        const frame = el('div', 'pdf-sheet-frame');
        frame.appendChild(sheetEl);
        stageSheets.appendChild(frame);
      });
      requestAnimationFrame(scalePreviewSheets);
    }
  }

  let opener = null;
  modal.addEventListener('click', e => {
    if (e.target === modal) {
      const r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
    }
  });
  modal.addEventListener('close', () => opener?.focus?.({ preventScroll: true }));

  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => scalePreviewSheets()).observe(stageViewport);
  }
  window.addEventListener('resize', () => scalePreviewSheets(), { passive: true });

  // Sync automatically with active hymn & reader typography so Ctrl+P ALWAYS matches!
  window.addEventListener('ebp:hymnchange', ev => {
    activeHymn = ev?.detail?.hymn || null;
    syncPrintSheet(activeHymn, prefs);
  });

  window.addEventListener('ebp:typography-change', () => {
    if (activeHymn && !prefs.customLeading) {
      syncPrintSheet(activeHymn, prefs);
    }
  });

  window.addEventListener('beforeprint', () => {
    const h = activeHymn || window.EBPApp?.getCurrentHymn?.() || null;
    if (h) {
      activeHymn = h;
      syncPrintSheet(h, prefs);
    }
  });

  window.addEventListener('ebp:langchange', () => {
    if (activeHymn) updateAll();
    else syncControlsUI(null);
  });

  // Re-measure cleanly once Google Fonts (Newsreader & Host Grotesk) finish loading
  document.fonts?.ready?.then(() => {
    if (activeHymn) updateAll();
  });

  window.EBPPDF = {
    open(h) {
      if (!h) return;
      activeHymn = h;
      opener = document.activeElement;
      if (!prefs.customLeading && window.EBPApp?.getTypography) {
        const typo = window.EBPApp.getTypography();
        if (Number.isFinite(typo?.leading)) prefs.leading = clamp(roundStep05(typo.leading), 0.85, 2.80);
      }
      if (!modal.open) modal.showModal();
      updateAll();
    },
    syncPrint() {
      const h = activeHymn || window.EBPApp?.getCurrentHymn?.() || null;
      if (h) { activeHymn = h; return syncPrintSheet(h, prefs); }
      return null;
    },
  };

  // Hydrate immediately if library.js opened a hymn before pdf-export.js executed
  const initialHymn = window.EBPApp?.getCurrentHymn?.();
  if (initialHymn) {
    activeHymn = initialHymn;
    syncPrintSheet(activeHymn, prefs);
  }
})();
