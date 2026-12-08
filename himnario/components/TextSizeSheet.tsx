/**
 * TextSizeSheet — Compact floating Liquid Glass hover popover anchored directly
 * above the bottom `AA TEXTO | OSCURO` reader bar (iOS) and compact M3 sheet (Android).
 *
 * Designed so the live hymn directly behind the popover resizes, adjusts line spacing,
 * and brightens/dims visibly in real time without a redundant preview card:
 *   1. Compact Font Size row (`A−` · smooth 12–64 px slider · `A+` + `px` badge & Reset pill)
 *   2. Compact `Interlineado` row (`−` · `1.65×` · `+`)
 *   3. Slim Sanctuary Reading Brightness row (`sun.min` · slider · `sun.max.fill` + Auto reset pill)
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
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
import GlassSurface from './GlassSurface';
import SheetGrabber from './SheetGrabber';
import AppMenuIcon from './AppMenuIcon';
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
    ? iosPillBottom + 55 + resolvedMiniPlayerHeight + 10
    : iosPillBottom + 54 + 10;

  const currentPx = Math.min(MAX_PX, Math.max(MIN_PX, Math.round(BASE_PX * fontSizeMultiplier)));
  const lastHapticPx = useRef(currentPx);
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

  const stepLeading = (delta: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = Math.round((lineHeightMultiplier + delta) * 20) / 20;
    const clamped = Math.min(
      MAX_LINE_HEIGHT_MULTIPLIER,
      Math.max(MIN_LINE_HEIGHT_MULTIPLIER, next),
    );
    setLineHeightMultiplier(clamped);
  };

  const { height: windowHeight } = useWindowDimensions();
  const travel = isIOS ? 180 : Math.max(300, windowHeight * 0.45);
  const progress = useSharedValue(1);
  const dragOrigin = useSharedValue(0);
  const spring = isIOS
    ? { damping: 28, stiffness: 340, mass: 0.85, overshootClamping: true }
    : { damping: 28, stiffness: 240, mass: 1, overshootClamping: true };

  const finishClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const animateClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    progress.value = withSpring(1, spring, (finished) => {
      if (finished) runOnJS(finishClose)();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishClose, progress]);

  useEffect(() => {
    if (visible) {
      progress.value = 1;
      progress.value = withSpring(0, spring);
    } else {
      progress.value = 1;
    }
    return () => cancelAnimation(progress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const backdropPan = buildSheetPanGesture({
    progress,
    dragOrigin,
    travel,
    onFinishDismiss: finishClose,
    collapseRatio: 0.36,
  });

  const headerPan = buildSheetPanGesture({
    progress,
    dragOrigin,
    travel,
    onFinishDismiss: finishClose,
    collapseRatio: 0.36,
  });

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, 1 - progress.value)),
  }));

  const popoverAnimStyle = useAnimatedStyle(() => {
    if (isIOS) {
      const p = Math.max(0, Math.min(1.2, progress.value));
      return {
        opacity: Math.max(0, Math.min(1, 1 - p * 0.95)),
        transform: [
          { translateY: p * 24 },
          { scale: 1 - Math.min(1, p) * 0.045 },
        ],
      };
    }
    return {
      transform: [{ translateY: progress.value * travel }],
    };
  });

  const isDefaultTypography =
    currentPx === BASE_PX &&
    Math.abs(lineHeightMultiplier - DEFAULT_LINE_HEIGHT_MULTIPLIER) < 0.01;
  const canDecreaseLeading = lineHeightMultiplier > MIN_LINE_HEIGHT_MULTIPLIER + 0.005;
  const canIncreaseLeading = lineHeightMultiplier < MAX_LINE_HEIGHT_MULTIPLIER - 0.005;

  const chipBg = isDarkMode ? 'rgba(255,255,255,0.11)' : 'rgba(110,22,25,0.08)';
  const subtlePillBg = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(23,18,17,0.06)';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.11)' : 'rgba(23,18,17,0.09)';
  const trackMaxTint = isDarkMode ? 'rgba(255,255,255,0.20)' : 'rgba(23,18,17,0.14)';
  const accentColor = isDarkMode ? '#FCF9F2' : theme.primary;

  const content = (
    <View style={styles.inner}>
      {/* Row 1 Header: Title + live px badge + Reset pill */}
      <GestureDetector gesture={headerPan}>
        <View style={styles.headerRow}>
          <View style={styles.titleGroup}>
            <Text style={[styles.title, { color: theme.onSurface }]} numberOfLines={1}>
              {t.textSizeTitle}
            </Text>
            <View style={[styles.valueBadge, { backgroundColor: subtlePillBg }]}>
              <Text style={[styles.valueBadgeText, { color: theme.onSurfaceVariant }]}>
                {`${currentPx} px`}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.resetPill,
              {
                backgroundColor: isDefaultTypography ? subtlePillBg : chipBg,
                opacity: isDefaultTypography ? 0.42 : 1,
              },
            ]}
            disabled={isDefaultTypography}
            activeOpacity={0.7}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              applyPx(BASE_PX, false);
              setLineHeightMultiplier(DEFAULT_LINE_HEIGHT_MULTIPLIER);
            }}
          >
            <Text
              style={[
                styles.resetText,
                { color: isDefaultTypography ? theme.onSurfaceVariant : accentColor },
              ]}
            >
              {t.textSizeReset}
            </Text>
          </TouchableOpacity>
        </View>
      </GestureDetector>

      {/* Row 1 Controls: Compact A− [Slider] A+ */}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={[
            styles.stepBtn,
            {
              backgroundColor: subtlePillBg,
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
          <Text style={[styles.stepLabelSmall, { color: accentColor }]}>A−</Text>
        </TouchableOpacity>

        <Slider
          style={styles.slider}
          minimumValue={MIN_PX}
          maximumValue={MAX_PX}
          step={1}
          value={currentPx}
          onValueChange={(val) => applyPx(val, true)}
          minimumTrackTintColor={accentColor}
          maximumTrackTintColor={trackMaxTint}
          thumbTintColor={isIOS ? undefined : accentColor}
        />

        <TouchableOpacity
          style={[
            styles.stepBtn,
            {
              backgroundColor: subtlePillBg,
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
          <Text style={[styles.stepLabelLarge, { color: accentColor }]}>A+</Text>
        </TouchableOpacity>
      </View>

      {/* Row 2: Compact Interlineado (− 1.65× +) */}
      <View style={[styles.sectionRow, { borderTopColor: dividerColor }]}>
        <View style={styles.leadingLabelWrap}>
          <AppMenuIcon
            ios="arrow.up.and.down.text.horizontal"
            android="format-line-spacing"
            size={16}
            containerSize={18}
            color={accentColor}
          />
          <Text style={[styles.rowLabel, { color: theme.onSurface }]} numberOfLines={1}>
            {t.lineSpacingTitle}
          </Text>
        </View>

        <View style={[styles.stepperCapsule, { backgroundColor: subtlePillBg }]}>
          <TouchableOpacity
            style={[styles.stepperBtn, !canDecreaseLeading && { opacity: 0.32 }]}
            disabled={!canDecreaseLeading}
            activeOpacity={0.65}
            onPress={() => stepLeading(-0.05)}
            accessibilityRole="button"
            accessibilityLabel={t.lineSpacingDecrease}
          >
            <AppMenuIcon
              ios="minus"
              android="remove"
              size={15}
              containerSize={16}
              weight="semibold"
              color={accentColor}
            />
          </TouchableOpacity>

          <View style={[styles.stepperDivider, { backgroundColor: dividerColor }]} />

          <Text style={[styles.leadingReadout, { color: theme.onSurface }]}>
            {`${lineHeightMultiplier.toFixed(2)}×`}
          </Text>

          <View style={[styles.stepperDivider, { backgroundColor: dividerColor }]} />

          <TouchableOpacity
            style={[styles.stepperBtn, !canIncreaseLeading && { opacity: 0.32 }]}
            disabled={!canIncreaseLeading}
            activeOpacity={0.65}
            onPress={() => stepLeading(0.05)}
            accessibilityRole="button"
            accessibilityLabel={t.lineSpacingIncrease}
          >
            <AppMenuIcon
              ios="plus"
              android="add"
              size={15}
              containerSize={16}
              weight="semibold"
              color={accentColor}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Row 3: Slim Sanctuary Reading Brightness Row */}
      {brightnessPct !== null ? (
        <View style={[styles.brightnessBlock, { borderTopColor: dividerColor }]}>
          <View style={styles.controlsRow}>
            <AppMenuIcon
              ios="sun.min"
              android="brightness-low"
              size={16}
              containerSize={18}
              color={theme.onSurfaceVariant}
            />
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
              minimumTrackTintColor={accentColor}
              maximumTrackTintColor={trackMaxTint}
              thumbTintColor={isIOS ? undefined : accentColor}
            />
            <AppMenuIcon
              ios="sun.max.fill"
              android="brightness-high"
              size={18}
              containerSize={20}
              color={accentColor}
            />
            {brightnessOverridden ? (
              <TouchableOpacity
                style={[styles.autoPill, { backgroundColor: chipBg }]}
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
                <Text style={[styles.autoPillText, { color: accentColor }]}>
                  {t.brightnessReset}
                </Text>
              </TouchableOpacity>
            ) : null}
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
        <View style={styles.overlay}>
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

          <Animated.View pointerEvents="box-none" style={[styles.sheetHost, popoverAnimStyle]}>
            {isIOS ? (
              <View
                pointerEvents="box-none"
                style={[
                  styles.iosPopoverWrap,
                  { marginBottom: iosPopoverBottom },
                ]}
              >
                <GlassSurface
                  intensity={68}
                  glassEffectStyle="regular"
                  style={[
                    styles.iosPopover,
                    {
                      shadowColor: '#000000',
                      shadowOpacity: isDarkMode ? 0.46 : 0.14,
                    },
                  ]}
                >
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
        </View>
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
  // Near-clear iOS backdrop so live hymn typography & brightness changes show clearly behind the Liquid Glass popover
  iosBackdropBg: {
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  androidBackdropBg: {
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  sheetHost: {
    width: '100%',
  },
  iosPopoverWrap: {
    marginHorizontal: 16,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  iosPopover: {
    borderRadius: 24,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    width: '100%',
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
  },
  androidSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    elevation: 16,
    maxWidth: 540,
    width: '100%',
    alignSelf: 'center',
  },
  inner: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  title: {
    ...fonts.sansSemiBold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  valueBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  valueBadgeText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  resetPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabelSmall: {
    ...fonts.sansBold,
    fontSize: 13,
    letterSpacing: -0.3,
  },
  stepLabelLarge: {
    ...fonts.sansBold,
    fontSize: 15.5,
    letterSpacing: -0.3,
  },
  slider: {
    flex: 1,
    height: 34,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 10,
  },
  leadingLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  rowLabel: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  stepperCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    height: 34,
    paddingHorizontal: 4,
  },
  stepperBtn: {
    width: 34,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperDivider: {
    width: StyleSheet.hairlineWidth,
    height: 16,
  },
  leadingReadout: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    minWidth: 52,
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  brightnessBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 9,
  },
  autoPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  autoPillText: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
  },
});
