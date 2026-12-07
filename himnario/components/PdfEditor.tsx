/**
 * PdfEditor — Native iOS 26 SwiftUI & PDFKit Print / PDF Studio
 * (100% parity with website `docs/js/pdf-export.js` v46).
 *
 * - iOS (Build #50+): Real vector PDF generated via Apple `UIGraphicsPDFRenderer` (~15ms),
 *   previewed live inline via GPU-accelerated `PDFKit.PDFView` (pinch-to-zoom & multi-page),
 *   with 1-tap `QLPreviewController` (full-screen Quick Look + Apple Pencil Markup),
 *   native SwiftUI `Form` controls (`@expo/ui`), native AirPrint (`UIPrintInteractionController`),
 *   and native Share Sheet (`UIActivityViewController`).
 * - Android / pre-Build #50 fallback: Multi-page `SvgXml` preview + `expo-print` HTML export.
 * - Rendered inside `ShareSheet`'s modal (zero nested modals) so it works from reader & player.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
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
import { getExpoSwiftUI, isIOSLiquidGlassAvailable } from '../utils/expoSwiftUI';
import AppMenuIcon from './AppMenuIcon';
import GlassSurface from './GlassSurface';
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
  const isIOS = Platform.OS === 'ios';
  const isTablet = windowWidth >= 768;

  const swiftUI = isIOS ? getExpoSwiftUI() : null;
  const hasNativePdfKit = isIOS && isNativePdfKitAvailable();
  const NativePdfView = useMemo(() => (hasNativePdfKit ? getNativePdfPreviewView() : null), [hasNativePdfKit]);
  const hasGlass = isIOSLiquidGlassAvailable();

  const [opts, setOpts] = useState<PdfOptions>(PDF_DEFAULT_OPTIONS);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [nativePdfUri, setNativePdfUri] = useState<string | null>(null);
  const [busy, setBusy] = useState<'share' | 'print' | 'quicklook' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const renderSeqRef = useRef(0);

  // Hydrate persisted PDF Studio preferences
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(PDF_PREFS_STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          try {
            setOpts(sanitizePdfOptions(JSON.parse(raw)));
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
    };
  }, []);

  const updateOpts = useCallback((patch: Partial<PdfOptions> | ((prev: PdfOptions) => PdfOptions)) => {
    setOpts((prev) => {
      const next = sanitizePdfOptions(typeof patch === 'function' ? patch(prev) : { ...prev, ...patch });
      AsyncStorage.setItem(PDF_PREFS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const plan = useMemo(() => buildPdfPlan(hymn, opts), [hymn, opts]);

  // Live Native PDFKit generation (~15ms on background queue) so inline PDFView is always real PDF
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
    }, 28);
    return () => clearTimeout(timer);
  }, [hasNativePdfKit, prefsLoaded, hymn, plan, opts, hymnLanguage]);

  // Fallback SVG previews (used when NativePdfKit is unavailable, e.g., Android or older iOS binary)
  const fallbackSvgs = useMemo(() => {
    if (hasNativePdfKit && NativePdfView) return [];
    return buildPdfPageSvgs(hymn, plan, opts, PREVIEW_SVG_FONTS, hymnLanguage);
  }, [hasNativePdfKit, NativePdfView, hymn, plan, opts, hymnLanguage]);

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
    updateOpts({ font: 'editorial', fontSize: mappedPt, leading: mappedLead });
  }, [fontSizeMultiplier, lineHeightMultiplier, tap, updateOpts]);

  const handleReset = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    updateOpts({ ...PDF_DEFAULT_OPTIONS });
  }, [updateOpts]);

  const paperNote = paperDimensionsNote(opts.paper, opts.format, lang);
  const statusSummary = pdfStatusText(plan, opts, lang);
  const stageBg = isDarkMode ? '#0D0C0C' : '#ECE6DC';
  const chipBg = isDarkMode ? 'rgba(255,255,255,0.09)' : theme.surfaceVariants.containerHighest;
  const primaryBtnBg = isDarkMode ? '#FCF9F2' : theme.primary;
  const primaryBtnFg = isDarkMode ? '#171211' : theme.onPrimary;
  const borderCol = isDarkMode ? 'rgba(252,249,242,0.12)' : theme.outlineVariant + '44';

  const stageHeight = isTablet
    ? undefined
    : Math.max(210, Math.min(290, Math.round(windowHeight * 0.32)));

  // Fallback SVG page sizing
  const svgMaxW = isTablet ? Math.min(windowWidth - 410, 520) : Math.min(windowWidth - 52, 340);
  const svgMaxH = isTablet ? Math.min(windowHeight - 230, 620) : (stageHeight ?? 240) - 24;
  const aspect = plan.page.w / plan.page.h;
  const svgFitW = Math.min(svgMaxW, svgMaxH * aspect);
  const svgFitH = svgFitW / aspect;

  // ── Live Paper Preview Stage (Native PDFKit.PDFView or Multi-Page SVG Fallback) ──
  const paperStage = (
    <View
      style={[
        styles.stageWrap,
        { backgroundColor: stageBg, borderColor: borderCol },
        isTablet ? styles.stageTablet : { height: stageHeight },
      ]}
    >
      {hasNativePdfKit && NativePdfView ? (
        nativePdfUri ? (
          <NativePdfView
            uri={nativePdfUri}
            displayDirection={plan.pages.length > 1 && !isTablet ? 'horizontal' : 'vertical'}
            style={styles.nativePdfView}
          />
        ) : (
          <View style={styles.stageCenter}>
            <ActivityIndicator color={isDarkMode ? '#FCF9F2' : theme.primary} />
          </View>
        )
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
              style={[
                styles.paperShadow,
                { width: Math.round(svgFitW), height: Math.round(svgFitH) },
              ]}
            >
              <SvgXml xml={xml} width={Math.round(svgFitW)} height={Math.round(svgFitH)} />
            </View>
          ))}
        </ScrollView>
      )}

      {/* Floating Quick Look / Apple Pencil Markup trigger on native iOS */}
      {hasNativePdfKit && (
        <Pressable
          onPress={handleQuickLook}
          disabled={!!busy}
          accessibilityRole="button"
          accessibilityLabel={t.pdfQuickLook}
          style={({ pressed }) => [styles.quickLookBadgeWrap, pressed && { opacity: 0.72 }]}
        >
          <GlassSurface
            isInteractive
            glassEffectStyle="regular"
            intensity={65}
            style={styles.quickLookBadge}
          >
            {busy === 'quicklook' ? (
              <ActivityIndicator size="small" color={theme.onSurface} />
            ) : (
              <>
                <AppMenuIcon
                  ios="arrow.up.left.and.arrow.down.right"
                  android="open-in-full"
                  size={13}
                  color={theme.onSurface}
                />
                <Text style={[styles.quickLookText, { color: theme.onSurface }]}>
                  {t.pdfQuickLook}
                </Text>
              </>
            )}
          </GlassSurface>
        </Pressable>
      )}
    </View>
  );

  // ── Native iOS 26 SwiftUI Form Controls (@expo/ui) ──
  const renderSwiftUIControls = () => {
    if (!swiftUI) return null;
    const {
      Button,
      Form,
      Host,
      HStack,
      Image: SwiftUIImage,
      Label,
      LabeledContent,
      Picker,
      Section,
      Slider: SwiftSlider,
      Spacer,
      Text: SwiftText,
      Toggle,
    } = swiftUI.ui;

    const {
      Animation,
      animation,
      buttonStyle,
      contentTransition,
      controlSize,
      disabled,
      font,
      foregroundStyle,
      monospacedDigit,
      padding,
      pickerStyle,
      tag,
      tint,
    } = swiftUI.modifiers;

    const scheme = isDarkMode ? 'dark' : 'light';
    const accentTint = isDarkMode ? '#FCF9F2' : theme.primary;
    const secondaryStyle = { type: 'hierarchical' as const, style: 'secondary' as const };
    const secondaryBtnStyle = hasGlass ? 'glass' : 'bordered';

    return (
      <View style={isTablet ? styles.controlsTablet : styles.controlsFlex}>
        <Host style={{ flex: 1 }} colorScheme={scheme} seedColor={accentTint}>
          <Form modifiers={[tint(accentTint)]}>
            {/* Section 1: Diseño de página + Inches/mm footer */}
            <Section title={t.pdfSecLayout} footer={<SwiftText>{paperNote}</SwiftText>}>
              <Picker
                label={t.pdfFormat}
                selection={opts.format}
                onSelectionChange={(val) => {
                  if (val === 'single' || val === 'two-up') {
                    tap();
                    updateOpts({ format: val });
                  }
                }}
                modifiers={[pickerStyle('segmented')]}
              >
                <SwiftText modifiers={[tag('single')]}>{t.pdfOnePage}</SwiftText>
                <SwiftText modifiers={[tag('two-up')]}>{t.pdfTwoCopiesShort}</SwiftText>
              </Picker>

              <Picker
                label={t.pdfColumns}
                selection={String(opts.columns)}
                onSelectionChange={(val) => {
                  if (val === '1' || val === '2') {
                    tap();
                    updateOpts({ columns: Number(val) as 1 | 2 });
                  }
                }}
                modifiers={[pickerStyle('segmented')]}
              >
                <SwiftText modifiers={[tag('1')]}>{t.pdfColOneShort}</SwiftText>
                <SwiftText modifiers={[tag('2')]}>{t.pdfColTwoShort}</SwiftText>
              </Picker>

              <Picker
                label={t.pdfPaper}
                selection={opts.paper}
                onSelectionChange={(val) => {
                  if (val === 'letter' || val === 'a4') {
                    tap();
                    updateOpts({ paper: val });
                  }
                }}
                modifiers={[pickerStyle('segmented')]}
              >
                <SwiftText modifiers={[tag('letter')]}>{t.pdfPaperLetter}</SwiftText>
                <SwiftText modifiers={[tag('a4')]}>{t.pdfPaperA4}</SwiftText>
              </Picker>
            </Section>

            {/* Section 2: Tipografía (Font, Size, Interlineado, Alignment) */}
            <Section title={t.pdfSecType}>
              <Picker
                label={t.pdfFont}
                selection={opts.font}
                onSelectionChange={(val) => {
                  if (val === 'editorial' || val === 'classic' || val === 'modern') {
                    tap();
                    updateOpts({ font: val });
                  }
                }}
                modifiers={[pickerStyle('segmented')]}
              >
                <SwiftText modifiers={[tag('editorial')]}>{t.pdfFontEditorial}</SwiftText>
                <SwiftText modifiers={[tag('classic')]}>{t.pdfFontClassic}</SwiftText>
                <SwiftText modifiers={[tag('modern')]}>{t.pdfFontModern}</SwiftText>
              </Picker>

              {/* Font Size */}
              <LabeledContent label={t.pdfSizeLabel}>
                <SwiftText
                  modifiers={[
                    monospacedDigit(),
                    contentTransition('numericText'),
                    animation(Animation.default, Math.round(plan.fontSize * 2)),
                    font({ textStyle: 'body', weight: 'semibold' }),
                    foregroundStyle(secondaryStyle),
                  ]}
                >
                  {`${plan.fontSize} pt`}
                </SwiftText>
              </LabeledContent>

              <SwiftSlider
                value={plan.fontSize}
                min={PDF_MIN_FONT}
                max={PDF_MAX_FONT}
                step={0.5}
                onValueChange={(v) => {
                  const next = Math.round(v * 2) / 2;
                  if (Math.abs(next - opts.fontSize) >= 0.49) {
                    tap();
                    updateOpts({ fontSize: next });
                  }
                }}
              />

              <HStack alignment="center" spacing={8} modifiers={[padding({ vertical: 2 })]}>
                <Button
                  label="−"
                  systemImage="minus"
                  onPress={() => {
                    tap();
                    updateOpts({ fontSize: Math.max(PDF_MIN_FONT, plan.fontSize - 0.5) });
                  }}
                  modifiers={[
                    buttonStyle(secondaryBtnStyle),
                    controlSize('small'),
                    disabled(plan.fontSize <= PDF_MIN_FONT),
                  ]}
                />
                <Button
                  label="+"
                  systemImage="plus"
                  onPress={() => {
                    tap();
                    updateOpts({ fontSize: Math.min(PDF_MAX_FONT, opts.fontSize + 0.5) });
                  }}
                  modifiers={[
                    buttonStyle(secondaryBtnStyle),
                    controlSize('small'),
                    disabled(opts.fontSize >= PDF_MAX_FONT),
                  ]}
                />
                <Spacer />
                <Button
                  label={t.pdfMaxOnePage}
                  onPress={handleAutoFit}
                  modifiers={[buttonStyle(secondaryBtnStyle), controlSize('small')]}
                />
                <Button
                  label={t.pdfMatchReader}
                  onPress={handleMatchReader}
                  modifiers={[buttonStyle(secondaryBtnStyle), controlSize('small')]}
                />
              </HStack>

              {/* Interlineado */}
              <LabeledContent
                label={
                  <Label
                    title={t.pdfLeadingLabel}
                    icon={
                      <SwiftUIImage
                        systemName="arrow.up.and.down.text.horizontal"
                        modifiers={[foregroundStyle({ type: 'color', color: accentTint })]}
                      />
                    }
                  />
                }
              >
                <SwiftText
                  modifiers={[
                    monospacedDigit(),
                    contentTransition('numericText'),
                    animation(Animation.default, Math.round(opts.leading * 20)),
                    font({ textStyle: 'body', weight: 'semibold' }),
                    foregroundStyle(secondaryStyle),
                  ]}
                >
                  {`${opts.leading.toFixed(2)}×`}
                </SwiftText>
              </LabeledContent>

              <SwiftSlider
                value={opts.leading}
                min={PDF_MIN_LEADING}
                max={PDF_MAX_LEADING}
                step={0.05}
                onValueChange={(v) => {
                  const next = Math.round(v * 20) / 20;
                  if (Math.abs(next - opts.leading) >= 0.045) {
                    tap();
                    updateOpts({ leading: next });
                  }
                }}
              />

              {/* Alignment */}
              <Picker
                label={t.pdfAlignLabel}
                selection={opts.align}
                onSelectionChange={(val) => {
                  if (val === 'center' || val === 'left') {
                    tap();
                    updateOpts({ align: val });
                  }
                }}
                modifiers={[pickerStyle('segmented')]}
              >
                <SwiftText modifiers={[tag('center')]}>{t.pdfAlignCenter}</SwiftText>
                <SwiftText modifiers={[tag('left')]}>{t.pdfAlignLeft}</SwiftText>
              </Picker>
            </Section>

            {/* Section 3: Estilo y contenido (Ink, 6 independent toggles, Reset) */}
            <Section title={t.pdfSecStyle}>
              <Picker
                label={t.pdfInkLabel}
                selection={opts.ink}
                onSelectionChange={(val) => {
                  if (val === 'classic' || val === 'mono') {
                    tap();
                    updateOpts({ ink: val });
                  }
                }}
                modifiers={[pickerStyle('segmented')]}
              >
                <SwiftText modifiers={[tag('classic')]}>{t.pdfInkClassic}</SwiftText>
                <SwiftText modifiers={[tag('mono')]}>{t.pdfInkMono}</SwiftText>
              </Picker>

              <Toggle
                isOn={opts.fitOnePage}
                onIsOnChange={(v) => {
                  tap();
                  updateOpts({ fitOnePage: v });
                }}
              >
                <SwiftText>{t.pdfFitOnePage}</SwiftText>
              </Toggle>

              <Toggle
                isOn={opts.includeTitle}
                onIsOnChange={(v) => {
                  tap();
                  updateOpts({ includeTitle: v });
                }}
              >
                <SwiftText>{t.pdfIncludeTitleOnly}</SwiftText>
              </Toggle>

              <Toggle
                isOn={opts.includeEyebrow}
                onIsOnChange={(v) => {
                  tap();
                  updateOpts({ includeEyebrow: v });
                }}
              >
                <SwiftText>{t.pdfIncludeEyebrow}</SwiftText>
              </Toggle>

              <Toggle
                isOn={opts.includeRule}
                onIsOnChange={(v) => {
                  tap();
                  updateOpts({ includeRule: v });
                }}
              >
                <SwiftText>{t.pdfIncludeRule}</SwiftText>
              </Toggle>

              <Toggle
                isOn={opts.includeMeta}
                onIsOnChange={(v) => {
                  tap();
                  updateOpts({ includeMeta: v });
                }}
              >
                <SwiftText>{t.pdfIncludeMeta}</SwiftText>
              </Toggle>

              <Toggle
                isOn={opts.includeFooter}
                onIsOnChange={(v) => {
                  tap();
                  updateOpts({ includeFooter: v });
                }}
              >
                <SwiftText>{t.pdfIncludeFooter}</SwiftText>
              </Toggle>

              <Button label={t.pdfResetDefaults} onPress={handleReset} />
            </Section>
          </Form>
        </Host>
      </View>
    );
  };

  // ── Clean RN Fallback Controls (Android & pre-SwiftUI iOS) ──
  const renderFallbackControls = () => (
    <ScrollView
      style={isTablet ? styles.controlsTablet : styles.controlsFlex}
      contentContainerStyle={styles.fbScrollContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.fbSecTitle, { color: theme.onSurfaceVariant }]}>{t.pdfSecLayout}</Text>
      <FallbackSeg<PdfFormat>
        value={opts.format}
        onChange={(v) => { tap(); updateOpts({ format: v }); }}
        options={[
          { value: 'single', label: t.pdfOnePage },
          { value: 'two-up', label: t.pdfTwoCopiesShort },
        ]}
      />
      <View style={styles.fbGap8} />
      <View style={styles.fbRow}>
        <View style={{ flex: 1 }}>
          <FallbackSeg<1 | 2>
            value={opts.columns}
            onChange={(v) => { tap(); updateOpts({ columns: v }); }}
            options={[
              { value: 1, label: t.pdfColOneShort },
              { value: 2, label: t.pdfColTwoShort },
            ]}
          />
        </View>
        <View style={{ flex: 1 }}>
          <FallbackSeg<PdfPaper>
            value={opts.paper}
            onChange={(v) => { tap(); updateOpts({ paper: v }); }}
            options={[
              { value: 'letter', label: t.pdfPaperLetter },
              { value: 'a4', label: t.pdfPaperA4 },
            ]}
          />
        </View>
      </View>
      <Text style={[styles.fbPaperNote, { color: theme.onSurfaceVariant }]}>{paperNote}</Text>

      <Text style={[styles.fbSecTitle, { color: theme.onSurfaceVariant, marginTop: 14 }]}>{t.pdfSecType}</Text>
      <FallbackSeg<PdfFontFamily>
        value={opts.font}
        onChange={(v) => { tap(); updateOpts({ font: v }); }}
        options={[
          { value: 'editorial', label: t.pdfFontEditorial },
          { value: 'classic', label: t.pdfFontClassic },
          { value: 'modern', label: t.pdfFontModern },
        ]}
      />

      <View style={styles.fbSliderHead}>
        <Text style={[styles.fbLbl, { color: theme.onSurface }]}>{t.pdfSizeLabel}</Text>
        <Text style={[styles.fbVal, { color: theme.onSurfaceVariant }]}>{`${plan.fontSize} pt`}</Text>
      </View>
      <Slider
        minimumValue={PDF_MIN_FONT}
        maximumValue={PDF_MAX_FONT}
        step={0.5}
        value={plan.fontSize}
        onValueChange={(v) => updateOpts({ fontSize: Math.round(v * 2) / 2 })}
        minimumTrackTintColor={primaryBtnBg}
        thumbTintColor={primaryBtnBg}
      />
      <View style={styles.fbRow}>
        <TouchableOpacity style={[styles.fbChip, { borderColor: borderCol, backgroundColor: chipBg }]} onPress={handleAutoFit}>
          <Text style={[styles.fbChipTxt, { color: theme.onSurface }]}>{t.pdfMaxOnePage}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.fbChip, { borderColor: borderCol, backgroundColor: chipBg }]} onPress={handleMatchReader}>
          <Text style={[styles.fbChipTxt, { color: theme.onSurface }]}>{t.pdfMatchReader}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.fbSliderHead}>
        <Text style={[styles.fbLbl, { color: theme.onSurface }]}>{t.pdfLeadingLabel}</Text>
        <Text style={[styles.fbVal, { color: theme.onSurfaceVariant }]}>{`${opts.leading.toFixed(2)}×`}</Text>
      </View>
      <Slider
        minimumValue={PDF_MIN_LEADING}
        maximumValue={PDF_MAX_LEADING}
        step={0.05}
        value={opts.leading}
        onValueChange={(v) => updateOpts({ leading: Math.round(v * 20) / 20 })}
        minimumTrackTintColor={primaryBtnBg}
        thumbTintColor={primaryBtnBg}
      />

      <View style={styles.fbGap8} />
      <FallbackSeg<PdfAlign>
        value={opts.align}
        onChange={(v) => { tap(); updateOpts({ align: v }); }}
        options={[
          { value: 'center', label: t.pdfAlignCenter },
          { value: 'left', label: t.pdfAlignLeft },
        ]}
      />

      <Text style={[styles.fbSecTitle, { color: theme.onSurfaceVariant, marginTop: 14 }]}>{t.pdfSecStyle}</Text>
      <FallbackSeg<PdfInk>
        value={opts.ink}
        onChange={(v) => { tap(); updateOpts({ ink: v }); }}
        options={[
          { value: 'classic', label: t.pdfInkClassic },
          { value: 'mono', label: t.pdfInkMono },
        ]}
      />

      {(
        [
          ['fitOnePage', t.pdfFitOnePage],
          ['includeTitle', t.pdfIncludeTitleOnly],
          ['includeEyebrow', t.pdfIncludeEyebrow],
          ['includeRule', t.pdfIncludeRule],
          ['includeMeta', t.pdfIncludeMeta],
          ['includeFooter', t.pdfIncludeFooter],
        ] as [keyof PdfOptions, string][]
      ).map(([k, label]) => (
        <View key={k} style={styles.fbToggleRow}>
          <Text style={[styles.fbLbl, { color: theme.onSurface, flex: 1 }]}>{label}</Text>
          <Switch
            value={Boolean(opts[k])}
            onValueChange={(v) => {
              tap();
              updateOpts({ [k]: v } as Partial<PdfOptions>);
            }}
            trackColor={{ true: theme.primary }}
          />
        </View>
      ))}

      <TouchableOpacity
        style={[styles.fbResetBtn, { borderColor: borderCol }]}
        onPress={handleReset}
      >
        <Text style={[styles.fbChipTxt, { color: theme.onSurfaceVariant }]}>{t.pdfResetDefaults}</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  return (
    <View style={styles.root}>
      {/* Studio Header */}
      <View style={[styles.headerRow, { borderBottomColor: borderCol }]}>
        <TouchableOpacity
          onPress={onBack}
          style={[styles.iconBtn, { backgroundColor: chipBg }]}
          accessibilityLabel={t.pdfBackToShare}
        >
          <AppMenuIcon ios="chevron.left" android="chevron-left" size={18} color={theme.onSurface} />
        </TouchableOpacity>

        <View style={styles.headerCopy}>
          <Text numberOfLines={1} style={[styles.headerTitle, { color: theme.onSurface }]}>
            {t.pdfStudioTitle}
          </Text>
          <Text numberOfLines={1} style={[styles.headerSub, { color: theme.onSurfaceVariant }]}>
            {`${hymnKindLabel(hymn, hymnLanguage)} · ${hymn.title}`}
          </Text>
        </View>

        <TouchableOpacity
          onPress={onClose}
          style={[styles.iconBtn, { backgroundColor: chipBg }]}
          accessibilityLabel={t.pdfClosePdfPreview}
        >
          <AppMenuIcon ios="xmark" android="close" size={16} color={theme.onSurface} />
        </TouchableOpacity>
      </View>

      {/* Responsive Split (iPad) or Sticky-Preview Stack (iPhone) */}
      <View style={isTablet ? styles.bodyTablet : styles.bodyPhone}>
        {isTablet ? (
          <>
            {swiftUI ? renderSwiftUIControls() : renderFallbackControls()}
            {paperStage}
          </>
        ) : (
          <>
            {paperStage}
            {swiftUI ? renderSwiftUIControls() : renderFallbackControls()}
          </>
        )}
      </View>

      {/* Sticky Action Footer */}
      <View style={[styles.footerWrap, { borderTopColor: borderCol }]}>
        <Text
          numberOfLines={1}
          style={[styles.statusLine, { color: theme.onSurfaceVariant }]}
          accessibilityLiveRegion="polite"
        >
          {statusSummary}
        </Text>
        {error ? (
          <Text style={[styles.errorLine, { color: theme.error ?? '#b3261e' }]}>{error}</Text>
        ) : null}

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              {
                borderColor: borderCol,
                backgroundColor: chipBg,
                opacity: busy && busy !== 'print' ? 0.55 : 1,
              },
            ]}
            onPress={handlePrint}
            disabled={!!busy}
          >
            {busy === 'print' ? (
              <ActivityIndicator size="small" color={theme.onSurface} />
            ) : (
              <>
                <AppMenuIcon ios="printer" android="print" size={17} color={theme.onSurface} />
                <Text style={[styles.secondaryTxt, { color: theme.onSurface }]}>
                  {t.pdfPrint}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              {
                backgroundColor: primaryBtnBg,
                opacity: busy && busy !== 'share' ? 0.55 : 1,
              },
            ]}
            onPress={handleShare}
            disabled={!!busy}
          >
            {busy === 'share' ? (
              <ActivityIndicator size="small" color={primaryBtnFg} />
            ) : (
              <>
                <AppMenuIcon
                  ios="square.and.arrow.up"
                  android="ios-share"
                  size={17}
                  color={primaryBtnFg}
                />
                <Text style={[styles.primaryTxt, { color: primaryBtnFg }]}>
                  {t.pdfShareAction}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function FallbackSeg<T extends string | number>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  const { theme, isDarkMode } = useTheme();
  return (
    <View
      style={[
        styles.seg,
        { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.07)' : theme.surfaceVariants.containerHighest },
      ]}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <TouchableOpacity
            key={String(o.value)}
            style={[
              styles.segBtn,
              active && {
                backgroundColor: isDarkMode ? '#FCF9F2' : '#FFFFFF',
                shadowColor: '#000',
                shadowOpacity: 0.12,
                shadowRadius: 3,
                shadowOffset: { width: 0, height: 1 },
                elevation: 2,
              },
            ]}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.segTxt,
                {
                  color: active
                    ? isDarkMode
                      ? '#171211'
                      : theme.primary
                    : theme.onSurfaceVariant,
                },
              ]}
            >
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: 0,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    ...fonts.sansBold,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  headerSub: {
    ...fonts.regular,
    fontSize: 13,
    marginTop: 1,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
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
  },
  controlsFlex: {
    flex: 1,
    minHeight: 0,
  },
  controlsTablet: {
    width: 360,
    minHeight: 0,
  },
  stageWrap: {
    position: 'relative',
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  stageTablet: {
    flex: 1,
    borderBottomWidth: 0,
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
  nativePdfView: {
    flex: 1,
    width: '100%',
    height: '100%',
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
    gap: 14,
    padding: 12,
  },
  paperShadow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  quickLookBadgeWrap: {
    position: 'absolute',
    right: 10,
    bottom: 10,
  },
  quickLookBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  quickLookText: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
  },
  footerWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statusLine: {
    ...fonts.sansMedium,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
    fontVariant: ['tabular-nums'],
  },
  errorLine: {
    ...fonts.sansMedium,
    fontSize: 12,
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
    gap: 7,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryTxt: {
    ...fonts.sansBold,
    fontSize: 14,
  },
  primaryBtn: {
    flex: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 999,
  },
  primaryTxt: {
    ...fonts.sansBold,
    fontSize: 14,
  },
  // Fallback RN control styles
  fbScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  fbSecTitle: {
    ...fonts.sansBold,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  fbRow: {
    flexDirection: 'row',
    gap: 8,
  },
  fbGap8: {
    height: 8,
  },
  fbPaperNote: {
    ...fonts.sansRegular,
    fontSize: 11.5,
    marginTop: 6,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  fbSliderHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  fbLbl: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
  },
  fbVal: {
    ...fonts.sansBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  fbChip: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  fbChipTxt: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
  },
  fbToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    gap: 12,
  },
  fbResetBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  seg: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 3,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segTxt: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
  },
});
