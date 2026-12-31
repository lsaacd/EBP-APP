/**
 * pdfLayout — Unified pure TypeScript layout engine for the native iOS & Android
 * "Preparar PDF e Imprimir" studio (100% parity with website `docs/js/pdf-export.js`
 * + full Personalizar Texto customization: Centrado / Bloque / Himnario,
 * hanging verse numbers & CORO:, repeat mark styles, bold text, tracking & margins).
 *
 * Single source of truth driving:
 *  1. Apple Native `PDFKit` (`UIGraphicsPDFRenderer` + `PDFView` + `QLPreviewController` + AirPrint)
 *  2. Fallback `react-native-svg` multi-page preview
 *  3. Fallback `expo-print` multi-page HTML export
 */
import type { NativePdfDrawOp, NativePdfPayload } from '../modules/native-pdf-kit';
import { parseHymnStanzas } from './hymnChorus';
import {
  DEFAULT_READER_REPEAT_MARK_STYLE,
  formatRepeatMarks,
  isValidRepeatMarkStyle,
  type ReaderRepeatMarkStyle,
} from './repeatMarks';

export type PdfFormat = 'single' | 'two-up';
export type PdfPaper = 'letter' | 'a4';
export type PdfFontFamily = 'editorial' | 'classic' | 'modern';
export type PdfAlign = 'center' | 'left';
export type PdfInk = 'classic' | 'mono';
export type PdfEmblem = 'none' | 'crest' | 'logo';
export type PdfStanzaLayout = 'center' | 'block' | 'hymnal';
export type PdfVerseNumberStyle = 'top' | 'margin';
export type PdfChorusStyle = 'match' | 'center' | 'margin';
export type PdfRepeatMarkStyle = ReaderRepeatMarkStyle;

export interface PdfEmblemAssets {
  crestUri?: string | null;
  logoUri?: string | null;
  logoMonoUri?: string | null;
}

export interface PdfEmblemRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfHymn {
  id: string | number;
  number: string | number;
  title: string;
  lyrics?: string;
  author?: string;
  reference?: string;
  categories?: string[];
}

export interface PdfOptions {
  format: PdfFormat;
  columns: 1 | 2;
  paper: PdfPaper;
  font: PdfFontFamily;
  fontSize: number;
  leading: number;
  boldText: boolean;
  letterSpacingPct: number;
  marginOffset: number;
  align: PdfAlign;
  stanzaLayout: PdfStanzaLayout;
  verseNumberStyle: PdfVerseNumberStyle;
  chorusStyle: PdfChorusStyle;
  repeatMarkStyle: PdfRepeatMarkStyle;
  ink: PdfInk;
  emblem: PdfEmblem;
  fitOnePage: boolean;
  includeTitle: boolean;
  includeEyebrow: boolean;
  includeRule: boolean;
  includeMeta: boolean;
  includeFooter: boolean;
}

export interface PageGeometry {
  w: number;
  h: number;
  copyW: number;
  padX: number;
  padTop: number;
  padBot: number;
}

export interface PdfPlacedStanza {
  chorus: boolean;
  label: string;
  gutterLabel: string;
  isMarginRow: boolean;
  isCenteredChorus: boolean;
  lines: string[];
  y: number;
  labelY: number;
  linesStartY: number;
}

export interface PdfPage {
  cols: PdfPlacedStanza[][];
}

export interface PdfInkPalette {
  ink: string;
  accent: string;
  muted: string;
  rule: string;
  cut: string;
}

export interface PdfPlan {
  page: PageGeometry;
  isTwoUp: boolean;
  colCount: 1 | 2;
  colGap: number;
  innerW: number;
  colW: number;
  fontSize: number;
  requestedSize: number;
  leading: number;
  lineStep: number;
  labelSize: number;
  labelStep: number;
  stanzaGap: number;
  gutterW: number;
  gutterGap: number;
  useBlockCenter: boolean;
  blockOffsetX: number;
  blockTextW: number;
  letterSpacingPt: number;
  showInlineTitleNumber: boolean;
  titleSize: number;
  titleLineH: number;
  eyebrowSize: number;
  metaSize: number;
  titleLines: string[];
  metaLines: string[];
  emblemRect: PdfEmblemRect | null;
  headerX: number;
  headerBoxW: number;
  headerStartY: number;
  hasHeader: boolean;
  headerBottomY: number;
  limitY: number;
  pages: PdfPage[];
  fitsOnePage: boolean;
  reduced: boolean;
}

export interface SvgFonts {
  editorial: string;
  classic: string;
  modern: string;
  ui: string;
}

export const PDF_PREFS_STORAGE_KEY = 'ebp-pdf-prefs-v2';

export const PDF_MIN_FONT = 7;
export const PDF_MAX_FONT = 36;
export const PDF_DEFAULT_FONT = 13.5;
export const PDF_MIN_LEADING = 0.85;
export const PDF_MAX_LEADING = 2.80;
export const PDF_DEFAULT_LEADING = 1.38;
export const PDF_MIN_LETTER_SPACING = -10;
export const PDF_MAX_LETTER_SPACING = 20;
export const PDF_MIN_MARGIN_OFFSET = -10;
export const PDF_MAX_MARGIN_OFFSET = 10;

export const PDF_DEFAULT_OPTIONS: PdfOptions = {
  format: 'single',
  columns: 1,
  paper: 'letter',
  font: 'editorial',
  fontSize: PDF_DEFAULT_FONT,
  leading: PDF_DEFAULT_LEADING,
  boldText: false,
  letterSpacingPct: 0,
  marginOffset: 0,
  align: 'center',
  stanzaLayout: 'center',
  verseNumberStyle: 'top',
  chorusStyle: 'match',
  repeatMarkStyle: DEFAULT_READER_REPEAT_MARK_STYLE,
  ink: 'classic',
  emblem: 'none',
  fitOnePage: true,
  includeTitle: true,
  includeEyebrow: false,
  includeRule: false,
  includeMeta: false,
  includeFooter: false,
};

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const roundHalf = (v: number) => Math.round(v * 2) / 2;
const roundStep05 = (v: number) => Math.round(v * 20) / 20;

export function sanitizePdfOptions(raw: unknown): PdfOptions {
  const out: PdfOptions = { ...PDF_DEFAULT_OPTIONS };
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Record<string, unknown>;
  if (r.format === 'single' || r.format === 'two-up') out.format = r.format;
  if (r.columns === 1 || r.columns === 2) out.columns = r.columns;
  if (r.paper === 'letter' || r.paper === 'a4') out.paper = r.paper;
  if (r.font === 'editorial' || r.font === 'classic' || r.font === 'modern') out.font = r.font;
  if (Number.isFinite(Number(r.fontSize))) out.fontSize = clamp(roundHalf(Number(r.fontSize)), PDF_MIN_FONT, PDF_MAX_FONT);
  if (Number.isFinite(Number(r.leading))) out.leading = clamp(roundStep05(Number(r.leading)), PDF_MIN_LEADING, PDF_MAX_LEADING);
  if (typeof r.boldText === 'boolean') out.boldText = r.boldText;
  if (Number.isFinite(Number(r.letterSpacingPct))) {
    out.letterSpacingPct = clamp(Math.round(Number(r.letterSpacingPct)), PDF_MIN_LETTER_SPACING, PDF_MAX_LETTER_SPACING);
  }
  if (Number.isFinite(Number(r.marginOffset))) {
    out.marginOffset = clamp(Math.round(Number(r.marginOffset)), PDF_MIN_MARGIN_OFFSET, PDF_MAX_MARGIN_OFFSET);
  }
  if (r.align === 'center' || r.align === 'left') out.align = r.align;
  if (r.stanzaLayout === 'center' || r.stanzaLayout === 'block' || r.stanzaLayout === 'hymnal') {
    out.stanzaLayout = r.stanzaLayout;
  } else if (out.align === 'left') {
    out.stanzaLayout = 'block';
  }
  if (r.verseNumberStyle === 'top' || r.verseNumberStyle === 'margin') {
    out.verseNumberStyle = r.verseNumberStyle;
  }
  if (r.chorusStyle === 'match' || r.chorusStyle === 'center' || r.chorusStyle === 'margin') {
    out.chorusStyle = r.chorusStyle;
  }
  if (isValidRepeatMarkStyle(r.repeatMarkStyle)) {
    out.repeatMarkStyle = r.repeatMarkStyle;
  }
  if (r.ink === 'classic' || r.ink === 'mono') out.ink = r.ink;
  if (r.emblem === 'none' || r.emblem === 'crest' || r.emblem === 'logo') out.emblem = r.emblem;
  if (typeof r.fitOnePage === 'boolean') out.fitOnePage = r.fitOnePage;
  if (typeof r.includeTitle === 'boolean') out.includeTitle = r.includeTitle;
  if (typeof r.includeEyebrow === 'boolean') out.includeEyebrow = r.includeEyebrow;
  if (typeof r.includeRule === 'boolean') out.includeRule = r.includeRule;
  if (typeof r.includeMeta === 'boolean') out.includeMeta = r.includeMeta;
  if (typeof r.includeFooter === 'boolean') out.includeFooter = r.includeFooter;
  return out;
}

export function pageGeometry(
  format: PdfFormat,
  paper: PdfPaper = 'letter',
  marginOffset = 0,
): PageGeometry {
  const twoUp = format === 'two-up';
  const base: PageGeometry =
    paper === 'a4'
      ? twoUp
        ? { w: 841.89, h: 595.28, copyW: 420.945, padX: 24, padTop: 26, padBot: 26 }
        : { w: 595.28, h: 841.89, copyW: 595.28, padX: 42, padTop: 38, padBot: 36 }
      : twoUp
        ? { w: 792, h: 612, copyW: 396, padX: 24, padTop: 26, padBot: 26 }
        : { w: 612, h: 792, copyW: 612, padX: 44, padTop: 38, padBot: 36 };

  if (!marginOffset) return base;
  const deltaX = marginOffset * (twoUp ? 1.5 : 3.2);
  const minX = twoUp ? 12 : 18;
  const maxX = twoUp ? 42 : 84;
  return {
    ...base,
    padX: Math.round(clamp(base.padX + deltaX, minX, maxX) * 10) / 10,
  };
}

export function paperDimensionsNote(
  paper: PdfPaper,
  format: PdfFormat,
  language: 'es' | 'en' = 'es',
): string {
  const twoUp = format === 'two-up';
  if (paper === 'a4') {
    if (!twoUp) return '8.27 × 11.69 in (210 × 297 mm)';
    return language === 'en'
      ? '11.69 × 8.27 in (297 × 210 mm) · two 5.85 × 8.27 in copies'
      : '11.69 × 8.27 in (297 × 210 mm) · 2 copias de 5.85 × 8.27 in';
  }
  if (!twoUp) return '8.5 × 11 in (215.9 × 279.4 mm)';
  return language === 'en'
    ? '11 × 8.5 in (279.4 × 215.9 mm) · two 5.5 × 8.5 in copies'
    : '11 × 8.5 in (279.4 × 215.9 mm) · 2 copias de 5.5 × 8.5 in';
}

export function getInkPalette(ink: PdfInk): PdfInkPalette {
  if (ink === 'mono') {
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
    cut: '#9c9288',
  };
}

export function hymnKindLabel(hymn: PdfHymn, language: 'es' | 'en' = 'es'): string {
  const isChorus = String(hymn.id).startsWith('E');
  if (language === 'en') {
    return `${isChorus ? 'Chorus' : 'Hymn'} ${hymn.number}`;
  }
  return `${isChorus ? 'Estribillo' : 'Himno'} ${hymn.number}`;
}

export function hymnMetaLine(hymn: PdfHymn): string {
  const cats = Array.isArray(hymn.categories) ? hymn.categories : [];
  return [hymn.author, hymn.reference, ...cats].filter(Boolean).join(' · ');
}

/** Always defaults to 1 column (never auto-switches long hymns to 2 columns). */
export function defaultColumnsFor(_hymn?: PdfHymn): 1 | 2 {
  return 1;
}

// ── Text width estimation (generous serif/sans metrics so lines never clip) ──
const NARROW = new Set("iljtfrI.,;:'!|()[]-’‘¡".split(''));
const WIDE = new Set('mwMW'.split(''));

export function estimateTextWidth(
  text: string,
  size: number,
  bold = false,
  italic = false,
  font: PdfFontFamily = 'editorial',
  letterSpacingPt = 0,
): number {
  let units = 0;
  let charCount = 0;
  for (const ch of text) {
    charCount += 1;
    if (ch === ' ') units += 0.27;
    else if (NARROW.has(ch)) units += 0.30;
    else if (WIDE.has(ch)) units += 0.84;
    else if (ch >= 'A' && ch <= 'Z') units += 0.69;
    else if (/[ÁÉÍÓÚÑÜ¿]/.test(ch)) units += 0.69;
    else units += 0.53;
  }
  const familyScale = font === 'modern' ? 1.03 : font === 'classic' ? 1.02 : 1.0;
  const weight = bold ? 1.08 : 1.0;
  const slant = italic ? 0.98 : 1.0;
  const tracking = charCount > 1 && letterSpacingPt > 0 ? (charCount - 1) * letterSpacingPt : 0;
  return units * size * familyScale * weight * slant + tracking;
}

function wrapLines(
  text: string,
  maxWidth: number,
  size: number,
  bold = false,
  italic = false,
  font: PdfFontFamily = 'editorial',
  letterSpacingPt = 0,
): string[] {
  const words = String(text || '').split(/[ \t\r\n]+/).filter(Boolean);
  if (!words.length) return [''];
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cur && estimateTextWidth(cand, size, bold, italic, font, letterSpacingPt) > maxWidth) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cand;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

interface ParsedStanza {
  chorus: boolean;
  label: string;
  lines: string[];
}

function parseStanzas(hymn: PdfHymn, repeatMarkStyle: PdfRepeatMarkStyle): ParsedStanza[] {
  const formattedLyrics = formatRepeatMarks(hymn.lyrics || '', repeatMarkStyle);
  const parsed = parseHymnStanzas(formattedLyrics);
  const stanzas: ParsedStanza[] = [];
  for (const st of parsed) {
    const lines = st.text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) continue;
    stanzas.push({
      chorus: st.isCoro,
      label: st.isCoro ? st.coroLabel || 'CORO' : String(st.verseNum),
      lines,
    });
  }
  return stanzas;
}

function layoutAtSize(hymn: PdfHymn, fontSizePt: number, opts: PdfOptions): PdfPlan {
  const page = pageGeometry(opts.format, opts.paper, opts.marginOffset);
  const isTwoUp = opts.format === 'two-up';
  const colCount: 1 | 2 = opts.columns === 2 ? 2 : 1;
  const colGap = isTwoUp ? 14 : 24;
  const innerW = page.copyW - page.padX * 2;
  const colW = (innerW - (colCount - 1) * colGap) / colCount;
  const footerReserve = opts.includeFooter ? 28 : 4;
  const limitY = page.h - page.padBot - footerReserve;

  const letterSpacingPt =
    opts.letterSpacingPct > 0
      ? Math.round((opts.letterSpacingPct / 100) * fontSizePt * 0.24 * 100) / 100
      : 0;

  const showInlineTitleNumber =
    opts.includeTitle && (opts.verseNumberStyle === 'margin' || opts.stanzaLayout === 'hymnal');
  const titleText = showInlineTitleNumber
    ? `${hymn.number}\u00A0\u00A0${hymn.title || ''}`
    : hymn.title || '';

  const titleSize = isTwoUp ? 16 : 21;
  const titleLineH = titleSize * 1.18;
  const eyebrowSize = isTwoUp ? 7.5 : 8.5;
  const metaSize = isTwoUp ? 8 : 9;
  const metaText = opts.includeMeta ? hymnMetaLine(hymn) : '';

  const hasMarginChorus = opts.chorusStyle === 'margin';
  const hasMarginVerse = opts.verseNumberStyle === 'margin';
  const useBlockCenter =
    opts.stanzaLayout === 'block' ||
    opts.stanzaLayout === 'hymnal' ||
    hasMarginVerse ||
    hasMarginChorus;
  const headerAlign: PdfAlign = useBlockCenter ? 'center' : opts.align;

  // Small, dignified top-left emblem matching official church letterhead proportions
  // (`EBP-LOGO1.png` 1000x1438 ratio 0.6954 · `ebp-logo-emblem.png` 488x544 ratio 0.8971)
  let emblemRect: PdfEmblemRect | null = null;
  if (opts.emblem === 'crest') {
    const eh = isTwoUp ? 36 : 50;
    const ew = Math.round(eh * (1000 / 1438) * 10) / 10;
    emblemRect = {
      x: page.padX,
      y: Math.max(isTwoUp ? 10 : 12, page.padTop - (isTwoUp ? 4 : 6)),
      width: ew,
      height: eh,
    };
  } else if (opts.emblem === 'logo') {
    const eh = isTwoUp ? 34 : 46;
    const ew = Math.round(eh * (488 / 544) * 10) / 10;
    emblemRect = {
      x: page.padX,
      y: Math.max(isTwoUp ? 10 : 12, page.padTop - (isTwoUp ? 3 : 4)),
      width: ew,
      height: eh,
    };
  }

  let headerX = page.padX;
  let headerBoxW = innerW;
  if (emblemRect) {
    const clearGap = isTwoUp ? 10 : 14;
    if (headerAlign === 'center') {
      const sidePad = emblemRect.width + clearGap;
      headerX = page.padX + sidePad;
      headerBoxW = Math.max(120, innerW - sidePad * 2);
    } else {
      headerX = page.padX + emblemRect.width + clearGap;
      headerBoxW = Math.max(120, innerW - emblemRect.width - clearGap);
    }
  }

  const titleLines = opts.includeTitle
    ? wrapLines(titleText, headerBoxW - 4, titleSize, true, false, opts.font)
    : [];
  const metaLines = metaText
    ? wrapLines(metaText, headerBoxW - 8, metaSize, false, false, 'modern')
    : [];
  const hasHeaderText = Boolean(opts.includeEyebrow || titleLines.length || metaLines.length);
  const hasHeader = Boolean(emblemRect || hasHeaderText || opts.includeRule);

  let rawTextH = 0;
  if (opts.includeEyebrow) rawTextH += eyebrowSize + (titleLines.length || metaLines.length ? 7 : 6);
  if (titleLines.length) rawTextH += titleLines.length * titleLineH;
  if (metaLines.length) rawTextH += (titleLines.length || opts.includeEyebrow ? 5 : 0) + metaLines.length * (metaSize * 1.32);

  // Vertically balance short headers alongside the top-left emblem (official church letterhead feel)
  const headerStartY =
    emblemRect && rawTextH > 0 && rawTextH < emblemRect.height
      ? Math.round((emblemRect.y + (emblemRect.height - rawTextH) * 0.46) * 10) / 10
      : page.padTop;

  const textBottomY = rawTextH > 0 ? headerStartY + rawTextH : page.padTop;
  const emblemBottomY = emblemRect ? emblemRect.y + emblemRect.height : page.padTop;
  const contentBottomY = Math.max(textBottomY, emblemBottomY);

  let headerBottomY = page.padTop;
  if (opts.includeRule) headerBottomY = contentBottomY + (isTwoUp ? 16 : 20);
  else if (hasHeader) headerBottomY = contentBottomY + (isTwoUp ? 14 : 18);

  const lineStep = fontSizePt * opts.leading;
  const labelSize = Math.max(6.5, fontSizePt * 0.66);
  const labelStep = labelSize + Math.max(2.5, fontSizePt * (0.24 + Math.max(0, opts.leading - 0.9) * 0.22));
  const stanzaGap = Math.max(5.5, fontSizePt * (0.50 + Math.max(0, opts.leading - 0.9) * 0.48));

  const stanzas = parseStanzas(hymn, opts.repeatMarkStyle);

  // Measure hanging gutter width cleanly for `1`, `2`, `CORO:`, `2º CORO:`
  let gutterW = 0;
  if (hasMarginChorus) {
    let maxCoroLabelW = estimateTextWidth('CORO:', labelSize, true, false, 'modern', 0.8);
    for (const st of stanzas) {
      if (st.chorus) {
        const w = estimateTextWidth(`${st.label}:`, labelSize, true, false, 'modern', 0.8);
        if (w > maxCoroLabelW) maxCoroLabelW = w;
      }
    }
    gutterW = Math.ceil(Math.max(maxCoroLabelW + 2, fontSizePt * 2.4));
  } else if (hasMarginVerse) {
    gutterW = Math.ceil(Math.max(estimateTextWidth('12', labelSize, true, false, 'modern', 0.5) + 2, fontSizePt * 1.15));
  }
  const gutterGap = gutterW > 0 ? Math.max(6, Math.round(fontSizePt * 0.5)) : 0;
  const blockMaxLineW = Math.max(60, colW - gutterW - gutterGap - 6);

  // Pre-wrap stanzas so we know the exact widest line for optical block centering
  const wrappedStanzas = stanzas.map((st) => {
    const isCenteredChorus = st.chorus && opts.chorusStyle === 'center';
    const isMarginRow =
      (!st.chorus && hasMarginVerse) || (st.chorus && hasMarginChorus);
    const wrapW = isCenteredChorus || (!useBlockCenter && !isMarginRow) ? colW - 6 : blockMaxLineW;
    const wrapped = st.lines.flatMap((l) =>
      wrapLines(l, wrapW, fontSizePt, opts.boldText, st.chorus, opts.font, letterSpacingPt),
    );
    return {
      ...st,
      isCenteredChorus,
      isMarginRow,
      gutterLabel: st.chorus ? `${st.label}:` : st.label,
      wrapped,
    };
  });

  // Compute optical horizontal centering offset for `Bloque` & `Himnario`
  let maxBlockLineW = 0;
  if (useBlockCenter) {
    for (const st of wrappedStanzas) {
      if (st.isCenteredChorus) continue;
      for (const line of st.wrapped) {
        const w = estimateTextWidth(line, fontSizePt, opts.boldText, st.chorus, opts.font, letterSpacingPt);
        if (w > maxBlockLineW) maxBlockLineW = w;
      }
    }
  }
  const blockTextW = useBlockCenter ? Math.min(blockMaxLineW, Math.max(40, maxBlockLineW + 4)) : colW;
  const totalBlockW = Math.min(colW, gutterW + gutterGap + blockTextW);
  const blockOffsetX = useBlockCenter ? Math.max(0, (colW - totalBlockW) * 0.5) : 0;

  const pages: PdfPage[] = [{ cols: Array.from({ length: colCount }, () => []) }];
  let pageIdx = 0;
  let colIdx = 0;
  let y = headerBottomY;

  const colTopForPage = (idx: number) =>
    idx === 0 ? headerBottomY : page.padTop + (opts.includeTitle || opts.includeEyebrow ? 18 : 0);

  function advanceColumn() {
    colIdx += 1;
    if (colIdx >= colCount) {
      colIdx = 0;
      pageIdx += 1;
      pages.push({ cols: Array.from({ length: colCount }, () => []) });
    }
    y = colTopForPage(pageIdx);
  }

  for (const st of wrappedStanzas) {
    const headerH = st.isMarginRow ? 0 : labelStep;
    const blockH = headerH + st.wrapped.length * lineStep;
    const colStart = colTopForPage(pageIdx);
    const avail = limitY - colStart;

    if (y > colStart + 0.5 && y + blockH > limitY && blockH <= avail) {
      advanceColumn();
    }

    if (blockH <= limitY - y + 0.5 || (y <= colTopForPage(pageIdx) + 0.5 && blockH <= avail + 0.5)) {
      const startY = y;
      pages[pageIdx].cols[colIdx].push({
        chorus: st.chorus,
        label: st.label,
        gutterLabel: st.gutterLabel,
        isMarginRow: st.isMarginRow,
        isCenteredChorus: st.isCenteredChorus,
        lines: st.wrapped,
        y: startY,
        labelY: startY,
        linesStartY: startY + headerH,
      });
      y = startY + blockH + stanzaGap;
    } else {
      let remaining = st.wrapped.slice();
      let firstChunk = true;
      while (remaining.length) {
        const curStart = colTopForPage(pageIdx);
        const chunkHeaderH = firstChunk ? headerH : 0;
        if (y > curStart + 0.5 && y + chunkHeaderH + lineStep > limitY) {
          advanceColumn();
        }
        const startY = y;
        const maxLines = Math.max(1, Math.floor((limitY - startY - chunkHeaderH) / lineStep));
        const chunk = remaining.splice(0, maxLines);
        pages[pageIdx].cols[colIdx].push({
          chorus: st.chorus,
          label: firstChunk ? st.label : '',
          gutterLabel: firstChunk ? st.gutterLabel : '',
          isMarginRow: st.isMarginRow,
          isCenteredChorus: st.isCenteredChorus,
          lines: chunk,
          y: startY,
          labelY: startY,
          linesStartY: startY + chunkHeaderH,
        });
        y = startY + chunkHeaderH + chunk.length * lineStep + (remaining.length ? 0 : stanzaGap);
        firstChunk = false;
        if (remaining.length) advanceColumn();
      }
    }
  }

  // When user intentionally chooses 2 columns and everything fit in col 1, balance evenly across both columns
  if (colCount === 2 && pages.length === 1 && pages[0].cols[0].length >= 2 && pages[0].cols[1].length === 0) {
    const items = pages[0].cols[0];
    const itemH = (it: PdfPlacedStanza) =>
      (!it.isMarginRow && it.label ? labelStep : 0) + it.lines.length * lineStep;
    const sumH = (list: PdfPlacedStanza[]) =>
      list.reduce((acc, it, i) => acc + itemH(it) + (i > 0 ? stanzaGap : 0), 0);
    let bestSplit = 1;
    let bestDiff = Infinity;
    for (let s = 1; s < items.length; s++) {
      const diff = Math.abs(sumH(items.slice(0, s)) - sumH(items.slice(s)));
      if (diff < bestDiff) {
        bestDiff = diff;
        bestSplit = s;
      }
    }
    const leftItems = items.slice(0, bestSplit);
    const rightItems = items.slice(bestSplit).map((it) => ({ ...it }));
    let ry = headerBottomY;
    for (const it of rightItems) {
      const hh = !it.isMarginRow && it.label ? labelStep : 0;
      it.y = ry;
      it.labelY = ry;
      it.linesStartY = ry + hh;
      ry += hh + it.lines.length * lineStep + stanzaGap;
    }
    pages[0].cols[0] = leftItems;
    pages[0].cols[1] = rightItems;
  }

  return {
    page,
    isTwoUp,
    colCount,
    colGap,
    innerW,
    colW,
    fontSize: fontSizePt,
    requestedSize: opts.fontSize,
    leading: opts.leading,
    lineStep,
    labelSize,
    labelStep,
    stanzaGap,
    gutterW,
    gutterGap,
    useBlockCenter,
    blockOffsetX,
    blockTextW,
    letterSpacingPt,
    showInlineTitleNumber,
    titleSize,
    titleLineH,
    eyebrowSize,
    metaSize,
    titleLines,
    metaLines,
    emblemRect,
    headerX,
    headerBoxW,
    headerStartY,
    hasHeader,
    headerBottomY,
    limitY,
    pages,
    fitsOnePage: pages.length === 1,
    reduced: false,
  };
}

export function findMaxOnePageSize(hymn: PdfHymn, opts: PdfOptions, maxPt = 30): number {
  let lo = 6;
  let hi = maxPt;
  let best = 6;
  for (let i = 0; i < 12; i++) {
    const mid = Math.round(((lo + hi) / 2) * 4) / 4;
    if (layoutAtSize(hymn, mid, opts).fitsOnePage) {
      best = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return clamp(Math.floor(best * 2) / 2, 6, maxPt);
}

export function buildPdfPlan(hymn: PdfHymn, opts: PdfOptions): PdfPlan {
  const req = Number.isFinite(opts.fontSize)
    ? clamp(roundHalf(opts.fontSize), PDF_MIN_FONT, PDF_MAX_FONT)
    : PDF_DEFAULT_FONT;
  let actual = req;
  let plan = layoutAtSize(hymn, actual, opts);
  let reduced = false;
  if (opts.fitOnePage && !plan.fitsOnePage) {
    while (!plan.fitsOnePage && actual > 6) {
      actual = Math.max(6, Math.round((actual - 0.25) * 4) / 4);
      plan = layoutAtSize(hymn, actual, opts);
    }
    reduced = actual < req - 0.01;
  }
  return {
    ...plan,
    fontSize: Math.round(actual * 100) / 100,
    requestedSize: req,
    reduced,
  };
}

export function pdfStatusText(
  plan: PdfPlan,
  opts: PdfOptions,
  language: 'es' | 'en' = 'es',
): string {
  const countText = plan.isTwoUp
    ? language === 'en'
      ? '2 landscape copies'
      : '2 copias apaisadas'
    : plan.pages.length === 1
      ? language === 'en'
        ? '1 page'
        : '1 página'
      : language === 'en'
        ? `${plan.pages.length} pages`
        : `${plan.pages.length} páginas`;
  const paperShort =
    opts.paper === 'a4'
      ? 'A4 (8.27×11.69 in)'
      : language === 'en'
        ? 'Letter (8.5×11 in)'
        : 'Carta (8.5×11 in)';
  const parts = [countText, paperShort, `${plan.fontSize} pt`, `${opts.leading.toFixed(2)}×`];
  if (plan.reduced) {
    parts.push(language === 'en' ? 'Auto-fitted to 1 page' : 'Ajustado a 1 pág.');
  }
  return parts.join(' · ');
}

export function pdfSafeFilename(hymn: PdfHymn, language: 'es' | 'en' = 'es'): string {
  const raw = `${hymnKindLabel(hymn, language)} - ${hymn.title || ''}`;
  const clean = raw.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim().slice(0, 140);
  return clean || 'himno';
}

// ── 1. Native Apple PDFKit Draw-Ops Emitter (Exact Match!) ──────────────────

function pushCopyDrawOps(
  ops: NativePdfDrawOp[],
  offsetX: number,
  hymn: PdfHymn,
  pageObj: PdfPage,
  pageIndex: number,
  totalPages: number,
  plan: PdfPlan,
  opts: PdfOptions,
  language: 'es' | 'en',
  emblemAssets?: PdfEmblemAssets,
) {
  const pal = getInkPalette(opts.ink);
  const headerAlign: PdfAlign = plan.useBlockCenter ? 'center' : opts.align;
  const xBase = offsetX + plan.page.padX;
  const innerW = plan.innerW;
  const headerX = offsetX + plan.headerX;
  const headerBoxW = plan.headerBoxW;
  const kind = hymnKindLabel(hymn, language);
  const pageBadge = language === 'en' ? `Page ${pageIndex + 1} / ${totalPages}` : `Pág. ${pageIndex + 1} / ${totalPages}`;

  if (plan.hasHeader && pageIndex === 0) {
    if (plan.emblemRect && opts.emblem !== 'none') {
      const isMono = opts.ink === 'mono';
      const emblemUri =
        opts.emblem === 'crest'
          ? emblemAssets?.crestUri
          : isMono
            ? emblemAssets?.logoMonoUri || emblemAssets?.logoUri
            : emblemAssets?.logoUri;
      if (emblemUri) {
        ops.push({
          kind: 'image',
          uri: emblemUri,
          x: offsetX + plan.emblemRect.x,
          y: plan.emblemRect.y,
          width: plan.emblemRect.width,
          height: plan.emblemRect.height,
          grayscale:
            isMono && (opts.emblem === 'crest' || !emblemAssets?.logoMonoUri) ? true : undefined,
        });
      }
    }

    let y = plan.headerStartY;
    if (opts.includeEyebrow) {
      ops.push({
        kind: 'text',
        text: `HIMNARIO EL BUEN PASTOR · ${kind.toUpperCase()}`,
        x: headerX,
        y,
        boxWidth: headerBoxW,
        size: plan.eyebrowSize,
        family: 'ui',
        bold: false,
        align: headerAlign,
        letterSpacing: 1.1,
        color: pal.muted,
      });
      y += plan.eyebrowSize + (plan.titleLines.length || plan.metaLines.length ? 7 : 6);
    }

    if (plan.titleLines.length) {
      for (const tl of plan.titleLines) {
        ops.push({
          kind: 'text',
          text: tl,
          x: headerX,
          y,
          boxWidth: headerBoxW,
          size: plan.titleSize,
          family: opts.font,
          bold: true,
          align: headerAlign,
          color: pal.accent,
        });
        y += plan.titleLineH;
      }
    }

    if (plan.metaLines.length) {
      if (plan.titleLines.length || opts.includeEyebrow) y += 5;
      for (const ml of plan.metaLines) {
        ops.push({
          kind: 'text',
          text: ml,
          x: headerX,
          y,
          boxWidth: headerBoxW,
          size: plan.metaSize,
          family: 'ui',
          align: headerAlign,
          color: pal.muted,
        });
        y += plan.metaSize * 1.32;
      }
    }

    if (opts.includeRule) {
      const ruleY = plan.headerBottomY - (plan.isTwoUp ? 9 : 11);
      ops.push({
        kind: 'line',
        x1: xBase,
        y1: ruleY,
        x2: offsetX + plan.page.copyW - plan.page.padX,
        y2: ruleY,
        width: 0.75,
        color: pal.rule,
      });
    }
  } else if ((opts.includeTitle || opts.includeEyebrow) && pageIndex > 0) {
    const y = plan.page.padTop;
    const contLabel =
      opts.includeEyebrow && opts.includeTitle
        ? `${kind} · ${hymn.title || ''}`
        : opts.includeTitle
          ? hymn.title || ''
          : kind;
    ops.push({
      kind: 'text',
      text: contLabel,
      x: xBase,
      y,
      boxWidth: innerW * 0.75,
      size: 8,
      family: 'ui',
      align: 'left',
      color: pal.muted,
    });
    ops.push({
      kind: 'text',
      text: pageBadge,
      x: xBase + innerW * 0.7,
      y,
      boxWidth: innerW * 0.3,
      size: 8,
      family: 'ui',
      align: 'right',
      color: pal.muted,
    });
    ops.push({
      kind: 'line',
      x1: xBase,
      y1: y + 12,
      x2: offsetX + plan.page.copyW - plan.page.padX,
      y2: y + 12,
      width: 0.6,
      color: pal.rule,
    });
  }

  pageObj.cols.forEach((colStanzas, colIdx) => {
    const colLeft = xBase + colIdx * (plan.colW + plan.colGap);
    const blockLeft = colLeft + plan.blockOffsetX;
    const textLeft = blockLeft + plan.gutterW + plan.gutterGap;
    const textBoxW = Math.max(40, colLeft + plan.colW - textLeft);

    for (const st of colStanzas) {
      if (st.isCenteredChorus) {
        if (st.label) {
          ops.push({
            kind: 'text',
            text: st.label,
            x: colLeft,
            y: st.labelY,
            boxWidth: plan.colW,
            size: plan.labelSize,
            family: 'ui',
            bold: true,
            align: 'center',
            letterSpacing: 0.8,
            color: pal.accent,
          });
        }
        let ly = st.linesStartY;
        for (const line of st.lines) {
          ops.push({
            kind: 'text',
            text: line,
            x: colLeft,
            y: ly,
            boxWidth: plan.colW,
            size: plan.fontSize,
            family: opts.font,
            bold: opts.boldText,
            italic: true,
            align: 'center',
            letterSpacing: plan.letterSpacingPt || undefined,
            color: pal.accent,
          });
          ly += plan.lineStep;
        }
        continue;
      }

      if (st.isMarginRow) {
        // Printed church hymnal layout: hanging verse number / CORO: aligned to line 1 baseline
        if (st.gutterLabel) {
          const baselineShift = Math.max(0, (plan.fontSize - plan.labelSize) * 0.42);
          ops.push({
            kind: 'text',
            text: st.gutterLabel,
            x: blockLeft,
            y: st.linesStartY + baselineShift,
            boxWidth: plan.gutterW,
            size: plan.labelSize,
            family: 'ui',
            bold: true,
            align: 'right',
            letterSpacing: st.chorus ? 0.8 : 0.3,
            color: st.chorus ? pal.accent : pal.muted,
          });
        }
        let ly = st.linesStartY;
        for (const line of st.lines) {
          ops.push({
            kind: 'text',
            text: line,
            x: textLeft,
            y: ly,
            boxWidth: textBoxW,
            size: plan.fontSize,
            family: opts.font,
            bold: opts.boldText,
            italic: st.chorus,
            align: 'left',
            letterSpacing: plan.letterSpacingPt || undefined,
            color: st.chorus ? pal.accent : pal.ink,
          });
          ly += plan.lineStep;
        }
        continue;
      }

      if (plan.useBlockCenter) {
        // Centered block of left-aligned lines (`Bloque` preset or top-numbered verses with margin chorus)
        if (st.label) {
          ops.push({
            kind: 'text',
            text: st.label,
            x: textLeft,
            y: st.labelY,
            boxWidth: plan.blockTextW,
            size: plan.labelSize,
            family: 'ui',
            bold: true,
            align: 'center',
            letterSpacing: 0.8,
            color: st.chorus ? pal.accent : pal.muted,
          });
        }
        let ly = st.linesStartY;
        for (const line of st.lines) {
          ops.push({
            kind: 'text',
            text: line,
            x: textLeft,
            y: ly,
            boxWidth: textBoxW,
            size: plan.fontSize,
            family: opts.font,
            bold: opts.boldText,
            italic: st.chorus,
            align: 'left',
            letterSpacing: plan.letterSpacingPt || undefined,
            color: st.chorus ? pal.accent : pal.ink,
          });
          ly += plan.lineStep;
        }
        continue;
      }

      // Classic centered / plain left-aligned layout
      if (st.label) {
        ops.push({
          kind: 'text',
          text: st.label,
          x: colLeft,
          y: st.labelY,
          boxWidth: plan.colW,
          size: plan.labelSize,
          family: 'ui',
          bold: true,
          align: opts.align,
          letterSpacing: 0.8,
          color: st.chorus ? pal.accent : pal.muted,
        });
      }
      let ly = st.linesStartY;
      for (const line of st.lines) {
        ops.push({
          kind: 'text',
          text: line,
          x: colLeft,
          y: ly,
          boxWidth: plan.colW,
          size: plan.fontSize,
          family: opts.font,
          bold: opts.boldText,
          italic: st.chorus,
          align: opts.align,
          letterSpacing: plan.letterSpacingPt || undefined,
          color: st.chorus ? pal.accent : pal.ink,
        });
        ly += plan.lineStep;
      }
    }
  });

  if (opts.includeFooter) {
    const fy = plan.page.h - plan.page.padBot - 10;
    const leftTxt = `himnarioebp.com · ${kind}`;
    if (totalPages > 1) {
      ops.push({
        kind: 'text',
        text: leftTxt,
        x: xBase,
        y: fy,
        boxWidth: innerW * 0.72,
        size: 8,
        family: 'ui',
        align: 'left',
        color: pal.muted,
      });
      ops.push({
        kind: 'text',
        text: pageBadge,
        x: xBase + innerW * 0.7,
        y: fy,
        boxWidth: innerW * 0.3,
        size: 8,
        family: 'ui',
        align: 'right',
        color: pal.muted,
      });
    } else {
      ops.push({
        kind: 'text',
        text: leftTxt,
        x: xBase,
        y: fy,
        boxWidth: innerW,
        size: 8,
        family: 'ui',
        align: headerAlign,
        color: pal.muted,
      });
    }
  }
}

export function buildNativePdfPayload(
  hymn: PdfHymn,
  plan: PdfPlan,
  opts: PdfOptions,
  language: 'es' | 'en' = 'es',
  emblemAssets?: PdfEmblemAssets,
): NativePdfPayload {
  const pal = getInkPalette(opts.ink);
  const total = plan.pages.length;
  const pages = plan.pages.map((pg, idx) => {
    const ops: NativePdfDrawOp[] = [];
    pushCopyDrawOps(ops, 0, hymn, pg, idx, total, plan, opts, language, emblemAssets);
    if (plan.isTwoUp) {
      pushCopyDrawOps(ops, plan.page.copyW, hymn, pg, idx, total, plan, opts, language, emblemAssets);
      ops.push({
        kind: 'line',
        x1: plan.page.copyW,
        y1: 12,
        x2: plan.page.copyW,
        y2: plan.page.h - 12,
        width: 0.9,
        color: pal.cut,
        dashed: true,
      });
    }
    return { ops };
  });

  return {
    pageWidth: plan.page.w,
    pageHeight: plan.page.h,
    filename: pdfSafeFilename(hymn, language),
    title: `${hymnKindLabel(hymn, language)} · ${hymn.title}`,
    author: hymn.author || 'Himnario El Buen Pastor',
    pages,
  };
}

// ── 2. Fallback Multi-Page SVG & HTML Renderer (Android / Pre-Build #50) ────

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const baseline = (y: number, size: number) => (y + size * 0.82).toFixed(2);

export function buildPdfPageSvgs(
  hymn: PdfHymn,
  plan: PdfPlan,
  opts: PdfOptions,
  fonts: SvgFonts,
  language: 'es' | 'en' = 'es',
  emblemAssets?: PdfEmblemAssets,
): string[] {
  const payload = buildNativePdfPayload(hymn, plan, opts, language, emblemAssets);
  const { w, h } = plan.page;

  const fontFor = (fam: 'editorial' | 'classic' | 'modern' | 'ui') => {
    if (fam === 'classic') return escapeXml(fonts.classic);
    if (fam === 'modern') return escapeXml(fonts.modern);
    if (fam === 'ui') return escapeXml(fonts.ui);
    return escapeXml(fonts.editorial);
  };

  return payload.pages.map((pg) => {
    const parts: string[] = [`<rect width="${w}" height="${h}" fill="#ffffff"/>`];
    for (const op of pg.ops) {
      if (op.kind === 'image') {
        const filterAttr = op.grayscale ? ' style="filter:grayscale(100%)"' : '';
        parts.push(
          `<image x="${op.x.toFixed(2)}" y="${op.y.toFixed(2)}" width="${op.width.toFixed(2)}" height="${op.height.toFixed(2)}" href="${escapeXml(op.uri)}" preserveAspectRatio="xMidYMid meet"${filterAttr}/>`,
        );
      } else if (op.kind === 'line') {
        const dash = op.dashed ? ' stroke-dasharray="5 4"' : '';
        parts.push(
          `<line x1="${op.x1.toFixed(2)}" y1="${op.y1.toFixed(2)}" x2="${op.x2.toFixed(2)}" y2="${op.y2.toFixed(2)}" stroke="${escapeXml(op.color)}" stroke-width="${(op.width ?? 0.75).toFixed(2)}"${dash}/>`,
        );
      } else {
        const anchor = op.align === 'left' ? 'start' : op.align === 'right' ? 'end' : 'middle';
        const tx =
          op.align === 'left'
            ? op.x
            : op.align === 'right'
              ? op.x + op.boxWidth
              : op.x + op.boxWidth / 2;
        const attrs = [
          `x="${tx.toFixed(2)}"`,
          `y="${baseline(op.y, op.size)}"`,
          `font-family="${fontFor(op.family)}"`,
          `font-size="${op.size.toFixed(2)}"`,
          `fill="${escapeXml(op.color)}"`,
          `text-anchor="${anchor}"`,
        ];
        if (op.bold) attrs.push('font-weight="bold"');
        if (op.italic) attrs.push('font-style="italic"');
        if (op.letterSpacing) attrs.push(`letter-spacing="${op.letterSpacing.toFixed(2)}"`);
        parts.push(`<text ${attrs.join(' ')}>${escapeXml(op.text)}</text>`);
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${parts.join('')}</svg>`;
  });
}

export function buildPdfHtml(svgs: string[], plan: PdfPlan, scalePct = 100): string {
  const { w, h } = plan.page;
  const pageBlocks = svgs
    .map(
      (svg, idx) =>
        `<div class="pg"${idx < svgs.length - 1 ? ' style="page-break-after:always;break-after:page;"' : ''}>${svg}</div>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${w}pt ${h}pt;margin:0}html,body{margin:0;padding:0;background:#fff}.pg{width:${w}pt;height:${(h - 1).toFixed(2)}pt;overflow:hidden;display:flex;align-items:center;justify-content:center}svg{display:block;width:${scalePct}%;height:auto;max-height:100%}</style></head><body>${pageBlocks}</body></html>`;
}
