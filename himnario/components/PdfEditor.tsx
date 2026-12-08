/**
 * PdfEditor — Editorial Print & PDF Studio for iPhone, iPad, and Android
 * (100% visual & functional parity with desktop `docs/js/pdf-export.js` v46 + `docs/css/sharing.css`).
 *
 * - iOS (Build #50+): Real vector PDF generated via Apple `UIGraphicsPDFRenderer` (~15ms),
 *   framed inside a crisp darkroom studio mat so all 4 page boundaries pop in both Light & Dark mode,
 *   with compact corner `QLPreviewController` Quick Look / Apple Pencil Markup pill,
 *   native AirPrint (`UIPrintInteractionController`), and native Share Sheet (`UIActivityViewController`).
 * - Android / pre-Build #50 fallback: Multi-page `SvgXml` preview + `expo-print` HTML export.
 * - Cohesive Sacred Ink Light (`#FAF6EF` / `#FFFFFF` cards) & Dark Studio (`#111010` / `#1A1818` cards)
 *   visual controls tailored to phone & tablet width — zero cold `#F2F2F7` grouped Form boxes.
 * - Rendered inside `ShareSheet`'s modal (zero nested modals) so it works from reader & player.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type TextStyle,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Slider from '@react-native-community/slider';
import { SvgXml } from 'react-native-svg';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Haptics from '../utils/haptics';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import AppMenuIcon from './AppMenuIcon';
import {
  generateNativePdf,
  getNativePdfPreviewView,
  isNativePdfKitAvailable,
  openNativeQuickLook,
  printNativePdf,
} from '../modules/native-pdf-kit';
import {
  PDF_DEFAULT_OPTIONS,
  PDF_MAX_FONT,
  PDF_MAX_LEADING,
  PDF_MIN_FONT,
  PDF_MIN_LEADING,
  PDF_PREFS_STORAGE_KEY,
  buildNativePdfPayload,
  buildPdfHtml,
  buildPdfPageSvgs,
  buildPdfPlan,
  findMaxOnePageSize,
  hymnKindLabel,
  paperDimensionsNote,
  pdfStatusText,
  sanitizePdfOptions,
  type PdfAlign,
  type PdfFontFamily,
  type PdfFormat,
  type PdfHymn,
  type PdfInk,
  type PdfOptions,
  type PdfPaper,
  type SvgFonts,
} from '../utils/pdfLayout';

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
  accent: string;
  onAccent: string;
  ink: string;
  muted: string;
  border: string;
  borderStrong: string;
  divider: string;
  trackInactive: string;
  checkOffBg: string;
  checkOffBorder: string;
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
  accent: '#6E1619',
  onAccent: '#FCF9F2',
  ink: '#1C1917',
  muted: '#655A53',
  border: '#E2DBD0',
  borderStrong: '#D3C9BC',
  divider: '#EDE7DD',
  trackInactive: '#DDD5C8',
  checkOffBg: '#FAF6EF',
  checkOffBorder: '#C7BDB0',
  stageMatBg: '#171414',
  stageBorder: 'rgba(28, 25, 23, 0.16)',
  secondaryBtnBg: '#FFFFFF',
  secondaryBtnBorder: '#D5CCBF',
};

const DARK_STUDIO_PALETTE: StudioPalette = {
  studioBg: '#111010',
  cardBg: '#1A1818',
  wellBg: '#252222',
  segTrackBg: '#141212',
  segActiveBg: '#FCF9F2',
  segActiveFg: '#171211',
  fontActiveBg: '#FCF9F2',
  fontActiveBorder: '#FCF9F2',
  fontActiveFg: '#171211',
  fontActiveSub: '#5F5650',
  accent: '#FCF9F2',
  onAccent: '#171211',
  ink: '#FCF9F2',
  muted: '#A89F97',
  border: 'rgba(252, 249, 242, 0.11)',
  borderStrong: 'rgba(252, 249, 242, 0.18)',
  divider: 'rgba(252, 249, 242, 0.08)',
  trackInactive: 'rgba(252, 249, 242, 0.20)',
  checkOffBg: 'rgba(252, 249, 242, 0.04)',
  checkOffBorder: 'rgba(252, 249, 242, 0.28)',
  stageMatBg: '#0D0C0C',
  stageBorder: 'rgba(252, 249, 242, 0.12)',
  secondaryBtnBg: '#221F1F',
  secondaryBtnBorder: 'rgba(252, 249, 242, 0.16)',
};

function shallowEqualOpts(a: PdfOptions, b: PdfOptions): boolean {
  return (
    a.format === b.format &&
    a.columns === b.columns &&
    a.paper === b.paper &&
    a.font === b.font &&
    a.fontSize === b.fontSize &&
    a.leading === b.leading &&
    a.align === b.align &&
    a.ink === b.ink &&
    a.fitOnePage === b.fitOnePage &&
    a.includeTitle === b.includeTitle &&
    a.includeEyebrow === b.includeEyebrow &&
    a.includeRule === b.includeRule &&
    a.includeMeta === b.includeMeta &&
    a.includeFooter === b.includeFooter
  );
}

export interface PdfEditorProps {
  hymn: PdfHymn;
  onBack: () => void;
  onClose: () => void;
}

export default function PdfEditor({ hymn, onBack, onClose }: PdfEditorProps) {
  const { theme, isDarkMode, fontSizeMultiplier, lineHeightMultiplier } = useTheme();
  const { language, hymnLanguage, t } = useLanguage();
  const lang: 'es' | 'en' = language === 'en' ? 'en' : 'es';
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = windowWidth >= 768;

  const palette = isDarkMode ? DARK_STUDIO_PALETTE : LIGHT_STUDIO_PALETTE;
  const hasNativePdfKit = HAS_NATIVE_PDF_KIT;

  const [opts, setOpts] = useState<PdfOptions>(PDF_DEFAULT_OPTIONS);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [nativePdfUri, setNativePdfUri] = useState<string | null>(null);
  const [busy, setBusy] = useState<'share' | 'print' | 'quicklook' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [rootOffsetY, setRootOffsetY] = useState(0);
  const [stageBox, setStageBox] = useState({ width: 0, height: 0 });

  const renderSeqRef = useRef(0);
  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSizeTickRef = useRef(PDF_DEFAULT_OPTIONS.fontSize);
  const lastLeadTickRef = useRef(PDF_DEFAULT_OPTIONS.leading);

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

  const plan = useMemo(() => buildPdfPlan(hymn, opts), [hymn, opts]);

  // Live Native PDFKit generation (~15ms on background queue) so inline PDFView is always real vector PDF
  useEffect(() => {
    if (!hasNativePdfKit || !prefsLoaded) return;
    const seq = ++renderSeqRef.current;
    const timer = setTimeout(() => {
      const payload = buildNativePdfPayload(hymn, plan, opts, hymnLanguage);
      generateNativePdf(payload)
        .then((uri) => {
          if (seq === renderSeqRef.current && uri) {
            setNativePdfUri(uri);
          }
        })
        .catch(() => {});
    }, 26);
    return () => clearTimeout(timer);
  }, [hasNativePdfKit, prefsLoaded, hymn, plan, opts, hymnLanguage]);

  // Fallback SVG previews (used when NativePdfKit is unavailable, e.g., Android or older iOS binary)
  const fallbackSvgs = useMemo(() => {
    if (hasNativePdfKit && NativePdfView) return [];
    return buildPdfPageSvgs(hymn, plan, opts, PREVIEW_SVG_FONTS, hymnLanguage);
  }, [hasNativePdfKit, hymn, plan, opts, hymnLanguage]);

  const tap = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const createPdfFile = useCallback(async (): Promise<string> => {
    if (hasNativePdfKit) {
      const payload = buildNativePdfPayload(hymn, plan, opts, hymnLanguage);
      const uri = await generateNativePdf(payload);
      if (uri) {
        setNativePdfUri(uri);
        return uri;
      }
    }
    const svgs = buildPdfPageSvgs(hymn, plan, opts, PRINT_SVG_FONTS, hymnLanguage);
    const page = plan.page;
    const file = await Print.printToFileAsync({
      html: buildPdfHtml(svgs, plan),
      width: page.w,
      height: page.h,
      margins: NO_MARGINS,
    });
    return file.uri;
  }, [hasNativePdfKit, hymn, plan, opts, hymnLanguage]);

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
      const uri = nativePdfUri || (await createPdfFile());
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

  const handleMatchReader = useCallback(() => {
    tap();
    const readerPx = Math.round(22 * fontSizeMultiplier);
    const mappedPt = Math.max(8, Math.min(32, Math.round(readerPx * 0.56 * 2) / 2));
    const mappedLead = Math.max(
      PDF_MIN_LEADING,
      Math.min(PDF_MAX_LEADING, Math.round(lineHeightMultiplier * 20) / 20),
    );
    lastSizeTickRef.current = mappedPt;
    lastLeadTickRef.current = mappedLead;
    updateOpts({ font: 'editorial', fontSize: mappedPt, leading: mappedLead });
  }, [fontSizeMultiplier, lineHeightMultiplier, tap, updateOpts]);

  const handleReset = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    lastSizeTickRef.current = PDF_DEFAULT_OPTIONS.fontSize;
    lastLeadTickRef.current = PDF_DEFAULT_OPTIONS.leading;
    updateOpts({ ...PDF_DEFAULT_OPTIONS });
  }, [updateOpts]);

  // Derived compact labels from LanguageContext keys (zero hardcoded locale conditionals)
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

  // Adapt cleanly whether parent ShareSheet provides horizontal padding (20pt) or renders full-bleed
  const measuredRootW = containerWidth > 0 ? containerWidth : Math.max(280, windowWidth - 40);
  const needsOuterPad = containerWidth > windowWidth - 16;
  const outerPadX = needsOuterPad ? 18 : 0;

  const phoneStageHeight = Math.max(198, Math.min(240, Math.round(windowHeight * 0.275)));
  const fallbackStageW = isTablet
    ? Math.max(260, measuredRootW - 356)
    : Math.max(240, measuredRootW - outerPadX * 2);
  const fallbackStageH = isTablet
    ? Math.max(300, Math.round(windowHeight * 0.92) - 180)
    : phoneStageHeight;

  const effStageW = stageBox.width > 0 ? stageBox.width : fallbackStageW;
  const effStageH = stageBox.height > 0 ? stageBox.height : fallbackStageH;

  // Compute exact paper sheet frame inside the dark studio mat so all 4 page edges pop cleanly
  const matPadX = isTablet ? 28 : 20;
  const matPadY = isTablet ? 24 : 18;
  const availSheetW = Math.max(120, effStageW - matPadX * 2);
  const availSheetH = Math.max(120, effStageH - matPadY * 2);
  const pageAspect = plan.page.w / plan.page.h;
  const sheetW = Math.floor(Math.min(availSheetW, availSheetH * pageAspect));
  const sheetH = Math.floor(sheetW / pageAspect);

  // NativePdfPreviewView uses PDFKit pageBreakMargins = 6pt on each side (trimmed inside paperClip)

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

  // ── Live Darkroom Paper Preview Stage ──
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
          <View
            style={[
              styles.paperShadow,
              { width: sheetW, height: sheetH },
            ]}
          >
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

      {/* Subtle multi-page badge in bottom-left corner of the dark studio mat */}
      {plan.pages.length > 1 && (
        <View pointerEvents="none" style={styles.pageCountPill}>
          <Text style={styles.pageCountText}>{pageCountBadge}</Text>
        </View>
      )}

      {/* Compact Quick Look / Apple Pencil Markup pill in bottom-right corner of the dark mat */}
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

  // ── Desktop-Style Visual Editorial Controls ──
  const studioControls = (
    <ScrollView
      style={isTablet ? styles.controlsTablet : styles.controlsFlex}
      contentContainerStyle={styles.controlsContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── SECTION 1: TIPOGRAFÍA ── */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionEyebrow, { color: palette.muted }]}>{t.pdfSecType}</Text>

        {/* 3 Visual Aa Font Cards in a single row */}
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

        {/* Compact Tamaño Card (− slider +, pt badge, Máximo 1 pág. & Como lector) */}
        <View
          style={[
            styles.studioCard,
            { backgroundColor: palette.cardBg, borderColor: palette.border },
          ]}
        >
          <View style={styles.sliderHeader}>
            <Text style={[styles.rowLabel, { color: palette.ink }]}>{t.pdfSizeLabel}</Text>
            <View
              style={[
                styles.valueBadge,
                { backgroundColor: palette.wellBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.valueBadgeNum, { color: palette.ink }]}>
                {plan.fontSize}
              </Text>
              <Text style={[styles.valueBadgeUnit, { color: palette.muted }]}>pt</Text>
            </View>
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
                  opacity: plan.fontSize <= PDF_MIN_FONT ? 0.38 : pressed ? 0.72 : 1,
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
                  opacity: opts.fontSize >= PDF_MAX_FONT ? 0.38 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>+</Text>
            </Pressable>
          </View>

          <View style={styles.quickChipsRow}>
            <Pressable
              onPress={handleAutoFit}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.quickChip,
                {
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: pressed ? 0.74 : 1,
                },
              ]}
            >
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
                  backgroundColor: palette.wellBg,
                  borderColor: palette.border,
                  opacity: pressed ? 0.74 : 1,
                },
              ]}
            >
              <Text numberOfLines={1} style={[styles.quickChipText, { color: palette.ink }]}>
                {t.pdfMatchReader}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Compact Interlineado Card (− slider + with 1.65× badge) */}
        <View
          style={[
            styles.studioCard,
            { backgroundColor: palette.cardBg, borderColor: palette.border },
          ]}
        >
          <View style={styles.sliderHeader}>
            <View style={styles.labelWithIcon}>
              <AppMenuIcon
                ios="arrow.up.and.down.text.horizontal"
                android="format-line-spacing"
                size={14}
                color={palette.muted}
              />
              <Text style={[styles.rowLabel, { color: palette.ink }]}>{t.pdfLeadingLabel}</Text>
            </View>
            <View
              style={[
                styles.valueBadge,
                { backgroundColor: palette.wellBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.valueBadgeNum, { color: palette.ink }]}>
                {`${opts.leading.toFixed(2)}×`}
              </Text>
            </View>
          </View>

          <View style={styles.sliderTrackRow}>
            <Pressable
              onPress={() => {
                const next = Math.max(
                  PDF_MIN_LEADING,
                  Math.round((opts.leading - 0.05) * 20) / 20,
                );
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
                  opacity: opts.leading <= PDF_MIN_LEADING + 0.005 ? 0.38 : pressed ? 0.72 : 1,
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
                const next = Math.min(
                  PDF_MAX_LEADING,
                  Math.round((opts.leading + 0.05) * 20) / 20,
                );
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
                  opacity: opts.leading >= PDF_MAX_LEADING - 0.005 ? 0.38 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text style={[styles.stepBtnGlyph, { color: palette.ink }]}>+</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* ── SECTION 2: DISEÑO DE PÁGINA ── */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionEyebrow, { color: palette.muted }]}>{t.pdfSecLayout}</Text>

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

          {/* Papel + Inches / Millimeters note */}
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

          {/* Alineación */}
          <View style={styles.segRow}>
            <Text numberOfLines={1} style={[styles.rowLabel, { color: palette.ink }]}>
              {t.pdfAlignLabel}
            </Text>
            <StudioSeg<PdfAlign>
              value={opts.align}
              palette={palette}
              onChange={(v) => {
                tap();
                updateOpts({ align: v });
              }}
              options={[
                {
                  value: 'center',
                  label: t.pdfAlignCenter,
                  iosIcon: 'text.aligncenter',
                  androidIcon: 'format-align-center',
                },
                {
                  value: 'left',
                  label: t.pdfAlignLeft,
                  iosIcon: 'text.alignleft',
                  androidIcon: 'format-align-left',
                },
              ]}
            />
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
                { value: 'classic', label: t.pdfInkClassic },
                { value: 'mono', label: t.pdfInkMono },
              ]}
            />
          </View>
        </View>
      </View>

      {/* ── SECTION 3: ESTILO Y CONTENIDO ── */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionEyebrow, { color: palette.muted }]}>{t.pdfSecStyle}</Text>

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
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  style={({ pressed }) => [
                    styles.checkRow,
                    pressed && { opacity: 0.74 },
                  ]}
                >
                  <View
                    style={[
                      styles.checkboxBox,
                      checked
                        ? {
                            backgroundColor: palette.accent,
                            borderColor: palette.accent,
                          }
                        : {
                            backgroundColor: palette.checkOffBg,
                            borderColor: palette.checkOffBorder,
                          },
                    ]}
                  >
                    {checked && (
                      <AppMenuIcon
                        ios="checkmark"
                        android="check"
                        size={11}
                        weight="bold"
                        color={palette.onAccent}
                      />
                    )}
                  </View>
                  <Text style={[styles.checkLabel, { color: palette.ink }]}>{label}</Text>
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
      </View>
    </ScrollView>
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

        <Pressable
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t.pdfClosePdfPreview}
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.border,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <AppMenuIcon ios="xmark" android="close" size={15} color={palette.ink} />
        </Pressable>
      </View>

      {/* Responsive Split (iPad) or Live-Stage-Over-Controls Stack (iPhone) */}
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
            style={({ pressed }) => [
              styles.secondaryBtn,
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
                <AppMenuIcon ios="printer" android="print" size={16} color={palette.ink} />
                <Text numberOfLines={1} style={[styles.secondaryTxt, { color: palette.ink }]}>
                  {t.pdfPrint}
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={handleShare}
            disabled={!!busy}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryBtn,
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
                <Text numberOfLines={1} style={[styles.primaryTxt, { color: palette.onAccent }]}>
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
  iosIcon?: React.ComponentProps<typeof AppMenuIcon>['ios'];
  androidIcon?: React.ComponentProps<typeof AppMenuIcon>['android'];
}

function StudioSeg<T extends string | number>({
  value,
  onChange,
  options,
  palette,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegOption<T>[];
  palette: StudioPalette;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.segTrack,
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
              active && [
                styles.segPillActive,
                {
                  backgroundColor: palette.segActiveBg,
                },
              ],
              pressed && !active && { opacity: 0.72 },
            ]}
          >
            {o.iosIcon && o.androidIcon ? (
              <AppMenuIcon ios={o.iosIcon} android={o.androidIcon} size={11.5} color={fg} />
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
    borderRadius: 15,
    borderWidth: 1,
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
    borderRadius: 3.5,
    shadowColor: '#000',
    shadowOpacity: 0.48,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  paperClip: {
    flex: 1,
    borderRadius: 3.5,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  pageCountPill: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(24, 21, 20, 0.84)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(252, 249, 242, 0.20)',
  },
  pageCountText: {
    ...fonts.sansSemiBold,
    fontSize: 10.5,
    color: 'rgba(252, 249, 242, 0.86)',
    fontVariant: ['tabular-nums'],
  },
  quickLookPill: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
    paddingHorizontal: 9,
    paddingVertical: 5.5,
    borderRadius: 999,
    backgroundColor: 'rgba(24, 21, 20, 0.86)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(252, 249, 242, 0.24)',
  },
  quickLookText: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    color: '#FCF9F2',
  },
  controlsFlex: {
    flex: 1,
    minHeight: 0,
  },
  controlsTablet: {
    width: 342,
    minHeight: 0,
    flexGrow: 0,
  },
  controlsContent: {
    paddingTop: 12,
    paddingBottom: 16,
    gap: 13,
  },
  sectionBlock: {
    gap: 7,
  },
  sectionEyebrow: {
    ...fonts.sansBold,
    fontSize: 10.5,
    textTransform: 'uppercase',
    letterSpacing: 1.05,
    paddingHorizontal: 2,
  },
  fontGrid: {
    flexDirection: 'row',
    gap: 7,
  },
  fontCard: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 5,
    borderRadius: 12,
    gap: 1,
  },
  aaEditorial: {
    ...fonts.regular,
    fontSize: 20,
    lineHeight: 23,
  },
  aaClassic: {
    ...fonts.bold,
    fontSize: 18.5,
    lineHeight: 23,
  },
  aaModern: {
    ...fonts.sansSemiBold,
    fontSize: 18.5,
    lineHeight: 23,
  },
  fontCardTitle: {
    ...fonts.sansBold,
    fontSize: 11.5,
    lineHeight: 14.5,
  },
  fontCardSub: {
    ...fonts.sansRegular,
    fontSize: 10,
    lineHeight: 12.5,
  },
  studioCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8.5,
    gap: 5,
  },
  studioCardCompact: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 4,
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
    gap: 6,
  },
  rowLabel: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    flexShrink: 1,
  },
  valueBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 7,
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
    fontSize: 15,
    lineHeight: 17,
  },
  quickChipsRow: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 1,
  },
  quickChip: {
    flex: 1,
    paddingVertical: 6.5,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChipText: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
  },
  segRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 5.5,
  },
  paperGroup: {
    paddingBottom: 4,
  },
  paperNote: {
    ...fonts.sansRegular,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    marginTop: -1,
  },
  rowHairline: {
    height: StyleSheet.hairlineWidth,
  },
  segTrack: {
    flexDirection: 'row',
    width: 204,
    maxWidth: '64%',
    borderRadius: 9,
    borderWidth: 1,
    padding: 2.5,
    gap: 2.5,
  },
  segPill: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 5.5,
    paddingHorizontal: 6,
    borderRadius: 6.5,
  },
  segPillActive: {
    shadowColor: '#000',
    shadowOpacity: 0.11,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segPillText: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8.5,
  },
  checkboxBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkLabel: {
    ...fonts.sansMedium,
    fontSize: 13,
    lineHeight: 17,
    flex: 1,
  },
  resetLinkBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 2,
  },
  resetLinkText: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
  },
  footerWrap: {
    paddingTop: 9,
    paddingBottom: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statusLine: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    textAlign: 'center',
    marginBottom: 8,
    fontVariant: ['tabular-nums'],
  },
  errorLine: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    textAlign: 'center',
    marginBottom: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  secondaryTxt: {
    ...fonts.sansBold,
    fontSize: 13.5,
  },
  primaryBtn: {
    flex: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  primaryTxt: {
    ...fonts.sansBold,
    fontSize: 13.5,
  },
});
