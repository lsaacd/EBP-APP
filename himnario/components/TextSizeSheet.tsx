/**
 * TextSizeSheet — Compact iOS 26/27 Liquid Glass floating hover popover anchored
 * directly above the bottom reader bar / MiniPlayer.
 *
 * Replaces 3 vertically stacked sliders with a smart native iOS 26/27 SwiftUI
 * segmented Liquid Glass switcher (`Tamaño` | `Espacio` | `Brillo`) driving a single
 * active native iOS 26/27 Liquid Glass slider + precision step buttons, cutting the
 * popover height in half so ~80% of the live hymn remains unobstructed while adjusting.
 */
import SheetGrabber from './SheetGrabber';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { MaterialIcons } from '@expo/vector-icons';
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
import GlassSurface from './GlassSurface';
import LiquidGlassSegmented, { type LiquidSegmentItem } from './LiquidGlassSegmented';
import { getExpoSwiftUI } from '../utils/expoSwiftUI';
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

type ControlTab = 'size' | 'spacing' | 'brightness';

interface SmartSliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  scheme: 'light' | 'dark';
  accentColor: string;
  trackMaxTint: string;
  isIOS: boolean;
}

function SmartSlider({
  value,
  min,
  max,
  step,
  onChange,
  scheme,
  accentColor,
  trackMaxTint,
  isIOS,
}: SmartSliderProps) {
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
          step={step}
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
}

export default function TextSizeSheet({ visible, onClose }: TextSizeSheetProps) {
  const {
    theme,
    isDarkMode,
    fontSizeMultiplier,
    setFontSizeMultiplier,
    lineHeightMultiplier,
    setLineHeightMultiplier,
  } = useTheme();
  const { t } = useLanguage();
  const { currentHymnId, showFullPlayer, miniPlayerHeight } = useNowPlaying();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';
  const swiftUI = isIOS ? getExpoSwiftUI() : null;

  const miniPlayerVisible = Boolean(currentHymnId) && !showFullPlayer;
  const resolvedMiniPlayerHeight = miniPlayerHeight > 0 ? miniPlayerHeight : 57;
  const iosPillBottom = Math.max(insets.bottom, 22);
  const iosPopoverBottom = miniPlayerVisible
    ? iosPillBottom + 55 + resolvedMiniPlayerHeight + 4
    : iosPillBottom + 54 + 6;

  const currentPx = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(BASE_PX * fontSizeMultiplier)));
  const [activeTab, setActiveTab] = useState<ControlTab>('size');
  const [draftPx, setDraftPx] = useState<string | null>(null);
  const inputText = draftPx ?? String(currentPx);
  const lastHapticPx = useRef(currentPx);
  const lastHapticLeading = useRef(Math.round(lineHeightMultiplier * 20));
  const [brightnessPct, setBrightnessPct] = useState<number | null>(null);
  const [brightnessOverridden, setBrightnessOverridden] = useState(() =>
    hasSanctuaryBrightnessOverride(),
  );

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void readCurrentBrightness().then((val) => {
      if (!active || val === null) return;
      setBrightnessPct(Math.min(100, Math.max(8, Math.round(val * 100))));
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

  const applyBrightness = useCallback((val: number) => {
    const next = Math.min(100, Math.max(8, Math.round(val)));
    setBrightnessPct(next);
    setBrightnessOverridden(true);
    void setSanctuaryBrightness(next / 100);
  }, []);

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

  const showBrightnessTab = brightnessPct !== null;
  const resolvedTab: ControlTab =
    activeTab === 'brightness' && !showBrightnessTab ? 'size' : activeTab;

  const segmentItems = useMemo<LiquidSegmentItem<ControlTab>[]>(() => {
    const base: LiquidSegmentItem<ControlTab>[] = [
      {
        key: 'size',
        label: t.textTabSize,
        iosIcon: 'textformat.size',
        androidIcon: 'format-size',
      },
      {
        key: 'spacing',
        label: t.textTabSpacing,
        iosIcon: 'arrow.up.and.down.text.horizontal',
        androidIcon: 'format-line-spacing',
      },
    ];
    if (showBrightnessTab) {
      base.push({
        key: 'brightness',
        label: t.textTabBrightness,
        iosIcon: 'sun.max.fill',
        androidIcon: 'brightness-high',
      });
    }
    return base;
  }, [showBrightnessTab, t.textTabBrightness, t.textTabSize, t.textTabSpacing]);

  const isDefaultSize = currentPx === BASE_PX;
  const isDefaultLeading =
    Math.abs(lineHeightMultiplier - DEFAULT_LINE_HEIGHT_MULTIPLIER) < 0.01;
  const canDecreaseLeading = lineHeightMultiplier > MIN_LINE_HEIGHT_MULTIPLIER + 0.005;
  const canIncreaseLeading = lineHeightMultiplier < MAX_LINE_HEIGHT_MULTIPLIER - 0.005;

  const scheme = isDarkMode ? 'dark' : 'light';
  const accentColor = isDarkMode ? '#FDF9F2' : theme.primary;
  const trackMaxTint = isDarkMode
    ? 'rgba(255,255,255,0.22)'
    : theme.surfaceVariants.containerHighest;
  const chipBg = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(23,18,17,0.06)';
  const chipActiveBg = isDarkMode ? '#FDF9F2' : theme.primary;
  const chipActiveInk = isDarkMode ? '#141112' : '#FFFFFF';

  const leadingPresets = [
    { label: t.leadingCompact, value: 1.0 },
    { label: t.leadingNormal, value: 1.4 },
    { label: t.leadingRelaxed, value: 1.85 },
  ];

  const handleSizeSliderChange = useCallback(
    (val: number) => applyPx(val, true),
    [applyPx],
  );
  const handleLeadingSliderChange = useCallback(
    (val: number) => applyLeading(val, true),
    [applyLeading],
  );

  const renderModeSwitcher = () => {
    if (swiftUI) {
      const { Host, Picker: SwiftPicker, Text: SwiftText } = swiftUI.ui;
      const { pickerStyle, tag } = swiftUI.modifiers;
      return (
        <Host
          style={styles.nativeSegmentHost}
          colorScheme={scheme}
          seedColor={accentColor}
        >
          <SwiftPicker
            label={t.textSizeTitle}
            selection={resolvedTab}
            onSelectionChange={(next) => {
              if (
                (next === 'size' || next === 'spacing' || next === 'brightness') &&
                next !== resolvedTab
              ) {
                Haptics.selectionAsync().catch(() => {});
                setActiveTab(next);
              }
            }}
            modifiers={[pickerStyle('segmented')]}
          >
            {segmentItems.map((seg) => (
              <SwiftText key={seg.key} modifiers={[tag(seg.key)]}>
                {seg.label}
              </SwiftText>
            ))}
          </SwiftPicker>
        </Host>
      );
    }

    return (
      <LiquidGlassSegmented
        compact
        items={segmentItems}
        value={resolvedTab}
        onChange={setActiveTab}
      />
    );
  };

  const content = (
    <View style={styles.inner}>
      {/* Row 1: Native iOS 26/27 Liquid Glass Segmented Switcher (Tamaño | Espacio | Brillo) */}
      <GestureDetector gesture={headerPan}>
        <View style={styles.switcherWrap}>{renderModeSwitcher()}</View>
      </GestureDetector>

      {/* Active Control Surface — Only ONE focused scroller visible at a time */}
      {resolvedTab === 'size' ? (
        <View style={styles.panelBody}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.onSurface }]} numberOfLines={1}>
              {t.textSizeTitle}
            </Text>

            <View style={styles.headerActions}>
              <View
                style={[
                  styles.pxInputWrap,
                  {
                    backgroundColor: theme.surfaceVariants.containerHighest,
                    borderColor: theme.outlineVariant + '44',
                  },
                ]}
              >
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
                  style={[styles.pxInput, { color: accentColor }]}
                  accessibilityLabel={t.textSizeTitle}
                />
                <Text style={[styles.pxUnit, { color: theme.onSurfaceVariant }]}>px</Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.resetBtn,
                  {
                    backgroundColor: isDefaultSize
                      ? theme.surfaceVariants.containerHighest
                      : theme.primary + '16',
                    opacity: isDefaultSize ? 0.45 : 1,
                  },
                ]}
                disabled={isDefaultSize}
                activeOpacity={0.7}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  applyPx(BASE_PX, false);
                }}
              >
                <Text
                  style={[
                    styles.resetText,
                    { color: isDefaultSize ? theme.onSurfaceVariant : accentColor },
                  ]}
                >
                  {t.textSizeReset}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[
                styles.stepBtn,
                {
                  backgroundColor: theme.surfaceVariants.containerHighest,
                  opacity: currentPx <= MIN_PX ? 0.35 : 1,
                },
              ]}
              disabled={currentPx <= MIN_PX}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                applyPx(currentPx - 1, false);
              }}
              accessibilityRole="button"
              accessibilityLabel={t.textSizeDecrease}
            >
              <MaterialIcons name="remove" size={20} color={accentColor} />
            </TouchableOpacity>

            <SmartSlider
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
              style={[
                styles.stepBtn,
                {
                  backgroundColor: theme.surfaceVariants.containerHighest,
                  opacity: currentPx >= MAX_PX ? 0.35 : 1,
                },
              ]}
              disabled={currentPx >= MAX_PX}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                applyPx(currentPx + 1, false);
              }}
              accessibilityRole="button"
              accessibilityLabel={t.textSizeIncrease}
            >
              <MaterialIcons name="add" size={20} color={accentColor} />
            </TouchableOpacity>
          </View>
        </View>
      ) : resolvedTab === 'spacing' ? (
        <View style={styles.panelBody}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.onSurface }]} numberOfLines={1}>
              {t.lineSpacingTitle}
            </Text>

            <View style={styles.headerActions}>
              <View style={[styles.valuePill, { backgroundColor: chipBg }]}>
                <Text style={[styles.valuePillText, { color: accentColor }]}>
                  {`${lineHeightMultiplier.toFixed(2)}×`}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.resetBtn,
                  {
                    backgroundColor: isDefaultLeading
                      ? theme.surfaceVariants.containerHighest
                      : theme.primary + '16',
                    opacity: isDefaultLeading ? 0.45 : 1,
                  },
                ]}
                disabled={isDefaultLeading}
                activeOpacity={0.7}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  applyLeading(DEFAULT_LINE_HEIGHT_MULTIPLIER, false);
                }}
              >
                <Text
                  style={[
                    styles.resetText,
                    { color: isDefaultLeading ? theme.onSurfaceVariant : accentColor },
                  ]}
                >
                  {t.textSizeReset}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[
                styles.stepBtn,
                {
                  backgroundColor: theme.surfaceVariants.containerHighest,
                  opacity: canDecreaseLeading ? 1 : 0.35,
                },
              ]}
              disabled={!canDecreaseLeading}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                applyLeading(lineHeightMultiplier - 0.05, false);
              }}
              accessibilityRole="button"
              accessibilityLabel={t.lineSpacingDecrease}
            >
              <MaterialIcons name="remove" size={20} color={accentColor} />
            </TouchableOpacity>

            <SmartSlider
              value={lineHeightMultiplier}
              min={MIN_LINE_HEIGHT_MULTIPLIER}
              max={MAX_LINE_HEIGHT_MULTIPLIER}
              step={0.05}
              onChange={handleLeadingSliderChange}
              scheme={scheme}
              accentColor={accentColor}
              trackMaxTint={trackMaxTint}
              isIOS={isIOS}
            />

            <TouchableOpacity
              style={[
                styles.stepBtn,
                {
                  backgroundColor: theme.surfaceVariants.containerHighest,
                  opacity: canIncreaseLeading ? 1 : 0.35,
                },
              ]}
              disabled={!canIncreaseLeading}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                applyLeading(lineHeightMultiplier + 0.05, false);
              }}
              accessibilityRole="button"
              accessibilityLabel={t.lineSpacingIncrease}
            >
              <MaterialIcons name="add" size={20} color={accentColor} />
            </TouchableOpacity>
          </View>

          {/* Quick tactile presets (plus full 0.85×–2.60× precision on the slider above) */}
          <View style={styles.presetsRow}>
            {leadingPresets.map((preset) => {
              const active = Math.abs(lineHeightMultiplier - preset.value) < 0.03;
              return (
                <Pressable
                  key={preset.value}
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    applyLeading(preset.value, false);
                  }}
                  style={({ pressed }) => [
                    styles.presetChip,
                    {
                      backgroundColor: active ? chipActiveBg : chipBg,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: active ? chipActiveInk : theme.onSurface },
                    ]}
                    numberOfLines={1}
                  >
                    {`${preset.label} · ${preset.value.toFixed(2)}×`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : (
        <View style={styles.panelBody}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.onSurface }]} numberOfLines={1}>
              {t.brightnessTitle}
            </Text>

            <View style={styles.headerActions}>
              <Text style={[styles.sectionVal, { color: theme.onSurfaceVariant }]}>
                {`${brightnessPct ?? 50}%`}
              </Text>
              {brightnessOverridden ? (
                <TouchableOpacity
                  style={[styles.resetBtn, { backgroundColor: theme.primary + '16' }]}
                  activeOpacity={0.7}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setBrightnessOverridden(false);
                    void restoreSanctuaryBrightness().then((restored) => {
                      if (typeof restored === 'number') {
                        setBrightnessPct(Math.min(100, Math.max(8, Math.round(restored * 100))));
                      }
                    });
                  }}
                >
                  <Text style={[styles.resetText, { color: accentColor }]}>
                    {t.brightnessReset}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <View style={styles.controlsRow}>
            <MaterialIcons name="brightness-low" size={20} color={theme.onSurfaceVariant} />
            <SmartSlider
              value={brightnessPct ?? 50}
              min={8}
              max={100}
              step={1}
              onChange={applyBrightness}
              scheme={scheme}
              accentColor={accentColor}
              trackMaxTint={trackMaxTint}
              isIOS={isIOS}
            />
            <MaterialIcons name="brightness-high" size={21} color={accentColor} />
          </View>
        </View>
      )}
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
                {/* Small grabber pill at the top matching v2.0.0 */}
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
    backgroundColor: 'rgba(0,0,0,0.12)',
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
    borderRadius: 24,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 15,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  androidSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    elevation: 16,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  inner: {
    gap: 12,
  },
  switcherWrap: {
    width: '100%',
  },
  nativeSegmentHost: {
    width: '100%',
    height: 36,
  },
  nativeSliderHost: {
    flex: 1,
    height: 36,
  },
  panelBody: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pxInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 3,
  },
  pxInput: {
    ...fonts.sansBold,
    fontSize: 14,
    minWidth: 26,
    textAlign: 'right',
    padding: 0,
  },
  pxUnit: {
    ...fonts.sansMedium,
    fontSize: 12,
    opacity: 0.7,
  },
  valuePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  valuePillText: {
    ...fonts.sansBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  resetBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  resetText: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slider: {
    flex: 1,
    height: 36,
  },
  sectionVal: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  presetChip: {
    flex: 1,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  presetText: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
