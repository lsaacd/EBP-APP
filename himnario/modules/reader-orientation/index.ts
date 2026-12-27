import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

export type ReaderOrientationMode =
  | 'portrait'
  | 'auto'
  | 'landscape'
  | 'landscapeLeft'
  | 'landscapeRight';

export type ReaderCurrentOrientation =
  | 'portrait'
  | 'landscapeLeft'
  | 'landscapeRight';

interface ReaderOrientationNativeModule {
  getCurrentOrientation(): ReaderCurrentOrientation;
  setMode(mode: ReaderOrientationMode): Promise<boolean>;
}

const nativeModule =
  Platform.OS === 'ios' || Platform.OS === 'android'
    ? requireOptionalNativeModule<ReaderOrientationNativeModule>('ReaderOrientation')
    : null;

export function isReaderOrientationSupported(): boolean {
  return Boolean(nativeModule?.setMode);
}

export function getCurrentReaderOrientation(): ReaderCurrentOrientation {
  if (!nativeModule?.getCurrentOrientation) return 'portrait';
  try {
    const val = nativeModule.getCurrentOrientation();
    if (val === 'landscapeLeft' || val === 'landscapeRight') return val;
    return 'portrait';
  } catch {
    return 'portrait';
  }
}

export async function setReaderOrientationMode(
  mode: ReaderOrientationMode,
): Promise<boolean> {
  if (!nativeModule?.setMode) return false;
  try {
    return await nativeModule.setMode(mode);
  } catch {
    return false;
  }
}
