/**
 * AppIntentHandler — Single root consumer for Apple App Intents (Siri, Shortcuts, Spotlight)
 * and native iOS Home Screen Quick Actions (`UIApplicationShortcutItem`).
 *
 * Mounts inside RootLayout below navigation & context providers. Syncs the hymnal catalog
 * into Siri/Spotlight, keeps localized Home Screen Quick Actions in sync with the active
 * app language, and routes both pending cold-launch and warm invocations safely via Expo Router.
 */
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import * as AppIntents from 'expo-app-intents';
import { useLanguage } from '../context/LanguageContext';
import { useFavorites } from '../context/FavoritesContext';
import { useRecentHymns } from '../context/RecentHymnsContext';
import { useNowPlaying } from '../context/NowPlayingContext';
import { syncHymnAppIntentsCatalog } from '../utils/appIntentsSync';
import { requestDismissLaunchSplash } from './LaunchSplashOverlay';
import {
  HOME_QUICK_ACTION_TYPES,
  addHomeQuickActionListener,
  consumePendingHomeQuickAction,
  isHomeQuickActionsAvailable,
  setHomeQuickActions,
} from '../modules/home-quick-actions';

export default function AppIntentHandler() {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const { language, t } = useLanguage();
  const { favoriteIds } = useFavorites();
  const { recentIds } = useRecentHymns();
  const { closeFullPlayer } = useNowPlaying();

  // Keep Siri & Spotlight catalog in sync with user language, favorites, and recents.
  // Defer initial cold-launch sync until after the splash finishes, and debounce
  // subsequent hydration updates so all 761 hymns sync once instead of 3x during launch.
  const hasSyncedCatalogRef = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const delayMs = hasSyncedCatalogRef.current ? 600 : 5400;
    const timer = setTimeout(() => {
      hasSyncedCatalogRef.current = true;
      syncHymnAppIntentsCatalog(language, favoriteIds, recentIds);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [favoriteIds, language, recentIds]);

  // Keep native iOS Home Screen Quick Actions synced with active ES/EN language
  // using 100% cross-free SF Symbols (iOS 15.1+ compatible).
  useEffect(() => {
    if (Platform.OS !== 'ios' || !isHomeQuickActionsAvailable()) return;
    void setHomeQuickActions([
      {
        type: HOME_QUICK_ACTION_TYPES.search,
        title: t.quickActionSearch,
        symbolName: 'magnifyingglass',
      },
      {
        type: HOME_QUICK_ACTION_TYPES.favorites,
        title: t.quickActionFavorites,
        symbolName: 'bookmark',
      },
      {
        type: HOME_QUICK_ACTION_TYPES.churches,
        title: t.quickActionChurches,
        symbolName: 'building.columns',
      },
      {
        type: HOME_QUICK_ACTION_TYPES.dailyVerse,
        title: t.quickActionDailyVerse,
        symbolName: 'book.closed',
      },
    ]);
  }, [
    language,
    t.quickActionChurches,
    t.quickActionDailyVerse,
    t.quickActionFavorites,
    t.quickActionSearch,
  ]);

  const routeHomeQuickAction = useCallback(
    (actionType: string) => {
      const fromSplash = pathnameRef.current === '/';
      closeFullPlayer();
      requestDismissLaunchSplash({ skipDefaultHomeRedirect: true });

      if (actionType === HOME_QUICK_ACTION_TYPES.search) {
        const ts = String(Date.now());
        if (fromSplash) {
          router.replace(`/(tabs)/hymns?focusSearch=1&t=${ts}` as any);
        } else {
          router.navigate(`/(tabs)/hymns?focusSearch=1&t=${ts}` as any);
        }
        return;
      }

      if (actionType === HOME_QUICK_ACTION_TYPES.favorites) {
        if (fromSplash) {
          router.replace('/(tabs)/favorites' as any);
        } else {
          router.navigate('/(tabs)/favorites' as any);
        }
        return;
      }

      if (actionType === HOME_QUICK_ACTION_TYPES.churches) {
        if (fromSplash) {
          router.replace('/(tabs)/home' as any);
          setTimeout(() => {
            router.push('/churches' as any);
          }, 80);
        } else {
          router.push('/churches' as any);
        }
        return;
      }

      if (actionType === HOME_QUICK_ACTION_TYPES.dailyVerse) {
        if (fromSplash) {
          router.replace('/(tabs)/home' as any);
        } else {
          router.navigate('/(tabs)/home' as any);
        }
      }
    },
    [closeFullPlayer, router],
  );

  // Consume any cold-launch quick action + listen for warm Home Screen icon quick actions.
  useEffect(() => {
    if (Platform.OS !== 'ios' || !isHomeQuickActionsAvailable()) return;
    const sub = addHomeQuickActionListener((actionType) => {
      routeHomeQuickAction(actionType);
    });
    const pending = consumePendingHomeQuickAction();
    if (pending) {
      // Wait a single frame so Expo Router finishes mounting root stack before replacing
      const timer = setTimeout(() => {
        routeHomeQuickAction(pending);
      }, 40);
      return () => {
        clearTimeout(timer);
        sub.remove();
      };
    }
    return () => {
      sub.remove();
    };
  }, [routeHomeQuickAction]);

  AppIntents.useAppIntents(async (pendingIntents) => {
    for (const invocation of pendingIntents) {
      try {
        const fromSplash = pathnameRef.current === '/';
        closeFullPlayer();
        requestDismissLaunchSplash({ skipDefaultHomeRedirect: true });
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
