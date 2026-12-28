import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export const HOME_QUICK_ACTION_TYPES = {
  search: 'com.elbuenpastor.quickaction.search',
  favorites: 'com.elbuenpastor.quickaction.favorites',
  churches: 'com.elbuenpastor.quickaction.churches',
  dailyVerse: 'com.elbuenpastor.quickaction.daily_verse',
} as const;

export type HomeQuickActionType =
  (typeof HOME_QUICK_ACTION_TYPES)[keyof typeof HOME_QUICK_ACTION_TYPES];

export interface HomeQuickActionItem {
  type: HomeQuickActionType;
  title: string;
  subtitle?: string;
  symbolName: string;
}

interface NativeHomeQuickActionsModule {
  consumePendingAction: () => string | null;
  setShortcutItems: (items: HomeQuickActionItem[]) => Promise<void>;
  addListener?: (
    eventName: 'onQuickAction',
    listener: (event: { type?: string }) => void,
  ) => { remove: () => void };
}

const nativeModule: NativeHomeQuickActionsModule | null =
  Platform.OS === 'ios'
    ? (requireOptionalNativeModule('HomeQuickActions') as NativeHomeQuickActionsModule | null)
    : null;

/**
 * Returns true on iOS binaries containing the native HomeQuickActions module
 * (Build #57+). Returns false on Android, Web, and older iOS builds.
 */
export function isHomeQuickActionsAvailable(): boolean {
  return Boolean(nativeModule);
}

export async function setHomeQuickActions(items: HomeQuickActionItem[]): Promise<void> {
  if (!nativeModule?.setShortcutItems) return;
  try {
    await nativeModule.setShortcutItems(items.slice(0, 4));
  } catch {
    // Safe no-op if unavailable
  }
}

export function consumePendingHomeQuickAction(): string | null {
  if (!nativeModule?.consumePendingAction) return null;
  try {
    return nativeModule.consumePendingAction() ?? null;
  } catch {
    return null;
  }
}

export function addHomeQuickActionListener(
  listener: (actionType: string) => void,
): { remove: () => void } {
  if (!nativeModule?.addListener) {
    return { remove: () => {} };
  }
  return nativeModule.addListener('onQuickAction', (event) => {
    const actionType = typeof event?.type === 'string' ? event.type.trim() : '';
    if (actionType) {
      listener(actionType);
    }
  });
}
