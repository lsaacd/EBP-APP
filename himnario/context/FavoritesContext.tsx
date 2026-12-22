import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@himnario_favorites';

interface FavoritesContextType {
  favoriteIds: string[];
  isFavorite: (id: string) => boolean;
  addFavorite: (id: string) => void;
  addFavorites: (ids: string[]) => void;
  removeFavorite: (id: string) => void;
  removeFavorites: (ids: string[]) => void;
  toggleFavorite: (id: string) => void;
  setAllFavorites: (ids: string[]) => void;
}

const FavoritesContext = createContext<FavoritesContextType>({
  favoriteIds: [],
  isFavorite: () => false,
  addFavorite: () => {},
  addFavorites: () => {},
  removeFavorite: () => {},
  removeFavorites: () => {},
  toggleFavorite: () => {},
  setAllFavorites: () => {},
});

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const favoritesRef = useRef<string[]>([]);
  const mutatedBeforeHydrateRef = useRef(false);

  // Load persisted favorites on mount
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (mutatedBeforeHydrateRef.current || !raw) return;
        try {
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return;
          const clean = Array.from(new Set(parsed.map((x) => String(x)))).filter(Boolean);
          favoritesRef.current = clean;
          setFavoriteIds(clean);
        } catch {}
      })
      .catch(() => {});
  }, []);

  const addFavorite = useCallback((id: string) => {
    mutatedBeforeHydrateRef.current = true;
    const prev = favoritesRef.current;
    if (prev.includes(id)) return;
    const next = [...prev, id];
    favoritesRef.current = next;
    setFavoriteIds(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const addFavorites = useCallback((ids: string[]) => {
    if (!ids.length) return;
    mutatedBeforeHydrateRef.current = true;
    const prev = favoritesRef.current;
    const prevSet = new Set(prev);
    const toAppend = ids.map(String).filter((id) => id && !prevSet.has(id));
    if (!toAppend.length) return;
    const next = [...prev, ...Array.from(new Set(toAppend))];
    favoritesRef.current = next;
    setFavoriteIds(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const removeFavorite = useCallback((id: string) => {
    mutatedBeforeHydrateRef.current = true;
    const prev = favoritesRef.current;
    if (!prev.includes(id)) return;
    const next = prev.filter((x) => x !== id);
    favoritesRef.current = next;
    setFavoriteIds(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const removeFavorites = useCallback((ids: string[]) => {
    if (!ids.length) return;
    mutatedBeforeHydrateRef.current = true;
    const removeSet = new Set(ids.map(String));
    const prev = favoritesRef.current;
    const next = prev.filter((x) => !removeSet.has(x));
    if (next.length === prev.length) return;
    favoritesRef.current = next;
    setFavoriteIds(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    mutatedBeforeHydrateRef.current = true;
    const prev = favoritesRef.current;
    const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    favoritesRef.current = next;
    setFavoriteIds(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const setAllFavorites = useCallback((ids: string[]) => {
    mutatedBeforeHydrateRef.current = true;
    const clean = Array.from(new Set(ids.map((x) => String(x)))).filter(Boolean);
    favoritesRef.current = clean;
    setFavoriteIds(clean);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(clean)).catch(() => {});
  }, []);

  const isFavorite = useCallback((id: string) => favoriteIds.includes(id), [favoriteIds]);

  return (
    <FavoritesContext.Provider
      value={{
        favoriteIds,
        isFavorite,
        addFavorite,
        addFavorites,
        removeFavorite,
        removeFavorites,
        toggleFavorite,
        setAllFavorites,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export const useFavorites = () => useContext(FavoritesContext);
