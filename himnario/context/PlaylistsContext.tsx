import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { pruneOrphanPlaylistCovers } from '../utils/playlistCovers';
import { preserveLocalPlaylistCovers } from '../utils/playlistSyncMerge';

const STORAGE_KEY = '@himnario_playlists';

export interface Playlist {
  id: string;
  name: string;
  hymnIds: string[];
  createdAt: number;
  coverUri?: string;
}

interface PlaylistsContextType {
  playlists: Playlist[];
  createPlaylist: (name: string, coverUri?: string, initialHymnIds?: string[]) => Playlist | null;
  importPlaylist: (name: string, hymnIds: string[]) => Playlist | null;
  restorePlaylist: (playlist: Playlist) => void;
  deletePlaylist: (id: string) => void;
  updatePlaylistName: (id: string, name: string) => void;
  updatePlaylistCover: (id: string, coverUri?: string) => void;
  updatePlaylistDetails: (
    id: string,
    updates: { name?: string; coverUri?: string | null },
  ) => void;
  addHymnToPlaylist: (playlistId: string, hymnId: string) => void;
  addHymnsToPlaylist: (playlistId: string, hymnIds: string[]) => string[];
  removeHymnFromPlaylist: (playlistId: string, hymnId: string) => void;
  removeHymnsFromPlaylist: (playlistId: string, hymnIds: string[]) => void;
  reorderPlaylistHymns: (playlistId: string, nextHymnIds: string[]) => void;
  isHymnInPlaylist: (playlistId: string, hymnId: string) => boolean;
  setAllPlaylists: (next: Playlist[]) => void;
}

const PlaylistsContext = createContext<PlaylistsContextType>({
  playlists: [],
  createPlaylist: () => null,
  importPlaylist: () => null,
  restorePlaylist: () => {},
  deletePlaylist: () => {},
  updatePlaylistName: () => {},
  updatePlaylistCover: () => {},
  updatePlaylistDetails: () => {},
  addHymnToPlaylist: () => {},
  addHymnsToPlaylist: () => [],
  removeHymnFromPlaylist: () => {},
  removeHymnsFromPlaylist: () => {},
  reorderPlaylistHymns: () => {},
  isHymnInPlaylist: () => false,
  setAllPlaylists: () => {},
});

export function PlaylistsProvider({ children }: { children: React.ReactNode }) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const playlistsRef = useRef<Playlist[]>([]);
  const mutatedBeforeHydrateRef = useRef(false);

  // Load persisted playlists on mount
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (mutatedBeforeHydrateRef.current || !raw) return;
        try {
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return;
          playlistsRef.current = parsed;
          setPlaylists(parsed);
          void pruneOrphanPlaylistCovers(parsed.map((p: Playlist) => p?.coverUri));
        } catch {}
      })
      .catch(() => {});
  }, []);

  const commitPlaylists = useCallback((updater: (prev: Playlist[]) => Playlist[]) => {
    mutatedBeforeHydrateRef.current = true;
    const next = updater(playlistsRef.current);
    playlistsRef.current = next;
    setPlaylists(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const createPlaylist = useCallback(
    (name: string, coverUri?: string, initialHymnIds?: string[]): Playlist | null => {
      const cleanName = name.trim().slice(0, 100);
      if (!cleanName) return null;
      const uniqueIds = Array.from(
        new Set(
          (Array.isArray(initialHymnIds) ? initialHymnIds : [])
            .map((id) => String(id).trim())
            .filter(Boolean),
        ),
      ).slice(0, 200);
      const newPlaylist: Playlist = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
        name: cleanName,
        hymnIds: uniqueIds,
        createdAt: Date.now(),
        ...(coverUri ? { coverUri } : {}),
      };
      commitPlaylists(prev => [...prev, newPlaylist]);
      return newPlaylist;
    },
    [commitPlaylists],
  );

  const importPlaylist = useCallback((name: string, hymnIds: string[]): Playlist | null => {
    const cleanName = name.trim().slice(0, 100);
    if (!cleanName) return null;
    const uniqueIds = Array.from(
      new Set(
        (Array.isArray(hymnIds) ? hymnIds : [])
          .map((id) => String(id).trim())
          .filter(Boolean),
      ),
    ).slice(0, 200);
    const newPlaylist: Playlist = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      name: cleanName,
      hymnIds: uniqueIds,
      createdAt: Date.now(),
    };
    commitPlaylists(prev => [...prev, newPlaylist]);
    return newPlaylist;
  }, [commitPlaylists]);

  const restorePlaylist = useCallback((playlist: Playlist) => {
    commitPlaylists(prev => (prev.some(p => p.id === playlist.id) ? prev : [...prev, playlist]));
  }, [commitPlaylists]);

  const deletePlaylist = useCallback((id: string) => {
    commitPlaylists(prev => prev.filter(p => p.id !== id));
  }, [commitPlaylists]);

  const updatePlaylistName = useCallback((id: string, name: string) => {
    const cleanName = name.trim().slice(0, 100);
    if (!cleanName) return;
    commitPlaylists(prev => prev.map(p => p.id === id ? { ...p, name: cleanName } : p));
  }, [commitPlaylists]);

  const updatePlaylistCover = useCallback((id: string, coverUri?: string) => {
    const cleanUri = typeof coverUri === 'string' ? coverUri.trim() : '';
    commitPlaylists(prev =>
      prev.map(p => {
        if (p.id !== id) return p;
        if (!cleanUri) {
          const { coverUri: _removed, ...rest } = p;
          return rest;
        }
        return { ...p, coverUri: cleanUri };
      }),
    );
  }, [commitPlaylists]);

  const updatePlaylistDetails = useCallback(
    (id: string, updates: { name?: string; coverUri?: string | null }) => {
      commitPlaylists(prev =>
        prev.map(p => {
          if (p.id !== id) return p;
          let next: Playlist = { ...p };
          if (typeof updates.name === 'string') {
            const cleanName = updates.name.trim().slice(0, 100);
            if (cleanName) next.name = cleanName;
          }
          if (updates.coverUri !== undefined) {
            const cleanUri =
              typeof updates.coverUri === 'string' ? updates.coverUri.trim() : '';
            if (cleanUri) {
              next.coverUri = cleanUri;
            } else {
              const { coverUri: _removed, ...rest } = next;
              next = rest;
            }
          }
          return next;
        }),
      );
    },
    [commitPlaylists],
  );

  const addHymnToPlaylist = useCallback((playlistId: string, hymnId: string) => {
    commitPlaylists(prev => prev.map(p => {
      if (p.id === playlistId && !p.hymnIds.includes(hymnId)) {
        return { ...p, hymnIds: [...p.hymnIds, hymnId] };
      }
      return p;
    }));
  }, [commitPlaylists]);

  const addHymnsToPlaylist = useCallback(
    (playlistId: string, hymnIds: string[]): string[] => {
      const target = playlistsRef.current.find((p) => p.id === playlistId);
      if (!target || !hymnIds.length) return [];
      const existing = new Set(target.hymnIds);
      const added = Array.from(new Set(hymnIds.map(String))).filter(
        (id) => id && !existing.has(id),
      );
      if (!added.length) return [];
      commitPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId ? { ...p, hymnIds: [...p.hymnIds, ...added] } : p,
        ),
      );
      return added;
    },
    [commitPlaylists],
  );

  const removeHymnFromPlaylist = useCallback((playlistId: string, hymnId: string) => {
    commitPlaylists(prev => prev.map(p => {
      if (p.id === playlistId) {
        return { ...p, hymnIds: p.hymnIds.filter(id => id !== hymnId) };
      }
      return p;
    }));
  }, [commitPlaylists]);

  const removeHymnsFromPlaylist = useCallback(
    (playlistId: string, hymnIds: string[]) => {
      if (!hymnIds.length) return;
      const removeSet = new Set(hymnIds.map(String));
      commitPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId
            ? { ...p, hymnIds: p.hymnIds.filter((id) => !removeSet.has(id)) }
            : p,
        ),
      );
    },
    [commitPlaylists],
  );

  const reorderPlaylistHymns = useCallback(
    (playlistId: string, nextHymnIds: string[]) => {
      const seen = new Set<string>();
      const cleaned: string[] = [];
      for (const raw of nextHymnIds) {
        const s = String(raw).trim();
        if (s && !seen.has(s)) {
          seen.add(s);
          cleaned.push(s);
        }
      }
      commitPlaylists((prev) =>
        prev.map((p) => (p.id === playlistId ? { ...p, hymnIds: cleaned } : p)),
      );
    },
    [commitPlaylists],
  );

  const isHymnInPlaylist = useCallback((playlistId: string, hymnId: string) => {
    const playlist = playlists.find(p => p.id === playlistId);
    return playlist ? playlist.hymnIds.includes(hymnId) : false;
  }, [playlists]);

  const setAllPlaylists = useCallback((next: Playlist[]) => {
    commitPlaylists(prev =>
      preserveLocalPlaylistCovers(Array.isArray(next) ? next : [], prev),
    );
  }, [commitPlaylists]);

  return (
    <PlaylistsContext.Provider value={{
      playlists,
      createPlaylist,
      importPlaylist,
      restorePlaylist,
      deletePlaylist,
      updatePlaylistName,
      updatePlaylistCover,
      updatePlaylistDetails,
      addHymnToPlaylist,
      addHymnsToPlaylist,
      removeHymnFromPlaylist,
      removeHymnsFromPlaylist,
      reorderPlaylistHymns,
      isHymnInPlaylist,
      setAllPlaylists,
    }}>
      {children}
    </PlaylistsContext.Provider>
  );
}

export const usePlaylists = () => useContext(PlaylistsContext);
