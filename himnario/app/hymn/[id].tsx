/**
 * HymnDetail component — Displays the full lyrics and metadata for a specific hymn.
 *
 * Responsibility:
 * - Fetches hymn data based on the `id` parameter.
 * - Renders a simplified 3-zone header (`✕` left, mathematically centered `Himnario EBP`,
 *   1 top-right Cloud / Quick-Actions button revealing a floating Liquid Glass popover).
 * - Displays optically centered hymn number, editorial serif title, author/reference,
 *   and stanzas with trailing-kerning compensation and balanced desktop spacing.
 * - Integrates 120fps 3-layer physical paper-curl transitions for both swipe gestures
 *   and `< prev` / `next >` page-number taps.
 * - Provides floating Liquid Glass bottom controls (`AA TEXTO` hover popover, theme toggle, audio).
 */
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Dimensions,
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  useWindowDimensions,
  View,
} from 'react-native';
import { MenuView } from '@react-native-menu/menu';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, useIsFocused, useIsPreview, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { MaterialIcons } from '@expo/vector-icons';
import {
  getCurrentReaderOrientation,
  isReaderOrientationSupported,
  type ReaderOrientationMode,
} from '../../modules/reader-orientation';
import {
  getReaderManualOrientation,
  setReaderManualOrientation,
  setReaderOrientationClaim,
  subscribeReaderManualOrientation,
} from '../../utils/readerOrientationSync';
import { DEFAULT_LINE_HEIGHT_MULTIPLIER, useTheme } from '../../theme/ThemeContext';
import { formatRepeatMarks } from '../../utils/repeatMarks';
import {
  formatChorusLabel,
  parseHymnStanzas,
  type ParsedHymnStanza,
} from '../../utils/hymnChorus';
import { computeReaderHorizontalPadding } from '../../utils/readerMargins';
import { hymnsData, estribillosData } from '../../data/alabanzasPaginas';
import { getLocalizedHymn } from '../../data/alabanzasEnglish';
import { fonts } from '../../theme/theme';
import { getReaderFonts } from '../../theme/fonts';
import * as Haptics from '../../utils/haptics';
import { useFavorites } from '../../context/FavoritesContext';
import { useRecentHymns } from '../../context/RecentHymnsContext';
import { usePlaylists } from '../../context/PlaylistsContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import AddToPlaylistModal from '../../components/AddToPlaylistModal';
import TextSizeSheet from '../../components/TextSizeSheet';
import CustomizeReadingSheet, {
  type CustomizePreviewStanza,
} from '../../components/CustomizeReadingSheet';
import ProjectorModal from '../../components/ProjectorModal';
import ProjectorIcon from '../../components/ProjectorIcon';
import ShareSheet from '../../components/ShareSheet';
import AppMenuIcon from '../../components/AppMenuIcon';
import AndroidReaderControls from '../../components/AndroidReaderControls';
import { ANDROID_BOTTOM_BAR_HEIGHT, androidBottomInset } from '../../components/androidBottomLayout';
import GlassSurface, { GlassGroup } from '../../components/GlassSurface';
import GlassCloseButton from '../../components/GlassCloseButton';
import AutoFitMeasureProbe from '../../components/AutoFitMeasureProbe';
import HymnPeekPreview from '../../components/HymnPeekPreview';
import LikeSparkBurst from '../../components/LikeSparkBurst';
import MiniPlayer from '../../components/MiniPlayer';
import AnimatedEqualizer from '../../components/AnimatedEqualizer';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { useAccessibilityPrefs } from '../../utils/useAccessibilityPrefs';
import { hasHymnAudio } from '../../data/audioRegistry';
import { offlineAudio } from '../../audio/offline-audio';
import { openFeedbackSheet } from '../../utils/feedback';
import { useHymnCommunity } from '../../utils/hymnCommunity';
import { showErrorToast, showSuccessToast } from '../../utils/toast';
import { renderWordSpacedLine } from '../../utils/wordSpacing';
import { evaluateExternalRouteId } from '../../utils/hymnRouteSync';
import {
  MAX_AUTO_FIT_PHONE_PX,
  MAX_AUTO_FIT_TABLET_PX,
  type AutoFitLineCandidate,
  buildAutoFitProbeKey,
  computeExactFitFontSize,
  estimateAutoFitFontSize,
  findWidestCandidateLines,
} from '../../utils/readerLayoutFit';
import PageFlipTransition, {
  type FlipDirection,
  type PageFlipTransitionHandle,
} from '../../components/PageFlipTransition';

// Module-level constants — defined outside the component so they are never
// recreated on each render.
const HAS_NATIVE_MENU =
  Platform.OS !== 'web' && Boolean(UIManager.hasViewManagerConfig?.('MenuView'));

const IS_IPAD = Platform.OS === 'ios' && Boolean((Platform as any).isPad);
const HEADER_LOGO_LIGHT = require('../../assets/images/ebp-logo-light-header.png');
const HEADER_LOGO_DARK = require('../../assets/images/ebp-logo-dark-header.png');

/** Computes a balanced single-line editorial serif title size that stays grand for short titles and fits long ones cleanly on 1 line. */
function computeSingleLineTitleSize(title: string, canvasWidth: number): number {
  const usable = Math.max(260, Math.min(680, canvasWidth - 48));
  const len = Math.max(1, title.trim().length);
  const estimated = Math.floor((usable / len) * 1.92);
  return Math.min(34, Math.max(17, estimated));
}

type Stanza = ParsedHymnStanza;

const ALL_COMBINED_HYMNS = [...hymnsData, ...estribillosData];
const ALL_HYMNS_BY_ID = new Map<string, any>(
  ALL_COMBINED_HYMNS.map((item) => [String(item.id), item]),
);

const QUICK_MENU_SPRING = {
  damping: 26,
  stiffness: 360,
  mass: 0.75,
};

export default function HymnDetail() {
  const { id: routeIdParam, playlistId, source, sort } = useLocalSearchParams();
  const routeId = String(Array.isArray(routeIdParam) ? routeIdParam[0] : (routeIdParam ?? ''));
  const [activeId, setActiveId] = useState(routeId);
  const activeIdRef = useRef(routeId);
  const prevRouteIdRef = useRef(routeId);
  const ownEmittedIdsRef = useRef<Set<string>>(new Set());
  const paramSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync external route pushes/links (e.g. MusicPlayer "Ver letra") while ignoring
  // delayed out-of-order echoes from our own debounced `router.setParams` calls.
  useEffect(() => {
    const decision = evaluateExternalRouteId({
      routeId,
      prevRouteId: prevRouteIdRef.current,
      activeId: activeIdRef.current,
      ownEmittedIds: ownEmittedIdsRef.current,
    });
    prevRouteIdRef.current = routeId;
    if (decision.consumeOwnEcho) {
      ownEmittedIdsRef.current.delete(routeId);
    }
    if (decision.adopt) {
      if (paramSyncTimerRef.current) {
        clearTimeout(paramSyncTimerRef.current);
        paramSyncTimerRef.current = null;
      }
      ownEmittedIdsRef.current.clear();
      activeIdRef.current = routeId;
      setActiveId(routeId);
    }
  }, [routeId]);

  useEffect(() => {
    return () => {
      if (paramSyncTimerRef.current) clearTimeout(paramSyncTimerRef.current);
    };
  }, []);

  const id = activeId || routeId;
  const isFromFavorites = String(source ?? '') === 'favorites';
  const favSortParam = String(sort ?? 'recent');
  const router = useRouter();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const isPreview = useIsPreview();
  const {
    theme,
    isDarkMode,
    fontSizeMultiplier,
    lineHeightMultiplier,
    readerFontStyle,
    readerBoldText,
    readerCustomLayout,
    readerLetterSpacing,
    readerWordSpacing,
    readerMarginOffset,
    readerTextAlign,
    readerAutoFitWidth,
    readerCenterBlock,
    readerVerseNumberStyle,
    readerChorusStyle,
    readerRepeatMarkStyle,
    readerLandscapeMode,
    setReaderLandscapeMode,
    readerLandscapeSide,
    setReaderLandscapeSide,
    toggleReaderLandscapeSide,
    toggleTheme,
  } = useTheme();
  const readerFonts = useMemo(
    () => getReaderFonts(readerFontStyle, readerBoldText),
    [readerBoldText, readerFontStyle],
  );
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();
  const { addRecent } = useRecentHymns();
  const { playlists } = usePlaylists();
  const { t, language, hymnLanguage, setHymnLanguage } = useLanguage();
  const { user, isSyncing, syncBlocked, openAuthSheet, syncNow, resolveSyncConflict } = useAuth();
  const insets = useSafeAreaInsets();
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const nativeOrientationAvailable = isReaderOrientationSupported();
  const manualOrientation = useSyncExternalStore(
    subscribeReaderManualOrientation,
    getReaderManualOrientation,
  );
  const setManualOrientation = setReaderManualOrientation;
  const isNativeLandscape = viewportWidth > viewportHeight;
  const isNativeLandscapePhone = isNativeLandscape && !IS_IPAD;
  const isLandscapeReader = readerLandscapeMode && !isPreview;
  // Option B (Native Build #55+): Uses crash-free local ReaderOrientation module (UIWindowScene.requestGeometryUpdate
  // on iOS 16+ / Activity.requestedOrientation on Android). Falls back to pure ±90deg transform only if
  // running on an older binary without the native module.
  const useTransformLandscape =
    isLandscapeReader && !isNativeLandscape && !nativeOrientationAvailable && Platform.OS !== 'android';
  const isCompactLandscape = useTransformLandscape || isNativeLandscapePhone;
  const landscapeSideInset = useTransformLandscape
    ? Math.max(insets.top, insets.bottom, 22)
    : Math.max(insets.left, insets.right, 16);
  const landscapeTopInset = useTransformLandscape ? 10 : Math.max(insets.top, 6);
  const landscapeBottomInset = useTransformLandscape ? 14 : Math.max(insets.bottom, 10);
  const effectiveViewportWidth = useTransformLandscape ? viewportHeight : viewportWidth;

  const allHymns = useMemo(() => {
    const isEstribillo = String(id).startsWith('E');
    return isEstribillo ? estribillosData : hymnsData;
  }, [id]);

  const activePlaylist = useMemo(() => {
    if (!playlistId) return null;
    return playlists.find((p) => String(p.id) === String(playlistId)) || null;
  }, [playlistId, playlists]);

  const hymnList = useMemo(() => {
    if (activePlaylist) {
      return activePlaylist.hymnIds
        .map((hId: string) => ALL_HYMNS_BY_ID.get(String(hId)))
        .filter(Boolean);
    }
    if (isFromFavorites && favoriteIds.length > 0) {
      const list = favoriteIds.map((fId) => ALL_HYMNS_BY_ID.get(String(fId))).filter(Boolean);
      const displayLang = hymnLanguage;
      if (favSortParam === 'recent') {
        list.reverse();
      } else if (favSortParam === 'number') {
        list.sort((a: any, b: any) => {
          const aClean = String(a.id).trim();
          const bClean = String(b.id).trim();
          const aChorus = aClean.startsWith('E') ? 1 : 0;
          const bChorus = bClean.startsWith('E') ? 1 : 0;
          if (aChorus !== bChorus) return aChorus - bChorus;
          const aNum = parseInt(aClean.replace(/[^\d]/g, ''), 10) || 0;
          const bNum = parseInt(bClean.replace(/[^\d]/g, ''), 10) || 0;
          if (aNum !== bNum) return aNum - bNum;
          return aClean.localeCompare(bClean);
        });
      } else if (favSortParam === 'alpha') {
        list.sort((a: any, b: any) =>
          getLocalizedHymn(a, displayLang).title.localeCompare(
            getLocalizedHymn(b, displayLang).title,
          ),
        );
      }
      if (list.some((h) => String(h.id) === String(id))) {
        return list;
      }
    }
    return allHymns;
  }, [activePlaylist, isFromFavorites, favoriteIds, favSortParam, language, hymnLanguage, id, allHymns]);

  const currentIndex = useMemo(
    () => hymnList.findIndex((h: any) => String(h.id) === String(id)),
    [id, hymnList],
  );
  const prevHymn = currentIndex > 0 ? hymnList[currentIndex - 1] : null;
  const nextHymn =
    currentIndex >= 0 && currentIndex < hymnList.length - 1 ? hymnList[currentIndex + 1] : null;

  // ── Page-flip & modal state ──────────────────────────────────────────
  const pageFlipRef = useRef<PageFlipTransitionHandle>(null);
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollOffsetY = useSharedValue(0);
  const inFlightNavRef = useRef<{ index: number; hymn: any; dir: FlipDirection } | null>(null);
  const [quickMenuHymnId, setQuickMenuHymnId] = useState<string | null>(null);
  const currentIdKey = String(id);
  const quickMenuOpen = quickMenuHymnId === currentIdKey;
  const setQuickMenuOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setQuickMenuHymnId((prevId) => {
        const wasOpen = prevId === currentIdKey;
        const shouldOpen = typeof next === 'function' ? next(wasOpen) : next;
        return shouldOpen ? currentIdKey : null;
      });
    },
    [currentIdKey],
  );
  const [playlistModalVisible, setPlaylistModalVisible] = useState(false);
  const [textSizeSheetVisible, setTextSizeSheetVisible] = useState(false);
  const [customizeReadingVisible, setCustomizeReadingVisible] = useState(false);
  const [projectorVisible, setProjectorVisible] = useState(false);
  const [shareSheetVisible, setShareSheetVisible] = useState(false);

  const quickMenuAnim = useSharedValue(0);
  useEffect(() => {
    if (quickMenuOpen) {
      quickMenuAnim.value = withSpring(1, QUICK_MENU_SPRING);
    } else {
      quickMenuAnim.value = withTiming(0, { duration: 150 });
    }
  }, [quickMenuAnim, quickMenuOpen]);

  useEffect(() => {
    if (!quickMenuOpen || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setQuickMenuOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [quickMenuOpen, setQuickMenuOpen]);

  // ── Zero-UIScrollView 120fps Reanimated scroller for iOS transformed sideways mode ──
  // Avoids iOS 26 UIScrollView.topEdgeEffect variableBlur fog when rotated ±90deg.
  const landscapeTranslateY = useSharedValue(0);
  const landscapeStartY = useSharedValue(0);
  const landscapeMaxScroll = useSharedValue(0);
  const landscapeRotSign = useSharedValue(readerLandscapeSide === 'left' ? 1 : -1);
  const landscapeContentHeightRef = useRef(0);

  useEffect(() => {
    landscapeRotSign.set(readerLandscapeSide === 'left' ? 1 : -1);
  }, [landscapeRotSign, readerLandscapeSide]);

  const updateLandscapeMaxScroll = useCallback(
    (contentHeight: number) => {
      landscapeContentHeightRef.current = contentHeight;
      const nextMax = Math.max(0, Math.ceil(contentHeight - viewportWidth));
      landscapeMaxScroll.set(nextMax);
      if (landscapeTranslateY.value < -nextMax) {
        landscapeTranslateY.set(-nextMax);
      }
    },
    [landscapeMaxScroll, landscapeTranslateY, viewportWidth],
  );

  useEffect(() => {
    if (useTransformLandscape && landscapeContentHeightRef.current > 0) {
      updateLandscapeMaxScroll(landscapeContentHeightRef.current);
    }
  }, [updateLandscapeMaxScroll, useTransformLandscape]);

  const landscapePanGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(useTransformLandscape && !quickMenuOpen)
        .activeOffsetX([-6, 6])
        .onBegin(() => {
          'worklet';
          cancelAnimation(landscapeTranslateY);
          landscapeStartY.value = landscapeTranslateY.value;
        })
        .onUpdate((e) => {
          'worklet';
          // RNPanHandler reports translation/velocity in portrait window coordinates:
          // +90deg maps local +Y -> window -X (sign -1); -90deg maps local +Y -> window +X (sign +1).
          const raw = landscapeStartY.value + e.translationX * landscapeRotSign.value;
          const minY = -landscapeMaxScroll.value;
          if (raw > 0) {
            landscapeTranslateY.value = raw * 0.32;
          } else if (raw < minY) {
            landscapeTranslateY.value = minY + (raw - minY) * 0.32;
          } else {
            landscapeTranslateY.value = raw;
          }
        })
        .onEnd((e) => {
          'worklet';
          const cur = landscapeTranslateY.value;
          const minY = -landscapeMaxScroll.value;
          if (cur > 0 || minY >= 0) {
            landscapeTranslateY.value = withSpring(0, { damping: 24, stiffness: 260, mass: 0.8 });
            return;
          }
          if (cur < minY) {
            landscapeTranslateY.value = withSpring(minY, { damping: 24, stiffness: 260, mass: 0.8 });
            return;
          }
          const vel = e.velocityX * landscapeRotSign.value;
          if (Math.abs(vel) < 20) return;
          landscapeTranslateY.value = withDecay({
            velocity: vel,
            deceleration: 0.997,
            clamp: [minY, 0],
            rubberBandEffect: true,
            rubberBandFactor: 0.55,
          });
        })
        .onFinalize((_e, success) => {
          'worklet';
          if (success) return;
          const cur = landscapeTranslateY.value;
          const minY = -landscapeMaxScroll.value;
          if (cur > 0 || minY >= 0) {
            landscapeTranslateY.value = withSpring(0, { damping: 24, stiffness: 260, mass: 0.8 });
          } else if (cur < minY) {
            landscapeTranslateY.value = withSpring(minY, { damping: 24, stiffness: 260, mass: 0.8 });
          }
        }),
    [
      landscapeMaxScroll,
      landscapeRotSign,
      landscapeStartY,
      landscapeTranslateY,
      quickMenuOpen,
      useTransformLandscape,
    ],
  );

  const landscapeScrollAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: landscapeTranslateY.value }],
  }));

  // Synchronously reset scroll position and clear in-flight turn when active hymn ID commits
  useLayoutEffect(() => {
    inFlightNavRef.current = null;
    scrollOffsetY.set(0);
    cancelAnimation(landscapeTranslateY);
    landscapeTranslateY.set(0);
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
  }, [id, landscapeTranslateY, scrollOffsetY, useTransformLandscape]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffsetY.set(Math.max(0, e.nativeEvent.contentOffset.y));
    },
    [scrollOffsetY],
  );

  const backScrollAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -scrollOffsetY.value }],
  }));

  const quickMenuPopoverStyle = useAnimatedStyle(() => {
    const p = quickMenuAnim.value;
    return {
      opacity: p,
      transform: [
        { translateY: (1 - p) * -10 },
        { scale: 0.94 + p * 0.06 },
      ],
    };
  });

  const quickMenuBackdropStyle = useAnimatedStyle(() => ({
    opacity: quickMenuAnim.value,
  }));

  const offlineSnapshot = useSyncExternalStore(offlineAudio.subscribe, offlineAudio.getSnapshot);
  const {
    summary: hymnSummary,
    isAdmin,
    errorMessage: hymnCommunityError,
    react: reactToHymn,
  } = useHymnCommunity(isFocused && !isPreview ? String(id) : undefined);

  useEffect(() => {
    if (hymnCommunityError) {
      showErrorToast(hymnCommunityError);
    }
  }, [hymnCommunityError]);

  // Instant in-place hymn swap (avoids native UIViewController teardown/remount from router.replace)
  // with settled URL param sync so rapid forward/backward flipping never bounces to stale hymns.
  const commitNavigateToHymn = useCallback(
    (targetHymn: any, _dir?: FlipDirection) => {
      if (!targetHymn) return;
      const nextId = String(targetHymn.id);
      activeIdRef.current = nextId;
      setActiveId(nextId);
      if (paramSyncTimerRef.current) clearTimeout(paramSyncTimerRef.current);
      paramSyncTimerRef.current = setTimeout(() => {
        paramSyncTimerRef.current = null;
        if (activeIdRef.current !== nextId) return;
        if (prevRouteIdRef.current === nextId) return;
        ownEmittedIdsRef.current.add(nextId);
        if (ownEmittedIdsRef.current.size > 8) {
          const oldest = ownEmittedIdsRef.current.values().next().value;
          if (oldest) ownEmittedIdsRef.current.delete(oldest);
        }
        router.setParams({ id: nextId });
      }, 450);
    },
    [router],
  );

  // Fast interruptible desktop-style arrow flipping: single tap plays a snappy 155ms zero-tail curl;
  // rapid consecutive taps immediately cancel & step in-place with zero native screen remount lag!
  const triggerArrowFlip = useCallback(
    (dir: FlipDirection) => {
      const delta = dir === 'right' ? 1 : -1;
      setQuickMenuHymnId(null);

      if (inFlightNavRef.current) {
        pageFlipRef.current?.cancel();
        const nextIdx = inFlightNavRef.current.index + delta;
        const stepTarget = nextIdx >= 0 && nextIdx < hymnList.length ? hymnList[nextIdx] : null;
        if (!stepTarget) {
          const fallback = inFlightNavRef.current.hymn;
          inFlightNavRef.current = null;
          if (fallback) commitNavigateToHymn(fallback, dir);
          return;
        }
        inFlightNavRef.current = { index: nextIdx, hymn: stepTarget, dir };
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        commitNavigateToHymn(stepTarget, dir);
        return;
      }

      const targetIndex = currentIndex + delta;
      const targetHymn =
        targetIndex >= 0 && targetIndex < hymnList.length ? hymnList[targetIndex] : null;
      if (!targetHymn) return;

      inFlightNavRef.current = { index: targetIndex, hymn: targetHymn, dir };
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const startedCurl = !useTransformLandscape
        ? (pageFlipRef.current?.turn(dir, { duration: 155 }) ?? false)
        : false;
      if (!startedCurl) {
        commitNavigateToHymn(targetHymn, dir);
      }
    },
    [commitNavigateToHymn, currentIndex, hymnList, useTransformLandscape],
  );

  const goToPrev = useCallback(() => triggerArrowFlip('left'), [triggerArrowFlip]);
  const goToNext = useCallback(() => triggerArrowFlip('right'), [triggerArrowFlip]);

  /** Commits route navigation once either a swipe curl or programmatic button curl completes */
  const handleSwipeFlip = useCallback(
    (dir: FlipDirection) => {
      const targetHymn =
        inFlightNavRef.current?.hymn ??
        (dir === 'right' ? nextHymn : prevHymn);
      if (targetHymn) {
        if (!inFlightNavRef.current) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        commitNavigateToHymn(targetHymn, dir);
      } else {
        inFlightNavRef.current = null;
      }
    },
    [commitNavigateToHymn, nextHymn, prevHymn],
  );

  /** Direct 1-tap cloud sync when signed in (no second AuthSheet popup!); opens sign-in only when signed out */
  const handleCloudSyncPress = useCallback(async () => {
    if (!user) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setQuickMenuOpen(false);
      openAuthSheet();
      return;
    }
    if (isSyncing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (syncBlocked) {
        await resolveSyncConflict('local');
      } else {
        await syncNow();
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showSuccessToast(t.readerSyncedToast);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showErrorToast(t.readerSyncErrorToast);
    }
  }, [
    isSyncing,
    openAuthSheet,
    resolveSyncConflict,
    setQuickMenuOpen,
    syncBlocked,
    syncNow,
    t.readerSyncErrorToast,
    t.readerSyncedToast,
    user,
  ]);

  // ── Music Player via global context ──────────────────────────────────
  const { showFullPlayer, openPlayer, closeFullPlayer, currentHymnId, isPlaying, miniPlayerHeight, setReaderFullscreen } = useNowPlaying();
  const { reduceMotion, reduceTransparency } = useAccessibilityPrefs();

  // ── Distraction-Free Fullscreen Reading Mode (Apple Books style) ─────
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fsProgress = useSharedValue(0);

  const setFullscreenMode = useCallback(
    (next: boolean) => {
      if (isPreview) return;
      if (next && showFullPlayer) {
        closeFullPlayer();
      }
      setIsFullscreen(next);
      setReaderFullscreen(next);
      if (next) setQuickMenuOpen(false);
    },
    [closeFullPlayer, isPreview, setReaderFullscreen, showFullPlayer],
  );

  const toggleFullscreen = useCallback(() => {
    if (isPreview) return;
    if (quickMenuOpen) {
      setQuickMenuOpen(false);
      return;
    }
    Haptics.haptic.selection();
    setFullscreenMode(!isFullscreen);
  }, [isFullscreen, isPreview, quickMenuOpen, setFullscreenMode]);

  useEffect(() => {
    fsProgress.value = withTiming(isFullscreen ? 1 : 0, {
      duration: reduceMotion ? 0 : 230,
    });
  }, [fsProgress, isFullscreen, reduceMotion]);

  // Always exit fullscreen when leaving the screen or opening an overlay/sheet,
  // and keep the portrait global MiniPlayer hidden while rotated sideways on iOS.
  useEffect(() => {
    if (
      !isFocused ||
      showFullPlayer ||
      textSizeSheetVisible ||
      customizeReadingVisible ||
      projectorVisible ||
      shareSheetVisible ||
      playlistModalVisible
    ) {
      setIsFullscreen(false);
    }
  }, [
    customizeReadingVisible,
    isFocused,
    playlistModalVisible,
    projectorVisible,
    shareSheetVisible,
    showFullPlayer,
    textSizeSheetVisible,
  ]);

  useEffect(() => {
    if (isPreview) return;
    const hideForFullscreen =
      isFullscreen &&
      !textSizeSheetVisible &&
      !customizeReadingVisible &&
      !projectorVisible &&
      !shareSheetVisible &&
      !playlistModalVisible;
    const hideGlobalChrome =
      isFocused &&
      !showFullPlayer &&
      (useTransformLandscape || textSizeSheetVisible || hideForFullscreen);
    setReaderFullscreen(hideGlobalChrome);
  }, [
    customizeReadingVisible,
    isFocused,
    isFullscreen,
    isPreview,
    playlistModalVisible,
    projectorVisible,
    setReaderFullscreen,
    shareSheetVisible,
    showFullPlayer,
    textSizeSheetVisible,
    useTransformLandscape,
  ]);

  // Option B: True native iOS & Android orientation controller for focused Hymn Reader,
  // coordinated via `readerOrientationSync` so Full-Screen MusicPlayer and ProjectorModal never fight.
  useEffect(() => {
    if (!nativeOrientationAvailable || isPreview) return;
    if (!isFocused) {
      setReaderOrientationClaim(false, false, 'auto');
      return;
    }
    const blockedByPortraitSheet =
      customizeReadingVisible || shareSheetVisible || playlistModalVisible;
    const allowsLandscape = isLandscapeReader && !blockedByPortraitSheet;
    setReaderOrientationClaim(true, allowsLandscape, allowsLandscape ? manualOrientation : 'auto');
  }, [
    customizeReadingVisible,
    isFocused,
    isLandscapeReader,
    isPreview,
    manualOrientation,
    nativeOrientationAvailable,
    playlistModalVisible,
    shareSheetVisible,
  ]);

  useEffect(() => {
    if (!nativeOrientationAvailable || isPreview) return;
    return () => {
      setReaderOrientationClaim(false, false, 'auto');
    };
  }, [isPreview, nativeOrientationAvailable]);

  const handleManualRotateToLandscape = useCallback(() => {
    Haptics.haptic.selection();
    setQuickMenuOpen(false);
    if (!readerLandscapeMode) {
      setReaderLandscapeMode(true);
    }
    if (nativeOrientationAvailable) {
      const target: ReaderOrientationMode =
        readerLandscapeSide === 'left' ? 'landscapeLeft' : 'landscapeRight';
      setManualOrientation(target);
    }
  }, [nativeOrientationAvailable, readerLandscapeMode, readerLandscapeSide, setQuickMenuOpen, setReaderLandscapeMode]);

  const handleFlipLandscape180 = useCallback(() => {
    Haptics.haptic.selection();
    if (nativeOrientationAvailable) {
      const current = getCurrentReaderOrientation();
      const next: 'landscapeLeft' | 'landscapeRight' =
        current === 'landscapeLeft' ? 'landscapeRight' : 'landscapeLeft';
      setReaderLandscapeSide(next === 'landscapeLeft' ? 'left' : 'right');
      setManualOrientation(next);
    } else {
      toggleReaderLandscapeSide();
    }
  }, [nativeOrientationAvailable, setReaderLandscapeSide, toggleReaderLandscapeSide]);

  const handleReturnToPortrait = useCallback(() => {
    Haptics.haptic.selection();
    if (nativeOrientationAvailable) {
      setManualOrientation('portrait');
    } else {
      setReaderLandscapeMode(false);
    }
  }, [nativeOrientationAvailable, setReaderLandscapeMode]);

  useEffect(() => {
    if (isPreview) return;
    return () => {
      setReaderFullscreen(false);
    };
  }, [isPreview, setReaderFullscreen]);

  const fsHeaderAnimStyle = useAnimatedStyle(() => ({
    opacity: 1 - fsProgress.value,
    transform: [{ translateY: -22 * fsProgress.value }],
  }));

  const fsBottomAnimStyle = useAnimatedStyle(() => ({
    opacity: 1 - fsProgress.value,
    transform: [{ translateY: 36 * fsProgress.value }],
  }));

  const fsExitPillAnimStyle = useAnimatedStyle(() => ({
    opacity: fsProgress.value * 0.78,
    transform: [{ scale: 0.88 + 0.12 * fsProgress.value }],
  }));

  // Anchor prev/next page numbers cleanly above the unified iOS 26 MiniPlayer capsule (or the bottom control bar).
  // On iOS, `<MiniPlayer showWhileExpanded />` stays mounted & visible underneath the native `.zoom` MusicPlayer
  // sheet so interactive swipe-down morphs straight back into it — keep `miniPlayerVisible` true while
  // `showFullPlayer` is open on iOS so `< prev` / `next >` never drop behind the MiniPlayer or jump up on dismiss.
  const miniPlayerVisible =
    Boolean(currentHymnId) &&
    hasHymnAudio(String(currentHymnId)) &&
    (Platform.OS === 'ios' || !showFullPlayer);
  // On iOS landscape Hymn Reader, keep the inline-dock MiniPlayer mounted underneath while
  // the full-screen player is expanded so UIKit's native .zoom swipe-down morphs straight back into it.
  const landscapeInlineMiniPlayerVisible =
    isCompactLandscape &&
    Boolean(currentHymnId) &&
    hasHymnAudio(String(currentHymnId)) &&
    (Platform.OS === 'ios' || !showFullPlayer);
  const isCurrentHymnLoaded = Boolean(currentHymnId) && String(currentHymnId) === String(id);
  const resolvedMiniPlayerHeight =
    miniPlayerHeight > 0 ? miniPlayerHeight : Platform.OS === 'android' ? 74 : 54;
  const baseDockTop =
    Platform.OS === 'android'
      ? androidBottomInset(insets.bottom) + ANDROID_BOTTOM_BAR_HEIGHT
      : Math.max(insets.bottom, 22) + 54;
  const miniPlayerLiftPx =
    Platform.OS === 'android'
      ? resolvedMiniPlayerHeight
      : 10 + resolvedMiniPlayerHeight;
  const baseNavBtnBottom = baseDockTop + 10;

  // Smooth 120 FPS UI-thread vertical lift when MiniPlayer genuinely appears/closes in portrait,
  // while staying rock-solid (zero jump) across iOS native `.zoom` player swipe-down.
  const isCompactLandscapeShared = useSharedValue(isCompactLandscape);
  useLayoutEffect(() => {
    isCompactLandscapeShared.value = isCompactLandscape;
  }, [isCompactLandscape, isCompactLandscapeShared]);

  const navMiniPlayerLift = useSharedValue(miniPlayerVisible ? miniPlayerLiftPx : 0);
  const prevMiniPlayerVisibleRef = useRef(miniPlayerVisible);
  useEffect(() => {
    const target = miniPlayerVisible ? miniPlayerLiftPx : 0;
    const visibilityChanged = prevMiniPlayerVisibleRef.current !== miniPlayerVisible;
    prevMiniPlayerVisibleRef.current = miniPlayerVisible;
    if (!visibilityChanged || isCompactLandscape || reduceMotion || showFullPlayer) {
      navMiniPlayerLift.value = target;
    } else {
      navMiniPlayerLift.value = withTiming(target, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [
    isCompactLandscape,
    miniPlayerLiftPx,
    miniPlayerVisible,
    navMiniPlayerLift,
    reduceMotion,
    showFullPlayer,
  ]);

  const hideNavForLandscapeSheet = isCompactLandscape && textSizeSheetVisible;
  const landscapeSheetHide = useSharedValue(hideNavForLandscapeSheet ? 1 : 0);
  useEffect(() => {
    landscapeSheetHide.value = withTiming(hideNavForLandscapeSheet ? 1 : 0, {
      duration: reduceMotion ? 0 : 180,
      easing: Easing.out(Easing.cubic),
    });
  }, [hideNavForLandscapeSheet, landscapeSheetHide, reduceMotion]);

  const navArrowsAnimStyle = useAnimatedStyle(() => {
    const hidden = Math.max(fsProgress.value, landscapeSheetHide.value);
    return {
      opacity: 1 - hidden,
      transform: [
        {
          translateY:
            36 * fsProgress.value -
            (isCompactLandscapeShared.value ? 0 : navMiniPlayerLift.value),
        },
      ],
    };
  });

  const hymnAudio = (h: any) => hasHymnAudio(String(h?.id ?? ''));

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const parentNav = navigation.getParent() as any;
    const parentState = parentNav?.getState?.();
    if (parentNav && parentState && Array.isArray(parentState.routes)) {
      let hymnStackCount = 0;
      for (let i = parentState.routes.length - 1; i >= 0; i -= 1) {
        if (parentState.routes[i]?.name === 'hymn') {
          hymnStackCount += 1;
        } else {
          break;
        }
      }
      if (hymnStackCount > 1 && parentState.routes.length > hymnStackCount) {
        parentNav.dispatch({ type: 'POP', payload: { count: hymnStackCount } });
        return;
      }
      if (parentNav.canGoBack?.()) {
        parentNav.goBack();
        return;
      }
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  const handlePlayAudio = (h: any) => {
    if (!hymnAudio(h)) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (activePlaylist) {
      openPlayer(String(h.id), activePlaylist.hymnIds, { label: activePlaylist.name });
    } else if (isFromFavorites) {
      const favQueue = hymnList.map((item: any) => String(item.id));
      openPlayer(String(h.id), favQueue.length > 0 ? favQueue : favoriteIds, {
        label: t.myFavorites,
      });
    } else {
      openPlayer(String(h.id), null);
    }
  };

  // MusicPlayer-matched micro-animations for Guardar, Like (w/ crimson spark burst) & Dislike
  const favScale = useSharedValue(1);
  const favTranslateY = useSharedValue(0);
  const likeScale = useSharedValue(1);
  const likeRotate = useSharedValue(0);
  const likeTranslateY = useSharedValue(0);
  const likeBurst = useSharedValue(0);
  const dislikeScale = useSharedValue(1);
  const dislikeRotate = useSharedValue(0);

  const favAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: favTranslateY.value }, { scale: favScale.value }],
  }));
  const likeAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: likeTranslateY.value },
      { rotate: `${likeRotate.value}deg` },
      { scale: likeScale.value },
    ],
  }));
  const dislikeAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${dislikeRotate.value}deg` }, { scale: dislikeScale.value }],
  }));

  const handleBookmark = (h: any) => {
    const willBeFav = !isFavorite(String(h.id));
    Haptics.impactAsync(
      willBeFav ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
    );
    if (!reduceMotion) {
      cancelAnimation(favScale);
      cancelAnimation(favTranslateY);
      if (willBeFav) {
        favScale.set(
          withSequence(
            withTiming(0.82, { duration: 60, easing: Easing.out(Easing.quad) }),
            withTiming(1.18, { duration: 120, easing: Easing.out(Easing.cubic) }),
            withTiming(1, { duration: 120, easing: Easing.inOut(Easing.quad) }),
          ),
        );
        favTranslateY.set(
          withSequence(
            withTiming(1.5, { duration: 60 }),
            withTiming(-2.5, { duration: 120, easing: Easing.out(Easing.cubic) }),
            withTiming(0, { duration: 120, easing: Easing.inOut(Easing.quad) }),
          ),
        );
      } else {
        favTranslateY.set(0);
        favScale.set(
          withSequence(
            withTiming(0.88, { duration: 65, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 115, easing: Easing.out(Easing.cubic) }),
          ),
        );
      }
    }
    toggleFavorite(String(h.id));
  };

  const handleLikeTap = () => {
    const willLike = hymnSummary.myReaction !== 1;
    Haptics.impactAsync(
      willLike ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
    );
    if (!reduceMotion) {
      cancelAnimation(likeScale);
      cancelAnimation(likeRotate);
      cancelAnimation(likeTranslateY);
      if (willLike) {
        likeScale.set(
          withSequence(
            withTiming(0.84, { duration: 60, easing: Easing.out(Easing.quad) }),
            withTiming(1.22, { duration: 130, easing: Easing.out(Easing.cubic) }),
            withTiming(1, { duration: 130, easing: Easing.inOut(Easing.quad) }),
          ),
        );
        likeRotate.set(
          withSequence(
            withTiming(-16, { duration: 60, easing: Easing.out(Easing.quad) }),
            withTiming(8, { duration: 130, easing: Easing.out(Easing.cubic) }),
            withTiming(0, { duration: 130, easing: Easing.inOut(Easing.quad) }),
          ),
        );
        likeTranslateY.set(
          withSequence(
            withTiming(1, { duration: 60 }),
            withTiming(-2.5, { duration: 130, easing: Easing.out(Easing.cubic) }),
            withTiming(0, { duration: 130, easing: Easing.inOut(Easing.quad) }),
          ),
        );
        cancelAnimation(likeBurst);
        likeBurst.set(
          withSequence(
            withTiming(0, { duration: 0 }),
            withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }),
          ),
        );
      } else {
        likeRotate.set(0);
        likeTranslateY.set(0);
        likeScale.set(
          withSequence(
            withTiming(0.88, { duration: 65, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 120, easing: Easing.out(Easing.cubic) }),
          ),
        );
      }
    }
    reactToHymn(1);
  };

  const handleDislikeTap = () => {
    const willDislike = hymnSummary.myReaction !== -1;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!reduceMotion) {
      cancelAnimation(dislikeScale);
      cancelAnimation(dislikeRotate);
      dislikeScale.set(
        withSequence(
          withTiming(0.84, { duration: 65, easing: Easing.out(Easing.quad) }),
          withTiming(1.08, { duration: 100, easing: Easing.out(Easing.cubic) }),
          withTiming(1, { duration: 110, easing: Easing.inOut(Easing.quad) }),
        ),
      );
      if (willDislike) {
        dislikeRotate.set(
          withSequence(
            withTiming(12, { duration: 75, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 140, easing: Easing.out(Easing.cubic) }),
          ),
        );
      } else {
        dislikeRotate.set(0);
      }
    }
    reactToHymn(-1);
  };

  const numberLabel = useCallback(
    (h: { id: string | number; number: string | number }) =>
      (String(h.id).startsWith('E') ? t.chorusNumberLabel : t.hymnNumberLabel).replace(
        '{n}',
        String(h.number),
      ),
    [t],
  );

  const handleShare = (_h: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShareSheetVisible(true);
  };

  const rawHymn = ALL_HYMNS_BY_ID.get(String(id));
  const hymn = useMemo(
    () => (rawHymn ? getLocalizedHymn(rawHymn, hymnLanguage) : undefined),
    [rawHymn, hymnLanguage],
  );

  useEffect(() => {
    if (hymn && isFocused && !isPreview) addRecent(String(hymn.id));
  }, [hymn, addRecent, isFocused, isPreview]);

  const stanzas = useMemo(
    () =>
      hymn
        ? parseHymnStanzas(formatRepeatMarks(hymn.lyrics, readerRepeatMarkStyle), hymnLanguage)
        : [],
    [hymn, hymnLanguage, readerRepeatMarkStyle],
  );
  const allHymnLineCandidates = useMemo<AutoFitLineCandidate[]>(() => {
    const out: AutoFitLineCandidate[] = [];
    for (const stanza of stanzas) {
      for (const rawLine of stanza.text.split('\n')) {
        const clean = rawLine.trim();
        if (clean) out.push({ text: clean, isCoro: stanza.isCoro });
      }
    }
    return out;
  }, [stanzas]);
  const customizePreviewStanzas = useMemo<CustomizePreviewStanza[]>(
    () =>
      stanzas.map((stanza) => ({
        label: stanza.isCoro
          ? stanza.coroLabel || formatChorusLabel(undefined, hymnLanguage)
          : String(stanza.verseNum),
        isCoro: stanza.isCoro,
        lines: stanza.text
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      })),
    [hymnLanguage, stanzas],
  );

  const manualLyricFontSize = Math.round(22 * fontSizeMultiplier);
  const effectiveLineHeightMultiplier = readerCustomLayout
    ? lineHeightMultiplier
    : DEFAULT_LINE_HEIGHT_MULTIPLIER;
  const effectiveLetterSpacingPct = readerCustomLayout ? readerLetterSpacing : 0;
  const effectiveWordSpacing = readerCustomLayout ? readerWordSpacing : 0;
  const effectiveVerseNumberStyle = readerCustomLayout ? readerVerseNumberStyle : 'top';
  const effectiveChorusStyle = readerCustomLayout ? readerChorusStyle : 'match';
  const hasMarginChorus = effectiveChorusStyle === 'margin';
  const hasMarginNumbers = effectiveVerseNumberStyle === 'margin';
  const hasNumberedChorus = useMemo(
    () => stanzas.some((s) => s.isCoro && Boolean(s.coroOrdinal)),
    [stanzas],
  );
  const marginGutterWidth = hasMarginChorus
    ? hymnLanguage === 'en'
      ? hasNumberedChorus
        ? 88
        : 70
      : hasNumberedChorus
        ? 72
        : 58
    : hasMarginNumbers
      ? 30
      : 0;
  const sideSafeWidth = useTransformLandscape
    ? landscapeSideInset * 2
    : insets.left + insets.right;
  const readerContentWidth = IS_IPAD
    ? Math.min(effectiveViewportWidth - sideSafeWidth, 780)
    : effectiveViewportWidth - sideSafeWidth;
  const effectivePaddingH = computeReaderHorizontalPadding(
    readerContentWidth,
    readerMarginOffset,
    readerCustomLayout,
  );
  const readerAvailableWidth = Math.max(
    160,
    readerContentWidth - effectivePaddingH * 2 - (marginGutterWidth > 0 ? marginGutterWidth + 10 : 0),
  );
  const autoFitMaxPx = IS_IPAD ? MAX_AUTO_FIT_TABLET_PX : MAX_AUTO_FIT_PHONE_PX;

  const activeProbeCandidates = useMemo(
    () =>
      readerAutoFitWidth && !isPreview
        ? findWidestCandidateLines(
            allHymnLineCandidates,
            3,
            effectiveLetterSpacingPct,
            effectiveWordSpacing,
          )
        : [],
    [
      allHymnLineCandidates,
      effectiveLetterSpacingPct,
      effectiveWordSpacing,
      isPreview,
      readerAutoFitWidth,
    ],
  );
  const activeProbeKey = useMemo(
    () =>
      readerAutoFitWidth && !isPreview
        ? buildAutoFitProbeKey({
            candidates: activeProbeCandidates,
            fontStyle: readerFontStyle,
            boldText: readerBoldText,
            letterSpacingPct: effectiveLetterSpacingPct,
            wordSpacingPct: effectiveWordSpacing,
          })
        : '',
    [
      activeProbeCandidates,
      effectiveLetterSpacingPct,
      effectiveWordSpacing,
      isPreview,
      readerAutoFitWidth,
      readerBoldText,
      readerFontStyle,
    ],
  );
  const [measuredProbe, setMeasuredProbe] = useState<{ key: string; width: number } | null>(null);
  const handleMeasuredProbe = useCallback((key: string, width: number) => {
    setMeasuredProbe((prev) =>
      prev && prev.key === key && Math.abs(prev.width - width) < 0.5 ? prev : { key, width },
    );
  }, []);

  const lyricFontSize = useMemo(() => {
    if (!readerAutoFitWidth) return manualLyricFontSize;
    if (measuredProbe && measuredProbe.key === activeProbeKey && measuredProbe.width > 0) {
      return computeExactFitFontSize({
        measuredWidth: measuredProbe.width,
        availableWidth: readerAvailableWidth,
        maxPx: autoFitMaxPx,
      });
    }
    return estimateAutoFitFontSize({
      lines: allHymnLineCandidates,
      availableWidth: readerAvailableWidth,
      fontStyle: readerFontStyle,
      boldText: readerBoldText,
      letterSpacingPct: effectiveLetterSpacingPct,
      wordSpacingPct: effectiveWordSpacing,
      maxPx: autoFitMaxPx,
    });
  }, [
    activeProbeKey,
    allHymnLineCandidates,
    autoFitMaxPx,
    effectiveLetterSpacingPct,
    effectiveWordSpacing,
    manualLyricFontSize,
    measuredProbe,
    readerAutoFitWidth,
    readerAvailableWidth,
    readerBoldText,
    readerFontStyle,
  ]);

  const lyricLineHeight = Math.round(lyricFontSize * effectiveLineHeightMultiplier);
  // Keep CoreText line box >= 1.24× so Line 1 ascenders & Spanish diacritics (¡ÁÉÍÓÚ)
  // NEVER slice off at compact line-spacing (0.85×–1.20×); pull lines 2+ upward cleanly.
  const safeLyricLineHeight = Math.max(lyricLineHeight, Math.round(lyricFontSize * 1.24));
  const tightLineOffset = lyricLineHeight < safeLyricLineHeight ? lyricLineHeight - safeLyricLineHeight : 0;
  // Proportional editorial vertical rhythm scaling smoothly across 0.85× -> 1.65× -> 2.60×
  const compactT = Math.max(0, Math.min(1, (effectiveLineHeightMultiplier - 0.85) / (1.65 - 0.85)));
  const spaciousT = Math.max(0, (effectiveLineHeightMultiplier - 1.65) / (2.6 - 1.65));
  const numberMarginBottom = Math.round(2 + compactT * 4 + spaciousT * 4);
  const headerMarginBottom = Math.round(8 + compactT * 12 + spaciousT * 10);
  const stanzaLabelMarginBottom = Math.round(2 + compactT * 4 + spaciousT * 4);
  const stanzaMarginBottom = Math.round(8 + compactT * 14 + spaciousT * 16);
  const effectiveLetterSpacing = readerCustomLayout
    ? (lyricFontSize * readerLetterSpacing) / 100
    : 0;
  // Clear top padding beneath the frosted Liquid Glass header container (full-bleed in Fullscreen Focus)
  const headerTopPad = isCompactLandscape ? landscapeTopInset : insets.top;
  const headerSidePad = isCompactLandscape ? landscapeSideInset : 10;
  const effectiveScrollPaddingH = useTransformLandscape
    ? landscapeSideInset + effectivePaddingH
    : effectivePaddingH;
  const readerTopPad = isPreview
    ? 0
    : isFullscreen
      ? isCompactLandscape
        ? 16
        : Math.max(insets.top, 18) + 8
      : headerTopPad + (isCompactLandscape ? 50 : 60);
  const effectiveTextAlign = readerCustomLayout ? readerTextAlign : 'center';
  const isBlockCentered =
    readerCustomLayout &&
    ((readerTextAlign === 'left' && readerCenterBlock) || hasMarginNumbers || hasMarginChorus);
  const isHymnalLayout = readerCustomLayout && readerVerseNumberStyle === 'margin';
  const effectiveAlignItems = effectiveTextAlign === 'left' ? ('flex-start' as const) : ('center' as const);
  // Theme-reactive coro label colour: Sacred Ink burgundy in light, warm cream-white in dark
  const CORO_COLOR = isDarkMode ? '#FCF9F2' : '#6e1619';
  const TITLE_COLOR = isDarkMode ? '#FCF9F2' : theme.primary;

  const renderStanzaNode = useCallback(
    (
      stanza: Stanza,
      idx: number,
      total: number,
      metrics: { fontSize: number; safeLH: number; tightOffset: number; letterSpacing: number },
    ) => {
      const isCoroCentered = stanza.isCoro && effectiveChorusStyle === 'center';
      const isCoroMargin = stanza.isCoro && effectiveChorusStyle === 'margin';
      const isVerseMargin = !stanza.isCoro && effectiveVerseNumberStyle === 'margin';
      const useMarginRow = isCoroMargin || isVerseMargin;
      const stanzaTextAlign: 'center' | 'left' = isCoroCentered
        ? 'center'
        : useMarginRow
          ? 'left'
          : effectiveTextAlign;
      const blockCenteredHere = !isCoroCentered && isBlockCentered;
      const labelText = stanza.isCoro
        ? stanza.coroLabel || formatChorusLabel(undefined, hymnLanguage)
        : String(stanza.verseNum);

      if (useMarginRow) {
        return (
          <View
            key={idx}
            style={[
              styles.stanzaMarginRow,
              idx < total - 1 && { marginBottom: stanzaMarginBottom },
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.72}
              style={[
                styles.stanzaMarginGutter,
                { width: marginGutterWidth || 30, lineHeight: metrics.safeLH },
                stanza.isCoro
                  ? [styles.stanzaMarginGutterCoro, { color: CORO_COLOR }]
                  : {
                      color: theme.onSurfaceVariant,
                      fontSize: Math.max(13, Math.round(metrics.fontSize * 0.72)),
                    },
              ]}
            >
              {stanza.isCoro ? `${labelText}:` : labelText}
            </Text>
            <View style={styles.stanzaMarginLines}>
              {stanza.text.split('\n').map((line, lineIdx) => (
                <Text
                  key={lineIdx}
                  style={[
                    styles.stanzaTextMargin,
                    stanza.isCoro ? [styles.stanzaTextCoro, readerFonts.coro] : readerFonts.lyric,
                    {
                      color: theme.onSurface,
                      fontSize: metrics.fontSize,
                      lineHeight: metrics.safeLH,
                      marginTop: lineIdx === 0 ? 0 : metrics.tightOffset,
                      letterSpacing: metrics.letterSpacing,
                      textAlign: 'left',
                    },
                  ]}
                >
                  {renderWordSpacedLine(
                    line,
                    metrics.fontSize,
                    effectiveWordSpacing,
                    metrics.letterSpacing,
                  )}
                </Text>
              ))}
            </View>
          </View>
        );
      }

      const sharedGutterOffset = marginGutterWidth > 0 ? marginGutterWidth + 10 : 0;

      return (
        <View
          key={idx}
          style={[
            blockCenteredHere ? styles.stanzaBlockCentered : styles.stanzaBlock,
            isCoroCentered && styles.stanzaBlockCenterAxis,
            !blockCenteredHere && !isCoroCentered && { alignItems: effectiveAlignItems },
            sharedGutterOffset > 0 && { paddingLeft: sharedGutterOffset },
            idx < total - 1 && { marginBottom: stanzaMarginBottom },
          ]}
        >
          <Text
            style={[
              styles.stanzaLabel,
              { marginBottom: stanzaLabelMarginBottom, alignSelf: 'center', textAlign: 'center' },
              stanza.isCoro
                ? [styles.stanzaLabelCoro, { color: CORO_COLOR }]
                : [styles.stanzaLabelVerse, { color: theme.onSurfaceVariant }],
            ]}
          >
            {labelText}
          </Text>
          <View
            style={
              blockCenteredHere
                ? styles.stanzaLinesWrapCentered
                : [
                    styles.stanzaLinesWrap,
                    { alignItems: isCoroCentered ? 'center' : effectiveAlignItems },
                  ]
            }
          >
            {stanza.text.split('\n').map((line, lineIdx) => (
              <Text
                key={lineIdx}
                style={[
                  blockCenteredHere ? styles.stanzaTextCenteredBlock : styles.stanzaText,
                  stanza.isCoro ? [styles.stanzaTextCoro, readerFonts.coro] : readerFonts.lyric,
                  {
                    color: theme.onSurface,
                    fontSize: metrics.fontSize,
                    lineHeight: metrics.safeLH,
                    marginTop: lineIdx === 0 ? 0 : metrics.tightOffset,
                    letterSpacing: metrics.letterSpacing,
                    textAlign: stanzaTextAlign,
                  },
                ]}
              >
                {renderWordSpacedLine(
                  line,
                  metrics.fontSize,
                  effectiveWordSpacing,
                  metrics.letterSpacing,
                )}
              </Text>
            ))}
          </View>
        </View>
      );
    },
    [
      CORO_COLOR,
      effectiveAlignItems,
      effectiveChorusStyle,
      effectiveTextAlign,
      effectiveVerseNumberStyle,
      effectiveWordSpacing,
      hymnLanguage,
      isBlockCentered,
      marginGutterWidth,
      readerFonts.coro,
      readerFonts.lyric,
      stanzaLabelMarginBottom,
      stanzaMarginBottom,
      theme.onSurface,
      theme.onSurfaceVariant,
    ],
  );

  // Use animation: 'none' on intra-hymn replace so completed paper curls commit instantaneously without double-fading.
  // In iOS transformed sideways mode, hide all 4 iOS 26 UIScrollEdgeEffect blur pockets on the direct first-descendant
  // ScrollView so UIKit's automatic variableBlur pocket never fogs over rotated lyrics.
  const screenOptions = useMemo(
    () => ({
      animation: 'none' as const,
      gestureEnabled: false,
      headerShown: false,
      contentStyle: { backgroundColor: theme.background },
      scrollEdgeEffects: useTransformLandscape
        ? {
            top: 'hidden' as const,
            bottom: 'hidden' as const,
            left: 'hidden' as const,
            right: 'hidden' as const,
          }
        : {
            top: 'automatic' as const,
            bottom: 'automatic' as const,
            left: 'automatic' as const,
            right: 'automatic' as const,
          },
    }),
    [theme.background, useTransformLandscape],
  );

  // ── Pixel-identical static hymn canvas for curl underlays & back-of-page bleed-through ──
  const renderStaticHymnPreview = useCallback(
    (hymnData: any, options?: { transparentBg?: boolean; syncScroll?: boolean }) => {
      if (!hymnData) return null;
      const localizedPreview = getLocalizedHymn(hymnData, hymnLanguage);
      const parsedPreviewStanzas = parseHymnStanzas(
        formatRepeatMarks(localizedPreview.lyrics, readerRepeatMarkStyle),
        hymnLanguage,
      );
      // Non-scrolled underlays always start at y = 0; capping at 5 stanzas overflows any phone/iPad
      // viewport while cutting synchronous preview layout cost in half during fast page turns.
      const previewStanzas = options?.syncScroll
        ? parsedPreviewStanzas
        : parsedPreviewStanzas.slice(0, 5);
      const previewTitleSize = computeSingleLineTitleSize(localizedPreview.title, effectiveViewportWidth);
      const isActiveHymnPreview = Boolean(hymn && String(hymnData.id) === String(hymn.id));
      let previewFontSize = manualLyricFontSize;
      if (readerAutoFitWidth) {
        if (isActiveHymnPreview) {
          previewFontSize = lyricFontSize;
        } else {
          const allPreviewLines: AutoFitLineCandidate[] = [];
          for (const st of parsedPreviewStanzas) {
            for (const rawLine of st.text.split('\n')) {
              const clean = rawLine.trim();
              if (clean) allPreviewLines.push({ text: clean, isCoro: st.isCoro });
            }
          }
          previewFontSize = estimateAutoFitFontSize({
            lines: allPreviewLines,
            availableWidth: readerAvailableWidth,
            fontStyle: readerFontStyle,
            boldText: readerBoldText,
            letterSpacingPct: effectiveLetterSpacingPct,
            wordSpacingPct: effectiveWordSpacing,
            maxPx: autoFitMaxPx,
          });
        }
      }
      const previewTargetLH = Math.round(previewFontSize * effectiveLineHeightMultiplier);
      const previewSafeLH = Math.max(previewTargetLH, Math.round(previewFontSize * 1.24));
      const previewTightOffset =
        previewTargetLH < previewSafeLH ? previewTargetLH - previewSafeLH : 0;
      const previewLetterSpacing = readerCustomLayout
        ? (previewFontSize * readerLetterSpacing) / 100
        : 0;
      const bgStyle = options?.transparentBg
        ? styles.previewTransparent
        : { backgroundColor: theme.background };

      const innerContent = (
        <>
          <View
            style={[
              styles.hymnHeader,
              isHymnalLayout && styles.hymnHeaderHymnal,
              { marginBottom: headerMarginBottom },
            ]}
          >
            {isHymnalLayout ? (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.45}
                style={[
                  styles.hymnTitle,
                  styles.hymnTitleHymnal,
                  readerFonts.title,
                  {
                    color: TITLE_COLOR,
                    fontSize: previewTitleSize,
                    lineHeight: Math.round(previewTitleSize * 1.2),
                  },
                ]}
              >
                <Text style={styles.hymnTitleInlineNum}>{`${localizedPreview.number}   `}</Text>
                {localizedPreview.title}
              </Text>
            ) : (
              <>
                <Text
                  style={[
                    styles.hymnNumber,
                    { color: theme.onSurfaceVariant, marginBottom: numberMarginBottom },
                  ]}
                >
                  {numberLabel(localizedPreview)}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.58}
                  style={[
                    styles.hymnTitle,
                    readerFonts.title,
                    {
                      color: TITLE_COLOR,
                      fontSize: previewTitleSize,
                      lineHeight: Math.round(previewTitleSize * 1.2),
                    },
                  ]}
                >
                  {localizedPreview.title}
                </Text>
              </>
            )}

            {(localizedPreview.author || localizedPreview.reference) ? (
              <View style={[styles.metaRow, isHymnalLayout && styles.metaRowHymnal]}>
                {localizedPreview.author ? (
                  <Text style={[styles.metaText, isHymnalLayout && styles.metaTextHymnal, { color: theme.onSurfaceVariant }]}>
                    {localizedPreview.author.toUpperCase()}
                  </Text>
                ) : null}
                {localizedPreview.author && localizedPreview.reference ? (
                  <View
                    style={[
                      styles.metaDot,
                      { backgroundColor: theme.outlineVariant, opacity: 0.35 },
                    ]}
                  />
                ) : null}
                {localizedPreview.reference ? (
                  <Text style={[styles.metaText, isHymnalLayout && styles.metaTextHymnal, { color: theme.onSurfaceVariant }]}>
                    {localizedPreview.reference.toUpperCase()}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>

          <View style={[styles.lyricsArea, isBlockCentered && styles.lyricsAreaCentered]}>
            <View style={isBlockCentered ? styles.centeredLyricsColumn : styles.fullWidthColumn}>
              {previewStanzas.map((stanza, idx) =>
                renderStanzaNode(stanza, idx, previewStanzas.length, {
                  fontSize: previewFontSize,
                  safeLH: previewSafeLH,
                  tightOffset: previewTightOffset,
                  letterSpacing: previewLetterSpacing,
                }),
              )}
            </View>
          </View>

          <View style={[styles.hymnFooter, { borderTopColor: theme.outlineVariant + '1A' }]}>
            <Text style={[styles.footerText, { color: theme.onSurfaceVariant }]}>
              {localizedPreview.author ? localizedPreview.author : t.appName}
            </Text>
          </View>

          <View style={{ height: 180 }} />
        </>
      );

      return (
        <View style={[styles.root, bgStyle]}>
          <SafeAreaView style={[styles.safe, bgStyle]} edges={['left', 'right']}>
            <View style={styles.previewClip}>
              {options?.syncScroll ? (
                <Animated.View
                  style={[
                    styles.scroll,
                    { paddingHorizontal: effectivePaddingH, paddingTop: readerTopPad },
                    IS_IPAD && styles.tabletCenter,
                    backScrollAnimatedStyle,
                  ]}
                >
                  {innerContent}
                </Animated.View>
              ) : (
                <View
                  style={[
                    styles.scroll,
                    { paddingHorizontal: effectivePaddingH, paddingTop: readerTopPad },
                    IS_IPAD && styles.tabletCenter,
                  ]}
                >
                  {innerContent}
                </View>
              )}
            </View>
          </SafeAreaView>
        </View>
      );
    },
    [
      TITLE_COLOR,
      autoFitMaxPx,
      backScrollAnimatedStyle,
      effectiveLetterSpacingPct,
      effectiveLineHeightMultiplier,
      effectivePaddingH,
      effectiveWordSpacing,
      headerMarginBottom,
      hymn,
      hymnLanguage,
      isBlockCentered,
      isHymnalLayout,
      lyricFontSize,
      manualLyricFontSize,
      numberLabel,
      numberMarginBottom,
      readerAutoFitWidth,
      readerAvailableWidth,
      readerBoldText,
      readerCustomLayout,
      readerFontStyle,
      readerFonts.title,
      readerLetterSpacing,
      readerRepeatMarkStyle,
      readerTopPad,
      renderStanzaNode,
      t.appName,
      theme.background,
      theme.onSurfaceVariant,
      theme.outlineVariant,
      effectiveViewportWidth,
    ],
  );

  const prevPagePreview = useMemo(
    () => (isFocused && !isPreview ? renderStaticHymnPreview(prevHymn) : null),
    [isFocused, isPreview, prevHymn, renderStaticHymnPreview],
  );
  const prevBackPreview = useMemo(
    () => (isFocused && !isPreview ? renderStaticHymnPreview(prevHymn, { transparentBg: true }) : null),
    [isFocused, isPreview, prevHymn, renderStaticHymnPreview],
  );
  const nextPagePreview = useMemo(
    () => (isFocused && !isPreview ? renderStaticHymnPreview(nextHymn) : null),
    [isFocused, isPreview, nextHymn, renderStaticHymnPreview],
  );
  const currentBackPreview = useMemo(
    () => (isFocused && !isPreview ? renderStaticHymnPreview(rawHymn, { transparentBg: true, syncScroll: true }) : null),
    [isFocused, isPreview, rawHymn, renderStaticHymnPreview],
  );

  if (!hymn) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={{ marginTop: insets.top + 4, marginLeft: 14 }}>
          <GlassCloseButton onPress={handleClose} accessibilityLabel={t.close} />
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: theme.onSurface, ...fonts.regular, fontSize: 18 }}>
            {t.hymnNotFound}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const activeTitleSize = computeSingleLineTitleSize(hymn.title, effectiveViewportWidth);
  const hymnIsFav = isFavorite(String(hymn.id));
  const cloudActive = Boolean(user) || hymnIsFav || hymnSummary.myReaction !== 0;
  const syncStatusLabel = isSyncing
    ? t.authSyncingStatus
    : syncBlocked
      ? t.readerSyncNowHint
      : t.readerSyncedShort;

  const menuAccent = isDarkMode ? '#FCF9F2' : theme.primary;
  const menuDivider = isDarkMode ? 'rgba(255,255,255,0.11)' : 'rgba(23,18,17,0.09)';
  const menuChipBg = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(23,18,17,0.05)';
  const menuChipActiveBg = isDarkMode ? 'rgba(252,249,242,0.18)' : 'rgba(110,22,25,0.12)';
  const menuPressedBg = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(23,18,17,0.06)';

  const compactMenu = isCompactLandscape;
  const quickMenuContent = (
    <View style={[styles.quickMenuInner, compactMenu && styles.quickMenuInnerCompact]}>
      {/* 1. Quiet Flush Cloud Sync Header (1-tap sync at top, zero nested box clutter) */}
      <Pressable
        accessibilityRole="button"
        disabled={isSyncing}
        onPress={() => void handleCloudSyncPress()}
        style={({ pressed }) => [
          styles.cloudStatusRow,
          compactMenu && styles.cloudStatusRowCompact,
          pressed && { backgroundColor: menuPressedBg },
        ]}
      >
        <View style={styles.quickActionIconSlot}>
          {isSyncing ? (
            <ActivityIndicator size="small" color={menuAccent} />
          ) : (
            <AppMenuIcon
              ios={
                !user
                  ? 'icloud'
                  : syncBlocked
                    ? 'arrow.clockwise.icloud'
                    : 'checkmark.icloud.fill'
              }
              android={
                !user
                  ? 'cloud-queue'
                  : syncBlocked
                    ? 'sync'
                    : 'cloud-done'
              }
              size={20}
              containerSize={22}
              weight="medium"
              color={!user ? menuAccent : syncBlocked ? menuAccent : '#34C759'}
            />
          )}
        </View>
        <View style={styles.cloudStatusCopy}>
          <Text style={[styles.cloudStatusTitle, { color: theme.onSurface }]} numberOfLines={1}>
            {user ? user.displayName || t.readerCloudAccountRow : t.authSignIn}
          </Text>
          <Text
            style={[styles.cloudStatusSub, { color: theme.onSurfaceVariant }]}
            numberOfLines={1}
          >
            {user ? syncStatusLabel : t.readerCloudSignInHint}
          </Text>
        </View>
        {user ? (
          <AppMenuIcon
            ios="arrow.triangle.2.circlepath"
            android="sync"
            size={16}
            containerSize={19}
            weight="semibold"
            color={theme.onSurfaceVariant}
          />
        ) : (
          <AppMenuIcon
            ios="chevron.right"
            android="chevron-right"
            size={14}
            containerSize={16}
            weight="semibold"
            color={theme.onSurfaceVariant}
          />
        )}
      </Pressable>

      <View style={[styles.quickMenuDivider, { backgroundColor: menuDivider }]} />

      {/* 2. Primary Hymn Reactions Bar (Apple iOS 26 inline bar + MusicPlayer micro-animations) */}
      <View style={styles.quickReactRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hymnIsFav ? t.offlineAudioBadge : t.save}
          onPress={() => handleBookmark(hymn)}
          style={({ pressed }) => [
            styles.quickReactChip,
            compactMenu && styles.quickReactChipCompact,
            styles.quickReactChipFlex,
            {
              backgroundColor: hymnIsFav ? menuChipActiveBg : menuChipBg,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <Animated.View style={favAnimStyle}>
            <AppMenuIcon
              ios={hymnIsFav ? 'bookmark.fill' : 'bookmark'}
              android={hymnIsFav ? 'bookmark' : 'bookmark-border'}
              size={17}
              containerSize={19}
              weight="semibold"
              color={hymnIsFav ? menuAccent : theme.onSurface}
            />
          </Animated.View>
          <Text
            style={[
              styles.quickReactText,
              { color: hymnIsFav ? menuAccent : theme.onSurface },
            ]}
            numberOfLines={1}
          >
            {hymnIsFav ? t.offlineAudioBadge : t.save}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.playerLike}
          onPress={handleLikeTap}
          style={({ pressed }) => [
            styles.quickReactChip,
            compactMenu && styles.quickReactChipCompact,
            styles.quickReactIconChip,
            {
              backgroundColor: hymnSummary.myReaction === 1 ? menuChipActiveBg : menuChipBg,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <View style={styles.quickLikeAnchor}>
            <LikeSparkBurst progress={likeBurst} compact />
            <Animated.View style={likeAnimStyle}>
              <AppMenuIcon
                ios={hymnSummary.myReaction === 1 ? 'hand.thumbsup.fill' : 'hand.thumbsup'}
                android={hymnSummary.myReaction === 1 ? 'thumb-up' : 'thumb-up-off-alt'}
                size={17}
                containerSize={19}
                weight="semibold"
                color={hymnSummary.myReaction === 1 ? menuAccent : theme.onSurface}
              />
            </Animated.View>
          </View>
          {hymnSummary.likesCount > 0 ? (
            <Text
              style={[
                styles.quickReactCount,
                { color: hymnSummary.myReaction === 1 ? menuAccent : theme.onSurface },
              ]}
            >
              {String(hymnSummary.likesCount)}
            </Text>
          ) : null}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.playerDislike}
          onPress={handleDislikeTap}
          style={({ pressed }) => [
            styles.quickReactChip,
            compactMenu && styles.quickReactChipCompact,
            styles.quickReactIconChip,
            {
              backgroundColor: hymnSummary.myReaction === -1 ? menuChipActiveBg : menuChipBg,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <Animated.View style={dislikeAnimStyle}>
            <AppMenuIcon
              ios={hymnSummary.myReaction === -1 ? 'hand.thumbsdown.fill' : 'hand.thumbsdown'}
              android={hymnSummary.myReaction === -1 ? 'thumb-down' : 'thumb-down-off-alt'}
              size={17}
              containerSize={19}
              weight="semibold"
              color={hymnSummary.myReaction === -1 ? menuAccent : theme.onSurface}
            />
          </Animated.View>
          {isAdmin &&
          typeof hymnSummary.dislikesCount === 'number' &&
          hymnSummary.dislikesCount > 0 ? (
            <Text style={[styles.quickReactCount, { color: '#D97706' }]}>
              {String(hymnSummary.dislikesCount)}
            </Text>
          ) : null}
        </Pressable>
      </View>

      <View style={[styles.quickMenuDivider, { backgroundColor: menuDivider }]} />

      {/* 3. Reordered 2-Group Action List (Group 1: Listas · Compartir · Comentarios | Group 2: Proyector · Pantalla completa · Idioma) */}
      <View style={styles.quickActionList}>
        {/* Group 1 — Organize, Share & Community */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setQuickMenuOpen(false);
            setPlaylistModalVisible(true);
          }}
          style={({ pressed }) => [
            styles.quickActionItem,
            compactMenu && styles.quickActionItemCompact,
            pressed && { backgroundColor: menuPressedBg },
          ]}
        >
          <View style={styles.quickActionIconSlot}>
            <AppMenuIcon
              ios="text.badge.plus"
              android="playlist-add"
              size={20}
              containerSize={22}
              weight="medium"
              color={menuAccent}
            />
          </View>
          <Text style={[styles.quickActionLabel, compactMenu && styles.quickActionLabelCompact, { color: theme.onSurface }]} numberOfLines={1}>
            {t.readerAddToPlaylist}
          </Text>
        </Pressable>

        <View style={[styles.quickActionInsetDivider, { backgroundColor: menuDivider }]} />

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setQuickMenuOpen(false);
            handleShare(hymn);
          }}
          style={({ pressed }) => [
            styles.quickActionItem,
            compactMenu && styles.quickActionItemCompact,
            pressed && { backgroundColor: menuPressedBg },
          ]}
        >
          <View style={styles.quickActionIconSlot}>
            <AppMenuIcon
              ios="square.and.arrow.up"
              android="share"
              size={19}
              containerSize={22}
              weight="medium"
              color={menuAccent}
            />
          </View>
          <Text style={[styles.quickActionLabel, compactMenu && styles.quickActionLabelCompact, { color: theme.onSurface }]} numberOfLines={1}>
            {t.readerShareAndPdfAction}
          </Text>
        </Pressable>

        <View style={[styles.quickActionInsetDivider, { backgroundColor: menuDivider }]} />

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setQuickMenuOpen(false);
            router.push({
              pathname: '/community-chat',
              params: { channel: 'church-himnos', hymnId: String(id), compose: '1' },
            } as any);
          }}
          style={({ pressed }) => [
            styles.quickActionItem,
            compactMenu && styles.quickActionItemCompact,
            pressed && { backgroundColor: menuPressedBg },
          ]}
        >
          <View style={styles.quickActionIconSlot}>
            <AppMenuIcon
              ios="bubble.left.and.bubble.right"
              android="forum"
              size={18}
              containerSize={22}
              weight="medium"
              color={menuAccent}
            />
          </View>
          <Text style={[styles.quickActionLabel, compactMenu && styles.quickActionLabelCompact, { color: theme.onSurface }]} numberOfLines={1}>
            {t.readerCommentInCommunity}
          </Text>
        </Pressable>

        {/* Subtle iOS 26 UIMenu group separator */}
        <View style={[styles.quickMenuGroupBreak, compactMenu && styles.quickMenuGroupBreakCompact, { backgroundColor: menuDivider }]} />

        {/* Group 2 — View & Reading Mode */}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setQuickMenuOpen(false);
            setProjectorVisible(true);
          }}
          style={({ pressed }) => [
            styles.quickActionItem,
            compactMenu && styles.quickActionItemCompact,
            pressed && { backgroundColor: menuPressedBg },
          ]}
        >
          <View style={styles.quickActionIconSlot}>
            <ProjectorIcon size={20} color={menuAccent} />
          </View>
          <Text style={[styles.quickActionLabel, compactMenu && styles.quickActionLabelCompact, { color: theme.onSurface }]} numberOfLines={1}>
            {t.readerProjectorAction}
          </Text>
        </Pressable>

        <View style={[styles.quickActionInsetDivider, { backgroundColor: menuDivider }]} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.readerLandscapeAction}
          accessibilityState={{ selected: readerLandscapeMode }}
          onPress={() => {
            Haptics.haptic.selection();
            setQuickMenuOpen(false);
            if (readerLandscapeMode) {
              setManualOrientation('auto');
              setReaderLandscapeMode(false);
            } else {
              setReaderLandscapeMode(true);
              if (nativeOrientationAvailable && !isNativeLandscape) {
                setManualOrientation(
                  readerLandscapeSide === 'left' ? 'landscapeLeft' : 'landscapeRight',
                );
              }
            }
          }}
          style={({ pressed }) => [
            styles.quickActionItem,
            compactMenu && styles.quickActionItemCompact,
            pressed && { backgroundColor: menuPressedBg },
          ]}
        >
          <View style={styles.quickActionIconSlot}>
            <AppMenuIcon
              ios="rotate.right"
              android="screen-rotation"
              size={18}
              containerSize={22}
              weight="medium"
              color={menuAccent}
            />
          </View>
          <Text style={[styles.quickActionLabel, compactMenu && styles.quickActionLabelCompact, { color: theme.onSurface }]} numberOfLines={1}>
            {t.readerLandscapeAction}
          </Text>
          {readerLandscapeMode ? (
            <AppMenuIcon
              ios="checkmark"
              android="check"
              size={14}
              containerSize={18}
              weight="semibold"
              color={menuAccent}
            />
          ) : null}
        </Pressable>

        <View style={[styles.quickActionInsetDivider, { backgroundColor: menuDivider }]} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.readerFullscreenAction}
          onPress={() => {
            Haptics.haptic.selection();
            setFullscreenMode(!isFullscreen);
          }}
          style={({ pressed }) => [
            styles.quickActionItem,
            compactMenu && styles.quickActionItemCompact,
            pressed && { backgroundColor: menuPressedBg },
          ]}
        >
          <View style={styles.quickActionIconSlot}>
            <AppMenuIcon
              ios={isFullscreen ? 'arrow.down.right.and.arrow.up.left' : 'arrow.up.left.and.arrow.down.right'}
              android={isFullscreen ? 'fullscreen-exit' : 'fullscreen'}
              size={18}
              containerSize={22}
              weight="medium"
              color={menuAccent}
            />
          </View>
          <Text style={[styles.quickActionLabel, compactMenu && styles.quickActionLabelCompact, { color: theme.onSurface }]} numberOfLines={1}>
            {t.readerFullscreenAction}
          </Text>
        </Pressable>

        <View style={[styles.quickActionInsetDivider, { backgroundColor: menuDivider }]} />

        {HAS_NATIVE_MENU ? (
          <MenuView
            title={t.hymnLanguage}
            themeVariant={isDarkMode ? 'dark' : 'light'}
            shouldOpenOnLongPress={false}
            isAnchoredToRight
            style={styles.quickActionMenuWrap}
            actions={[
              {
                id: 'es',
                title: t.spanish,
                state: hymnLanguage === 'es' ? 'on' : 'off',
              },
              {
                id: 'en',
                title: t.english,
                state: hymnLanguage === 'en' ? 'on' : 'off',
              },
            ]}
            onPressAction={({ nativeEvent }) => {
              const nextLang = nativeEvent.event;
              if (nextLang === 'es' || nextLang === 'en') {
                Haptics.haptic.selection();
                if (nextLang !== hymnLanguage) {
                  setHymnLanguage(nextLang);
                }
                setQuickMenuOpen(false);
              }
            }}
          >
            <View
              accessibilityRole="button"
              accessibilityLabel={`${t.hymnLanguage}: ${hymnLanguage === 'es' ? t.spanish : t.english}`}
              style={[styles.quickActionItem, compactMenu && styles.quickActionItemCompact]}
            >
              <View style={styles.quickActionIconSlot}>
                <AppMenuIcon
                  ios="globe"
                  android="translate"
                  size={19}
                  containerSize={22}
                  weight="medium"
                  color={menuAccent}
                />
              </View>
              <Text style={[styles.quickActionLabel, compactMenu && styles.quickActionLabelCompact, { color: theme.onSurface }]} numberOfLines={1}>
                {t.readerLanguageAction}
              </Text>
              <View style={[styles.languageValuePill, { backgroundColor: menuChipBg }]}>
                <Text style={[styles.commentsCountText, { color: theme.onSurfaceVariant }]}>
                  {hymnLanguage === 'es' ? t.spanish : t.english}
                </Text>
                <AppMenuIcon
                  ios="chevron.up.chevron.down"
                  android="unfold-more"
                  size={11}
                  containerSize={13}
                  weight="semibold"
                  color={theme.onSurfaceVariant}
                />
              </View>
            </View>
          </MenuView>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.hymnLanguage}
            onPress={() => {
              Haptics.haptic.selection();
              setHymnLanguage(hymnLanguage === 'es' ? 'en' : 'es');
            }}
            style={({ pressed }) => [
              styles.quickActionItem,
              compactMenu && styles.quickActionItemCompact,
              pressed && { backgroundColor: menuPressedBg },
            ]}
          >
            <View style={styles.quickActionIconSlot}>
              <AppMenuIcon
                ios="globe"
                android="translate"
                size={19}
                containerSize={22}
                weight="medium"
                color={menuAccent}
              />
            </View>
            <Text style={[styles.quickActionLabel, compactMenu && styles.quickActionLabelCompact, { color: theme.onSurface }]} numberOfLines={1}>
              {t.readerLanguageAction}
            </Text>
            <View style={[styles.languageValuePill, { backgroundColor: menuChipBg }]}>
              <Text style={[styles.commentsCountText, { color: theme.onSurfaceVariant }]}>
                {hymnLanguage === 'es' ? t.spanish : t.english}
              </Text>
            </View>
          </Pressable>
        )}
      </View>
    </View>
  );

  if (isPreview) {
    return <HymnPeekPreview hymnId={String(id)} />;
  }

  const readerLyricsContent = (
    <Pressable onPress={toggleFullscreen} accessible={false} style={{ flexGrow: 1 }}>
      {/* ─── Editorial Header (Printed-Hymnal single-line number+title in Himnario; centered eyebrow+title in Centrado/Bloque) ─── */}
      <View
        style={[
          styles.hymnHeader,
          isHymnalLayout && styles.hymnHeaderHymnal,
          { marginBottom: headerMarginBottom },
        ]}
      >
        {isHymnalLayout ? (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.45}
            style={[
              styles.hymnTitle,
              styles.hymnTitleHymnal,
              readerFonts.title,
              {
                color: TITLE_COLOR,
                fontSize: activeTitleSize,
                lineHeight: Math.round(activeTitleSize * 1.2),
              },
            ]}
          >
            <Text style={styles.hymnTitleInlineNum}>{`${hymn.number}   `}</Text>
            {hymn.title}
          </Text>
        ) : (
          <>
            <Text
              style={[
                styles.hymnNumber,
                { color: theme.onSurfaceVariant, marginBottom: numberMarginBottom },
              ]}
            >
              {numberLabel(hymn)}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.58}
              style={[
                styles.hymnTitle,
                readerFonts.title,
                {
                  color: TITLE_COLOR,
                  fontSize: activeTitleSize,
                  lineHeight: Math.round(activeTitleSize * 1.2),
                },
              ]}
            >
              {hymn.title}
            </Text>
          </>
        )}

        {(hymn.author || hymn.reference) ? (
          <View style={[styles.metaRow, isHymnalLayout && styles.metaRowHymnal]}>
            {hymn.author ? (
              <Text style={[styles.metaText, isHymnalLayout && styles.metaTextHymnal, { color: theme.onSurfaceVariant }]}>
                {hymn.author.toUpperCase()}
              </Text>
            ) : null}
            {hymn.author && hymn.reference ? (
              <View
                style={[
                  styles.metaDot,
                  { backgroundColor: theme.outlineVariant, opacity: 0.35 },
                ]}
              />
            ) : null}
            {hymn.reference ? (
              <Text style={[styles.metaText, isHymnalLayout && styles.metaTextHymnal, { color: theme.onSurfaceVariant }]}>
                {hymn.reference.toUpperCase()}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* ─── Optically Centered / Custom-Aligned Stanzas ──────────────────────── */}
      <View style={[styles.lyricsArea, isBlockCentered && styles.lyricsAreaCentered]}>
        <View style={isBlockCentered ? styles.centeredLyricsColumn : undefined}>
          {stanzas.map((stanza, idx) =>
            renderStanzaNode(stanza, idx, stanzas.length, {
              fontSize: lyricFontSize,
              safeLH: safeLyricLineHeight,
              tightOffset: tightLineOffset,
              letterSpacing: effectiveLetterSpacing,
            }),
          )}
        </View>
      </View>

      {/* ─── Footer ──────────────────────────────────────────── */}
      <View style={[styles.hymnFooter, { borderTopColor: theme.outlineVariant + '1A' }]}>
        <Text style={[styles.footerText, { color: theme.onSurfaceVariant }]}>
          {hymn.author ? `${hymn.author}` : t.appName}
        </Text>
        {hymn.audioCredit?.name ? (
          <Text style={[styles.creditText, { color: theme.onSurfaceVariant }]}>
            {`Audio: @${hymn.audioCredit.name}`}
          </Text>
        ) : null}
        <TouchableOpacity
          onPress={() =>
            openFeedbackSheet(router, {
              hymnId: hymn.id,
              hymnNumber: hymn.number,
              hymnTitle: hymn.title,
            })
          }
          style={styles.footerReportBtn}
          activeOpacity={0.7}
        >
          <MaterialIcons name="mail-outline" size={15} color={TITLE_COLOR} />
          <Text
            style={[styles.footerReportText, { color: TITLE_COLOR }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            {t.reportHymnError}
          </Text>
          <MaterialIcons name="chevron-right" size={16} color={TITLE_COLOR} />
        </TouchableOpacity>
      </View>

      <View style={{ height: isCompactLandscape ? 110 : 180 }} />
    </Pressable>
  );

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: theme.background },
        useTransformLandscape && styles.rotatedRootCenter,
      ]}
    >
      <Stack.Screen options={screenOptions} />
      {!isPreview && !projectorVisible ? (
        <StatusBar hidden={isFullscreen || useTransformLandscape} animated />
      ) : null}

      {/* ── Reader Stage (FIRST native view child so RNSScreen's first-descendant ScrollView finder reaches our rotated UIScrollView to hide iOS 26 UIScrollEdgeEffect) ── */}
      <View
        style={
          useTransformLandscape
            ? {
                width: viewportHeight,
                height: viewportWidth,
                overflow: 'hidden',
                position: 'relative',
                transform: [{ rotate: readerLandscapeSide === 'left' ? '-90deg' : '90deg' }],
              }
            : styles.stageFill
        }
      >
      {useTransformLandscape ? (
        /* ── Zero-UIScrollView 120fps Reanimated Sideways Scroller (100% immune to iOS 26 UIScrollEdgeEffect blur) ── */
        <GestureDetector gesture={landscapePanGesture}>
          <View style={[styles.landscapeScrollClip, { backgroundColor: theme.background }]}>
            <Animated.View
              onLayout={(e) => updateLandscapeMaxScroll(e.nativeEvent.layout.height)}
              style={[
                styles.scroll,
                styles.landscapeScrollContent,
                {
                  paddingHorizontal: effectiveScrollPaddingH,
                  paddingTop: readerTopPad,
                  minHeight: viewportWidth,
                },
                landscapeScrollAnimStyle,
              ]}
            >
              {readerLyricsContent}
            </Animated.View>
          </View>
        </GestureDetector>
      ) : (
        /* ── 120fps 3-Layer Physical Paper-Curl Reader Canvas (full edge-to-edge height) ── */
        <PageFlipTransition
          ref={pageFlipRef}
          pageKey={String(id)}
          onSwipeFlip={handleSwipeFlip}
          gestureEnabled={!quickMenuOpen && !isPreview}
          hasPrev={Boolean(prevHymn)}
          hasNext={Boolean(nextHymn)}
          isDarkMode={isDarkMode}
          pageBackgroundColor={theme.background}
          renderPrevPage={() => prevPagePreview}
          renderNextPage={() => nextPagePreview}
          renderCurrentBack={() => currentBackPreview}
          renderPrevBack={() => prevBackPreview}
        >
          <SafeAreaView
            style={[styles.safe, { backgroundColor: theme.background }]}
            edges={['left', 'right']}
          >
            <ScrollView
              ref={scrollViewRef}
              style={[styles.scrollView, { backgroundColor: theme.background }]}
              contentContainerStyle={[
                styles.scroll,
                { paddingHorizontal: effectiveScrollPaddingH, paddingTop: readerTopPad, flexGrow: 1 },
                IS_IPAD && styles.tabletCenter,
              ]}
              contentInsetAdjustmentBehavior="never"
              automaticallyAdjustContentInsets={false}
              showsVerticalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={32}
            >
              {readerLyricsContent}
            </ScrollView>
          </SafeAreaView>
        </PageFlipTransition>
      )}

      {/* ─── Frosted Liquid Glass 3-Zone Reader Header Container (solid translucent bar when rotated sideways to prevent rotated UIVisualEffectView blur bleed) ── */}
      {!isPreview ? (
        <Animated.View
          pointerEvents={isFullscreen ? 'none' : 'auto'}
          style={[
            styles.headerContainer,
            {
              paddingTop: headerTopPad,
              borderBottomColor: isDarkMode
                ? 'rgba(255,255,255,0.10)'
                : 'rgba(23,18,17,0.08)',
              backgroundColor:
                Platform.OS === 'ios' && !reduceTransparency && !useTransformLandscape
                  ? 'transparent'
                  : isDarkMode
                    ? 'rgba(6,6,8,0.95)'
                    : 'rgba(252,249,242,0.96)',
            },
            fsHeaderAnimStyle,
          ]}
        >
          {Platform.OS === 'ios' && !reduceTransparency && !useTransformLandscape ? (
            <>
              <BlurView
                pointerEvents="none"
                intensity={isDarkMode ? 76 : 82}
                tint={isDarkMode ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
                style={StyleSheet.absoluteFill}
              />
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(6,6,8,0.62)'
                      : 'rgba(252,249,242,0.74)',
                  },
                ]}
              />
            </>
          ) : null}
          <View style={[styles.header, { paddingHorizontal: headerSidePad }]}>
            <GlassCloseButton
              onPress={handleClose}
              accessibilityLabel={t.close}
              size={36}
            />

            <View pointerEvents="none" style={styles.headerTitleCenterWrap}>
              <Image
                source={isDarkMode ? HEADER_LOGO_DARK : HEADER_LOGO_LIGHT}
                style={styles.headerLogo}
                resizeMode="contain"
                accessibilityRole="image"
                accessibilityLabel="El Buen Pastor"
              />
            </View>

            <View style={styles.headerRightGroup}>
              {isCompactLandscape ? (
                <>
                  {Platform.OS === 'ios' ? (
                    <GlassSurface
                      isInteractive
                      glassEffectStyle="regular"
                      intensity={65}
                      style={styles.headerFlipPill}
                    >
                      <Pressable
                        onPress={handleFlipLandscape180}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={t.readerFlipLandscapeSide}
                        style={({ pressed }) => [
                          styles.headerPillHit,
                          { opacity: pressed ? 0.65 : 1 },
                        ]}
                      >
                        <Text
                          style={[
                            styles.headerPillText,
                            { color: isDarkMode ? '#FFFFFF' : theme.primary },
                          ]}
                          numberOfLines={1}
                        >
                          180°
                        </Text>
                      </Pressable>
                    </GlassSurface>
                  ) : (
                    <Pressable
                      onPress={handleFlipLandscape180}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t.readerFlipLandscapeSide}
                      style={({ pressed }) => [
                        styles.headerFallbackPill,
                        {
                          backgroundColor: isDarkMode
                            ? 'rgba(255,255,255,0.14)'
                            : 'rgba(23,18,17,0.08)',
                          borderColor: isDarkMode
                            ? 'rgba(255,255,255,0.16)'
                            : 'rgba(23,18,17,0.10)',
                          opacity: pressed ? 0.68 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.headerPillText,
                          { color: isDarkMode ? '#FFFFFF' : theme.primary },
                        ]}
                        numberOfLines={1}
                      >
                        180°
                      </Text>
                    </Pressable>
                  )}

                  {Platform.OS === 'ios' ? (
                    <GlassSurface
                      isInteractive
                      glassEffectStyle="regular"
                      intensity={65}
                      tintColor={
                        isDarkMode
                          ? 'rgba(252,249,242,0.14)'
                          : 'rgba(110,22,25,0.10)'
                      }
                      style={styles.headerExitLandscapePill}
                    >
                      <Pressable
                        onPress={handleReturnToPortrait}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={t.readerExitLandscape}
                        style={({ pressed }) => [
                          styles.headerPillHit,
                          { opacity: pressed ? 0.65 : 1 },
                        ]}
                      >
                        <AppMenuIcon
                          ios="rotate.right"
                          android="screen-rotation"
                          size={14}
                          containerSize={16}
                          weight="semibold"
                          color={isDarkMode ? '#FFFFFF' : theme.primary}
                        />
                        <Text
                          style={[
                            styles.headerPillText,
                            { color: isDarkMode ? '#FFFFFF' : theme.primary },
                          ]}
                          numberOfLines={1}
                        >
                          {t.readerPortraitShort}
                        </Text>
                      </Pressable>
                    </GlassSurface>
                  ) : (
                    <Pressable
                      onPress={handleReturnToPortrait}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t.readerExitLandscape}
                      style={({ pressed }) => [
                        styles.headerFallbackPill,
                        {
                          backgroundColor: isDarkMode
                            ? 'rgba(252,249,242,0.18)'
                            : 'rgba(110,22,25,0.10)',
                          borderColor: isDarkMode
                            ? 'rgba(255,255,255,0.20)'
                            : 'rgba(110,22,25,0.18)',
                          opacity: pressed ? 0.68 : 1,
                        },
                      ]}
                    >
                      <AppMenuIcon
                        ios="rotate.right"
                        android="screen-rotation"
                        size={14}
                        containerSize={16}
                        weight="semibold"
                        color={isDarkMode ? '#FFFFFF' : theme.primary}
                      />
                      <Text
                        style={[
                          styles.headerPillText,
                          { color: isDarkMode ? '#FFFFFF' : theme.primary },
                        ]}
                        numberOfLines={1}
                      >
                        {t.readerPortraitShort}
                      </Text>
                    </Pressable>
                  )}
                </>
              ) : isLandscapeReader && nativeOrientationAvailable && !IS_IPAD ? (
                Platform.OS === 'ios' ? (
                  <GlassSurface
                    isInteractive
                    glassEffectStyle="regular"
                    intensity={65}
                    style={styles.cloudGlassCircle}
                  >
                    <Pressable
                      onPress={handleManualRotateToLandscape}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t.readerRotateToLandscape}
                      style={({ pressed }) => [
                        styles.cloudGlassHit,
                        { opacity: pressed ? 0.65 : 1 },
                      ]}
                    >
                      <AppMenuIcon
                        ios="rotate.right"
                        android="screen-rotation"
                        size={17}
                        containerSize={19}
                        weight="medium"
                        color={isDarkMode ? '#FFFFFF' : theme.primary}
                      />
                    </Pressable>
                  </GlassSurface>
                ) : (
                  <Pressable
                    onPress={handleManualRotateToLandscape}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t.readerRotateToLandscape}
                    style={({ pressed }) => [
                      styles.cloudFallbackCircle,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(23,18,17,0.08)',
                        borderColor: isDarkMode
                          ? 'rgba(255,255,255,0.16)'
                          : 'rgba(23,18,17,0.10)',
                        opacity: pressed ? 0.68 : 1,
                      },
                    ]}
                  >
                    <AppMenuIcon
                      ios="rotate.right"
                      android="screen-rotation"
                      size={17}
                      containerSize={19}
                      weight="medium"
                      color={isDarkMode ? '#FFFFFF' : theme.primary}
                    />
                  </Pressable>
                )
              ) : null}

            <View style={styles.cloudGlassWrap}>
              {Platform.OS === 'ios' ? (
                <GlassSurface
                  isInteractive
                  glassEffectStyle="regular"
                  intensity={65}
                  tintColor={
                    quickMenuOpen
                      ? isDarkMode
                        ? 'rgba(255,255,255,0.16)'
                        : 'rgba(110,22,25,0.12)'
                      : undefined
                  }
                  style={styles.cloudGlassCircle}
                >
                  <Pressable
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setQuickMenuOpen((prev) => !prev);
                    }}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t.readerQuickActionsButton}
                    style={({ pressed }) => [
                      styles.cloudGlassHit,
                      { opacity: pressed ? 0.65 : 1 },
                    ]}
                  >
                    <AppMenuIcon
                      ios={cloudActive ? 'cloud.fill' : 'cloud'}
                      android={cloudActive ? 'cloud' : 'cloud-queue'}
                      size={18}
                      containerSize={20}
                      weight="medium"
                      color={isDarkMode ? '#FFFFFF' : theme.primary}
                    />
                  </Pressable>
                </GlassSurface>
              ) : (
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setQuickMenuOpen((prev) => !prev);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t.readerQuickActionsButton}
                  style={({ pressed }) => [
                    styles.cloudFallbackCircle,
                    {
                      backgroundColor: quickMenuOpen
                        ? isDarkMode
                          ? 'rgba(255,255,255,0.20)'
                          : 'rgba(110,22,25,0.12)'
                        : isDarkMode
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(23,18,17,0.08)',
                      borderColor: isDarkMode
                        ? 'rgba(255,255,255,0.16)'
                        : 'rgba(23,18,17,0.10)',
                      opacity: pressed ? 0.68 : 1,
                    },
                  ]}
                >
                  <AppMenuIcon
                    ios={cloudActive ? 'cloud.fill' : 'cloud'}
                    android={cloudActive ? 'cloud' : 'cloud-queue'}
                    size={18}
                    containerSize={20}
                    weight="medium"
                    color={isDarkMode ? '#FFFFFF' : theme.primary}
                  />
                </Pressable>
              )}
              {Boolean(user) && !syncBlocked ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.cloudSyncedDot,
                    {
                      backgroundColor: '#34C759',
                      borderColor: theme.background,
                    },
                  ]}
                />
              ) : null}
            </View>
            </View>
          </View>
        </Animated.View>
      ) : null}

      {/* ── Subtle Clear Liquid Glass Exit Circle while in Fullscreen Focus Mode ── */}
      {!isPreview && isFullscreen ? (
        <Animated.View
          style={[
            styles.fullscreenExitWrap,
            {
              top: isCompactLandscape ? 12 : Math.max(insets.top, 16) + 4,
              right: isCompactLandscape ? landscapeSideInset : 14,
            },
            fsExitPillAnimStyle,
          ]}
        >
          {Platform.OS === 'ios' ? (
            <GlassSurface
              isInteractive
              glassEffectStyle="clear"
              intensity={42}
              style={styles.cloudGlassCircle}
            >
              <Pressable
                onPress={() => {
                  Haptics.haptic.selection();
                  setFullscreenMode(false);
                }}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t.readerExitFullscreen}
                style={({ pressed }) => [styles.cloudGlassHit, { opacity: pressed ? 0.6 : 1 }]}
              >
                <AppMenuIcon
                  ios="arrow.down.right.and.arrow.up.left"
                  android="fullscreen-exit"
                  size={16}
                  containerSize={18}
                  weight="medium"
                  color={isDarkMode ? '#FFFFFF' : theme.primary}
                />
              </Pressable>
            </GlassSurface>
          ) : (
            <Pressable
              onPress={() => {
                Haptics.haptic.selection();
                setFullscreenMode(false);
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t.readerExitFullscreen}
              style={({ pressed }) => [
                styles.cloudFallbackCircle,
                {
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.14)' : 'rgba(23,18,17,0.08)',
                  borderColor: isDarkMode ? 'rgba(255,255,255,0.16)' : 'rgba(23,18,17,0.10)',
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <AppMenuIcon
                ios="arrow.down.right.and.arrow.up.left"
                android="fullscreen-exit"
                size={16}
                containerSize={18}
                weight="medium"
                color={isDarkMode ? '#FFFFFF' : theme.primary}
              />
            </Pressable>
          )}
        </Animated.View>
      ) : null}

      {/* ─── Floating Top-Right Liquid Glass Quick-Actions Popover ─────── */}
      {quickMenuOpen ? (
        <View pointerEvents="box-none" style={styles.quickMenuOverlay}>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.quickMenuScrim, quickMenuBackdropStyle]}
          />
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setQuickMenuOpen(false);
            }}
          />
          <Animated.View
            style={[
              styles.quickMenuAnchor,
              {
                top: isCompactLandscape ? headerTopPad + 42 : headerTopPad + 48,
                right: isCompactLandscape ? landscapeSideInset : 12,
              },
              quickMenuPopoverStyle,
            ]}
          >
            {Platform.OS === 'ios' ? (
              <View
                style={[
                  styles.quickMenuShadowWrap,
                  {
                    shadowColor: '#000000',
                    shadowOpacity: isDarkMode ? 0.5 : 0.16,
                  },
                ]}
              >
                <GlassSurface
                  stableBackdrop
                  intensity={90}
                  tonalColor={isDarkMode ? '#1C1C1E' : '#FAF7F2'}
                  style={[styles.quickMenuGlass, compactMenu && styles.quickMenuGlassCompact]}
                >
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(22, 20, 22, 0.34)'
                          : 'rgba(255, 253, 249, 0.42)',
                      },
                    ]}
                  />
                  {quickMenuContent}
                </GlassSurface>
              </View>
            ) : (
              <View
                style={[
                  styles.quickMenuAndroidCard,
                  {
                    backgroundColor: theme.surfaceVariants.containerLow,
                    borderColor: menuDivider,
                  },
                ]}
              >
                {quickMenuContent}
              </View>
            )}
          </Animated.View>
        </View>
      ) : null}

      {/* ─── Bottom Reading Controls (hidden in iOS Peek Preview for clean editorial lyrics) ──── */}
      {isPreview ? (
        <LinearGradient
          pointerEvents="none"
          colors={[
            isDarkMode ? 'rgba(1,1,1,0)' : 'rgba(252,249,242,0)',
            isDarkMode ? 'rgba(1,1,1,0.92)' : 'rgba(252,249,242,0.94)',
          ]}
          style={[styles.bottomScrim, { height: 54 }]}
        />
      ) : Platform.OS === 'android' ? (
        <Animated.View pointerEvents={isFullscreen ? 'none' : 'box-none'} style={fsBottomAnimStyle}>
          <AndroidReaderControls
            onText={() => setTextSizeSheetVisible(true)}
            onTheme={toggleTheme}
            onAudio={() => handlePlayAudio(hymn)}
            hasAudio={hymnAudio(hymn)}
          />
        </Animated.View>
      ) : (
        <Animated.View
          pointerEvents={isFullscreen || (isCompactLandscape && textSizeSheetVisible) ? 'none' : 'box-none'}
          style={[
            StyleSheet.absoluteFill,
            fsBottomAnimStyle,
            isCompactLandscape && textSizeSheetVisible && { opacity: 0 },
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[
              isDarkMode ? 'rgba(1,1,1,0)' : 'rgba(252,249,242,0)',
              isDarkMode ? 'rgba(1,1,1,0.82)' : 'rgba(252,249,242,0.86)',
              isDarkMode ? '#010101' : '#fcf9f2',
            ]}
            locations={[0, 0.56, 1]}
            style={[
              styles.bottomScrim,
              {
                height: isCompactLandscape
                  ? 82
                  : Math.max(insets.bottom, 22) + 96,
              },
            ]}
          />
          <View
            pointerEvents={showFullPlayer ? 'none' : 'box-none'}
            style={[
              styles.floatWrap,
              {
                bottom: isCompactLandscape
                  ? landscapeBottomInset
                  : Math.max(insets.bottom, 22),
              },
              isCompactLandscape && {
                paddingLeft: Math.max(insets.left, landscapeSideInset) + 74,
                paddingRight: Math.max(insets.right, landscapeSideInset) + 74,
              },
            ]}
          >
            {landscapeInlineMiniPlayerVisible ? (
              /* ── Sideways Landscape Unified Single-Row Dock: Inline iOS 26 MiniPlayer + Compact AA/Theme Pill ── */
              <GlassGroup spacing={8} style={styles.landscapeUnifiedDock}>
                <MiniPlayer variant="inline-dock" showWhileExpanded />

                <GlassSurface
                  intensity={60}
                  isInteractive
                  glassEffectStyle="regular"
                  tonalColor={theme.surfaceVariants.containerLow}
                  style={[styles.landscapeCompactControlsPill, { shadowColor: theme.onSurface }]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.textSize}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setQuickMenuOpen(false);
                      setTextSizeSheetVisible(true);
                    }}
                    style={({ pressed }) => [
                      styles.landscapeCompactBtn,
                      pressed && { opacity: 0.65 },
                    ]}
                  >
                    <AppMenuIcon
                      ios="textformat.size"
                      android="format-size"
                      size={17}
                      containerSize={20}
                      weight="medium"
                      color={theme.primary}
                    />
                  </Pressable>

                  <View style={[styles.controlDivider, { height: 20, backgroundColor: theme.outlineVariant }]} />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={isDarkMode ? t.lightMode : t.darkMode}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      toggleTheme();
                    }}
                    style={({ pressed }) => [
                      styles.landscapeCompactBtn,
                      pressed && { opacity: 0.65 },
                    ]}
                  >
                    <AppMenuIcon
                      ios={isDarkMode ? 'sun.max.fill' : 'moon.fill'}
                      android={isDarkMode ? 'light-mode' : 'dark-mode'}
                      size={16}
                      containerSize={20}
                      weight="medium"
                      color={theme.primary}
                    />
                  </Pressable>
                </GlassSurface>
              </GlassGroup>
            ) : (
            <GlassGroup
              spacing={10}
              style={[
                styles.readerGlassGroup,
                isCompactLandscape && styles.readerGlassGroupLandscape,
              ]}
            >
              {/* Left/Center Frosted Liquid Glass Reading Controls Capsule */}
              <GlassSurface
                intensity={60}
                isInteractive
                glassEffectStyle="regular"
                tonalColor={theme.surfaceVariants.containerLow}
                style={[
                  styles.readerControlsPill,
                  isCompactLandscape && styles.readerControlsPillLandscape,
                  { shadowColor: theme.onSurface },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.textSize}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setQuickMenuOpen(false);
                    setTextSizeSheetVisible(true);
                  }}
                  style={({ pressed }) => [styles.readerControlBtn, pressed && { opacity: 0.65 }]}
                >
                  <AppMenuIcon
                    ios="textformat.size"
                    android="format-size"
                    size={19}
                    containerSize={22}
                    weight="medium"
                    color={theme.primary}
                  />
                  <Text
                    style={[styles.readerControlLabel, { color: theme.onSurface }]}
                    numberOfLines={1}
                  >
                    {t.textSize}
                  </Text>
                </Pressable>

                <View style={[styles.controlDivider, { backgroundColor: theme.outlineVariant }]} />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isDarkMode ? t.lightMode : t.darkMode}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    toggleTheme();
                  }}
                  style={({ pressed }) => [styles.readerControlBtn, pressed && { opacity: 0.65 }]}
                >
                  <AppMenuIcon
                    ios={isDarkMode ? 'sun.max.fill' : 'moon.fill'}
                    android={isDarkMode ? 'light-mode' : 'dark-mode'}
                    size={18}
                    containerSize={22}
                    weight="medium"
                    color={theme.primary}
                  />
                  <Text
                    style={[styles.readerControlLabel, { color: theme.onSurface }]}
                    numberOfLines={1}
                  >
                    {isDarkMode ? t.lightMode : t.darkMode}
                  </Text>
                </Pressable>
              </GlassSurface>

              {/* Right Detached Prominent Play / Live Equalizer Circle (avoids duplicate static ▶ when this exact hymn is already active in MiniPlayer) */}
              {hymnAudio(hymn) ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isCurrentHymnLoaded ? t.nowPlaying : t.audio}
                  onPress={() => handlePlayAudio(hymn)}
                  style={({ pressed }) => [
                    styles.readerAudioCircle,
                    isCompactLandscape && styles.readerAudioCircleLandscape,
                    {
                      backgroundColor: theme.primary,
                      shadowColor: '#000000',
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  {isCurrentHymnLoaded ? (
                    <AnimatedEqualizer
                      playing={isPlaying}
                      color={theme.onPrimary}
                      size={18}
                    />
                  ) : (
                    <AppMenuIcon
                      ios="play.fill"
                      android="play-arrow"
                      size={20}
                      containerSize={22}
                      weight="semibold"
                      color={theme.onPrimary}
                    />
                  )}
                  {offlineSnapshot.savedIds.has(String(hymn.id)) ? (
                    <View
                      style={[
                        styles.savedBadgeDot,
                        {
                          backgroundColor: '#34C759',
                          borderColor: theme.primary,
                          top: 6,
                          right: 6,
                        },
                      ]}
                    />
                  ) : null}
                </Pressable>
              ) : (
                <GlassSurface
                  intensity={55}
                  glassEffectStyle="regular"
                  style={[
                    styles.readerAudioCircle,
                    isCompactLandscape && styles.readerAudioCircleLandscape,
                    { opacity: 0.42 },
                  ]}
                >
                  <View style={styles.readerAudioDisabledInner}>
                    <AppMenuIcon
                      ios="speaker.slash"
                      android="volume-off"
                      size={18}
                      containerSize={22}
                      weight="medium"
                      color={theme.onSurfaceVariant}
                    />
                  </View>
                </GlassSurface>
              )}
            </GlassGroup>
            )}
          </View>
        </Animated.View>
      )}

      {/* ── Prev / Next hymn Liquid Glass navigation pills (fade smoothly in Fullscreen Focus or sideways Configurar Texto) ── */}
      {!isPreview && (prevHymn || nextHymn) ? (
        <Animated.View
          pointerEvents={isFullscreen || hideNavForLandscapeSheet ? 'none' : 'box-none'}
          style={[StyleSheet.absoluteFill, navArrowsAnimStyle]}
        >
          {prevHymn ? (
            <GlassSurface
              intensity={62}
              isInteractive
              glassEffectStyle="regular"
              tonalColor={theme.surfaceVariants.containerLow}
              style={[
                styles.hymnNavPill,
                styles.hymnNavBtnLeft,
                {
                  bottom: isCompactLandscape ? landscapeBottomInset + 7 : baseNavBtnBottom,
                  left: isCompactLandscape ? Math.max(insets.left, landscapeSideInset) : 16,
                  shadowColor: '#000000',
                  borderColor: isDarkMode ? 'rgba(255,255,255,0.14)' : 'rgba(23,18,17,0.08)',
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.projectorPrev}
                style={({ pressed }) => [
                  styles.hymnNavPillHit,
                  styles.hymnNavPillHitLeft,
                  pressed && { opacity: 0.65 },
                ]}
                onPress={goToPrev}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <AppMenuIcon
                  ios="chevron.left"
                  android="chevron-left"
                  size={13}
                  containerSize={15}
                  weight="semibold"
                  color={theme.primary}
                />
                <Text style={[styles.hymnNavBtnText, { color: theme.onSurface }]} numberOfLines={1}>
                  {prevHymn.number}
                </Text>
              </Pressable>
            </GlassSurface>
          ) : null}
          {nextHymn ? (
            <GlassSurface
              intensity={62}
              isInteractive
              glassEffectStyle="regular"
              tonalColor={theme.surfaceVariants.containerLow}
              style={[
                styles.hymnNavPill,
                styles.hymnNavBtnRight,
                {
                  bottom: isCompactLandscape ? landscapeBottomInset + 7 : baseNavBtnBottom,
                  right: isCompactLandscape ? Math.max(insets.right, landscapeSideInset) : 16,
                  shadowColor: '#000000',
                  borderColor: isDarkMode ? 'rgba(255,255,255,0.14)' : 'rgba(23,18,17,0.08)',
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.projectorNext}
                style={({ pressed }) => [
                  styles.hymnNavPillHit,
                  styles.hymnNavPillHitRight,
                  pressed && { opacity: 0.65 },
                ]}
                onPress={goToNext}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={[styles.hymnNavBtnText, { color: theme.onSurface }]} numberOfLines={1}>
                  {nextHymn.number}
                </Text>
                <AppMenuIcon
                  ios="chevron.right"
                  android="chevron-right"
                  size={13}
                  containerSize={15}
                  weight="semibold"
                  color={theme.primary}
                />
              </Pressable>
            </GlassSurface>
          ) : null}
        </Animated.View>
      ) : null}
      </View>

      {/* ── Hidden CoreText probe for exact single-line Auto-fit font sizing (placed after Reader Stage so subviews[0] leads directly to UIScrollView) ── */}
      <AutoFitMeasureProbe
        enabled={readerAutoFitWidth && isFocused && !isPreview}
        probeKey={activeProbeKey}
        candidates={activeProbeCandidates}
        lyricFont={readerFonts.lyric}
        coroFont={readerFonts.coro}
        letterSpacingPct={effectiveLetterSpacingPct}
        wordSpacingPct={effectiveWordSpacing}
        onMeasuredWidth={handleMeasuredProbe}
      />

      {isFocused ? (
        <>
          {/* ─── Add to Playlist Modal ───────────────────────── */}
          <AddToPlaylistModal
            visible={playlistModalVisible}
            onClose={() => setPlaylistModalVisible(false)}
            hymnId={String(hymn.id)}
          />

          {/* ─── Compact Floating Configurar Texto Liquid Glass Popover ── */}
          <TextSizeSheet
            visible={textSizeSheetVisible}
            onClose={() => setTextSizeSheetVisible(false)}
            onOpenCustomize={() => setCustomizeReadingVisible(true)}
            landscapeSide={useTransformLandscape ? readerLandscapeSide : null}
          />

          {/* ─── Full Customize Reading Studio (live-previewing this exact hymn) ── */}
          <CustomizeReadingSheet
            visible={customizeReadingVisible}
            onClose={() => setCustomizeReadingVisible(false)}
            previewNumber={hymn.number}
            previewTitle={hymn.title}
            previewStanzas={customizePreviewStanzas}
            allHymnLines={allHymnLineCandidates}
          />

          {/* ─── Projector / Presentation Mode ───────────────── */}
          <ProjectorModal
            visible={projectorVisible}
            onClose={() => setProjectorVisible(false)}
            hymn={hymn}
            stanzas={stanzas}
            initialDarkMode={isDarkMode}
            onSelectHymn={(nextId) => {
              const target = ALL_HYMNS_BY_ID.get(String(nextId));
              if (target) {
                commitNavigateToHymn(target);
              } else {
                router.replace(`/hymn/${nextId}` as any);
              }
            }}
          />

          {/* ─── Unified Share & Print PDF Sheet ─────────────── */}
          <ShareSheet
            visible={shareSheetVisible}
            onClose={() => setShareSheetVisible(false)}
            hymn={hymn}
          />
        </>
      ) : null}
    </View>
  );
}

const { width: windowWidth } = Dimensions.get('window');

const styles = StyleSheet.create({
  root: { flex: 1 },
  rotatedRootCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  stageFill: {
    flex: 1,
    width: '100%',
    position: 'relative',
  },
  headerRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerFlipPill: {
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  headerExitLandscapePill: {
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  headerPillHit: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  headerFallbackPill: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  headerPillText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: -0.1,
    fontVariant: ['tabular-nums'],
  },
  landscapeScrollClip: {
    flex: 1,
    overflow: 'hidden',
  },
  landscapeScrollContent: {
    width: '100%',
    flexShrink: 0,
  },
  tabletCenter: {
    maxWidth: 780,
    width: '100%',
    alignSelf: 'center',
  },
  safe: { flex: 1 },
  scrollView: { flex: 1 },
  previewClip: { flex: 1, overflow: 'hidden' },
  previewTransparent: { backgroundColor: 'transparent' },
  container: { flex: 1 },

  // Prev / Next hymn Liquid Glass floating pills
  hymnNavPill: {
    position: 'absolute',
    bottom: 100,
    height: 34,
    borderRadius: 17,
    borderWidth: Platform.OS === 'ios' ? 0 : StyleSheet.hairlineWidth,
    zIndex: 55,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  hymnNavBtnLeft: { left: 16 },
  hymnNavBtnRight: { right: 16 },
  hymnNavPillHit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  hymnNavPillHitLeft: {
    paddingLeft: 10,
    paddingRight: 13,
  },
  hymnNavPillHitRight: {
    paddingLeft: 13,
    paddingRight: 10,
  },
  hymnNavBtnText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    letterSpacing: 0.15,
    fontVariant: ['tabular-nums'],
  },
  // Floating Transparent 3-Zone Header (overlaid over full-bleed lyrics canvas)
  previewHeaderContainer: {
    left: 0,
    right: 0,
    zIndex: 30,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: 10,
    paddingBottom: 6,
  },
  previewHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 34,
  },
  cloudGlassWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenExitWrap: {
    position: 'absolute',
    right: 12,
    zIndex: 42,
  },
  cloudGlassCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cloudGlassHit: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cloudFallbackCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCenterWrap: {
    position: 'absolute',
    left: 56,
    right: 56,
    top: 0,
    bottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogo: {
    width: 146,
    height: 31,
  },
  cloudSyncedDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },

  // Floating Top-Right Liquid Glass Quick-Actions Popover
  quickMenuOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 88,
  },
  quickMenuScrim: {
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  quickMenuAnchor: {
    position: 'absolute',
    right: 14,
    width: Math.min(286, windowWidth - 28),
    zIndex: 90,
  },
  quickMenuShadowWrap: {
    borderRadius: 26,
    borderCurve: 'continuous',
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
  },
  quickMenuGlass: {
    borderRadius: 26,
    borderCurve: 'continuous',
    padding: 8,
  },
  quickMenuGlassCompact: {
    borderRadius: 22,
    padding: 6,
  },
  quickMenuAndroidCard: {
    borderRadius: 24,
    padding: 8,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 14,
  },
  quickMenuInner: {
    gap: 6,
  },
  quickMenuInnerCompact: {
    gap: 3,
  },
  quickReactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 2,
    paddingVertical: 1,
    overflow: 'visible',
    zIndex: 2,
  },
  quickReactChip: {
    height: 44,
    paddingHorizontal: 13,
    borderRadius: 15,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'visible',
  },
  quickReactChipCompact: {
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  quickReactChipFlex: {
    flex: 1,
    minWidth: 0,
  },
  quickReactIconChip: {
    minWidth: 48,
  },
  quickLikeAnchor: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  quickReactText: {
    ...fonts.sansSemiBold,
    fontSize: 15,
    letterSpacing: -0.15,
    flexShrink: 1,
  },
  quickReactCount: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  quickMenuDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 6,
  },
  quickMenuGroupBreak: {
    height: 5,
    borderRadius: 3,
    marginHorizontal: 6,
    marginVertical: 4,
    opacity: 0.45,
  },
  quickMenuGroupBreakCompact: {
    height: 3,
    marginVertical: 2,
  },
  quickActionList: {
    gap: 0,
  },
  quickActionMenuWrap: {
    width: '100%',
  },
  quickActionItem: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quickActionItemCompact: {
    minHeight: 31,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 10,
  },
  quickActionIconSlot: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionInsetDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 48,
    marginRight: 10,
    opacity: 0.7,
  },
  quickActionLabel: {
    ...fonts.sansMedium,
    fontSize: 17,
    letterSpacing: -0.2,
    flex: 1,
  },
  quickActionLabelCompact: {
    fontSize: 15,
  },
  commentsCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  languageValuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  commentsCountText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  cloudStatusRow: {
    minHeight: 50,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cloudStatusRowCompact: {
    minHeight: 36,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 10,
  },
  cloudStatusCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  cloudStatusTitle: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
    letterSpacing: -0.15,
  },
  cloudStatusSub: {
    ...fonts.sansRegular,
    fontSize: 13,
  },

  // Editorial Hymn Typography & Optical Centering (matches `docs/css/reading-player.css`)
  scroll: {
    paddingHorizontal: 24,
  },
  hymnHeader: {
    alignItems: 'center',
    paddingTop: 10,
    marginBottom: 24,
  },
  hymnHeaderHymnal: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    alignItems: 'center',
  },
  hymnNumber: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    letterSpacing: 2.6,
    paddingLeft: 2.6, // Exact compensation for iOS CoreText trailing kerning
    textAlign: 'center',
    marginBottom: 8,
    opacity: 0.78,
  },
  hymnTitle: {
    ...fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
    textAlign: 'center',
    width: '100%',
    maxWidth: 680,
  },
  hymnTitleHymnal: {
    textAlign: 'center',
  },
  hymnTitleInlineNum: {
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 10,
  },
  metaRowHymnal: {
    justifyContent: 'center',
  },
  metaText: {
    ...fonts.sansMedium,
    fontSize: 11,
    letterSpacing: 1.8,
    paddingLeft: 1.8, // Exact trailing kerning compensation
    textAlign: 'center',
    opacity: 0.68,
  },
  metaTextHymnal: {
    paddingLeft: 1.8,
    textAlign: 'center',
  },
  metaDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },

  lyricsArea: {
    // No `gap: 48` — `stanzaMarginBottom` on each stanzaBlock owns vertical rhythm cleanly
    width: '100%',
  },
  lyricsAreaCentered: {
    alignItems: 'center',
  },
  centeredLyricsColumn: {
    alignSelf: 'center',
    alignItems: 'stretch',
    maxWidth: '100%',
  },
  fullWidthColumn: {
    width: '100%',
  },
  stanzaBlock: {
    alignItems: 'center',
    overflow: 'visible',
  },
  stanzaBlockCentered: {
    alignItems: 'stretch',
    maxWidth: '100%',
    overflow: 'visible',
  },
  stanzaBlockCenterAxis: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  stanzaMarginRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    maxWidth: '100%',
    overflow: 'visible',
  },
  stanzaMarginGutter: {
    ...fonts.sansBold,
    marginRight: 10,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
    opacity: 0.85,
  },
  stanzaMarginGutterCoro: {
    ...fonts.sansBold,
    fontSize: 11.5,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    opacity: 1,
  },
  stanzaMarginLines: {
    flexShrink: 1,
    alignItems: 'flex-start',
    overflow: 'visible',
  },
  stanzaTextMargin: {
    ...fonts.regular,
    textAlign: 'left',
    flexShrink: 1,
  },
  stanzaLinesWrap: {
    width: '100%',
    alignItems: 'center',
    overflow: 'visible',
  },
  stanzaLinesWrapCentered: {
    alignItems: 'flex-start',
    maxWidth: '100%',
    overflow: 'visible',
  },
  stanzaLabel: {
    ...fonts.sansBold,
    fontSize: 12,
    lineHeight: 16,
    textTransform: 'uppercase',
    textAlign: 'center',
    marginBottom: 7,
  },
  stanzaLabelVerse: {
    letterSpacing: 0,
    paddingLeft: 0,
    fontVariant: ['tabular-nums'],
    opacity: 0.85,
  },
  stanzaLabelCoro: {
    letterSpacing: 2.2,
    paddingLeft: 2.2, // Exact trailing kerning compensation so `CORO` is dead-center
    opacity: 1,
  },
  stanzaText: {
    ...fonts.regular,
    textAlign: 'center',
    width: '100%',
  },
  stanzaTextCenteredBlock: {
    ...fonts.regular,
    textAlign: 'left',
    maxWidth: '100%',
  },
  stanzaTextCoro: {
    ...fonts.regularItalic,
    opacity: 0.92,
  },

  hymnFooter: {
    marginTop: 40,
    paddingTop: 24,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  footerText: {
    ...fonts.regularItalic,
    fontSize: 14,
    opacity: 0.45,
    textAlign: 'center',
  },
  creditText: {
    ...fonts.regularItalic,
    fontSize: 12,
    opacity: 0.38,
    letterSpacing: 0.3,
    marginTop: 8,
    textAlign: 'center',
  },
  footerReportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: 18,
    paddingVertical: 8,
    paddingHorizontal: 12,
    maxWidth: '100%',
  },
  footerReportText: {
    flexShrink: 1,
    ...fonts.sansMedium,
    fontSize: 12.5,
    letterSpacing: 0.2,
    textAlign: 'center',
  },

  // Floating pill controls (Apple Books split Liquid Glass toolbar + bottom scrim)
  bottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 40,
  },
  floatWrap: {
    position: 'absolute',
    bottom: 32,
    left: 0,
    right: 0,
    paddingHorizontal: 18,
    zIndex: 50,
  },
  readerGlassGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  readerGlassGroupLandscape: {
    maxWidth: 400,
    alignSelf: 'center',
  },
  landscapeUnifiedDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    maxWidth: 430,
    width: '100%',
    alignSelf: 'center',
  },
  landscapeCompactControlsPill: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderRadius: 24,
    borderCurve: 'continuous',
    shadowOpacity: 0.16,
    shadowRadius: 10,
  },
  landscapeCompactBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readerControlsPill: {
    flex: 1,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 10,
    borderRadius: 27,
    borderCurve: 'continuous',
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  readerControlsPillLandscape: {
    height: 48,
    borderRadius: 24,
  },
  readerControlBtn: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 8,
  },
  readerControlLabel: {
    ...fonts.sansSemiBold,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  readerAudioCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  readerAudioCircleLandscape: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  readerAudioDisabledInner: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedBadgeDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  controlDivider: {
    width: 1,
    height: 24,
    opacity: 0.15,
  },
});
