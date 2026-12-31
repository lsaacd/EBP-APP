/**
 * PdfEditor — Editorial Print & PDF Studio for iPhone, iPad, and Android.
 *
 * - iOS: Real vector PDF rendered live via Apple `UIGraphicsPDFRenderer` (~15 ms) inside
 *   an elevated studio preview stage, with full-screen `QLPreviewController` Quick Look /
 *   Apple Pencil Markup, native AirPrint (`UIPrintInteractionController`), and Share Sheet.
 * - Android / fallback: Multi-page `SvgXml` preview + `expo-print` HTML export.
 * - Organized into 3 calm, scannable tabs (`Texto` · `Diseño` · `Página`) right underneath
 *   the pinned live PDF preview, with full `Personalizar Texto` parity:
 *   Centrado / Bloque / Himnario, hanging verse numbers & `CORO:`, repeat mark styles
 *   (`/:/`, `//`, `::`), bold text, letter spacing, margins, and 1-tap `Como lector` sync.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { SvgXml } from 'react-native-svg';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Haptics from '../utils/haptics';
import { showSuccessToast } from '../utils/toast';
import { useTheme, type ReaderFontStyle } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import { REPEAT_MARK_SYMBOLS } from '../utils/repeatMarks';
import AppMenuIcon from './AppMenuIcon';
import GlassCloseButton from './GlassCloseButton';
import LiquidGlassSegmented from './LiquidGlassSegmented';
import {
  generateNativePdf,
  getNativePdfPreviewView,
  isNativePdfKitAvailable,
  isNativePdfPngAvailable,
  openNativeQuickLook,
  printNativePdf,
  renderNativePdfToPngs,
  shareNativeFiles,
} from '../modules/native-pdf-kit';
import {
  PDF_DEFAULT_FONT,
  PDF_DEFAULT_LEADING,
  PDF_DEFAULT_OPTIONS,
  PDF_MAX_FONT,
  PDF_MAX_LEADING,
  PDF_MAX_LETTER_SPACING,
  PDF_MAX_MARGIN_OFFSET,
  PDF_MIN_FONT,
  PDF_MIN_LEADING,
  PDF_MIN_LETTER_SPACING,
  PDF_MIN_MARGIN_OFFSET,
  PDF_PREFS_STORAGE_KEY,
  buildNativePdfPayload,
  buildPdfHtml,
  buildPdfPageSvgs,
  buildPdfPlan,
  findMaxOnePageSize,
  hymnKindLabel,
  paperDimensionsNote,
  pdfSafeFilename,
  pdfStatusText,
  sanitizePdfOptions,
  type PdfChorusStyle,
  type PdfEmblem,
  type PdfEmblemAssets,
  type PdfFontFamily,
  type PdfFormat,
  type PdfHymn,
  type PdfInk,
  type PdfOptions,
  type PdfPaper,
  type PdfRepeatMarkStyle,
  type PdfStanzaLayout,
  type PdfVerseNumberStyle,
  type SvgFonts,
} from '../utils/pdfLayout';

const EBP_CREST_MODULE = require('../assets/images/EBP-LOGO1.png');
const EBP_LOGO_MODULE = require('../assets/images/ebp-logo-emblem.png');
const EBP_LOGO_MONO_MODULE = require('../assets/images/ebp-logo-emblem-mono.png');

let cachedFileEmblemAssets: PdfEmblemAssets | null = null;
let cachedDataUriEmblemAssets: PdfEmblemAssets | null = null;

async function resolveEmblemAssets(asDataUri: boolean): Promise<PdfEmblemAssets> {
  if (asDataUri && cachedDataUriEmblemAssets) return cachedDataUriEmblemAssets;
  if (!asDataUri && cachedFileEmblemAssets) return cachedFileEmblemAssets;

  const [crestAsset, logoAsset, logoMonoAsset] = [
    Asset.fromModule(EBP_CREST_MODULE),
    Asset.fromModule(EBP_LOGO_MODULE),
    Asset.fromModule(EBP_LOGO_MONO_MODULE),
  ];
  await Promise.all([
    crestAsset.downloadAsync().catch(() => {}),
    logoAsset.downloadAsync().catch(() => {}),
    logoMonoAsset.downloadAsync().catch(() => {}),
  ]);

  const fileAssets: PdfEmblemAssets = {
    crestUri: crestAsset.localUri || crestAsset.uri || null,
    logoUri: logoAsset.localUri || logoAsset.uri || null,
    logoMonoUri: logoMonoAsset.localUri || logoMonoAsset.uri || null,
  };
  if (fileAssets.crestUri && fileAssets.logoUri && fileAssets.logoMonoUri) {
    cachedFileEmblemAssets = fileAssets;
  }
  if (!asDataUri) return fileAssets;

  const toDataUri = async (uri?: string | null): Promise<string | null> => {
    if (!uri) return null;
    try {
      const b64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return b64 ? `data:image/png;base64,${b64}` : null;
    } catch {
      return null;
    }
  };

  const [crestData, logoData, logoMonoData] = await Promise.all([
    toDataUri(fileAssets.crestUri),
    toDataUri(fileAssets.logoUri),
    toDataUri(fileAssets.logoMonoUri),
  ]);
  const dataAssets: PdfEmblemAssets = {
    crestUri: crestData,
    logoUri: logoData,
    logoMonoUri: logoMonoData,
  };
  if (crestData && logoData && logoMonoData) {
    cachedDataUriEmblemAssets = dataAssets;
  }
  return dataAssets;
}

type StudioTab = 'text' | 'design' | 'page';

const PREVIEW_SVG_FONTS: SvgFonts =
  Platform.OS === 'ios'
    ? { editorial: 'ui-serif, Georgia', classic: 'Georgia', modern: 'Helvetica Neue', ui: 'Helvetica Neue' }
    : { editorial: 'serif', classic: 'serif', modern: 'sans-serif', ui: 'sans-serif' };

const PRINT_SVG_FONTS: SvgFonts = {
  editorial: '-apple-system-ui-serif, Georgia, Times New Roman, serif',
  classic: 'Georgia, Times New Roman, serif',
  modern: '-apple-system, Helvetica Neue, Arial, sans-serif',
  ui: '-apple-system, Helvetica Neue, Arial, sans-serif',
};

const NO_MARGINS = { top: 0, right: 0, bottom: 0, left: 0 };
const HAS_NATIVE_PDF_KIT = Platform.OS === 'ios' && isNativePdfKitAvailable();
const HAS_NATIVE_PDF_PNG = Platform.OS === 'ios' && isNativePdfPngAvailable();
const NativePdfView = HAS_NATIVE_PDF_KIT ? getNativePdfPreviewView() : null;

interface StudioPalette {
  studioBg: string;
  cardBg: string;
  wellBg: string;
  segTrackBg: string;
  segActiveBg: string;
  segActiveFg: string;
  fontActiveBg: string;
  fontActiveBorder: string;
  fontActiveFg: string;
  fontActiveSub: string;
  tileBg: string;
  tileActiveBg: string;
  accent: string;
  onAccent: string;
  ink: string;
  muted: string;
  border: string;
  borderStrong: string;
  divider: string;
  trackInactive: string;
  switchOn: string;
  stageMatBg: string;
  stageBorder: string;
  secondaryBtnBg: string;
  secondaryBtnBorder: string;
}

const LIGHT_STUDIO_PALETTE: StudioPalette = {
  studioBg: '#FAF6EF',
  cardBg: '#FFFFFF',
  wellBg: '#F3EDE3',
  segTrackBg: '#EFE9DE',
  segActiveBg: '#FFFFFF',
  segActiveFg: '#6E1619',
  fontActiveBg: '#FAF1F0',
  fontActiveBorder: '#6E1619',
  fontActiveFg: '#6E1619',
  fontActiveSub: '#7B3436',
  tileBg: 'rgba(23,18,17,0.032)',
  tileActiveBg: 'rgba(110,22,25,0.08)',
  accent: '#6E1619',
  onAccent: '#FCF9F2',
  ink: '#1C1917',
  muted: '#655A53',
  border: '#E4DDD2',
  borderStrong: '#D3C9BC',
  divider: '#EDE7DD',
  trackInactive: '#DDD5C8',
  switchOn: '#6E1619',
  stageMatBg: '#ECE5DA',
  stageBorder: 'rgba(28, 25, 23, 0.10)',
  secondaryBtnBg: '#FFFFFF',
  secondaryBtnBorder: '#D5CCBF',
};

const DARK_STUDIO_PALETTE: StudioPalette = {
  studioBg: '#111010',
  cardBg: '#1B1919',
  wellBg: '#262323',
  segTrackBg: '#141212',
  segActiveBg: '#FCF9F2',
  segActiveFg: '#171211',
  fontActiveBg: '#FCF9F2',
  fontActiveBorder: '#FCF9F2',
  fontActiveFg: '#171211',
  fontActiveSub: '#5F5650',
  tileBg: 'rgba(255,255,255,0.045)',
  tileActiveBg: 'rgba(253,249,242,0.11)',
  accent: '#FCF9F2',
  onAccent: '#171211',
  ink: '#FCF9F2',
  muted: '#A89F97',
  border: 'rgba(252, 249, 242, 0.11)',
  borderStrong: 'rgba(252, 249, 242, 0.18)',
  divider: 'rgba(252, 249, 242, 0.08)',
  trackInactive: 'rgba(252, 249, 242, 0.20)',
  switchOn: '#9E2F34',
  stageMatBg: '#0B0A0A',
  stageBorder: 'rgba(252, 249, 242, 0.10)',
  secondaryBtnBg: '#221F1F',
  secondaryBtnBorder: 'rgba(252, 249, 242, 0.16)',
};

function mapReaderFontToPdfFont(style: ReaderFontStyle): PdfFontFamily {
  if (style === 'sans' || style === 'rounded' || style === 'avenir' || style === 'seravek') {
    return 'modern';
  }
  if (style === 'georgia' || style === 'palatino' || style === 'iowan') {
    return 'classic';
  }
  return 'editorial';
}

function shallowEqualOpts(a: PdfOptions, b: PdfOptions): boolean {
  return (
    a.format === b.format &&
    a.columns === b.columns &&
    a.paper === b.paper &&
    a.font === b.font &&
    a.fontSize === b.fontSize &&
    a.leading === b.leading &&
    a.boldText === b.boldText &&
    a.letterSpacingPct === b.letterSpacingPct &&
    a.marginOffset === b.marginOffset &&
    a.align === b.align &&
    a.stanzaLayout === b.stanzaLayout &&
    a.verseNumberStyle === b.verseNumberStyle &&
    a.chorusStyle === b.chorusStyle &&
    a.repeatMarkStyle === b.repeatMarkStyle &&
    a.ink === b.ink &&
    a.emblem === b.emblem &&
    a.fitOnePage === b.fitOnePage &&
    a.includeTitle === b.includeTitle &&
    a.includeEyebrow === b.includeEyebrow &&
    a.includeRule === b.includeRule &&
    a.includeMeta === b.includeMeta &&
    a.includeFooter === b.includeFooter
  );
}

function formatSignedPct(val: number): string {
  if (val > 0) return `+${val}%`;
  return `${val}%`;
}

export interface PdfEditorProps {
  hymn: PdfHymn;
  onBack: () => void;
  onClose: () => void;
}

export default function PdfEditor({ hymn, onBack, onClose }: PdfEditorProps) {
  const {
    theme,
    isDarkMode,
    fontSizeMultiplier,
    lineHeightMultiplier,
    readerFontStyle,
    readerBoldText,
    readerLetterSpacing,
    readerMarginOffset,
    readerTextAlign,
    readerCenterBlock,
    readerVerseNumberStyle,
    readerChorusStyle,
    readerRepeatMarkStyle,
  } = useTheme();
  const { language, hymnLanguage, t } = useLanguage();
  const lang: 'es' | 'en' = language === 'en' ? 'en' : 'es';
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const isIOS = Platform.OS === 'ios';

  const palette = isDarkMode ? DARK_STUDIO_PALETTE : LIGHT_STUDIO_PALETTE;
  const hasNativePdfKit = HAS_NATIVE_PDF_KIT;
  const hasNativePdfPng = HAS_NATIVE_PDF_PNG;

  const [activeTab, setActiveTab] = useState<StudioTab>('text');
  const [opts, setOpts] = useState<PdfOptions>(() => ({
    ...PDF_DEFAULT_OPTIONS,
    repeatMarkStyle: readerRepeatMarkStyle,
  }));
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [emblemAssets, setEmblemAssets] = useState<PdfEmblemAssets | undefined>(() =>
    hasNativePdfKit ? (cachedFileEmblemAssets ?? undefined) : (cachedDataUriEmblemAssets ?? undefined),
  );
  const [nativePdfUri, setNativePdfUri] = useState<string | null>(null);
  const [busy, setBusy] = useState<'share' | 'png' | 'print' | 'quicklook' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [rootOffsetY, setRootOffsetY] = useState(0);
  const [stageBox, setStageBox] = useState({ width: 0, height: 0 });

  const renderSeqRef = useRef(0);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSizeTickRef = useRef(PDF_DEFAULT_FONT);
  const lastLeadTickRef = useRef(PDF_DEFAULT_LEADING);
  const lastTrackTickRef = useRef(0);
  const lastMarginTickRef = useRef(0);

  // Hydrate persisted PDF Studio preferences
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(PDF_PREFS_STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          try {
            const hydrated = sanitizePdfOptions(JSON.parse(raw));
            lastSizeTickRef.current = hydrated.fontSize;
            lastLeadTickRef.current = hydrated.leading;
            lastTrackTickRef.current = hydrated.letterSpacingPct;
            lastMarginTickRef.current = hydrated.marginOffset;
            setOpts(hydrated);
          } catch {
            // Keep defaults
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setPrefsLoaded(true);
      });
    return () => {
      active = false;
      if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
    };
  }, []);

  const updateOpts = useCallback(
    (patch: Partial<PdfOptions> | ((prev: PdfOptions) => PdfOptions)) => {
      setOpts((prev) => {
        const next = sanitizePdfOptions(
          typeof patch === 'function' ? patch(prev) : { ...prev, ...patch },
        );
        if (shallowEqualOpts(prev, next)) return prev;
        if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
        persistTimerRef.current = setTimeout(() => {
          AsyncStorage.setItem(PDF_PREFS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
        }, 160);
        return next;
      });
    },
    [],
  );

  // Resolve local official EBP crest / logo assets once for PDFKit & SVG fallback
  useEffect(() => {
    let alive = true;
    resolveEmblemAssets(!hasNativePdfKit)
      .then((resolved) => {
        if (alive) setEmblemAssets(resolved);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [hasNativePdfKit]);

  const plan = useMemo(() => buildPdfPlan(hymn, opts), [hymn, opts]);

  // Live Native PDFKit generation (~15 ms on background queue)
  useEffect(() => {
    if (!hasNativePdfKit || !prefsLoaded) return;
    const seq = ++renderSeqRef.current;
    const timer = setTimeout(() => {
      const payload = buildNativePdfPayload(hymn, plan, opts, hymnLanguage, emblemAssets);
      generateNativePdf(payload)
        .then((uri) => {
          if (seq === renderSeqRef.current && uri) {
            setNativePdfUri(uri);
          }
        })
        .catch(() => {});
    }, 26);
    return () => clearTimeout(timer);
  }, [hasNativePdfKit, prefsLoaded, hymn, plan, opts, hymnLanguage, emblemAssets]);

  // Fallback SVG previews (Android or pre-Build #50 iOS)
  const fallbackSvgs = useMemo(() => {
    if (hasNativePdfKit && NativePdfView) return [];
    return buildPdfPageSvgs(hymn, plan, opts, PREVIEW_SVG_FONTS, hymnLanguage, emblemAssets);
  }, [hasNativePdfKit, hymn, plan, opts, hymnLanguage, emblemAssets]);

  const tap = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const createPdfFile = useCallback(async (): Promise<string> => {
    const resolvedAssets =
      opts.emblem !== 'none'
        ? emblemAssets || (await resolveEmblemAssets(!hasNativePdfKit))
        : emblemAssets;
    if (hasNativePdfKit) {
      const payload = buildNativePdfPayload(hymn, plan, opts, hymnLanguage, resolvedAssets);
      const uri = await generateNativePdf(payload);
      if (uri) {
        setNativePdfUri(uri);
        return uri;
      }
    }
    const svgAssets =
      opts.emblem !== 'none' ? await resolveEmblemAssets(true) : resolvedAssets;
    const svgs = buildPdfPageSvgs(hymn, plan, opts, PRINT_SVG_FONTS, hymnLanguage, svgAssets);
    const page = plan.page;
    const file = await Print.printToFileAsync({
      html: buildPdfHtml(svgs, plan),
      width: page.w,
      height: page.h,
      margins: NO_MARGINS,
    });
    return file.uri;
  }, [hasNativePdfKit, hymn, plan, opts, hymnLanguage, emblemAssets]);

  const handleSharePng = async () => {
    if (busy || !hasNativePdfPng) return;
    setBusy('png');
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const pdfUri = await createPdfFile();
      const pngUris = await renderNativePdfToPngs(
        pdfUri,
        3.0,
        pdfSafeFilename(hymn, hymnLanguage),
      );
      if (!pngUris || !pngUris.length) {
        setError(t.pdfPngError);
        return;
      }
      const shareTitle = `${hymnKindLabel(hymn, hymnLanguage)} · ${hymn.title}`;
      const shared = await shareNativeFiles(pngUris, shareTitle);
      if (!shared && pngUris.length === 1 && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(pngUris[0], {
          mimeType: 'image/png',
          UTI: 'public.png',
          dialogTitle: shareTitle,
        });
      }
    } catch {
      setError(t.pdfPngError);
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    if (busy) return;
    setBusy('share');
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const uri = await createPdfFile();
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: `${hymnKindLabel(hymn, hymnLanguage)} · ${hymn.title}`,
        });
      } else if (hasNativePdfKit) {
        await printNativePdf(uri, `${hymnKindLabel(hymn, hymnLanguage)} · ${hymn.title}`, plan.isTwoUp);
      } else {
        await Print.printAsync({ uri });
      }
    } catch {
      setError(t.sharePdfError);
    } finally {
      setBusy(null);
    }
  };

  const handlePrint = async () => {
    if (busy) return;
    setBusy('print');
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const uri = await createPdfFile();
      if (hasNativePdfKit) {
        await printNativePdf(uri, `${hymnKindLabel(hymn, hymnLanguage)} · ${hymn.title}`, plan.isTwoUp);
      } else {
        await Print.printAsync({ uri });
      }
    } catch (e: any) {
      const message = String(e?.message ?? '');
      if (!/cancel/i.test(message)) {
        setError(t.pdfCouldNotOpenPrintingPleaseTry);
      }
    } finally {
      setBusy(null);
    }
  };

  const handleQuickLook = async () => {
    if (busy || !hasNativePdfKit) return;
    setBusy('quicklook');
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      const uri = await createPdfFile();
      await openNativeQuickLook(uri, `${hymnKindLabel(hymn, hymnLanguage)} · ${hymn.title}`);
    } catch {
      setError(t.sharePdfError);
    } finally {
      setBusy(null);
    }
  };

  const handleAutoFit = useCallback(() => {
    tap();
    updateOpts((prev) => {
      const nextWithFit = { ...prev, fitOnePage: true };
      const best = findMaxOnePageSize(hymn, nextWithFit, 30);
      lastSizeTickRef.current = best;
      return { ...nextWithFit, fontSize: best };
    });
  }, [hymn, tap, updateOpts]);

  /** Copies ALL active reader customizations (font, bold, layout preset, verse numbers, chorus, repeat marks, spacing). */
  const handleMatchReader = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const readerPx = Math.round(22 * fontSizeMultiplier);
    const mappedPt = Math.max(8, Math.min(32, Math.round(readerPx * 0.56 * 2) / 2));
    const mappedLead = Math.max(
      PDF_MIN_LEADING,
      Math.min(PDF_MAX_LEADING, Math.round(lineHeightMultiplier * 20) / 20),
    );
    const mappedLayout: PdfStanzaLayout =
      readerVerseNumberStyle === 'margin'
        ? 'hymnal'
        : readerTextAlign === 'left' || readerCenterBlock
          ? 'block'
          : 'center';

    lastSizeTickRef.current = mappedPt;
    lastLeadTickRef.current = mappedLead;
    lastTrackTickRef.current = readerLetterSpacing;
    lastMarginTickRef.current = readerMarginOffset;

    updateOpts({
      font: mapReaderFontToPdfFont(readerFontStyle),
      fontSize: mappedPt,
      leading: mappedLead,
      boldText: readerBoldText,
      letterSpacingPct: readerLetterSpacing,
      marginOffset: readerMarginOffset,
      align: mappedLayout === 'center' ? 'center' : 'left',
      stanzaLayout: mappedLayout,
      verseNumberStyle: readerVerseNumberStyle,
      chorusStyle: readerChorusStyle,
      repeatMarkStyle: readerRepeatMarkStyle,
    });
    showSuccessToast(t.pdfSyncedWithReader);
  }, [
    fontSizeMultiplier,
    lineHeightMultiplier,
    readerBoldText,
    readerCenterBlock,
    readerChorusStyle,
    readerFontStyle,
    readerLetterSpacing,
    readerMarginOffset,
    readerRepeatMarkStyle,
    readerTextAlign,
    readerVerseNumberStyle,
    t.pdfSyncedWithReader,
    updateOpts,
  ]);

  const handleReset = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    lastSizeTickRef.current = PDF_DEFAULT_OPTIONS.fontSize;
    lastLeadTickRef.current = PDF_DEFAULT_OPTIONS.leading;
    lastTrackTickRef.current = 0;
    lastMarginTickRef.current = 0;
    updateOpts({ ...PDF_DEFAULT_OPTIONS });
  }, [updateOpts]);

  const activeLayoutPreset: PdfStanzaLayout =
    opts.verseNumberStyle === 'margin' || opts.stanzaLayout === 'hymnal'
      ? 'hymnal'
      : opts.stanzaLayout === 'block' || opts.align === 'left'
        ? 'block'
        : 'center';

  const singlePageShort = useMemo(
    () => t.pdfOnePage.replace(/^(Una|One)\b/i, '1'),
    [t.pdfOnePage],
  );
  const quickLookShort = useMemo(
    () => t.pdfQuickLook.split('/')[0].trim(),
    [t.pdfQuickLook],
  );

  const paperNote = paperDimensionsNote(opts.paper, opts.format, lang);
  const statusSummary = pdfStatusText(plan, opts, lang);
  const pageCountBadge = useMemo(() => statusSummary.split(' · ')[0] ?? '', [statusSummary]);

  const measuredRootW = containerWidth > 0 ? containerWidth : Math.max(280, windowWidth - 40);
  const needsOuterPad = containerWidth > windowWidth - 16;
  const outerPadX = needsOuterPad ? 18 : 0;

  const phoneStageHeight = Math.max(210, Math.min(268, Math.round(windowHeight * 0.295)));
  const fallbackStageW = isTablet
    ? Math.max(260, measuredRootW - 366)
    : Math.max(240, measuredRootW - outerPadX * 2);
  const fallbackStageH = isTablet
    ? Math.max(300, Math.round(windowHeight * 0.90) - 180)
    : phoneStageHeight;

  const effStageW = stageBox.width > 0 ? stageBox.width : fallbackStageW;
  const effStageH = stageBox.height > 0 ? stageBox.height : fallbackStageH;

  const matPadX = isTablet ? 26 : 18;
  const matPadY = isTablet ? 22 : 16;
  const availSheetW = Math.max(120, effStageW - matPadX * 2);
  const availSheetH = Math.max(120, effStageH - matPadY * 2);
  const pageAspect = plan.page.w / plan.page.h;
  const sheetW = Math.floor(Math.min(availSheetW, availSheetH * pageAspect));
  const sheetH = Math.floor(sheetW / pageAspect);

  const fontCards: {
    key: PdfFontFamily;
    title: string;
    sub: string;
    sampleStyle: TextStyle;
  }[] = useMemo(
    () => [
      {
        key: 'editorial',
        title: t.pdfFontEditorial,
        sub: t.pdfFontEditorialSub,
        sampleStyle: styles.aaEditorial,
      },
      {
        key: 'classic',
        title: t.pdfFontClassic,
        sub: t.pdfFontClassicSub,
        sampleStyle: styles.aaClassic,
      },
      {
        key: 'modern',
        title: t.pdfFontModern,
        sub: t.pdfFontModernSub,
        sampleStyle: styles.aaModern,
      },
    ],
    [
      t.pdfFontClassic,
      t.pdfFontClassicSub,
      t.pdfFontEditorial,
      t.pdfFontEditorialSub,
      t.pdfFontModern,
      t.pdfFontModernSub,
    ],
  );

  const contentChecks: [
    keyof Pick<
      PdfOptions,
      'fitOnePage' | 'includeTitle' | 'includeEyebrow' | 'includeRule' | 'includeMeta' | 'includeFooter'
    >,
    string,
  ][] = useMemo(
    () => [
      ['fitOnePage', t.pdfFitOnePage],
      ['includeTitle', t.pdfIncludeTitleOnly],
      ['includeEyebrow', t.pdfIncludeEyebrow],
      ['includeRule', t.pdfIncludeRule],
      ['includeMeta', t.pdfIncludeMeta],
      ['includeFooter', t.pdfIncludeFooter],
    ],
    [
      t.pdfFitOnePage,
      t.pdfIncludeEyebrow,
      t.pdfIncludeFooter,
      t.pdfIncludeMeta,
      t.pdfIncludeRule,
      t.pdfIncludeTitleOnly,
    ],
  );

  // ── Live Elevated Paper Preview Stage ──
  const paperStage = (
    <View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (Math.abs(width - stageBox.width) > 1 || Math.abs(height - stageBox.height) > 1) {
          setStageBox({ width, height });
        }
      }}
      style={[
        styles.stageWrap,
        {
          backgroundColor: palette.stageMatBg,
          borderColor: palette.stageBorder,
        },
        isTablet ? styles.stageTablet : { height: phoneStageHeight },
      ]}
    >
      {hasNativePdfKit && NativePdfView ? (
        <View style={styles.stageCenter}>
          <View style={[styles.paperShadow, { width: sheetW, height: sheetH }]}>
            <View style={styles.paperClip}>
              {nativePdfUri ? (
                <NativePdfView
                  uri={nativePdfUri}
                  displayDirection="horizontal"
                  style={{
                    width: sheetW + 12,
                    height: sheetH + 12,
                    marginLeft: -6,
                    marginTop: -6,
                  }}
                />
              ) : (
                <View style={styles.stageCenter}>
                  <ActivityIndicator color="#6E1619" />
                </View>
              )}
            </View>
          </View>
        </View>
      ) : (
        <ScrollView
          horizontal={!isTablet && fallbackSvgs.length > 1}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.svgStageScroll}
        >
          {fallbackSvgs.map((xml, idx) => (
            <View
              key={`svg-pg-${idx}`}
              style={[styles.paperShadow, { width: sheetW, height: sheetH }]}
            >
              <View style={styles.paperClip}>
                <SvgXml xml={xml} width={sheetW} height={sheetH} />
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Subtle page count / fit pill in bottom-left */}
      <View pointerEvents="none" style={styles.pageCountPill}>
        <Text style={styles.pageCountText}>
          {`${pageCountBadge} · ${plan.fontSize} pt`}
        </Text>
      </View>

      {/* Compact Quick Look / Apple Pencil Markup pill in bottom-right */}
      {hasNativePdfKit && (
        <Pressable
          onPress={handleQuickLook}
          disabled={!!busy}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t.pdfQuickLook}
          style={({ pressed }) => [styles.quickLookPill, pressed && { opacity: 0.76 }]}
        >
          {busy === 'quicklook' ? (
            <ActivityIndicator size="small" color="#FCF9F2" />
          ) : (
            <>
              <AppMenuIcon
                ios="arrow.up.left.and.arrow.down.right"
                android="open-in-full"
                size={11}
                color="#FCF9F2"
              />
              <Text style={styles.quickLookText}>{quickLookShort}</Text>
            </>
          )}
        </Pressable>
      )}
    </View>
  );

  // ── 3-Tab Studio Switcher (Texto | Diseño | Página) ──
  const studioTabsBar = (
    <View style={styles.studioTabBarWrap}>
      {isIOS ? (
        <LiquidGlassSegmented<StudioTab>
          compact
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { key: 'text', label: t.pdfTabText },
            { key: 'design', label: t.pdfTabDesign },
            { key: 'page', label: t.pdfTabPage },
          ]}
        />
      ) : (
        <StudioSeg<StudioTab>
          fullWidth
          value={activeTab}
          palette={palette}
          onChange={(v) => {
            tap();
            setActiveTab(v);
          }}
          options={[
            { value: 'text', label: t.pdfTabText },
            { value: 'design', label: t.pdfTabDesign },
            { value: 'page', label: t.pdfTabPage },
          ]}
        />
      )}
    </View>
  );

  // ── TAB 1: TEXTO (Fonts, Bold, Presets, Size, Leading, Letter Spacing, Margins) ──
  const textTabContent = (
    <>
      {/* 3 Visual Aa Font Cards */}
      <View style={styles.fontGrid} accessibilityRole="radiogroup">
        {fontCards.map((fc) => {
          const active = opts.font === fc.key;
          return (
            <Pressable
              key={fc.key}
              onPress={() => {
                if (!active) {
                  tap();
                  updateOpts({ font: fc.key });
                }
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              style={({ pressed }) => [
                styles.fontCard,
                {
                  backgroundColor: active ? palette.fontActiveBg : palette.cardBg,
                  borderColor: active ? palette.fontActiveBorder : palette.border,
                  borderWidth: active ? 1.5 : 1,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[
                  fc.sampleStyle,
                  { color: active ? palette.fontActiveFg : palette.ink },
                ]}
              >
                Aa
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.fontCardTitle,
                  { color: active ? palette.fontActiveFg : palette.ink },
                ]}
              >
                {fc.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[
                  styles.fontCardSub,
                  { color: active ? palette.fontActiveSub : palette.muted },
                ]}
              >
                {fc.sub}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Quick 1-tap actions: Máximo 1 pág. & Como lector (syncs all reader customizations) */}
      <View style={styles.quickChipsRow}>
        <Pressable
          onPress={handleAutoFit}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.quickChip,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
              opacity: pressed ? 0.74 : 1,
            },
          ]}
        >
          <AppMenuIcon
            ios="arrow.up.left.and.arrow.down.right"
            android="fit-screen"
            size={12.5}
            color={palette.accent}
          />
          <Text numberOfLines={1} style={[styles.quickChipText, { color: palette.ink }]}>
            {t.pdfMaxOnePage}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleMatchReader}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.quickChip,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
              opacity: pressed ? 0.74 : 1,
            },
          ]}
        >
          <AppMenuIcon
            ios="sparkles"
            android="auto-awesome"
            size={12.5}
            color={palette.accent}
          />
          <Text numberOfLines={1} style={[styles.quickChipText, { color: palette.ink }]}>
            {t.pdfMatchReader}
          </Text>
        </Pressable>
      </View>

      {/* Inset-Grouped Typography & Spacing Sliders + Bold Toggle */}
      <View
        style={[
          styles.studioCardGrouped,
          { backgroundColor: palette.cardBg, borderColor: palette.border },
        ]}
      >
        {/* Bold Text Toggle */}
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: opts.boldText }}
          onPress={() => {
            tap();
            updateOpts({ boldText: !opts.boldText });
          }}
          style={styles.switchRow}
        >
          <View style={styles.labelWithIcon}>
            <Text style={[styles.boldGlyph, { color: palette.accent }]}>B</Text>
            <Text style={[styles.rowLabel, { color: palette.ink }]}>
              {t.customizeBoldTextRow}
            </Text>
          </View>
          <Switch
            value={opts.boldText}
            onValueChange={(next) => {
              tap();
              updateOpts({ boldText: next });
            }}
            trackColor={{ false: palette.trackInactive, true: palette.switchOn }}
            thumbColor="#FFFFFF"
          />
        </Pressable>

        <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

        {/* Tamaño (pt) */}
        <View style={styles.sliderSection}>
          <View style={styles.sliderHeader}>
            <Text style={[styles.rowLabel, { color: palette.ink }]}>{t.pdfSizeLabel}</Text>
            <Pressable
              onPress={() => {
                if (opts.fontSize === PDF_DEFAULT_FONT) return;
                tap();
                lastSizeTickRef.current = PDF_DEFAULT_FONT;
                updateOpts({ fontSize: PDF_DEFAULT_FONT });
              }}
              hitSlop={8}
              style={[
                styles.valueBadge,
                { backgroundColor: palette.wellBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.valueBadgeNum, { color: palette.ink }]}>
                {plan.fontSize}
              </Text>
              <Text style={[styles.valueBadgeUnit, { color: palette.muted }]}>pt</Text>
            </Pressable>
          </View>
          <View style={styles.sliderTrackRow}>
            <Pressable
              onPress={() => {
                const next = Math.max(PDF_MIN_FONT, Math.round((plan.fontSize - 0.5) * 2) / 2);
                lastSizeTickRef.current = next;
                tap();
                updateOpts({ fontSize: next });
              }}
              disabled={plan.fontSize <= PDF_MIN_FONT}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t.pdfDecreasePdfTextSize}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: plan.fontSize <= PDF_MIN_FONT ? 0.36 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>−</Text>
            </Pressable>
            <Slider
              style={styles.sliderFlex}
              minimumValue={PDF_MIN_FONT}
              maximumValue={PDF_MAX_FONT}
              step={0.5}
              value={plan.fontSize}
              onValueChange={(v) => {
                const next = Math.round(v * 2) / 2;
                if (Math.abs(next - lastSizeTickRef.current) >= 0.49) {
                  lastSizeTickRef.current = next;
                  tap();
                }
                updateOpts({ fontSize: next });
              }}
              minimumTrackTintColor={palette.accent}
              maximumTrackTintColor={palette.trackInactive}
              thumbTintColor={palette.accent}
            />
            <Pressable
              onPress={() => {
                const next = Math.min(PDF_MAX_FONT, Math.round((opts.fontSize + 0.5) * 2) / 2);
                lastSizeTickRef.current = next;
                tap();
                updateOpts({ fontSize: next });
              }}
              disabled={opts.fontSize >= PDF_MAX_FONT}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t.pdfIncreasePdfTextSize}
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: opts.fontSize >= PDF_MAX_FONT ? 0.36 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

        {/* Interlineado (×) */}
        <View style={styles.sliderSection}>
          <View style={styles.sliderHeader}>
            <Text style={[styles.rowLabel, { color: palette.ink }]}>{t.pdfLeadingLabel}</Text>
            <Pressable
              onPress={() => {
                if (Math.abs(opts.leading - PDF_DEFAULT_LEADING) < 0.01) return;
                tap();
                lastLeadTickRef.current = PDF_DEFAULT_LEADING;
                updateOpts({ leading: PDF_DEFAULT_LEADING });
              }}
              hitSlop={8}
              style={[
                styles.valueBadge,
                { backgroundColor: palette.wellBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.valueBadgeNum, { color: palette.ink }]}>
                {`${opts.leading.toFixed(2)}×`}
              </Text>
            </Pressable>
          </View>
          <View style={styles.sliderTrackRow}>
            <Pressable
              onPress={() => {
                const next = Math.max(PDF_MIN_LEADING, Math.round((opts.leading - 0.05) * 20) / 20);
                lastLeadTickRef.current = next;
                tap();
                updateOpts({ leading: next });
              }}
              disabled={opts.leading <= PDF_MIN_LEADING + 0.005}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="−"
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: opts.leading <= PDF_MIN_LEADING + 0.005 ? 0.36 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>−</Text>
            </Pressable>
            <Slider
              style={styles.sliderFlex}
              minimumValue={PDF_MIN_LEADING}
              maximumValue={PDF_MAX_LEADING}
              step={0.05}
              value={opts.leading}
              onValueChange={(v) => {
                const next = Math.round(v * 20) / 20;
                if (Math.abs(next - lastLeadTickRef.current) >= 0.045) {
                  lastLeadTickRef.current = next;
                  tap();
                }
                updateOpts({ leading: next });
              }}
              minimumTrackTintColor={palette.accent}
              maximumTrackTintColor={palette.trackInactive}
              thumbTintColor={palette.accent}
            />
            <Pressable
              onPress={() => {
                const next = Math.min(PDF_MAX_LEADING, Math.round((opts.leading + 0.05) * 20) / 20);
                lastLeadTickRef.current = next;
                tap();
                updateOpts({ leading: next });
              }}
              disabled={opts.leading >= PDF_MAX_LEADING - 0.005}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="+"
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: opts.leading >= PDF_MAX_LEADING - 0.005 ? 0.36 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

        {/* Espaciado de letras (%) */}
        <View style={styles.sliderSection}>
          <View style={styles.sliderHeader}>
            <Text style={[styles.rowLabel, { color: palette.ink }]}>
              {t.customizeCharSpacingLabel}
            </Text>
            <Pressable
              onPress={() => {
                if (opts.letterSpacingPct === 0) return;
                tap();
                lastTrackTickRef.current = 0;
                updateOpts({ letterSpacingPct: 0 });
              }}
              hitSlop={8}
              style={[
                styles.valueBadge,
                { backgroundColor: palette.wellBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.valueBadgeNum, { color: palette.ink }]}>
                {formatSignedPct(opts.letterSpacingPct)}
              </Text>
            </Pressable>
          </View>
          <View style={styles.sliderTrackRow}>
            <Pressable
              onPress={() => {
                const next = Math.max(PDF_MIN_LETTER_SPACING, opts.letterSpacingPct - 1);
                lastTrackTickRef.current = next;
                tap();
                updateOpts({ letterSpacingPct: next });
              }}
              disabled={opts.letterSpacingPct <= PDF_MIN_LETTER_SPACING}
              hitSlop={6}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: opts.letterSpacingPct <= PDF_MIN_LETTER_SPACING ? 0.36 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>−</Text>
            </Pressable>
            <Slider
              style={styles.sliderFlex}
              minimumValue={PDF_MIN_LETTER_SPACING}
              maximumValue={PDF_MAX_LETTER_SPACING}
              step={1}
              value={opts.letterSpacingPct}
              onValueChange={(v) => {
                const next = Math.round(v);
                if (next !== lastTrackTickRef.current) {
                  lastTrackTickRef.current = next;
                  tap();
                }
                updateOpts({ letterSpacingPct: next });
              }}
              minimumTrackTintColor={palette.accent}
              maximumTrackTintColor={palette.trackInactive}
              thumbTintColor={palette.accent}
            />
            <Pressable
              onPress={() => {
                const next = Math.min(PDF_MAX_LETTER_SPACING, opts.letterSpacingPct + 1);
                lastTrackTickRef.current = next;
                tap();
                updateOpts({ letterSpacingPct: next });
              }}
              disabled={opts.letterSpacingPct >= PDF_MAX_LETTER_SPACING}
              hitSlop={6}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: opts.letterSpacingPct >= PDF_MAX_LETTER_SPACING ? 0.36 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

        {/* Márgenes (%) */}
        <View style={styles.sliderSection}>
          <View style={styles.sliderHeader}>
            <Text style={[styles.rowLabel, { color: palette.ink }]}>
              {t.customizeMarginsLabel}
            </Text>
            <Pressable
              onPress={() => {
                if (opts.marginOffset === 0) return;
                tap();
                lastMarginTickRef.current = 0;
                updateOpts({ marginOffset: 0 });
              }}
              hitSlop={8}
              style={[
                styles.valueBadge,
                { backgroundColor: palette.wellBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.valueBadgeNum, { color: palette.ink }]}>
                {formatSignedPct(opts.marginOffset)}
              </Text>
            </Pressable>
          </View>
          <View style={styles.sliderTrackRow}>
            <Pressable
              onPress={() => {
                const next = Math.max(PDF_MIN_MARGIN_OFFSET, opts.marginOffset - 1);
                lastMarginTickRef.current = next;
                tap();
                updateOpts({ marginOffset: next });
              }}
              disabled={opts.marginOffset <= PDF_MIN_MARGIN_OFFSET}
              hitSlop={6}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: opts.marginOffset <= PDF_MIN_MARGIN_OFFSET ? 0.36 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>−</Text>
            </Pressable>
            <Slider
              style={styles.sliderFlex}
              minimumValue={PDF_MIN_MARGIN_OFFSET}
              maximumValue={PDF_MAX_MARGIN_OFFSET}
              step={1}
              value={opts.marginOffset}
              onValueChange={(v) => {
                const next = Math.round(v);
                if (next !== lastMarginTickRef.current) {
                  lastMarginTickRef.current = next;
                  tap();
                }
                updateOpts({ marginOffset: next });
              }}
              minimumTrackTintColor={palette.accent}
              maximumTrackTintColor={palette.trackInactive}
              thumbTintColor={palette.accent}
            />
            <Pressable
              onPress={() => {
                const next = Math.min(PDF_MAX_MARGIN_OFFSET, opts.marginOffset + 1);
                lastMarginTickRef.current = next;
                tap();
                updateOpts({ marginOffset: next });
              }}
              disabled={opts.marginOffset >= PDF_MAX_MARGIN_OFFSET}
              hitSlop={6}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.stepBtn,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: opts.marginOffset >= PDF_MAX_MARGIN_OFFSET ? 0.36 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </>
  );

  // ── TAB 2: DISEÑO (Visual Mini-Diagram Cards matching Personalizar Texto!) ──
  const designTabContent = (
    <View
      style={[
        styles.studioCardGrouped,
        { backgroundColor: palette.cardBg, borderColor: palette.border },
      ]}
    >
      {/* 1. DISEÑO DE ESTROFAS: Centrado | Bloque | Himnario */}
      <View style={styles.diagramSection}>
        <Text style={[styles.sectionEyebrow, { color: palette.muted }]}>
          {t.customizeStanzaLayoutLabel}
        </Text>
        <View style={styles.diagramRow}>
          {(
            [
              {
                key: 'center' as PdfStanzaLayout,
                label: t.customizeLayoutCentered,
                onPress: () => {
                  tap();
                  updateOpts({
                    align: 'center',
                    stanzaLayout: 'center',
                    verseNumberStyle: 'top',
                    chorusStyle: 'match',
                  });
                },
              },
              {
                key: 'block' as PdfStanzaLayout,
                label: t.customizeLayoutBlock,
                onPress: () => {
                  tap();
                  updateOpts({
                    align: 'left',
                    stanzaLayout: 'block',
                    verseNumberStyle: 'top',
                    chorusStyle: opts.chorusStyle === 'margin' ? 'center' : opts.chorusStyle,
                  });
                },
              },
              {
                key: 'hymnal' as PdfStanzaLayout,
                label: t.customizeLayoutHymnal,
                onPress: () => {
                  tap();
                  updateOpts({
                    align: 'left',
                    stanzaLayout: 'hymnal',
                    verseNumberStyle: 'margin',
                    chorusStyle: 'margin',
                  });
                },
              },
            ] as const
          ).map((preset) => {
            const selected = activeLayoutPreset === preset.key;
            const barInk = selected ? palette.accent : palette.muted;
            return (
              <Pressable
                key={preset.key}
                onPress={preset.onPress}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.diagramCard,
                  {
                    backgroundColor: selected ? palette.tileActiveBg : palette.tileBg,
                    borderColor: selected ? palette.accent : palette.border,
                    borderWidth: selected ? 1.6 : 1,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <View style={styles.layoutDiagram}>
                  {preset.key === 'center' ? (
                    <View style={styles.diagCenter}>
                      <View style={[styles.diagNumDot, { backgroundColor: barInk }]} />
                      <View style={[styles.diagLine, { width: '88%', backgroundColor: barInk }]} />
                      <View style={[styles.diagLine, { width: '68%', backgroundColor: barInk, opacity: 0.72 }]} />
                      <View style={[styles.diagLine, { width: '78%', backgroundColor: barInk, opacity: 0.72 }]} />
                    </View>
                  ) : preset.key === 'block' ? (
                    <View style={styles.diagBlock}>
                      <View style={[styles.diagNumDot, { alignSelf: 'center', backgroundColor: barInk }]} />
                      <View style={[styles.diagLine, { width: '92%', backgroundColor: barInk }]} />
                      <View style={[styles.diagLine, { width: '66%', backgroundColor: barInk, opacity: 0.72 }]} />
                      <View style={[styles.diagLine, { width: '80%', backgroundColor: barInk, opacity: 0.72 }]} />
                    </View>
                  ) : (
                    <View style={styles.diagHymnal}>
                      <View style={styles.diagHymnalRow}>
                        <Text style={[styles.diagMiniNum, { color: barInk }]}>1</Text>
                        <View style={styles.diagHymnalLines}>
                          <View style={[styles.diagLine, { width: '94%', backgroundColor: barInk }]} />
                          <View style={[styles.diagLine, { width: '72%', backgroundColor: barInk, opacity: 0.72 }]} />
                        </View>
                      </View>
                      <View style={styles.diagHymnalRow}>
                        <Text style={[styles.diagMiniNum, { color: palette.accent }]}>C</Text>
                        <View style={styles.diagHymnalLines}>
                          <View style={[styles.diagLine, { width: '82%', backgroundColor: palette.accent, opacity: 0.85 }]} />
                          <View style={[styles.diagLine, { width: '60%', backgroundColor: palette.accent, opacity: 0.58 }]} />
                        </View>
                      </View>
                    </View>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  style={[
                    styles.diagramLabel,
                    { color: selected ? palette.accent : palette.ink },
                    selected && fonts.sansSemiBold,
                  ]}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

      {/* 2. NÚMEROS DE ESTROFA: Arriba | Al lado */}
      <View style={styles.diagramSection}>
        <Text style={[styles.sectionEyebrow, { color: palette.muted }]}>
          {t.customizeVerseNumbersLabel}
        </Text>
        <View style={styles.diagramRow}>
          {(
            [
              { key: 'top' as PdfVerseNumberStyle, label: t.customizeNumbersTop },
              { key: 'margin' as PdfVerseNumberStyle, label: t.customizeNumbersMargin },
            ] as const
          ).map((opt) => {
            const selected = opts.verseNumberStyle === opt.key;
            const numInk = selected ? palette.accent : palette.ink;
            const lineInk = selected ? palette.accent : palette.muted;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  tap();
                  if (opt.key === 'margin') {
                    updateOpts({
                      align: 'left',
                      stanzaLayout: 'hymnal',
                      verseNumberStyle: 'margin',
                    });
                  } else {
                    updateOpts({
                      verseNumberStyle: 'top',
                      stanzaLayout: opts.align === 'left' ? 'block' : 'center',
                    });
                  }
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.diagramCard,
                  {
                    backgroundColor: selected ? palette.tileActiveBg : palette.tileBg,
                    borderColor: selected ? palette.accent : palette.border,
                    borderWidth: selected ? 1.6 : 1,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <View style={styles.subDiagram}>
                  {opt.key === 'top' ? (
                    <View style={styles.diagNumTopWrap}>
                      <Text style={[styles.diagHighlightBadge, { color: numInk }]}>1</Text>
                      <View style={[styles.diagLine, { width: '78%', backgroundColor: lineInk, opacity: 0.45 }]} />
                      <View style={[styles.diagLine, { width: '62%', backgroundColor: lineInk, opacity: 0.35 }]} />
                    </View>
                  ) : (
                    <View style={styles.diagNumSideWrap}>
                      <Text style={[styles.diagHighlightBadge, styles.diagSideBadge, { color: numInk }]}>1</Text>
                      <View style={styles.diagSideLines}>
                        <View style={[styles.diagLine, { width: '92%', backgroundColor: lineInk, opacity: 0.45 }]} />
                        <View style={[styles.diagLine, { width: '70%', backgroundColor: lineInk, opacity: 0.35 }]} />
                      </View>
                    </View>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.diagramLabel,
                    { color: selected ? palette.accent : palette.ink },
                    selected && fonts.sansSemiBold,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

      {/* 3. CORO: Igual | Centrado | Al lado */}
      <View style={styles.diagramSection}>
        <Text style={[styles.sectionEyebrow, { color: palette.muted }]}>
          {t.customizeChorusStyleLabel}
        </Text>
        <View style={styles.diagramRow}>
          {(
            [
              { key: 'match' as PdfChorusStyle, label: t.customizeChorusMatch },
              { key: 'center' as PdfChorusStyle, label: t.customizeChorusCentered },
              { key: 'margin' as PdfChorusStyle, label: t.customizeChorusMargin },
            ] as const
          ).map((opt) => {
            const selected = opts.chorusStyle === opt.key;
            const coroInk = selected ? palette.accent : palette.ink;
            const lineInk = selected ? palette.accent : palette.muted;
            const matchCentered = activeLayoutPreset === 'center';
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  tap();
                  if (opt.key === 'margin') {
                    updateOpts({
                      align: 'left',
                      stanzaLayout: opts.verseNumberStyle === 'margin' ? 'hymnal' : 'block',
                      chorusStyle: 'margin',
                    });
                  } else {
                    updateOpts({ chorusStyle: opt.key });
                  }
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.diagramCard,
                  {
                    backgroundColor: selected ? palette.tileActiveBg : palette.tileBg,
                    borderColor: selected ? palette.accent : palette.border,
                    borderWidth: selected ? 1.6 : 1,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <View style={styles.subDiagram}>
                  {opt.key === 'match' ? (
                    <View style={matchCentered ? styles.diagNumTopWrap : styles.diagBlockSmall}>
                      <Text style={[styles.diagChorusTag, { color: coroInk, alignSelf: 'center' }]}>C</Text>
                      <View style={[styles.diagLine, { width: '86%', backgroundColor: lineInk, opacity: 0.45 }]} />
                      <View style={[styles.diagLine, { width: '64%', backgroundColor: lineInk, opacity: 0.35 }]} />
                    </View>
                  ) : opt.key === 'center' ? (
                    <View style={styles.diagNumTopWrap}>
                      <Text style={[styles.diagChorusTag, { color: coroInk }]}>
                        {t.customizeChorusStyleLabel}
                      </Text>
                      <View style={[styles.diagLine, { width: '84%', backgroundColor: coroInk, opacity: 0.72 }]} />
                      <View style={[styles.diagLine, { width: '60%', backgroundColor: coroInk, opacity: 0.5 }]} />
                    </View>
                  ) : (
                    <View style={styles.diagNumSideWrap}>
                      <Text style={[styles.diagHighlightBadge, styles.diagSideBadge, { color: coroInk }]}>C</Text>
                      <View style={styles.diagSideLines}>
                        <View style={[styles.diagLine, { width: '90%', backgroundColor: coroInk, opacity: 0.72 }]} />
                        <View style={[styles.diagLine, { width: '68%', backgroundColor: coroInk, opacity: 0.5 }]} />
                      </View>
                    </View>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.diagramLabel,
                    { color: selected ? palette.accent : palette.ink },
                    selected && fonts.sansSemiBold,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

      {/* 4. REPETICIONES: Clásico (/:/ ) | Diagonales (//) | Himnario (::) */}
      <View style={styles.diagramSection}>
        <Text style={[styles.sectionEyebrow, { color: palette.muted }]}>
          {t.customizeRepeatMarksLabel}
        </Text>
        <View style={styles.diagramRow}>
          {(
            [
              { key: 'slash-colon' as PdfRepeatMarkStyle, label: t.customizeRepeatSlashColon },
              { key: 'slashes' as PdfRepeatMarkStyle, label: t.customizeRepeatSlashes },
              { key: 'colons' as PdfRepeatMarkStyle, label: t.customizeRepeatColons },
            ] as const
          ).map((opt) => {
            const selected = opts.repeatMarkStyle === opt.key;
            const sym = REPEAT_MARK_SYMBOLS[opt.key];
            const symInk = selected ? palette.accent : palette.ink;
            const lineInk = selected ? palette.accent : palette.muted;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  tap();
                  updateOpts({ repeatMarkStyle: opt.key });
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.diagramCard,
                  {
                    backgroundColor: selected ? palette.tileActiveBg : palette.tileBg,
                    borderColor: selected ? palette.accent : palette.border,
                    borderWidth: selected ? 1.6 : 1,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <View style={styles.subDiagram}>
                  <View style={styles.diagRepeatWrap}>
                    <View
                      style={[
                        styles.diagLine,
                        { width: '68%', backgroundColor: lineInk, opacity: 0.34 },
                      ]}
                    />
                    <View style={styles.diagRepeatRow}>
                      <Text style={[styles.diagRepeatSym, { color: symInk }]} numberOfLines={1}>
                        {sym}
                      </Text>
                      <View
                        style={[
                          styles.diagLine,
                          styles.diagRepeatBar,
                          { backgroundColor: symInk, opacity: selected ? 0.85 : 0.55 },
                        ]}
                      />
                      <Text style={[styles.diagRepeatSym, { color: symInk }]} numberOfLines={1}>
                        {sym}
                      </Text>
                    </View>
                  </View>
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.diagramLabel,
                    { color: selected ? palette.accent : palette.ink },
                    selected && fonts.sansSemiBold,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );

  // ── TAB 3: PÁGINA (Top-Left Official Emblem, Paper, Copies, Columns, Ink, Content Switches, Reset) ──
  const pageTabContent = (
    <>
      {/* Top-Left Official Emblem Picker (Ninguno · Escudo · Logo EBP — original church assets) */}
      <View
        style={[
          styles.studioCardGrouped,
          { backgroundColor: palette.cardBg, borderColor: palette.border },
        ]}
      >
        <View style={styles.diagramSection}>
          <Text style={[styles.sectionEyebrow, { color: palette.muted }]}>
            {t.pdfEmblemLabel}
          </Text>
          <View style={styles.diagramRow} accessibilityRole="radiogroup">
            {(
              [
                { key: 'none' as PdfEmblem, label: t.pdfEmblemNone },
                { key: 'crest' as PdfEmblem, label: t.pdfEmblemCrest },
                { key: 'logo' as PdfEmblem, label: t.pdfEmblemLogo },
              ] as const
            ).map((opt) => {
              const selected = opts.emblem === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    if (!selected) {
                      tap();
                      updateOpts({ emblem: opt.key });
                    }
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  style={({ pressed }) => [
                    styles.diagramCard,
                    {
                      backgroundColor: selected ? palette.tileActiveBg : palette.tileBg,
                      borderColor: selected ? palette.accent : palette.border,
                      borderWidth: selected ? 1.6 : 1,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <View style={styles.emblemPreviewBox}>
                    {opt.key === 'none' ? (
                      <AppMenuIcon
                        ios="nosign"
                        android="block"
                        size={20}
                        color={selected ? palette.accent : palette.muted}
                      />
                    ) : opt.key === 'crest' ? (
                      <Image
                        source={EBP_CREST_MODULE}
                        resizeMode="contain"
                        style={styles.emblemThumbCrest}
                      />
                    ) : (
                      <View style={styles.emblemLogoBadge}>
                        <Image
                          source={opts.ink === 'mono' ? EBP_LOGO_MONO_MODULE : EBP_LOGO_MODULE}
                          resizeMode="contain"
                          style={styles.emblemThumbLogo}
                        />
                      </View>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.diagramLabel,
                      { color: selected ? palette.accent : palette.ink },
                      selected && fonts.sansSemiBold,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <View
        style={[
          styles.studioCardCompact,
          { backgroundColor: palette.cardBg, borderColor: palette.border },
        ]}
      >
        {/* Formato */}
        <View style={styles.segRow}>
          <Text numberOfLines={1} style={[styles.rowLabel, { color: palette.ink }]}>
            {t.pdfFormat}
          </Text>
          <StudioSeg<PdfFormat>
            value={opts.format}
            palette={palette}
            onChange={(v) => {
              tap();
              updateOpts({ format: v });
            }}
            options={[
              { value: 'single', label: singlePageShort },
              { value: 'two-up', label: t.pdfTwoCopiesShort },
            ]}
          />
        </View>

        <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

        {/* Columnas */}
        <View style={styles.segRow}>
          <Text numberOfLines={1} style={[styles.rowLabel, { color: palette.ink }]}>
            {t.pdfColumns}
          </Text>
          <StudioSeg<1 | 2>
            value={opts.columns}
            palette={palette}
            onChange={(v) => {
              tap();
              updateOpts({ columns: v });
            }}
            options={[
              { value: 1, label: t.pdfColOneShort },
              { value: 2, label: t.pdfColTwoShort },
            ]}
          />
        </View>

        <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

        {/* Papel + Dimensions */}
        <View style={styles.paperGroup}>
          <View style={styles.segRow}>
            <Text numberOfLines={1} style={[styles.rowLabel, { color: palette.ink }]}>
              {t.pdfPaper}
            </Text>
            <StudioSeg<PdfPaper>
              value={opts.paper}
              palette={palette}
              onChange={(v) => {
                tap();
                updateOpts({ paper: v });
              }}
              options={[
                { value: 'letter', label: t.pdfPaperLetter },
                { value: 'a4', label: t.pdfPaperA4 },
              ]}
            />
          </View>
          <Text style={[styles.paperNote, { color: palette.muted }]}>{paperNote}</Text>
        </View>

        <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />

        {/* Tinta */}
        <View style={styles.segRow}>
          <Text numberOfLines={1} style={[styles.rowLabel, { color: palette.ink }]}>
            {t.pdfInkLabel}
          </Text>
          <StudioSeg<PdfInk>
            value={opts.ink}
            palette={palette}
            onChange={(v) => {
              tap();
              updateOpts({ ink: v });
            }}
            options={[
              { value: 'classic', label: t.pdfInkClassic, swatchColor: '#6E1619' },
              { value: 'mono', label: t.pdfInkMono, swatchColor: '#111111' },
            ]}
          />
        </View>
      </View>

      {/* Content Elements Card (crisp native switches) */}
      <View
        style={[
          styles.studioCardCompact,
          { backgroundColor: palette.cardBg, borderColor: palette.border },
        ]}
      >
        {contentChecks.map(([key, label], idx) => {
          const checked = Boolean(opts[key]);
          return (
            <React.Fragment key={key}>
              {idx > 0 && (
                <View style={[styles.rowHairline, { backgroundColor: palette.divider }]} />
              )}
              <Pressable
                onPress={() => {
                  tap();
                  updateOpts({ [key]: !checked } as Partial<PdfOptions>);
                }}
                accessibilityRole="switch"
                accessibilityState={{ checked }}
                style={styles.switchRowCompact}
              >
                <Text style={[styles.checkLabel, { color: palette.ink }]}>{label}</Text>
                <Switch
                  value={checked}
                  onValueChange={(next) => {
                    tap();
                    updateOpts({ [key]: next } as Partial<PdfOptions>);
                  }}
                  trackColor={{ false: palette.trackInactive, true: palette.switchOn }}
                  thumbColor="#FFFFFF"
                />
              </Pressable>
            </React.Fragment>
          );
        })}
      </View>

      {/* Subtle Restablecer valores button */}
      <Pressable
        onPress={handleReset}
        hitSlop={6}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.resetLinkBtn,
          {
            borderColor: palette.borderStrong,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <AppMenuIcon
          ios="arrow.counterclockwise"
          android="restart-alt"
          size={12}
          color={palette.muted}
        />
        <Text style={[styles.resetLinkText, { color: palette.muted }]}>
          {t.pdfResetDefaults}
        </Text>
      </Pressable>
    </>
  );

  const studioControls = (
    <View style={isTablet ? styles.controlsTablet : styles.controlsFlex}>
      {studioTabsBar}
      <ScrollView
        style={styles.controlsScroll}
        contentContainerStyle={styles.controlsContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {activeTab === 'text'
          ? textTabContent
          : activeTab === 'design'
            ? designTabContent
            : pageTabContent}
      </ScrollView>
    </View>
  );

  return (
    <View
      onLayout={(e) => {
        const { width: w, y } = e.nativeEvent.layout;
        if (Math.abs(w - containerWidth) > 1) setContainerWidth(w);
        if (Math.abs(y - rootOffsetY) > 0.5) setRootOffsetY(y);
      }}
      style={[
        styles.root,
        outerPadX > 0 && { paddingHorizontal: outerPadX },
      ]}
    >
      {/* Cohesive full-sheet Sacred Ink Light (#FAF6EF) / Dark Studio (#111010) surface */}
      <View
        pointerEvents="none"
        style={[
          styles.studioSheetFill,
          {
            backgroundColor: palette.studioBg,
            top: -(10 + rootOffsetY),
            left: outerPadX > 0 ? 0 : -20,
            right: outerPadX > 0 ? 0 : -20,
          },
        ]}
      />

      {/* Centered Editorial Studio Header */}
      <View
        style={[
          styles.headerRow,
          {
            borderBottomColor: palette.border,
            paddingTop: rootOffsetY < 2 ? 4 : 0,
          },
        ]}
      >
        <Pressable
          onPress={onBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t.pdfBackToShare}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <AppMenuIcon ios="chevron.left" android="chevron-left" size={16} color={palette.ink} />
        </Pressable>

        <View style={styles.headerCopy}>
          <Text numberOfLines={1} style={[styles.headerTitle, { color: palette.ink }]}>
            {t.pdfStudioTitle}
          </Text>
          <Text numberOfLines={1} style={[styles.headerSub, { color: palette.muted }]}>
            {`${hymnKindLabel(hymn, hymnLanguage)} · ${hymn.title}`}
          </Text>
        </View>

        <GlassCloseButton
          onPress={onClose}
          accessibilityLabel={t.pdfClosePdfPreview}
          size={36}
        />
      </View>

      {/* Responsive Split (iPad) or Pinned-Preview-Over-Tabs Stack (iPhone) */}
      <View style={isTablet ? styles.bodyTablet : styles.bodyPhone}>
        {isTablet ? (
          <>
            {studioControls}
            {paperStage}
          </>
        ) : (
          <>
            {paperStage}
            {studioControls}
          </>
        )}
      </View>

      {/* Sticky Studio Action Footer */}
      <View style={[styles.footerWrap, { borderTopColor: palette.border }]}>
        <Text
          numberOfLines={1}
          style={[styles.statusLine, { color: palette.muted }]}
          accessibilityLiveRegion="polite"
        >
          {statusSummary}
        </Text>
        {error ? (
          <Text style={[styles.errorLine, { color: theme.error ?? '#B3261E' }]}>{error}</Text>
        ) : null}

        <View style={styles.actionsRow}>
          <Pressable
            onPress={handlePrint}
            disabled={!!busy}
            accessibilityRole="button"
            accessibilityLabel={t.pdfPrint}
            style={({ pressed }) => [
              hasNativePdfPng && !isTablet ? styles.printIconBtn : styles.secondaryBtn,
              {
                backgroundColor: palette.secondaryBtnBg,
                borderColor: palette.secondaryBtnBorder,
                opacity: busy && busy !== 'print' ? 0.55 : pressed ? 0.78 : 1,
              },
            ]}
          >
            {busy === 'print' ? (
              <ActivityIndicator size="small" color={palette.ink} />
            ) : (
              <>
                <AppMenuIcon ios="printer" android="print" size={17} color={palette.ink} />
                {(!hasNativePdfPng || isTablet) && (
                  <Text numberOfLines={1} style={[styles.secondaryTxt, { color: palette.ink }]}>
                    {t.pdfPrint}
                  </Text>
                )}
              </>
            )}
          </Pressable>

          {hasNativePdfPng && (
            <Pressable
              onPress={handleSharePng}
              disabled={!!busy}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: palette.secondaryBtnBg,
                  borderColor: palette.secondaryBtnBorder,
                  opacity: busy && busy !== 'png' ? 0.55 : pressed ? 0.78 : 1,
                },
              ]}
            >
              {busy === 'png' ? (
                <ActivityIndicator size="small" color={palette.ink} />
              ) : (
                <>
                  <AppMenuIcon ios="photo" android="image" size={16} color={palette.ink} />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.84}
                    style={[styles.secondaryTxt, { color: palette.ink }]}
                  >
                    {t.pdfSharePngAction}
                  </Text>
                </>
              )}
            </Pressable>
          )}

          <Pressable
            onPress={handleShare}
            disabled={!!busy}
            accessibilityRole="button"
            style={({ pressed }) => [
              hasNativePdfPng ? styles.primaryBtnBalanced : styles.primaryBtn,
              {
                backgroundColor: palette.accent,
                opacity: busy && busy !== 'share' ? 0.55 : pressed ? 0.86 : 1,
              },
            ]}
          >
            {busy === 'share' ? (
              <ActivityIndicator size="small" color={palette.onAccent} />
            ) : (
              <>
                <AppMenuIcon
                  ios="square.and.arrow.up"
                  android="ios-share"
                  size={16}
                  color={palette.onAccent}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.84}
                  style={[styles.primaryTxt, { color: palette.onAccent }]}
                >
                  {t.pdfShareAction}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

interface SegOption<T extends string | number> {
  value: T;
  label: string;
  swatchColor?: string;
}

function StudioSeg<T extends string | number>({
  value,
  onChange,
  options,
  palette,
  fullWidth = false,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegOption<T>[];
  palette: StudioPalette;
  fullWidth?: boolean;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.segTrack,
        fullWidth && styles.segTrackFull,
        {
          backgroundColor: palette.segTrackBg,
          borderColor: palette.border,
        },
      ]}
    >
      {options.map((o) => {
        const active = o.value === value;
        const fg = active ? palette.segActiveFg : palette.muted;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => {
              if (!active) onChange(o.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={({ pressed }) => [
              styles.segPill,
              fullWidth && styles.segPillFull,
              active && [
                styles.segPillActive,
                {
                  backgroundColor: palette.segActiveBg,
                },
              ],
              pressed && !active && { opacity: 0.72 },
            ]}
          >
            {o.swatchColor ? (
              <View
                style={[
                  styles.inkSwatchDot,
                  {
                    backgroundColor: o.swatchColor,
                    borderColor: active ? 'rgba(0,0,0,0.16)' : 'rgba(128,128,128,0.35)',
                  },
                ]}
              />
            ) : null}
            <Text numberOfLines={1} style={[styles.segPillText, { color: fg }]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 0,
    position: 'relative',
  },
  studioSheetFill: {
    position: 'absolute',
    bottom: -56,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 0,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  headerTitle: {
    ...fonts.sansBold,
    fontSize: 16.5,
    letterSpacing: -0.25,
    textAlign: 'center',
  },
  headerSub: {
    ...fonts.medium,
    fontSize: 13,
    marginTop: 1.5,
    textAlign: 'center',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bodyPhone: {
    flex: 1,
    minHeight: 0,
    flexDirection: 'column',
  },
  bodyTablet: {
    flex: 1,
    minHeight: 0,
    flexDirection: 'row',
    gap: 14,
    paddingTop: 10,
  },
  stageWrap: {
    position: 'relative',
    marginTop: 10,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  stageTablet: {
    flex: 1,
    marginTop: 0,
    marginBottom: 10,
  },
  stageCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgStageScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 10,
  },
  paperShadow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  paperClip: {
    flex: 1,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  pageCountPill: {
    position: 'absolute',
    left: 9,
    bottom: 9,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(24, 21, 20, 0.78)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(252, 249, 242, 0.18)',
  },
  pageCountText: {
    ...fonts.sansSemiBold,
    fontSize: 10.5,
    color: 'rgba(252, 249, 242, 0.92)',
    fontVariant: ['tabular-nums'],
  },
  quickLookPill: {
    position: 'absolute',
    right: 9,
    bottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(24, 21, 20, 0.84)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(252, 249, 242, 0.24)',
  },
  quickLookText: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    color: '#FCF9F2',
  },
  studioTabBarWrap: {
    paddingTop: 10,
    paddingBottom: 6,
  },
  controlsFlex: {
    flex: 1,
    minHeight: 0,
  },
  controlsTablet: {
    width: 352,
    minHeight: 0,
    flexGrow: 0,
  },
  controlsScroll: {
    flex: 1,
    minHeight: 0,
  },
  controlsContent: {
    paddingTop: 4,
    paddingBottom: 16,
    gap: 10,
  },
  sectionEyebrow: {
    ...fonts.sansBold,
    fontSize: 10.5,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  fontGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  fontCard: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderCurve: 'continuous',
    gap: 1,
  },
  aaEditorial: {
    ...fonts.regular,
    fontSize: 21,
    lineHeight: 24,
  },
  aaClassic: {
    ...fonts.bold,
    fontSize: 19,
    lineHeight: 24,
  },
  aaModern: {
    ...fonts.sansSemiBold,
    fontSize: 19,
    lineHeight: 24,
  },
  fontCardTitle: {
    ...fonts.sansBold,
    fontSize: 12,
    lineHeight: 15,
  },
  fontCardSub: {
    ...fonts.sansRegular,
    fontSize: 10,
    lineHeight: 12.5,
  },
  quickChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickChip: {
    flex: 1,
    height: 36,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  quickChipText: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
  },
  studioCardGrouped: {
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 4,
  },
  studioCardCompact: {
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 10,
  },
  switchRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    gap: 10,
  },
  boldGlyph: {
    ...fonts.bold,
    fontSize: 16,
    width: 20,
    textAlign: 'center',
  },
  sliderSection: {
    paddingVertical: 8,
    gap: 4,
  },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  rowLabel: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    flexShrink: 1,
  },
  valueBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  valueBadgeNum: {
    ...fonts.sansBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  valueBadgeUnit: {
    ...fonts.sansSemiBold,
    fontSize: 10.5,
  },
  sliderTrackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sliderFlex: {
    flex: 1,
    height: 28,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepBtnGlyph: {
    ...fonts.sansBold,
    fontSize: 16,
    lineHeight: 18,
  },
  rowHairline: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },

  // ── Visual Mini-Diagram Cards (matching Personalizar Texto) ──
  diagramSection: {
    paddingVertical: 10,
    gap: 8,
  },
  diagramRow: {
    flexDirection: 'row',
    gap: 8,
  },
  diagramCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    borderCurve: 'continuous',
    paddingVertical: 9,
    paddingHorizontal: 7,
    alignItems: 'center',
    gap: 6,
  },
  diagramLabel: {
    ...fonts.sansMedium,
    fontSize: 12,
    textAlign: 'center',
  },
  layoutDiagram: {
    width: '100%',
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  subDiagram: {
    width: '100%',
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  diagCenter: {
    width: '100%',
    alignItems: 'center',
    gap: 3.5,
  },
  diagBlock: {
    width: '86%',
    alignItems: 'flex-start',
    gap: 3.5,
  },
  diagBlockSmall: {
    width: '80%',
    alignItems: 'flex-start',
    gap: 3,
  },
  diagHymnal: {
    width: '100%',
    gap: 4.5,
  },
  diagHymnalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  diagMiniNum: {
    ...fonts.sansBold,
    fontSize: 9,
    width: 10,
    textAlign: 'right',
    lineHeight: 11,
  },
  diagHymnalLines: {
    flex: 1,
    gap: 2.5,
  },
  diagNumDot: {
    width: 8,
    height: 2.5,
    borderRadius: 2,
    marginBottom: 1,
  },
  diagLine: {
    height: 2.5,
    borderRadius: 2,
  },
  diagNumTopWrap: {
    width: '100%',
    alignItems: 'center',
    gap: 3,
  },
  diagNumSideWrap: {
    width: '82%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  diagSideLines: {
    flex: 1,
    gap: 3,
  },
  diagHighlightBadge: {
    ...fonts.sansBold,
    fontSize: 10.5,
    lineHeight: 12,
  },
  diagSideBadge: {
    width: 11,
    textAlign: 'right',
  },
  diagChorusTag: {
    ...fonts.sansBold,
    fontSize: 8.5,
    letterSpacing: 0.6,
    lineHeight: 10,
  },
  diagRepeatWrap: {
    width: '100%',
    alignItems: 'center',
    gap: 4,
  },
  diagRepeatRow: {
    width: '92%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3.5,
  },
  diagRepeatSym: {
    ...fonts.sansBold,
    fontSize: 9.5,
    lineHeight: 11,
  },
  diagRepeatBar: {
    flex: 1,
  },

  // ── Page Tab Controls ──
  segRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
  },
  paperGroup: {
    paddingBottom: 7,
  },
  paperNote: {
    ...fonts.sansRegular,
    fontSize: 11,
    marginTop: -2,
    fontVariant: ['tabular-nums'],
  },
  segTrack: {
    flexDirection: 'row',
    padding: 2.5,
    borderRadius: 10,
    borderWidth: 1,
    gap: 2,
  },
  segTrackFull: {
    width: '100%',
  },
  segPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 7.5,
  },
  segPillFull: {
    flex: 1,
  },
  segPillActive: {
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segPillText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
  },
  inkSwatchDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
  checkLabel: {
    ...fonts.sansMedium,
    fontSize: 13.5,
    flex: 1,
  },
  resetLinkBtn: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 2,
  },
  resetLinkText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
  },

  // ── Sticky Footer ──
  footerWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    gap: 8,
  },
  statusLine: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  errorLine: {
    ...fonts.sansMedium,
    fontSize: 12,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  printIconBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  secondaryTxt: {
    ...fonts.sansBold,
    fontSize: 14,
  },
  primaryBtn: {
    flex: 1.35,
    height: 46,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
  },
  primaryBtnBalanced: {
    flex: 1.08,
    height: 46,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  primaryTxt: {
    ...fonts.sansBold,
    fontSize: 14,
  },
  emblemPreviewBox: {
    width: '100%',
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemThumbCrest: {
    width: 26,
    height: 36,
  },
  emblemLogoBadge: {
    width: 34,
    height: 36,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  emblemThumbLogo: {
    width: 28,
    height: 30,
  },
});
