/**
 * PlaylistDetailScreen — Apple Music–inspired Liquid Glass Playlist Detail.
 *
 * - Liquid Glass Back (<) and Overflow (...) MenuView (Share, Rename, Delete)
 * - Centered Hero Artwork Card + Bold Title + Song Count
 * - 1-Tap Play & Shuffle Pills (wired directly to this playlist's queue)
 * - "+ Agregar himnos" / "+ Add Hymns" row opening a fast searchable multi-select picker sheet
 */
import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
  ActionSheetIOS,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  FlatList,
  Image,
  Platform,
  Alert,
  TextInput,
  useWindowDimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { MenuView } from '@react-native-menu/menu';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Reanimated, {
  Easing,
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
import { usePlaylists } from '../../context/PlaylistsContext';
import { useLanguage, translateCategories } from '../../context/LanguageContext';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { hymnsData, estribillosData } from '../../data/alabanzasPaginas';
import { getLocalizedHymn } from '../../data/alabanzasEnglish';
import { hasHymnAudio } from '../../data/audioRegistry';
import { fonts } from '../../theme/theme';
import * as Haptics from '../../utils/haptics';
import { persistPlaylistCover } from '../../utils/playlistCovers';
import { showInfoToast, showSuccessToast, showUndoToast } from '../../utils/toast';
import { useAccessibilityPrefs } from '../../utils/useAccessibilityPrefs';
import AppMenuIcon from '../AppMenuIcon';
import GlassSurface, { GlassGroup } from '../GlassSurface';
import TactilePressable from '../TactilePressable';
import HymnRowLink from '../HymnRowLink';
import ListSortMenu, { type ListSortOption } from '../ListSortMenu';
import AnimatedEqualizer from '../AnimatedEqualizer';
import TrackEllipsisMenu from '../TrackEllipsisMenu';
import SwipeToDeleteRow from '../SwipeToDeleteRow';
import AddHymnsPickerModal from '../AddHymnsPickerModal';
import CreatePlaylistModal from '../CreatePlaylistModal';
import ReorderPlaylistModal from '../ReorderPlaylistModal';
import { getExpoSwiftUI } from '../../utils/expoSwiftUI';
import { buildSheetBackdropGesture, buildSheetPanGesture } from '../../utils/useSheetBackdropGesture';

const IS_IOS = Platform.OS === 'ios';
const IS_IPAD = IS_IOS && Boolean((Platform as any).isPad);
const EBP_HYMN_COVER = require('../../assets/images/EBP_HYMN_COVER.png');
const CHECK_SPRING = { damping: 16, stiffness: 420, mass: 0.6 };

function PlaylistCheckCircle({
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

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { theme, isDarkMode } = useTheme();
  const { t, language, hymnLanguage } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const isWideTablet = IS_IPAD || screenWidth >= 700;
  const ipadTopOffset = IS_IPAD ? 50 : 0;
  const { currentHymnId, isPlaying, openPlayer } = useNowPlaying();
  const { reduceMotion } = useAccessibilityPrefs();

  const {
    playlists,
    createPlaylist,
    deletePlaylist,
    restorePlaylist,
    updatePlaylistCover,
    updatePlaylistDetails,
    addHymnToPlaylist,
    addHymnsToPlaylist,
    removeHymnFromPlaylist,
    removeHymnsFromPlaylist,
    reorderPlaylistHymns,
  } = usePlaylists();

  // Add Hymns picker, Reorder & Multi-select state
  const [addHymnsOpen, setAddHymnsOpen] = useState(false);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingPlaylistIds, setPendingPlaylistIds] = useState<string[] | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [coverFailed, setCoverFailed] = useState(false);
  const [hymnSearch, setHymnSearch] = useState('');

  const bottomClearance =
    Math.max(insets.bottom, 20) + (currentHymnId ? 196 : 124) + (selectionMode ? 76 : 0);
  const baseBottomClear = IS_IOS
    ? IS_IPAD
      ? Math.max(insets.bottom, 20)
      : Math.max(insets.bottom, 49)
    : insets.bottom + 64;
  const selectionBarBottom = baseBottomClear + (currentHymnId ? 72 : 10);

  // Edit sheet state (Apple Music cover + title editor)
  const [editOpen, setEditOpen] = useState(false);
  const [playlistSort, setPlaylistSort] = useState<'manual' | 'number' | 'az'>('manual');

  const playlistSortOptions = useMemo<readonly ListSortOption<'manual' | 'number' | 'az'>[]>(
    () => [
      { value: 'manual', label: t.sortManual, shortLabel: t.sortManualShort, iosIcon: 'list.bullet' },
      { value: 'number', label: t.sortByNumber, shortLabel: t.sortByNumberShort, iosIcon: 'number' },
      { value: 'az', label: t.sortByAZ, shortLabel: t.sortByAZShort, iosIcon: 'textformat.abc' },
    ],
    [t.sortByAZ, t.sortByAZShort, t.sortByNumber, t.sortByNumberShort, t.sortManual, t.sortManualShort],
  );

  const playlist = playlists.find((p) => p.id === id);
  const displayHymnLang = hymnLanguage;

  useEffect(() => {
    setCoverFailed(false);
  }, [playlist?.coverUri]);

  const allLocalizedHymns = useMemo(() => {
    const combined = [...hymnsData, ...estribillosData];
    return combined.map((h) => ({
      ...getLocalizedHymn(h as any, displayHymnLang),
      _rawTitle: (h as any).title,
      _enTitle: getLocalizedHymn(h as any, 'en').title,
    }));
  }, [displayHymnLang]);

  const hymnMap = useMemo(() => {
    const m = new Map<string, any>();
    for (const h of allLocalizedHymns) m.set(String(h.id), h);
    return m;
  }, [allLocalizedHymns]);

  const playlistHymns = useMemo(() => {
    if (!playlist) return [];
    const base = playlist.hymnIds.map((hId) => hymnMap.get(String(hId))).filter(Boolean);
    if (playlistSort === 'number') {
      return [...base].sort((a: any, b: any) => {
        const aE = String(a.id).startsWith('E') ? 1 : 0;
        const bE = String(b.id).startsWith('E') ? 1 : 0;
        if (aE !== bE) return aE - bE;
        return Number(a.number) - Number(b.number);
      });
    }
    if (playlistSort === 'az') {
      return [...base].sort((a: any, b: any) =>
        String(a.title || '').localeCompare(String(b.title || '')),
      );
    }
    return base;
  }, [playlist, hymnMap, playlistSort]);

  const sortedPlaylistIds = useMemo(
    () => playlistHymns.map((h: any) => String(h.id)),
    [playlistHymns],
  );

  const playableIds = useMemo(
    () => sortedPlaylistIds.filter(hasHymnAudio),
    [sortedPlaylistIds],
  );

  const openAddHymnsSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAddHymnsOpen(true);
  }, []);

  const closeAddHymnsSheet = useCallback(() => {
    setAddHymnsOpen(false);
  }, []);

  // ── Actions ───────────────────────────────────────────────────────────────
  const handlePlayPlaylist = useCallback(
    (shuffle: boolean) => {
      if (!playlist) return;
      if (playableIds.length === 0) {
        Alert.alert(playlist.name, t.favoritesNoAudioAlert);
        return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const startId = shuffle
        ? playableIds[Math.floor(Math.random() * playableIds.length)]
        : playableIds[0];
      openPlayer(startId, sortedPlaylistIds, { label: playlist.name, shuffle });
    },
    [playlist, playableIds, sortedPlaylistIds, openPlayer, t.favoritesNoAudioAlert],
  );

  const handleDeletePlaylist = () => {
    Alert.alert(t.deletePlaylistTitle, t.deletePlaylistConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () => {
          if (id && playlist) {
            const deletedCopy = { ...playlist, hymnIds: [...playlist.hymnIds] };
            deletePlaylist(String(id));
            router.back();
            showUndoToast(
              t.playlistDeletedToast,
              t.undoAction,
              () => restorePlaylist(deletedCopy),
              deletedCopy.name,
              {
                variant: 'undo',
                reversedMessage: t.playlistRestoredToast,
                reversedVariant: 'success',
                onRedo: () => deletePlaylist(deletedCopy.id),
              },
            );
          }
        },
      },
    ]);
  };

  const handleOpenEdit = useCallback(() => {
    if (!playlist) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setEditOpen(true);
  }, [playlist]);

  const handleSaveEdit = useCallback(
    (nextName: string, nextCoverUri?: string) => {
      if (!playlist) return;
      const trimmed = nextName.trim();
      if (!trimmed) return;
      setCoverFailed(false);
      updatePlaylistDetails(playlist.id, {
        name: trimmed,
        coverUri: nextCoverUri ?? null,
      });
    },
    [playlist, updatePlaylistDetails],
  );

  const pickCoverFromLibrary = useCallback(async () => {
    if (!playlist) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const durableUri = await persistPlaylistCover(result.assets[0].uri);
        setCoverFailed(false);
        updatePlaylistCover(playlist.id, durableUri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } catch {
      // Ignore picker cancellation/errors
    }
  }, [playlist, updatePlaylistCover]);

  const pickCoverFromCamera = useCallback(async () => {
    if (!playlist) return;
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const durableUri = await persistPlaylistCover(result.assets[0].uri);
        setCoverFailed(false);
        updatePlaylistCover(playlist.id, durableUri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } catch {
      // Ignore camera cancellation/errors
    }
  }, [playlist, updatePlaylistCover]);

  const handleEditCoverTap = useCallback(() => {
    if (!playlist) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const hasCustomCover = Boolean(playlist.coverUri && !coverFailed);

    if (IS_IOS) {
      const options = hasCustomCover
        ? [
            t.playlistCoverTakePhoto,
            t.playlistCoverChoosePhoto,
            t.playlistCoverRemovePhoto,
            t.cancel,
          ]
        : [t.playlistCoverTakePhoto, t.playlistCoverChoosePhoto, t.cancel];
      const cancelButtonIndex = options.length - 1;
      const destructiveButtonIndex = hasCustomCover ? 2 : undefined;

      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex, destructiveButtonIndex },
        (idx) => {
          if (idx === 0) void pickCoverFromCamera();
          else if (idx === 1) void pickCoverFromLibrary();
          else if (hasCustomCover && idx === 2) {
            setCoverFailed(false);
            updatePlaylistCover(playlist.id, undefined);
            Haptics.selectionAsync().catch(() => {});
          }
        },
      );
      return;
    }

    Alert.alert(t.playlistEditTitle, undefined, [
      { text: t.playlistCoverTakePhoto, onPress: () => void pickCoverFromCamera() },
      { text: t.playlistCoverChoosePhoto, onPress: () => void pickCoverFromLibrary() },
      ...(hasCustomCover
        ? [
            {
              text: t.playlistCoverRemovePhoto,
              style: 'destructive' as const,
              onPress: () => {
                setCoverFailed(false);
                updatePlaylistCover(playlist.id, undefined);
              },
            },
          ]
        : []),
      { text: t.cancel, style: 'cancel' },
    ]);
  }, [
    coverFailed,
    pickCoverFromCamera,
    pickCoverFromLibrary,
    playlist,
    t.cancel,
    t.playlistCoverChoosePhoto,
    t.playlistCoverRemovePhoto,
    t.playlistCoverTakePhoto,
    t.playlistEditTitle,
    updatePlaylistCover,
  ]);

  const handleRemoveHymn = (hymnId: string, hymnTitle?: string) => {
    if (!id) return;
    const pid = String(id);
    removeHymnFromPlaylist(pid, hymnId);
    showUndoToast(
      t.removedFromPlaylist,
      t.undoAction,
      () => {
        addHymnToPlaylist(pid, hymnId);
      },
      hymnTitle,
      {
        variant: 'undo',
        reversedMessage: t.restoredToPlaylist,
        reversedVariant: 'success',
        onRedo: () => {
          removeHymnFromPlaylist(pid, hymnId);
        },
      },
    );
  };

  const scrollY = useSharedValue(0);
  const playlistScrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });
  const headerTitleAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [150, 210], [0, 1], Extrapolation.CLAMP),
  }));
  const topScrimAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 16], [0, 1], Extrapolation.CLAMP),
  }));
  const heroCoverAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(scrollY.value, [-60, 0, 220], [1.06, 1, 0.88], Extrapolation.CLAMP) },
    ],
  }));

  const otherPlaylists = useMemo(
    () => playlists.filter((pl) => pl.id !== playlist?.id),
    [playlists, playlist?.id],
  );
  const currentIdSet = useMemo(() => new Set(sortedPlaylistIds), [sortedPlaylistIds]);
  const effectiveSelectedIds = useMemo(
    () => selectedIds.filter((hid) => currentIdSet.has(hid)),
    [selectedIds, currentIdSet],
  );
  const selectedSet = useMemo(() => new Set(effectiveSelectedIds), [effectiveSelectedIds]);
  const selectedCount = effectiveSelectedIds.length;
  const allVisibleSelected =
    sortedPlaylistIds.length > 0 && sortedPlaylistIds.every((hid) => selectedSet.has(hid));

  const enterSelectionWith = useCallback((hymnId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setSelectionMode(true);
    setSelectedIds((prev) => (prev.includes(hymnId) ? prev : [...prev, hymnId]));
  }, []);

  const enterSelectionEmpty = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    setSelectionMode(true);
    setSelectedIds([]);
  }, []);

  const exitSelectionMode = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    setSelectionMode(false);
    setSelectedIds([]);
  }, []);

  const toggleSelectHymn = useCallback((hymnId: string) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedIds((prev) =>
      prev.includes(hymnId) ? prev.filter((x) => x !== hymnId) : [...prev, hymnId],
    );
  }, []);

  const toggleSelectAll = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedPlaylistIds);
    }
  }, [allVisibleSelected, sortedPlaylistIds]);

  const handleBulkRemoveFromPlaylist = useCallback(() => {
    if (!playlist || effectiveSelectedIds.length === 0) return;
    const pid = playlist.id;
    const snapshotOrder = [...playlist.hymnIds];
    const removing = [...effectiveSelectedIds];
    const count = removing.length;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    removeHymnsFromPlaylist(pid, removing);
    setSelectionMode(false);
    setSelectedIds([]);
    const msg =
      count === 1
        ? t.playlistBulkRemoved_one
        : t.playlistBulkRemoved_other.replace('{n}', String(count));
    const restoredMsg =
      count === 1
        ? t.playlistBulkRestored_one
        : t.playlistBulkRestored_other.replace('{n}', String(count));
    showUndoToast(
      msg,
      t.undoAction,
      () => reorderPlaylistHymns(pid, snapshotOrder),
      playlist.name,
      {
        variant: 'undo',
        reversedMessage: restoredMsg,
        reversedVariant: 'success',
        onRedo: () => removeHymnsFromPlaylist(pid, removing),
      },
    );
  }, [
    effectiveSelectedIds,
    playlist,
    removeHymnsFromPlaylist,
    reorderPlaylistHymns,
    t.playlistBulkRemoved_one,
    t.playlistBulkRemoved_other,
    t.playlistBulkRestored_one,
    t.playlistBulkRestored_other,
    t.undoAction,
  ]);

  const handleBulkCreatePlaylist = useCallback(() => {
    if (effectiveSelectedIds.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setPendingPlaylistIds([...effectiveSelectedIds]);
    setCreateOpen(true);
  }, [effectiveSelectedIds]);

  const handleCreatePlaylist = useCallback(
    (name: string, coverUri?: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const initialIds = pendingPlaylistIds ?? [];
      const created = createPlaylist(trimmed, coverUri, initialIds);
      setPendingPlaylistIds(null);
      setCreateOpen(false);
      if (!created) return;
      setSelectionMode(false);
      setSelectedIds([]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const sub =
        initialIds.length > 0
          ? `${trimmed} · ${initialIds.length} ${
              initialIds.length === 1 ? t.songCount_one : t.songCount_other
            }`
          : trimmed;
      showUndoToast(
        t.playlistCreatedToast,
        t.undoAction,
        () => deletePlaylist(created.id),
        sub,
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
      pendingPlaylistIds,
      restorePlaylist,
      t.playlistCreatedToast,
      t.playlistDeletedToast,
      t.songCount_one,
      t.songCount_other,
      t.undoAction,
    ],
  );

  const handleBulkCopyToPlaylist = useCallback(
    (targetPlaylistId: string) => {
      const target = playlists.find((pl) => pl.id === targetPlaylistId);
      if (!target || effectiveSelectedIds.length === 0) return;
      const added = addHymnsToPlaylist(targetPlaylistId, effectiveSelectedIds);
      setSelectionMode(false);
      setSelectedIds([]);
      if (added.length === 0) {
        showInfoToast(t.favoritesBulkAlreadyInPlaylist.replace('{name}', target.name));
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const msg =
        added.length === 1
          ? t.favoritesBulkAddedToPlaylist_one.replace('{name}', target.name)
          : t.favoritesBulkAddedToPlaylist_other
              .replace('{n}', String(added.length))
              .replace('{name}', target.name);
      showUndoToast(
        msg,
        t.undoAction,
        () => removeHymnsFromPlaylist(targetPlaylistId, added),
        undefined,
        {
          variant: 'success',
          onRedo: () => addHymnsToPlaylist(targetPlaylistId, added),
        },
      );
    },
    [
      addHymnsToPlaylist,
      effectiveSelectedIds,
      playlists,
      removeHymnsFromPlaylist,
      t.favoritesBulkAddedToPlaylist_one,
      t.favoritesBulkAddedToPlaylist_other,
      t.favoritesBulkAlreadyInPlaylist,
      t.undoAction,
    ],
  );

  const openReorderSheet = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setReorderOpen(true);
  }, []);

  const handleSaveReorder = useCallback(
    (nextIds: string[]) => {
      if (!playlist) return;
      reorderPlaylistHymns(playlist.id, nextIds);
      setPlaylistSort('manual');
      showSuccessToast(t.playlistReorderSaved, playlist.name);
    },
    [playlist, reorderPlaylistHymns, t.playlistReorderSaved],
  );

  const reorderItems = useMemo(
    () =>
      playlist
        ? playlist.hymnIds
            .map((hid) => hymnMap.get(String(hid)))
            .filter(Boolean)
            .map((h: any) => ({
              id: String(h.id),
              number: h.number,
              title: String(h.title || ''),
            }))
        : [],
    [playlist, hymnMap],
  );

  if (!playlist) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: theme.onSurface, ...fonts.regular, fontSize: 18 }}>{t.playlistNotFound}</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: theme.primary, ...fonts.bold }}>{t.goBack}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const canvasBg = isDarkMode ? '#000000' : '#FCF9F2';
  const primaryInk = isDarkMode ? '#FDF9F2' : '#1A1614';
  const accentColor = isDarkMode ? '#F4C7C9' : theme.primary;
  const playPillBg = isDarkMode ? '#FDF9F2' : theme.primary;
  const playPillInk = isDarkMode ? '#0D0D0F' : '#FFFFFF';
  const mutedSub = isDarkMode ? 'rgba(235,235,245,0.58)' : '#6C645E';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(26,22,20,0.09)';
  const cardSurface = isDarkMode ? 'rgba(255,255,255,0.06)' : '#FFFFFF';
  const cardBorder = isDarkMode ? 'rgba(255,255,255,0.09)' : theme.outlineVariant + '45';
  const subtlePillBg = isDarkMode ? 'rgba(255,255,255,0.10)' : theme.primary + '12';
  const playlistIdSet = new Set(playlist.hymnIds);
  const swiftUI = IS_IOS ? getExpoSwiftUI() : null;
  const withAudioText = t.favoritesWithAudioCount.replace('{n}', String(playableIds.length));
  const topBarHeight = insets.top + ipadTopOffset + 58;
  const selectedRowBg = isDarkMode
    ? 'rgba(244, 199, 201, 0.12)'
    : 'rgba(110, 22, 25, 0.08)';
  const selectedCountLabel =
    selectedCount === 1
      ? t.favoritesSelectedCount_one
      : t.favoritesSelectedCount_other.replace('{n}', String(selectedCount));

  const toCleanCat = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (trimmed === trimmed.toUpperCase()) {
      return trimmed
        .toLowerCase()
        .replace(/(^|\s|·|\/)([a-záéíóúñü])/g, (m, p1, p2) => `${p1}${p2.toUpperCase()}`);
    }
    return trimmed;
  };

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <Stack.Screen options={{ headerShown: false, animation: 'slide_from_right', gestureEnabled: true }} />

      {/* ── Atmospheric Cover Wash ── */}
      <LinearGradient
        colors={
          isDarkMode
            ? ['rgba(122, 24, 30, 0.58)', 'rgba(54, 12, 16, 0.24)', 'rgba(0, 0, 0, 0)']
            : ['rgba(110, 22, 25, 0.14)', 'rgba(110, 22, 25, 0.04)', 'rgba(252, 249, 242, 0)']
        }
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + ipadTopOffset + 360,
        }}
        pointerEvents="none"
      />

      {/* ── Floating Apple Music–style Liquid Glass Top Bar ── */}
      <Reanimated.View style={[styles.topScrim, topScrimAnimStyle]} pointerEvents="none">
        <View style={{ height: topBarHeight, backgroundColor: canvasBg }} />
        <LinearGradient
          colors={
            isDarkMode
              ? ['rgba(0,0,0,1)', 'rgba(0,0,0,0)']
              : ['rgba(252,249,242,1)', 'rgba(252,249,242,0)']
          }
          style={{ height: 18 }}
        />
      </Reanimated.View>

      <View style={[styles.topBar, { paddingTop: insets.top + ipadTopOffset + 8 }]}>
        {selectionMode ? (
          <Reanimated.View
            key="playlist-select-top"
            entering={FadeIn.duration(reduceMotion ? 0 : 160)}
            style={styles.selectionTopBarRow}
          >
            <GlassSurface
              isInteractive
              glassEffectStyle="regular"
              intensity={64}
              style={[
                styles.selectionTopPill,
                !IS_IOS && {
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : theme.surfaceVariants.containerLow,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: cardBorder,
                  overflow: 'hidden',
                },
              ]}
            >
              <Pressable
                onPress={toggleSelectAll}
                accessibilityRole="button"
                accessibilityLabel={
                  allVisibleSelected ? t.favoritesDeselectAll : t.favoritesSelectAll
                }
                style={({ pressed }) => [styles.selectionTopPillHit, pressed && { opacity: 0.68 }]}
              >
                <Text style={[styles.selectionTopPillText, { color: primaryInk }]}>
                  {allVisibleSelected ? t.favoritesDeselectAll : t.favoritesSelectAll}
                </Text>
              </Pressable>
            </GlassSurface>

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

            <Pressable
              onPress={exitSelectionMode}
              accessibilityRole="button"
              accessibilityLabel={t.done}
              style={({ pressed }) => [
                styles.selectionDonePill,
                { backgroundColor: playPillBg },
                pressed && { opacity: 0.78 },
              ]}
            >
              <Text style={[styles.selectionTopPillText, { color: playPillInk }]}>{t.done}</Text>
            </Pressable>
          </Reanimated.View>
        ) : (
          <>
            <GlassSurface
              isInteractive
              glassEffectStyle="regular"
              intensity={62}
              style={[
                styles.circleGlass,
                !IS_IOS && {
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : theme.surfaceVariants.containerLow,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: cardBorder,
                  overflow: 'hidden',
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.back();
                }}
                accessibilityRole="button"
                accessibilityLabel={t.goBack}
                style={({ pressed }) => [styles.circleGlassInner, pressed && { opacity: 0.72 }]}
              >
                <AppMenuIcon
                  ios="chevron.left"
                  android="arrow-back"
                  size={22}
                  containerSize={26}
                  color={primaryInk}
                  weight="semibold"
                />
              </Pressable>
            </GlassSurface>

            <Reanimated.Text
              numberOfLines={1}
              style={[styles.floatingHeaderTitle, { color: primaryInk }, headerTitleAnimStyle]}
            >
              {playlist.name}
            </Reanimated.Text>

            <GlassSurface
              isInteractive
              glassEffectStyle="regular"
              intensity={62}
              style={[
                { height: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 4 },
                !IS_IOS && {
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.1)' : theme.surfaceVariants.containerLow,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: cardBorder,
                  overflow: 'hidden',
                },
              ]}
            >
              {swiftUI?.ui.Menu ? (() => {
                const { Button: SwiftButton, Host, Image: SwiftImage, Menu: SwiftMenu, Section: SwiftSection } = swiftUI.ui;
                const { font, foregroundStyle, frame } = swiftUI.modifiers;
                return (
                  <Host
                    style={{ width: 44, height: 42, alignItems: 'center', justifyContent: 'center' }}
                    colorScheme={isDarkMode ? 'dark' : 'light'}
                    seedColor={theme.primary}
                  >
                    <SwiftMenu
                      label={
                        <SwiftImage
                          systemName="ellipsis"
                          size={22}
                          modifiers={[
                            font({ size: 22, weight: 'semibold' }),
                            foregroundStyle({ type: 'color', color: primaryInk }),
                            frame({ width: 44, height: 42 }),
                          ]}
                        />
                      }
                    >
                      {playlistHymns.length > 0 ? (
                        <SwiftButton label={t.favoritesSelectMode} systemImage="checkmark.circle" onPress={enterSelectionEmpty} />
                      ) : null}
                      {playlistHymns.length > 1 ? (
                        <SwiftButton label={t.playlistReorderAction} systemImage="arrow.up.arrow.down" onPress={openReorderSheet} />
                      ) : null}
                      <SwiftButton label={t.playlistAddHymns} systemImage="plus" onPress={openAddHymnsSheet} />
                      <SwiftButton label={t.playlistEditAction} systemImage="pencil" onPress={handleOpenEdit} />
                      <SwiftSection>
                        <SwiftButton role="destructive" label={t.deletePlaylist} systemImage="trash" onPress={handleDeletePlaylist} />
                      </SwiftSection>
                    </SwiftMenu>
                  </Host>
                );
              })() : (
                <MenuView
                  themeVariant={isDarkMode ? 'dark' : 'light'}
                  shouldOpenOnLongPress={false}
                  actions={[
                    ...(playlistHymns.length > 0
                      ? [{ id: 'select', title: t.favoritesSelectMode, image: IS_IOS ? 'checkmark.circle' : undefined, imageColor: primaryInk }]
                      : []),
                    ...(playlistHymns.length > 1
                      ? [{ id: 'reorder', title: t.playlistReorderAction, image: IS_IOS ? 'arrow.up.arrow.down' : undefined, imageColor: primaryInk }]
                      : []),
                    { id: 'add', title: t.playlistAddHymns, image: IS_IOS ? 'plus' : undefined, imageColor: primaryInk },
                    { id: 'edit', title: t.playlistEditAction, image: IS_IOS ? 'pencil' : undefined, imageColor: primaryInk },
                    { id: 'delete', title: t.deletePlaylist, attributes: { destructive: true }, image: IS_IOS ? 'trash' : undefined, imageColor: '#FF453A' },
                  ]}
                  onPressAction={({ nativeEvent }) => {
                    if (nativeEvent.event === 'select') enterSelectionEmpty();
                    else if (nativeEvent.event === 'reorder') openReorderSheet();
                    else if (nativeEvent.event === 'add') openAddHymnsSheet();
                    else if (nativeEvent.event === 'edit') handleOpenEdit();
                    else if (nativeEvent.event === 'delete') handleDeletePlaylist();
                  }}
                >
                  <View
                    style={{ width: 44, height: 42, alignItems: 'center', justifyContent: 'center' }}
                    accessibilityRole="button"
                    accessibilityLabel={t.playlistOptionsTitle}
                  >
                    <AppMenuIcon ios="ellipsis" android="more-horiz" size={22} containerSize={26} color={primaryInk} weight="semibold" />
                  </View>
                </MenuView>
              )}
            </GlassSurface>
          </>
        )}
      </View>

      <Reanimated.ScrollView
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        contentContainerStyle={[
          { paddingTop: insets.top + ipadTopOffset + 70, flexGrow: 1 },
          isWideTablet && styles.tabletContent,
        ]}
        onScroll={playlistScrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Centered Apple Music Hero Artwork + Title + 3-Button Cluster ── */}
        <View style={[styles.heroSection, { paddingHorizontal: 20 }]}>
          <Reanimated.View style={[styles.heroArtworkOuter, heroCoverAnimStyle]}>
            <Pressable
              onPress={handleEditCoverTap}
              accessibilityRole="button"
              accessibilityLabel={t.playlistCoverChoosePhoto}
              style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
            >
              {IS_IOS ? (
                <Link.AppleZoomTarget>
                  <View style={styles.heroArtworkTarget}>
                    <Image
                      source={
                        playlist.coverUri && !coverFailed
                          ? { uri: playlist.coverUri }
                          : EBP_HYMN_COVER
                      }
                      style={styles.heroArtworkImg}
                      resizeMode="cover"
                      onError={playlist.coverUri && !coverFailed ? () => setCoverFailed(true) : undefined}
                    />
                  </View>
                </Link.AppleZoomTarget>
              ) : (
                <View style={styles.heroArtworkTarget}>
                  <Image
                    source={
                      playlist.coverUri && !coverFailed
                        ? { uri: playlist.coverUri }
                        : EBP_HYMN_COVER
                    }
                    style={styles.heroArtworkImg}
                    resizeMode="cover"
                    onError={playlist.coverUri && !coverFailed ? () => setCoverFailed(true) : undefined}
                  />
                </View>
              )}
            </Pressable>
          </Reanimated.View>

          <Text style={[styles.heroTitle, { color: primaryInk }]}>{playlist.name}</Text>
          <Text style={{ ...fonts.sansMedium, fontSize: 15, color: accentColor, marginTop: 2 }}>
            {t.appName}
          </Text>
          <Text
            style={[
              styles.heroSub,
              { color: mutedSub, fontVariant: ['tabular-nums'], marginTop: 5 },
            ]}
          >
            {`${playlistHymns.length} ${playlistHymns.length === 1 ? t.songCount_one : t.songCount_other} · ${withAudioText}`}
          </Text>

          {/* Signature Apple Music 3-Button Cluster: [Shuffle]  [▶ Play]  [+ Add Hymns] */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              marginTop: 18,
              width: '100%',
            }}
          >
            <GlassSurface
              isInteractive
              glassEffectStyle="regular"
              intensity={62}
              style={[
                { width: 48, height: 48, borderRadius: 24 },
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
                onPress={() => handlePlayPlaylist(true)}
                style={({ pressed }) => [
                  { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <AppMenuIcon ios="shuffle" android="shuffle" size={19} weight="semibold" color={primaryInk} />
              </Pressable>
            </GlassSurface>

            <TactilePressable
              onPress={() =>
                playlistHymns.length > 0 ? handlePlayPlaylist(false) : openAddHymnsSheet()
              }
              style={{
                flex: 1,
                maxWidth: 196,
                height: 48,
                borderRadius: 24,
                backgroundColor: playPillBg,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                paddingHorizontal: 20,
              }}
              accessibilityLabel={playlistHymns.length > 0 ? t.favoritesPlay : t.playlistAddHymns}
            >
              <AppMenuIcon
                ios={playlistHymns.length > 0 ? 'play.fill' : 'plus'}
                android={playlistHymns.length > 0 ? 'play-arrow' : 'add'}
                size={18}
                weight="semibold"
                color={playPillInk}
              />
              <Text style={{ ...fonts.sansSemiBold, fontSize: 16.5, color: playPillInk }}>
                {playlistHymns.length > 0 ? t.favoritesPlay : t.playlistAddHymns}
              </Text>
            </TactilePressable>

            <GlassSurface
              isInteractive
              glassEffectStyle="regular"
              intensity={62}
              style={[
                { width: 48, height: 48, borderRadius: 24 },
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
                accessibilityLabel={t.playlistAddHymns}
                onPress={openAddHymnsSheet}
                style={({ pressed }) => [
                  { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <AppMenuIcon ios="plus" android="add" size={20} weight="semibold" color={primaryInk} />
              </Pressable>
            </GlassSurface>
          </View>
        </View>

        {/* ── Sort & Reorder Header when playlist has multiple hymns ── */}
        {playlistHymns.length > 1 ? (
          <View style={[styles.sortRow, { paddingHorizontal: 20, marginBottom: 6, gap: 8 }]}>
            <Text style={[styles.sortCountLabel, { color: mutedSub }]}>
              {playlistHymns.length} {t.songCount_other}
            </Text>
            <View style={styles.sortActionsRow}>
              <GlassSurface
                isInteractive
                glassEffectStyle="regular"
                intensity={56}
                style={[
                  styles.reorderPill,
                  !IS_IOS && {
                    backgroundColor: subtlePillBg,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: cardBorder,
                    overflow: 'hidden',
                  },
                ]}
              >
                <Pressable
                  onPress={openReorderSheet}
                  accessibilityRole="button"
                  accessibilityLabel={t.playlistReorderAction}
                  style={({ pressed }) => [styles.reorderPillHit, pressed && { opacity: 0.7 }]}
                >
                  <AppMenuIcon
                    ios="line.3.horizontal"
                    android="drag-handle"
                    size={13}
                    containerSize={16}
                    weight="semibold"
                    color={accentColor}
                  />
                  <Text style={[styles.reorderPillText, { color: accentColor }]}>
                    {t.playlistReorderAction}
                  </Text>
                </Pressable>
              </GlassSurface>
              <ListSortMenu
                pill
                value={playlistSort}
                onChange={setPlaylistSort}
                options={playlistSortOptions}
                menuTitle={t.sortMenuTitle}
              />
            </View>
          </View>
        ) : null}

        {/* ── Open Borderless Apple Music Tracklist ── */}
        {playlistHymns.length === 0 ? (
          <View style={[styles.emptyState, { paddingHorizontal: 28 }]}>
            <Text style={[styles.emptyText, { color: mutedSub }]}>
              {t.playlistEmpty}
            </Text>
          </View>
        ) : (
          <View>
            <View style={{ height: StyleSheet.hairlineWidth, marginLeft: 20, backgroundColor: hairline }} />
            {playlistHymns.map((hymn: any, index: number) => {
              const idStr = String(hymn.id);
              const isCurrent = currentHymnId === idStr;
              const canPlay = hasHymnAudio(idStr);
              const cleanCat = hymn.categories
                ? toCleanCat(translateCategories(hymn.categories, language))
                : '';

              const isSelected = selectionMode && selectedSet.has(idStr);
              const selectingSubText = cleanCat ? `${hymn.number} · ${cleanCat}` : String(hymn.number);

              return (
                <View key={idStr}>
                  {index > 0 ? (
                    <View
                      style={{
                        height: StyleSheet.hairlineWidth,
                        marginLeft: 58,
                        backgroundColor: hairline,
                      }}
                    />
                  ) : null}
                  {selectionMode ? (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={`${hymn.number} ${hymn.title}`}
                      onPress={() => toggleSelectHymn(idStr)}
                      style={({ pressed }) => [
                        styles.trackRowSelect,
                        isSelected && { backgroundColor: selectedRowBg },
                        pressed && { opacity: 0.78 },
                      ]}
                    >
                      <View style={{ width: 44, height: 54, alignItems: 'center', justifyContent: 'center' }}>
                        <PlaylistCheckCircle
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
                      <View style={{ flex: 1, paddingVertical: 10, gap: 2 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            ...(isSelected || isCurrent ? fonts.sansSemiBold : fonts.sansMedium),
                            fontSize: 16,
                            letterSpacing: -0.2,
                            color: isSelected ? primaryInk : isCurrent ? accentColor : primaryInk,
                          }}
                        >
                          {hymn.title}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{
                            ...fonts.sansRegular,
                            fontSize: 12.5,
                            color: mutedSub,
                            fontVariant: ['tabular-nums'],
                          }}
                        >
                          {selectingSubText}
                        </Text>
                      </View>
                    </Pressable>
                  ) : (
                    <SwipeToDeleteRow
                      rowBackgroundColor={canvasBg}
                      accessibilityDeleteLabel={t.favoritesRemoveFromPlaylist}
                      deleteShortLabel={t.swipeRemove}
                      leadingAction={
                        canPlay
                          ? {
                              label: t.favoritesPlay,
                              iosIcon: 'play.fill',
                              androidIcon: 'play-arrow',
                              color: isDarkMode ? '#2B7A54' : '#247A4F',
                              onPress: () => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                openPlayer(idStr, sortedPlaylistIds, { label: playlist.name, shuffle: false });
                              },
                            }
                          : undefined
                      }
                      onDelete={() => handleRemoveHymn(idStr, hymn.title)}
                    >
                      <View
                        style={[
                          {
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingLeft: 14,
                            paddingRight: 10,
                            minHeight: 58,
                          },
                          isCurrent && {
                            backgroundColor: isDarkMode
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(110,22,25,0.06)',
                          },
                        ]}
                      >
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={canPlay ? t.favoritesPlayNow : String(hymn.number)}
                          delayLongPress={260}
                          onLongPress={() => enterSelectionWith(idStr)}
                          onPress={() => {
                            if (canPlay) {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                              openPlayer(idStr, sortedPlaylistIds, { label: playlist.name, shuffle: false });
                            } else {
                              Haptics.selectionAsync();
                              router.push({ pathname: '/hymn/[id]', params: { id: idStr, playlistId: playlist.id } });
                            }
                          }}
                          style={({ pressed }) => [
                            { width: 44, height: 54, alignItems: 'center', justifyContent: 'center' },
                            pressed && { opacity: 0.6 },
                          ]}
                        >
                          {isCurrent ? (
                            <AnimatedEqualizer playing={isPlaying} color={accentColor} size={16} />
                          ) : (
                            <Text
                              style={{
                                ...fonts.sansMedium,
                                fontSize: 15,
                                color: mutedSub,
                                fontVariant: ['tabular-nums'],
                              }}
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.75}
                            >
                              {hymn.number}
                            </Text>
                          )}
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${hymn.number} ${hymn.title}`}
                          delayLongPress={260}
                          onLongPress={() => enterSelectionWith(idStr)}
                          onPress={() => {
                            Haptics.selectionAsync();
                            router.push({ pathname: '/hymn/[id]', params: { id: idStr, playlistId: playlist.id } });
                          }}
                          style={({ pressed }) => [
                            { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingRight: 6 },
                            pressed && { opacity: 0.72 },
                          ]}
                        >
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text
                              numberOfLines={1}
                              style={{
                                ...(isCurrent ? fonts.sansSemiBold : fonts.sansMedium),
                                fontSize: 16,
                                letterSpacing: -0.2,
                                color: isCurrent ? accentColor : primaryInk,
                              }}
                            >
                              {hymn.title}
                            </Text>
                            {cleanCat ? (
                              <Text
                                numberOfLines={1}
                                style={{ ...fonts.sansRegular, fontSize: 12.5, color: mutedSub }}
                              >
                                {cleanCat}
                              </Text>
                            ) : null}
                          </View>
                        </Pressable>

                        <TrackEllipsisMenu
                          hymnId={idStr}
                          hymnNumber={hymn.number}
                          hymnTitle={hymn.title}
                          canPlay={canPlay}
                          removeLabel={t.favoritesRemoveFromPlaylist}
                          removeIcon="minus.circle"
                          iconColor={mutedSub}
                          onPlay={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            openPlayer(idStr, sortedPlaylistIds, { label: playlist.name, shuffle: false });
                          }}
                          onOpenLyrics={() =>
                            router.push({ pathname: '/hymn/[id]', params: { id: idStr, playlistId: playlist.id } })
                          }
                          onRemove={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                            handleRemoveHymn(idStr, hymn.title);
                          }}
                        />
                      </View>
                    </SwipeToDeleteRow>
                  )}
                </View>
              );
            })}
            <View style={{ height: StyleSheet.hairlineWidth, marginLeft: 20, backgroundColor: hairline }} />
          </View>
        )}

        <View style={{ height: bottomClearance }} />
      </Reanimated.ScrollView>

      {/* ── Native iOS 26 Liquid Glass Split Selection Toolbar ── */}
      {selectionMode ? (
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

                {otherPlaylists.length > 0 ? (
                  <>
                    <View style={[styles.selectionGlassDivider, { backgroundColor: hairline }]} />
                    {selectedCount > 0 ? (
                      swiftUI?.ui.Menu ? (() => {
                        const {
                          Button: SwiftButton,
                          Host,
                          HStack: SwiftHStack,
                          Image: SwiftImage,
                          Menu: SwiftMenu,
                          Text: SwiftText,
                        } = swiftUI.ui;
                        const { font, foregroundStyle, frame, lineLimit } = swiftUI.modifiers;
                        return (
                          <Host
                            style={styles.selectionGlassActionWrap}
                            colorScheme={isDarkMode ? 'dark' : 'light'}
                            seedColor={theme.primary}
                          >
                            <SwiftMenu
                              label={
                                <SwiftHStack
                                  alignment="center"
                                  spacing={6}
                                  modifiers={[frame({ maxWidth: 999, minHeight: 52, maxHeight: 52 })]}
                                >
                                  <SwiftImage
                                    systemName="music.note.list"
                                    size={15}
                                    modifiers={[
                                      foregroundStyle({ type: 'color', color: primaryInk }),
                                    ]}
                                  />
                                  <SwiftText
                                    modifiers={[
                                      font({ size: 14.5, weight: 'semibold' }),
                                      foregroundStyle({ type: 'color', color: primaryInk }),
                                      lineLimit(1),
                                    ]}
                                  >
                                    {t.favoritesBulkAddToPlaylist}
                                  </SwiftText>
                                </SwiftHStack>
                              }
                            >
                              {otherPlaylists.map((pl) => (
                                <SwiftButton
                                  key={pl.id}
                                  label={`${pl.name} (${pl.hymnIds.length})`}
                                  systemImage="music.note.list"
                                  onPress={() => handleBulkCopyToPlaylist(pl.id)}
                                />
                              ))}
                            </SwiftMenu>
                          </Host>
                        );
                      })() : (
                        <MenuView
                          themeVariant={isDarkMode ? 'dark' : 'light'}
                          shouldOpenOnLongPress={false}
                          title={t.favoritesBulkAddToPlaylist}
                          actions={otherPlaylists.map((pl) => ({
                            id: pl.id,
                            title: pl.name,
                            subtitle: `${pl.hymnIds.length} ${
                              pl.hymnIds.length === 1 ? t.songCount_one : t.songCount_other
                            }`,
                            image: IS_IOS ? 'music.note.list' : undefined,
                            imageColor: IS_IOS ? (isDarkMode ? '#FFFFFF' : theme.primary) : undefined,
                          }))}
                          onPressAction={({ nativeEvent }) => {
                            handleBulkCopyToPlaylist(nativeEvent.event);
                          }}
                          style={styles.selectionGlassActionWrap}
                        >
                          <View style={styles.selectionGlassAction}>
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
                      )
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
                onPress={handleBulkRemoveFromPlaylist}
                accessibilityRole="button"
                accessibilityLabel={t.delete}
                style={({ pressed }) => [
                  styles.selectionTrashOrbHit,
                  selectedCount === 0 && { opacity: 0.32 },
                  pressed && selectedCount > 0 && { opacity: 0.65 },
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

      {/* ── Native Drag-to-Reorder Modal ── */}
      <ReorderPlaylistModal
        visible={reorderOpen}
        items={reorderItems}
        playlistName={playlist.name}
        onClose={() => setReorderOpen(false)}
        onSave={handleSaveReorder}
      />

      {/* ── Create Playlist from Selected Hymns ── */}
      <CreatePlaylistModal
        visible={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setPendingPlaylistIds(null);
        }}
        onCreate={handleCreatePlaylist}
        subtitle={
          pendingPlaylistIds && pendingPlaylistIds.length > 0
            ? `${pendingPlaylistIds.length} ${
                pendingPlaylistIds.length === 1 ? t.songCount_one : t.songCount_other
              }`
            : undefined
        }
      />

      {/* ── Native Apple PageSheet Add Hymns Picker with Live Confirmation ── */}
      <AddHymnsPickerModal
        visible={addHymnsOpen}
        onClose={closeAddHymnsSheet}
        title={t.playlistAddHymns}
        subtitle={playlist.name}
        selectedIds={playlistIdSet}
        onToggleHymn={(hId, currentlyIncluded) => {
          if (currentlyIncluded) removeHymnFromPlaylist(playlist.id, hId);
          else addHymnToPlaylist(playlist.id, hId);
        }}
      />

      {/* ── Unified Apple Music Edit Playlist Sheet (On-Device Cover + Title) ── */}
      <CreatePlaylistModal
        visible={editOpen}
        mode="edit"
        initialName={playlist.name}
        initialCoverUri={playlist.coverUri && !coverFailed ? playlist.coverUri : undefined}
        onClose={() => setEditOpen(false)}
        onSave={handleSaveEdit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 15,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  circleGlass: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  circleGlassInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingHeaderTitle: {
    flex: 1,
    ...fonts.sansBold,
    fontSize: 16,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  scroll: {
    paddingHorizontal: 20,
    flexGrow: 1,
  },
  tabletContent: {
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 22,
  },
  heroArtworkOuter: {
    marginBottom: 18,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  heroArtworkTarget: {
    width: 176,
    height: 176,
    borderRadius: 22,
    overflow: 'hidden',
  },
  heroArtworkFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroArtwork: {
    width: 176,
    height: 176,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
  heroTitle: {
    ...fonts.bold,
    fontSize: 28,
    textAlign: 'center',
    marginBottom: 4,
  },
  heroSub: {
    ...fonts.sansRegular,
    fontSize: 14.5,
  },
  playShuffleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  heroActionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroActionGlass: {
    flex: 1,
    height: 48,
    borderRadius: 999,
  },
  heroActionGlassInner: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroActionText: {
    ...fonts.sansSemiBold,
    fontSize: 16,
  },
  addHymnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 16,
  },
  heroArtworkImg: {
    width: '100%',
    height: '100%',
  },
  addHymnsIconBox: {
    width: 42,
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addHymnsText: {
    flex: 1,
    ...fonts.sansSemiBold,
    fontSize: 16,
  },
  listCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 68,
  },
  hymnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  numBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numBadgeText: {
    ...fonts.bold,
    fontSize: 16,
  },
  rowTitle: {
    ...fonts.regularItalic,
    fontSize: 17.5,
    lineHeight: 22,
  },
  rowSub: {
    ...fonts.sansRegular,
    fontSize: 11.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  quickPlayBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: {
    width: 30,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  emptyText: {
    ...fonts.sansRegular,
    fontSize: 15,
    textAlign: 'center',
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sortCountLabel: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  modalBackdropWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  pickerSheetOuter: {
    width: '100%',
  },
  grabberHitZone: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 8,
  },
  pickerSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    ...fonts.sansRegular,
    fontSize: 15,
    paddingVertical: 6,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerNum: {
    ...fonts.bold,
    fontSize: 15.5,
    width: 44,
    textAlign: 'center',
  },
  pickerTitle: {
    flex: 1,
    ...fonts.regularItalic,
    fontSize: 16.5,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  shareSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  shareSheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  shareSheetTitle: {
    ...fonts.bold,
    fontSize: 21,
  },
  shareSheetSub: {
    ...fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 19,
  },
  closeGlass: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    marginBottom: 10,
  },
  emptyFriendsBox: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 10,
  },
  emptyFriendsText: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    textAlign: 'center',
    maxWidth: 260,
  },
  friendsCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  friendAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reorderPill: {
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
  },
  reorderPillHit: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
  },
  reorderPillText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: -0.1,
  },
  trackRowSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 18,
    minHeight: 58,
  },
  selectCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.75,
    alignItems: 'center',
    justifyContent: 'center',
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
});
