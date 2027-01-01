/**
 * toast — Single-slot bottom Liquid Glass capsule notifications over `sonner-native`
 * (modeled after Oyelo's native SwiftUI `undoBar`).
 *
 * - Always reuses one fixed toast ID so rapid taps update cleanly in place (zero stacking).
 * - Anchored cleanly above the bottom tab bar (or flush above MiniPlayer when active).
 * - Every toast includes an instant `×` dismiss control; Undo capsules run 4.6 s with a
 *   clean borderless bold Undo CTA and reversible flip-in-place behavior.
 * - Safe no-op on non-UI/test environments and pairs subtle semantic haptics.
 */
import React from 'react';
import { Platform } from 'react-native';
import { toast } from 'sonner-native';
import ToastCapsule, { type ToastCapsuleVariant } from '../components/ToastCapsule';
import * as Haptics from './haptics';

const SINGLE_TOAST_ID = 'ebp-status-capsule';
let toastSequence = 0;

function dismissCurrentToast() {
  try {
    toast.dismiss(SINGLE_TOAST_ID);
  } catch {
    // Ignore if Toaster is not mounted
  }
}

export interface UndoToastOptions {
  /** Visual variant for the current snackbar ('undo' default for removals, 'success' for additions). */
  variant?: Extract<ToastCapsuleVariant, 'undo' | 'success'>;
  /** If provided alongside `onRedo`, tapping Undo flips the snackbar so the user can fetch it back! */
  reversedMessage?: string;
  reversedVariant?: Extract<ToastCapsuleVariant, 'undo' | 'success'>;
  onRedo?: () => void;
}

export function showSuccessToast(message: string, description?: string) {
  if (Platform.OS !== 'web') {
    Haptics.haptic.success();
  }
  const duration = 2600;
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'success',
        message,
        description,
        durationMs: duration,
        toastKey: ++toastSequence,
        onDismiss: dismissCurrentToast,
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
  const duration = 2600;
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'info',
        message,
        description,
        durationMs: duration,
        toastKey: ++toastSequence,
        onDismiss: dismissCurrentToast,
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
  const duration = 3400;
  try {
    toast.custom(
      React.createElement(ToastCapsule, {
        variant: 'error',
        message,
        description,
        durationMs: duration,
        toastKey: ++toastSequence,
        onDismiss: dismissCurrentToast,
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
  options?: UndoToastOptions,
) {
  if (Platform.OS !== 'web') {
    if (options?.variant === 'success') {
      Haptics.haptic.success();
    } else {
      Haptics.haptic.impact();
    }
  }
  const variant = options?.variant ?? 'undo';
  const duration = 4600;
  const present = (
    currentVariant: Extract<ToastCapsuleVariant, 'undo' | 'success'>,
    currentMessage: string,
    actionFn: () => void,
    oppositeVariant?: Extract<ToastCapsuleVariant, 'undo' | 'success'>,
    oppositeMessage?: string,
    oppositeFn?: () => void,
  ) => {
    try {
      toast.custom(
        React.createElement(ToastCapsule, {
          variant: currentVariant,
          message: currentMessage,
          description,
          durationMs: duration,
          toastKey: ++toastSequence,
          onDismiss: dismissCurrentToast,
          action: {
            label: undoLabel,
            onPress: () => {
              if (Platform.OS !== 'web') {
                Haptics.haptic.tap();
              }
              actionFn();
              if (oppositeMessage && oppositeFn) {
                present(
                  oppositeVariant ?? (currentVariant === 'undo' ? 'success' : 'undo'),
                  oppositeMessage,
                  oppositeFn,
                  currentVariant,
                  currentMessage,
                  actionFn,
                );
              } else {
                toast.dismiss(SINGLE_TOAST_ID);
              }
            },
          },
        }),
        { id: SINGLE_TOAST_ID, duration },
      );
    } catch {
      // Ignore if Toaster is not mounted
    }
  };

  present(
    variant,
    message,
    onUndo,
    options?.reversedVariant,
    options?.reversedMessage,
    options?.onRedo,
  );
}
