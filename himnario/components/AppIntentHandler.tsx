/**
 * AppIntentHandler — Single root consumer for Apple App Intents (Siri, Shortcuts, Spotlight).
 *
 * Mounts inside RootLayout below navigation & context providers. Syncs the hymnal catalog
 * into Siri/Spotlight and routes pending & live invocations (`openHymn`, `showDailyVerse`,
 * `openChurches`) safely via Expo Router, dequeuing each invocation after handling.
 */
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import * as AppIntents from 'expo-app-intents';
import { useLanguage } from '../context/LanguageContext';
import { useFavorites } from '../context/FavoritesContext';
import { useRecentHymns } from '../context/RecentHymnsContext';
import { syncHymnAppIntentsCatalog } from '../utils/appIntentsSync';

export default function AppIntentHandler() {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const { language } = useLanguage();
  const { favoriteIds } = useFavorites();
  const { recentIds } = useRecentHymns();

  // Keep Siri & Spotlight catalog in sync with user language, favorites, and recents.
  // Defer initial cold-launch sync until after the splash finishes, and debounce
  // subsequent hydration updates so all 761 hymns sync once instead of 3x during launch.
  const hasSyncedCatalogRef = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const delayMs = hasSyncedCatalogRef.current ? 600 : 3400;
    const timer = setTimeout(() => {
      hasSyncedCatalogRef.current = true;
      syncHymnAppIntentsCatalog(language, favoriteIds, recentIds);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [favoriteIds, language, recentIds]);

  AppIntents.useAppIntents(async (pendingIntents) => {
    for (const invocation of pendingIntents) {
      try {
        const fromSplash = pathnameRef.current === '/';
        if (invocation.name === 'openHymn') {
          const rawId = invocation.params?.hymnId;
          const hymnId = typeof rawId === 'string' ? rawId.trim() : '';
          if (hymnId) {
            if (fromSplash) router.replace('/(tabs)/home' as any);
            router.push(`/hymn/${encodeURIComponent(hymnId)}` as any);
          } else {
            router.replace('/(tabs)/hymns' as any);
          }
          await AppIntents.removePendingInvocationAsync(invocation.id);
        } else if (invocation.name === 'showDailyVerse') {
          router.replace('/(tabs)/home' as any);
          await AppIntents.removePendingInvocationAsync(invocation.id);
        } else if (invocation.name === 'openChurches') {
          if (fromSplash) router.replace('/(tabs)/home' as any);
          router.push('/churches' as any);
          await AppIntents.removePendingInvocationAsync(invocation.id);
        }
      } catch (error) {
        console.warn('[AppIntentHandler] failed to handle invocation:', invocation.id, error);
      }
    }
  });

  return null;
}
