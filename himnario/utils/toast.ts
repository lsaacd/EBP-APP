/**
 * toast — Single-slot bottom Liquid Glass snackbar notifications over `sonner-native`.
 *
 * - Always reuses one fixed toast ID so rapid taps update cleanly in place (zero stacking).
 * - Anchored cleanly above the bottom tab bar (or MiniPlayer when active).
 * - Undo snackbars run 4.2 s with a live countdown hairline and bold pill Undo CTA.
 * - Safe no-op on non-UI/test environments and pairs subtle semantic haptics.
 */
import React from 'react';
import { Platform } from 'react-native';
import { toast } from 'sonner-native';
import ToastCapsule from '../components/ToastCapsule';
import * as Haptics from './haptics';

const SINGLE_TOAST_ID = 'ebp-status-capsule';
let toastSequence = 0;

export function showSuccessToast(message: string, description?: string) {
  if (Platform.OS !== 'web') {
    Haptics.haptic.success();
  }
  const duration = 2200;
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'success',
        message,
        description,
        durationMs: duration,
        toastKey: ++toastSequence,
      }),
      { id: SINGLE_TOAST_ID, duration },
    );
  } catch {
    // Ignore if Toaster is not mounted in an isolated test harness
  }
}

export function showInfoToast(message: string, description?: string) {
  if (Platform.OS !== 'web') {
    Haptics.haptic.selection();
  }
  const duration = 2200;
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'info',
        message,
        description,
        durationMs: duration,
        toastKey: ++toastSequence,
      }),
      { id: SINGLE_TOAST_ID, duration },
    );
  } catch {
    // Ignore if Toaster is not mounted
  }
}

export function showErrorToast(message: string, description?: string) {
  if (Platform.OS !== 'web') {
    Haptics.haptic.error();
  }
  const duration = 3000;
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'error',
        message,
        description,
        durationMs: duration,
        toastKey: ++toastSequence,
      }),
      { id: SINGLE_TOAST_ID, duration },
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
  const duration = 4200;
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'undo',
        message,
        description,
        durationMs: duration,
        toastKey: ++toastSequence,
        action: {
          label: undoLabel,
          onPress: () => {
            Haptics.haptic.tap();
            onUndo();
            toast.dismiss(SINGLE_TOAST_ID);
          },
        },
      }),
      { id: SINGLE_TOAST_ID, duration },
    );
  } catch {
    // Ignore if Toaster is not mounted
  }
}
