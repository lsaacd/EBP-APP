/**
 * FavoritesScreen — Apple Music iOS 26–inspired Favorites & Playlists hub.
 *
 * - Pinned floating Liquid Glass top bar with progressive blur scrim (zero status-bar overlap)
 * - Atmospheric burgundy/parchment cover wash + compact 156×156 parallax hero cover synced to
 *   the user's chosen hymnal cover (`hymnCoversStore`, zero crosses)
 * - Signature Apple Music 3-button action cluster: circular Shuffle | prominent Play pill | circular +
 * - Open borderless full-width tracklist with crisp non-italic sans-serif titles, tabular numbers
 *   (tap number to play audio, tap row to read lyrics), live Reanimated 3-bar equalizer, subtle
 *   Title-case category + audio micro-badge, and single native SwiftUI `···` action menu
 * - Apple Music 2-column visual cover grid for Playlists with `<Link.AppleZoom>` transitions
 * - Editorial tracklist footer + quiet Scripture reflection
 */
import React, { useState, useRef, useMemo, useCallback, useEffect, useSyncExternalStore } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Image,
  Platform,
  TextInput,
  Alert,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Link, useRouter, useNavigation } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Image as ExpoImage } from 'expo-image';
import { MenuView } from '@react-native-menu/menu';
import Reanimated, {
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  ZoomIn,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeContext';
import { useFavorites } from '../../context/FavoritesContext';
import { usePlaylists } from '../../context/PlaylistsContext';
import { useLanguage, translateCategories } from '../../context/LanguageContext';
import { hymnsData, estribillosData } from '../../data/alabanzasPaginas';
import { getLocalizedHymn } from '../../data/alabanzasEnglish';
import { hasHymnAudio } from '../../data/audioRegistry';
import {
  hymnCoversStore,
  initHymnCovers,
  resolveActiveHymnCover,
} from '../../data/hymnCovers';
import { fonts } from '../../theme/theme';
import * as Haptics from '../../utils/haptics';
import { useAccessibilityPrefs } from '../../utils/useAccessibilityPrefs';
import { showInfoToast, showUndoToast } from '../../utils/toast';
import TactilePressable from '../TactilePressable';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { getExpoSwiftUI } from '../../utils/expoSwiftUI';
import TabSwipeWrapper from '../TabSwipeWrapper';
import GlassSurface, { GlassGroup } from '../GlassSurface';
import LiquidGlassSegmented from '../LiquidGlassSegmented';
import AppMenuIcon from '../AppMenuIcon';
import AnimatedEqualizer from '../AnimatedEqualizer';
import TrackEllipsisMenu from '../TrackEllipsisMenu';
import SwipeToDeleteRow from '../SwipeToDeleteRow';
import AddToPlaylistModal from '../AddToPlaylistModal';
import AddHymnsPickerModal from '../AddHymnsPickerModal';
import CreatePlaylistModal from '../CreatePlaylistModal';
import HymnCoverPopover from '../HymnCoverPopover';

const IS_IOS = Platform.OS === 'ios';
const IS_IPAD = IS_IOS && Boolean((Platform as any).isPad);
const EBP_HYMN_COVER = require('../../assets/images/EBP_HYMN_COVER.png');

const PLAYLIST_TINTS = [
  'rgba(110, 22, 25, 0.34)',
  'rgba(22, 54, 92, 0.36)',
  'rgba(122, 86, 28, 0.34)',
  'rgba(24, 78, 56, 0.34)',
  'rgba(78, 34, 86, 0.34)',
];

type FavSort = 'recent' | 'number' | 'alpha';
type PlaylistSort = 'recent' | 'alpha' | 'count';

export function compareHymnIdsByNumber(aId: string, bId: string): number {
  const aClean = String(aId).trim();
  const bClean = String(bId).trim();
  const aChorus = aClean.startsWith('E') ? 1 : 0;
  const bChorus = bClean.startsWith('E') ? 1 : 0;
  if (aChorus !== bChorus) return aChorus - bChorus;
  const aNum = parseInt(aClean.replace(/[^\d]/g, ''), 10) || 0;
  const bNum = parseInt(bClean.replace(/[^\d]/g, ''), 10) || 0;
  if (aNum !== bNum) return aNum - bNum;
  return aClean.localeCompare(bClean);
}

function toCleanTitleCase(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/(^|\s|·|\/)([a-záéíóúñü])/g, (m, p1, p2) => `${p1}${p2.toUpperCase()}`);
  }
  return trimmed;
}

const CHECK_SPRING = { damping: 16, stiffness: 420, mass: 0.6 };

function SelectionCheckCircle({
  selected,
  fillBg,
  checkInk,
  ringColor,
  reduceMotion,
}: {
  selected: boolean;
  fillBg: string;
  checkInk: string;
  ringColor: string;
  reduceMotion: boolean;
}) {
  const scale = useSharedValue(1);
  const prevSelectedRef = useRef(selected);

  useEffect(() => {
    if (prevSelectedRef.current === selected) return;
    prevSelectedRef.current = selected;
    if (reduceMotion) return;
    scale.value = selected ? 0.8 : 0.88;
    scale.value = withSpring(1, CHECK_SPRING);
  }, [reduceMotion, scale, selected]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Reanimated.View
      entering={
        reduceMotion
          ? FadeIn.duration(120)
          : ZoomIn.springify().damping(22).stiffness(340).mass(0.65)
      }
      style={[
        styles.selectCheckbox,
        selected
          ? { backgroundColor: fillBg, borderColor: fillBg }
          : { backgroundColor: 'transparent', borderColor: ringColor },
        animStyle,
      ]}
    >
      {selected ? (
        <AppMenuIcon
          ios="checkmark"
          android="check"
          size={12}
          containerSize={16}
          weight="bold"
          color={checkInk}
        />
      ) : null}
    </Reanimated.View>
  );
}

export default function FavoritesScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { theme, isDarkMode } = useTheme();
  const { favoriteIds, addFavorite, removeFavorite, removeFavorites, setAllFavorites } = useFavorites();
  const {
    playlists,
    createPlaylist,
    restorePlaylist,
    deletePlaylist,
    addHymnsToPlaylist,
    removeHymnsFromPlaylist,
  } = usePlaylists();
  const { t, language, hymnLanguage } = useLanguage();
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useAccessibilityPrefs();
  const ipadTopOffset = IS_IPAD ? 50 : 0;
  const { currentHymnId, isPlaying, queueLabel, setQueue, openPlayer } = useNowPlaying();
  const swiftUI = IS_IOS ? getExpoSwiftUI() : null;

  const coverState = useSyncExternalStore(
    hymnCoversStore.subscribe,
    hymnCoversStore.getSnapshot,
    hymnCoversStore.getSnapshot,
  );
  const [failedCoverId, setFailedCoverId] = useState<string | null>(null);
  const [failedPlaylistCovers, setFailedPlaylistCovers] = useState<Record<string, true>>({});
  useEffect(() => {
    void initHymnCovers();
  }, []);
  const activeCover = useMemo(
    () => resolveActiveHymnCover(coverState, failedCoverId),
    [coverState, failedCoverId],
  );

  const displayHymnLang = language === 'en' ? 'en' : hymnLanguage;

  const [activeTab, setActiveTab] = useState<'favorites' | 'playlists'>('favorites');
  const [favSort, setFavSort] = useState<FavSort>('recent');
  const [playlistSort, setPlaylistSort] = useState<PlaylistSort>('recent');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [playlistModalHymnId, setPlaylistModalHymnId] = useState<string | null>(null);
  const searchInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Create Playlist modal (Apple Music top-right corner expansion) + Add to Favorites modal
  const [createOpen, setCreateOpen] = useState(false);
  const [addFavoritesOpen, setAddFavoritesOpen] = useState(false);
  const [coverPopoverOpen, setCoverPopoverOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingPlaylistHymnIds, setPendingPlaylistHymnIds] = useState<string[] | null>(null);
  const lastNavAtRef = useRef(0);
  const favoriteIdSet = useMemo(() => new Set(favoriteIds.map(String)), [favoriteIds]);

  const isSelecting = selectionMode && activeTab === 'favorites' && favoriteIds.length > 0;
  const effectiveSelectedIds = useMemo(
    () => selectedIds.filter((id) => favoriteIdSet.has(id)),
    [selectedIds, favoriteIdSet],
  );
  const selectedSet = useMemo(() => new Set(effectiveSelectedIds), [effectiveSelectedIds]);
  const selectedCount = effectiveSelectedIds.length;
  const bottomClearance =
    Math.max(insets.bottom, 20) + (currentHymnId ? 160 : 104) + (isSelecting ? 76 : 0);
  // Inside NativeTabs on iOS, `insets.bottom` already includes the floating Liquid Glass
  // tab bar height (~83pt on Face ID iPhones, ~49pt on SE), so do NOT add +49 again.
  const baseBottomClear = IS_IOS
    ? IS_IPAD
      ? Math.max(insets.bottom, 20)
      : Math.max(insets.bottom, 49)
    : insets.bottom + 64;
  const selectionBarBottom = baseBottomClear + (currentHymnId ? 72 : 10);

  const heroClusterOpacity = useSharedValue(1);
  useEffect(() => {
    heroClusterOpacity.value = reduceMotion
      ? isSelecting
        ? 0.36
        : 1
      : withTiming(isSelecting ? 0.36 : 1, { duration: 190 });
  }, [heroClusterOpacity, isSelecting, reduceMotion]);
  const heroClusterAnimStyle = useAnimatedStyle(() => ({
    opacity: heroClusterOpacity.value,
  }));

  const openHymnRow = useCallback(
    (idStr: string) => {
      const now = Date.now();
      if (now - lastNavAtRef.current < 420) return;
      lastNavAtRef.current = now;
      Haptics.selectionAsync();
      router.push({
        pathname: '/hymn/[id]',
        params: { id: idStr, source: 'favorites', sort: favSort },
      });
    },
    [favSort, router],
  );

  const enterSelectionWith = (hymnId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectionMode(true);
    setSelectedIds([hymnId]);
  };

  const enterSelectionEmpty = () => {
    Haptics.selectionAsync();
    setSelectionMode(true);
    setSelectedIds([]);
  };

  const toggleSelectedId = (hymnId: string) => {
    Haptics.selectionAsync();
    setSelectedIds((prev) =>
      prev.includes(hymnId) ? prev.filter((id) => id !== hymnId) : [...prev, hymnId],
    );
  };

  const exitSelectionMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectionMode(false);
    setSelectedIds([]);
  };

  const openCreateSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPendingPlaylistHymnIds(null);
    setCreateOpen(true);
  }, []);

  const openAddFavoritesSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAddFavoritesOpen(true);
  }, []);

  const handleCreatePlaylist = useCallback(
    (playlistName: string, coverUri?: string) => {
      const trimmed = playlistName.trim();
      if (!trimmed) return;
      const initialIds = pendingPlaylistHymnIds ?? undefined;
      const created = createPlaylist(trimmed, coverUri, initialIds);
      if (!created) return;
      if (initialIds && initialIds.length > 0) {
        setPendingPlaylistHymnIds(null);
        setSelectionMode(false);
        setSelectedIds([]);
      }
      const subtitleText =
        created.hymnIds.length > 0
          ? `${trimmed} · ${created.hymnIds.length} ${
              created.hymnIds.length === 1 ? t.songCount_one : t.songCount_other
            }`
          : trimmed;
      showUndoToast(
        t.playlistCreatedToast,
        t.undoAction,
        () => deletePlaylist(created.id),
        subtitleText,
        {
          variant: 'success',
          reversedMessage: t.playlistDeletedToast,
          reversedVariant: 'undo',
          onRedo: () => restorePlaylist(created),
        },
      );
    },
    [
      createPlaylist,
      deletePlaylist,
      pendingPlaylistHymnIds,
      restorePlaylist,
      t.playlistCreatedToast,
      t.playlistDeletedToast,
      t.songCount_one,
      t.songCount_other,
      t.undoAction,
    ],
  );

  const openSearchTakeover = useCallback(() => {
    Haptics.selectionAsync();
    setSearchQuery('');
    setSearchOpen(true);
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);
  }, []);

  const closeSearchTakeover = useCallback(() => {
    Haptics.selectionAsync();
    Keyboard.dismiss();
    setSearchQuery('');
    setSearchOpen(false);
  }, []);

  // ── Data resolution & sorting ─────────────────────────────────────────────
  const allHymnsMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const h of hymnsData) map.set(String(h.id), h);
    for (const e of estribillosData) map.set(String(e.id), e);
    return map;
  }, []);

  const sortedAllFavorites = useMemo(() => {
    const base = favoriteIds
      .map((id) => allHymnsMap.get(String(id)))
      .filter(Boolean)
      .map((raw) => ({
        raw,
        localized: getLocalizedHymn(raw, displayHymnLang),
        englishTitle: getLocalizedHymn(raw, 'en').title,
      }));

    const sorted = [...base];
    if (favSort === 'recent') {
      sorted.reverse();
    } else if (favSort === 'number') {
      sorted.sort((a, b) => compareHymnIdsByNumber(String(a.localized.id), String(b.localized.id)));
    } else if (favSort === 'alpha') {
      sorted.sort((a, b) => a.localized.title.localeCompare(b.localized.title));
    }
    return sorted;
  }, [favoriteIds, allHymnsMap, displayHymnLang, favSort]);

  const sortedFavoriteQueueIds = useMemo(
    () => sortedAllFavorites.map((entry) => String(entry.localized.id)),
    [sortedAllFavorites],
  );

  useEffect(() => {
    if (queueLabel === t.myFavorites && sortedFavoriteQueueIds.length > 0) {
      setQueue(sortedFavoriteQueueIds, t.myFavorites);
    }
  }, [queueLabel, sortedFavoriteQueueIds, setQueue, t.myFavorites]);

  const favoriteHymns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedAllFavorites.map((entry) => entry.localized);
    return sortedAllFavorites
      .filter(({ raw, localized, englishTitle }) => {
        const translatedCat = raw.categories ? translateCategories(raw.categories, language).toLowerCase() : '';
        return (
          String(localized.number).toLowerCase().includes(q) ||
          localized.title.toLowerCase().includes(q) ||
          String(raw.title).toLowerCase().includes(q) ||
          englishTitle.toLowerCase().includes(q) ||
          (raw.categories && String(raw.categories).toLowerCase().includes(q)) ||
          translatedCat.includes(q)
        );
      })
      .map((entry) => entry.localized);
  }, [sortedAllFavorites, searchQuery, language]);

  const playableFavoriteIds = useMemo(
    () => sortedFavoriteQueueIds.filter(hasHymnAudio),
    [sortedFavoriteQueueIds],
  );

  const orderedSelectedIds = useMemo(() => {
    const ordered = sortedFavoriteQueueIds.filter((id) => selectedSet.has(id));
    return ordered.length > 0 ? ordered : effectiveSelectedIds;
  }, [sortedFavoriteQueueIds, selectedSet, effectiveSelectedIds]);

  const visibleFavoriteIds = useMemo(
    () => favoriteHymns.map((hymn) => String(hymn.id)),
    [favoriteHymns],
  );

  const allVisibleSelected =
    visibleFavoriteIds.length > 0 && visibleFavoriteIds.every((id) => selectedSet.has(id));

  const toggleSelectAllVisible = () => {
    Haptics.selectionAsync();
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleFavoriteIds);
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleFavoriteIds])));
    }
  };

  const handleBulkDelete = () => {
    if (orderedSelectedIds.length === 0) return;
    const prevAll = [...favoriteIds];
    const toDelete = [...orderedSelectedIds];
    const count = toDelete.length;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    removeFavorites(toDelete);
    setSelectionMode(false);
    setSelectedIds([]);
    const removedMsg =
      count === 1
        ? t.favoritesBulkRemoved_one
        : t.favoritesBulkRemoved_other.replace('{n}', String(count));
    const restoredMsg =
      count === 1
        ? t.favoritesBulkRestored_one
        : t.favoritesBulkRestored_other.replace('{n}', String(count));
    showUndoToast(
      removedMsg,
      t.undoAction,
      () => setAllFavorites(prevAll),
      undefined,
      {
        variant: 'undo',
        reversedMessage: restoredMsg,
        reversedVariant: 'success',
        onRedo: () => removeFavorites(toDelete),
      },
    );
  };

  const handleBulkCreatePlaylist = () => {
    if (orderedSelectedIds.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPendingPlaylistHymnIds([...orderedSelectedIds]);
    setCreateOpen(true);
  };

  const handleBulkAddToExistingPlaylist = (playlistId: string) => {
    const target = playlists.find((p) => p.id === playlistId);
    if (!target || orderedSelectedIds.length === 0) return;
    const added = addHymnsToPlaylist(target.id, orderedSelectedIds);
    if (added.length === 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      showInfoToast(t.favoritesBulkAlreadyInPlaylist.replace('{name}', target.name));
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setSelectionMode(false);
    setSelectedIds([]);
    const addedMsg = (
      added.length === 1
        ? t.favoritesBulkAddedToPlaylist_one
        : t.favoritesBulkAddedToPlaylist_other.replace('{n}', String(added.length))
    ).replace('{name}', target.name);
    showUndoToast(
      addedMsg,
      t.undoAction,
      () => removeHymnsFromPlaylist(target.id, added),
      undefined,
      {
        variant: 'success',
        reversedMessage: t.removedFromPlaylist,
        reversedVariant: 'undo',
        onRedo: () => addHymnsToPlaylist(target.id, added),
      },
    );
  };

  const sortedPlaylists = useMemo(() => {
    const list = [...playlists];
    if (playlistSort === 'recent') {
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } else if (playlistSort === 'alpha') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (playlistSort === 'count') {
      list.sort((a, b) => b.hymnIds.length - a.hymnIds.length);
    }
    const q = searchQuery.trim().toLowerCase();
    if (!searchOpen || !q) return list;
    return list.filter((p) => p.name.toLowerCase().includes(q));
  }, [playlists, playlistSort, searchOpen, searchQuery]);

  // ── Playback actions ──────────────────────────────────────────────────────
  const handlePlayFavorites = useCallback(
    (shuffle: boolean) => {
      if (playableFavoriteIds.length === 0) {
        Alert.alert(t.myFavorites, t.favoritesNoAudioAlert);
        return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const startId = shuffle
        ? playableFavoriteIds[Math.floor(Math.random() * playableFavoriteIds.length)]
        : playableFavoriteIds[0];
      openPlayer(startId, sortedFavoriteQueueIds, { label: t.myFavorites, shuffle });
    },
    [playableFavoriteIds, sortedFavoriteQueueIds, openPlayer, t.myFavorites, t.favoritesNoAudioAlert],
  );

  const handlePlaySingleFavorite = useCallback(
    (hymnId: string) => {
      if (!hasHymnAudio(hymnId)) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      openPlayer(hymnId, sortedFavoriteQueueIds, { label: t.myFavorites, shuffle: false });
    },
    [sortedFavoriteQueueIds, openPlayer, t.myFavorites],
  );

  // ── Scroll & Parallax Animations (120Hz Reanimated v4 UI thread) ──────────
  const scrollViewRef = useRef<any>(null);
  const scrollY = useSharedValue(0);

  const favScrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const heroArtworkAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(scrollY.value, [-60, 0, 220], [1.06, 1, 0.88], Extrapolation.CLAMP) },
    ],
    opacity: interpolate(scrollY.value, [0, 190], [1, 0.35], Extrapolation.CLAMP),
  }));

  const handleScrollToTop = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const unsubscribe = navigation.addListener('tabPress' as any, () => {
      if (navigation.isFocused()) handleScrollToTop();
    });
    return unsubscribe;
  }, [navigation]);

  // ── Sacred Ink × Apple Music Palette ──────────────────────────────────────
  const canvasBg = isDarkMode ? '#000000' : '#FCF9F2';
  const primaryInk = isDarkMode ? '#FDF9F2' : '#1A1614';
  const accentColor = isDarkMode ? '#F4C7C9' : theme.primary;
  const playPillBg = isDarkMode ? '#FDF9F2' : theme.primary;
  const playPillInk = isDarkMode ? '#0D0D0F' : '#FFFFFF';
  const mutedSub = isDarkMode ? 'rgba(235,235,245,0.58)' : '#6C645E';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(26,22,20,0.09)';
  const subtlePillBg = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(110,22,25,0.09)';
  const cardSurface = isDarkMode ? '#161618' : '#FFFFFF';
  const cardBorder = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(26,22,20,0.08)';
  const topBarHeight = insets.top + ipadTopOffset + 56;

  const currentSortLabel =
    favSort === 'recent'
      ? t.favoritesSortRecent
      : favSort === 'number'
        ? t.favoritesSortNumber
        : t.favoritesSortAZ;

  // ── Top Bar Controls (Native SwiftUI Menu for Sort on iOS) ────────────────
  const searchTriggerNode = (
    <Pressable
      onPress={openSearchTakeover}
      accessibilityRole="button"
      accessibilityLabel={t.favoritesSearchPlaceholder}
      style={({ pressed }) => [styles.circleHit, pressed && { opacity: 0.72 }]}
    >
      <AppMenuIcon
        ios="magnifyingglass"
        android="search"
        size={19}
        containerSize={22}
        weight="semibold"
        color={primaryInk}
      />
    </Pressable>
  );

  const createTriggerNode = (
    <Pressable
      onPress={openCreateSheet}
      accessibilityRole="button"
      accessibilityLabel={t.playlistsNewTitle}
      style={({ pressed }) => [styles.circleHit, pressed && { opacity: 0.72 }]}
    >
      <AppMenuIcon
        ios="plus"
        android="add"
        size={20}
        containerSize={23}
        weight="semibold"
        color={primaryInk}
      />
    </Pressable>
  );

  const sortMenuNode = swiftUI?.ui.Menu ? (() => {
    const { Button: SwiftButton, Host, Image: SwiftImage, Menu: SwiftMenu } = swiftUI.ui;
    const { foregroundStyle, frame } = swiftUI.modifiers;
    const items =
      activeTab === 'favorites'
        ? [
            { id: 'recent' as const, title: t.favoritesSortRecent, icon: 'clock' as const, active: favSort === 'recent' },
            { id: 'number' as const, title: t.favoritesSortNumber, icon: 'number' as const, active: favSort === 'number' },
            { id: 'alpha' as const, title: t.favoritesSortAZ, icon: 'textformat.abc' as const, active: favSort === 'alpha' },
          ]
        : [
            { id: 'recent' as const, title: t.playlistsSortRecent, icon: 'clock' as const, active: playlistSort === 'recent' },
            { id: 'alpha' as const, title: t.playlistsSortAZ, icon: 'textformat.abc' as const, active: playlistSort === 'alpha' },
            { id: 'count' as const, title: t.playlistsSortCount, icon: 'list.number' as const, active: playlistSort === 'count' },
          ];
    return (
      <Host
        style={styles.circleHit}
        colorScheme={isDarkMode ? 'dark' : 'light'}
        seedColor={theme.primary}
      >
        <SwiftMenu
          label={
            <SwiftImage
              systemName="line.3.horizontal.decrease"
              size={18}
              modifiers={[
                foregroundStyle({ type: 'color', color: primaryInk }),
                frame({ width: 40, height: 40 }),
              ]}
            />
          }
        >
          {activeTab === 'favorites' && favoriteIds.length > 0 ? (
            <SwiftButton
              label={t.favoritesSelectMode}
              systemImage="checkmark.circle"
              onPress={enterSelectionEmpty}
            />
          ) : null}
          {items.map((opt) => (
            <SwiftButton
              key={opt.id}
              label={opt.title}
              systemImage={opt.active ? 'checkmark' : opt.icon}
              onPress={() => {
                Haptics.selectionAsync();
                if (activeTab === 'favorites') setFavSort(opt.id as FavSort);
                else setPlaylistSort(opt.id as PlaylistSort);
              }}
            />
          ))}
        </SwiftMenu>
      </Host>
    );
  })() : (
    <MenuView
      themeVariant={isDarkMode ? 'dark' : 'light'}
      shouldOpenOnLongPress={false}
      actions={
        activeTab === 'favorites'
          ? [
              ...(favoriteIds.length > 0
                ? [
                    {
                      id: '__select__',
                      title: t.favoritesSelectMode,
                      image: IS_IOS ? 'checkmark.circle' : undefined,
                    },
                  ]
                : []),
              { id: 'recent', title: t.favoritesSortRecent, state: favSort === 'recent' ? 'on' : 'off' },
              { id: 'number', title: t.favoritesSortNumber, state: favSort === 'number' ? 'on' : 'off' },
              { id: 'alpha', title: t.favoritesSortAZ, state: favSort === 'alpha' ? 'on' : 'off' },
            ]
          : [
              { id: 'recent', title: t.playlistsSortRecent, state: playlistSort === 'recent' ? 'on' : 'off' },
              { id: 'alpha', title: t.playlistsSortAZ, state: playlistSort === 'alpha' ? 'on' : 'off' },
              { id: 'count', title: t.playlistsSortCount, state: playlistSort === 'count' ? 'on' : 'off' },
            ]
      }
      onPressAction={({ nativeEvent }) => {
        if (nativeEvent.event === '__select__') {
          enterSelectionEmpty();
          return;
        }
        Haptics.selectionAsync();
        if (activeTab === 'favorites') setFavSort(nativeEvent.event as FavSort);
        else setPlaylistSort(nativeEvent.event as PlaylistSort);
      }}
    >
      <View style={styles.circleHit} accessibilityRole="button" accessibilityLabel={t.favoritesSortTitle}>
        <AppMenuIcon
          ios="line.3.horizontal.decrease"
          android="sort"
          size={19}
          containerSize={22}
          weight="semibold"
          color={primaryInk}
        />
      </View>
    </MenuView>
  );

  // ── Open Borderless Apple Music Tracklist Rows ────────────────────────────
  const selectedRowBg = isDarkMode
    ? 'rgba(244, 199, 201, 0.12)'
    : 'rgba(110, 22, 25, 0.08)';
  const selectedCountLabel =
    selectedCount === 1
      ? t.favoritesSelectedCount_one
      : t.favoritesSelectedCount_other.replace('{n}', String(selectedCount));
  const pendingPlaylistSubtitle =
    pendingPlaylistHymnIds && pendingPlaylistHymnIds.length > 0
      ? pendingPlaylistHymnIds.length === 1
        ? t.favoritesSelectedCount_one
        : t.favoritesSelectedCount_other.replace('{n}', String(pendingPlaylistHymnIds.length))
      : null;

  const renderFavoritesRows = () => (
    <View style={styles.tracklistWrap}>
      {favoriteHymns.map((hymn, index) => {
        const idStr = String(hymn.id);
        const isCurrent = currentHymnId === idStr;
        const isSelected = selectedSet.has(idStr);
        const canPlay = hasHymnAudio(idStr);
        const rawCat = hymn.categories ? translateCategories(hymn.categories, language) : '';
        const cleanCat = toCleanTitleCase(rawCat);
        const selectingSubText = cleanCat ? `${hymn.number} · ${cleanCat}` : String(hymn.number);

        return (
          <View key={idStr}>
            {index > 0 ? (
              <View style={[styles.trackDivider, { backgroundColor: hairline }]} />
            ) : null}
            <SwipeToDeleteRow
              disabled={isSelecting}
              rowBackgroundColor={canvasBg}
              accessibilityDeleteLabel={t.favoritesRemoveFromFavorites}
              deleteShortLabel={t.swipeRemove}
              leadingAction={
                canPlay
                  ? {
                      label: t.favoritesPlay,
                      iosIcon: 'play.fill',
                      androidIcon: 'play-arrow',
                      color: isDarkMode ? '#2B7A54' : '#247A4F',
                      onPress: () => handlePlaySingleFavorite(idStr),
                    }
                  : undefined
              }
              onDelete={() => {
                removeFavorite(idStr);
                showUndoToast(
                  t.removedFromFavorites,
                  t.undoAction,
                  () => addFavorite(idStr),
                  hymn.title,
                  {
                    variant: 'undo',
                    reversedMessage: t.restoredToFavorites,
                    reversedVariant: 'success',
                    onRedo: () => removeFavorite(idStr),
                  },
                );
              }}
            >
              {isSelecting ? (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={`${hymn.number} ${hymn.title}`}
                  onPress={() => toggleSelectedId(idStr)}
                  style={({ pressed }) => [
                    styles.trackRowOuter,
                    styles.trackRowSelecting,
                    isSelected && { backgroundColor: selectedRowBg },
                    pressed && {
                      opacity: 0.82,
                      transform: [{ scale: reduceMotion ? 1 : 0.992 }],
                    },
                  ]}
                >
                  <View style={styles.trackNumCol}>
                    <SelectionCheckCircle
                      selected={isSelected}
                      fillBg={playPillBg}
                      checkInk={playPillInk}
                      ringColor={
                        isDarkMode
                          ? 'rgba(235,235,245,0.34)'
                          : 'rgba(60,60,67,0.32)'
                      }
                      reduceMotion={reduceMotion}
                    />
                  </View>

                  <View style={styles.trackSelectTextCol}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.trackTitle,
                        {
                          color: isSelected ? primaryInk : isCurrent ? accentColor : primaryInk,
                          ...(isSelected || isCurrent ? fonts.sansSemiBold : fonts.sansMedium),
                        },
                      ]}
                    >
                      {hymn.title}
                    </Text>
                    <View style={styles.trackSubRow}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.trackSubText,
                          { color: mutedSub, fontVariant: ['tabular-nums'] },
                        ]}
                      >
                        {selectingSubText}
                      </Text>
                      {canPlay ? (
                        <View
                          style={[
                            styles.audioMicroBadge,
                            {
                              backgroundColor: isDarkMode
                                ? 'rgba(255,255,255,0.10)'
                                : 'rgba(110,22,25,0.08)',
                            },
                          ]}
                        >
                          <AppMenuIcon
                            ios="waveform"
                            android="graphic-eq"
                            size={10}
                            color={accentColor}
                            weight="semibold"
                          />
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              ) : (
                <View
                  style={[
                    styles.trackRowOuter,
                    isCurrent && {
                      backgroundColor: isDarkMode
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(110,22,25,0.06)',
                    },
                  ]}
                >
                  {/* Left tabular number / animated equalizer (tap to play, hold to multi-select) */}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={canPlay ? t.favoritesPlayNow : String(hymn.number)}
                    delayLongPress={260}
                    onLongPress={() => enterSelectionWith(idStr)}
                    onPress={() => {
                      if (canPlay) {
                        handlePlaySingleFavorite(idStr);
                      } else {
                        openHymnRow(idStr);
                      }
                    }}
                    style={({ pressed }) => [styles.trackNumCol, pressed && { opacity: 0.6 }]}
                  >
                    {isCurrent ? (
                      <AnimatedEqualizer
                        playing={isPlaying}
                        color={accentColor}
                        size={16}
                      />
                    ) : (
                      <Text
                        style={[
                          styles.trackNumText,
                          { color: mutedSub, fontVariant: ['tabular-nums'] },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {hymn.number}
                      </Text>
                    )}
                  </Pressable>

                  {/* Middle: full-width title + category & audio badge (tap to read, hold to multi-select) */}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${hymn.number} ${hymn.title}`}
                    delayLongPress={260}
                    onLongPress={() => enterSelectionWith(idStr)}
                    onPress={() => openHymnRow(idStr)}
                    style={({ pressed }) => [
                      styles.trackMainHit,
                      { flex: 1 },
                      pressed && { opacity: 0.68 },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.trackTitle,
                          {
                            color: isCurrent ? accentColor : primaryInk,
                            ...(isCurrent ? fonts.sansSemiBold : fonts.sansMedium),
                          },
                        ]}
                      >
                        {hymn.title}
                      </Text>
                      {cleanCat || canPlay ? (
                        <View style={styles.trackSubRow}>
                          {cleanCat ? (
                            <Text
                              numberOfLines={1}
                              style={[styles.trackSubText, { color: mutedSub }]}
                            >
                              {cleanCat}
                            </Text>
                          ) : null}
                          {canPlay ? (
                            <View
                              style={[
                                styles.audioMicroBadge,
                                {
                                  backgroundColor: isDarkMode
                                    ? 'rgba(255,255,255,0.10)'
                                    : 'rgba(110,22,25,0.08)',
                                },
                              ]}
                            >
                              <AppMenuIcon
                                ios="waveform"
                                android="graphic-eq"
                                size={10}
                                color={accentColor}
                                weight="semibold"
                              />
                            </View>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                  </Pressable>

                  {/* Trailing single Apple Music `···` native menu */}
                  <TrackEllipsisMenu
                    hymnId={idStr}
                    hymnNumber={hymn.number}
                    hymnTitle={hymn.title}
                    canPlay={canPlay}
                    removeLabel={t.favoritesRemoveFromFavorites}
                    removeIcon="bookmark.slash"
                    iconColor={mutedSub}
                    onPlay={() => handlePlaySingleFavorite(idStr)}
                    onOpenLyrics={() => openHymnRow(idStr)}
                    onAddToPlaylist={() => setPlaylistModalHymnId(idStr)}
                    onRemove={() => {
                      removeFavorite(idStr);
                      showUndoToast(
                        t.removedFromFavorites,
                        t.undoAction,
                        () => addFavorite(idStr),
                        hymn.title,
                        {
                          variant: 'undo',
                          reversedMessage: t.restoredToFavorites,
                          reversedVariant: 'success',
                          onRedo: () => removeFavorite(idStr),
                        },
                      );
                    }}
                  />
                </View>
              )}
            </SwipeToDeleteRow>
          </View>
        );
      })}
    </View>
  );

  // ── Playlists Actions & Apple Music 2-Column Cover Grid ───────────────────
  const handlePlayPlaylistFromCard = useCallback(
    (playlistItem: (typeof playlists)[number], shuffle: boolean) => {
      const playable = playlistItem.hymnIds.filter(hasHymnAudio);
      if (playable.length === 0) {
        Alert.alert(playlistItem.name, t.favoritesNoAudioAlert);
        return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const startId = shuffle
        ? playable[Math.floor(Math.random() * playable.length)]
        : playable[0];
      openPlayer(startId, playlistItem.hymnIds, { label: playlistItem.name, shuffle });
    },
    [openPlayer, t.favoritesNoAudioAlert],
  );

  const handleDeletePlaylistFromCard = useCallback(
    (playlistItem: (typeof playlists)[number]) => {
      Alert.alert(t.deletePlaylistTitle, t.deletePlaylistConfirm, [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.delete,
          style: 'destructive',
          onPress: () => {
            const deletedCopy = { ...playlistItem, hymnIds: [...playlistItem.hymnIds] };
            deletePlaylist(playlistItem.id);
            showUndoToast(
              t.playlistDeletedToast,
              t.undoAction,
              () => restorePlaylist(deletedCopy),
              playlistItem.name,
              {
                variant: 'undo',
                reversedMessage: t.playlistRestoredToast,
                reversedVariant: 'success',
                onRedo: () => deletePlaylist(deletedCopy.id),
              },
            );
          },
        },
      ]);
    },
    [
      deletePlaylist,
      restorePlaylist,
      t.cancel,
      t.delete,
      t.deletePlaylistConfirm,
      t.deletePlaylistTitle,
      t.playlistDeletedToast,
      t.playlistRestoredToast,
      t.undoAction,
    ],
  );

  const renderPlaylistsGrid = () => (
    <View style={styles.playlistsList}>
      {/* Compact minimalist "+ New Playlist" row (Apple Music Library style) */}
      {!searchOpen ? (
        <Pressable
          onPress={openCreateSheet}
          style={({ pressed }) => [
            styles.playlistCompactRow,
            { opacity: pressed ? 0.72 : 1 },
          ]}
        >
          <View
            style={[
              styles.playlistCompactNewThumb,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(255,255,255,0.07)'
                  : 'rgba(110,22,25,0.07)',
                borderColor: isDarkMode
                  ? 'rgba(255,255,255,0.12)'
                  : 'rgba(110,22,25,0.14)',
              },
            ]}
          >
            <AppMenuIcon
              ios="plus"
              android="add"
              size={22}
              color={accentColor}
              weight="semibold"
            />
          </View>
          <View style={styles.playlistCompactTextCol}>
            <Text numberOfLines={1} style={[styles.playlistCompactTitle, { color: accentColor }]}>
              {t.playlistsNewTitle}
            </Text>
            <Text numberOfLines={1} style={[styles.playlistCompactSub, { color: mutedSub }]}>
              {t.playlistsCreateButton}
            </Text>
          </View>
        </Pressable>
      ) : null}

      {sortedPlaylists.map((playlist, idx) => {
        const playableCount = playlist.hymnIds.filter(hasHymnAudio).length;
        const playlistHref = {
          pathname: '/(tabs)/favorites/playlist/[id]',
          params: { id: playlist.id },
        } as const;
        const tintWash = PLAYLIST_TINTS[idx % PLAYLIST_TINTS.length];
        const countLabel = `${playlist.hymnIds.length} ${
          playlist.hymnIds.length === 1 ? t.songCount_one : t.songCount_other
        }`;

        // Plain flat object required by Expo Router `<Link.AppleZoom>` (Radix `<Slot>`
        // spreads array styles into `{ 0: ..., 1: ... }` in production, stripping dimensions).
        const coverThumbStyle = {
          width: 54,
          height: 54,
          borderRadius: 10,
          borderCurve: 'continuous' as const,
          overflow: 'hidden' as const,
          position: 'relative' as const,
          backgroundColor: isDarkMode ? '#1C1C1E' : '#2A1214',
        };

        const hasCustomCover = Boolean(playlist.coverUri && !failedPlaylistCovers[playlist.id]);
        const coverThumb = (
          <View style={coverThumbStyle}>
            <Image
              source={hasCustomCover ? { uri: playlist.coverUri! } : EBP_HYMN_COVER}
              style={{ width: 54, height: 54 }}
              resizeMode="cover"
              onError={
                hasCustomCover
                  ? () =>
                      setFailedPlaylistCovers((prev) =>
                        prev[playlist.id] ? prev : { ...prev, [playlist.id]: true },
                      )
                  : undefined
              }
            />
            {!hasCustomCover ? (
              <LinearGradient
                colors={[tintWash, 'rgba(0,0,0,0.36)']}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
          </View>
        );

        const rowInner = (
          <View style={styles.playlistCompactRow}>
            {IS_IOS ? <Link.AppleZoom>{coverThumb}</Link.AppleZoom> : coverThumb}
            <View style={styles.playlistCompactTextCol}>
              <Text numberOfLines={1} style={[styles.playlistCompactTitle, { color: primaryInk }]}>
                {playlist.name}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.playlistCompactSub, { color: mutedSub, fontVariant: ['tabular-nums'] }]}
              >
                {countLabel}
              </Text>
            </View>
            <AppMenuIcon
              ios="chevron.right"
              android="chevron-right"
              size={14}
              weight="semibold"
              color={mutedSub}
            />
          </View>
        );

        return (
          <View key={playlist.id}>
            {(!searchOpen || idx > 0) ? (
              <View style={[styles.playlistCompactDivider, { backgroundColor: hairline }]} />
            ) : null}
            <SwipeToDeleteRow
              rowBackgroundColor={canvasBg}
              borderRadius={10}
              accessibilityDeleteLabel={t.deletePlaylist}
              deleteShortLabel={t.delete}
              leadingAction={{
                label: t.favoritesPlay,
                iosIcon: 'play.fill',
                androidIcon: 'play-arrow',
                color: isDarkMode ? '#2B7A54' : '#247A4F',
                onPress: () => {
                  if (playableCount === 0) {
                    showInfoToast(t.favoritesNoAudioAlert);
                  } else {
                    handlePlayPlaylistFromCard(playlist, false);
                  }
                },
              }}
              onDelete={() => {
                const deletedCopy = { ...playlist, hymnIds: [...playlist.hymnIds] };
                deletePlaylist(playlist.id);
                showUndoToast(
                  t.playlistDeletedToast,
                  t.undoAction,
                  () => restorePlaylist(deletedCopy),
                  playlist.name,
                  {
                    variant: 'undo',
                    reversedMessage: t.playlistRestoredToast,
                    reversedVariant: 'success',
                    onRedo: () => deletePlaylist(deletedCopy.id),
                  },
                );
              }}
            >
              {IS_IOS ? (
                <Link href={playlistHref as any} asChild>
                  <Link.Trigger>
                    <Pressable
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }}
                      style={styles.playlistGridTrigger}
                    >
                      {rowInner}
                    </Pressable>
                  </Link.Trigger>

                  <Link.Menu title={playlist.name}>
                    <Link.MenuAction
                      icon="play.fill"
                      disabled={playableCount === 0}
                      onPress={() => handlePlayPlaylistFromCard(playlist, false)}
                    >
                      {t.favoritesPlay}
                    </Link.MenuAction>
                    <Link.MenuAction
                      icon="shuffle"
                      disabled={playableCount === 0}
                      onPress={() => handlePlayPlaylistFromCard(playlist, true)}
                    >
                      {t.favoritesShuffle}
                    </Link.MenuAction>
                    <Link.MenuAction
                      icon="trash"
                      destructive
                      onPress={() => handleDeletePlaylistFromCard(playlist)}
                    >
                      {t.deletePlaylist}
                    </Link.MenuAction>
                  </Link.Menu>
                </Link>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.76}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push(playlistHref as any);
                  }}
                >
                  {rowInner}
                </TouchableOpacity>
              )}
            </SwipeToDeleteRow>
          </View>
        );
      })}
    </View>
  );

  const searchInputInner = (
    <View style={styles.topSearchInner}>
      <AppMenuIcon
        ios="magnifyingglass"
        android="search"
        size={18}
        containerSize={20}
        weight="medium"
        color={mutedSub}
      />
      <TextInput
        ref={searchInputRef}
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder={
          activeTab === 'favorites'
            ? t.favoritesSearchAllPlaceholder
            : t.playlistsSearchPlaceholder
        }
        placeholderTextColor={mutedSub}
        style={[styles.topSearchInput, { color: primaryInk }]}
        autoFocus
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      {searchQuery.length > 0 && !IS_IOS ? (
        <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
          <AppMenuIcon ios="xmark" android="close" size={18} color={mutedSub} />
        </Pressable>
      ) : null}
    </View>
  );

  const cancelSearchBtnInner = (
    <Pressable
      onPress={closeSearchTakeover}
      accessibilityRole="button"
      accessibilityLabel={t.close}
      style={({ pressed }) => [styles.circleHit, pressed && { opacity: 0.72 }]}
    >
      <AppMenuIcon
        ios="xmark"
        android="close"
        size={19}
        containerSize={22}
        weight="semibold"
        color={primaryInk}
      />
    </Pressable>
  );

  const hymnSavedText =
    favoriteIds.length === 1
      ? `1 ${t.hymnsSaved_one}`
      : `${favoriteIds.length} ${t.hymnsSaved_other}`;
  const withAudioText = t.favoritesWithAudioCount.replace(
    '{n}',
    String(playableFavoriteIds.length),
  );

  const scrollContent = searchOpen ? (
    <Reanimated.View key="search-takeover" entering={FadeIn.duration(160)}>
      <View style={styles.sectionPad}>
        <GlassGroup spacing={8} style={styles.topSearchRow}>
          <GlassSurface
            isInteractive
            glassEffectStyle="regular"
            intensity={62}
            style={[
              styles.topSearchPill,
              !IS_IOS && {
                backgroundColor: cardSurface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: cardBorder,
                overflow: 'hidden',
              },
            ]}
          >
            {searchInputInner}
          </GlassSurface>
          <GlassSurface
            isInteractive
            glassEffectStyle="regular"
            intensity={62}
            style={[styles.glassCircle, !IS_IOS && styles.androidCircleClip]}
          >
            {cancelSearchBtnInner}
          </GlassSurface>
        </GlassGroup>

        <View style={{ marginBottom: 14 }}>
          <LiquidGlassSegmented
            value={activeTab}
            onChange={(next) => {
              if (next !== 'favorites' && selectionMode) {
                setSelectionMode(false);
                setSelectedIds([]);
              }
              setActiveTab(next);
            }}
            items={[
              { key: 'favorites', label: t.myFavorites, count: favoriteIds.length },
              { key: 'playlists', label: t.playlistsTabShort, count: playlists.length },
            ]}
          />
        </View>

        {isSelecting ? (
          <View style={[styles.searchSelectionStrip, { borderColor: hairline }]}>
            <Pressable
              onPress={toggleSelectAllVisible}
              hitSlop={8}
              style={({ pressed }) => [pressed && { opacity: 0.65 }]}
            >
              <Text style={[styles.searchSelectionAction, { color: primaryInk }]}>
                {allVisibleSelected ? t.favoritesDeselectAll : t.favoritesSelectAll}
              </Text>
            </Pressable>
            <Text
              numberOfLines={1}
              style={[
                styles.searchSelectionCount,
                { color: primaryInk, fontVariant: ['tabular-nums'] },
              ]}
            >
              {selectedCountLabel}
            </Text>
            <Pressable
              onPress={exitSelectionMode}
              hitSlop={8}
              style={({ pressed }) => [pressed && { opacity: 0.65 }]}
            >
              <Text style={[styles.searchSelectionAction, { color: accentColor }]}>
                {t.done}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {searchQuery.trim().length === 0 ? (
        <View style={styles.searchEmptyPrompt}>
          <AppMenuIcon ios="magnifyingglass" android="search" size={42} color={mutedSub} />
          <Text style={[styles.searchPromptTitle, { color: primaryInk }]}>
            {t.favoritesSearchPromptTitle}
          </Text>
          <Text style={[styles.searchPromptBody, { color: mutedSub }]}>
            {t.favoritesSearchPromptBody}
          </Text>
        </View>
      ) : activeTab === 'favorites' ? (
        favoriteHymns.length === 0 ? (
          <View style={styles.searchEmptyPrompt}>
            <AppMenuIcon ios="magnifyingglass" android="search" size={38} color={mutedSub} />
            <Text style={[styles.searchPromptTitle, { color: primaryInk }]}>
              {t.hymnsNoResultsFound}
            </Text>
          </View>
        ) : (
          renderFavoritesRows()
        )
      ) : sortedPlaylists.length === 0 ? (
        <View style={styles.searchEmptyPrompt}>
          <AppMenuIcon ios="magnifyingglass" android="search" size={38} color={mutedSub} />
          <Text style={[styles.searchPromptTitle, { color: primaryInk }]}>
            {t.hymnsNoResultsFound}
          </Text>
        </View>
      ) : (
        <View style={styles.sectionPad}>{renderPlaylistsGrid()}</View>
      )}

      <View style={{ height: bottomClearance }} />
    </Reanimated.View>
  ) : (
    <>
      {/* ── Segmented Switcher (My Favorites | Playlists) ── */}
      <View style={[styles.sectionPad, { marginBottom: 18 }]}>
        <LiquidGlassSegmented
          value={activeTab}
          onChange={(next) => {
            if (next !== 'favorites' && selectionMode) {
              setSelectionMode(false);
              setSelectedIds([]);
            }
            setActiveTab(next);
          }}
          items={[
            { key: 'favorites', label: t.myFavorites, count: favoriteIds.length },
            { key: 'playlists', label: t.playlistsTabShort, count: playlists.length },
          ]}
        />
      </View>

      {/* ── TAB 1: MY FAVORITES (Apple Music Hero Stage + Open Tracklist) ── */}
      {activeTab === 'favorites' ? (
        favoriteIds.length === 0 ? (
          <View style={[styles.emptyState, styles.sectionPad]}>
            <View style={[styles.emptyIconCircle, { backgroundColor: subtlePillBg }]}>
              <AppMenuIcon ios="bookmark" android="bookmark-border" size={36} color={accentColor} />
            </View>
            <Text style={[styles.emptyText, { color: mutedSub }]}>{t.noFavoritesYet}</Text>
            <TactilePressable
              style={[styles.primaryPillBtn, { backgroundColor: playPillBg }]}
              onPress={() => {
                router.push('/hymns');
              }}
              accessibilityLabel={t.exploreHymns}
            >
              <Text style={[styles.primaryPillText, { color: playPillInk }]}>{t.exploreHymns}</Text>
              <AppMenuIcon
                ios="arrow.right"
                android="arrow-forward"
                size={16}
                weight="semibold"
                color={playPillInk}
              />
            </TactilePressable>
          </View>
        ) : (
          <>
            {/* Compact Apple Music 156×156 Parallax Hero Artwork + Editorial Metadata */}
            <View style={styles.heroStage}>
              <Reanimated.View
                style={[
                  styles.heroCoverShadow,
                  activeCover.preset.is3D && styles.heroCoverShadow3D,
                  heroArtworkAnimStyle,
                ]}
              >
                <Pressable
                  disabled={isSelecting}
                  accessibilityRole="button"
                  accessibilityLabel={t.verseCardHymnalCover}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setCoverPopoverOpen(true);
                  }}
                  style={({ pressed }) => [
                    styles.heroCoverClip,
                    activeCover.preset.is3D && styles.heroCoverClip3D,
                    pressed && styles.heroCoverPressed,
                  ]}
                >
                  <ExpoImage
                    source={activeCover.source}
                    style={styles.heroCoverImg}
                    contentFit={activeCover.preset.is3D ? 'contain' : 'cover'}
                    cachePolicy="disk"
                    transition={160}
                    onError={() => setFailedCoverId(activeCover.preset.id)}
                  />
                </Pressable>
              </Reanimated.View>

              <Text style={[styles.heroTitle, { color: primaryInk }]}>
                {t.favoritesCollectionTitle}
              </Text>
              <Text style={[styles.heroBrand, { color: accentColor }]}>{t.appName}</Text>

              <View style={styles.heroMetaRow}>
                <Text
                  style={[
                    styles.heroMetaText,
                    { color: mutedSub, fontVariant: ['tabular-nums'] },
                  ]}
                >
                  {`${hymnSavedText} · ${withAudioText}`}
                </Text>
                {playableFavoriteIds.length > 0 ? (
                  <View
                    style={[
                      styles.heroAudioPill,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.10)'
                          : 'rgba(110,22,25,0.09)',
                      },
                    ]}
                  >
                    <AppMenuIcon ios="waveform" android="graphic-eq" size={10} color={accentColor} />
                    <Text style={[styles.heroAudioPillText, { color: accentColor }]}>
                      {t.favoritesAudioBadge}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Signature Apple Music 3-Button Action Cluster: [Shuffle]  [▶ Play]  [+] */}
              <Reanimated.View
                pointerEvents={isSelecting ? 'none' : 'auto'}
                style={[styles.appleActionCluster, heroClusterAnimStyle]}
              >
                <GlassSurface
                  isInteractive
                  glassEffectStyle="regular"
                  intensity={62}
                  style={[
                    styles.clusterCircle,
                    !IS_IOS && {
                      backgroundColor: subtlePillBg,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: cardBorder,
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.favoritesShuffle}
                    onPress={() => handlePlayFavorites(true)}
                    style={({ pressed }) => [styles.clusterCircleHit, pressed && { opacity: 0.72 }]}
                  >
                    <AppMenuIcon
                      ios="shuffle"
                      android="shuffle"
                      size={19}
                      weight="semibold"
                      color={primaryInk}
                    />
                  </Pressable>
                </GlassSurface>

                <TactilePressable
                  accessibilityRole="button"
                  accessibilityLabel={t.favoritesPlay}
                  onPress={() => handlePlayFavorites(false)}
                  style={[styles.clusterPlayPill, { backgroundColor: playPillBg }]}
                >
                  <AppMenuIcon
                    ios="play.fill"
                    android="play-arrow"
                    size={18}
                    weight="semibold"
                    color={playPillInk}
                  />
                  <Text style={[styles.clusterPlayText, { color: playPillInk }]}>
                    {t.favoritesPlay}
                  </Text>
                </TactilePressable>

                <GlassSurface
                  isInteractive
                  glassEffectStyle="regular"
                  intensity={62}
                  style={[
                    styles.clusterCircle,
                    !IS_IOS && {
                      backgroundColor: subtlePillBg,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: cardBorder,
                      overflow: 'hidden',
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.favoritesAddHymnsTitle}
                    onPress={openAddFavoritesSheet}
                    style={({ pressed }) => [styles.clusterCircleHit, pressed && { opacity: 0.72 }]}
                  >
                    <AppMenuIcon
                      ios="plus"
                      android="add"
                      size={20}
                      weight="semibold"
                      color={primaryInk}
                    />
                  </Pressable>
                </GlassSurface>
              </Reanimated.View>
            </View>

            {/* Full-Bleed Hairline Separator into Open Tracklist */}
            <View style={[styles.topTrackHairline, { backgroundColor: hairline }]} />
            {renderFavoritesRows()}

            {/* Apple Music–Style Editorial Footer */}
            <View style={[styles.editorialFooter, { borderTopColor: hairline }]}>
              <Text
                style={[
                  styles.editorialFooterText,
                  { color: mutedSub, fontVariant: ['tabular-nums'] },
                ]}
              >
                {`${hymnSavedText} · ${withAudioText}`}
              </Text>
              <Text style={[styles.editorialFooterText, { color: mutedSub }]}>
                {t.favoritesSortedBy.replace('{label}', currentSortLabel)}
              </Text>
              <Text style={[styles.editorialFooterHint, { color: mutedSub }]}>
                {t.favoritesHoldToSelectHint}
              </Text>
            </View>
          </>
        )
      ) : (
        /* ── TAB 2: PLAYLISTS (Compact Minimalist Apple Music Rows) ── */
        <View style={styles.sectionPad}>
          <View style={styles.playlistsHeaderRow}>
            <Text style={[styles.playlistsSectionEyebrow, { color: mutedSub }]}>
              {t.playlistsYourPlaylists}
            </Text>
            <Text
              style={[
                styles.playlistsSectionCount,
                { color: mutedSub, fontVariant: ['tabular-nums'] },
              ]}
            >
              {`${playlists.length} ${
                playlists.length === 1 ? t.playlistsCount_one : t.playlistsCount_other
              }`}
            </Text>
          </View>
          {renderPlaylistsGrid()}
        </View>
      )}

      {/* Quiet Editorial Scripture Liner Note */}
      <View style={styles.quoteBlock}>
        <Text style={[styles.quoteText, { color: mutedSub }]}>{t.favoritesQuoteText}</Text>
        <Text style={[styles.quoteAuthor, { color: mutedSub }]}>{t.favoritesQuoteAuthor}</Text>
      </View>

      <View style={{ height: bottomClearance }} />
    </>
  );

  return (
    <TabSwipeWrapper currentTab="favorites" style={[styles.root, { backgroundColor: canvasBg }]}>
      {/* ── Atmospheric Apple Music Top Color Wash ── */}
      <LinearGradient
        colors={
          isDarkMode
            ? ['rgba(122, 24, 30, 0.56)', 'rgba(54, 12, 16, 0.24)', 'rgba(0, 0, 0, 0)']
            : ['rgba(110, 22, 25, 0.14)', 'rgba(110, 22, 25, 0.04)', 'rgba(252, 249, 242, 0)']
        }
        style={[styles.atmosphericWash, { height: insets.top + ipadTopOffset + 340 }]}
        pointerEvents="none"
      />

      {/* ── Pinned Floating Liquid Glass Top Bar (Zero Status-Bar Overlap!) ── */}
      {!searchOpen ? (
        <>
          <LinearGradient
            colors={
              isDarkMode
                ? ['rgba(0,0,0,1)', 'rgba(0,0,0,0.96)', 'rgba(0,0,0,0.72)', 'rgba(0,0,0,0)']
                : [
                    'rgba(252,249,242,1)',
                    'rgba(252,249,242,0.96)',
                    'rgba(252,249,242,0.74)',
                    'rgba(252,249,242,0)',
                  ]
            }
            locations={[0, 0.56, 0.82, 1]}
            style={[styles.topScrim, { height: topBarHeight + 24 }]}
            pointerEvents="none"
          />
          <View
            pointerEvents="box-none"
            style={[styles.stickyTopBar, { paddingTop: insets.top + ipadTopOffset + 6 }]}
          >
            {isSelecting ? (
              <Reanimated.View
                key="selection-top-bar"
                entering={FadeIn.duration(reduceMotion ? 0 : 160)}
                style={styles.selectionTopBarRow}
              >
                {/* Oyelo / iOS 26 leading Select All / Clear */}
                <GlassSurface
                  isInteractive
                  glassEffectStyle="regular"
                  intensity={64}
                  style={[styles.selectionTopPill, !IS_IOS && styles.androidCircleClip]}
                >
                  <Pressable
                    onPress={toggleSelectAllVisible}
                    accessibilityRole="button"
                    accessibilityLabel={
                      allVisibleSelected ? t.favoritesDeselectAll : t.favoritesSelectAll
                    }
                    style={({ pressed }) => [
                      styles.selectionTopPillHit,
                      pressed && { opacity: 0.68 },
                    ]}
                  >
                    <Text style={[styles.selectionTopPillText, { color: primaryInk }]}>
                      {allVisibleSelected ? t.favoritesDeselectAll : t.favoritesSelectAll}
                    </Text>
                  </Pressable>
                </GlassSurface>

                {/* Optically dead-centered live count regardless of left/right pill widths */}
                <View pointerEvents="none" style={styles.selectionCenterOverlay}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.selectionCenterCount,
                      { color: primaryInk, fontVariant: ['tabular-nums'] },
                    ]}
                  >
                    {selectedCountLabel}
                  </Text>
                </View>

                {/* Oyelo / iOS 26 prominent trailing Done pill */}
                <Pressable
                  onPress={exitSelectionMode}
                  accessibilityRole="button"
                  accessibilityLabel={t.done}
                  style={({ pressed }) => [
                    styles.selectionDonePill,
                    { backgroundColor: playPillBg },
                    pressed && { opacity: 0.78, transform: [{ scale: reduceMotion ? 1 : 0.96 }] },
                  ]}
                >
                  <Text style={[styles.selectionTopPillText, { color: playPillInk }]}>
                    {t.done}
                  </Text>
                </Pressable>
              </Reanimated.View>
            ) : (
              <>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[styles.stickyLeftTitle, { color: primaryInk }]}
                >
                  {activeTab === 'favorites' ? t.myFavorites : t.playlistsTabShort}
                </Text>
                <GlassSurface
                  isInteractive
                  glassEffectStyle="regular"
                  intensity={64}
                  style={[styles.actionsCapsule, !IS_IOS && styles.androidCircleClip]}
                >
                  <View style={styles.actionsCapsuleInner}>
                    {searchTriggerNode}
                    {activeTab === 'playlists' ? createTriggerNode : null}
                    {sortMenuNode}
                  </View>
                </GlassSurface>
              </>
            )}
          </View>
        </>
      ) : null}

      <Reanimated.ScrollView
        ref={scrollViewRef}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: searchOpen ? insets.top + ipadTopOffset + 10 : topBarHeight + 6 },
          IS_IPAD && styles.tabletCenter,
        ]}
        onScroll={favScrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={true}
        indicatorStyle={isDarkMode ? 'white' : 'black'}
      >
        {scrollContent}
      </Reanimated.ScrollView>

      {/* ── Native iOS 26 Liquid Glass Split Selection Toolbar (Inkigo / Apple Photos style) ── */}
      {isSelecting ? (
        <Reanimated.View
          entering={
            reduceMotion
              ? FadeIn.duration(140)
              : FadeInDown.springify().damping(24).stiffness(320).mass(0.75)
          }
          exiting={reduceMotion ? FadeOut.duration(120) : FadeOutDown.duration(150)}
          pointerEvents="box-none"
          style={[styles.selectionDockPositioner, { bottom: selectionBarBottom }]}
        >
          <GlassGroup spacing={10} style={styles.selectionGlassRow}>
            {/* Left/Main Liquid Glass Capsule: clean borderless actions directly on glass */}
            <GlassSurface
              isInteractive
              glassEffectStyle="regular"
              intensity={78}
              style={[
                styles.selectionMainCapsule,
                !IS_IOS && {
                  backgroundColor: cardSurface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: cardBorder,
                  overflow: 'hidden',
                },
              ]}
            >
              <View style={styles.selectionMainCapsuleInner}>
                <Pressable
                  disabled={selectedCount === 0}
                  onPress={handleBulkCreatePlaylist}
                  accessibilityRole="button"
                  accessibilityLabel={t.favoritesBulkCreatePlaylist}
                  style={({ pressed }) => [
                    styles.selectionGlassAction,
                    selectedCount === 0 && { opacity: 0.34 },
                    pressed && selectedCount > 0 && { opacity: 0.62 },
                  ]}
                >
                  <AppMenuIcon
                    ios="text.badge.plus"
                    android="playlist-add"
                    size={17}
                    containerSize={20}
                    weight="semibold"
                    color={accentColor}
                  />
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.84}
                    style={[styles.selectionGlassActionText, { color: accentColor }]}
                  >
                    {t.favoritesBulkCreatePlaylist}
                  </Text>
                </Pressable>

                {playlists.length > 0 ? (
                  <>
                    <View style={[styles.selectionGlassDivider, { backgroundColor: hairline }]} />
                    {selectedCount > 0 ? (
                      <MenuView
                        themeVariant={isDarkMode ? 'dark' : 'light'}
                        shouldOpenOnLongPress={false}
                        title={t.favoritesBulkAddToPlaylist}
                        actions={playlists.map((pl) => ({
                          id: pl.id,
                          title: pl.name,
                          subtitle: `${pl.hymnIds.length} ${
                            pl.hymnIds.length === 1 ? t.songCount_one : t.songCount_other
                          }`,
                          image: IS_IOS ? 'music.note.list' : undefined,
                        }))}
                        onPressAction={({ nativeEvent }) => {
                          handleBulkAddToExistingPlaylist(nativeEvent.event);
                        }}
                        style={styles.selectionGlassActionWrap}
                      >
                        <View
                          accessibilityRole="button"
                          accessibilityLabel={t.favoritesBulkAddToPlaylist}
                          style={styles.selectionGlassAction}
                        >
                          <AppMenuIcon
                            ios="music.note.list"
                            android="queue-music"
                            size={16}
                            containerSize={19}
                            weight="semibold"
                            color={primaryInk}
                          />
                          <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.84}
                            style={[styles.selectionGlassActionText, { color: primaryInk }]}
                          >
                            {t.favoritesBulkAddToPlaylist}
                          </Text>
                        </View>
                      </MenuView>
                    ) : (
                      <View style={[styles.selectionGlassAction, { opacity: 0.34 }]}>
                        <AppMenuIcon
                          ios="music.note.list"
                          android="queue-music"
                          size={16}
                          containerSize={19}
                          weight="semibold"
                          color={primaryInk}
                        />
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.84}
                          style={[styles.selectionGlassActionText, { color: primaryInk }]}
                        >
                          {t.favoritesBulkAddToPlaylist}
                        </Text>
                      </View>
                    )}
                  </>
                ) : null}
              </View>
            </GlassSurface>

            {/* Right Detached Circular Liquid Glass Destructive Orb (iOS 26 native pattern) */}
            <GlassSurface
              isInteractive
              glassEffectStyle="regular"
              intensity={78}
              style={[
                styles.selectionTrashOrb,
                !IS_IOS && {
                  backgroundColor: cardSurface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: cardBorder,
                  overflow: 'hidden',
                },
              ]}
            >
              <Pressable
                disabled={selectedCount === 0}
                onPress={handleBulkDelete}
                accessibilityRole="button"
                accessibilityLabel={t.delete}
                style={({ pressed }) => [
                  styles.selectionTrashOrbHit,
                  selectedCount === 0 && { opacity: 0.32 },
                  pressed &&
                    selectedCount > 0 && {
                      opacity: 0.65,
                      transform: [{ scale: reduceMotion ? 1 : 0.94 }],
                    },
                ]}
              >
                <AppMenuIcon
                  ios="trash"
                  android="delete-outline"
                  size={19}
                  containerSize={22}
                  weight="semibold"
                  color={isDarkMode ? '#FF6961' : '#D32F2F'}
                />
              </Pressable>
            </GlassSurface>
          </GlassGroup>
        </Reanimated.View>
      ) : null}

      {/* ── Add to Playlist Modal (triggered from any track's `···` menu) ── */}
      <AddToPlaylistModal
        visible={Boolean(playlistModalHymnId)}
        onClose={() => setPlaylistModalHymnId(null)}
        hymnId={playlistModalHymnId || ''}
      />

      {/* ── Add Hymns directly to Favorites (triggered from `+` in Mis Favoritos) ── */}
      <AddHymnsPickerModal
        visible={addFavoritesOpen}
        onClose={() => setAddFavoritesOpen(false)}
        title={t.favoritesAddHymnsTitle}
        subtitle={t.myFavorites}
        selectedIds={favoriteIdSet}
        onToggleHymn={(hId, currentlyIncluded) => {
          if (currentlyIncluded) removeFavorite(hId);
          else addFavorite(hId);
        }}
      />

      {/* ── Apple Music–Style Top-Right Expanding Create Playlist Modal ── */}
      <CreatePlaylistModal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreatePlaylist}
        subtitle={pendingPlaylistSubtitle}
      />

      {/* ── iOS 26 Liquid Glass Hymnal Cover Switcher Pop-up ── */}
      <HymnCoverPopover
        visible={coverPopoverOpen}
        onClose={() => setCoverPopoverOpen(false)}
        onSelected={() => setFailedCoverId(null)}
      />
    </TabSwipeWrapper>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  tabletCenter: {
    maxWidth: 780,
    width: '100%',
    alignSelf: 'center',
  },
  atmosphericWash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  stickyTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stickyLeftTitle: {
    flex: 1,
    ...fonts.sansBold,
    fontSize: 27,
    letterSpacing: -0.5,
    paddingLeft: 2,
  },
  scroll: {
    flexGrow: 1,
  },
  sectionPad: {
    paddingHorizontal: 20,
  },
  actionsCapsule: {
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
  },
  actionsCapsuleInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 2,
  },
  circleHit: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  androidCircleClip: {
    overflow: 'hidden',
  },
  heroStage: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  heroCoverShadow: {
    width: 156,
    height: 156,
    borderRadius: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
    marginBottom: 14,
  },
  heroCoverShadow3D: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    elevation: 0,
  },
  heroCoverClip: {
    width: 156,
    height: 156,
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  heroCoverClip3D: {
    borderRadius: 0,
    overflow: 'visible',
    backgroundColor: 'transparent',
  },
  heroCoverPressed: {
    transform: [{ scale: 0.965 }],
    opacity: 0.9,
  },
  heroCoverImg: {
    width: '100%',
    height: '100%',
  },
  heroTitle: {
    ...fonts.sansBold,
    fontSize: 23,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  heroBrand: {
    ...fonts.sansMedium,
    fontSize: 15.5,
    marginTop: 2,
    textAlign: 'center',
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 6,
  },
  heroMetaText: {
    ...fonts.sansMedium,
    fontSize: 12.5,
  },
  heroAudioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderCurve: 'continuous',
  },
  heroAudioPillText: {
    ...fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  appleActionCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginTop: 16,
    width: '100%',
  },
  clusterCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  clusterCircleHit: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clusterPlayPill: {
    flex: 1,
    maxWidth: 196,
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 22,
  },
  clusterPlayText: {
    ...fonts.sansSemiBold,
    fontSize: 16.5,
    letterSpacing: -0.2,
  },
  topTrackHairline: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 20,
  },
  tracklistWrap: {
    width: '100%',
  },
  trackRowOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 10,
    minHeight: 58,
  },
  trackNumCol: {
    width: 44,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackNumText: {
    ...fonts.sansMedium,
    fontSize: 15,
  },
  trackMainHit: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingRight: 6,
  },
  trackTitle: {
    fontSize: 16,
    letterSpacing: -0.2,
  },
  trackSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trackSubText: {
    ...fonts.sansRegular,
    fontSize: 12.5,
    flexShrink: 1,
  },
  audioMicroBadge: {
    width: 18,
    height: 15,
    borderRadius: 4,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 58,
  },
  editorialFooter: {
    marginTop: 14,
    paddingTop: 14,
    paddingHorizontal: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 3,
  },
  editorialFooterText: {
    ...fonts.sansRegular,
    fontSize: 13,
    lineHeight: 18,
  },
  editorialFooterHint: {
    ...fonts.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
    opacity: 0.85,
  },
  trackRowSelecting: {
    paddingRight: 18,
  },
  selectCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.75,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackSelectTextCol: {
    flex: 1,
    paddingVertical: 10,
    gap: 2,
  },
  selectionTopBarRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    minHeight: 40,
  },
  selectionTopPill: {
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
  },
  selectionTopPillHit: {
    height: 38,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionDonePill: {
    height: 38,
    borderRadius: 19,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionTopPillText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  selectionCenterOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionCenterCount: {
    textAlign: 'center',
    ...fonts.sansSemiBold,
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  searchSelectionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  searchSelectionAction: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
  },
  searchSelectionCount: {
    flex: 1,
    textAlign: 'center',
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
  selectionDockPositioner: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 40,
    alignItems: 'center',
  },
  selectionGlassRow: {
    width: '100%',
    maxWidth: 460,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  selectionMainCapsule: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  selectionMainCapsuleInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  selectionGlassActionWrap: {
    flex: 1,
    height: 52,
    justifyContent: 'center',
  },
  selectionGlassAction: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    gap: 6,
  },
  selectionGlassActionText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  selectionGlassDivider: {
    width: StyleSheet.hairlineWidth,
    height: 22,
  },
  selectionTrashOrb: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  selectionTrashOrbHit: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playlistsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  playlistsSectionEyebrow: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  playlistsSectionCount: {
    ...fonts.sansMedium,
    fontSize: 13.5,
  },
  playlistsList: {
    width: '100%',
  },
  /** Plain object style required by Expo Router `<Link.Trigger>` / Radix `<Slot>`. */
  playlistGridTrigger: {
    width: '100%',
  },
  playlistCompactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 9,
  },
  playlistCompactNewThumb: {
    width: 54,
    height: 54,
    borderRadius: 10,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playlistCompactTextCol: {
    flex: 1,
    gap: 2,
  },
  playlistCompactTitle: {
    ...fonts.sansSemiBold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  playlistCompactSub: {
    ...fonts.sansRegular,
    fontSize: 13,
  },
  playlistCompactDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 67,
  },
  topSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  topSearchPill: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
  },
  topSearchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
  },
  topSearchInput: {
    flex: 1,
    ...fonts.sansRegular,
    fontSize: 16,
    paddingVertical: 0,
  },
  searchEmptyPrompt: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 56,
    gap: 10,
  },
  searchPromptTitle: {
    ...fonts.sansSemiBold,
    fontSize: 18,
    textAlign: 'center',
  },
  searchPromptBody: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 48,
    gap: 14,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...fonts.sansRegular,
    fontSize: 15.5,
    textAlign: 'center',
    lineHeight: 22,
  },
  primaryPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 999,
    marginTop: 4,
  },
  primaryPillText: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
  },
  quoteBlock: {
    marginTop: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 6,
  },
  quoteText: {
    ...fonts.regularItalic,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
  },
  quoteAuthor: {
    ...fonts.sansMedium,
    fontSize: 12,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  modalBackdropWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.44)',
  },
  createSheetOuter: {
    width: '100%',
  },
  grabberHitZone: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  createSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderCurve: 'continuous',
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 14,
  },
  createSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  createSheetTitle: {
    ...fonts.sansBold,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  createSheetSub: {
    ...fonts.sansRegular,
    fontSize: 13.5,
  },
  closeGlass: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameInput: {
    height: 48,
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    ...fonts.sansRegular,
    fontSize: 16,
  },
  createConfirmBtn: {
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  createConfirmText: {
    ...fonts.sansSemiBold,
    fontSize: 16,
  },
});
