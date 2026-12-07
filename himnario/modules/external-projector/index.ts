import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

export interface ExternalProjectorSlide {
  header: string;
  stanzaLabel: string;
  lyrics: string;
  isCoro: boolean;
  dark: boolean;
  blank: boolean;
  footer?: string;
  scale?: number;
}

interface ExternalProjectorNativeModule {
  isConnected(): boolean;
  presentSlide(slide: ExternalProjectorSlide): Promise<boolean>;
  dismiss(): Promise<boolean>;
  addListener?: (
    eventName: 'onDisplayChange',
    listener: (ev: { connected: boolean }) => void,
  ) => { remove: () => void };
}

const nativeModule =
  Platform.OS === 'ios'
    ? requireOptionalNativeModule<ExternalProjectorNativeModule>('ExternalProjector')
    : null;

export function isExternalProjectorSupported(): boolean {
  return Boolean(nativeModule);
}

export function isExternalDisplayConnected(): boolean {
  if (!nativeModule?.isConnected) return false;
  try {
    return Boolean(nativeModule.isConnected());
  } catch {
    return false;
  }
}

export async function presentExternalSlide(
  slide: ExternalProjectorSlide,
): Promise<boolean> {
  if (!nativeModule?.presentSlide) return false;
  try {
    return await nativeModule.presentSlide(slide);
  } catch {
    return false;
  }
}

export async function dismissExternalProjector(): Promise<void> {
  if (!nativeModule?.dismiss) return;
  try {
    await nativeModule.dismiss();
  } catch {
    // Ignore teardown failures
  }
}

export function subscribeExternalDisplay(
  listener: (connected: boolean) => void,
): () => void {
  if (!nativeModule?.addListener) return () => {};
  try {
    const sub = nativeModule.addListener('onDisplayChange', (ev) => {
      listener(Boolean(ev?.connected));
    });
    return () => {
      try {
        sub?.remove?.();
      } catch {
        // Ignore cleanup failures
      }
    };
  } catch {
    return () => {};
  }
}
