/**
 * TextSizeSheet — Compact unified iOS 26/27 Liquid Glass floating popover anchored
 * directly above the bottom reader bar / MiniPlayer.
 *
 * Shows all three reading controls in one clean card without tab switching, each
 * paired with its best-fit native/tactile interaction and a single `Restablecer` word:
 * - Tamaño (`12–64 px`): Continuous native iOS 26/27 SwiftUI Liquid Glass Slider
 *   (refractive glass circle thumb on touch) flanked by `textformat.size` icons
 * - Interlineado (`0.85×–2.60×`): Recessed Deargrain-style horizontal-locked `DialRuler`
 * - Brillo (`8%–100%`): Apple Control Center–style vertical `BrightnessPillBar` on the right
 */
import SheetGrabber from './SheetGrabber';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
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
  runOnJS,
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
  MAX_LINE_HEIGHT_MULTIPLIER,
  MIN_LINE_HEIGHT_MULTIPLIER,
  useTheme,
} from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useNowPlaying } from '../context/NowPlayingContext';
import { fonts } from '../theme/theme';
import AppMenuIcon from './AppMenuIcon';
import BrightnessPillBar from './BrightnessPillBar';
import DialRuler from './DialRuler';
import GlassSurface from './GlassSurface';
import { getExpoSwiftUI } from '../utils/expoSwiftUI';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import { buildSheetPanGesture } from '../utils/useSheetBackdropGesture';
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
function LiquidGlassSlider({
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
  /** Optional current hymn title shown in the live preview card. */
  previewTitle?: string;
  /** Optional first two lyric lines of the current hymn shown in the live preview card. */
  previewLines?: string[];
}

export default function TextSizeSheet({
  visible,
  onClose,
  previewTitle,
  previewLines,
}: TextSizeSheetProps) {
  const {
    theme,
    isDarkMode,
    fontSizeMultiplier,
    setFontSizeMultiplier,
    lineHeightMultiplier,
    setLineHeightMultiplier,
  } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const { currentHymnId, showFullPlayer, miniPlayerHeight } = useNowPlaying();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';

  const miniPlayerVisible = Boolean(currentHymnId) && !showFullPlayer;
  const resolvedMiniPlayerHeight = miniPlayerHeight > 0 ? miniPlayerHeight : 57;
  const iosPillBottom = Math.max(insets.bottom, 22);
  const iosPopoverBottom = miniPlayerVisible
    ? iosPillBottom + 55 + resolvedMiniPlayerHeight + 4
    : iosPillBottom + 54 + 6;

  const currentPx = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(BASE_PX * fontSizeMultiplier)));
  const [draftPx, setDraftPx] = useState<string | null>(null);
  const inputText = draftPx ?? String(currentPx);
  const lastHapticPx = useRef(currentPx);
  const lastHapticLeading = useRef(Math.round(lineHeightMultiplier * 20));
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
      setFontSizeMultiplier(clamped / BASE_PX);
    },
    [isIOS, setFontSizeMultiplier],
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

  const handleInputCommit = () => {
    const parsed = parseInt(inputText, 10);
    setDraftPx(null);
    if (Number.isFinite(parsed)) {
      applyPx(parsed, true);
    }
  };

  const { height: windowHeight } = useWindowDimensions();
  const travel = Math.max(320, windowHeight * 0.48);
  const progress = useSharedValue(1);
  const dragOrigin = useSharedValue(0);
  const spring = { damping: 28, stiffness: 260, mass: 0.92, overshootClamping: true };

  const finishClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const animateClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    progress.set(
      withSpring(1, spring, (finished) => {
        if (finished) runOnJS(finishClose)();
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishClose, progress]);

  useEffect(() => {
    if (visible) {
      progress.set(1);
      progress.set(withSpring(0, spring));
    } else {
      progress.set(1);
    }
    return () => cancelAnimation(progress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const backdropPan = buildSheetPanGesture({
    progress,
    dragOrigin,
    travel,
    onFinishDismiss: finishClose,
    collapseRatio: 0.42,
  });

  const headerPan = buildSheetPanGesture({
    progress,
    dragOrigin,
    travel,
    onFinishDismiss: finishClose,
    collapseRatio: 0.42,
  });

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
  const hasAnyOverride = !isDefaultSize || !isDefaultLeading || brightnessOverridden;
  const canDecreaseLeading = lineHeightMultiplier > MIN_LINE_HEIGHT_MULTIPLIER + 0.005;
  const canIncreaseLeading = lineHeightMultiplier < MAX_LINE_HEIGHT_MULTIPLIER - 0.005;

  const handleResetAll = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDraftPx(null);
    applyPx(BASE_PX, false);
    applyLeading(DEFAULT_LINE_HEIGHT_MULTIPLIER, false);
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
  }, [applyLeading, applyPx, brightnessOverridden]);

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
  // DialRuler and BrightnessPillBar handle their own velocity/decade haptics
  const handleLeadingRulerChange = useCallback(
    (val: number) => applyLeading(val, false),
    [applyLeading],
  );
  const handleBrightnessBarChange = useCallback(
    (val: number) => applyBrightness(val, false),
    [applyBrightness],
  );

  const content = (
    <View style={styles.inner}>
      {/* Single clean header row with ONE `Restablecer` word */}
      <GestureDetector gesture={headerPan}>
        <View style={styles.headerRow}>
          <Text style={[styles.headerTitle, { color: theme.onSurface }]} numberOfLines={1}>
            {t.textSizeTitle}
          </Text>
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

      {/* Main 2-column body: Left (Live Preview + Tamaño + Interlineado) | Right (Tall Control Center Brillo pillar) */}
      <View style={styles.bodySplit}>
        <View style={styles.leftColumn}>
          {/* 0. Compact Live Hymn Preview Card (updates size & zero-clipping line spacing live) */}
          {(() => {
            const titleText =
              previewTitle?.trim() ||
              (hymnLanguage === 'en' ? 'How Great Thou Art!' : '¡Cuán Grande es Él!');
            const fallbackLines =
              hymnLanguage === 'en'
                ? ['O Lord my God, when I in awesome wonder', 'Consider all the worlds Thy hands have made']
                : ['Señor, mi Dios, al contemplar los cielos', 'El firmamento y las estrellas mil'];
            const lines =
              previewLines && previewLines.length > 0
                ? previewLines.slice(0, 2)
                : fallbackLines;
            // Scale smoothly inside the compact preview box while clearly reflecting 12–64 px changes
            const previewFontSize = Math.min(26, Math.max(11, Math.round(currentPx * 0.72)));
            const previewTargetLH = Math.round(previewFontSize * lineHeightMultiplier);
            const previewSafeLH = Math.max(previewTargetLH, Math.round(previewFontSize * 1.24));
            const previewOverlap = previewTargetLH < previewSafeLH ? previewTargetLH - previewSafeLH : 0;
            const previewTitleSize = Math.min(18, Math.max(13, Math.round(previewFontSize * 1.05)));
            const previewGap = Math.round(
              2 + Math.max(0, Math.min(1, (lineHeightMultiplier - 0.85) / 0.8)) * 4,
            );
            return (
              <View
                style={[
                  styles.previewCard,
                  {
                    backgroundColor: trackBg,
                    borderColor: trackBorder,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.previewTitle,
                    {
                      color: accentColor,
                      fontSize: previewTitleSize,
                      marginBottom: previewGap,
                    },
                  ]}
                >
                  {titleText}
                </Text>
                <View style={styles.previewLinesWrap}>
                  {lines.map((line, i) => (
                    <Text
                      key={i}
                      numberOfLines={1}
                      style={[
                        styles.previewLine,
                        {
                          color: theme.onSurface,
                          fontSize: previewFontSize,
                          lineHeight: previewSafeLH,
                          marginTop: i === 0 ? 0 : previewOverlap,
                        },
                      ]}
                    >
                      {line}
                    </Text>
                  ))}
                </View>
              </View>
            );
          })()}

          {/* 1. Font Size (`Tamaño`) */}
          <View style={styles.rowBlock}>
            <View style={styles.rowHeader}>
              <Text style={[styles.rowLabel, { color: labelMuted }]} numberOfLines={1}>
                {t.textTabSize}
              </Text>
              <View style={styles.pxInlineWrap}>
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
              </View>
            </View>

            <View style={styles.sliderRow}>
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

          <View style={[styles.divider, { backgroundColor: dividerColor }]} />

          {/* 2. Line Spacing (`Interlineado`) — Strictly horizontal tactile magnifying DialRuler */}
          <View style={styles.rowBlock}>
            <View style={styles.rowHeader}>
              <Text style={[styles.rowLabel, { color: labelMuted }]} numberOfLines={1}>
                {t.lineSpacingTitle}
              </Text>
              <Text style={[styles.rowValue, { color: theme.onSurface }]}>
                {`${lineHeightMultiplier.toFixed(2)}×`}
              </Text>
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
        </View>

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
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={animateClose}
    >
      <GestureHandlerRootView style={styles.gestureRoot}>
        <KeyboardAvoidingView behavior={isIOS ? 'padding' : undefined} style={styles.overlay}>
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

          <Animated.View style={[styles.sheetHost, sheetAnimStyle]}>
            {isIOS ? (
              <View
                style={[
                  styles.iosPopoverWrap,
                  { marginBottom: iosPopoverBottom },
                ]}
              >
                <SheetGrabber />
                <GlassSurface intensity={65} style={styles.iosPopover}>
                  {content}
                </GlassSurface>
              </View>
            ) : (
              <View
                style={[
                  styles.androidSheet,
                  {
                    backgroundColor: theme.surfaceVariants.containerLow,
                    paddingBottom: Math.max(insets.bottom, 20) + 12,
                  },
                ]}
              >
                <SheetGrabber />
                {content}
              </View>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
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
  iosPopover: {
    borderRadius: 26,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 13,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  androidSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    elevation: 16,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  inner: {
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    minHeight: 24,
  },
  headerTitle: {
    ...fonts.sansBold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  resetWord: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  bodySplit: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 11,
  },
  leftColumn: {
    flex: 1,
    minWidth: 0,
    gap: 10,
    justifyContent: 'space-between',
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
  previewCard: {
    height: 86,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewTitle: {
    ...fonts.bold,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  previewLinesWrap: {
    alignItems: 'center',
    width: '100%',
    overflow: 'visible',
  },
  previewLine: {
    ...fonts.regular,
    textAlign: 'center',
    width: '100%',
  },
  rowBlock: {
    gap: 4,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  rowLabel: {
    ...fonts.sansMedium,
    fontSize: 12.5,
  },
  pxInlineWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  rowValueInput: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    minWidth: 22,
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
