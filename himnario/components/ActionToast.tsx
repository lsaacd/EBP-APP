import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import ToastCapsule from './ToastCapsule';

export interface ActionToastMessage {
  id: number;
  title: string;
  subtitle?: string;
  icon?: 'check' | 'photo' | 'pin';
}

interface ActionToastProps {
  toast: ActionToastMessage | null;
  topOffset?: number;
}

export default function ActionToast({ toast, topOffset = 14 }: ActionToastProps) {
  if (!toast) return null;

  const iconOverride =
    toast.icon === 'pin'
      ? {
          ios: 'mappin.circle.fill' as const,
          android: 'add-location-alt' as const,
        }
      : toast.icon === 'photo'
        ? {
            ios: 'photo.circle.fill' as const,
            android: 'add-photo-alternate' as const,
          }
        : undefined;

  return (
    <Animated.View
      key={toast.id}
      pointerEvents="none"
      entering={FadeInUp.springify().damping(20).stiffness(280).mass(0.75)}
      exiting={FadeOutUp.duration(200)}
      style={[styles.anchor, { top: topOffset }]}
    >
      <ToastCapsule
        variant="success"
        message={toast.title}
        description={toast.subtitle}
        iconOverride={iconOverride}
        toastKey={toast.id}
        horizontalInset={14}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 120,
  },
});
