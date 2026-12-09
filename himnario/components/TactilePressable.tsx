/**
 * TactilePressable — Spring-physics tactile wrapper powered by `pressto` (`PressableScale`)
 * on iOS/Android with a clean standard `Pressable` fallback on Web or when iOS Reduce Motion is active.
 */
import React from 'react';
import { Platform, Pressable, type Insets, type StyleProp, type ViewStyle } from 'react-native';
import { PressableScale } from 'pressto';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';

export interface TactilePressableProps {
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  hitSlop?: number | Insets;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link' | 'tab' | 'none';
  children: React.ReactNode;
}

export default function TactilePressable({
  onPress,
  onLongPress,
  disabled,
  hitSlop,
  style,
  accessibilityLabel,
  accessibilityRole = 'button',
  children,
}: TactilePressableProps) {
  const { reduceMotion } = useAccessibilityPrefs();

  if (Platform.OS === 'web' || reduceMotion) {
    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        hitSlop={hitSlop}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole={accessibilityRole}
        style={({ pressed }) => [style, pressed && !disabled && { opacity: 0.78 }]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      enabled={!disabled}
      hitSlop={hitSlop}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      style={style}
    >
      {children}
    </PressableScale>
  );
}
