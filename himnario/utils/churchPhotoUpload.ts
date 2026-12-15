import { requireOptionalNativeModule } from 'expo-modules-core';

const MAX_LONG_EDGE = 1400;
const RECOMPRESS_PASS1_B64 = 1_900_000; // ~1.4 MB decoded
const RECOMPRESS_PASS2_B64 = 2_600_000; // ~1.95 MB decoded

const TERMINAL_UPLOAD_ERRORS = new Set([
  'rate_limited',
  'unauthorized',
  'forbidden',
  'email_unverified',
  'account_suspended',
  'photo_too_large',
  'payload_too_large',
  'invalid_photo',
  'invalid_photo_format',
  'auth_cancelled',
]);

function isTerminalUploadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.trim() : '';
  return TERMINAL_UPLOAD_ERRORS.has(msg);
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function renderDownsampledBase64(
  ImageManipulator: any,
  SaveFormat: any,
  uri: string,
  maxEdge: number,
  compress: number,
): Promise<string | null> {
  if (!ImageManipulator || typeof ImageManipulator.manipulate !== 'function') {
    return null;
  }
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: maxEdge,
    maxHeight: maxEdge,
  });
  let rendered: any = null;
  try {
    rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      compress,
      format: SaveFormat.JPEG,
      base64: true,
    });
    return saved?.base64 ?? null;
  } finally {
    try {
      rendered?.release?.();
    } catch {}
    try {
      context?.release?.();
    } catch {}
  }
}

async function encodeChurchPhotoBase64(
  manipulatorMod: any,
  asset: { uri: string; width?: number | null; height?: number | null },
  es: boolean,
): Promise<string> {
  const { ImageManipulator, manipulateAsync, SaveFormat } = manipulatorMod;

  // Prefer Expo SDK 58 hardware downsampling (`CGImageSourceCreateThumbnailAtIndex`)
  // so 48MP iPhone HEIC/JPEG photos never materialize a full bitmap in RAM.
  try {
    let b64 = await renderDownsampledBase64(
      ImageManipulator,
      SaveFormat,
      asset.uri,
      MAX_LONG_EDGE,
      0.78,
    );
    if (b64 && b64.length > RECOMPRESS_PASS1_B64) {
      b64 =
        (await renderDownsampledBase64(
          ImageManipulator,
          SaveFormat,
          asset.uri,
          1080,
          0.65,
        )) ?? b64;
    }
    if (b64 && b64.length > RECOMPRESS_PASS2_B64) {
      b64 =
        (await renderDownsampledBase64(
          ImageManipulator,
          SaveFormat,
          asset.uri,
          860,
          0.55,
        )) ?? b64;
    }
    if (b64) return b64;
  } catch {
    // Fall back to legacy manipulateAsync below.
  }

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
    compress: 0.76,
    format: SaveFormat.JPEG,
    base64: true,
  });

  if (manipulated.base64 && manipulated.base64.length > RECOMPRESS_PASS1_B64) {
    const fallbackResize = h > w ? { height: 1080 } : { width: 1080 };
    manipulated = await manipulateAsync(asset.uri, [{ resize: fallbackResize }], {
      compress: 0.64,
      format: SaveFormat.JPEG,
      base64: true,
    });
  }

  if (manipulated.base64 && manipulated.base64.length > RECOMPRESS_PASS2_B64) {
    const smallResize = h > w ? { height: 860 } : { width: 860 };
    manipulated = await manipulateAsync(asset.uri, [{ resize: smallResize }], {
      compress: 0.54,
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

export interface ChurchPhotoBatchResult {
  uploaded: string[];
  total: number;
  failedCount: number;
  firstError: unknown;
}

/**
 * Pure sequential batch runner with automatic 1-time transient retry.
 * Preserves exact 1..N selection order and avoids iOS memory / mobile uplink contention.
 */
export async function runPhotoUploadBatch<T extends { id: string }>(
  jobs: T[],
  processOne: (job: T) => Promise<string>,
  options?: {
    onOneUploaded?: (id: string, remoteUrl: string) => void;
    onOneFailed?: (id: string, err: unknown) => void;
    onProgress?: (done: number, total: number) => void;
    retryDelayMs?: number;
  },
): Promise<ChurchPhotoBatchResult> {
  const uploaded: string[] = [];
  let failedCount = 0;
  let firstError: unknown = null;
  const total = jobs.length;
  const retryDelayMs = options?.retryDelayMs ?? 600;

  for (let i = 0; i < total; i += 1) {
    const job = jobs[i];
    options?.onProgress?.(i + 1, total);

    let lastErr: unknown = null;
    let url: string | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        url = await processOne(job);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (attempt === 0 && !isTerminalUploadError(err)) {
          if (retryDelayMs > 0) await waitMs(retryDelayMs);
          continue;
        }
        break;
      }
    }

    if (url) {
      uploaded.push(url);
      options?.onOneUploaded?.(job.id, url);
    } else {
      failedCount += 1;
      if (!firstError) firstError = lastErr;
      options?.onOneFailed?.(job.id, lastErr);
    }
  }

  return { uploaded, total, failedCount, firstError };
}

export async function pickAndUploadChurchPhotos(options: {
  source: 'camera' | 'library';
  remainingSlots: number;
  uploadBase64: (base64: string) => Promise<string>;
  es: boolean;
  onLocalPicked?: (items: PendingLocalPhoto[]) => void;
  onOneUploaded?: (id: string, remoteUrl: string) => void;
  onOneFailed?: (id: string, err?: unknown) => void;
  onProgress?: (current: number, total: number) => void;
}): Promise<ChurchPhotoBatchResult> {
  const {
    source,
    remainingSlots,
    uploadBase64,
    es,
    onLocalPicked,
    onOneUploaded,
    onOneFailed,
    onProgress,
  } = options;
  if (remainingSlots <= 0) {
    return { uploaded: [], total: 0, failedCount: 0, firstError: null };
  }

  if (
    !requireOptionalNativeModule('ExponentImagePicker') ||
    !requireOptionalNativeModule('ExpoImageManipulator')
  ) {
    throw new Error(
      es
        ? 'Actualiza la aplicación a la última versión para usar la cámara y fototeca.'
        : 'Please update to the latest version of the app to use the camera and photo library.',
    );
  }

  const ImagePicker = await import('expo-image-picker');
  const manipulatorMod = await import('expo-image-manipulator');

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
      quality: 1,
      exif: false,
    });
    if (res.canceled || !res.assets?.length) {
      return { uploaded: [], total: 0, failedCount: 0, firstError: null };
    }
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
      orderedSelection: true,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode?.Current,
      shouldDownloadFromNetwork: true,
      quality: 1,
      exif: false,
    });
    if (res.canceled || !res.assets?.length) {
      return { uploaded: [], total: 0, failedCount: 0, firstError: null };
    }
    pickedAssets = res.assets.slice(0, remainingSlots);
  }

  const jobs = pickedAssets.map((asset, idx) => ({
    id: `local-${Date.now()}-${idx}`,
    asset,
  }));
  onLocalPicked?.(jobs.map((j) => ({ id: j.id, localUri: j.asset.uri })));

  const batch = await runPhotoUploadBatch(
    jobs,
    async (job) => {
      const b64 = await encodeChurchPhotoBase64(manipulatorMod, job.asset, es);
      return uploadBase64(b64);
    },
    {
      onOneUploaded,
      onOneFailed,
      onProgress,
    },
  );

  if (batch.uploaded.length === 0 && batch.firstError) {
    throw batch.firstError;
  }
  return batch;
}
