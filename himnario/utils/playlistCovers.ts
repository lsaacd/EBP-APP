/**
 * Permanent on-device storage for custom playlist covers.
 *
 * `expo-image-picker` writes captured/picked images into temporary `Caches/`,
 * which iOS can evict at any time. Copying user-selected covers into
 * `FileSystem.documentDirectory + 'playlist-covers/'` keeps them durable on
 * device without cluttering Apple Photos, and lazy orphan pruning cleans up
 * deleted playlists' files on next launch while keeping Undo instant.
 */
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

const COVERS_SUBDIR = 'playlist-covers/';

function getCoversDir(): string | null {
  if (Platform.OS === 'web') return null;
  const base = FileSystem?.documentDirectory;
  if (!base || typeof base !== 'string') return null;
  return `${base}${COVERS_SUBDIR}`;
}

/** Copies a temporary ImagePicker URI into durable app document storage. */
export async function persistPlaylistCover(sourceUri: string): Promise<string> {
  const cleanUri = String(sourceUri || '').trim();
  if (!cleanUri) return '';
  const dir = getCoversDir();
  if (
    !dir ||
    typeof FileSystem?.makeDirectoryAsync !== 'function' ||
    typeof FileSystem?.copyAsync !== 'function'
  ) {
    return cleanUri;
  }
  // Already stored in our managed folder
  if (cleanUri.startsWith(dir)) return cleanUri;

  try {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    const extMatch = cleanUri.match(/\.([a-zA-Z0-9]{2,5})(?:[?#]|$)/);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const filename = `cover_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const destUri = `${dir}${filename}`;
    await FileSystem.copyAsync({ from: cleanUri, to: destUri });
    return destUri;
  } catch {
    // Fall back gracefully if copy fails
    return cleanUri;
  }
}

/** Deletes any managed cover files not referenced by any current playlist. */
export async function pruneOrphanPlaylistCovers(activeUris: readonly (string | undefined)[]): Promise<void> {
  const dir = getCoversDir();
  if (
    !dir ||
    typeof FileSystem?.getInfoAsync !== 'function' ||
    typeof FileSystem?.readDirectoryAsync !== 'function' ||
    typeof FileSystem?.deleteAsync !== 'function'
  ) {
    return;
  }
  try {
    const info = await FileSystem.getInfoAsync(dir);
    if (!info?.exists) return;
    const files = await FileSystem.readDirectoryAsync(dir);
    if (!Array.isArray(files) || files.length === 0) return;
    const keepSet = new Set(
      activeUris
        .filter((u): u is string => typeof u === 'string' && u.startsWith(dir))
        .map((u) => u.slice(dir.length)),
    );
    await Promise.all(
      files
        .filter((name) => !keepSet.has(name))
        .map((name) => FileSystem.deleteAsync(`${dir}${name}`, { idempotent: true }).catch(() => {})),
    );
  } catch {
    // Non-critical housekeeping
  }
}
