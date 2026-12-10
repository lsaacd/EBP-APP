/**
 * CustomizeReadingSheet — Apple Books–style "Customize Text" studio accessible
 * directly from the Settings screen.
 *
 * Layout:
 * - Top Pinned Live Preview Stage (does not scroll away while dragging sliders):
 *   circular `✕` cancel left · `Personalizar Texto` center · circular `✓` save right,
 *   plus a live `Aa` + hymn stanza canvas with a soft bottom fade.
 * - Scrollable Grouped iOS 26 Cards Below:
 *   1. Text (`Aa` Font picker, `B` Bold Text toggle, Font Size Liquid Glass slider)
 *   2. Accessibility & Layout Options (`Customize` master toggle revealing Line Spacing,
 *      Character Spacing, Margins sliders, and Left-Align Lyrics toggle)
 *   3. Full-width `Reset Style` pill button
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
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MenuView } from '@react-native-menu/menu';
import Slider from '@react-native-community/slider';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from '../utils/haptics';
import {
  DEFAULT_LINE_HEIGHT_MULTIPLIER,
  DEFAULT_READER_FONT_STYLE,
  DEFAULT_READER_LETTER_SPACING,
  DEFAULT_READER_MARGIN_OFFSET,
  DEFAULT_READER_TEXT_ALIGN,
  MAX_LINE_HEIGHT_MULTIPLIER,
  MAX_READER_LETTER_SPACING,
  MAX_READER_MARGIN_OFFSET,
  MIN_LINE_HEIGHT_MULTIPLIER,
  MIN_READER_LETTER_SPACING,
  MIN_READER_MARGIN_OFFSET,
  type ReaderFontStyle,
  type ReaderTextAlign,
  useTheme,
} from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import { getReaderFonts } from '../theme/fonts';
import AppMenuIcon from './AppMenuIcon';
import GlassCloseButton from './GlassCloseButton';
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
}

export default function CustomizeReadingSheet({
  visible,
  onClose,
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
    readerMarginOffset,
    setReaderMarginOffset,
    readerTextAlign,
    setReaderTextAlign,
  } = useTheme();
  const { t, hymnLanguage } = useLanguage();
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
    ],
  );

  const [edits, setEdits] = useState<Partial<DraftTypography> | null>(null);
  const draft: DraftTypography = useMemo(
    () => (edits ? { ...baseSnapshot, ...edits } : baseSnapshot),
    [baseSnapshot, edits],
  );
  const patchDraft = useCallback((patch: Partial<DraftTypography>) => {
    setEdits((prev) => ({ ...(prev ?? {}), ...patch }));
  }, []);

  const lastHapticPx = useRef(baseSnapshot.fontPx);
  const lastHapticLeading = useRef(Math.round(baseSnapshot.lineHeight * 20));
  const lastHapticLs = useRef(baseSnapshot.letterSpacing);
  const lastHapticMargin = useRef(Math.round(baseSnapshot.marginOffset / 5));

  const handleSave = useCallback(() => {
    Haptics.haptic.success();
    setFontSizeMultiplier(draft.fontPx / BASE_PX);
    setReaderFontStyle(draft.fontStyle);
    setReaderBoldText(draft.boldText);
    setLineHeightMultiplier(draft.lineHeight);
    setReaderLetterSpacing(draft.letterSpacing);
    setReaderMarginOffset(draft.marginOffset);
    setReaderTextAlign(draft.textAlign);
    // Set master toggle last so setLineHeightMultiplier doesn't re-enable it if user turned it OFF
    setReaderCustomLayout(draft.customLayout);
    setEdits(null);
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
  ]);

  const handleCancel = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEdits(null);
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
    draft.marginOffset === DEFAULT_READER_MARGIN_OFFSET &&
    draft.textAlign === DEFAULT_READER_TEXT_ALIGN;

  const fontLabel =
    draft.fontStyle === 'sans'
      ? t.readerFontModern
      : draft.fontStyle === 'rounded'
        ? t.readerFontRounded
        : t.readerFontClassic;

  const readerFonts = getReaderFonts(draft.fontStyle, draft.boldText);

  // Live preview metrics (safe zero-clipping line height matching app/hymn/[id].tsx)
  const previewFontSize = Math.min(30, Math.max(13, Math.round(draft.fontPx * 0.88)));
  const activeLeading = draft.customLayout ? draft.lineHeight : DEFAULT_LINE_HEIGHT_MULTIPLIER;
  const previewTargetLH = Math.round(previewFontSize * activeLeading);
  const previewSafeLH = Math.max(previewTargetLH, Math.round(previewFontSize * 1.24));
  const previewOverlap = previewTargetLH < previewSafeLH ? previewTargetLH - previewSafeLH : 0;
  const previewLetterSpacing = draft.customLayout
    ? (previewFontSize * draft.letterSpacing) / 100
    : 0;
  const previewPaddingH = draft.customLayout
    ? Math.max(12, Math.min(48, Math.round(24 * (1 + draft.marginOffset / 100))))
    : 24;
  const previewAlign = draft.customLayout ? draft.textAlign : 'center';

  const sampleTitle =
    hymnLanguage === 'en' ? 'How Great Thou Art!' : '¡Cuán Grande es Él!';
  const sampleLines =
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

  const scheme = isDarkMode ? 'dark' : 'light';
  const paperBg = theme.background;
  const panelBg = isDarkMode ? '#141416' : '#F3EFE9';
  const cardBg = isDarkMode ? '#1F1F22' : '#FFFFFF';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(23,18,17,0.08)';
  const subtleInk = isDarkMode ? 'rgba(255,255,255,0.60)' : 'rgba(23,18,17,0.56)';
  const accentColor = isDarkMode ? '#FDF9F2' : theme.primary;
  const sliderTint = isDarkMode ? '#FFFFFF' : theme.primary;
  const trackMaxTint = isDarkMode ? 'rgba(255,255,255,0.22)' : 'rgba(23,18,17,0.14)';
  const confirmCircleBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const confirmCheckColor = isDarkMode ? '#141112' : '#FFFFFF';

  const formatSignedPct = (n: number) => (n > 0 ? `+${n}%` : `${n}%`);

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
        {/* ─── Top Pinned Live Preview Stage (Apple Books Customize Theme style) ─── */}
        <View style={[styles.previewStage, { backgroundColor: paperBg }]}>
          <View style={styles.topHeaderRow}>
            <GlassCloseButton
              onPress={handleCancel}
              accessibilityLabel={t.cancel}
              size={38}
            />

            <Text style={[styles.headerTitle, { color: theme.onSurface }]} numberOfLines={1}>
              {t.customizeReadingTitle}
            </Text>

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

          <View style={[styles.previewCanvas, { paddingHorizontal: previewPaddingH }]}>
            <Text
              numberOfLines={1}
              style={[
                styles.previewTitle,
                readerFonts.title,
                {
                  color: accentColor,
                  fontSize: Math.min(24, Math.max(17, Math.round(previewFontSize * 1.08))),
                  textAlign: previewAlign,
                  letterSpacing: previewLetterSpacing,
                },
              ]}
            >
              {sampleTitle}
            </Text>
            <View style={styles.previewLinesWrap}>
              {sampleLines.map((line, i) => (
                <Text
                  key={i}
                  style={[
                    readerFonts.lyric,
                    {
                      color: theme.onSurface,
                      fontSize: previewFontSize,
                      lineHeight: previewSafeLH,
                      marginTop: i === 0 ? 0 : previewOverlap,
                      letterSpacing: previewLetterSpacing,
                      textAlign: previewAlign,
                      width: '100%',
                    },
                  ]}
                >
                  {line}
                </Text>
              ))}
            </View>
            <LinearGradient
              pointerEvents="none"
              colors={[
                isDarkMode ? 'rgba(1,1,1,0)' : 'rgba(252,249,242,0)',
                paperBg,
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
            { paddingBottom: Math.max(insets.bottom, 24) + 20 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Section 1: Text */}
          <Text style={[styles.sectionHeader, { color: theme.onSurface }]}>
            {t.customizeSectionText}
          </Text>
          <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
            {/* Font Picker Row */}
            <MenuView
              title={t.customizeFontRow}
              themeVariant={scheme}
              shouldOpenOnLongPress={false}
              actions={[
                {
                  id: 'serif',
                  title: t.readerFontClassic,
                  state: draft.fontStyle === 'serif' ? 'on' : 'off',
                },
                {
                  id: 'sans',
                  title: t.readerFontModern,
                  state: draft.fontStyle === 'sans' ? 'on' : 'off',
                },
                {
                  id: 'rounded',
                  title: t.readerFontRounded,
                  state: draft.fontStyle === 'rounded' ? 'on' : 'off',
                },
              ]}
              onPressAction={({ nativeEvent }) => {
                const chosen = nativeEvent.event;
                if (chosen === 'serif' || chosen === 'sans' || chosen === 'rounded') {
                  Haptics.haptic.selection();
                  patchDraft({ fontStyle: chosen });
                }
              }}
            >
              <View style={styles.rowItem}>
                <View style={styles.rowLeft}>
                  <Text style={[styles.glyphBadge, readerFonts.sample, { color: theme.onSurface }]}>
                    Aa
                  </Text>
                  <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
                    {t.customizeFontRow}
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={[styles.rowDetail, { color: subtleInk }]}>{fontLabel}</Text>
                  <AppMenuIcon
                    ios="chevron.right"
                    android="chevron-right"
                    size={13}
                    containerSize={15}
                    weight="semibold"
                    color={subtleInk}
                  />
                </View>
              </View>
            </MenuView>

            <View style={[styles.insetDivider, { backgroundColor: dividerColor }]} />

            {/* Bold Text Row */}
            <View style={styles.rowItem}>
              <View style={styles.rowLeft}>
                <Text style={[styles.glyphBadgeBold, { color: theme.onSurface }]}>B</Text>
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
                trackColor={{ false: trackMaxTint, true: '#34C759' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={[styles.insetDivider, { backgroundColor: dividerColor }]} />

            {/* Font Size Slider Row */}
            <View style={styles.sliderBlock}>
              <View style={styles.sliderLabelRow}>
                <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                  {t.fontSize.toUpperCase()}
                </Text>
                <Text style={[styles.sliderValue, { color: subtleInk }]}>
                  {`${draft.fontPx} px`}
                </Text>
              </View>
              <View style={styles.sliderControlRow}>
                <AppMenuIcon
                  ios="textformat.size.smaller"
                  android="text-fields"
                  size={15}
                  containerSize={20}
                  weight="semibold"
                  color={subtleInk}
                />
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
                  accentColor={sliderTint}
                  trackMaxTint={trackMaxTint}
                  isIOS={isIOS}
                />
                <AppMenuIcon
                  ios="textformat.size.larger"
                  android="text-fields"
                  size={19}
                  containerSize={22}
                  weight="semibold"
                  color={theme.onSurface}
                />
              </View>
            </View>
          </View>

          {/* Section 2: Accessibility & Layout Options */}
          <Text style={[styles.sectionHeader, { color: theme.onSurface, marginTop: 22 }]}>
            {t.customizeSectionAccessibility}
          </Text>
          <View style={[styles.groupCard, { backgroundColor: cardBg }]}>
            <View style={styles.rowItem}>
              <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
                {t.customizeToggleRow}
              </Text>
              <Switch
                value={draft.customLayout}
                onValueChange={(next) => {
                  Haptics.haptic.selection();
                  patchDraft({ customLayout: next });
                }}
                trackColor={{ false: trackMaxTint, true: '#34C759' }}
                thumbColor="#FFFFFF"
              />
            </View>

            {draft.customLayout ? (
              <>
                <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

                {/* LINE SPACING */}
                <View style={styles.sliderBlock}>
                  <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                    {t.customizeLineSpacingLabel}
                  </Text>
                  <View style={styles.sliderControlRow}>
                    <AppMenuIcon
                      ios="arrow.up.and.down.text.horizontal"
                      android="format-line-spacing"
                      size={18}
                      containerSize={24}
                      weight="medium"
                      color={theme.onSurface}
                    />
                    <SmoothSlider
                      value={draft.lineHeight}
                      min={MIN_LINE_HEIGHT_MULTIPLIER}
                      max={MAX_LINE_HEIGHT_MULTIPLIER}
                      step={0.05}
                      onChange={(val) => {
                        const rounded = Math.round(val * 20) / 20;
                        const next = Math.min(
                          MAX_LINE_HEIGHT_MULTIPLIER,
                          Math.max(MIN_LINE_HEIGHT_MULTIPLIER, rounded),
                        );
                        const tick = Math.round(next * 20);
                        if (tick !== lastHapticLeading.current) {
                          lastHapticLeading.current = tick;
                          if (isIOS) Haptics.selectionAsync().catch(() => {});
                        }
                        patchDraft({ lineHeight: next });
                      }}
                      scheme={scheme}
                      accentColor={sliderTint}
                      trackMaxTint={trackMaxTint}
                      isIOS={isIOS}
                    />
                    <Text style={[styles.sliderTrailingValue, { color: subtleInk }]}>
                      {draft.lineHeight.toFixed(2)}
                    </Text>
                  </View>
                </View>

                <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

                {/* CHARACTER SPACING */}
                <View style={styles.sliderBlock}>
                  <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                    {t.customizeCharSpacingLabel}
                  </Text>
                  <View style={styles.sliderControlRow}>
                    <AppMenuIcon
                      ios="textformat.abc"
                      android="space-bar"
                      size={18}
                      containerSize={24}
                      weight="medium"
                      color={theme.onSurface}
                    />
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
                      accentColor={sliderTint}
                      trackMaxTint={trackMaxTint}
                      isIOS={isIOS}
                    />
                    <Text style={[styles.sliderTrailingValue, { color: subtleInk }]}>
                      {formatSignedPct(draft.letterSpacing)}
                    </Text>
                  </View>
                </View>

                <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

                {/* MARGINS */}
                <View style={styles.sliderBlock}>
                  <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                    {t.customizeMarginsLabel}
                  </Text>
                  <View style={styles.sliderControlRow}>
                    <AppMenuIcon
                      ios="rectangle.portrait"
                      android="crop-portrait"
                      size={18}
                      containerSize={24}
                      weight="medium"
                      color={theme.onSurface}
                    />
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
                      accentColor={sliderTint}
                      trackMaxTint={trackMaxTint}
                      isIOS={isIOS}
                    />
                    <Text style={[styles.sliderTrailingValue, { color: subtleInk }]}>
                      {formatSignedPct(draft.marginOffset)}
                    </Text>
                  </View>
                </View>
              </>
            ) : null}
          </View>

          {/* Secondary Alignment Card when Customize is ON (matches Apple Books bottom card) */}
          {draft.customLayout ? (
            <View style={[styles.groupCard, { backgroundColor: cardBg, marginTop: 14 }]}>
              <View style={styles.rowItem}>
                <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
                  {t.customizeLeftAlignRow}
                </Text>
                <Switch
                  value={draft.textAlign === 'left'}
                  onValueChange={(next) => {
                    Haptics.haptic.selection();
                    patchDraft({ textAlign: next ? 'left' : 'center' });
                  }}
                  trackColor={{ false: trackMaxTint, true: '#34C759' }}
                  thumbColor="#FFFFFF"
                />
              </View>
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
            <Text style={[styles.resetPillLabel, { color: theme.onSurface }]}>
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
    paddingBottom: 12,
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
  },
  previewCanvas: {
    height: 174,
    paddingTop: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  previewTitle: {
    marginBottom: 8,
    width: '100%',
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
    width: 24,
    textAlign: 'center',
    fontSize: 17,
  },
  glyphBadgeBold: {
    ...fonts.sansBold,
    width: 24,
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
    fontSize: 16,
  },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 52,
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
    ...fonts.sansMedium,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  sliderControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 32,
  },
  sliderTrailingValue: {
    ...fonts.sansMedium,
    fontSize: 15,
    minWidth: 46,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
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
    ...fonts.sansMedium,
    fontSize: 16,
    letterSpacing: -0.2,
  },
});
