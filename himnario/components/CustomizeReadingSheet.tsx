/**
 * CustomizeReadingSheet — Bespoke Sacred Ink "Customize Text" studio accessible
 * from both Settings and the Hymn Reader's `Configurar Texto` popover.
 *
 * Features:
 * - Pinned top live hymn preview (actual hymn when opened from reader, fallback in Settings)
 *   with circular Liquid Glass `✕` cancel, circular Sacred Ink `✓` confirm, a quick
 *   Light/Dark preview toggle chip, centered verse numbers even in Left-Align mode,
 *   and a soft bottom fade.
 * - Inline expanding 9-font preview drawer (each font rendered in its own real native iOS
 *   typeface: Clásica, Moderna/San Francisco, Suave, Avenir Next, Iowan, Seravek, Charter,
 *   Georgia, Palatino).
 * - Independent Bold Text toggle + continuous Liquid Glass Font Size slider.
 * - Collapsible `Customize` Accessibility & Layout card using our tactile `DialRuler` for
 *   Line Spacing (`0.85×–2.60×`), Character Spacing (`-10%..+20%`), Word Spacing (`-20%..+20%`),
 *   Margins (`-50%..+80%`), and Left-Align Lyrics toggle — all styled in Sacred Ink palette
 *   with tap-value-to-reset on every readout.
 */
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from '../utils/haptics';
import {
  DEFAULT_LINE_HEIGHT_MULTIPLIER,
  DEFAULT_READER_FONT_STYLE,
  DEFAULT_READER_LETTER_SPACING,
  DEFAULT_READER_MARGIN_OFFSET,
  DEFAULT_READER_TEXT_ALIGN,
  DEFAULT_READER_WORD_SPACING,
  MAX_LINE_HEIGHT_MULTIPLIER,
  MAX_READER_LETTER_SPACING,
  MAX_READER_MARGIN_OFFSET,
  MAX_READER_WORD_SPACING,
  MIN_LINE_HEIGHT_MULTIPLIER,
  MIN_READER_LETTER_SPACING,
  MIN_READER_MARGIN_OFFSET,
  MIN_READER_WORD_SPACING,
  type ReaderFontStyle,
  type ReaderTextAlign,
  useTheme,
} from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts, lightTheme, darkTheme } from '../theme/theme';
import {
  READER_FONT_IDS,
  getReaderFontDisplayName,
  getReaderFonts,
} from '../theme/fonts';
import { renderWordSpacedLine } from '../utils/wordSpacing';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import AppMenuIcon from './AppMenuIcon';
import DialRuler from './DialRuler';
import GlassCloseButton from './GlassCloseButton';
import GlassSurface from './GlassSurface';
import { getExpoSwiftUI } from '../utils/expoSwiftUI';

const BASE_PX = 22;
const MIN_PX = 12;
const MAX_PX = 64;

interface DraftTypography {
  fontPx: number;
  lineHeight: number;
  fontStyle: ReaderFontStyle;
  boldText: boolean;
  customLayout: boolean;
  letterSpacing: number;
  wordSpacing: number;
  marginOffset: number;
  textAlign: ReaderTextAlign;
}

interface SmoothSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
  scheme: 'light' | 'dark';
  accentColor: string;
  trackMaxTint: string;
  isIOS: boolean;
}

function SmoothSlider({
  value,
  min,
  max,
  step,
  onChange,
  scheme,
  accentColor,
  trackMaxTint,
  isIOS,
}: SmoothSliderProps) {
  const swiftUI = isIOS ? getExpoSwiftUI() : null;
  if (swiftUI) {
    const { Host, Slider: SwiftSlider } = swiftUI.ui;
    const { tint } = swiftUI.modifiers;
    return (
      <Host style={styles.nativeSliderHost} colorScheme={scheme} seedColor={accentColor}>
        <SwiftSlider
          value={value}
          min={min}
          max={max}
          onValueChange={onChange}
          modifiers={[tint(accentColor)]}
        />
      </Host>
    );
  }

  return (
    <Slider
      style={styles.slider}
      minimumValue={min}
      maximumValue={max}
      step={step}
      value={value}
      onValueChange={onChange}
      minimumTrackTintColor={accentColor}
      maximumTrackTintColor={trackMaxTint}
      thumbTintColor={isIOS ? undefined : accentColor}
    />
  );
}

export interface CustomizeReadingSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Optional current hymn title shown in the pinned live preview when opened from the reader. */
  previewTitle?: string;
  /** Optional lyric lines from the current hymn shown in the pinned live preview. */
  previewLines?: string[];
}

export default function CustomizeReadingSheet({
  visible,
  onClose,
  previewTitle,
  previewLines,
}: CustomizeReadingSheetProps) {
  const {
    theme,
    isDarkMode,
    fontSizeMultiplier,
    setFontSizeMultiplier,
    lineHeightMultiplier,
    setLineHeightMultiplier,
    readerFontStyle,
    setReaderFontStyle,
    readerBoldText,
    setReaderBoldText,
    readerCustomLayout,
    setReaderCustomLayout,
    readerLetterSpacing,
    setReaderLetterSpacing,
    readerWordSpacing,
    setReaderWordSpacing,
    readerMarginOffset,
    setReaderMarginOffset,
    readerTextAlign,
    setReaderTextAlign,
  } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';

  const baseSnapshot = useMemo<DraftTypography>(
    () => ({
      fontPx: Math.min(MAX_PX, Math.max(MIN_PX, Math.round(BASE_PX * fontSizeMultiplier))),
      lineHeight: lineHeightMultiplier,
      fontStyle: readerFontStyle,
      boldText: readerBoldText,
      customLayout: readerCustomLayout,
      letterSpacing: readerLetterSpacing,
      wordSpacing: readerWordSpacing,
      marginOffset: readerMarginOffset,
      textAlign: readerTextAlign,
    }),
    [
      fontSizeMultiplier,
      lineHeightMultiplier,
      readerBoldText,
      readerCustomLayout,
      readerFontStyle,
      readerLetterSpacing,
      readerMarginOffset,
      readerTextAlign,
      readerWordSpacing,
    ],
  );

  const [edits, setEdits] = useState<Partial<DraftTypography> | null>(null);
  const [fontListExpanded, setFontListExpanded] = useState(false);
  const [previewDarkOverride, setPreviewDarkOverride] = useState<boolean | null>(null);

  const draft: DraftTypography = useMemo(
    () => (edits ? { ...baseSnapshot, ...edits } : baseSnapshot),
    [baseSnapshot, edits],
  );
  const patchDraft = useCallback((patch: Partial<DraftTypography>) => {
    setEdits((prev) => ({ ...(prev ?? {}), ...patch }));
  }, []);

  const lastHapticPx = useRef(baseSnapshot.fontPx);
  const lastHapticLs = useRef(baseSnapshot.letterSpacing);
  const lastHapticWs = useRef(baseSnapshot.wordSpacing);
  const lastHapticMargin = useRef(Math.round(baseSnapshot.marginOffset / 5));

  const handleSave = useCallback(() => {
    Haptics.haptic.success();
    setFontSizeMultiplier(draft.fontPx / BASE_PX);
    setReaderFontStyle(draft.fontStyle);
    setReaderBoldText(draft.boldText);
    setLineHeightMultiplier(draft.lineHeight);
    setReaderLetterSpacing(draft.letterSpacing);
    setReaderWordSpacing(draft.wordSpacing);
    setReaderMarginOffset(draft.marginOffset);
    setReaderTextAlign(draft.textAlign);
    // Apply master toggle last so setLineHeightMultiplier cannot re-enable it if turned OFF
    setReaderCustomLayout(draft.customLayout);
    setEdits(null);
    setFontListExpanded(false);
    setPreviewDarkOverride(null);
    onClose();
  }, [
    draft,
    onClose,
    setFontSizeMultiplier,
    setLineHeightMultiplier,
    setReaderBoldText,
    setReaderCustomLayout,
    setReaderFontStyle,
    setReaderLetterSpacing,
    setReaderMarginOffset,
    setReaderTextAlign,
    setReaderWordSpacing,
  ]);

  const handleCancel = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEdits(null);
    setFontListExpanded(false);
    setPreviewDarkOverride(null);
    onClose();
  }, [onClose]);

  const handleResetDraft = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEdits({
      fontPx: BASE_PX,
      lineHeight: DEFAULT_LINE_HEIGHT_MULTIPLIER,
      fontStyle: DEFAULT_READER_FONT_STYLE,
      boldText: false,
      customLayout: false,
      letterSpacing: DEFAULT_READER_LETTER_SPACING,
      wordSpacing: DEFAULT_READER_WORD_SPACING,
      marginOffset: DEFAULT_READER_MARGIN_OFFSET,
      textAlign: DEFAULT_READER_TEXT_ALIGN,
    });
  }, []);

  const isDefaultDraft =
    draft.fontPx === BASE_PX &&
    Math.abs(draft.lineHeight - DEFAULT_LINE_HEIGHT_MULTIPLIER) < 0.01 &&
    draft.fontStyle === DEFAULT_READER_FONT_STYLE &&
    !draft.boldText &&
    !draft.customLayout &&
    draft.letterSpacing === DEFAULT_READER_LETTER_SPACING &&
    draft.wordSpacing === DEFAULT_READER_WORD_SPACING &&
    draft.marginOffset === DEFAULT_READER_MARGIN_OFFSET &&
    draft.textAlign === DEFAULT_READER_TEXT_ALIGN;

  const fontLabel = getReaderFontDisplayName(draft.fontStyle, t);
  const readerFonts = getReaderFonts(draft.fontStyle, draft.boldText);

  // Preview stage can independently toggle Light/Dark for instant visual comparison
  const previewDark = previewDarkOverride ?? isDarkMode;
  const previewPaperBg = previewDark ? darkTheme.background : lightTheme.background;
  const previewInk = previewDark ? darkTheme.onSurface : lightTheme.onSurface;
  const previewMuted = previewDark ? darkTheme.onSurfaceVariant : lightTheme.onSurfaceVariant;
  const previewTitleColor = previewDark ? '#FDF9F2' : lightTheme.primary;

  // Live preview metrics (safe zero-clipping line height matching app/hymn/[id].tsx;
  // scales smoothly all the way across 12–64 px without freezing above 33 px)
  const previewFontSize = Math.min(44, Math.max(12, Math.round(draft.fontPx * 0.78)));
  const activeLeading = draft.customLayout ? draft.lineHeight : DEFAULT_LINE_HEIGHT_MULTIPLIER;
  const previewTargetLH = Math.round(previewFontSize * activeLeading);
  const previewSafeLH = Math.max(previewTargetLH, Math.round(previewFontSize * 1.24));
  const previewOverlap = previewTargetLH < previewSafeLH ? previewTargetLH - previewSafeLH : 0;
  const previewLetterSpacing = draft.customLayout
    ? (previewFontSize * draft.letterSpacing) / 100
    : 0;
  const previewWordSpacing = draft.customLayout ? draft.wordSpacing : 0;
  const previewPaddingH = draft.customLayout
    ? Math.max(12, Math.min(48, Math.round(24 * (1 + draft.marginOffset / 100))))
    : 24;
  const previewAlign = draft.customLayout ? draft.textAlign : 'center';

  const sampleTitle =
    previewTitle?.trim() ||
    (hymnLanguage === 'en' ? 'How Great Thou Art!' : '¡Cuán Grande es Él!');
  const fallbackLines =
    hymnLanguage === 'en'
      ? [
          'O Lord my God, when I in awesome wonder',
          'Consider all the worlds Thy hands have made,',
          'I see the stars, I hear the rolling thunder,',
          'Thy power throughout the universe displayed.',
        ]
      : [
          'Señor, mi Dios, al contemplar los cielos,',
          'El firmamento y las estrellas mil;',
          'Al oír tu voz en los potentes truenos',
          'Y ver brillar al sol en su cenit.',
        ];
  const sampleLines =
    previewLines && previewLines.length > 0 ? previewLines.slice(0, 4) : fallbackLines;

  // Sacred Ink Palette (zero iOS default green)
  const scheme = isDarkMode ? 'dark' : 'light';
  const panelBg = isDarkMode ? '#141213' : '#F4EFE7';
  const cardBg = isDarkMode ? '#1F1C1D' : '#FFFFFF';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(23,18,17,0.08)';
  const subtleInk = isDarkMode ? 'rgba(255,255,255,0.62)' : 'rgba(23,18,17,0.56)';
  const sacredSwitchOn = isDarkMode ? '#9E2F34' : theme.primary;
  const sacredAccent = isDarkMode ? '#FDF9F2' : theme.primary;
  const trackBg = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(28,24,22,0.05)';
  const trackBorder = isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(28,24,22,0.09)';
  const tickColor = isDarkMode ? 'rgba(255,255,255,0.90)' : 'rgba(28,24,22,0.82)';
  const trackMaxTint = isDarkMode ? 'rgba(255,255,255,0.22)' : 'rgba(23,18,17,0.14)';
  const confirmCircleBg = previewDark ? '#FDF9F2' : lightTheme.primary;
  const confirmCheckColor = previewDark ? '#141112' : '#FFFFFF';
  const pressedRowBg = isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(110,22,25,0.05)';

  const canDecreaseFont = draft.fontPx > MIN_PX;
  const canIncreaseFont = draft.fontPx < MAX_PX;
  const canDecreaseLeading = draft.lineHeight > MIN_LINE_HEIGHT_MULTIPLIER + 0.005;
  const canIncreaseLeading = draft.lineHeight < MAX_LINE_HEIGHT_MULTIPLIER - 0.005;
  const canDecreaseChar = draft.letterSpacing > MIN_READER_LETTER_SPACING;
  const canIncreaseChar = draft.letterSpacing < MAX_READER_LETTER_SPACING;
  const canDecreaseWord = draft.wordSpacing > MIN_READER_WORD_SPACING;
  const canIncreaseWord = draft.wordSpacing < MAX_READER_WORD_SPACING;
  const canDecreaseMargin = draft.marginOffset > MIN_READER_MARGIN_OFFSET;
  const canIncreaseMargin = draft.marginOffset < MAX_READER_MARGIN_OFFSET;

  const nudgeFontPx = useCallback(
    (delta: number) => {
      const next = Math.min(MAX_PX, Math.max(MIN_PX, draft.fontPx + delta));
      if (next === draft.fontPx) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      lastHapticPx.current = next;
      patchDraft({ fontPx: next });
    },
    [draft.fontPx, patchDraft],
  );

  const nudgeCharSpacing = useCallback(
    (delta: number) => {
      const next = Math.min(
        MAX_READER_LETTER_SPACING,
        Math.max(MIN_READER_LETTER_SPACING, draft.letterSpacing + delta),
      );
      if (next === draft.letterSpacing) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      lastHapticLs.current = next;
      patchDraft({ letterSpacing: next });
    },
    [draft.letterSpacing, patchDraft],
  );

  const nudgeWordSpacing = useCallback(
    (delta: number) => {
      const next = Math.min(
        MAX_READER_WORD_SPACING,
        Math.max(MIN_READER_WORD_SPACING, draft.wordSpacing + delta),
      );
      if (next === draft.wordSpacing) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      lastHapticWs.current = next;
      patchDraft({ wordSpacing: next });
    },
    [draft.wordSpacing, patchDraft],
  );

  const nudgeMarginOffset = useCallback(
    (delta: number) => {
      const next = Math.min(
        MAX_READER_MARGIN_OFFSET,
        Math.max(MIN_READER_MARGIN_OFFSET, draft.marginOffset + delta),
      );
      if (next === draft.marginOffset) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      lastHapticMargin.current = Math.round(next / 5);
      patchDraft({ marginOffset: next });
    },
    [draft.marginOffset, patchDraft],
  );

  const formatSignedPct = (n: number) => (n > 0 ? `+${n}%` : `${n}%`);

  const handleDialLeadingChange = useCallback(
    (val: number) => {
      const rounded = Math.round(val * 20) / 20;
      const clamped = Math.min(
        MAX_LINE_HEIGHT_MULTIPLIER,
        Math.max(MIN_LINE_HEIGHT_MULTIPLIER, rounded),
      );
      patchDraft({ lineHeight: clamped });
    },
    [patchDraft],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={isIOS ? 'pageSheet' : 'fullScreen'}
      onRequestClose={handleCancel}
    >
      <View
        style={[
          styles.root,
          {
            backgroundColor: panelBg,
            paddingTop: isIOS ? 0 : insets.top,
          },
        ]}
      >
        {/* ─── Top Pinned Live Preview Stage (never scrolls away while tweaking) ─── */}
        <View style={[styles.previewStage, { backgroundColor: previewPaperBg }]}>
          <View style={styles.topHeaderRow}>
            <GlassCloseButton
              onPress={handleCancel}
              accessibilityLabel={t.cancel}
              size={38}
              forceDark={previewDark}
            />

            <Text style={[styles.headerTitle, { color: previewInk }]} numberOfLines={1}>
              {t.customizeReadingTitle}
            </Text>

            <View style={styles.topHeaderRightGroup}>
              {/* Quick Light/Dark Preview Toggle Chip */}
              {isIOS ? (
                <GlassSurface
                  isInteractive
                  forceDark={previewDark}
                  glassEffectStyle="regular"
                  intensity={60}
                  style={styles.previewModeChip}
                >
                  <Pressable
                    onPress={() => {
                      Haptics.haptic.selection();
                      setPreviewDarkOverride(!previewDark);
                    }}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={previewDark ? t.lightMode : t.darkMode}
                    style={({ pressed }) => [
                      styles.previewModeHit,
                      { opacity: pressed ? 0.65 : 1 },
                    ]}
                  >
                    <AppMenuIcon
                      ios={previewDark ? 'sun.max.fill' : 'moon.fill'}
                      android={previewDark ? 'light-mode' : 'dark-mode'}
                      size={15}
                      containerSize={17}
                      weight="medium"
                      color={previewTitleColor}
                    />
                  </Pressable>
                </GlassSurface>
              ) : (
                <Pressable
                  onPress={() => {
                    Haptics.haptic.selection();
                    setPreviewDarkOverride(!previewDark);
                  }}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={previewDark ? t.lightMode : t.darkMode}
                  style={[
                    styles.previewModeChip,
                    { backgroundColor: previewDark ? 'rgba(255,255,255,0.12)' : 'rgba(23,18,17,0.08)' },
                  ]}
                >
                  <AppMenuIcon
                    ios={previewDark ? 'sun.max.fill' : 'moon.fill'}
                    android={previewDark ? 'light-mode' : 'dark-mode'}
                    size={15}
                    containerSize={17}
                    weight="medium"
                    color={previewTitleColor}
                  />
                </Pressable>
              )}

              <Pressable
                onPress={handleSave}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t.done}
                style={({ pressed }) => [
                  styles.circleBtn,
                  { backgroundColor: confirmCircleBg, opacity: pressed ? 0.78 : 1 },
                ]}
              >
                <AppMenuIcon
                  ios="checkmark"
                  android="check"
                  size={16}
                  containerSize={18}
                  weight="bold"
                  color={confirmCheckColor}
                />
              </Pressable>
            </View>
          </View>

          <View style={[styles.previewCanvas, { paddingHorizontal: previewPaddingH }]}>
            {/* Title & Verse Number ALWAYS stay centered even in Left-Align Lyrics mode */}
            <Text
              numberOfLines={1}
              style={[
                styles.previewTitle,
                readerFonts.title,
                {
                  color: previewTitleColor,
                  fontSize: Math.min(30, Math.max(16, Math.round(previewFontSize * 1.06))),
                  letterSpacing: previewLetterSpacing,
                },
              ]}
            >
              {sampleTitle}
            </Text>
            <Text style={[styles.previewVerseNum, { color: previewMuted }]}>1</Text>
            <View style={styles.previewLinesWrap}>
              {sampleLines.map((line, i) => (
                <Text
                  key={i}
                  style={[
                    readerFonts.lyric,
                    {
                      color: previewInk,
                      fontSize: previewFontSize,
                      lineHeight: previewSafeLH,
                      marginTop: i === 0 ? 0 : previewOverlap,
                      letterSpacing: previewLetterSpacing,
                      textAlign: previewAlign,
                      width: '100%',
                    },
                  ]}
                >
                  {renderWordSpacedLine(line, previewFontSize, previewWordSpacing, previewLetterSpacing)}
                </Text>
              ))}
            </View>
            <LinearGradient
              pointerEvents="none"
              colors={[
                previewDark ? 'rgba(1,1,1,0)' : 'rgba(252,249,242,0)',
                previewPaperBg,
              ]}
              style={styles.previewFadeBottom}
            />
          </View>
          <View style={[styles.stageDivider, { backgroundColor: dividerColor }]} />
        </View>

        {/* ─── Scrollable Grouped Controls Below ─── */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 24 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Section 1: Text */}
          <Text style={[styles.sectionHeader, { color: theme.onSurface }]}>
            {t.customizeSectionText}
          </Text>
          <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
            {/* Inline Expanding Font Accordion (Apple Books Screenshot #4 style) */}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: fontListExpanded }}
              onPress={() => {
                Haptics.haptic.selection();
                setFontListExpanded((prev) => !prev);
              }}
              style={({ pressed }) => [
                styles.rowItem,
                pressed && { backgroundColor: pressedRowBg },
              ]}
            >
              <View style={styles.rowLeft}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  style={[styles.glyphBadge, readerFonts.sample, { color: sacredAccent }]}
                >
                  Aa
                </Text>
                <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
                  {t.customizeFontRow}
                </Text>
              </View>
              <View style={styles.rowRight}>
                <Text style={[styles.rowDetail, { color: subtleInk }]}>{fontLabel}</Text>
                <AppMenuIcon
                  ios={fontListExpanded ? 'chevron.down' : 'chevron.right'}
                  android={fontListExpanded ? 'expand-more' : 'chevron-right'}
                  size={13}
                  containerSize={15}
                  weight="semibold"
                  color={subtleInk}
                />
              </View>
            </Pressable>

            {/* Expanded 3×3 Visual Squircle Font Grid (all 9 native iOS fonts visible at once) */}
            {fontListExpanded ? (
              <View style={styles.fontGridDrawer}>
                <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />
                <View style={styles.fontGridRows}>
                  {[0, 3, 6].map((rowStart) => (
                    <View key={rowStart} style={styles.fontGridRow}>
                      {READER_FONT_IDS.slice(rowStart, rowStart + 3).map((fontId) => {
                        const selected = draft.fontStyle === fontId;
                        const optionSampleFont = getReaderFonts(fontId, draft.boldText).sample;
                        const shortName = getReaderFontDisplayName(fontId, t);
                        return (
                          <Pressable
                            key={fontId}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            accessibilityLabel={shortName}
                            onPress={() => {
                              Haptics.haptic.selection();
                              patchDraft({ fontStyle: fontId });
                            }}
                            style={({ pressed }) => [
                              styles.fontTile,
                              {
                                backgroundColor: selected
                                  ? isDarkMode
                                    ? 'rgba(158,47,52,0.22)'
                                    : 'rgba(110,22,25,0.08)'
                                  : trackBg,
                                borderColor: selected ? sacredAccent : trackBorder,
                                borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
                                opacity: pressed ? 0.78 : 1,
                              },
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.85}
                              style={[
                                styles.fontTileSample,
                                optionSampleFont,
                                { color: selected ? sacredAccent : theme.onSurface },
                              ]}
                            >
                              Aa
                            </Text>
                            <Text
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.82}
                              style={[
                                styles.fontTileLabel,
                                {
                                  color: selected ? theme.onSurface : subtleInk,
                                  fontWeight: selected ? '600' : '500',
                                },
                              ]}
                            >
                              {shortName}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={[styles.insetDivider, { backgroundColor: dividerColor }]} />

            {/* Bold Text Row (tap anywhere on row or switch) */}
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: draft.boldText }}
              onPress={() => {
                Haptics.haptic.selection();
                patchDraft({ boldText: !draft.boldText });
              }}
              style={({ pressed }) => [
                styles.rowItem,
                pressed && { backgroundColor: pressedRowBg },
              ]}
            >
              <View style={styles.rowLeft}>
                <Text style={[styles.glyphBadgeBold, { color: sacredAccent }]}>B</Text>
                <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
                  {t.customizeBoldTextRow}
                </Text>
              </View>
              <Switch
                value={draft.boldText}
                onValueChange={(next) => {
                  Haptics.haptic.selection();
                  patchDraft({ boldText: next });
                }}
                trackColor={{ false: trackMaxTint, true: sacredSwitchOn }}
                thumbColor="#FFFFFF"
              />
            </Pressable>

            <View style={[styles.insetDivider, { backgroundColor: dividerColor }]} />

            {/* Font Size Slider Row (tap small/big A to nudge ±1 px; tap value to reset to 22 px) */}
            <View style={styles.sliderBlock}>
              <View style={styles.sliderLabelRow}>
                <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                  {t.fontSize.toUpperCase()}
                </Text>
                <Pressable
                  onPress={() => {
                    if (draft.fontPx === BASE_PX) return;
                    Haptics.haptic.selection();
                    lastHapticPx.current = BASE_PX;
                    patchDraft({ fontPx: BASE_PX });
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t.textSizeReset}
                >
                  <Text
                    style={[
                      styles.sliderValue,
                      { color: draft.fontPx === BASE_PX ? subtleInk : sacredAccent },
                    ]}
                  >
                    {`${draft.fontPx} px`}
                  </Text>
                </Pressable>
              </View>
              <View style={styles.sliderControlRow}>
                <TouchableOpacity
                  style={[styles.flankBtn, { opacity: canDecreaseFont ? 1 : 0.3 }]}
                  disabled={!canDecreaseFont}
                  activeOpacity={0.6}
                  hitSlop={10}
                  onPress={() => nudgeFontPx(-1)}
                  accessibilityRole="button"
                  accessibilityLabel={t.textSizeDecrease}
                >
                  <AppMenuIcon
                    ios="textformat.size.smaller"
                    android="text-fields"
                    size={15}
                    containerSize={20}
                    weight="semibold"
                    color={subtleInk}
                  />
                </TouchableOpacity>
                <SmoothSlider
                  value={draft.fontPx}
                  min={MIN_PX}
                  max={MAX_PX}
                  step={1}
                  onChange={(val) => {
                    const next = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(val)));
                    if (next !== lastHapticPx.current) {
                      lastHapticPx.current = next;
                      if (isIOS) Haptics.selectionAsync().catch(() => {});
                    }
                    patchDraft({ fontPx: next });
                  }}
                  scheme={scheme}
                  accentColor={sacredAccent}
                  trackMaxTint={trackMaxTint}
                  isIOS={isIOS}
                />
                <TouchableOpacity
                  style={[styles.flankBtn, { opacity: canIncreaseFont ? 1 : 0.3 }]}
                  disabled={!canIncreaseFont}
                  activeOpacity={0.6}
                  hitSlop={10}
                  onPress={() => nudgeFontPx(1)}
                  accessibilityRole="button"
                  accessibilityLabel={t.textSizeIncrease}
                >
                  <AppMenuIcon
                    ios="textformat.size.larger"
                    android="text-fields"
                    size={19}
                    containerSize={22}
                    weight="semibold"
                    color={sacredAccent}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Section 2: Accessibility & Layout Options */}
          <Text style={[styles.sectionHeader, { color: theme.onSurface, marginTop: 22 }]}>
            {t.customizeSectionAccessibility}
          </Text>
          <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: draft.customLayout }}
              onPress={() => {
                Haptics.haptic.selection();
                patchDraft({ customLayout: !draft.customLayout });
              }}
              style={({ pressed }) => [
                styles.rowItem,
                pressed && { backgroundColor: pressedRowBg },
              ]}
            >
              <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
                {t.customizeToggleRow}
              </Text>
              <Switch
                value={draft.customLayout}
                onValueChange={(next) => {
                  Haptics.haptic.selection();
                  patchDraft({ customLayout: next });
                }}
                trackColor={{ false: trackMaxTint, true: sacredSwitchOn }}
                thumbColor="#FFFFFF"
              />
            </Pressable>

            {draft.customLayout ? (
              <>
                <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

                {/* LINE SPACING — Tactile DialRuler (consistent with Configurar Texto!) */}
                <View style={styles.sliderBlock}>
                  <View style={styles.sliderLabelRow}>
                    <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                      {t.customizeLineSpacingLabel}
                    </Text>
                    <Pressable
                      onPress={() => {
                        if (Math.abs(draft.lineHeight - DEFAULT_LINE_HEIGHT_MULTIPLIER) < 0.01) {
                          return;
                        }
                        Haptics.haptic.selection();
                        patchDraft({ lineHeight: DEFAULT_LINE_HEIGHT_MULTIPLIER });
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t.textSizeReset}
                    >
                      <Text
                        style={[
                          styles.sliderValue,
                          {
                            color:
                              Math.abs(draft.lineHeight - DEFAULT_LINE_HEIGHT_MULTIPLIER) < 0.01
                                ? subtleInk
                                : sacredAccent,
                          },
                        ]}
                      >
                        {`${draft.lineHeight.toFixed(2)}×`}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.sliderControlRow}>
                    <TouchableOpacity
                      style={[styles.flankBtn, { opacity: canDecreaseLeading ? 1 : 0.3 }]}
                      disabled={!canDecreaseLeading}
                      activeOpacity={0.6}
                      hitSlop={8}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        handleDialLeadingChange(draft.lineHeight - 0.05);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={t.lineSpacingDecrease}
                    >
                      <AppMenuIcon
                        ios="minus"
                        android="remove"
                        color={subtleInk}
                        size={15}
                        containerSize={16}
                        weight="semibold"
                      />
                    </TouchableOpacity>

                    <DialRuler
                      value={draft.lineHeight}
                      min={MIN_LINE_HEIGHT_MULTIPLIER}
                      max={MAX_LINE_HEIGHT_MULTIPLIER}
                      step={0.05}
                      majorStep={0.2}
                      onChange={handleDialLeadingChange}
                      accentColor={sacredAccent}
                      tickColor={tickColor}
                      trackBackgroundColor={trackBg}
                      trackBorderColor={trackBorder}
                      accessibilityLabel={t.lineSpacingTitle}
                      accessibilityValueText={`${draft.lineHeight.toFixed(2)}×`}
                      reduceMotion={reduceMotion}
                    />

                    <TouchableOpacity
                      style={[styles.flankBtn, { opacity: canIncreaseLeading ? 1 : 0.3 }]}
                      disabled={!canIncreaseLeading}
                      activeOpacity={0.6}
                      hitSlop={8}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        handleDialLeadingChange(draft.lineHeight + 0.05);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={t.lineSpacingIncrease}
                    >
                      <AppMenuIcon
                        ios="plus"
                        android="add"
                        color={sacredAccent}
                        size={15}
                        containerSize={16}
                        weight="semibold"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

                {/* CHARACTER SPACING (-10% to +20%, ±1% nudges & tap value to reset) */}
                <View style={styles.sliderBlock}>
                  <View style={styles.sliderLabelRow}>
                    <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                      {t.customizeCharSpacingLabel}
                    </Text>
                    <Pressable
                      onPress={() => {
                        if (draft.letterSpacing === 0) return;
                        Haptics.haptic.selection();
                        lastHapticLs.current = 0;
                        patchDraft({ letterSpacing: 0 });
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t.textSizeReset}
                    >
                      <Text
                        style={[
                          styles.sliderValue,
                          { color: draft.letterSpacing === 0 ? subtleInk : sacredAccent },
                        ]}
                      >
                        {formatSignedPct(draft.letterSpacing)}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.sliderControlRow}>
                    <TouchableOpacity
                      style={[styles.flankBtn, { opacity: canDecreaseChar ? 1 : 0.3 }]}
                      disabled={!canDecreaseChar}
                      activeOpacity={0.6}
                      hitSlop={10}
                      onPress={() => nudgeCharSpacing(-1)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.customizeCharSpacingLabel} -`}
                    >
                      <AppMenuIcon
                        ios="minus"
                        android="remove"
                        color={subtleInk}
                        size={15}
                        containerSize={16}
                        weight="semibold"
                      />
                    </TouchableOpacity>
                    <SmoothSlider
                      value={draft.letterSpacing}
                      min={MIN_READER_LETTER_SPACING}
                      max={MAX_READER_LETTER_SPACING}
                      step={1}
                      onChange={(val) => {
                        const next = Math.min(
                          MAX_READER_LETTER_SPACING,
                          Math.max(MIN_READER_LETTER_SPACING, Math.round(val)),
                        );
                        if (next !== lastHapticLs.current) {
                          lastHapticLs.current = next;
                          if (isIOS) Haptics.selectionAsync().catch(() => {});
                        }
                        patchDraft({ letterSpacing: next });
                      }}
                      scheme={scheme}
                      accentColor={sacredAccent}
                      trackMaxTint={trackMaxTint}
                      isIOS={isIOS}
                    />
                    <TouchableOpacity
                      style={[styles.flankBtn, { opacity: canIncreaseChar ? 1 : 0.3 }]}
                      disabled={!canIncreaseChar}
                      activeOpacity={0.6}
                      hitSlop={10}
                      onPress={() => nudgeCharSpacing(1)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.customizeCharSpacingLabel} +`}
                    >
                      <AppMenuIcon
                        ios="plus"
                        android="add"
                        color={sacredAccent}
                        size={15}
                        containerSize={16}
                        weight="semibold"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

                {/* WORD SPACING (-20% to +20%, ±2% nudges & tap value to reset) */}
                <View style={styles.sliderBlock}>
                  <View style={styles.sliderLabelRow}>
                    <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                      {t.customizeWordSpacingLabel}
                    </Text>
                    <Pressable
                      onPress={() => {
                        if (draft.wordSpacing === 0) return;
                        Haptics.haptic.selection();
                        lastHapticWs.current = 0;
                        patchDraft({ wordSpacing: 0 });
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t.textSizeReset}
                    >
                      <Text
                        style={[
                          styles.sliderValue,
                          { color: draft.wordSpacing === 0 ? subtleInk : sacredAccent },
                        ]}
                      >
                        {formatSignedPct(draft.wordSpacing)}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.sliderControlRow}>
                    <TouchableOpacity
                      style={[styles.flankBtn, { opacity: canDecreaseWord ? 1 : 0.3 }]}
                      disabled={!canDecreaseWord}
                      activeOpacity={0.6}
                      hitSlop={10}
                      onPress={() => nudgeWordSpacing(-2)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.customizeWordSpacingLabel} -`}
                    >
                      <AppMenuIcon
                        ios="minus"
                        android="remove"
                        color={subtleInk}
                        size={15}
                        containerSize={16}
                        weight="semibold"
                      />
                    </TouchableOpacity>
                    <SmoothSlider
                      value={draft.wordSpacing}
                      min={MIN_READER_WORD_SPACING}
                      max={MAX_READER_WORD_SPACING}
                      step={2}
                      onChange={(val) => {
                        const next = Math.min(
                          MAX_READER_WORD_SPACING,
                          Math.max(MIN_READER_WORD_SPACING, Math.round(val)),
                        );
                        if (next !== lastHapticWs.current) {
                          lastHapticWs.current = next;
                          if (isIOS) Haptics.selectionAsync().catch(() => {});
                        }
                        patchDraft({ wordSpacing: next });
                      }}
                      scheme={scheme}
                      accentColor={sacredAccent}
                      trackMaxTint={trackMaxTint}
                      isIOS={isIOS}
                    />
                    <TouchableOpacity
                      style={[styles.flankBtn, { opacity: canIncreaseWord ? 1 : 0.3 }]}
                      disabled={!canIncreaseWord}
                      activeOpacity={0.6}
                      hitSlop={10}
                      onPress={() => nudgeWordSpacing(2)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.customizeWordSpacingLabel} +`}
                    >
                      <AppMenuIcon
                        ios="plus"
                        android="add"
                        color={sacredAccent}
                        size={15}
                        containerSize={16}
                        weight="semibold"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

                {/* MARGINS (-50% to +80%, ±5% nudges & tap value to reset) */}
                <View style={styles.sliderBlock}>
                  <View style={styles.sliderLabelRow}>
                    <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                      {t.customizeMarginsLabel}
                    </Text>
                    <Pressable
                      onPress={() => {
                        if (draft.marginOffset === 0) return;
                        Haptics.haptic.selection();
                        lastHapticMargin.current = 0;
                        patchDraft({ marginOffset: 0 });
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t.textSizeReset}
                    >
                      <Text
                        style={[
                          styles.sliderValue,
                          { color: draft.marginOffset === 0 ? subtleInk : sacredAccent },
                        ]}
                      >
                        {formatSignedPct(draft.marginOffset)}
                      </Text>
                    </Pressable>
                  </View>
                  <View style={styles.sliderControlRow}>
                    <TouchableOpacity
                      style={[styles.flankBtn, { opacity: canDecreaseMargin ? 1 : 0.3 }]}
                      disabled={!canDecreaseMargin}
                      activeOpacity={0.6}
                      hitSlop={10}
                      onPress={() => nudgeMarginOffset(-5)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.customizeMarginsLabel} -`}
                    >
                      <AppMenuIcon
                        ios="minus"
                        android="remove"
                        color={subtleInk}
                        size={15}
                        containerSize={16}
                        weight="semibold"
                      />
                    </TouchableOpacity>
                    <SmoothSlider
                      value={draft.marginOffset}
                      min={MIN_READER_MARGIN_OFFSET}
                      max={MAX_READER_MARGIN_OFFSET}
                      step={5}
                      onChange={(val) => {
                        const next = Math.min(
                          MAX_READER_MARGIN_OFFSET,
                          Math.max(MIN_READER_MARGIN_OFFSET, Math.round(val / 5) * 5),
                        );
                        const tick = Math.round(next / 5);
                        if (tick !== lastHapticMargin.current) {
                          lastHapticMargin.current = tick;
                          if (isIOS) Haptics.selectionAsync().catch(() => {});
                        }
                        patchDraft({ marginOffset: next });
                      }}
                      scheme={scheme}
                      accentColor={sacredAccent}
                      trackMaxTint={trackMaxTint}
                      isIOS={isIOS}
                    />
                    <TouchableOpacity
                      style={[styles.flankBtn, { opacity: canIncreaseMargin ? 1 : 0.3 }]}
                      disabled={!canIncreaseMargin}
                      activeOpacity={0.6}
                      hitSlop={10}
                      onPress={() => nudgeMarginOffset(5)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t.customizeMarginsLabel} +`}
                    >
                      <AppMenuIcon
                        ios="plus"
                        android="add"
                        color={sacredAccent}
                        size={15}
                        containerSize={16}
                        weight="semibold"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            ) : null}
          </View>

          {/* Left-Align Lyrics Toggle Card (keeps verse numbers & CORO centered; full row tappable) */}
          {draft.customLayout ? (
            <View style={[styles.groupCard, { backgroundColor: cardBg, marginTop: 14 }]}>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: draft.textAlign === 'left' }}
                onPress={() => {
                  Haptics.haptic.selection();
                  patchDraft({ textAlign: draft.textAlign === 'left' ? 'center' : 'left' });
                }}
                style={({ pressed }) => [
                  styles.rowItem,
                  pressed && { backgroundColor: pressedRowBg },
                ]}
              >
                <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
                  {t.customizeLeftAlignRow}
                </Text>
                <Switch
                  value={draft.textAlign === 'left'}
                  onValueChange={(next) => {
                    Haptics.haptic.selection();
                    patchDraft({ textAlign: next ? 'left' : 'center' });
                  }}
                  trackColor={{ false: trackMaxTint, true: sacredSwitchOn }}
                  thumbColor="#FFFFFF"
                />
              </Pressable>
            </View>
          ) : null}

          {/* Full-Width Reset Style Pill Button */}
          <Pressable
            disabled={isDefaultDraft}
            onPress={handleResetDraft}
            accessibilityRole="button"
            accessibilityLabel={t.customizeResetStyle}
            style={({ pressed }) => [
              styles.resetPillBtn,
              {
                backgroundColor: cardBg,
                opacity: isDefaultDraft ? 0.42 : pressed ? 0.72 : 1,
              },
            ]}
          >
            <Text style={[styles.resetPillLabel, { color: sacredAccent }]}>
              {t.customizeResetStyle}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  previewStage: {
    paddingTop: 14,
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  topHeaderRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewModeChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewModeHit: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.3,
    position: 'absolute',
    left: 68,
    right: 96,
    textAlign: 'center',
  },
  previewCanvas: {
    height: 184,
    paddingTop: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  previewTitle: {
    textAlign: 'center',
    marginBottom: 4,
    width: '100%',
  },
  previewVerseNum: {
    ...fonts.sansBold,
    fontSize: 11.5,
    textAlign: 'center',
    marginBottom: 5,
    opacity: 0.78,
    fontVariant: ['tabular-nums'],
  },
  previewLinesWrap: {
    width: '100%',
    overflow: 'visible',
  },
  previewFadeBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 54,
  },
  stageDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  sectionHeader: {
    ...fonts.sansBold,
    fontSize: 19,
    letterSpacing: -0.35,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  groupCard: {
    borderRadius: 22,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  rowItem: {
    minHeight: 54,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  glyphBadge: {
    width: 30,
    textAlign: 'center',
    fontSize: 16.5,
  },
  glyphBadgeBold: {
    ...fonts.sansBold,
    width: 30,
    textAlign: 'center',
    fontSize: 18,
  },
  rowTitle: {
    ...fonts.sansRegular,
    fontSize: 16.5,
    letterSpacing: -0.2,
  },
  rowDetail: {
    ...fonts.sansRegular,
    fontSize: 15.5,
  },
  fontGridDrawer: {
    paddingBottom: 14,
  },
  fontGridRows: {
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 10,
  },
  fontGridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fontTile: {
    flex: 1,
    height: 82,
    borderRadius: 16,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
    gap: 4,
  },
  fontTileSample: {
    fontSize: 25,
    lineHeight: 30,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  fontTileLabel: {
    ...fonts.sansMedium,
    fontSize: 12,
    letterSpacing: -0.15,
    textAlign: 'center',
  },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 58,
    marginRight: 16,
  },
  fullDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
  sliderBlock: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sliderEyebrow: {
    ...fonts.sansMedium,
    fontSize: 12,
    letterSpacing: 0.5,
  },
  sliderValue: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  sliderControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 32,
  },
  flankBtn: {
    width: 26,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nativeSliderHost: {
    flex: 1,
    height: 32,
  },
  slider: {
    flex: 1,
    height: 32,
  },
  resetPillBtn: {
    marginTop: 18,
    height: 50,
    borderRadius: 25,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetPillLabel: {
    ...fonts.sansSemiBold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
});
