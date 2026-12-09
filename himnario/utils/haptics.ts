import { Platform } from 'react-native';
import * as NativeHaptics from 'expo-haptics';

export { ImpactFeedbackStyle, NotificationFeedbackType } from 'expo-haptics';

// Android uses visual touch feedback. Preserve existing iOS haptics.
export const impactAsync = (style?: NativeHaptics.ImpactFeedbackStyle) =>
  Platform.OS === 'ios' ? NativeHaptics.impactAsync(style) : Promise.resolve();
export const notificationAsync = (type?: NativeHaptics.NotificationFeedbackType) =>
  Platform.OS === 'ios' ? NativeHaptics.notificationAsync(type) : Promise.resolve();
export const selectionAsync = () =>
  Platform.OS === 'ios' ? NativeHaptics.selectionAsync() : Promise.resolve();

/**
 * Semantic haptic taxonomy (Kujun / Deargrain pattern) — consistent physical
 * weight across every interaction while remaining a safe no-op on Android/Web.
 */
export const haptic = {
  /** Tab switches, toggles, picker ticks, segmented controls */
  selection: () => {
    void selectionAsync().catch(() => {});
  },
  /** Opening/closing sheets, play/pause, lightweight taps */
  tap: () => {
    void impactAsync(NativeHaptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** Primary commits: favorite toggle, add to playlist, queue action */
  impact: () => {
    void impactAsync(NativeHaptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  /** Tactile detents: ruler major stops, slider boundaries */
  rigid: () => {
    void impactAsync(NativeHaptics.ImpactFeedbackStyle.Rigid).catch(() => {});
  },
  /** Operation succeeded: synced, saved, exported */
  success: () => {
    void notificationAsync(NativeHaptics.NotificationFeedbackType.Success).catch(() => {});
  },
  /** Destructive confirmation or boundary warning */
  warning: () => {
    void notificationAsync(NativeHaptics.NotificationFeedbackType.Warning).catch(() => {});
  },
  /** Failed action or validation error */
  error: () => {
    void notificationAsync(NativeHaptics.NotificationFeedbackType.Error).catch(() => {});
  },
};
