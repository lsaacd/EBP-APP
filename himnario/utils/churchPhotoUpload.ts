import { requireOptionalNativeModule } from 'expo-modules-core';

const MAX_LONG_EDGE = 1400;
const RECOMPRESS_BASE64_THRESHOLD = 2_000_000; // ~1.5 MB decoded

async function encodeChurchPhotoBase64(
  manipulateAsync: any,
  SaveFormat: any,
  asset: { uri: string; width?: number | null; height?: number | null },
  es: boolean,
): Promise<string> {
  const w = asset.width || 0;
  const h = asset.height || 0;
  const actions: any[] = [];
  if (w > MAX_LONG_EDGE && w >= h) {
    actions.push({ resize: { width: MAX_LONG_EDGE } });
  } else if (h > MAX_LONG_EDGE && h > w) {
    actions.push({ resize: { height: MAX_LONG_EDGE } });
  } else if (!w && !h) {
    actions.push({ resize: { width: 1280 } });
  }

  let manipulated = await manipulateAsync(asset.uri, actions, {
    compress: 0.78,
    format: SaveFormat.JPEG,
    base64: true,
  });

  if (manipulated.base64 && manipulated.base64.length > RECOMPRESS_BASE64_THRESHOLD) {
    const fallbackResize = h > w ? { height: 1080 } : { width: 1080 };
    manipulated = await manipulateAsync(asset.uri, [{ resize: fallbackResize }], {
      compress: 0.65,
      format: SaveFormat.JPEG,
      base64: true,
    });
  }

  if (!manipulated.base64) {
    throw new Error(es ? 'No se pudo procesar la foto.' : 'Could not process photo.');
  }
  return manipulated.base64;
}

export interface PendingLocalPhoto {
  id: string;
  localUri: string;
}

export async function pickAndUploadChurchPhotos(options: {
  source: 'camera' | 'library';
  remainingSlots: number;
  uploadBase64: (base64: string) => Promise<string>;
  es: boolean;
  onLocalPicked?: (items: PendingLocalPhoto[]) => void;
  onOneUploaded?: (id: string, remoteUrl: string) => void;
  onOneFailed?: (id: string) => void;
}): Promise<string[]> {
  const { source, remainingSlots, uploadBase64, es, onLocalPicked, onOneUploaded, onOneFailed } = options;
  if (remainingSlots <= 0) return [];

  if (!requireOptionalNativeModule('ExponentImagePicker') || !requireOptionalNativeModule('ExpoImageManipulator')) {
    throw new Error(
      es
        ? 'Actualiza la aplicación a la última versión para usar la cámara y fototeca.'
        : 'Please update to the latest version of the app to use the camera and photo library.',
    );
  }

  const ImagePicker = await import('expo-image-picker');
  const { manipulateAsync, SaveFormat } = await import('expo-image-manipulator');

  let pickedAssets: { uri: string; width?: number | null; height?: number | null }[] = [];

  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error(
        es
          ? 'Permiso de cámara denegado. Actívalo en Ajustes para tomar fotos de la iglesia.'
          : 'Camera permission denied. Enable it in Settings to take church photos.',
      );
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      exif: false,
    });
    if (res.canceled || !res.assets?.length) return [];
    pickedAssets = res.assets.slice(0, 1);
  } else {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      throw new Error(
        es
          ? 'Permiso de fototeca denegado. Actívalo en Ajustes para elegir fotos de la iglesia.'
          : 'Photo library permission denied. Enable it in Settings to pick church photos.',
      );
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: remainingSlots > 1,
      selectionLimit: remainingSlots,
      quality: 0.85,
      exif: false,
    });
    if (res.canceled || !res.assets?.length) return [];
    pickedAssets = res.assets.slice(0, remainingSlots);
  }

  const jobs = pickedAssets.map((asset, idx) => ({
    id: `local-${Date.now()}-${idx}`,
    asset,
  }));
  onLocalPicked?.(jobs.map((j) => ({ id: j.id, localUri: j.asset.uri })));

  // Upload up to 2 photos in parallel while preserving original selection order.
  const results: (string | null)[] = new Array(jobs.length).fill(null);
  let cursor = 0;
  let firstError: unknown = null;

  const worker = async () => {
    while (cursor < jobs.length) {
      const idx = cursor++;
      const job = jobs[idx];
      try {
        const b64 = await encodeChurchPhotoBase64(manipulateAsync, SaveFormat, job.asset, es);
        const url = await uploadBase64(b64);
        results[idx] = url;
        onOneUploaded?.(job.id, url);
      } catch (err) {
        onOneFailed?.(job.id);
        if (!firstError) firstError = err;
      }
    }
  };

  const concurrency = Math.min(2, jobs.length);
  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const uploaded = results.filter((u): u is string => Boolean(u));
  if (uploaded.length === 0 && firstError) {
    throw firstError;
  }
  return uploaded;
}
