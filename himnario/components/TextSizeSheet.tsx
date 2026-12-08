/**
 * TextSizeSheet — Reader typography & reading brightness hover popover matching v2.0.0's
 * beloved floating Liquid Glass UI (top grabber pill, editable px pill, Reset, smooth
 * scrollers for font size, line spacing down to 0.85×, and sanctuary brightness).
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

  const applyPx = (px: number, withHaptic = true) => {
    const clamped = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(px)));
    if (withHaptic && clamped !== lastHapticPx.current) {
      lastHapticPx.current = clamped;
      if (isIOS) {
        Haptics.selectionAsync().catch(() => {});
      }
    }
    setFontSizeMultiplier(clamped / BASE_PX);
  };

  const applyLeading = (nextVal: number, withHaptic = true) => {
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
  };

  const handleInputCommit = () => {
    const parsed = parseInt(inputText, 10);
    setDraftPx(null);
    if (Number.isFinite(parsed)) {
      applyPx(parsed, true);
    }
  };

  const { height: windowHeight } = useWindowDimensions();
  const travel = Math.max(360, windowHeight * 0.55);
  const progress = useSharedValue(1);
  const dragOrigin = useSharedValue(0);
  const spring = { damping: 28, stiffness: 240, mass: 1, overshootClamping: true };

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

  const isDefault =
    currentPx === BASE_PX &&
    Math.abs(lineHeightMultiplier - DEFAULT_LINE_HEIGHT_MULTIPLIER) < 0.01;
  const canDecreaseLeading = lineHeightMultiplier > MIN_LINE_HEIGHT_MULTIPLIER + 0.005;
  const canIncreaseLeading = lineHeightMultiplier < MAX_LINE_HEIGHT_MULTIPLIER - 0.005;
  const trackMaxTint = isDarkMode
    ? 'rgba(255,255,255,0.22)'
    : theme.surfaceVariants.containerHighest;

  const content = (
    <View style={styles.inner}>
      {/* Row 1 Header: Label | Editable px pill + Reset (exact v2.0.0 structure) */}
      <GestureDetector gesture={headerPan}>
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
                style={[styles.pxInput, { color: theme.primary }]}
                accessibilityLabel={t.textSizeTitle}
              />
              <Text style={[styles.pxUnit, { color: theme.onSurfaceVariant }]}>px</Text>
            </View>

            <TouchableOpacity
              style={[
                styles.resetBtn,
                {
                  backgroundColor: isDefault
                    ? theme.surfaceVariants.containerHighest
                    : theme.primary + '16',
                  opacity: isDefault ? 0.45 : 1,
                },
              ]}
              disabled={isDefault}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                applyPx(BASE_PX, false);
                applyLeading(DEFAULT_LINE_HEIGHT_MULTIPLIER, false);
              }}
            >
              <Text
                style={[
                  styles.resetText,
                  { color: isDefault ? theme.onSurfaceVariant : theme.primary },
                ]}
              >
                {t.textSizeReset}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </GestureDetector>

      {/* Row 1 Controls: v2.0.0 1px Step Buttons + Slider Scroller */}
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
          <MaterialIcons name="remove" size={20} color={theme.primary} />
        </TouchableOpacity>

        <Slider
          style={styles.slider}
          minimumValue={MIN_PX}
          maximumValue={MAX_PX}
          step={1}
          value={currentPx}
          onValueChange={(val) => applyPx(val, true)}
          minimumTrackTintColor={theme.primary}
          maximumTrackTintColor={trackMaxTint}
          thumbTintColor={isIOS ? undefined : theme.primary}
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
          <MaterialIcons name="add" size={20} color={theme.primary} />
        </TouchableOpacity>
      </View>

      {/* Row 2: Interlineado Scroller (0.85× – 2.60× matching v2.0.0 scroller rhythm) */}
      <View style={[styles.sectionWrap, { borderTopColor: theme.outlineVariant + '30' }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionLabel, { color: theme.onSurface }]}>
            {t.lineSpacingTitle}
          </Text>
          <Text style={[styles.sectionVal, { color: theme.onSurfaceVariant }]}>
            {`${lineHeightMultiplier.toFixed(2)}×`}
          </Text>
        </View>

        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={[
              styles.stepBtnSmall,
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
            <MaterialIcons name="remove" size={18} color={theme.primary} />
          </TouchableOpacity>

          <Slider
            style={styles.slider}
            minimumValue={MIN_LINE_HEIGHT_MULTIPLIER}
            maximumValue={MAX_LINE_HEIGHT_MULTIPLIER}
            step={0.05}
            value={lineHeightMultiplier}
            onValueChange={(val) => applyLeading(val, true)}
            minimumTrackTintColor={theme.primary}
            maximumTrackTintColor={trackMaxTint}
            thumbTintColor={isIOS ? undefined : theme.primary}
          />

          <TouchableOpacity
            style={[
              styles.stepBtnSmall,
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
            <MaterialIcons name="add" size={18} color={theme.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Row 3: Sanctuary Reading Brightness (exact v2.0.0 structure) */}
      {brightnessPct !== null ? (
        <View style={[styles.sectionWrap, { borderTopColor: theme.outlineVariant + '30' }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionLabel, { color: theme.onSurface }]}>
              {t.brightnessTitle}
            </Text>
            <View style={styles.headerActions}>
              <Text style={[styles.sectionVal, { color: theme.onSurfaceVariant }]}>
                {`${brightnessPct}%`}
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
                  <Text style={[styles.resetText, { color: theme.primary }]}>
                    {t.brightnessReset}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <View style={styles.controlsRow}>
            <MaterialIcons name="brightness-low" size={19} color={theme.onSurfaceVariant} />
            <Slider
              style={styles.slider}
              minimumValue={8}
              maximumValue={100}
              step={1}
              value={brightnessPct}
              onValueChange={(val) => {
                const next = Math.min(100, Math.max(8, Math.round(val)));
                setBrightnessPct(next);
                setBrightnessOverridden(true);
                void setSanctuaryBrightness(next / 100);
              }}
              minimumTrackTintColor={theme.primary}
              maximumTrackTintColor={trackMaxTint}
              thumbTintColor={isIOS ? undefined : theme.primary}
            />
            <MaterialIcons name="brightness-high" size={20} color={theme.primary} />
          </View>
        </View>
      ) : null}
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
    backgroundColor: 'rgba(0,0,0,0.16)',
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
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    ...fonts.sansSemiBold,
    fontSize: 16,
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
  resetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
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
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slider: {
    flex: 1,
    height: 38,
  },
  sectionWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
  sectionVal: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
});
