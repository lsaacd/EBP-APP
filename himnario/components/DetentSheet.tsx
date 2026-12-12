/**
 * DetentSheet — a persistent (non-modal) bottom sheet that rests at one of a
 * few heights, like the Apple Maps search sheet.
 *
 * Only the header is draggable; the body below it scrolls normally. That keeps
 * the sheet drag and the list scroll from competing for the same touch.
 * The sheet is laid out at its tallest height and translated down, so the body
 * must add `maxHeight - snapHeights[index]` of bottom padding to stay reachable.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Extrapolation,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Gesture, GestureDetector, type GestureType } from 'react-native-gesture-handler';
import { sheetSnapTarget } from '../utils/gestureMotion';
import SheetGrabber from './SheetGrabber';

const SPRING = { damping: 30, stiffness: 260, mass: 1, overshootClamping: true };

type Props = {
  /** Resting heights in ascending order. */
  snapHeights: number[];
  index: number;
  onIndexChange: (index: number) => void;
  header: React.ReactNode;
  children: React.ReactNode;
  /** Optional extra gesture for the header, e.g. a horizontal swipe. */
  headerGesture?: GestureType;
  /** Rendered behind the content, clipped to the sheet's rounded shape. */
  background?: React.ReactNode;
  /** When set, smoothly crossfades from `background` (Liquid Glass) to this solid surface as the sheet rises to its top detent. */
  solidBackgroundColor?: string;
  /** Floats above the sheet's top-left edge and travels with it. */
  accessoryLeft?: React.ReactNode;
  /** Floats above the sheet's top-right edge and travels with it. */
  accessory?: React.ReactNode;
  /** Minimum distance (pt) from the bottom edge of the screen for floating accessories when the sheet is collapsed below the viewport. */
  accessoryFloor?: number;
  /** Place grabber neatly inside the top edge ('inside') or floating above ('floating'). */
  grabberPlacement?: 'floating' | 'inside';
  style?: StyleProp<ViewStyle>;
};

const OVERSHOOT = 60;

export default function DetentSheet({
  snapHeights,
  index,
  onIndexChange,
  header,
  children,
  headerGesture,
  background,
  solidBackgroundColor,
  accessoryLeft,
  accessory,
  accessoryFloor = 0,
  grabberPlacement = 'floating',
  style,
}: Props) {
  const maxHeight = snapHeights[snapHeights.length - 1];
  const minHeight = snapHeights[0];
  const midHeight = snapHeights.length >= 2 ? snapHeights[snapHeights.length - 2] : minHeight;
  const target = snapHeights[Math.max(0, Math.min(snapHeights.length - 1, index))];
  const height = useSharedValue(target);
  const dragStart = useSharedValue(0);

  useEffect(() => {
    height.value = withSpring(target, SPRING);
    return () => cancelAnimation(height);
  }, [height, target]);

  const pan = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .failOffsetX([-24, 24])
    .maxPointers(1)
    .onStart(() => {
      cancelAnimation(height);
      dragStart.value = height.value;
    })
    .onUpdate((event) => {
      const next = dragStart.value - event.translationY;
      // Rubber-band slightly past either end so the edges feel soft.
      if (next > maxHeight) height.value = maxHeight + (next - maxHeight) * 0.18;
      else if (next < minHeight) height.value = minHeight - (minHeight - next) * 0.18;
      else height.value = next;
    })
    .onEnd((event) => {
      const next = sheetSnapTarget(height.value, event.velocityY, snapHeights);
      height.value = withSpring(snapHeights[next], SPRING);
      runOnJS(onIndexChange)(next);
    });

  const gesture = headerGesture ? Gesture.Race(pan, headerGesture) : pan;

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: maxHeight - height.value }],
  }));

  const accessoryStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.max(accessoryFloor, height.value) }],
  }), [accessoryFloor]);

  const solidBgStyle = useAnimatedStyle(() => {
    if (!solidBackgroundColor || maxHeight <= midHeight) {
      return { opacity: 0 };
    }
    const span = maxHeight - midHeight;
    return {
      opacity: interpolate(
        height.value,
        [midHeight + span * 0.14, midHeight + span * 0.84],
        [0, 1],
        Extrapolation.CLAMP,
      ),
    };
  }, [solidBackgroundColor, midHeight, maxHeight]);

  return (
    <>
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.container,
          { height: maxHeight + OVERSHOOT, marginBottom: -OVERSHOOT },
          sheetStyle,
        ]}
      >
        <View style={[styles.sheet, { paddingBottom: OVERSHOOT }, style]}>
          {(background || solidBackgroundColor) ? (
            <View pointerEvents="none" style={styles.background}>
              {background}
              {solidBackgroundColor ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: solidBackgroundColor },
                    solidBgStyle,
                  ]}
                />
              ) : null}
            </View>
          ) : null}
          <GestureDetector gesture={gesture}>
            <View collapsable={false}>
              {grabberPlacement === 'inside' ? (
                <View style={styles.insideGrabberWrap}>
                  <View style={styles.insideGrabberPill} />
                </View>
              ) : (
                <SheetGrabber interactive />
              )}
              {header}
            </View>
          </GestureDetector>
          <View style={styles.body}>{children}</View>
        </View>
      </Animated.View>

      {(accessoryLeft || accessory) ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.accessoryRow,
            accessoryLeft ? styles.accessoryRowSpread : undefined,
            accessoryStyle,
          ]}
        >
          {accessoryLeft ? <View pointerEvents="box-none">{accessoryLeft}</View> : null}
          {accessory ? <View pointerEvents="box-none">{accessory}</View> : null}
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  accessoryRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  accessoryRowSpread: {
    justifyContent: 'space-between',
  },
  background: {
    ...StyleSheet.absoluteFill,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    overflow: 'hidden',
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    shadowColor: '#000000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -4 },
    elevation: 18,
  },
  body: {
    flex: 1,
  },
  insideGrabberWrap: {
    width: '100%',
    paddingTop: 9,
    paddingBottom: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insideGrabberPill: {
    width: 38,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(130, 128, 122, 0.42)',
  },
});
