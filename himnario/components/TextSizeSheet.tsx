/**
 * TextSizeSheet — Compact unified iOS 26/27 Liquid Glass floating popover anchored
 * directly above the bottom reader bar (`AA TEXTO | CLARO`), maximizing live lyrics visibility.
 *
 * Shows all three reading controls in one clean card without tab switching, each
 * paired with its best-fit native/tactile interaction and a single `Restablecer` word:
 * - Tamaño (`12–64 px`): Continuous native iOS 26/27 SwiftUI Liquid Glass Slider
 *   (refractive glass circle thumb on touch) flanked by `textformat.size` icons
 * - Interlineado (`0.85×–2.60×`): Recessed Deargrain-style horizontal-locked `DialRuler`
 * - Brillo (`8%–100%`): Apple Control Center–style vertical `BrightnessPillBar` on the right
 */
import SheetGrabber from './SheetGrabber';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Slider from '@react-native-community/slider';
import * as Haptics from '../utils/haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DEFAULT_LINE_HEIGHT_MULTIPLIER,
  DEFAULT_READER_CHORUS_STYLE,
  DEFAULT_READER_FONT_STYLE,
  DEFAULT_READER_LETTER_SPACING,
  DEFAULT_READER_MARGIN_OFFSET,
  DEFAULT_READER_REPEAT_MARK_STYLE,
  DEFAULT_READER_TEXT_ALIGN,
  DEFAULT_READER_VERSE_NUMBER_STYLE,
  DEFAULT_READER_WORD_SPACING,
  MAX_LINE_HEIGHT_MULTIPLIER,
  MAX_READER_MARGIN_OFFSET,
  MIN_LINE_HEIGHT_MULTIPLIER,
  MIN_READER_MARGIN_OFFSET,
  type ReaderFontStyle,
  useTheme,
} from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import { getReaderFontDisplayName, getReaderFonts } from '../theme/fonts';
import { REPEAT_MARK_SYMBOLS, type ReaderRepeatMarkStyle } from '../utils/repeatMarks';
import AppMenuIcon from './AppMenuIcon';
import BrightnessPillBar from './BrightnessPillBar';
import DialRuler from './DialRuler';
import GlassSurface from './GlassSurface';
import GlassCloseButton from './GlassCloseButton';
import { getExpoSwiftUI } from '../utils/expoSwiftUI';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import {
  SHEET_OPEN_SPRING,
  buildSheetPanGesture,
  dismissSheetFromJS,
} from '../utils/useSheetBackdropGesture';
import {
  hasSanctuaryBrightnessOverride,
  readCurrentBrightness,
  restoreSanctuaryBrightness,
  setSanctuaryBrightness,
} from '../utils/sanctuaryBrightness';

const BASE_PX = 22;
const MIN_PX = 12;
const MAX_PX = 64;

interface LiquidGlassSliderProps {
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

/**
 * Native iOS 26/27 SwiftUI Slider — omits `step` on iOS so dragging stays silky
 * continuous and triggers Apple's native Liquid Glass magnifying circle thumb on touch.
 */
export function LiquidGlassSlider({
  value,
  min,
  max,
  step,
  onChange,
  scheme,
  accentColor,
  trackMaxTint,
  isIOS,
}: LiquidGlassSliderProps) {
  const swiftUI = isIOS ? getExpoSwiftUI() : null;
  if (swiftUI) {
    const { Host, Slider: SwiftSlider } = swiftUI.ui;
    const { tint } = swiftUI.modifiers;
    return (
      <Host
        style={styles.nativeSliderHost}
        colorScheme={scheme}
        seedColor={accentColor}
      >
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

export interface TextSizeSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Optional handler opening the full CustomizeReadingSheet studio directly from the reader. */
  onOpenCustomize?: () => void;
  /** When set (iOS transformed sideways hymn mode), rotates the floating popover to match the reader. */
  landscapeSide?: 'right' | 'left' | null;
}

export default function TextSizeSheet({
  visible,
  onClose,
  onOpenCustomize,
  landscapeSide = null,
}: TextSizeSheetProps) {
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
    readerWordSpacing,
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
    resetReaderTypography,
  } = useTheme();
  const { t } = useLanguage();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';

  // Always sit directly above the primary bottom reader bar (never pushed up by MiniPlayer)
  // so users keep maximum live lyrics space while switching fonts or resizing text.
  const iosPillBottom = Math.max(insets.bottom, 22);
  const iosPopoverBottom = iosPillBottom + 54 + 6;

  const currentPx = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(BASE_PX * fontSizeMultiplier)));
  const [draftPx, setDraftPx] = useState<string | null>(null);
  const inputText = draftPx ?? String(currentPx);
  const lastHapticPx = useRef(currentPx);
  const lastHapticLeading = useRef(Math.round(lineHeightMultiplier * 20));
  const lastHapticMargin = useRef(readerMarginOffset);
  const lastHapticBrightnessDecade = useRef<number | null>(null);
  const [brightnessPct, setBrightnessPct] = useState<number | null>(null);
  const [brightnessOverridden, setBrightnessOverridden] = useState(() =>
    hasSanctuaryBrightnessOverride(),
  );

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void readCurrentBrightness().then((val) => {
      if (!active || val === null) return;
      const pct = Math.min(100, Math.max(8, Math.round(val * 100)));
      setBrightnessPct(pct);
      lastHapticBrightnessDecade.current = Math.floor(pct / 10);
      setBrightnessOverridden(hasSanctuaryBrightnessOverride());
    });
    return () => {
      active = false;
    };
  }, [visible]);

  const applyPx = useCallback(
    (px: number, withHaptic = true) => {
      const clamped = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(px)));
      if (withHaptic && clamped !== lastHapticPx.current) {
        lastHapticPx.current = clamped;
        if (isIOS) {
          Haptics.selectionAsync().catch(() => {});
        }
      }
      if (readerAutoFitWidth) {
        setReaderAutoFitWidth(false);
      }
      setFontSizeMultiplier(clamped / BASE_PX);
    },
    [isIOS, readerAutoFitWidth, setFontSizeMultiplier, setReaderAutoFitWidth],
  );

  const applyLeading = useCallback(
    (nextVal: number, withHaptic = true) => {
      const rounded = Math.round(nextVal * 20) / 20;
      const clamped = Math.min(
        MAX_LINE_HEIGHT_MULTIPLIER,
        Math.max(MIN_LINE_HEIGHT_MULTIPLIER, rounded),
      );
      const tick = Math.round(clamped * 20);
      if (withHaptic && tick !== lastHapticLeading.current) {
        lastHapticLeading.current = tick;
        if (isIOS) {
          Haptics.selectionAsync().catch(() => {});
        }
      }
      setLineHeightMultiplier(clamped);
    },
    [isIOS, setLineHeightMultiplier],
  );

  const applyMargin = useCallback(
    (nextVal: number, withHaptic = true) => {
      const clamped = Math.min(
        MAX_READER_MARGIN_OFFSET,
        Math.max(MIN_READER_MARGIN_OFFSET, Math.round(nextVal)),
      );
      if (withHaptic && clamped !== lastHapticMargin.current) {
        lastHapticMargin.current = clamped;
        if (isIOS) {
          Haptics.selectionAsync().catch(() => {});
        }
      }
      if (!readerCustomLayout) {
        setReaderCustomLayout(true);
      }
      setReaderMarginOffset(clamped);
    },
    [isIOS, readerCustomLayout, setReaderCustomLayout, setReaderMarginOffset],
  );

  const applyBrightness = useCallback(
    (val: number, withHaptic = true) => {
      const next = Math.min(100, Math.max(8, Math.round(val)));
      if (withHaptic && isIOS) {
        const decade = Math.floor(next / 10);
        if (decade !== lastHapticBrightnessDecade.current) {
          lastHapticBrightnessDecade.current = decade;
          Haptics.selectionAsync().catch(() => {});
        }
      }
      setBrightnessPct(next);
      setBrightnessOverridden(true);
      void setSanctuaryBrightness(next / 100);
    },
    [isIOS],
  );

  const draftPxRef = useRef<string | null>(null);
  draftPxRef.current = draftPx;

  const commitDraftPx = useCallback(() => {
    const raw = draftPxRef.current;
    if (raw === null) return;
    setDraftPx(null);
    const parsed = parseInt(raw, 10);
    if (Number.isFinite(parsed)) {
      applyPx(parsed, false);
    }
  }, [applyPx]);

  const handleInputCommit = () => {
    const parsed = parseInt(inputText, 10);
    setDraftPx(null);
    if (Number.isFinite(parsed)) {
      applyPx(parsed, true);
    }
  };

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isRotatedLandscape = isIOS && (landscapeSide === 'right' || landscapeSide === 'left');
  const isNativeLandscapePhone = windowWidth > windowHeight && windowHeight < 520;
  const isCompactLandscape = isRotatedLandscape || isNativeLandscapePhone;
  const sheetRotation: 0 | 90 | -90 = isRotatedLandscape
    ? landscapeSide === 'left'
      ? -90
      : 90
    : 0;
  const landscapeSideInset = isRotatedLandscape
    ? Math.max(insets.top, insets.bottom, 22)
    : Math.max(insets.left, insets.right, 16);
  const [popoverHeight, setPopoverHeight] = useState(0);
  const [isClosing, setIsClosing] = useState(false);
  const closingRef = useRef(false);
  const pendingCustomizeRef = useRef(false);
  const customizeFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effectivePopoverBottom = isRotatedLandscape
    ? 10
    : isNativeLandscapePhone
      ? Math.max(insets.bottom, 8)
      : iosPopoverBottom;
  const travel = popoverHeight > 0
    ? Math.max(220, Math.round(popoverHeight + (isIOS ? effectivePopoverBottom + 16 : 24)))
    : isCompactLandscape
      ? Math.max(240, Math.round(Math.min(windowWidth, windowHeight) * 0.65))
      : Math.max(320, Math.round(windowHeight * 0.44));
  const progress = useSharedValue(1);
  const dragOrigin = useSharedValue(0);

  const triggerPendingCustomize = useCallback(() => {
    if (!pendingCustomizeRef.current) return;
    pendingCustomizeRef.current = false;
    if (customizeFallbackTimerRef.current) {
      clearTimeout(customizeFallbackTimerRef.current);
      customizeFallbackTimerRef.current = null;
    }
    onOpenCustomize?.();
  }, [onOpenCustomize]);

  const markClosing = useCallback(() => {
    commitDraftPx();
    Keyboard.dismiss();
    closingRef.current = true;
    setIsClosing(true);
  }, [commitDraftPx]);

  const finishClose = useCallback(() => {
    closingRef.current = false;
    setIsClosing(false);
    onClose();
    if (pendingCustomizeRef.current && !isIOS) {
      if (customizeFallbackTimerRef.current) clearTimeout(customizeFallbackTimerRef.current);
      customizeFallbackTimerRef.current = setTimeout(() => {
        triggerPendingCustomize();
      }, 160);
    }
  }, [isIOS, onClose, triggerPendingCustomize]);

  const animateClose = useCallback(() => {
    if (closingRef.current) return;
    markClosing();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dismissSheetFromJS(progress, finishClose, { travel, reduceMotion });
  }, [finishClose, markClosing, progress, reduceMotion, travel]);

  useEffect(() => {
    if (visible) {
      closingRef.current = false;
      setIsClosing(false);
      pendingCustomizeRef.current = false;
      if (customizeFallbackTimerRef.current) {
        clearTimeout(customizeFallbackTimerRef.current);
        customizeFallbackTimerRef.current = null;
      }
      progress.set(1);
      progress.set(reduceMotion ? 0 : withSpring(0, SHEET_OPEN_SPRING));
    } else {
      closingRef.current = false;
      setIsClosing(false);
      progress.set(1);
    }
    return () => cancelAnimation(progress);
  }, [progress, reduceMotion, visible]);

  useEffect(() => {
    return () => {
      if (customizeFallbackTimerRef.current) {
        clearTimeout(customizeFallbackTimerRef.current);
      }
    };
  }, []);

  const backdropPan = useMemo(
    () =>
      buildSheetPanGesture({
        progress,
        dragOrigin,
        travel,
        onCommitDismiss: markClosing,
        onFinishDismiss: finishClose,
        collapseRatio: 0.42,
        enabled: !isClosing,
        reduceMotion,
        rotation: sheetRotation,
      }),
    [dragOrigin, finishClose, isClosing, markClosing, progress, reduceMotion, sheetRotation, travel],
  );

  const headerPan = useMemo(
    () =>
      buildSheetPanGesture({
        progress,
        dragOrigin,
        travel,
        onCommitDismiss: markClosing,
        onFinishDismiss: finishClose,
        collapseRatio: 0.42,
        enabled: !isClosing,
        reduceMotion,
        rotation: sheetRotation,
      }),
    [dragOrigin, finishClose, isClosing, markClosing, progress, reduceMotion, sheetRotation, travel],
  );

  const grabberPan = useMemo(
    () =>
      buildSheetPanGesture({
        progress,
        dragOrigin,
        travel,
        onCommitDismiss: markClosing,
        onFinishDismiss: finishClose,
        collapseRatio: 0.42,
        enabled: !isClosing,
        reduceMotion,
        rotation: sheetRotation,
      }),
    [dragOrigin, finishClose, isClosing, markClosing, progress, reduceMotion, sheetRotation, travel],
  );

  // Downward-only swipe anywhere in the middle/left body (font tiles, Tamaño, Interlineado)
  // while immediately yielding horizontal drags to the slider & DialRuler.
  const bodyPan = useMemo(() => {
    const pan = buildSheetPanGesture({
      progress,
      dragOrigin,
      travel,
      onCommitDismiss: markClosing,
      onFinishDismiss: finishClose,
      collapseRatio: 0.42,
      enabled: !isClosing,
      reduceMotion,
      rotation: sheetRotation,
    });
    if (sheetRotation === 90) {
      return pan.activeOffsetX(-10).failOffsetY([-14, 14]);
    }
    if (sheetRotation === -90) {
      return pan.activeOffsetX(10).failOffsetY([-14, 14]);
    }
    return pan.activeOffsetY(10).failOffsetX([-14, 14]);
  }, [dragOrigin, finishClose, isClosing, markClosing, progress, reduceMotion, sheetRotation, travel]);

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, 1 - progress.value)),
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: progress.value * travel }],
  }));

  const showBrightness = brightnessPct !== null;
  const isDefaultSize = currentPx === BASE_PX;
  const isDefaultLeading =
    Math.abs(lineHeightMultiplier - DEFAULT_LINE_HEIGHT_MULTIPLIER) < 0.01;
  const isDefaultFont = readerFontStyle === DEFAULT_READER_FONT_STYLE;
  const hasCustomAccessibility =
    readerBoldText ||
    readerAutoFitWidth ||
    readerRepeatMarkStyle !== DEFAULT_READER_REPEAT_MARK_STYLE ||
    (readerCustomLayout &&
      (readerLetterSpacing !== DEFAULT_READER_LETTER_SPACING ||
        readerWordSpacing !== DEFAULT_READER_WORD_SPACING ||
        readerMarginOffset !== DEFAULT_READER_MARGIN_OFFSET ||
        readerTextAlign !== DEFAULT_READER_TEXT_ALIGN ||
        readerCenterBlock ||
        readerVerseNumberStyle !== DEFAULT_READER_VERSE_NUMBER_STYLE ||
        readerChorusStyle !== DEFAULT_READER_CHORUS_STYLE));
  const fontOptions: { id: ReaderFontStyle; label: string }[] = [
    { id: 'serif', label: t.readerFontClassic },
    { id: 'palatino', label: getReaderFontDisplayName('palatino', t) },
    { id: 'rounded', label: t.readerFontRounded },
  ];
  const landscapeFontRows: { id: ReaderFontStyle; label: string }[][] = [
    [
      { id: 'serif', label: t.readerFontClassic },
      { id: 'palatino', label: getReaderFontDisplayName('palatino', t) },
      { id: 'georgia', label: getReaderFontDisplayName('georgia', t) },
    ],
    [
      { id: 'rounded', label: t.readerFontRounded },
      { id: 'sans', label: t.readerFontModern },
      { id: 'charter', label: getReaderFontDisplayName('charter', t) },
    ],
  ];
  const visibleFontIds = isCompactLandscape
    ? landscapeFontRows.flat().map((opt) => opt.id)
    : fontOptions.map((opt) => opt.id);
  const isExtraFontActive = !visibleFontIds.includes(readerFontStyle);
  const activeFontName = getReaderFontDisplayName(readerFontStyle, t);
  const hasAnyOverride =
    !isDefaultSize || !isDefaultLeading || !isDefaultFont || hasCustomAccessibility || brightnessOverridden;
  const canDecreaseLeading = lineHeightMultiplier > MIN_LINE_HEIGHT_MULTIPLIER + 0.005;
  const canIncreaseLeading = lineHeightMultiplier < MAX_LINE_HEIGHT_MULTIPLIER - 0.005;

  const activeLayoutPreset: 'center' | 'block' | 'hymnal' =
    readerCustomLayout &&
    readerTextAlign === 'left' &&
    readerCenterBlock &&
    readerVerseNumberStyle === 'margin' &&
    readerChorusStyle === 'margin'
      ? 'hymnal'
      : readerCustomLayout && readerTextAlign === 'left' && readerCenterBlock
        ? 'block'
        : 'center';

  const handleSelectLayoutPreset = useCallback(
    (preset: 'center' | 'block' | 'hymnal') => {
      Haptics.haptic.selection();
      if (preset === 'center') {
        setReaderTextAlign('center');
        setReaderCenterBlock(false);
        setReaderVerseNumberStyle('top');
        setReaderChorusStyle('match');
      } else if (preset === 'block') {
        setReaderCustomLayout(true);
        setReaderTextAlign('left');
        setReaderCenterBlock(true);
        setReaderVerseNumberStyle('top');
        if (readerChorusStyle === 'margin') {
          setReaderChorusStyle('center');
        }
      } else {
        setReaderCustomLayout(true);
        setReaderTextAlign('left');
        setReaderCenterBlock(true);
        setReaderVerseNumberStyle('margin');
        setReaderChorusStyle('margin');
      }
    },
    [
      readerChorusStyle,
      setReaderCenterBlock,
      setReaderChorusStyle,
      setReaderCustomLayout,
      setReaderTextAlign,
      setReaderVerseNumberStyle,
    ],
  );

  const handleCycleRepeatMark = useCallback(() => {
    Haptics.haptic.selection();
    const order: ReaderRepeatMarkStyle[] = ['slash-colon', 'slashes', 'colons'];
    const idx = order.indexOf(readerRepeatMarkStyle);
    const next = order[(idx + 1) % order.length];
    setReaderRepeatMarkStyle(next);
  }, [readerRepeatMarkStyle, setReaderRepeatMarkStyle]);

  const handleResetAll = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDraftPx(null);
    lastHapticMargin.current = DEFAULT_READER_MARGIN_OFFSET;
    resetReaderTypography();
    if (brightnessOverridden) {
      setBrightnessOverridden(false);
      void restoreSanctuaryBrightness().then((restored) => {
        if (typeof restored === 'number') {
          const pct = Math.min(100, Math.max(8, Math.round(restored * 100)));
          setBrightnessPct(pct);
          lastHapticBrightnessDecade.current = Math.floor(pct / 10);
        }
      });
    }
  }, [brightnessOverridden, resetReaderTypography]);

  const scheme = isDarkMode ? 'dark' : 'light';
  const accentColor = isDarkMode ? '#FDF9F2' : theme.primary;
  const accentInk = isDarkMode ? '#141112' : '#FFFFFF';
  const tickColor = isDarkMode ? 'rgba(255,255,255,0.90)' : 'rgba(28,24,22,0.82)';
  const trackBg = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(28,24,22,0.06)';
  const trackBorder = isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(28,24,22,0.09)';
  const iconMuted = isDarkMode ? 'rgba(255,255,255,0.62)' : 'rgba(28,24,22,0.52)';
  const labelMuted = isDarkMode ? 'rgba(255,255,255,0.72)' : 'rgba(28,24,22,0.68)';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(28,24,22,0.08)';
  const trackMaxTint = isDarkMode
    ? 'rgba(255,255,255,0.22)'
    : theme.surfaceVariants.containerHighest;

  const handleSizeSliderChange = useCallback(
    (val: number) => applyPx(val, true),
    [applyPx],
  );
  const handleMarginSliderChange = useCallback(
    (val: number) => applyMargin(val, true),
    [applyMargin],
  );
  // DialRuler and BrightnessPillBar handle their own velocity/decade haptics
  const handleLeadingRulerChange = useCallback(
    (val: number) => applyLeading(val, false),
    [applyLeading],
  );
  const handleBrightnessBarChange = useCallback(
    (val: number) => applyBrightness(val, false),
    [applyBrightness],
  );

  const renderFontTile = (opt: { id: ReaderFontStyle; label: string }) => {
    const active = readerFontStyle === opt.id;
    const sampleFont = getReaderFonts(opt.id, readerBoldText).sample;
    return (
      <Pressable
        key={opt.id}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={opt.label}
        onPress={() => {
          if (readerFontStyle === opt.id) return;
          Haptics.haptic.selection();
          setReaderFontStyle(opt.id);
        }}
        style={({ pressed }) => [
          styles.fontTile,
          isCompactLandscape && styles.fontTileLandscape,
          {
            backgroundColor: active
              ? isDarkMode
                ? 'rgba(255,255,255,0.13)'
                : 'rgba(110,22,25,0.08)'
              : trackBg,
            borderColor: active ? accentColor : trackBorder,
            borderWidth: active ? 2 : StyleSheet.hairlineWidth,
            opacity: pressed ? 0.78 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.fontTileSample,
            isCompactLandscape && styles.fontTileSampleLandscape,
            sampleFont,
            { color: active ? accentColor : theme.onSurface },
          ]}
          numberOfLines={1}
        >
          Aa
        </Text>
        <Text
          style={[
            styles.fontTileLabel,
            isCompactLandscape && styles.fontTileLabelLandscape,
            { color: active ? theme.onSurface : labelMuted },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
        >
          {opt.label}
        </Text>
      </Pressable>
    );
  };

  const fontTilesNode = isCompactLandscape ? (
    <View style={styles.landscapeFontGrid}>
      {landscapeFontRows.map((row, idx) => (
        <View key={idx} style={styles.landscapeFontRow}>
          {row.map(renderFontTile)}
        </View>
      ))}
    </View>
  ) : (
    <View style={styles.fontTilesRow}>
      {fontOptions.map(renderFontTile)}
    </View>
  );

  const repeatMarkActive = readerRepeatMarkStyle !== DEFAULT_READER_REPEAT_MARK_STYLE;
  const landscapeQuickControlsNode = (
    <View style={styles.landscapeQuickRow}>
      {/* Bold Text toggle (`B`) */}
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: readerBoldText }}
        accessibilityLabel={t.customizeBoldTextRow}
        onPress={() => {
          Haptics.haptic.selection();
          setReaderBoldText(!readerBoldText);
        }}
        style={({ pressed }) => [
          styles.landscapeQuickChip,
          styles.landscapeBoldChip,
          {
            backgroundColor: readerBoldText ? accentColor : trackBg,
            borderColor: readerBoldText ? accentColor : trackBorder,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.landscapeBoldGlyph,
            { color: readerBoldText ? accentInk : theme.onSurface },
          ]}
        >
          B
        </Text>
      </Pressable>

      {/* Stanza Layout 3-way segmented control: Centrado | Bloque | Himnario */}
      <View
        style={[
          styles.landscapeSegmentTrack,
          { backgroundColor: trackBg, borderColor: trackBorder },
        ]}
      >
        {(
          [
            {
              key: 'center' as const,
              ios: 'text.aligncenter' as const,
              android: 'format-align-center' as const,
              label: t.customizeLayoutCentered,
            },
            {
              key: 'block' as const,
              ios: 'text.alignleft' as const,
              android: 'format-align-left' as const,
              label: t.customizeLayoutBlock,
            },
            {
              key: 'hymnal' as const,
              ios: 'list.number' as const,
              android: 'format-list-numbered' as const,
              label: t.customizeLayoutHymnal,
            },
          ] as const
        ).map((seg) => {
          const selected = activeLayoutPreset === seg.key;
          return (
            <Pressable
              key={seg.key}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={seg.label}
              onPress={() => handleSelectLayoutPreset(seg.key)}
              style={({ pressed }) => [
                styles.landscapeSegmentBtn,
                selected && { backgroundColor: accentColor },
                pressed && !selected && { opacity: 0.65 },
              ]}
            >
              <AppMenuIcon
                ios={seg.ios}
                android={seg.android}
                size={14}
                containerSize={16}
                weight={selected ? 'bold' : 'medium'}
                color={selected ? accentInk : theme.onSurface}
              />
            </Pressable>
          );
        })}
      </View>

      {/* Repeat Marks quick-cycle chip (`/:/` -> `//` -> `::`) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t.customizeRepeatMarksLabel}: ${REPEAT_MARK_SYMBOLS[readerRepeatMarkStyle]}`}
        onPress={handleCycleRepeatMark}
        style={({ pressed }) => [
          styles.landscapeQuickChip,
          styles.landscapeRepeatChip,
          {
            backgroundColor: repeatMarkActive
              ? isDarkMode
                ? 'rgba(255,255,255,0.14)'
                : 'rgba(110,22,25,0.10)'
              : trackBg,
            borderColor: repeatMarkActive ? accentColor : trackBorder,
            borderWidth: repeatMarkActive ? 1.5 : StyleSheet.hairlineWidth,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.landscapeRepeatText,
            { color: repeatMarkActive ? accentColor : theme.onSurface },
          ]}
          numberOfLines={1}
        >
          {REPEAT_MARK_SYMBOLS[readerRepeatMarkStyle]}
        </Text>
      </Pressable>
    </View>
  );

  const customizeMoreBtnNode = onOpenCustomize ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.customizeMoreButton}
      onPress={() => {
        if (closingRef.current) return;
        Haptics.haptic.tap();
        commitDraftPx();
        Keyboard.dismiss();
        pendingCustomizeRef.current = true;
        closingRef.current = true;
        setIsClosing(true);
        // Safety fallback in case iOS/Android doesn't deliver onDismiss
        if (customizeFallbackTimerRef.current) clearTimeout(customizeFallbackTimerRef.current);
        customizeFallbackTimerRef.current = setTimeout(() => {
          triggerPendingCustomize();
        }, isIOS ? 260 : 140);
        onClose();
      }}
      style={({ pressed }) => [
        styles.customizeMoreBtn,
        isCompactLandscape && styles.customizeMoreBtnLandscape,
        {
          backgroundColor: trackBg,
          borderColor: isExtraFontActive ? accentColor : trackBorder,
          opacity: pressed ? 0.72 : 1,
        },
      ]}
    >
      <AppMenuIcon
        ios="slider.horizontal.3"
        android="tune"
        size={15}
        containerSize={18}
        weight="semibold"
        color={accentColor}
      />
      <Text style={[styles.customizeMoreText, { color: theme.onSurface }]} numberOfLines={1}>
        {isExtraFontActive
          ? `${t.customizeMoreButton} · ${activeFontName}`
          : t.customizeMoreButton}
      </Text>
    </Pressable>
  ) : null;

  const effectiveMarginPct = readerCustomLayout ? readerMarginOffset : 0;
  const isDefaultMargin = effectiveMarginPct === 0;
  const canDecreaseMargin = effectiveMarginPct > MIN_READER_MARGIN_OFFSET;
  const canIncreaseMargin = effectiveMarginPct < MAX_READER_MARGIN_OFFSET;
  const marginsRowLabel =
    t.customizeMarginsLabel.charAt(0).toUpperCase() +
    t.customizeMarginsLabel.slice(1).toLowerCase();
  const marginValueLabel =
    effectiveMarginPct > 0 ? `+${effectiveMarginPct}%` : `${effectiveMarginPct}%`;

  const slidersStackNode = (
    <>
      {/* 1. Font Size (`Tamaño`) */}
      <View style={[styles.rowBlock, isCompactLandscape && styles.rowBlockLandscape]}>
        <View style={[styles.rowHeader, isCompactLandscape && styles.rowHeaderLandscape]}>
          <Text style={[styles.rowLabel, { color: labelMuted }]} numberOfLines={1}>
            {t.textTabSize}
          </Text>
          <View style={styles.pxInlineWrap}>
            <Pressable
              onPress={() => {
                Haptics.haptic.selection();
                setReaderAutoFitWidth(!readerAutoFitWidth);
              }}
              hitSlop={6}
              accessibilityRole="switch"
              accessibilityState={{ checked: readerAutoFitWidth }}
              accessibilityLabel={t.customizeAutoFitRow}
              style={({ pressed }) => [
                styles.autoChip,
                {
                  backgroundColor: readerAutoFitWidth ? accentColor : trackBg,
                  borderColor: readerAutoFitWidth ? accentColor : trackBorder,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.autoChipText,
                  { color: readerAutoFitWidth ? accentInk : labelMuted },
                ]}
                numberOfLines={1}
              >
                {t.customizeAutoBadge}
              </Text>
            </Pressable>
            {!readerAutoFitWidth ? (
              <>
                <TextInput
                  value={inputText}
                  onChangeText={setDraftPx}
                  onFocus={() => setDraftPx(String(currentPx))}
                  onBlur={handleInputCommit}
                  onSubmitEditing={handleInputCommit}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  maxLength={2}
                  selectTextOnFocus
                  style={[styles.rowValueInput, { color: theme.onSurface }]}
                  accessibilityLabel={t.textSizeTitle}
                />
                <Text style={[styles.rowValueUnit, { color: labelMuted }]}>px</Text>
              </>
            ) : null}
          </View>
        </View>

        <View style={[styles.sliderRow, isCompactLandscape && styles.sliderRowLandscape]}>
          <TouchableOpacity
            style={[styles.flankBtn, { opacity: currentPx <= MIN_PX ? 0.3 : 1 }]}
            disabled={currentPx <= MIN_PX}
            activeOpacity={0.6}
            hitSlop={8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              applyPx(currentPx - 1, false);
            }}
            accessibilityRole="button"
            accessibilityLabel={t.textSizeDecrease}
          >
            <AppMenuIcon
              ios="textformat.size.smaller"
              android="remove"
              color={iconMuted}
              size={15}
              containerSize={17}
              weight="semibold"
            />
          </TouchableOpacity>

          <LiquidGlassSlider
            value={currentPx}
            min={MIN_PX}
            max={MAX_PX}
            step={1}
            onChange={handleSizeSliderChange}
            scheme={scheme}
            accentColor={accentColor}
            trackMaxTint={trackMaxTint}
            isIOS={isIOS}
          />

          <TouchableOpacity
            style={[styles.flankBtn, { opacity: currentPx >= MAX_PX ? 0.3 : 1 }]}
            disabled={currentPx >= MAX_PX}
            activeOpacity={0.6}
            hitSlop={8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              applyPx(currentPx + 1, false);
            }}
            accessibilityRole="button"
            accessibilityLabel={t.textSizeIncrease}
          >
            <AppMenuIcon
              ios="textformat.size.larger"
              android="add"
              color={accentColor}
              size={17}
              containerSize={19}
              weight="semibold"
            />
          </TouchableOpacity>
        </View>
      </View>

      {isCompactLandscape ? (
        <>
          <View style={[styles.divider, { backgroundColor: dividerColor }]} />

          {/* 1b. Side Margins (`Márgenes`, landscape quick control filling middle column cleanly) */}
          <View style={[styles.rowBlock, styles.rowBlockLandscape]}>
            <View style={[styles.rowHeader, styles.rowHeaderLandscape]}>
              <Text style={[styles.rowLabel, { color: labelMuted }]} numberOfLines={1}>
                {marginsRowLabel}
              </Text>
              <Pressable
                onPress={() => {
                  if (isDefaultMargin) return;
                  Haptics.haptic.selection();
                  lastHapticMargin.current = DEFAULT_READER_MARGIN_OFFSET;
                  setReaderMarginOffset(DEFAULT_READER_MARGIN_OFFSET);
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t.textSizeReset}
              >
                <Text
                  style={[
                    styles.rowValue,
                    { color: isDefaultMargin ? theme.onSurface : accentColor },
                  ]}
                >
                  {marginValueLabel}
                </Text>
              </Pressable>
            </View>

            <View style={[styles.sliderRow, styles.sliderRowLandscape]}>
              <TouchableOpacity
                style={[styles.flankBtn, { opacity: canDecreaseMargin ? 1 : 0.3 }]}
                disabled={!canDecreaseMargin}
                activeOpacity={0.6}
                hitSlop={8}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  applyMargin(effectiveMarginPct - 1, false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${marginsRowLabel} -`}
              >
                <AppMenuIcon
                  ios="minus"
                  android="remove"
                  color={iconMuted}
                  size={15}
                  containerSize={16}
                  weight="semibold"
                />
              </TouchableOpacity>

              <LiquidGlassSlider
                value={effectiveMarginPct}
                min={MIN_READER_MARGIN_OFFSET}
                max={MAX_READER_MARGIN_OFFSET}
                step={1}
                onChange={handleMarginSliderChange}
                scheme={scheme}
                accentColor={accentColor}
                trackMaxTint={trackMaxTint}
                isIOS={isIOS}
              />

              <TouchableOpacity
                style={[styles.flankBtn, { opacity: canIncreaseMargin ? 1 : 0.3 }]}
                disabled={!canIncreaseMargin}
                activeOpacity={0.6}
                hitSlop={8}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  applyMargin(effectiveMarginPct + 1, false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${marginsRowLabel} +`}
              >
                <AppMenuIcon
                  ios="plus"
                  android="add"
                  color={accentColor}
                  size={15}
                  containerSize={16}
                  weight="semibold"
                />
              </TouchableOpacity>
            </View>
          </View>
        </>
      ) : null}

      <View style={[styles.divider, { backgroundColor: dividerColor }]} />

      {/* 2. Line Spacing (`Interlineado`) — Strictly horizontal tactile magnifying DialRuler */}
      <View style={[styles.rowBlock, isCompactLandscape && styles.rowBlockLandscape]}>
        <View style={[styles.rowHeader, isCompactLandscape && styles.rowHeaderLandscape]}>
          <Text style={[styles.rowLabel, { color: labelMuted }]} numberOfLines={1}>
            {t.lineSpacingTitle}
          </Text>
          <Pressable
            onPress={() => {
              if (isDefaultLeading) return;
              Haptics.haptic.selection();
              applyLeading(DEFAULT_LINE_HEIGHT_MULTIPLIER, false);
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t.textSizeReset}
          >
            <Text
              style={[
                styles.rowValue,
                { color: isDefaultLeading ? theme.onSurface : accentColor },
              ]}
            >
              {`${lineHeightMultiplier.toFixed(2)}×`}
            </Text>
          </Pressable>
        </View>

        <View style={styles.sliderRow}>
          <TouchableOpacity
            style={[styles.flankBtn, { opacity: canDecreaseLeading ? 1 : 0.3 }]}
            disabled={!canDecreaseLeading}
            activeOpacity={0.6}
            hitSlop={8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              applyLeading(lineHeightMultiplier - 0.05, false);
            }}
            accessibilityRole="button"
            accessibilityLabel={t.lineSpacingDecrease}
          >
            <AppMenuIcon
              ios="minus"
              android="remove"
              color={iconMuted}
              size={15}
              containerSize={16}
              weight="semibold"
            />
          </TouchableOpacity>

          <DialRuler
            value={lineHeightMultiplier}
            min={MIN_LINE_HEIGHT_MULTIPLIER}
            max={MAX_LINE_HEIGHT_MULTIPLIER}
            step={0.05}
            majorStep={0.2}
            onChange={handleLeadingRulerChange}
            accentColor={accentColor}
            tickColor={tickColor}
            trackBackgroundColor={trackBg}
            trackBorderColor={trackBorder}
            accessibilityLabel={t.lineSpacingTitle}
            accessibilityValueText={`${lineHeightMultiplier.toFixed(2)}×`}
            reduceMotion={reduceMotion}
          />

          <TouchableOpacity
            style={[styles.flankBtn, { opacity: canIncreaseLeading ? 1 : 0.3 }]}
            disabled={!canIncreaseLeading}
            activeOpacity={0.6}
            hitSlop={8}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              applyLeading(lineHeightMultiplier + 0.05, false);
            }}
            accessibilityRole="button"
            accessibilityLabel={t.lineSpacingIncrease}
          >
            <AppMenuIcon
              ios="plus"
              android="add"
              color={accentColor}
              size={15}
              containerSize={16}
              weight="semibold"
            />
          </TouchableOpacity>
        </View>
      </View>
    </>
  );

  const content = (
    <View style={[styles.inner, isCompactLandscape && styles.innerLandscape]}>
      {/* Apple Books–style header row: native Liquid Glass circular `✕` left + `Configurar Texto` + `Restablecer` */}
      <GestureDetector gesture={headerPan}>
        <View style={[styles.headerRow, isCompactLandscape && styles.headerRowLandscape]}>
          <View style={styles.headerLeft}>
            <GlassCloseButton
              onPress={animateClose}
              accessibilityLabel={t.close}
              size={isCompactLandscape ? 32 : 36}
            />
            <Text style={[styles.headerTitle, { color: theme.onSurface }]} numberOfLines={1}>
              {t.textConfigTitle}
            </Text>
          </View>
          <TouchableOpacity
            disabled={!hasAnyOverride}
            activeOpacity={0.6}
            hitSlop={10}
            onPress={handleResetAll}
            accessibilityRole="button"
            accessibilityLabel={t.textSizeReset}
            style={{ opacity: hasAnyOverride ? 1 : 0.35 }}
          >
            <Text style={[styles.resetWord, { color: accentColor }]}>
              {t.textSizeReset}
            </Text>
          </TouchableOpacity>
        </View>
      </GestureDetector>

      <View style={[styles.divider, { backgroundColor: dividerColor }]} />

      {isCompactLandscape ? (
        /* Compact wide 3-column landscape layout leaves the upper half of lyrics open live */
        <View style={styles.bodySplit}>
          <GestureDetector gesture={bodyPan}>
            <View style={styles.landscapeLeftPane}>
              {fontTilesNode}
              {landscapeQuickControlsNode}
              {customizeMoreBtnNode}
            </View>
          </GestureDetector>

          <View style={[styles.verticalDivider, { backgroundColor: dividerColor }]} />

          <GestureDetector gesture={bodyPan}>
            <View style={styles.landscapeMidPane}>
              {slidersStackNode}
            </View>
          </GestureDetector>

          {showBrightness ? (
            <>
              <View style={[styles.verticalDivider, { backgroundColor: dividerColor }]} />
              <View style={styles.brightnessColumn}>
                <BrightnessPillBar
                  value={brightnessPct ?? 50}
                  min={8}
                  max={100}
                  onChange={handleBrightnessBarChange}
                  fillColor={accentColor}
                  fillIconColor={accentInk}
                  trackColor={trackBg}
                  trackBorderColor={trackBorder}
                  trackIconColor={iconMuted}
                  accessibilityLabel={t.brightnessTitle}
                  reduceMotion={reduceMotion}
                />
              </View>
            </>
          ) : null}
        </View>
      ) : (
        <>
          {/* Main 2-column portrait body: Left (3 Apple Books Aa font tiles + Tamaño + Interlineado) | Right (Tall Control Center Brillo pillar) */}
          <View style={styles.bodySplit}>
            <GestureDetector gesture={bodyPan}>
              <View style={styles.leftColumn}>
                {fontTilesNode}
                {slidersStackNode}
              </View>
            </GestureDetector>

            {/* 3. Reading Brightness (`Brillo`) — Sleek, full-height Apple Control Center vertical pillar */}
            {showBrightness ? (
              <>
                <View style={[styles.verticalDivider, { backgroundColor: dividerColor }]} />
                <View style={styles.brightnessColumn}>
                  <BrightnessPillBar
                    value={brightnessPct ?? 50}
                    min={8}
                    max={100}
                    onChange={handleBrightnessBarChange}
                    fillColor={accentColor}
                    fillIconColor={accentInk}
                    trackColor={trackBg}
                    trackBorderColor={trackBorder}
                    trackIconColor={iconMuted}
                    accessibilityLabel={t.brightnessTitle}
                    reduceMotion={reduceMotion}
                  />
                </View>
              </>
            ) : null}
          </View>

          {/* 4. Bottom Customize More Pill (Apple Books–style link into full CustomizeReadingSheet) */}
          {customizeMoreBtnNode}
        </>
      )}
    </View>
  );

  const modalBody = (
    <KeyboardAvoidingView
      behavior={isIOS && !isCompactLandscape ? 'padding' : undefined}
      style={styles.overlay}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          isIOS ? styles.iosBackdropBg : styles.androidBackdropBg,
          backdropAnimStyle,
        ]}
      />
      <GestureDetector gesture={backdropPan}>
        <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />
      </GestureDetector>

      <Animated.View pointerEvents="box-none" style={[styles.sheetHost, sheetAnimStyle]}>
        {isIOS ? (
          <View
            pointerEvents="box-none"
            onLayout={(e) => {
              const h = Math.round(e.nativeEvent.layout.height);
              if (h > 0 && Math.abs(h - popoverHeight) > 2) setPopoverHeight(h);
            }}
            style={[
              styles.iosPopoverWrap,
              isCompactLandscape && { marginHorizontal: landscapeSideInset },
              { marginBottom: effectivePopoverBottom },
            ]}
          >
            <GestureDetector gesture={grabberPan}>
              <View style={styles.grabberFloatHit}>
                <SheetGrabber inline interactive />
              </View>
            </GestureDetector>
            <GlassSurface
              stableBackdrop
              intensity={86}
              style={[styles.iosPopover, isCompactLandscape && styles.iosPopoverLandscape]}
            >
              {content}
            </GlassSurface>
          </View>
        ) : (
          <View
            onLayout={(e) => {
              const h = Math.round(e.nativeEvent.layout.height);
              if (h > 0 && Math.abs(h - popoverHeight) > 2) setPopoverHeight(h);
            }}
            style={[
              styles.androidSheet,
              {
                backgroundColor: theme.surfaceVariants.containerLow,
                paddingBottom: Math.max(insets.bottom, 20) + 12,
              },
            ]}
          >
            <GestureDetector gesture={grabberPan}>
              <View style={styles.grabberFloatHit}>
                <SheetGrabber inline interactive />
              </View>
            </GestureDetector>
            {content}
          </View>
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']}
      statusBarTranslucent
      navigationBarTranslucent
      onDismiss={triggerPendingCustomize}
      onRequestClose={animateClose}
    >
      <GestureHandlerRootView
        pointerEvents={isClosing ? 'none' : 'auto'}
        style={[styles.gestureRoot, isRotatedLandscape && styles.rotatedModalCenter]}
      >
        {isRotatedLandscape ? (
          <View
            style={{
              width: windowHeight,
              height: windowWidth,
              overflow: 'hidden',
              transform: [{ rotate: landscapeSide === 'left' ? '-90deg' : '90deg' }],
            }}
          >
            {modalBody}
          </View>
        ) : (
          modalBody
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
  },
  rotatedModalCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  iosBackdropBg: {
    backgroundColor: 'rgba(0,0,0,0.10)',
  },
  androidBackdropBg: {
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  sheetHost: {
    width: '100%',
  },
  iosPopoverWrap: {
    marginHorizontal: 16,
  },
  grabberFloatHit: {
    position: 'absolute',
    top: -24,
    left: 0,
    right: 0,
    height: 24,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iosPopover: {
    borderRadius: 28,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  iosPopoverLandscape: {
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    maxWidth: 700,
  },
  androidSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    elevation: 16,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  inner: {
    gap: 12,
  },
  innerLandscape: {
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 36,
  },
  headerRowLandscape: {
    minHeight: 32,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  resetWord: {
    ...fonts.sansMedium,
    fontSize: 14.5,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  bodySplit: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  leftColumn: {
    flex: 1,
    minWidth: 0,
    gap: 13,
    justifyContent: 'space-between',
  },
  landscapeLeftPane: {
    flex: 1.08,
    minWidth: 0,
    gap: 7,
    justifyContent: 'space-between',
  },
  landscapeMidPane: {
    flex: 1.12,
    minWidth: 0,
    gap: 5,
    justifyContent: 'space-between',
  },
  landscapeFontGrid: {
    gap: 6,
  },
  landscapeFontRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 6,
  },
  landscapeQuickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  landscapeQuickChip: {
    height: 34,
    borderRadius: 10,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeBoldChip: {
    width: 38,
  },
  landscapeBoldGlyph: {
    ...fonts.bold,
    fontSize: 15,
    lineHeight: 18,
  },
  landscapeSegmentTrack: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: 2,
    gap: 2,
  },
  landscapeSegmentBtn: {
    flex: 1,
    borderRadius: 8,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeRepeatChip: {
    minWidth: 44,
    paddingHorizontal: 8,
  },
  landscapeRepeatText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    marginVertical: 2,
  },
  brightnessColumn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  customizeMoreBtn: {
    height: 40,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
  },
  customizeMoreBtnLandscape: {
    height: 34,
    borderRadius: 17,
  },
  customizeMoreText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
    letterSpacing: -0.15,
  },
  autoChip: {
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  autoChipText: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.1,
  },
  fontTilesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  fontTile: {
    flex: 1,
    height: 80,
    borderRadius: 16,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 10,
    gap: 5,
  },
  fontTileLandscape: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 1,
  },
  fontTileSample: {
    fontSize: 25,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  fontTileSampleLandscape: {
    fontSize: 18,
    lineHeight: 20,
  },
  fontTileLabel: {
    ...fonts.sansMedium,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: -0.1,
  },
  fontTileLabelLandscape: {
    fontSize: 11,
    lineHeight: 13,
  },
  rowBlock: {
    gap: 7,
  },
  rowBlockLandscape: {
    gap: 2,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    minHeight: 20,
  },
  rowHeaderLandscape: {
    minHeight: 18,
  },
  rowLabel: {
    ...fonts.sansMedium,
    fontSize: 12.5,
  },
  pxInlineWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 20,
  },
  rowValueInput: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    lineHeight: 17,
    minWidth: 22,
    height: 20,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
  rowValueUnit: {
    ...fonts.sansMedium,
    fontSize: 11.5,
  },
  rowValue: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 32,
  },
  sliderRowLandscape: {
    minHeight: 28,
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
});
