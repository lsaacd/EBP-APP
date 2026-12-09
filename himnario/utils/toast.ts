/**
 * toast — Single-slot compact Liquid Glass capsule notifications over `sonner-native`.
 *
 * Inspired by FrameKit's `StatusToastView` & Deargrain's Dynamic Island HUD:
 * - Always reuses one fixed toast ID so rapid taps update cleanly in place (zero stacking).
 * - Renders an auto-sized centered Liquid Glass capsule instead of full-width banners.
 * - Safe no-op on non-UI/test environments and pairs subtle semantic haptics.
 */
import React from 'react';
import { Platform } from 'react-native';
import { toast } from 'sonner-native';
import ToastCapsule from '../components/ToastCapsule';
import * as Haptics from './haptics';

const SINGLE_TOAST_ID = 'ebp-status-capsule';

export function showSuccessToast(message: string, description?: string) {
  if (Platform.OS !== 'web') {
    Haptics.haptic.success();
  }
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'success',
        message,
        description,
      }),
      { id: SINGLE_TOAST_ID, duration: 1800 },
    );
  } catch {
    // Ignore if Toaster is not mounted in an isolated test harness
  }
}

export function showInfoToast(message: string, description?: string) {
  if (Platform.OS !== 'web') {
    Haptics.haptic.selection();
  }
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'info',
        message,
        description,
      }),
      { id: SINGLE_TOAST_ID, duration: 1800 },
    );
  } catch {
    // Ignore if Toaster is not mounted
  }
}

export function showErrorToast(message: string, description?: string) {
  if (Platform.OS !== 'web') {
    Haptics.haptic.error();
  }
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'error',
        message,
        description,
      }),
      { id: SINGLE_TOAST_ID, duration: 2800 },
    );
  } catch {
    // Ignore if Toaster is not mounted
  }
}

export function showUndoToast(
  message: string,
  undoLabel: string,
  onUndo: () => void,
  description?: string,
) {
  Haptics.haptic.impact();
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'success',
        message,
        description,
        action: {
          label: undoLabel,
          onPress: () => {
            Haptics.haptic.tap();
            onUndo();
            toast.dismiss(SINGLE_TOAST_ID);
          },
        },
      }),
      { id: SINGLE_TOAST_ID, duration: 3600 },
    );
  } catch {
    // Ignore if Toaster is not mounted
  }
}
