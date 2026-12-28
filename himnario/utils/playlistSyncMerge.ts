/**
 * Pure sync helpers ensuring custom on-device playlist covers (`coverUri`)
 * remain strictly local:
 *  - Never uploaded to Cloudflare D1 / R2 in `PUT /sync` payloads.
 *  - Never wiped when cloud playlists are pulled down on sign-in or sync.
 */

export interface SyncablePlaylist {
  id: string;
  name: string;
  hymnIds: string[];
  createdAt: number;
  coverUri?: string;
}

/** Strips device-local `coverUri` before building or comparing cloud sync snapshots. */
export function stripLocalPlaylistCovers<T extends SyncablePlaylist>(
  playlists: readonly T[],
): Array<Omit<T, 'coverUri'>> {
  return playlists.map((p) => {
    const { coverUri: _localCover, ...cloudSafe } = p;
    return cloudSafe;
  });
}

/**
 * Re-attaches each playlist's existing device-local `coverUri` (matched by `id`)
 * whenever cloud playlists replace local state during sync.
 */
export function preserveLocalPlaylistCovers<T extends SyncablePlaylist>(
  incoming: readonly T[],
  existingLocal: readonly T[],
): T[] {
  if (!incoming.length) return [];
  const localCoverById = new Map<string, string>();
  for (const pl of existingLocal) {
    if (pl?.id && typeof pl.coverUri === 'string' && pl.coverUri.trim().length > 0) {
      localCoverById.set(pl.id, pl.coverUri);
    }
  }
  if (localCoverById.size === 0) return [...incoming];
  return incoming.map((pl) => {
    if (pl.coverUri && pl.coverUri.trim().length > 0) return pl;
    const savedLocal = localCoverById.get(pl.id);
    return savedLocal ? { ...pl, coverUri: savedLocal } : pl;
  });
}
