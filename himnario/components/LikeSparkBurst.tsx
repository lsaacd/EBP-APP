import React from 'react';
import { View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

const LIKE_SPARKS = [
  { angle: -90, ray: true, color: '#e11d48' },
  { angle: -45, ray: false, color: '#fb7185' },
  { angle: 0, ray: true, color: '#dc2626' },
  { angle: 45, ray: false, color: '#fda4af' },
  { angle: 90, ray: true, color: '#e11d48' },
  { angle: 135, ray: false, color: '#fb7185' },
  { angle: 180, ray: true, color: '#dc2626' },
  { angle: 225, ray: false, color: '#fda4af' },
] as const;

function LikeSparkItem({
  progress,
  angle,
  ray,
  color,
  compact,
}: {
  progress: SharedValue<number>;
  angle: number;
  ray: boolean;
  color: string;
  compact: boolean;
}) {
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const startR = compact ? (ray ? 10 : 8) : ray ? 13 : 11;
  const endR = compact ? (ray ? 21 : 18) : ray ? 27 : 24;

  const animStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const dist = interpolate(p, [0, 1], [startR, endR], Extrapolation.CLAMP);
    const opacity = interpolate(p, [0, 0.12, 0.65, 1], [0, 1, 0.9, 0], Extrapolation.CLAMP);
    const scale = interpolate(p, [0, 0.25, 1], [0.5, 1.05, 0.35], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [
        { translateX: cos * dist },
        { translateY: sin * dist },
        { rotate: `${angle + 90}deg` },
        { scale },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: compact ? (ray ? 2.2 : 3.4) : ray ? 2.6 : 4,
          height: compact ? (ray ? 6 : 3.4) : ray ? 7.5 : 4,
          borderRadius: 2,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

/** YouTube-style 8-spark Sacred Ink crimson radial burst behind the Like thumb. */
export default function LikeSparkBurst({
  progress,
  compact = false,
}: {
  progress: SharedValue<number>;
  compact?: boolean;
}) {
  const boxSize = compact ? 52 : 68;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: boxSize,
        height: boxSize,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {LIKE_SPARKS.map((s) => (
        <LikeSparkItem
          key={s.angle}
          progress={progress}
          angle={s.angle}
          ray={s.ray}
          color={s.color}
          compact={compact}
        />
      ))}
    </View>
  );
}
