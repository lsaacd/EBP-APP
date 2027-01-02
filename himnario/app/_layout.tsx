import {
  computeSafeCenteredHorizontalFrame,
  lyricsNavigation,
} from '../utils/playerPresentation';
/**
 * RootLayout component — The entry point for the application's routing and global providers.
 *
 * Responsibility:
 * - Loads custom fonts (Newsreader and Public Sans).
 * - Manages the native splash screen visibility.
 * - Wraps the application in global context providers (Theme, Language, Favorites, Recents).
 * - Defines the application's navigation stack with custom transitions.
 * - Tab screens live inside the (tabs) group with a NativeTabs (iOS) and interactive pager (Android).
 * - Non-tab screens (hymn detail, available songs) are rendered as Stack screens.
 *
 * @returns {React.JSX.Element | null} The application structure or a splash screen while loading.
 */
import { Stack, useRouter, usePathname } from 'expo-router';
import {
  ThemeProvider as NavigationThemeProvider,
  DarkTheme as NavDarkTheme,
  DefaultTheme as NavDefaultTheme,
} from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import * as Font from 'expo-font';
import { useFonts } from 'expo-font';
import {
  Newsreader_400Regular,
  Newsreader_400Regular_Italic,
  Newsreader_500Medium,
  Newsreader_600SemiBold,
  Newsreader_700Bold,
  Newsreader_700Bold_Italic,
} from '@expo-google-fonts/newsreader';
import {
  SourceSerif4_500Medium,
  SourceSerif4_600SemiBold,
} from '@expo-google-fonts/source-serif-4';
import {
  PublicSans_400Regular,
  PublicSans_500Medium,
  PublicSans_600SemiBold,
  PublicSans_700Bold,
  PublicSans_800ExtraBold,
} from '@expo-google-fonts/public-sans';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, View, Image, StyleSheet, useColorScheme, Platform, Linking, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { PressablesConfig } from 'pressto';
import { Toaster } from 'sonner-native';
import { ThemeProvider, useTheme } from '../theme/ThemeContext';
import { bumpGlobalGlassGeneration } from '../components/GlassSurface';
import { FavoritesProvider } from '../context/FavoritesContext';
import { PlaylistsProvider } from '../context/PlaylistsContext';
import { RecentHymnsProvider } from '../context/RecentHymnsContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { NowPlayingProvider, useNowPlaying } from '../context/NowPlayingContext';
import { HymnFilterProvider } from '../context/HymnFilterContext';
import { LanguageProvider, useLanguage } from '../context/LanguageContext';
import { parseNotificationDestination } from '../utils/notifications';
import { useNotifications } from '../utils/notificationsStore';
import {
  ensureNotificationHandlerConfigured,
  subscribeNotificationResponses,
} from '../utils/pushNotifications';
import { AuthSheet } from '../components/AuthSheet';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';
import TrackPlayer from 'react-native-track-player';
import * as NavigationBar from 'expo-navigation-bar';
import * as Updates from 'expo-updates';
import {
  initializeOrientationCoordinator,
  setPlayerOrientationClaim,
} from '../utils/readerOrientationSync';
import MiniPlayer from '../components/MiniPlayer';
import { ANDROID_BOTTOM_BAR_HEIGHT, androidBottomInset } from '../components/androidBottomLayout';
import MusicPlayer from '../components/MusicPlayer';
import WhatsNewSheet from '../components/WhatsNewSheet';
import AppUpdateSheet from '../components/AppUpdateSheet';
import AppIntentHandler from '../components/AppIntentHandler';
import LaunchSplashOverlay, {
  isLaunchSplashDone,
  onLaunchSplashDismissStart,
} from '../components/LaunchSplashOverlay';
import { WHATS_NEW_STORAGE_KEY } from '../data/whatsNewCatalog';
import {
  getAppUpdateSnapshot,
  refreshAppUpdatePolicy,
  snoozeCurrentAppUpdate,
  subscribeAppUpdate,
} from '../utils/appVersionCheck';
import { syncDailyHymnWidget, syncDailyVerseWidget } from '../utils/widgetSync';
import * as Haptics from '../utils/haptics';
import { getExpoSwiftUI, isIOSLiquidGlassAvailable } from '../utils/expoSwiftUI';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';

// Ensure cold-start deep links (Universal Links, QR scans, Widgets, Siri App Intents)
// always mount `(tabs)` beneath them so closing/going back lands cleanly in the app.
export const unstable_settings = {
  anchor: '(tabs)',
};

// The background playback service is now registered in the root index.js

// Keep the native splash visible while fonts load.
// Hold the preventAutoHideAsync promise so hideAsync always waits for it to settle.
const splashPrevented: Promise<unknown> =
  Platform.OS !== 'web'
    ? SplashScreen.preventAutoHideAsync().catch(() => {})
    : Promise.resolve();

// JS-side splash — shown in Expo Go / fast-refresh while fonts are loading.
// Mirrors the native splash exactly: logo centered on Sacred Ink cream/dark bg.
function BrandedSplash() {
  const scheme = useColorScheme();
  const bg = scheme === 'dark' ? '#010101' : '#FAF5EE';
  return (
    <View style={[styles.splash, { backgroundColor: bg }]}>
      <Image
        source={require('../assets/images/EBP-LOGO1.png')}
        style={styles.splashLogo}
        resizeMode="contain"
      />
    </View>
  );
}

// ── iOS version helpers for blur compatibility ──────────────────────────
function getIOSVersion(): number {
  if (Platform.OS !== 'ios') return 0;
  return parseInt(Platform.Version as string, 10);
}
function isIOS26OrLater(): boolean {
  return getIOSVersion() >= 26;
}

// ── Inner navigator — reads live theme AFTER ThemeProvider is mounted ─
// This ensures the slide-transition background always matches the active
// dark/light mode colour (#1a1a16 dark, #fcf9f2 light) with no flash.
function ThemedStack({ onSplashReady }: { onSplashReady?: () => void }) {
  const { theme, isDarkMode } = useTheme();
  const { language, hymnLanguage, t } = useLanguage();
  const { user, isLoading, authSheetVisible, authSheetRequestId, refreshUser } = useAuth();
  const { syncPushToken, refreshIfStale: refreshNotifications } = useNotifications();
  const router = useRouter();
  const pathname = usePathname();
  const {
    showFullPlayer,
    closeFullPlayer,
    currentHymnId,
    isPlaying,
    miniPlayerHeight,
    setMiniPlayerHeight,
    readerFullscreen,
  } = useNowPlaying();
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const checkingUpdateRef = useRef(false);
  const lastAuthRequestIdRef = useRef(authSheetRequestId);
  const [stableSheetMiniPlayerBottom, setStableSheetMiniPlayerBottom] = useState<number | null>(null);
  const [whatsNewVisible, setWhatsNewVisible] = useState(false);
  const whatsNewCheckedRef = useRef(false);
  const appUpdate = useSyncExternalStore(subscribeAppUpdate, getAppUpdateSnapshot);
  const [softUpdateVisible, setSoftUpdateVisible] = useState(false);

  // Sync the Home Screen & Lock Screen widgets ("Versículo del Día" 7-day + "Himno del Día" 14-day).
  // Defer initial cold-launch sync until after the splash finishes so WidgetKit serialization
  // never competes with the 120 Hz launch animation.
  const hasSyncedWidgetsOnceRef = useRef(false);
  useEffect(() => {
    const runSync = () => {
      hasSyncedWidgetsOnceRef.current = true;
      syncDailyVerseWidget(language);
      syncDailyHymnWidget(language, hymnLanguage);
    };
    const timer = hasSyncedWidgetsOnceRef.current
      ? (runSync(), null)
      : setTimeout(runSync, 5200);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && hasSyncedWidgetsOnceRef.current) {
        syncDailyVerseWidget(language);
        syncDailyHymnWidget(language, hymnLanguage);
      }
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, [hymnLanguage, language]);

  // Show the one-time release highlights sheet once per major version once on Home
  // (strictly after the 4.5s launch splash clears, or right after an early tap).
  useEffect(() => {
    if (whatsNewCheckedRef.current || Platform.OS === 'web') return;
    if (pathname !== '/home' && pathname !== '/(tabs)/home') return;
    if (authSheetVisible || showFullPlayer) return;
    whatsNewCheckedRef.current = true;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let unsubSplash: (() => void) | null = null;
    const scheduleShow = (delayMs: number) => {
      if (cancelled) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (!cancelled) setWhatsNewVisible(true);
      }, delayMs);
    };
    void AsyncStorage.getItem(WHATS_NEW_STORAGE_KEY)
      .then((seen) => {
        if (cancelled || seen === '1') return;
        if (isLaunchSplashDone()) {
          scheduleShow(350);
          return;
        }
        unsubSplash = onLaunchSplashDismissStart(() => {
          scheduleShow(360);
        });
        // Fallback in case splash already dismissed right before subscribe
        scheduleShow(4900);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (unsubSplash) unsubSplash();
    };
  }, [authSheetVisible, pathname, showFullPlayer]);

  const handleDismissWhatsNew = useCallback(() => {
    setWhatsNewVisible(false);
    void AsyncStorage.setItem(WHATS_NEW_STORAGE_KEY, '1').catch(() => {});
  }, []);

  // Check server-driven iOS App Store update policy on launch and foreground resume.
  useEffect(() => {
    if (Platform.OS !== 'ios' || __DEV__) return;
    void refreshAppUpdatePolicy();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshAppUpdatePolicy();
      }
    });
    return () => sub.remove();
  }, []);

  // Present the App Store update sheet politely on Home without colliding with other sheets or audio.
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const evaluation = appUpdate.evaluation;
    if (!evaluation || !appUpdate.shouldAutoShow || evaluation.action === 'force') return;
    if (pathname !== '/home' && pathname !== '/(tabs)/home') return;
    if (whatsNewVisible || authSheetVisible || showFullPlayer || isPlaying) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled && !isPlayingRef.current) {
        setSoftUpdateVisible(true);
      }
    }, 1200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    appUpdate.evaluation,
    appUpdate.shouldAutoShow,
    authSheetVisible,
    isPlaying,
    pathname,
    showFullPlayer,
    whatsNewVisible,
  ]);

  const appUpdateVisible =
    Platform.OS === 'ios' &&
    Boolean(appUpdate.evaluation) &&
    (appUpdate.evaluation?.action === 'force' ||
      (softUpdateVisible && appUpdate.shouldAutoShow));

  const handleDismissAppUpdate = useCallback(() => {
    setSoftUpdateVisible(false);
    void snoozeCurrentAppUpdate();
  }, []);

  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  // Configure foreground banner handling and route tapped lock-screen notifications.
  useEffect(() => {
    ensureNotificationHandlerConfigured();
    return subscribeNotificationResponses((data) => {
      const dest = parseNotificationDestination(data);
      if (!dest) return;
      const fromSplash = pathnameRef.current === '/';
      if (dest.kind === 'friends') {
        if (fromSplash) router.replace('/(tabs)/home' as any);
        router.push('/my-profile/friends' as any);
      } else if (dest.kind === 'hymn') {
        if (fromSplash) router.replace('/(tabs)/home' as any);
        router.push(`/hymn/${encodeURIComponent(dest.hymnId)}` as any);
      } else if (dest.kind === 'community') {
        if (fromSplash) router.replace('/(tabs)/home' as any);
        router.push({ pathname: '/community-chat', params: { channel: dest.channelId } } as any);
      } else {
        router.replace('/(tabs)/home' as any);
      }
    });
  }, [router]);

  // Silently refresh Expo push token & language for signed-in users who already granted OS permission,
  // and auto-check email verification status when returning from the browser/mail app.
  const lastVerifyAutoRefreshRef = useRef(0);
  useEffect(() => {
    if (!user?.id) return;
    const lang = language === 'en' ? 'en' : 'es';
    void syncPushToken(lang, false);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncPushToken(lang, false);
        void refreshNotifications(15000);
        if (!user.emailVerified) {
          const now = Date.now();
          if (now - lastVerifyAutoRefreshRef.current > 4000) {
            lastVerifyAutoRefreshRef.current = now;
            void refreshUser().catch(() => {});
          }
        }
      }
    });
    return () => sub.remove();
  }, [language, refreshNotifications, refreshUser, syncPushToken, user?.emailVerified, user?.id]);

  const resolvedMiniPlayerHeight =
    miniPlayerHeight > 0 ? miniPlayerHeight : Platform.OS === 'android' ? 74 : 54;
  const isIOS = Platform.OS === 'ios';
  const isPad = isIOS && Boolean((Platform as any).isPad);
  const isPlaylist = pathname.startsWith('/playlist/');
  const isChurches = pathname === '/churches';
  const isChurchIdentity = pathname === '/church-identity';
  const isCommunityChat = pathname === '/community-chat';
  const isMember = pathname.startsWith('/member/');
  const isMyProfile = pathname === '/my-profile' || pathname.startsWith('/my-profile/');
  const isSettings = pathname === '/settings';
  const isHymn = pathname.startsWith('/hymn/');
  const isTextSizeSheet = pathname === '/text-size-sheet';
  const isFormSheetOverlay =
    pathname === '/auth-sheet' ||
    pathname === '/about-sheet' ||
    pathname === '/feedback-sheet';
  const isAnyFormSheet = isFormSheetOverlay || isTextSizeSheet;
  const wasAnyFormSheetRef = useRef(isAnyFormSheet);
  useEffect(() => {
    const prev = wasAnyFormSheetRef.current;
    wasAnyFormSheetRef.current = isAnyFormSheet;
    if (isIOS && prev && !isAnyFormSheet) {
      // UIKit iOS 26 can drop underlying UIGlassEffect backing after a native formSheet dismisses;
      // bump the global GlassSurface key once the sheet dismissal finishes so all pills stay crisp.
      const timer = setTimeout(() => {
        bumpGlobalGlassGeneration();
      }, 380);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isAnyFormSheet, isIOS]);
  const isDirectTabRoute =
    pathname === '/' ||
    pathname === '/home' ||
    pathname === '/(tabs)/home' ||
    pathname === '/hymns' ||
    pathname === '/(tabs)/hymns' ||
    pathname === '/favorites' ||
    pathname === '/(tabs)/favorites' ||
    pathname.startsWith('/favorites/playlist/') ||
    pathname.startsWith('/(tabs)/favorites/') ||
    pathname === '/community' ||
    pathname === '/(tabs)/community';
  const [lastWasTabRoute, setLastWasTabRoute] = useState(isDirectTabRoute);
  useEffect(() => {
    if (!isFormSheetOverlay) {
      setLastWasTabRoute(isDirectTabRoute);
    }
  }, [isDirectTabRoute, isFormSheetOverlay]);
  // On iOS 26+, the 4 main tabs host the mini-player natively via `NativeTabs.BottomAccessory`
  // (Apple Music UITabAccessory capsule), so hide the floating overlay there to prevent duplicates.
  const usesNativeTabAccessory =
    isIOS && isIOS26OrLater() && (isFormSheetOverlay ? lastWasTabRoute : isDirectTabRoute);
  const { reduceTransparency } = useAccessibilityPrefs();
  const isIOSLiquidGlass = isIOSLiquidGlassAvailable() && !reduceTransparency;
  const hasSwiftUIAuthSheet = isIOS && Boolean(getExpoSwiftUI());

  // On pre-SwiftUI iOS fallback, present Auth/Account sheet via the /auth-sheet formSheet route.
  // On iOS 26+ with @expo/ui, AuthSheet mounts SwiftUI's native <BottomSheet> directly so
  // .medium detent gets Oyelo's authentic translucent frosted Liquid Glass material.
  useEffect(() => {
    if (!isIOS || hasSwiftUIAuthSheet) return;
    if (authSheetRequestId === lastAuthRequestIdRef.current) return;
    lastAuthRequestIdRef.current = authSheetRequestId;
    if (pathname !== '/auth-sheet') {
      router.push({
        pathname: '/auth-sheet',
        params: { from: pathname },
      } as any);
    }
  }, [authSheetRequestId, hasSwiftUIAuthSheet, isIOS, pathname, router]);
  const adaptiveTitleColor = isDarkMode ? '#FFFFFF' : '#000000';
  const profileHeaderOptions = isIOS
    ? {
        headerShown: true,
        headerLargeTitle: false,
        headerLargeTitleEnabled: false,
        headerTransparent: true,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal' as const,
        headerTintColor: isDarkMode ? '#FFFFFF' : theme.primary,
        headerTitleStyle: { color: adaptiveTitleColor },
        headerUserInterfaceStyle: (isDarkMode ? 'dark' : 'light') as 'dark' | 'light',
        scrollEdgeEffects: {
          top: 'soft' as const,
          bottom: 'soft' as const,
        },
        ...(isIOSLiquidGlass
          ? {}
          : {
              headerBlurEffect: (isDarkMode ? 'dark' : 'light') as 'dark' | 'light',
            }),
      }
    : {
        headerShown: false,
      };

  useEffect(() => {
    if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled) return;

    const checkAndApplyUpdate = async () => {
      if (checkingUpdateRef.current) return;
      checkingUpdateRef.current = true;
      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          const fetched = await Updates.fetchUpdateAsync();
          // Apply immediately unless hymn audio is actively playing
          if (fetched.isNew && !isPlayingRef.current) {
            await Updates.reloadAsync();
          }
        }
      } catch {
        // Ignore transient offline or update check errors
      } finally {
        checkingUpdateRef.current = false;
      }
    };

    const initialTimer = setTimeout(() => {
      void checkAndApplyUpdate();
    }, 5500);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void checkAndApplyUpdate();
      }
    });
    return () => {
      clearTimeout(initialTimer);
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    initializeOrientationCoordinator();
  }, []);

  // Automatically unlock smooth sideways rotation whenever the full-screen MusicPlayer is open
  useEffect(() => {
    if (Platform.OS === 'web') return;
    setPlayerOrientationClaim(showFullPlayer);
    return () => {
      if (showFullPlayer) setPlayerOrientationClaim(false);
    };
  }, [showFullPlayer]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const hideNavigation = () => { void NavigationBar.setVisibilityAsync('hidden').catch(error => console.warn('[NavigationBar]', error)); };
    hideNavigation();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') hideNavigation(); });
    return () => listener.remove();
  }, []);

  const isLandscapePhone = !isPad && winWidth > winHeight;
  // In compact landscape inside Hymn Reader, `app/hymn/[id].tsx` embeds `<MiniPlayer variant="inline-dock" />`
  // directly into its single-row bottom Liquid Glass dock so lyrics keep maximum height with zero overlap.
  const usesInlineHymnLandscapeMiniPlayer = isIOS && isHymn && isLandscapePhone;
  const floatingMiniPlayerHorizontal = useMemo(() => {
    if (Platform.OS === 'android' || winWidth <= 540) {
      return { left: insets.left, right: insets.right };
    }
    const frame = computeSafeCenteredHorizontalFrame(
      winWidth,
      480,
      insets.left,
      insets.right,
      20,
    );
    // MiniPlayer floating wrapper applies `paddingHorizontal: 20`, so subtract 20 to match exact target bounds
    return {
      left: Math.max(insets.left, frame.left - 20),
      right: Math.max(insets.right, frame.right - 20),
    };
  }, [insets.left, insets.right, winWidth]);
  const pillBottom = isIOS
    ? Math.max(insets.bottom, isLandscapePhone ? 10 : 22)
    : androidBottomInset(insets.bottom);
  const pillHeight = isIOS ? 54 : ANDROID_BOTTOM_BAR_HEIGHT;

  let computedMiniPlayerBottom: number;

  if (isPlaylist || isChurches || isChurchIdentity || isCommunityChat || isMember || isMyProfile || isSettings) {
    // Playlist, Churches, Identity, Profile & Settings push pages have no bottom tab bar or tool bar at all
    computedMiniPlayerBottom = pillBottom;
  } else if (isIOS && !isHymn && !isTextSizeSheet) {
    // On iPhone, iOS tab bar retains its 49pt height at the bottom (including when formSheet /about-sheet presents above tabs).
    // On iPadOS, NativeTabs renders as a top floating pill so bottom is clear.
    computedMiniPlayerBottom = isPad ? pillBottom : 49 + insets.bottom;
  } else if (!isIOS && !isHymn && !isTextSizeSheet) {
    // Flush Android tabs include the safe inset beneath their 64px icon row.
    computedMiniPlayerBottom = insets.bottom + ANDROID_BOTTOM_BAR_HEIGHT;
  } else {
    // Android Tabs and all Hymn Lyrics pages (plus /text-size-sheet presented above lyrics) sit cleanly above the pill bar
    computedMiniPlayerBottom = pillBottom + pillHeight + (isIOS ? 10 : 0);
  }

  useEffect(() => {
    if (!isFormSheetOverlay) {
      setStableSheetMiniPlayerBottom(computedMiniPlayerBottom);
    }
  }, [computedMiniPlayerBottom, isFormSheetOverlay]);

  const miniPlayerBottom =
    isFormSheetOverlay && stableSheetMiniPlayerBottom !== null
      ? stableSheetMiniPlayerBottom
      : computedMiniPlayerBottom;

  const navTheme = useMemo(() => {
    const base = isDarkMode ? NavDarkTheme : NavDefaultTheme;
    return {
      ...base,
      dark: isDarkMode,
      colors: {
        ...base.colors,
        primary: isDarkMode ? '#FFFFFF' : theme.primary,
        background: isDarkMode ? '#010101' : '#fcf9f2',
        card: isDarkMode ? '#0d0d0d' : '#fcf9f2',
        text: theme.onSurface,
        border: isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(23,18,17,0.10)',
        notification: theme.primary,
      },
    };
  }, [isDarkMode, theme.onSurface, theme.primary]);

  return (
    <NavigationThemeProvider value={navTheme}>
      <View style={{ flex: 1 }}>
        {/* Status bar text colour tracks the APP's theme (iOS Music Player adapts to Light & Dark Mode; Android fallback stays dark-scrimmed). */}
        <StatusBar style={(!isIOS && showFullPlayer) || isDarkMode ? 'light' : 'dark'} />
        <Stack
        screenOptions={{
          headerShown: false,
          statusBarStyle: (!isIOS && showFullPlayer) || isDarkMode ? 'light' : 'dark',
          animation: 'fade_from_bottom',
          fullScreenGestureEnabled: true,
          gestureEnabled: true,
          gestureDirection: 'horizontal',
          contentStyle: {
            backgroundColor: isDarkMode ? '#010101' : '#fcf9f2',
          },
        }}
      >
        {/* ── Index / splash screen ─────────────────────────────────────── */}
        <Stack.Screen name="index" options={{ animation: 'none', gestureEnabled: false, fullScreenGestureEnabled: false }} />

        {/* ── Tab group — platform-specific tabs handle internal navigation ────────── */}
        <Stack.Screen name="(tabs)" options={{ animation: 'none', gestureEnabled: false, fullScreenGestureEnabled: false }} />

        {/* ── Hymn detail — has its own sub-layout (hymn/_layout.tsx) ───── */}
        <Stack.Screen name="hymn" options={{ animation: 'fade_from_bottom', gestureEnabled: false, fullScreenGestureEnabled: false }} />

        {/* ── Verified Churches Map & Directory — native iOS push ────────── */}
        <Stack.Screen name="churches" options={{ animation: 'slide_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }} />

        {/* ── Church Identity (Name, Motto, Foundation & Purpose) — full-screen reading page ── */}
        <Stack.Screen name="church-identity" options={{ animation: 'slide_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }} />

        {/* ── Church Community, Hymn Chat & Testimonies — full-screen live feed ── */}
        <Stack.Screen name="community-chat" options={{ animation: 'slide_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }} />

        {/* ── Full-screen Member Profile — native iOS push ───────────────── */}
        <Stack.Screen name="member/[id]" options={{ animation: 'slide_from_right', gestureEnabled: true, fullScreenGestureEnabled: true }} />

        {/* ── Full-screen Settings (opened from Iglesia gear icon) — native iOS push ── */}
        <Stack.Screen
          name="settings"
          options={{
            animation: 'slide_from_right',
            gestureEnabled: true,
            fullScreenGestureEnabled: true,
            ...profileHeaderOptions,
            title: '',
          }}
        />

        {/* ── Full-screen My Profile & Community/Moderation — native iOS push ── */}
        <Stack.Protected guard={isLoading || !!user}>
          <Stack.Screen
            name="my-profile"
            options={{
              animation: 'slide_from_right',
              gestureEnabled: true,
              fullScreenGestureEnabled: true,
              ...profileHeaderOptions,
            }}
          />
          <Stack.Screen
            name="my-profile/[section]"
            options={{
              animation: 'slide_from_right',
              gestureEnabled: true,
              fullScreenGestureEnabled: true,
              ...profileHeaderOptions,
            }}
          />
        </Stack.Protected>

        {/* ── Native iOS 26 Liquid Glass formSheet pop-ups ─────────────────── */}
        <Stack.Screen
          name="text-size-sheet"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            sheetAllowedDetents: [0.56, 0.84],
            sheetLargestUndimmedDetentIndex: 0,
            sheetExpandsWhenScrolledToEdge: true,
            headerShown: false,
            contentStyle: {
              backgroundColor: isIOSLiquidGlass
                ? 'transparent'
                : isDarkMode
                  ? '#141414'
                  : '#FAF5EE',
            },
          }}
        />
        <Stack.Screen
          name="about-sheet"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            sheetAllowedDetents: [0.78, 1.0],
            sheetExpandsWhenScrolledToEdge: true,
            headerShown: isIOS,
            headerTransparent: true,
            headerShadowVisible: false,
            headerBlurEffect: isIOS
              ? isIOSLiquidGlass
                ? undefined
                : ((isDarkMode ? 'dark' : 'light') as 'dark' | 'light')
              : undefined,
            headerTitle: t.about,
            headerTintColor: isDarkMode ? '#ffffff' : theme.primary,
            headerTitleStyle: { color: adaptiveTitleColor },
            headerUserInterfaceStyle: isDarkMode ? 'dark' : 'light',
            scrollEdgeEffects: {
              top: 'soft',
              bottom: 'soft',
            },
            contentStyle: {
              backgroundColor: isIOSLiquidGlass
                ? 'transparent'
                : isDarkMode
                  ? '#141414'
                  : '#FAF5EE',
            },
          }}
        />
        <Stack.Screen
          name="feedback-sheet"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            sheetAllowedDetents: [0.68, 1.0],
            sheetExpandsWhenScrolledToEdge: true,
            headerShown: isIOS,
            headerTransparent: true,
            headerShadowVisible: false,
            headerBlurEffect: isIOS
              ? isIOSLiquidGlass
                ? undefined
                : ((isDarkMode ? 'dark' : 'light') as 'dark' | 'light')
              : undefined,
            headerTintColor: isDarkMode ? '#ffffff' : theme.primary,
            headerTitleStyle: {
              color: adaptiveTitleColor,
              fontWeight: '700',
            },
            headerUserInterfaceStyle: isDarkMode ? 'dark' : 'light',
            contentStyle: {
              backgroundColor: isIOSLiquidGlass
                ? 'transparent'
                : isDarkMode
                  ? '#141414'
                  : '#FFFFFF',
            },
          }}
        />
        <Stack.Screen
          name="auth-sheet"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            sheetAllowedDetents: [0.68, 1.0],
            sheetExpandsWhenScrolledToEdge: true,
            headerShown: isIOS,
            headerTransparent: true,
            headerShadowVisible: false,
            headerBlurEffect: isIOS
              ? isIOSLiquidGlass
                ? undefined
                : ((isDarkMode ? 'dark' : 'light') as 'dark' | 'light')
              : undefined,
            headerTintColor: isDarkMode ? '#ffffff' : theme.primary,
            headerTitleStyle: { color: adaptiveTitleColor },
            headerUserInterfaceStyle: isDarkMode ? 'dark' : 'light',
            scrollEdgeEffects: {
              top: 'soft',
              bottom: 'soft',
            },
            contentStyle: {
              backgroundColor: isIOSLiquidGlass
                ? 'transparent'
                : isDarkMode
                  ? '#141416'
                  : '#F6F3EC',
            },
          }}
        />
      </Stack>

      {/* ── Mini Player — floats above pushed screens (on iOS 26+ main tabs use NativeTabs.BottomAccessory; sideways hymn reader uses inline dock) ── */}
      {currentHymnId && !usesNativeTabAccessory && !usesInlineHymnLandscapeMiniPlayer && (
        <View
          pointerEvents={(!isIOS && showFullPlayer) || readerFullscreen || isCommunityChat ? 'none' : 'auto'}
          accessibilityElementsHidden={(!isIOS && showFullPlayer) || readerFullscreen || isCommunityChat}
          importantForAccessibility={(!isIOS && showFullPlayer) || readerFullscreen || isCommunityChat ? 'no-hide-descendants' : 'auto'}
          onLayout={event => setMiniPlayerHeight(event.nativeEvent.layout.height)}
          style={{
            position: 'absolute',
            left: floatingMiniPlayerHorizontal.left,
            right: floatingMiniPlayerHorizontal.right,
            bottom: miniPlayerBottom,
            zIndex: 50,
            opacity: readerFullscreen || isCommunityChat ? 0 : isIOS ? 1 : (showFullPlayer ? 0 : 1),
          }}
        >
          <MiniPlayer showWhileExpanded />
        </View>
      )}

      {/* ── Persistent Music Player Overlay ──────────────────────────────────── */}
      {currentHymnId && (
        <MusicPlayer
          visible={showFullPlayer}
          miniPlayerBottom={miniPlayerBottom}
          miniPlayerHeight={resolvedMiniPlayerHeight}
          hymnId={currentHymnId}
          onClose={() => closeFullPlayer()}
          onViewLyrics={(id) => {
            const target = `/hymn/${id}` as const;
            const action = lyricsNavigation(pathnameRef.current, id);
            if (action === 'replace') router.replace(target);
            else if (action === 'push') router.push(target);
          }}
        />
      )}

      {/* ── Global Auth & Unified Account/Menu Sheet (iOS SwiftUI native <BottomSheet>; Android/Web modal) ── */}
      {hasSwiftUIAuthSheet ? (
        <AuthSheet presentationMode="swiftui-sheet" />
      ) : !isIOS ? (
        <AuthSheet />
      ) : null}

      {/* ── One-time What's New Release Highlights Sheet ── */}
      <WhatsNewSheet visible={whatsNewVisible} onClose={handleDismissWhatsNew} />

      {/* ── Server-driven iOS App Store Update Prompt Sheet ── */}
      {Platform.OS === 'ios' ? (
        <AppUpdateSheet
          visible={appUpdateVisible}
          evaluation={appUpdate.evaluation}
          onDismiss={handleDismissAppUpdate}
        />
      ) : null}

      {/* ── Refined Sacred Ink Classic launch veil (prevents empty-Home hydration flash) ── */}
      <LaunchSplashOverlay onReady={onSplashReady} />

      {/* ── Apple App Intents (Siri, Shortcuts, Spotlight) root dispatcher & catalog sync ── */}
      <AppIntentHandler />

      {/* ── Global Single-Slot Bottom Liquid Glass Capsule Host (`sonner-native`, Oyelo-inspired) ── */}
      {/* Clears floating bottom tab bar and stacks 8pt above MiniPlayer capsule when active */}
      <Toaster
        theme={isDarkMode ? 'dark' : 'light'}
        position="bottom-center"
        visibleToasts={1}
        enableStacking={false}
        duration={2600}
        offset={
          Boolean(currentHymnId) && !showFullPlayer && !readerFullscreen && !isCommunityChat
            ? miniPlayerBottom + resolvedMiniPlayerHeight + 8
            : isCommunityChat
              ? Math.max(insets.bottom, 16) + 74
              : showFullPlayer
                ? Math.max(insets.bottom, 16) + 14
                : miniPlayerBottom + 10
        }
        swipeToDismissDirection="up"
      />
      </View>
    </NavigationThemeProvider>
  );
}

const WEB_GOOGLE_FONTS = {
  Newsreader_400Regular,
  Newsreader_400Regular_Italic,
  Newsreader_500Medium,
  Newsreader_600SemiBold,
  Newsreader_700Bold,
  Newsreader_700Bold_Italic,
  SourceSerif4_500Medium,
  SourceSerif4_600SemiBold,
  PublicSans_400Regular,
  PublicSans_500Medium,
  PublicSans_600SemiBold,
  PublicSans_700Bold,
  PublicSans_800ExtraBold,
};

// Only the 5 faces referenced inside VerseCard's SVG share export; loaded
// lazily after the splash entrance on native so cold launch is never blocked.
const NATIVE_SHARE_FONTS = {
  SourceSerif4_600SemiBold,
  PublicSans_400Regular,
  PublicSans_600SemiBold,
  PublicSans_700Bold,
  PublicSans_800ExtraBold,
};

const EMPTY_FONTS = {};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(
    Platform.OS === 'web' ? WEB_GOOGLE_FONTS : EMPTY_FONTS,
  );
  const nativeSplashHiddenRef = useRef(false);

  const hideNativeSplash = useCallback(() => {
    if (nativeSplashHiddenRef.current || Platform.OS === 'web') return;
    nativeSplashHiddenRef.current = true;
    void splashPrevented.finally(() => {
      SplashScreen.hideAsync().catch(() => {});
    });
  }, []);

  useEffect(() => {
    if (fontError) {
      console.error('[RootLayout] Font load error:', fontError);
    }
    if (Platform.OS === 'web') return;
    // Safety net: ensure native splash always hides even if LaunchSplashOverlay is skipped.
    const fallback = setTimeout(hideNativeSplash, 450);
    // Warm the 5 SVG share-card fonts quietly after the splash entrance settles.
    const fontWarmTimer = setTimeout(() => {
      void Font.loadAsync(NATIVE_SHARE_FONTS).catch(() => {});
    }, 1200);
    return () => {
      clearTimeout(fallback);
      clearTimeout(fontWarmTimer);
    };
  }, [fontError, hideNativeSplash]);

  // Handle TrackPlayer's automatic notification click deep link
  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      if (url && url.includes('notification.click')) {
        // Prevent Expo Router from navigating to an unmatched route.
        // We just absorb the event so the app comes to foreground.
      }
    });
    return () => subscription.remove();
  }, []);

  // Show branded splash while web fonts load
  if (Platform.OS === 'web' && !fontsLoaded && !fontError) return <BrandedSplash />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <PressablesConfig
          config={{ minScale: 0.97 }}
          globalHandlers={{
            onPress: () => {
              if (Platform.OS !== 'web') {
                Haptics.selectionAsync().catch(() => {});
              }
            },
          }}
        >
          <SafeAreaProvider>
            <LanguageProvider>
              <ThemeProvider>
                <FavoritesProvider>
                  <PlaylistsProvider>
                    <RecentHymnsProvider>
                      <AuthProvider>
                        <NowPlayingProvider>
                          <HymnFilterProvider>
                            <ThemedStack onSplashReady={hideNativeSplash} />
                          </HymnFilterProvider>
                        </NowPlayingProvider>
                      </AuthProvider>
                    </RecentHymnsProvider>
                  </PlaylistsProvider>
                </FavoritesProvider>
              </ThemeProvider>
            </LanguageProvider>
          </SafeAreaProvider>
        </PressablesConfig>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 280,
    height: 280,
  },
});
