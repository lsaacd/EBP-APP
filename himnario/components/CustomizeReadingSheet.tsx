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
  Dimensions,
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
  DEFAULT_READER_AUTO_FIT_WIDTH,
  DEFAULT_READER_CENTER_BLOCK,
  DEFAULT_READER_CHORUS_STYLE,
  DEFAULT_READER_FONT_STYLE,
  DEFAULT_READER_LETTER_SPACING,
  DEFAULT_READER_MARGIN_OFFSET,
  DEFAULT_READER_REPEAT_MARK_STYLE,
  DEFAULT_READER_TEXT_ALIGN,
  DEFAULT_READER_VERSE_NUMBER_STYLE,
  DEFAULT_READER_WORD_SPACING,
  MAX_LINE_HEIGHT_MULTIPLIER,
  MAX_READER_LETTER_SPACING,
  MAX_READER_MARGIN_OFFSET,
  MAX_READER_WORD_SPACING,
  MIN_LINE_HEIGHT_MULTIPLIER,
  MIN_READER_LETTER_SPACING,
  MIN_READER_MARGIN_OFFSET,
  MIN_READER_WORD_SPACING,
  type ReaderChorusStyle,
  type ReaderFontStyle,
  type ReaderRepeatMarkStyle,
  type ReaderTextAlign,
  type ReaderVerseNumberStyle,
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
import { formatRepeatMarks, REPEAT_MARK_SYMBOLS } from '../utils/repeatMarks';
import {
  MAX_AUTO_FIT_PHONE_PX,
  MAX_AUTO_FIT_TABLET_PX,
  type AutoFitLineCandidate,
  buildAutoFitProbeKey,
  computeExactFitFontSize,
  estimateAutoFitFontSize,
  findWidestCandidateLines,
} from '../utils/readerLayoutFit';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import AppMenuIcon from './AppMenuIcon';
import AutoFitMeasureProbe from './AutoFitMeasureProbe';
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
  autoFitWidth: boolean;
  centerBlock: boolean;
  verseNumberStyle: ReaderVerseNumberStyle;
  chorusStyle: ReaderChorusStyle;
  repeatMarkStyle: ReaderRepeatMarkStyle;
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

export interface CustomizePreviewStanza {
  label: string;
  isCoro: boolean;
  lines: readonly string[];
}

export interface CustomizeReadingSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Optional current hymn number shown to the left of the title in the live preview. */
  previewNumber?: string | number;
  /** Optional current hymn title shown in the pinned live preview when opened from the reader. */
  previewTitle?: string;
  /** Optional lyric lines from the current hymn shown in the pinned live preview. */
  previewLines?: string[];
  /** Optional full parsed stanzas of the active hymn so users can scroll through every verse in the preview. */
  previewStanzas?: readonly CustomizePreviewStanza[];
  /** Optional full hymn lines (all stanzas + choruses) used to match exact auto-fit sizing. */
  allHymnLines?: readonly (string | AutoFitLineCandidate)[];
}

export default function CustomizeReadingSheet({
  visible,
  onClose,
  previewNumber,
  previewTitle,
  previewLines,
  previewStanzas,
  allHymnLines,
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
    readerAutoFitWidth,
    setReaderAutoFitWidth,
    readerCenterBlock,
    setReaderCenterBlock,
    readerVerseNumberStyle,
    setReaderVerseNumberStyle,
    readerChorusStyle,
    setReaderChorusStyle,
    readerRepeatMarkStyle,
    setReaderRepeatMarkStyle,
  } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';
  const isTablet = Platform.OS === 'ios' && (Platform as { isPad?: boolean }).isPad === true;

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
      autoFitWidth: readerAutoFitWidth,
      centerBlock: readerCenterBlock,
      verseNumberStyle: readerVerseNumberStyle,
      chorusStyle: readerChorusStyle,
      repeatMarkStyle: readerRepeatMarkStyle,
    }),
    [
      fontSizeMultiplier,
      lineHeightMultiplier,
      readerAutoFitWidth,
      readerBoldText,
      readerCenterBlock,
      readerChorusStyle,
      readerCustomLayout,
      readerFontStyle,
      readerLetterSpacing,
      readerMarginOffset,
      readerRepeatMarkStyle,
      readerTextAlign,
      readerVerseNumberStyle,
      readerWordSpacing,
    ],
  );

  const [edits, setEdits] = useState<Partial<DraftTypography> | null>(null);
  const [fontListExpanded, setFontListExpanded] = useState(false);
  const [previewDarkOverride, setPreviewDarkOverride] = useState<boolean | null>(null);
  const [previewCanvasWidth, setPreviewCanvasWidth] = useState<number>(() => {
    const winW = Dimensions.get('window').width;
    return isTablet ? Math.min(winW, 700) : winW;
  });
  const [measuredProbe, setMeasuredProbe] = useState<{ key: string; width: number } | null>(null);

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
    setReaderAutoFitWidth(draft.autoFitWidth);
    setReaderCenterBlock(draft.centerBlock);
    setReaderVerseNumberStyle(draft.verseNumberStyle);
    setReaderChorusStyle(draft.chorusStyle);
    setReaderRepeatMarkStyle(draft.repeatMarkStyle);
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
    setReaderAutoFitWidth,
    setReaderBoldText,
    setReaderCenterBlock,
    setReaderChorusStyle,
    setReaderCustomLayout,
    setReaderFontStyle,
    setReaderLetterSpacing,
    setReaderMarginOffset,
    setReaderRepeatMarkStyle,
    setReaderTextAlign,
    setReaderVerseNumberStyle,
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
      autoFitWidth: DEFAULT_READER_AUTO_FIT_WIDTH,
      centerBlock: DEFAULT_READER_CENTER_BLOCK,
      verseNumberStyle: DEFAULT_READER_VERSE_NUMBER_STYLE,
      chorusStyle: DEFAULT_READER_CHORUS_STYLE,
      repeatMarkStyle: DEFAULT_READER_REPEAT_MARK_STYLE,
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
    draft.textAlign === DEFAULT_READER_TEXT_ALIGN &&
    !draft.autoFitWidth &&
    !draft.centerBlock &&
    draft.verseNumberStyle === DEFAULT_READER_VERSE_NUMBER_STYLE &&
    draft.chorusStyle === DEFAULT_READER_CHORUS_STYLE &&
    draft.repeatMarkStyle === DEFAULT_READER_REPEAT_MARK_STYLE;

  const fontLabel = getReaderFontDisplayName(draft.fontStyle, t);
  const readerFonts = getReaderFonts(draft.fontStyle, draft.boldText);

  // Preview stage can independently toggle Light/Dark for instant visual comparison
  const previewDark = previewDarkOverride ?? isDarkMode;
  const previewPaperBg = previewDark ? darkTheme.background : lightTheme.background;
  const previewInk = previewDark ? darkTheme.onSurface : lightTheme.onSurface;
  const previewMuted = previewDark ? darkTheme.onSurfaceVariant : lightTheme.onSurfaceVariant;
  const previewTitleColor = previewDark ? '#FDF9F2' : lightTheme.primary;
  const previewCoroColor = previewDark ? '#FCF9F2' : '#6e1619';

  const sampleNumber =
    previewNumber !== undefined && String(previewNumber).trim() !== ''
      ? String(previewNumber).trim()
      : '111';
  const sampleTitle =
    previewTitle?.trim() ||
    (hymnLanguage === 'en' ? 'How Great Thou Art!' : '¡Cuán Grande es Él!');
  const fallbackStanzas = useMemo<readonly CustomizePreviewStanza[]>(
    () =>
      hymnLanguage === 'en'
        ? [
            {
              label: '1',
              isCoro: false,
              lines: [
                'O Lord my God, when I in awesome wonder',
                'Consider all the worlds Thy hands have made,',
                'I see the stars, I hear the rolling thunder,',
                'Thy power throughout the universe displayed.',
              ],
            },
            {
              label: 'CHORUS',
              isCoro: true,
              lines: [
                'Then sings my soul, my Savior God, to Thee,',
                'How great Thou art! How great Thou art!',
                'Then sings my soul, my Savior God, to Thee,',
                'How great Thou art! How great Thou art!',
              ],
            },
            {
              label: '2',
              isCoro: false,
              lines: [
                'When through the woods and forest glades I wander',
                'And hear the birds sing sweetly in the trees;',
                'When I look down from lofty mountain grandeur',
                'And hear the brook and feel the gentle breeze.',
              ],
            },
          ]
        : [
            {
              label: '1',
              isCoro: false,
              lines: [
                'Señor, mi Dios, al contemplar los cielos,',
                'El firmamento y las estrellas mil;',
                'Al oír tu voz en los potentes truenos',
                'Y ver brillar al sol en su cenit.',
              ],
            },
            {
              label: 'CORO',
              isCoro: true,
              lines: [
                'Mi corazón entona la canción,',
                '¡Cuán grande es Él! ¡Cuán grande es Él!',
                'Mi corazón entona la canción,',
                '¡Cuán grande es Él! ¡Cuán grande es Él!',
              ],
            },
            {
              label: '2',
              isCoro: false,
              lines: [
                'Al recorrer los montes y los valles',
                'Y ver las bellas flores al pasar;',
                'Al escuchar el canto de las aves',
                'Y el murmurar del claro manantial.',
              ],
            },
          ],
    [hymnLanguage],
  );
  const resolvedPreviewStanzas = useMemo<readonly CustomizePreviewStanza[]>(() => {
    const base: readonly CustomizePreviewStanza[] =
      previewStanzas && previewStanzas.length > 0
        ? previewStanzas
        : previewLines && previewLines.length > 0
          ? [{ label: '1', isCoro: false, lines: previewLines }]
          : fallbackStanzas;
    return base.map((stanza) => ({
      ...stanza,
      lines: stanza.lines.map((line) => formatRepeatMarks(line, draft.repeatMarkStyle)),
    }));
  }, [draft.repeatMarkStyle, fallbackStanzas, previewLines, previewStanzas]);
  const autoFitSourceLines = useMemo<readonly (string | AutoFitLineCandidate)[]>(() => {
    if (allHymnLines && allHymnLines.length > 0) {
      return allHymnLines.map((item) =>
        typeof item === 'string'
          ? formatRepeatMarks(item, draft.repeatMarkStyle)
          : { ...item, text: formatRepeatMarks(item.text, draft.repeatMarkStyle) },
      );
    }
    const out: AutoFitLineCandidate[] = [];
    for (const st of resolvedPreviewStanzas) {
      for (const line of st.lines) {
        const clean = line.trim();
        if (clean) out.push({ text: clean, isCoro: st.isCoro });
      }
    }
    return out;
  }, [allHymnLines, resolvedPreviewStanzas]);

  const previewLetterSpacingPct = draft.customLayout ? draft.letterSpacing : 0;
  const previewWordSpacing = draft.customLayout ? draft.wordSpacing : 0;
  const previewPaddingH = draft.customLayout
    ? Math.max(12, Math.min(48, Math.round(24 * (1 + draft.marginOffset / 100))))
    : 24;
  const previewVerseNumStyle: ReaderVerseNumberStyle = draft.customLayout
    ? draft.verseNumberStyle
    : 'top';
  const previewChorusStyle: ReaderChorusStyle = draft.customLayout ? draft.chorusStyle : 'match';
  const previewMarginGutterW =
    previewChorusStyle === 'margin' ? 54 : previewVerseNumStyle === 'margin' ? 26 : 0;
  const previewAvailableWidth = Math.max(
    160,
    previewCanvasWidth - previewPaddingH * 2 - previewMarginGutterW,
  );
  const autoFitMaxPx = isTablet ? MAX_AUTO_FIT_TABLET_PX : MAX_AUTO_FIT_PHONE_PX;

  const probeCandidates = useMemo(
    () =>
      draft.autoFitWidth
        ? findWidestCandidateLines(
            autoFitSourceLines,
            3,
            previewLetterSpacingPct,
            previewWordSpacing,
          )
        : [],
    [autoFitSourceLines, draft.autoFitWidth, previewLetterSpacingPct, previewWordSpacing],
  );
  const probeKey = useMemo(
    () =>
      draft.autoFitWidth
        ? buildAutoFitProbeKey({
            candidates: probeCandidates,
            fontStyle: draft.fontStyle,
            boldText: draft.boldText,
            letterSpacingPct: previewLetterSpacingPct,
            wordSpacingPct: previewWordSpacing,
          })
        : '',
    [
      draft.autoFitWidth,
      draft.boldText,
      draft.fontStyle,
      previewLetterSpacingPct,
      previewWordSpacing,
      probeCandidates,
    ],
  );
  const handleMeasuredProbe = useCallback((key: string, width: number) => {
    setMeasuredProbe((prev) =>
      prev && prev.key === key && Math.abs(prev.width - width) < 0.5 ? prev : { key, width },
    );
  }, []);

  const liveAutoFitPx = useMemo(() => {
    if (!draft.autoFitWidth) return draft.fontPx;
    if (measuredProbe && measuredProbe.key === probeKey && measuredProbe.width > 0) {
      return computeExactFitFontSize({
        measuredWidth: measuredProbe.width,
        availableWidth: previewAvailableWidth,
        maxPx: autoFitMaxPx,
      });
    }
    return estimateAutoFitFontSize({
      lines: autoFitSourceLines,
      availableWidth: previewAvailableWidth,
      fontStyle: draft.fontStyle,
      boldText: draft.boldText,
      letterSpacingPct: previewLetterSpacingPct,
      wordSpacingPct: previewWordSpacing,
      maxPx: autoFitMaxPx,
    });
  }, [
    autoFitMaxPx,
    autoFitSourceLines,
    draft.autoFitWidth,
    draft.boldText,
    draft.fontPx,
    draft.fontStyle,
    measuredProbe,
    previewAvailableWidth,
    previewLetterSpacingPct,
    previewWordSpacing,
    probeKey,
  ]);

  // Live preview metrics (safe zero-clipping line height matching app/hymn/[id].tsx;
  // in Auto-fit mode render 1:1 at `liveAutoFitPx` so zero-wrap fitting is exact!)
  const previewFontSize = draft.autoFitWidth
    ? liveAutoFitPx
    : Math.min(44, Math.max(12, Math.round(draft.fontPx * 0.78)));
  const activeLeading = draft.customLayout ? draft.lineHeight : DEFAULT_LINE_HEIGHT_MULTIPLIER;
  const previewTargetLH = Math.round(previewFontSize * activeLeading);
  const previewSafeLH = Math.max(previewTargetLH, Math.round(previewFontSize * 1.24));
  const previewOverlap = previewTargetLH < previewSafeLH ? previewTargetLH - previewSafeLH : 0;
  const previewLetterSpacing = draft.customLayout
    ? (previewFontSize * draft.letterSpacing) / 100
    : 0;
  const previewAlign = draft.customLayout ? draft.textAlign : 'center';
  const previewCenterBlock =
    draft.customLayout && draft.textAlign === 'left' && draft.centerBlock;
  const activeLayoutPreset: 'center' | 'block' | 'hymnal' =
    previewVerseNumStyle === 'margin'
      ? 'hymnal'
      : previewAlign === 'left'
        ? 'block'
        : 'center';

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
      const basePx = draft.autoFitWidth ? liveAutoFitPx : draft.fontPx;
      const next = Math.min(MAX_PX, Math.max(MIN_PX, basePx + delta));
      if (!draft.autoFitWidth && next === draft.fontPx) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      lastHapticPx.current = next;
      patchDraft({ fontPx: next, autoFitWidth: false });
    },
    [draft.autoFitWidth, draft.fontPx, liveAutoFitPx, patchDraft],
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

          <View
            style={styles.previewCanvas}
            onLayout={(e) => {
              const w = Math.round(e.nativeEvent.layout.width);
              if (w > 120 && Math.abs(w - previewCanvasWidth) >= 2) {
                setPreviewCanvasWidth(w);
              }
            }}
          >
            {/* Hidden CoreText single-line probe for exact Auto-fit preview calibration */}
            <AutoFitMeasureProbe
              enabled={visible && draft.autoFitWidth}
              probeKey={probeKey}
              candidates={probeCandidates}
              lyricFont={readerFonts.lyric}
              coroFont={readerFonts.coro}
              letterSpacingPct={previewLetterSpacingPct}
              wordSpacingPct={previewWordSpacing}
              onMeasuredWidth={handleMeasuredProbe}
            />
            <ScrollView
              style={styles.previewScroll}
              contentContainerStyle={[
                styles.previewScrollContent,
                { paddingHorizontal: previewPaddingH },
              ]}
              nestedScrollEnabled
              bounces
              showsVerticalScrollIndicator
              indicatorStyle={previewDark ? 'white' : 'black'}
            >
              {/* Single-line printed-hymnal number+title ONLY in Himnario; centered title in Centrado/Bloque */}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={previewVerseNumStyle === 'margin' ? 0.45 : 0.68}
                style={[
                  styles.previewTitle,
                  previewVerseNumStyle === 'margin' && styles.previewTitleHymnal,
                  readerFonts.title,
                  {
                    color: previewTitleColor,
                    fontSize: Math.min(30, Math.max(16, Math.round(previewFontSize * 1.06))),
                    letterSpacing: previewLetterSpacing,
                  },
                ]}
              >
                {previewVerseNumStyle === 'margin' ? (
                  <>
                    <Text style={styles.previewTitleInlineNum}>{`${sampleNumber}   `}</Text>
                    {sampleTitle}
                  </>
                ) : (
                  sampleTitle
                )}
              </Text>
              <View
                style={
                  previewCenterBlock
                    ? styles.previewLyricsColumnCentered
                    : styles.previewLyricsColumnFull
                }
              >
                {resolvedPreviewStanzas.map((stanza, sIdx) => {
                  const isCoroCentered = stanza.isCoro && previewChorusStyle === 'center';
                  const isCoroMargin = stanza.isCoro && previewChorusStyle === 'margin';
                  const isVerseMargin = !stanza.isCoro && previewVerseNumStyle === 'margin';
                  const useMarginRow = isCoroMargin || isVerseMargin;
                  const stanzaTextAlign = isCoroCentered
                    ? 'center'
                    : useMarginRow
                      ? 'left'
                      : previewAlign;
                  const blockCenteredHere =
                    !isCoroCentered && (previewCenterBlock || useMarginRow);

                  if (useMarginRow) {
                    const gutterLabel = stanza.isCoro ? `${stanza.label}:` : stanza.label;
                    return (
                      <View
                        key={sIdx}
                        style={[
                          styles.previewMarginRow,
                          sIdx < resolvedPreviewStanzas.length - 1 && styles.previewStanzaGap,
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.72}
                          style={[
                            styles.previewMarginGutter,
                            stanza.isCoro
                              ? [
                                  styles.previewMarginGutterCoro,
                                  { color: previewCoroColor, lineHeight: previewSafeLH },
                                ]
                              : {
                                  color: previewMuted,
                                  fontSize: Math.max(11, Math.round(previewFontSize * 0.72)),
                                  lineHeight: previewSafeLH,
                                },
                            previewChorusStyle === 'margin' && styles.previewMarginGutterWide,
                          ]}
                        >
                          {gutterLabel}
                        </Text>
                        <View style={styles.previewMarginLines}>
                          {stanza.lines.map((line, i) => (
                            <Text
                              key={i}
                              style={[
                                stanza.isCoro ? readerFonts.coro : readerFonts.lyric,
                                styles.previewLineMargin,
                                {
                                  color: previewInk,
                                  fontSize: previewFontSize,
                                  lineHeight: previewSafeLH,
                                  marginTop: i === 0 ? 0 : previewOverlap,
                                  letterSpacing: previewLetterSpacing,
                                  textAlign: 'left',
                                },
                              ]}
                            >
                              {renderWordSpacedLine(
                                line,
                                previewFontSize,
                                previewWordSpacing,
                                previewLetterSpacing,
                              )}
                            </Text>
                          ))}
                        </View>
                      </View>
                    );
                  }

                  const previewSharedGutterOffset =
                    previewChorusStyle === 'margin'
                      ? 48 + 8
                      : previewVerseNumStyle === 'margin'
                        ? 22 + 8
                        : 0;

                  return (
                    <View
                      key={sIdx}
                      style={[
                        blockCenteredHere
                          ? styles.previewStanzaBlockCentered
                          : styles.previewStanzaBlockFull,
                        isCoroCentered && styles.previewStanzaBlockCenterAxis,
                        previewSharedGutterOffset > 0 && {
                          paddingLeft: previewSharedGutterOffset,
                        },
                        sIdx < resolvedPreviewStanzas.length - 1 && styles.previewStanzaGap,
                      ]}
                    >
                      <Text
                        style={[
                          styles.previewVerseNum,
                          stanza.isCoro
                            ? [styles.previewCoroLabel, { color: previewCoroColor }]
                            : { color: previewMuted },
                        ]}
                      >
                        {stanza.label}
                      </Text>
                      <View
                        style={
                          blockCenteredHere
                            ? styles.previewLinesWrapCentered
                            : [
                                styles.previewLinesWrap,
                                {
                                  alignItems:
                                    isCoroCentered || stanzaTextAlign === 'center'
                                      ? 'center'
                                      : 'flex-start',
                                },
                              ]
                        }
                      >
                        {stanza.lines.map((line, i) => (
                          <Text
                            key={i}
                            style={[
                              stanza.isCoro ? readerFonts.coro : readerFonts.lyric,
                              blockCenteredHere
                                ? styles.previewLineCentered
                                : styles.previewLineFull,
                              {
                                color: previewInk,
                                fontSize: previewFontSize,
                                lineHeight: previewSafeLH,
                                marginTop: i === 0 ? 0 : previewOverlap,
                                letterSpacing: previewLetterSpacing,
                                textAlign: stanzaTextAlign,
                              },
                            ]}
                          >
                            {renderWordSpacedLine(
                              line,
                              previewFontSize,
                              previewWordSpacing,
                              previewLetterSpacing,
                            )}
                          </Text>
                        ))}
                      </View>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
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
                    if (!draft.autoFitWidth && draft.fontPx === BASE_PX) return;
                    Haptics.haptic.selection();
                    lastHapticPx.current = BASE_PX;
                    patchDraft({ fontPx: BASE_PX, autoFitWidth: false });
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
                          draft.autoFitWidth || draft.fontPx !== BASE_PX
                            ? sacredAccent
                            : subtleInk,
                      },
                    ]}
                  >
                    {draft.autoFitWidth
                      ? `${t.customizeAutoBadge} · ${liveAutoFitPx} px`
                      : `${draft.fontPx} px`}
                  </Text>
                </Pressable>
              </View>
              <View style={[styles.sliderControlRow, draft.autoFitWidth && { opacity: 0.62 }]}>
                <TouchableOpacity
                  style={[
                    styles.flankBtn,
                    { opacity: draft.autoFitWidth || canDecreaseFont ? 1 : 0.3 },
                  ]}
                  disabled={!draft.autoFitWidth && !canDecreaseFont}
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
                  value={draft.autoFitWidth ? liveAutoFitPx : draft.fontPx}
                  min={MIN_PX}
                  max={MAX_PX}
                  step={1}
                  onChange={(val) => {
                    const next = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(val)));
                    if (next !== lastHapticPx.current) {
                      lastHapticPx.current = next;
                      if (isIOS) Haptics.selectionAsync().catch(() => {});
                    }
                    patchDraft({ fontPx: next, autoFitWidth: false });
                  }}
                  scheme={scheme}
                  accentColor={sacredAccent}
                  trackMaxTint={trackMaxTint}
                  isIOS={isIOS}
                />
                <TouchableOpacity
                  style={[
                    styles.flankBtn,
                    { opacity: draft.autoFitWidth || canIncreaseFont ? 1 : 0.3 },
                  ]}
                  disabled={!draft.autoFitWidth && !canIncreaseFont}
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

            <View style={[styles.insetDivider, { backgroundColor: dividerColor }]} />

            {/* Auto-Fit Longest Line Row (uniform font size across every stanza with zero line breaks) */}
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: draft.autoFitWidth }}
              onPress={() => {
                Haptics.haptic.selection();
                patchDraft({ autoFitWidth: !draft.autoFitWidth });
              }}
              style={({ pressed }) => [
                styles.rowItem,
                pressed && { backgroundColor: pressedRowBg },
              ]}
            >
              <View style={styles.rowLeft}>
                <View style={styles.glyphIconWrap}>
                  <AppMenuIcon
                    ios="arrow.left.and.right"
                    android="fit-screen"
                    size={16}
                    containerSize={20}
                    weight="semibold"
                    color={sacredAccent}
                  />
                </View>
                <View style={styles.rowTextStack}>
                  <Text style={[styles.rowTitle, { color: theme.onSurface }]}>
                    {t.customizeAutoFitRow}
                  </Text>
                  <Text style={[styles.rowSub, { color: subtleInk }]} numberOfLines={2}>
                    {t.customizeAutoFitSub}
                  </Text>
                </View>
              </View>
              <Switch
                value={draft.autoFitWidth}
                onValueChange={(next) => {
                  Haptics.haptic.selection();
                  patchDraft({ autoFitWidth: next });
                }}
                trackColor={{ false: trackMaxTint, true: sacredSwitchOn }}
                thumbColor="#FFFFFF"
              />
            </Pressable>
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
                          {
                            color:
                              previewCenterBlock || draft.marginOffset !== 0
                                ? sacredAccent
                                : subtleInk,
                          },
                        ]}
                      >
                        {previewCenterBlock
                          ? `${t.customizeCenteredHint} · ${formatSignedPct(draft.marginOffset)}`
                          : formatSignedPct(draft.marginOffset)}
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

          {/* Visual Stanza Layout Card: 3 Mini-Diagram Cards (Centrado / Bloque / Himnario) + Números & Coro Segmented Pickers */}
          <View style={[styles.groupCard, { backgroundColor: cardBg, marginTop: 14 }]}>
            <View style={styles.layoutBlock}>
              <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                {t.customizeStanzaLayoutLabel}
              </Text>
              <View style={styles.layoutCardsRow}>
                {(
                  [
                    {
                      key: 'center' as const,
                      label: t.customizeLayoutCentered,
                      onPress: () => {
                        Haptics.haptic.selection();
                        patchDraft({
                          textAlign: 'center',
                          centerBlock: false,
                          verseNumberStyle: 'top',
                          chorusStyle: 'match',
                        });
                      },
                    },
                    {
                      key: 'block' as const,
                      label: t.customizeLayoutBlock,
                      onPress: () => {
                        Haptics.haptic.selection();
                        patchDraft({
                          customLayout: true,
                          textAlign: 'left',
                          centerBlock: true,
                          verseNumberStyle: 'top',
                          chorusStyle:
                            draft.chorusStyle === 'margin' ? 'center' : draft.chorusStyle,
                        });
                      },
                    },
                    {
                      key: 'hymnal' as const,
                      label: t.customizeLayoutHymnal,
                      onPress: () => {
                        Haptics.haptic.selection();
                        patchDraft({
                          customLayout: true,
                          textAlign: 'left',
                          centerBlock: true,
                          verseNumberStyle: 'margin',
                          chorusStyle: 'margin',
                        });
                      },
                    },
                  ] as const
                ).map((preset) => {
                  const selected = activeLayoutPreset === preset.key;
                  const barInk = selected ? sacredAccent : subtleInk;
                  const tileBg = selected
                    ? isDarkMode
                      ? 'rgba(253,249,242,0.11)'
                      : 'rgba(110,22,25,0.08)'
                    : isDarkMode
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(23,18,17,0.035)';
                  return (
                    <Pressable
                      key={preset.key}
                      onPress={preset.onPress}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={preset.label}
                      style={({ pressed }) => [
                        styles.layoutPresetCard,
                        {
                          backgroundColor: tileBg,
                          borderColor: selected ? sacredAccent : dividerColor,
                          borderWidth: selected ? 1.75 : StyleSheet.hairlineWidth,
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
                              <Text style={[styles.diagMiniNum, { color: sacredAccent }]}>C</Text>
                              <View style={styles.diagHymnalLines}>
                                <View style={[styles.diagLine, { width: '82%', backgroundColor: sacredAccent, opacity: 0.85 }]} />
                                <View style={[styles.diagLine, { width: '60%', backgroundColor: sacredAccent, opacity: 0.58 }]} />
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
                          styles.layoutPresetLabel,
                          { color: selected ? sacredAccent : theme.onSurface },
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

            <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

            {/* Verse Numbers Visual Diagram Cards: Arriba | Al lado */}
            <View style={styles.layoutBlock}>
              <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                {t.customizeVerseNumbersLabel}
              </Text>
              <View style={styles.layoutCardsRow}>
                {(
                  [
                    { key: 'top' as const, label: t.customizeNumbersTop },
                    { key: 'margin' as const, label: t.customizeNumbersMargin },
                  ] as const
                ).map((opt) => {
                  const selected = previewVerseNumStyle === opt.key;
                  const numInk = selected ? sacredAccent : theme.onSurface;
                  const lineInk = selected ? sacredAccent : subtleInk;
                  const tileBg = selected
                    ? isDarkMode
                      ? 'rgba(253,249,242,0.11)'
                      : 'rgba(110,22,25,0.08)'
                    : isDarkMode
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(23,18,17,0.035)';
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        Haptics.haptic.selection();
                        if (opt.key === 'margin') {
                          patchDraft({
                            customLayout: true,
                            textAlign: 'left',
                            centerBlock: true,
                            verseNumberStyle: 'margin',
                          });
                        } else {
                          patchDraft({
                            customLayout: true,
                            verseNumberStyle: 'top',
                          });
                        }
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={opt.label}
                      style={({ pressed }) => [
                        styles.layoutPresetCard,
                        {
                          backgroundColor: tileBg,
                          borderColor: selected ? sacredAccent : dividerColor,
                          borderWidth: selected ? 1.75 : StyleSheet.hairlineWidth,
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
                        adjustsFontSizeToFit
                        minimumFontScale={0.84}
                        style={[
                          styles.layoutPresetLabel,
                          { color: selected ? sacredAccent : theme.onSurface },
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

            <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

            {/* Chorus Visual Diagram Cards: Igual | Centrado | Al lado */}
            <View style={styles.layoutBlock}>
              <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                {t.customizeChorusStyleLabel}
              </Text>
              <View style={styles.layoutCardsRow}>
                {(
                  [
                    { key: 'match' as const, label: t.customizeChorusMatch },
                    { key: 'center' as const, label: t.customizeChorusCentered },
                    { key: 'margin' as const, label: t.customizeChorusMargin },
                  ] as const
                ).map((opt) => {
                  const selected = previewChorusStyle === opt.key;
                  const coroInk = selected ? sacredAccent : theme.onSurface;
                  const lineInk = selected ? sacredAccent : subtleInk;
                  const tileBg = selected
                    ? isDarkMode
                      ? 'rgba(253,249,242,0.11)'
                      : 'rgba(110,22,25,0.08)'
                    : isDarkMode
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(23,18,17,0.035)';
                  const matchIsCentered = previewAlign === 'center' && !previewCenterBlock;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        Haptics.haptic.selection();
                        if (opt.key === 'margin') {
                          patchDraft({
                            customLayout: true,
                            textAlign: 'left',
                            centerBlock: true,
                            chorusStyle: 'margin',
                          });
                        } else {
                          patchDraft({
                            customLayout: true,
                            chorusStyle: opt.key,
                          });
                        }
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={opt.label}
                      style={({ pressed }) => [
                        styles.layoutPresetCard,
                        {
                          backgroundColor: tileBg,
                          borderColor: selected ? sacredAccent : dividerColor,
                          borderWidth: selected ? 1.75 : StyleSheet.hairlineWidth,
                          opacity: pressed ? 0.78 : 1,
                        },
                      ]}
                    >
                      <View style={styles.subDiagram}>
                        {opt.key === 'match' ? (
                          <View style={matchIsCentered ? styles.diagNumTopWrap : styles.diagBlockSmall}>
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
                        adjustsFontSizeToFit
                        minimumFontScale={0.84}
                        style={[
                          styles.layoutPresetLabel,
                          { color: selected ? sacredAccent : theme.onSurface },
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

            <View style={[styles.fullDivider, { backgroundColor: dividerColor }]} />

            {/* Repeat Marks Visual Diagram Cards: /:/ | // | :: */}
            <View style={styles.layoutBlock}>
              <Text style={[styles.sliderEyebrow, { color: subtleInk }]}>
                {t.customizeRepeatMarksLabel}
              </Text>
              <View style={styles.layoutCardsRow}>
                {(
                  [
                    { key: 'slash-colon' as const, label: t.customizeRepeatSlashColon },
                    { key: 'slashes' as const, label: t.customizeRepeatSlashes },
                    { key: 'colons' as const, label: t.customizeRepeatColons },
                  ] as const
                ).map((opt) => {
                  const selected = draft.repeatMarkStyle === opt.key;
                  const sym = REPEAT_MARK_SYMBOLS[opt.key];
                  const symInk = selected ? sacredAccent : theme.onSurface;
                  const lineInk = selected ? sacredAccent : subtleInk;
                  const tileBg = selected
                    ? isDarkMode
                      ? 'rgba(253,249,242,0.11)'
                      : 'rgba(110,22,25,0.08)'
                    : isDarkMode
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(23,18,17,0.035)';
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        Haptics.haptic.selection();
                        patchDraft({ repeatMarkStyle: opt.key });
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${opt.label} ${sym}`}
                      style={({ pressed }) => [
                        styles.layoutPresetCard,
                        {
                          backgroundColor: tileBg,
                          borderColor: selected ? sacredAccent : dividerColor,
                          borderWidth: selected ? 1.75 : StyleSheet.hairlineWidth,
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
                        adjustsFontSizeToFit
                        minimumFontScale={0.84}
                        style={[
                          styles.layoutPresetLabel,
                          { color: selected ? sacredAccent : theme.onSurface },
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
    height: 196,
    overflow: 'hidden',
    position: 'relative',
  },
  previewScroll: {
    flex: 1,
    width: '100%',
  },
  previewScrollContent: {
    paddingTop: 6,
    paddingBottom: 42,
    alignItems: 'center',
  },
  previewTitle: {
    textAlign: 'center',
    marginBottom: 4,
    width: '100%',
  },
  previewTitleHymnal: {
    textAlign: 'center',
    marginBottom: 8,
  },
  previewTitleInlineNum: {
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  previewLyricsColumnFull: {
    width: '100%',
  },
  previewLyricsColumnCentered: {
    alignSelf: 'center',
    alignItems: 'stretch',
    maxWidth: '100%',
  },
  previewStanzaBlockFull: {
    alignSelf: 'stretch',
    alignItems: 'center',
    overflow: 'visible',
  },
  previewStanzaBlockCentered: {
    alignItems: 'stretch',
    maxWidth: '100%',
    overflow: 'visible',
  },
  previewStanzaGap: {
    marginBottom: 14,
  },
  previewVerseNum: {
    ...fonts.sansBold,
    fontSize: 11.5,
    textAlign: 'center',
    alignSelf: 'center',
    marginBottom: 5,
    opacity: 0.78,
    fontVariant: ['tabular-nums'],
  },
  previewCoroLabel: {
    letterSpacing: 1.8,
    paddingLeft: 1.8,
    opacity: 1,
  },
  previewLinesWrap: {
    alignSelf: 'stretch',
    alignItems: 'center',
    overflow: 'visible',
  },
  previewLinesWrapCentered: {
    maxWidth: '100%',
    alignItems: 'flex-start',
    overflow: 'visible',
  },
  previewLineFull: {
    maxWidth: '100%',
  },
  previewLineCentered: {
    maxWidth: '100%',
  },
  previewFadeBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 36,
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
  glyphIconWrap: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextStack: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    ...fonts.sansRegular,
    fontSize: 16.5,
    letterSpacing: -0.2,
  },
  rowSub: {
    ...fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 16,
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
  // Printed-Hymnal Hanging Margin Preview Styles
  previewStanzaBlockCenterAxis: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  previewMarginRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    maxWidth: '100%',
  },
  previewMarginGutter: {
    ...fonts.sansBold,
    width: 22,
    marginRight: 8,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
  previewMarginGutterWide: {
    width: 48,
  },
  previewMarginGutterCoro: {
    ...fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  previewMarginLines: {
    flexShrink: 1,
    alignItems: 'flex-start',
  },
  previewLineMargin: {
    flexShrink: 1,
  },
  // Visual 3-Style Stanza Layout Cards & Segmented Pickers
  layoutBlock: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 10,
  },
  layoutCardsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  layoutPresetCard: {
    flex: 1,
    borderRadius: 15,
    borderCurve: 'continuous',
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 7,
  },
  layoutDiagram: {
    width: 58,
    height: 36,
    justifyContent: 'center',
  },
  diagCenter: {
    alignItems: 'center',
    gap: 4,
  },
  diagBlock: {
    alignItems: 'flex-start',
    paddingHorizontal: 5,
    gap: 4,
  },
  diagHymnal: {
    gap: 5,
  },
  diagHymnalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
  },
  diagMiniNum: {
    ...fonts.sansBold,
    fontSize: 8.5,
    lineHeight: 10,
    width: 9,
    textAlign: 'right',
  },
  diagHymnalLines: {
    flex: 1,
    gap: 3,
    paddingTop: 1.5,
  },
  diagNumDot: {
    width: 10,
    height: 2.5,
    borderRadius: 2,
    opacity: 0.75,
  },
  diagLine: {
    height: 2.5,
    borderRadius: 2,
  },
  layoutPresetLabel: {
    ...fonts.sansMedium,
    fontSize: 12.5,
    letterSpacing: -0.15,
    textAlign: 'center',
  },
  subDiagram: {
    width: 62,
    height: 30,
    justifyContent: 'center',
  },
  diagNumTopWrap: {
    alignItems: 'center',
    gap: 3.5,
  },
  diagBlockSmall: {
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    gap: 3.5,
  },
  diagNumSideWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  diagSideLines: {
    flex: 1,
    gap: 4,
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
    fontSize: 7.5,
    lineHeight: 9,
    letterSpacing: 0.6,
  },
  diagRepeatWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    width: '100%',
  },
  diagRepeatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    width: '100%',
  },
  diagRepeatSym: {
    ...fonts.sansBold,
    fontSize: 10.5,
    lineHeight: 12,
    letterSpacing: -0.3,
  },
  diagRepeatBar: {
    flex: 1,
    minWidth: 14,
  },
});
