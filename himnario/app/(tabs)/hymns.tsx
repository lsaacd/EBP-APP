/**
 * HymnListScreen component — Provides a searchable and filterable list of all hymns.
 *
 * Responsibility:
 * - Displays the full collection of hymns, choruses, and alphabetical index.
 * - Implements the smart search engine (typo-tolerant, accent-insensitive, number/prefix-aware, lyric snippets, highlighted matches).
 * - Provides category chips (Todos, Adoración, Alabanza, etc.).
 * - Shows saved-offline and audio availability indicators on list rows.
 * - Implements a Liquid Glass / Material 3 A–Z fast scroller (with a Himnos / Coritos switch in Índice) and hymn number scroller.
 * - Supports Instagram-style horizontal tab swiping via TabSwipeWrapper.
 *
 * @returns {React.JSX.Element} The rendered Hymn List screen.
 */
import React, {
  forwardRef,
  startTransition,
  useImperativeHandle,
  useState,
  useMemo,
  useRef,
  useCallback,
  useEffect,
  useSyncExternalStore,
} from 'react';
import {
  View,
  FlatList,
  useWindowDimensions,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  PanResponder,
  LayoutChangeEvent,
  Keyboard,
  Pressable,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Reanimated, {
  Extrapolation,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../../theme/ThemeContext';
import { useLanguage, translateCategory, translateCategories } from '../../context/LanguageContext';
import { hymnsData, estribillosData } from '../../data/alabanzasPaginas';
import { getLocalizedHymns } from '../../data/alabanzasEnglish';
import { fonts } from '../../theme/theme';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../utils/haptics';
import { showUndoToast } from '../../utils/toast';
import { useFavorites } from '../../context/FavoritesContext';
import { usePlaylists } from '../../context/PlaylistsContext';
import { useNowPlaying } from '../../context/NowPlayingContext';
import {
  NativeHymnList,
  isNativeHymnListAvailable,
  type NativeHymnListHandle,
  type NativeHymnListItem,
  type NativeHymnListMenuLabels,
  type NativeHymnListPlaylist,
  type NativeHymnMenuActionPayload,
} from '../../modules/native-hymn-list';
import { useHymnFilter } from '../../context/HymnFilterContext';
import { TOP_HYMNS_FILTER, rankByLikes, useTopHymns } from '../../utils/topHymns';
import { hasHymnAudio } from '../../data/audioRegistry';
import { offlineAudio } from '../../audio/offline-audio';
import AppMenuIcon from '../../components/AppMenuIcon';
import GlassSurface from '../../components/GlassSurface';
import TabSwipeWrapper from '../../components/TabSwipeWrapper';
import HymnRowLink from '../../components/HymnRowLink';
import HymnSearchOverlay, {
  HymnSearchBar,
  type HymnSearchBarHandle,
} from '../../components/HymnSearchOverlay';
import ListSortMenu, { type ListSortOption } from '../../components/ListSortMenu';
import { ANDROID_BOTTOM_BAR_HEIGHT } from '../../components/androidBottomLayout';
import {
  create as createSearchEngine,
  findDidYouMean,
  normalize as normalizeSearch,
  type SearchableHymn,
  type SearchResult,
} from '../../utils/search-engine';
import { getHymnScrollerLabel } from '../../utils/hymnScrollerLabel';
import {
  HYMN_LIST_HEADER_HEIGHT,
  SCRUB_JUMP_THROTTLE_MS,
  computeHymnRowHeight,
  computeScrollProgress,
  computeScrubTarget,
  getHymnListItemLayout,
} from '../../utils/hymnListLayout';
import {
  RECENT_SEARCHES_STORAGE_KEY,
  parseStoredRecentSearches,
  recordRecentHymnEntry,
  recordRecentQueryEntry,
  removeRecentSearchEntry,
  type RecentSearchEntry,
} from '../../utils/recentSearches';

const ALPHABET = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
const INDICE_PILL_BAR_HEIGHT = 52;
const SYSTEM_FONT = Platform.OS === 'ios' ? undefined : 'sans-serif';

const HymnListRow = React.memo(function HymnListRow({
  hymn,
  rowContainerStyle,
  rowLinkStyle,
  language,
  primaryColor,
  onSurfaceColor,
  onSurfaceVariantColor,
  dividerColor,
}: {
  hymn: any;
  rowContainerStyle: { height: number };
  rowLinkStyle: readonly [any, { height: number }];
  language: 'es' | 'en';
  primaryColor: string;
  onSurfaceColor: string;
  onSurfaceVariantColor: string;
  dividerColor: string;
}) {
  return (
    <View style={rowContainerStyle}>
      <HymnRowLink
        hymn={hymn}
        href={`/hymn/${hymn.id}`}
        style={rowLinkStyle}
        activeOpacity={0.8}
      >
        <Text
          style={[styles.listNum, { color: primaryColor }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {hymn.number}
        </Text>
        <View style={styles.listTextCol}>
          <Text
            style={[styles.listTitle, { color: onSurfaceColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.81}
            ellipsizeMode="tail"
          >
            {hymn.title}
          </Text>
          <Text
            style={[styles.listTags, { color: onSurfaceVariantColor, opacity: 0.7 }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {translateCategories(hymn.categories, language)}
          </Text>
        </View>
      </HymnRowLink>
      <View style={[styles.divider, { backgroundColor: dividerColor }]} />
    </View>
  );
});

interface ScrubberPositionPillHandle {
  setLabel: (next: string) => void;
}

const ScrubberPositionPill = React.memo(
  forwardRef<
    ScrubberPositionPillHandle,
    {
      initialLabel: string;
      isDarkMode: boolean;
      primaryColor: string;
      androidBg: string;
    }
  >(function ScrubberPositionPill(
    { initialLabel, isDarkMode, primaryColor, androidBg },
    ref,
  ) {
    const [label, setLabelState] = useState(initialLabel);
    const labelRef = useRef(initialLabel);

    useEffect(() => {
      labelRef.current = initialLabel;
      setLabelState(initialLabel);
    }, [initialLabel]);

    useImperativeHandle(
      ref,
      () => ({
        setLabel: (next: string) => {
          if (next !== labelRef.current) {
            labelRef.current = next;
            setLabelState(next);
          }
        },
      }),
      [],
    );

    if (Platform.OS === 'ios') {
      return (
        <GlassSurface
          isInteractive
          glassEffectStyle="regular"
          intensity={55}
          style={styles.sliderPositionGlassPill}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[
              styles.sliderPositionPillText,
              { color: isDarkMode ? '#ffffff' : '#6e1619' },
            ]}
          >
            {label}
          </Text>
        </GlassSurface>
      );
    }

    return (
      <View style={[styles.sliderPositionAndroidPill, { backgroundColor: androidBg }]}>
        <Text style={[styles.sliderPositionPillText, { color: primaryColor }]}>
          {label}
        </Text>
      </View>
    );
  }),
);

const IndiceHymnRow = React.memo(function IndiceHymnRow({
  hymn,
  rowHeight,
  showChorusPrefix,
  textColor,
  dotColor,
}: {
  hymn: any;
  rowHeight: number;
  showChorusPrefix?: boolean;
  textColor: string;
  dotColor: string;
}) {
  const numberLabel =
    showChorusPrefix && String(hymn.id).startsWith('E')
      ? `E${hymn.number}`
      : hymn.number;
  return (
    <View style={styles.indiceRowOuter}>
      <HymnRowLink
        hymn={hymn}
        href={`/hymn/${hymn.id}`}
        style={[styles.indiceItemRow, { height: rowHeight }]}
        activeOpacity={0.7}
      >
        <Text
          style={[styles.indiceItemTitle, { color: textColor }]}
          numberOfLines={1}
        >
          {hymn.title}
        </Text>
        <View
          style={[
            styles.indiceDotsWrapper,
            {
              borderBottomWidth: 1,
              borderStyle: 'dotted',
              borderColor: dotColor,
            },
          ]}
        />
        <Text style={[styles.indiceItemNumber, { color: textColor }]}>
          {numberLabel}
        </Text>
      </HymnRowLink>
    </View>
  );
});

const himnosSearchEngineEs = createSearchEngine(hymnsData as any[]);
const estribillosSearchEngineEs = createSearchEngine(estribillosData as any[]);

function mergeBilingualHits<T extends SearchableHymn>(
  primaryHits: SearchResult<T>[],
  secondaryHits: SearchResult<T>[],
  localizedById: Map<string, T>,
): SearchResult<T>[] {
  if (secondaryHits.length === 0) return primaryHits;
  const seen = new Set(primaryHits.map((r) => String(r.hymn.id)));
  const merged = [...primaryHits];
  for (const hit of secondaryHits) {
    const id = String(hit.hymn.id);
    if (!seen.has(id)) {
      seen.add(id);
      const localized = localizedById.get(id) ?? hit.hymn;
      merged.push({ ...hit, hymn: localized });
    }
  }
  return merged;
}

export default function HymnListScreen() {
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const { theme, isDarkMode } = useTheme();
  const { t, language, hymnLanguage } = useLanguage();
  const englishHymnsData = useMemo(
    () => getLocalizedHymns(hymnsData as any[], 'en'),
    [],
  );
  const englishEstribillosData = useMemo(
    () => getLocalizedHymns(estribillosData as any[], 'en'),
    [],
  );
  const localizedHymnsData = hymnLanguage === 'en' ? englishHymnsData : (hymnsData as any[]);
  const localizedEstribillosData =
    hymnLanguage === 'en' ? englishEstribillosData : (estribillosData as any[]);

  const localizedHymnsById = useMemo(
    () => new Map(localizedHymnsData.map((h: any) => [String(h.id), h])),
    [localizedHymnsData],
  );
  const localizedEstribillosById = useMemo(
    () => new Map(localizedEstribillosData.map((h: any) => [String(h.id), h])),
    [localizedEstribillosData],
  );

  const himnosSearchEngineEn = useMemo(
    () => createSearchEngine(englishHymnsData),
    [englishHymnsData],
  );
  const estribillosSearchEngineEn = useMemo(
    () => createSearchEngine(englishEstribillosData),
    [englishEstribillosData],
  );
  const insets = useSafeAreaInsets();
  const ipadTopOffset = Platform.OS === 'ios' && Boolean((Platform as any).isPad) ? 50 : 0;
  const { searchFilter, setSearchFilter, activeSubTab, setActiveSubTab } =
    useHymnFilter();
  const [search, setSearch] = useState('');
  const offline = useSyncExternalStore(offlineAudio.subscribe, offlineAudio.getSnapshot);

  const params = useLocalSearchParams<{ tab?: string; t?: string; focusSearch?: string }>();

  const [draggingLetter, setDraggingLetter] = useState<string | null>(null);
  const [currentIndiceLetter, setCurrentIndiceLetter] = useState<string>('A');
  const currentIndiceLetterRef = useRef<string>('A');
  const [indiceSection, setIndiceSection] = useState<'todos' | 'himnos' | 'estribillos' | 'coritos'>('todos');
  const [indiceBodyHeight, setIndiceBodyHeight] = useState(0);
  const [hymnSort, setHymnSort] = useState<'number' | 'az' | 'audio'>('number');

  const hymnSortOptions = useMemo<readonly ListSortOption<'number' | 'az' | 'audio'>[]>(
    () => [
      { value: 'number', label: t.sortByNumber, shortLabel: t.sortByNumberShort, iosIcon: 'number' },
      { value: 'az', label: t.sortByAZ, shortLabel: t.sortByAZShort, iosIcon: 'textformat.abc' },
      { value: 'audio', label: t.sortAudioFirst, shortLabel: t.sortAudioFirstShort, iosIcon: 'speaker.wave.2' },
    ],
    [t.sortAudioFirst, t.sortAudioFirstShort, t.sortByAZ, t.sortByAZShort, t.sortByNumber, t.sortByNumberShort],
  );

  const bubbleOpacity = useSharedValue(0);
  const indiceScrollY = useSharedValue(0);
  const hymnsHeaderScrollY = useSharedValue(0);
  const bubbleFadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flatListRef = useRef<any>(null);
  const nativeListRef = useRef<NativeHymnListHandle | null>(null);
  const nativeIndiceListRef = useRef<NativeHymnListHandle | null>(null);
  const indiceListRef = useRef<any>(null);
  const useNativeIosList = Platform.OS === 'ios' && isNativeHymnListAvailable();
  const { favoriteIds, isFavorite, addFavorite, removeFavorite } = useFavorites();
  const { playlists, addHymnToPlaylist, removeHymnFromPlaylist } = usePlaylists();
  const searchBarRef = useRef<HymnSearchBarHandle>(null);
  const chipsScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const indiceChipsScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const indiceChipLayoutsRef = useRef<Record<string, { x: number; width: number }>>({});
  const indiceChipsViewportWidthRef = useRef(0);
  const sliderTrackRef = useRef<React.ComponentRef<typeof View>>(null);
  const sidebarTrackRef = useRef<React.ComponentRef<typeof View>>(null);
  const { currentHymnId, miniPlayerHeight, showFullPlayer, openPlayer } = useNowPlaying();
  const [isFocused, setIsFocused] = useState(false);
  const [recentEntries, setRecentEntries] = useState<RecentSearchEntry[]>([]);
  const blurAnim = useSharedValue(0);
  const bubbleAnimStyle = useAnimatedStyle(() => ({ opacity: bubbleOpacity.value }));
  const indicePillBarAnimStyle = useAnimatedStyle(() => {
    const y = Math.max(0, indiceScrollY.value);
    return {
      transform: [{ translateY: -Math.min(y, INDICE_PILL_BAR_HEIGHT) }],
      opacity: interpolate(y, [0, 38], [1, 0], Extrapolation.CLAMP),
    };
  });
  const hymnsFloatingHeaderStyle = useAnimatedStyle(() => {
    const y = Math.max(0, hymnsHeaderScrollY.value);
    return {
      transform: [{ translateY: -Math.min(y, HYMN_LIST_HEADER_HEIGHT) }],
      opacity: interpolate(y, [0, 42], [1, 0], Extrapolation.CLAMP),
    };
  });
  const blurOverlayAnimStyle = useAnimatedStyle(() => ({ opacity: blurAnim.value }));
  const isTopFilter = searchFilter === TOP_HYMNS_FILTER;
  const { likes: topLikes, loading: topLoading } = useTopHymns(isTopFilter);
  const isSearchActive =
    isFocused ||
    search.length > 0 ||
    (searchFilter !== 'Todos' && searchFilter !== 'All');
  const [overlayMounted, setOverlayMounted] = useState(isSearchActive);

  useEffect(() => {
    void AsyncStorage.getItem(RECENT_SEARCHES_STORAGE_KEY)
      .then((raw) => {
        const parsed = parseStoredRecentSearches(raw);
        if (parsed.length > 0) setRecentEntries(parsed);
      })
      .catch(() => {});
  }, []);

  const recordRecentHymn = useCallback(
    (hymn: { id: string | number; number: string | number; title: string }) => {
      setRecentEntries((prev) => {
        const next = recordRecentHymnEntry(prev, hymn);
        void AsyncStorage.setItem(
          RECENT_SEARCHES_STORAGE_KEY,
          JSON.stringify(next),
        ).catch(() => {});
        return next;
      });
    },
    [],
  );

  const recordRecentQuery = useCallback((rawQuery: string) => {
    const clean = rawQuery.trim();
    if (!clean) return;
    setRecentEntries((prev) => {
      const next = recordRecentQueryEntry(prev, clean);
      void AsyncStorage.setItem(
        RECENT_SEARCHES_STORAGE_KEY,
        JSON.stringify(next),
      ).catch(() => {});
      return next;
    });
  }, []);

  const removeRecentSearch = useCallback((keyToRemove: string) => {
    setRecentEntries((prev) => {
      const next = removeRecentSearchEntry(prev, keyToRemove);
      void AsyncStorage.setItem(
        RECENT_SEARCHES_STORAGE_KEY,
        JSON.stringify(next),
      ).catch(() => {});
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    Haptics.haptic.selection();
    setRecentEntries([]);
    void AsyncStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY).catch(() => {});
  }, []);

  useEffect(() => {
    if (params?.tab === 'himnos') {
      setActiveSubTab('himnos');
    }
  }, [params?.tab, params?.t, setActiveSubTab]);

  useEffect(() => {
    if (params?.focusSearch === '1') {
      const timer = setTimeout(() => {
        searchBarRef.current?.focus();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [params?.focusSearch, params?.t]);

  useEffect(() => {
    blurAnim.set(
      withTiming(
        isSearchActive ? 1 : 0,
        { duration: isSearchActive ? 200 : 180 },
        (finished) => {
          if (finished && !isSearchActive) {
            runOnJS(setOverlayMounted)(false);
          }
        },
      ),
    );
  }, [blurAnim, isSearchActive]);

  const contentHeight = useRef(0);
  const scrollViewHeight = useRef(0);

  // Dynamically derive filter chips based on active tab
  const currentFilters = useMemo(() => {
    const dataSource = activeSubTab === 'estribillos' ? estribillosData : hymnsData;
    const tags = new Set<string>();
    dataSource.forEach((h) => {
      if (h.categories) {
        h.categories
          .split('•')
          .map((tag: string) => tag.trim())
          .filter(Boolean)
          .forEach((tag: string) => {
            tags.add(tag);
          });
      }
    });
    const sorted = Array.from(tags).sort((a, b) => {
      const labelA = translateCategory(a, language);
      const labelB = translateCategory(b, language);
      return labelA.localeCompare(labelB);
    });
    const allLabel = t.filterAll;

    if (searchFilter !== 'Todos' && searchFilter !== 'All' && sorted.includes(searchFilter)) {
      const filteredSorted = sorted.filter((tag) => tag !== searchFilter);
      return [allLabel, TOP_HYMNS_FILTER, searchFilter, ...filteredSorted];
    }

    return [allLabel, TOP_HYMNS_FILTER, ...sorted];
  }, [t, activeSubTab, language, searchFilter]);

  // ── Zero-rerender Reanimated vertical fast-scrubber state ─────────────
  const hymnRowHeight = useMemo(() => computeHymnRowHeight(fontScale), [fontScale]);
  const listHeaderHeightRef = useRef(HYMN_LIST_HEADER_HEIGHT);
  const scrollFractionSV = useSharedValue(0);
  const sliderTrackHeightSV = useSharedValue(0);
  const sliderOpacitySV = useSharedValue(0.35);
  const sliderTrackHeightRef = useRef(0);
  const sliderTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDragging = useRef(false);
  const sliderTrackY = useRef(0);
  const scrollerPillRef = useRef<ScrubberPositionPillHandle | null>(null);
  const lastReportedIndexRef = useRef(0);

  const filtered = useMemo(() => {
    const base = activeSubTab === 'estribillos' ? localizedEstribillosData : localizedHymnsData;
    if (hymnSort === 'az') {
      return [...base].sort((a, b) =>
        normalizeSearch(a.title).localeCompare(normalizeSearch(b.title))
      );
    }
    if (hymnSort === 'audio') {
      return base
        .filter((h) => hasHymnAudio(String(h.id)))
        .sort((a, b) => Number(a.number) - Number(b.number));
    }
    return base;
  }, [activeSubTab, localizedEstribillosData, localizedHymnsData, hymnSort]);

  const filteredRef = useRef(filtered);
  filteredRef.current = filtered;
  const hymnSortRef = useRef(hymnSort);
  hymnSortRef.current = hymnSort;
  const hymnRowHeightRef = useRef(hymnRowHeight);
  hymnRowHeightRef.current = hymnRowHeight;

  const updatePillForIndex = useCallback((nextIndex: number) => {
    if (nextIndex === lastReportedIndexRef.current) return;
    lastReportedIndexRef.current = nextIndex;
    const label = getHymnScrollerLabel(
      filteredRef.current,
      nextIndex,
      hymnSortRef.current,
    );
    scrollerPillRef.current?.setLabel(label);
  }, []);

  const revealSliderBriefly = useCallback(() => {
    sliderOpacitySV.value = withTiming(1, { duration: 120 });
    if (sliderTimeout.current) clearTimeout(sliderTimeout.current);
    if (!isDragging.current) {
      sliderTimeout.current = setTimeout(() => {
        sliderOpacitySV.value = withTiming(0.35, { duration: 240 });
      }, 2000);
    }
  }, [sliderOpacitySV]);

  const handleScroll = useCallback(
    (event: any) => {
      if (!isDragging.current) {
        const currentOffset = event.nativeEvent.contentOffset.y;
        const { fraction, index } = computeScrollProgress({
          offsetY: currentOffset,
          itemCount: filteredRef.current.length,
          rowHeight: hymnRowHeightRef.current,
          headerHeight: listHeaderHeightRef.current,
          viewportHeight: scrollViewHeight.current,
          measuredContentHeight: contentHeight.current,
        });
        scrollFractionSV.value = fraction;
        updatePillForIndex(index);
      }
      revealSliderBriefly();
    },
    [revealSliderBriefly, scrollFractionSV, updatePillForIndex],
  );

  const scrubThrottleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastScrubJumpAt = useRef(0);
  const latestScrubFraction = useRef(0);

  const commitScrubJump = useCallback(() => {
    if (scrubThrottleTimer.current) {
      clearTimeout(scrubThrottleTimer.current);
      scrubThrottleTimer.current = null;
    }
    lastScrubJumpAt.current = Date.now();
    const target = computeScrubTarget({
      fraction: latestScrubFraction.current,
      itemCount: filteredRef.current.length,
      rowHeight: hymnRowHeightRef.current,
      headerHeight: listHeaderHeightRef.current,
      viewportHeight: scrollViewHeight.current,
      measuredContentHeight: contentHeight.current,
    });
    updatePillForIndex(target.index);
    flatListRef.current?.scrollToOffset({ offset: target.offset, animated: false });
  }, [updatePillForIndex]);

  const queueScrub = useCallback(
    (pageY: number) => {
      const trackH = sliderTrackHeightRef.current;
      if (trackH <= 0) return;
      const fraction = Math.min(1, Math.max(0, (pageY - sliderTrackY.current) / trackH));
      latestScrubFraction.current = fraction;
      // UI-thread 120Hz thumb & live label update (zero HymnsScreen re-renders)
      scrollFractionSV.value = fraction;
      const itemCount = filteredRef.current.length;
      if (itemCount > 0) {
        const idx = Math.max(0, Math.min(itemCount - 1, Math.round(fraction * (itemCount - 1))));
        updatePillForIndex(idx);
      }
      // Throttle actual FlashList jumps so recycled cells paint live without blank frames
      const elapsed = Date.now() - lastScrubJumpAt.current;
      if (elapsed >= SCRUB_JUMP_THROTTLE_MS) {
        commitScrubJump();
      } else if (!scrubThrottleTimer.current) {
        scrubThrottleTimer.current = setTimeout(
          commitScrubJump,
          SCRUB_JUMP_THROTTLE_MS - elapsed,
        );
      }
    },
    [commitScrubJump, scrollFractionSV, updatePillForIndex],
  );

  const finishScrub = useCallback(() => {
    commitScrubJump();
    isDragging.current = false;
    if (sliderTimeout.current) clearTimeout(sliderTimeout.current);
    sliderTimeout.current = setTimeout(() => {
      sliderOpacitySV.value = withTiming(0.35, { duration: 240 });
    }, 2000);
  }, [commitScrubJump, sliderOpacitySV]);

  useEffect(
    () => () => {
      if (scrubThrottleTimer.current) clearTimeout(scrubThrottleTimer.current);
    },
    [],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          isDragging.current = true;
          sliderOpacitySV.value = withTiming(1, { duration: 100 });
          if (sliderTimeout.current) clearTimeout(sliderTimeout.current);
          queueScrub(event.nativeEvent.pageY);
        },
        onPanResponderMove: (event) => queueScrub(event.nativeEvent.pageY),
        onPanResponderRelease: finishScrub,
        onPanResponderTerminate: finishScrub,
      }),
    [queueScrub, finishScrub, sliderOpacitySV],
  );

  const sliderContainerAnimStyle = useAnimatedStyle(() => ({
    opacity: sliderOpacitySV.value,
  }));

  const sliderActiveLineAnimStyle = useAnimatedStyle(() => ({
    height: Math.max(12, scrollFractionSV.value * sliderTrackHeightSV.value),
  }));

  const measureSliderTrack = useCallback(() => {
    sliderTrackRef.current?.measure((_x, _y, _width, height, _pageX, pageY) => {
      if (height !== undefined && height > 0) {
        sliderTrackHeightRef.current = height;
        sliderTrackHeightSV.value = height;
      }
      if (pageY !== undefined) sliderTrackY.current = pageY;
    });
  }, [sliderTrackHeightSV]);

  const onSliderTrackLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const h = e.nativeEvent.layout.height;
      sliderTrackHeightRef.current = h;
      sliderTrackHeightSV.value = h;
      setTimeout(measureSliderTrack, 100);
    },
    [measureSliderTrack, sliderTrackHeightSV],
  );

  const handleFilterChange = useCallback(
    (f: string) => {
      const isAll = f === 'Todos' || f === 'All';
      const activeIsAll = searchFilter === 'Todos' || searchFilter === 'All';
      const active = f === searchFilter || (isAll && activeIsAll);
      const defaultAll = t.filterAll;
      const nextFilter = active && !isAll ? defaultAll : f;
      if (nextFilter !== 'Todos' && nextFilter !== 'All') {
        setOverlayMounted(true);
      }
      startTransition(() => {
        setSearchFilter(nextFilter);
      });
      chipsScrollRef.current?.scrollTo({ x: 0, animated: true });
    },
    [searchFilter, setSearchFilter, t.filterAll],
  );

  const handleSearchFocusChange = useCallback((focused: boolean) => {
    if (focused) setOverlayMounted(true);
    setIsFocused(focused);
  }, []);

  const handleCommitQuery = useCallback((text: string) => {
    if (text.length > 0) setOverlayMounted(true);
    startTransition(() => {
      setSearch(text);
    });
  }, []);

  const handleCancelSearch = useCallback(() => {
    Keyboard.dismiss();
    searchBarRef.current?.setDraft('', true);
    searchBarRef.current?.blur();
    setIsFocused(false);
    startTransition(() => {
      setSearch('');
      setSearchFilter(t.filterAll);
    });
  }, [setSearchFilter, t.filterAll]);

  const handleClearQueryOnly = useCallback(() => {
    searchBarRef.current?.setDraft('', true);
    searchBarRef.current?.focus();
  }, []);

  const handleSelectRecentQuery = useCallback((term: string) => {
    setOverlayMounted(true);
    searchBarRef.current?.setDraft(term, true);
  }, []);

  const handleSelectRecentHymn = useCallback(
    (hymnId: string) => {
      const target =
        localizedHymnsById.get(hymnId) ?? localizedEstribillosById.get(hymnId);
      if (target) {
        recordRecentHymn(target);
      }
      Haptics.haptic.tap();
      Keyboard.dismiss();
      searchBarRef.current?.blur();
      router.push(`/hymn/${hymnId}` as any);
    },
    [localizedEstribillosById, localizedHymnsById, recordRecentHymn, router],
  );

  const resolveRecentHymnTitle = useCallback(
    (id: string, fallback: string) =>
      localizedHymnsById.get(id)?.title ??
      localizedEstribillosById.get(id)?.title ??
      fallback,
    [localizedEstribillosById, localizedHymnsById],
  );

  const handleResetFilter = useCallback(() => {
    startTransition(() => {
      setSearchFilter(t.filterAll);
    });
  }, [setSearchFilter, t.filterAll]);

  const handleSubmitQuery = useCallback(
    (rawQuery: string) => {
      const clean = rawQuery.trim();
      if (!clean) return;
      if (/^\d{1,3}$/.test(clean)) {
        const exact = localizedHymnsData.find((h: any) => String(h.number) === clean);
        if (exact) {
          recordRecentHymn(exact);
          Haptics.haptic.tap();
          Keyboard.dismiss();
          searchBarRef.current?.blur();
          router.push(`/hymn/${exact.id}` as any);
          return;
        }
      }
      recordRecentQuery(clean);
      Keyboard.dismiss();
    },
    [localizedHymnsData, recordRecentHymn, recordRecentQuery, router],
  );

  const handleSelectSearchHymn = useCallback(
    (hymn: any) => {
      recordRecentHymn(hymn);
      Haptics.haptic.tap();
      Keyboard.dismiss();
      searchBarRef.current?.blur();
      router.push(`/hymn/${hymn.id}` as any);
    },
    [recordRecentHymn, router],
  );

  const handlePlaySearchHymn = useCallback(
    (hymn: any) => {
      recordRecentHymn(hymn);
      Keyboard.dismiss();
      openPlayer(String(hymn.id));
    },
    [openPlayer, recordRecentHymn],
  );

  const globalSearchResults = useMemo(() => {
    const isAll = searchFilter === 'Todos' || searchFilter === 'All';
    const rawQuery = search.trim();
    if (!rawQuery && isAll) {
      return {
        himnos: [] as SearchResult<any>[],
        estribillos: [] as SearchResult<any>[],
        unfilteredTotalCount: 0,
        didYouMean: [] as any[],
      };
    }

    const matchesFilters = (h: any) => {
      if (isTopFilter) return true; // ranked below instead of filtered by category
      if (!isAll) {
        const hasCat =
          h.categories &&
          h.categories
            .split('•')
            .map((tag: string) => tag.trim())
            .some(
              (cat: string) =>
                cat === searchFilter || translateCategory(cat, language) === searchFilter,
            );
        if (!hasCat) return false;
      }
      return true;
    };

    const primaryHimnosEngine =
      hymnLanguage === 'en' ? himnosSearchEngineEn : himnosSearchEngineEs;
    const secondaryHimnosEngine =
      hymnLanguage === 'en' ? himnosSearchEngineEs : himnosSearchEngineEn;
    const primaryEstribillosEngine =
      hymnLanguage === 'en' ? estribillosSearchEngineEn : estribillosSearchEngineEs;
    const secondaryEstribillosEngine =
      hymnLanguage === 'en' ? estribillosSearchEngineEs : estribillosSearchEngineEn;

    // Lazy snippets (`includeSnippets: false`) + skip secondary-language scan on 1-char typing
    // keeps search execution under ~2 ms even on single letters.
    const searchOpts = { field: 'all' as const, includeSnippets: false };
    const runBilingual = rawQuery.length >= 2;

    const himnosHits = rawQuery
      ? runBilingual
        ? mergeBilingualHits(
            primaryHimnosEngine(rawQuery, searchOpts),
            secondaryHimnosEngine(rawQuery, searchOpts),
            localizedHymnsById,
          )
        : primaryHimnosEngine(rawQuery, searchOpts)
      : localizedHymnsData.map((h) => ({ hymn: h, score: 0, kind: '', snippet: '' }));
    const estribillosHits = rawQuery
      ? runBilingual
        ? mergeBilingualHits(
            primaryEstribillosEngine(rawQuery, searchOpts),
            secondaryEstribillosEngine(rawQuery, searchOpts),
            localizedEstribillosById,
          )
        : primaryEstribillosEngine(rawQuery, searchOpts)
      : localizedEstribillosData.map((h) => ({ hymn: h, score: 0, kind: '', snippet: '' }));

    if (isTopFilter) {
      // Most-liked first; the like count takes the place of the search snippet.
      const withCount = (items: SearchResult<any>[]) =>
        rankByLikes(items, topLikes).map((item) => ({
          ...item,
          snippet: t.hymnsMostLikedCount.replace('{n}', String(item.likes)),
        }));
      const topHimnos = withCount(himnosHits);
      const topEstribillos = withCount(estribillosHits);
      const unfilteredTotalCount =
        topHimnos.length === 0 && topEstribillos.length === 0
          ? himnosHits.length + estribillosHits.length
          : 0;
      const didYouMean =
        topHimnos.length === 0 &&
        topEstribillos.length === 0 &&
        unfilteredTotalCount === 0 &&
        rawQuery.length >= 3
          ? findDidYouMean([...localizedHymnsData, ...localizedEstribillosData], rawQuery, 3)
          : [];
      return {
        himnos: topHimnos,
        estribillos: topEstribillos,
        unfilteredTotalCount,
        didYouMean,
      };
    }

    const filteredHimnos = himnosHits.filter((r) => matchesFilters(r.hymn));
    const filteredEstribillos = estribillosHits.filter((r) => matchesFilters(r.hymn));
    const hasNoFilteredHits =
      filteredHimnos.length === 0 && filteredEstribillos.length === 0;
    const unfilteredTotalCount =
      hasNoFilteredHits && !isAll ? himnosHits.length + estribillosHits.length : 0;
    const didYouMean =
      hasNoFilteredHits && unfilteredTotalCount === 0 && rawQuery.length >= 3
        ? findDidYouMean([...localizedHymnsData, ...localizedEstribillosData], rawQuery, 3)
        : [];

    return {
      himnos: filteredHimnos,
      estribillos: filteredEstribillos,
      unfilteredTotalCount,
      didYouMean,
    };
  }, [
    t,
    isTopFilter,
    topLikes,
    search,
    searchFilter,
    language,
    hymnLanguage,
    himnosSearchEngineEn,
    estribillosSearchEngineEn,
    localizedHymnsById,
    localizedEstribillosById,
    localizedHymnsData,
    localizedEstribillosData,
  ]);

  // ── Índice Logic (switches between Todos, Himnos, Estribillos 1–26, and Coritos 27+) ──
  const indiceData = useMemo(() => {
    const sourceList =
      indiceSection === 'todos'
        ? [...localizedHymnsData, ...localizedEstribillosData]
        : indiceSection === 'estribillos'
          ? localizedEstribillosData.filter((h: any) => {
              const num = Number(h.number);
              return num >= 1 && num <= 26;
            })
          : indiceSection === 'coritos'
            ? localizedEstribillosData.filter((h: any) => Number(h.number) > 26)
            : localizedHymnsData;
    const sorted = [...sourceList].sort((a, b) =>
      normalizeSearch(a.title).localeCompare(normalizeSearch(b.title))
    );

    const grouped: any[] = [];
    grouped.push({
      type: 'main_header',
      title:
        indiceSection === 'todos'
          ? t.indiceTodosTitle || 'ÍNDICE ALFABÉTICO GENERAL'
          : indiceSection === 'estribillos'
            ? t.indiceEstribillosTitle || 'ÍNDICE ALFABÉTICO DE ESTRIBILLOS'
            : indiceSection === 'coritos'
              ? t.indiceCoritosTitle || 'ÍNDICE ALFABÉTICO DE CORITOS'
              : t.indiceHimnosTitle || 'ÍNDICE ALFABÉTICO DE HIMNOS',
      marginTop: 4,
    });

    let currentLetter = '';
    sorted.forEach((hymn) => {
      const letter = normalizeSearch(hymn.title).charAt(0).toUpperCase();
      const displayLetter = letter.match(/[A-Z]/) ? letter : letter || 'A';

      if (displayLetter !== currentLetter) {
        currentLetter = displayLetter;
        grouped.push({ type: 'header', letter: currentLetter, section: indiceSection });
      }
      grouped.push({ type: 'item', hymn });
    });

    return grouped;
  }, [t, indiceSection, localizedEstribillosData, localizedHymnsData]);

  // Fixed index row geometry makes distant letter jumps exact without measurement retries.
  // The full-width [Todos | Himnos | Estribillos | Coritos] bar sits above `indiceBody`, so rows start at y=0.
  const indexLayouts = useMemo(() => {
    let offset = 0;
    return indiceData.map(item => {
      const length = (item.type === 'main_header' ? 96 : item.type === 'header' ? 54 : 44) * fontScale;
      const layout = { length, offset };
      offset += length;
      return layout;
    });
  }, [indiceData, fontScale]);
  const letterIndices = useMemo(() => {
    const indices: Record<string, number> = {};
    indices['#'] = 0;
    indiceData.forEach((item, index) => {
      if (item.type === 'header' && !(item.letter in indices)) {
        indices[item.letter] = index;
      }
    });
    return indices;
  }, [indiceData]);

  const indiceLetterOffsets = useMemo(() => {
    const sections: { offset: number; letter: string }[] = [];
    indiceData.forEach((item, idx) => {
      if (item.type === 'header' && indexLayouts[idx]) {
        sections.push({ offset: indexLayouts[idx].offset, letter: item.letter });
      }
    });
    return sections;
  }, [indiceData, indexLayouts]);

  useEffect(() => {
    const first = indiceLetterOffsets[0]?.letter || 'A';
    currentIndiceLetterRef.current = first;
    setCurrentIndiceLetter(first);
  }, [indiceLetterOffsets]);

  const updateCurrentIndiceLetterFromScroll = useCallback(
    (offsetY: number) => {
      if (indiceLetterOffsets.length === 0) return;
      const probeY = offsetY + 24;
      let lo = 0;
      let hi = indiceLetterOffsets.length - 1;
      let found = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (indiceLetterOffsets[mid].offset <= probeY) {
          found = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      const next = indiceLetterOffsets[found].letter;
      if (next !== currentIndiceLetterRef.current) {
        currentIndiceLetterRef.current = next;
        setCurrentIndiceLetter(next);
      }
    },
    [indiceLetterOffsets],
  );

  // ── Alphabet Sidebar Drag Logic (Workstream F) ──────────────────────────────
  const sidebarTrackY = useRef(0);
  const sidebarTrackHeight = useRef(0);
  const lastScrolledLetter = useRef<string | null>(null);

  const handleSidebarDrag = useCallback(
    (pageY: number) => {
      if (sidebarTrackHeight.current === 0) return;
      const relativeY = pageY - sidebarTrackY.current - 6;
      const fraction = Math.max(0, Math.min(1, relativeY / Math.max(1, sidebarTrackHeight.current - 12)));
      const index = Math.min(ALPHABET.length - 1, Math.floor(fraction * ALPHABET.length));
      const letter = ALPHABET[index];

      if (letter !== lastScrolledLetter.current) {
        lastScrolledLetter.current = letter;
        let targetLetter = letter;
        if (letterIndices[targetLetter] === undefined) {
          let found = false;
          for (let i = index; i < ALPHABET.length; i++) {
            if (letterIndices[ALPHABET[i]] !== undefined) {
              targetLetter = ALPHABET[i];
              found = true;
              break;
            }
          }
          if (!found) {
            for (let i = index; i >= 0; i--) {
              if (letterIndices[ALPHABET[i]] !== undefined) {
                targetLetter = ALPHABET[i];
                break;
              }
            }
          }
        }

        const targetIndex = letterIndices[targetLetter];
        if (targetIndex !== undefined && indiceListRef.current) {
          Haptics.selectionAsync().catch(() => {});
          indiceListRef.current.scrollToIndex({ index: targetIndex, animated: false, viewPosition: 0 });
        }
        setDraggingLetter(targetLetter);
        if (bubbleFadeTimer.current) {
          clearTimeout(bubbleFadeTimer.current);
          bubbleFadeTimer.current = null;
        }
        cancelAnimation(bubbleOpacity);
        bubbleOpacity.value = 1;
      }
    },
    [bubbleOpacity, letterIndices]
  );

  const finishSidebarDrag = useCallback(() => {
    lastScrolledLetter.current = null;
    if (bubbleFadeTimer.current) clearTimeout(bubbleFadeTimer.current);
    bubbleFadeTimer.current = setTimeout(() => {
      bubbleOpacity.value = withTiming(0, { duration: 180 }, (finished) => {
        if (finished) runOnJS(setDraggingLetter)(null);
      });
    }, 120);
  }, [bubbleOpacity]);
  useEffect(() => () => {
    if (bubbleFadeTimer.current) clearTimeout(bubbleFadeTimer.current);
    if (sliderTimeout.current) clearTimeout(sliderTimeout.current);
  }, []);
  const alphabetPanResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: event => handleSidebarDrag(event.nativeEvent.pageY),
    onPanResponderMove: event => handleSidebarDrag(event.nativeEvent.pageY),
    onPanResponderRelease: finishSidebarDrag,
    onPanResponderTerminate: finishSidebarDrag,
  }), [handleSidebarDrag, finishSidebarDrag]);

  // ── Render Sections ──────────────────────────────────────────

  const selectSubTab = (nextKey: 'himnos' | 'estribillos' | 'indice') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveSubTab(nextKey);
    setSearchFilter('Todos');
    scrollFractionSV.value = 0;
    hymnsHeaderScrollY.value = 0;
    lastReportedIndexRef.current = 0;
    latestScrubFraction.current = 0;
    chipsScrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    indiceChipsScrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    nativeListRef.current?.scrollToTop(false);
    nativeIndiceListRef.current?.scrollToTop(false);
    indiceScrollY.value = 0;
    if (flatListRef.current) {
      flatListRef.current.scrollToOffset({ offset: 0, animated: false });
    }
    if (indiceListRef.current) {
      indiceListRef.current.scrollToOffset({ offset: 0, animated: false });
    }
  };

  const renderSubTabs = () => {
    return (
      <View style={styles.subTabBar}>
        {[
          { key: 'himnos', label: t.subTabHimnos || 'Himnos' },
          { key: 'estribillos', label: t.subTabEstribillos || 'Estribillos' },
          { key: 'indice', label: t.subTabIndice || 'Índice' },
        ].map((tab) => {
          const isActive = activeSubTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => selectSubTab(tab.key as any)}
              style={styles.subTabItem}
            >
              <Text
                style={[
                  styles.subTabText,
                  isActive && styles.subTabActiveText,
                  { color: isActive ? theme.primary : theme.onSurfaceVariant },
                ]}
              >
                {tab.label}
              </Text>
              {isActive && (
                <View style={[styles.activeIndicator, { backgroundColor: theme.primary }]} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const isPad = Platform.OS === 'ios' && Boolean((Platform as any).isPad);
  const isIOS26NativeTabs =
    Platform.OS === 'ios' && !isPad && parseInt(String(Platform.Version), 10) >= 26;
  const activeMiniPlayer = Boolean(currentHymnId) && !showFullPlayer;
  const resolvedMiniPlayerHeight =
    miniPlayerHeight > 0 ? miniPlayerHeight : Platform.OS === 'android' ? 74 : 58;
  // On iOS 26+ iPhone inside NativeTabs, `insets.bottom` ALREADY includes the floating Liquid Glass
  // tab bar AND `NativeTabs.BottomAccessory` (Mini-Player) when active. Adding 60 + miniPlayerHeight
  // on top double-counted ~132pt and shortened the Himnos, Estribillos, and Índice scroll rails.
  const nativeTabsIncludesChrome = isIOS26NativeTabs && insets.bottom >= 50;
  const bottomNavClearance =
    Platform.OS === 'ios'
      ? isPad
        ? Math.max(insets.bottom, 20)
        : nativeTabsIncludesChrome
          ? activeMiniPlayer
            ? Math.max(insets.bottom, 108)
            : insets.bottom
          : 60 + insets.bottom
      : insets.bottom + ANDROID_BOTTOM_BAR_HEIGHT;
  const hymnsScrollerBottom = nativeTabsIncludesChrome
    ? bottomNavClearance + 12
    : bottomNavClearance + (activeMiniPlayer ? resolvedMiniPlayerHeight + 14 : 8);
  const listFooterBottomInset = nativeTabsIncludesChrome
    ? bottomNavClearance + 12
    : bottomNavClearance + (activeMiniPlayer ? resolvedMiniPlayerHeight + 12 : 0);

  useEffect(() => {
    if (activeSubTab === 'indice') return;
    const timer = setTimeout(measureSliderTrack, 90);
    return () => clearTimeout(timer);
  }, [activeSubTab, hymnsScrollerBottom, measureSliderTrack]);

  const hymnDividerColor = `${theme.outlineVariant}1A`;
  const hymnListContentStyle = useMemo(
    () => [styles.scroll, { paddingRight: 28 }],
    [],
  );
  const hymnRowContainerStyle = useMemo(
    () => ({ height: hymnRowHeight }),
    [hymnRowHeight],
  );
  const hymnRowLinkStyle = useMemo(
    () => [styles.listItem, { height: hymnRowHeight - 1 }] as const,
    [hymnRowHeight],
  );
  const hymnKeyExtractor = useCallback((item: any) => String(item.id), []);
  const getHymnItemLayout = useCallback(
    (_data: ArrayLike<any> | null | undefined, index: number) =>
      getHymnListItemLayout(index, hymnRowHeight, HYMN_LIST_HEADER_HEIGHT),
    [hymnRowHeight],
  );

  const renderHymnItem = useCallback(
    ({ item }: { item: any }) => (
      <HymnListRow
        hymn={item}
        rowContainerStyle={hymnRowContainerStyle}
        rowLinkStyle={hymnRowLinkStyle}
        language={language}
        primaryColor={theme.primary}
        onSurfaceColor={theme.onSurface}
        onSurfaceVariantColor={theme.onSurfaceVariant}
        dividerColor={hymnDividerColor}
      />
    ),
    [
      hymnDividerColor,
      hymnRowContainerStyle,
      hymnRowLinkStyle,
      language,
      theme.onSurface,
      theme.onSurfaceVariant,
      theme.primary,
    ],
  );

  const hymnListHeader = useMemo(
    () => (
      <View
        style={[styles.searchCluster, { marginTop: 0 }]}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 0) listHeaderHeightRef.current = h;
        }}
      >
        <ScrollView
          ref={chipsScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <ListSortMenu
            pill
            value={hymnSort}
            onChange={(nextSort) => {
              setHymnSort(nextSort);
              scrollFractionSV.value = 0;
              hymnsHeaderScrollY.value = 0;
              lastReportedIndexRef.current = 0;
              latestScrubFraction.current = 0;
              nativeListRef.current?.scrollToTop(false);
              flatListRef.current?.scrollToOffset?.({ offset: 0, animated: false });
            }}
            options={hymnSortOptions}
            menuTitle={t.sortMenuTitle}
          />
          {currentFilters.map((f) => {
            const isAll = f === 'Todos' || f === 'All';
            const activeIsAll = searchFilter === 'Todos' || searchFilter === 'All';
            const active = f === searchFilter || (isAll && activeIsAll);
            const displayLabel = isAll
              ? t.filterAll
              : f === TOP_HYMNS_FILTER
                ? t.hymnsMostLiked
                : translateCategory(f, language);
            return (
              <Pressable
                key={f}
                onPress={() => handleFilterChange(f)}
                style={({ pressed }) => [
                  styles.amazonChipWrap,
                  pressed && { opacity: 0.78, transform: [{ scale: 0.97 }] },
                ]}
              >
                {active ? (
                  <View
                    style={[
                      styles.chip,
                      styles.chipActiveSolid,
                      {
                        backgroundColor: theme.primary,
                        borderColor: theme.primary,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: theme.onPrimary }]}>
                      {displayLabel}
                    </Text>
                  </View>
                ) : Platform.OS === 'ios' ? (
                  <GlassSurface
                    isInteractive
                    glassEffectStyle="regular"
                    intensity={56}
                    tonalColor={
                      isDarkMode
                        ? 'rgba(255,255,255,0.09)'
                        : theme.surfaceVariants.containerHigh
                    }
                    style={[
                      styles.chip,
                      styles.chipIosGlass,
                      {
                        borderColor: isAll
                          ? theme.primary + '55'
                          : isDarkMode
                            ? 'rgba(255,255,255,0.16)'
                            : theme.outlineVariant + '44',
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: theme.onSurface }]}>
                      {displayLabel}
                    </Text>
                  </GlassSurface>
                ) : (
                  <View
                    style={[
                      styles.chip,
                      styles.chipAndroidNative,
                      {
                        backgroundColor: theme.surfaceVariants.containerHighest,
                        borderColor: isAll
                          ? theme.primary + '55'
                          : theme.outlineVariant + '38',
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: theme.onSurface }]}>
                      {displayLabel}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    ),
    [
      currentFilters,
      handleFilterChange,
      hymnSort,
      hymnSortOptions,
      isDarkMode,
      language,
      scrollFractionSV,
      searchFilter,
      t.filterAll,
      t.hymnsMostLiked,
      t.sortMenuTitle,
      theme.onPrimary,
      theme.onSurface,
      theme.outlineVariant,
      theme.primary,
      theme.surfaceVariants.containerHigh,
      theme.surfaceVariants.containerHighest,
    ],
  );

  const hymnListFooter = useMemo(
    () => (
      <View style={styles.quoteBlock}>
        <View style={{ marginBottom: 16 }}>
          <AppMenuIcon
            ios="sparkles"
            android="auto-awesome"
            size={30}
            color={theme.primary}
          />
        </View>
        <Text style={[styles.quoteText, { color: theme.onSurface }]}>
          {t.footerQuoteText}
        </Text>
        <Text style={[styles.quoteAuthor, { color: theme.outline }]}>
          {t.footerQuoteAuthor}
        </Text>
        <View
          style={{ height: Math.max(32, insets.bottom + (currentHymnId ? 100 : 20)) }}
        />
      </View>
    ),
    [
      currentHymnId,
      insets.bottom,
      t.footerQuoteAuthor,
      t.footerQuoteText,
      theme.onSurface,
      theme.outline,
      theme.primary,
    ],
  );

  const initialScrollerLabel = useMemo(
    () => getHymnScrollerLabel(filtered, 0, hymnSort),
    [filtered, hymnSort],
  );

  const nativeHymnItems = useMemo<NativeHymnListItem[]>(() => {
    if (!useNativeIosList) return [];
    return filtered.map((h: any, idx: number) => ({
      id: String(h.id),
      kind: 'hymn',
      number: String(h.number),
      title: String(h.title),
      subtitle: translateCategories(h.categories, language),
      pillLabel: getHymnScrollerLabel(filtered, idx, hymnSort),
      hasAudio: hasHymnAudio(String(h.id)),
    }));
  }, [filtered, hymnSort, language, useNativeIosList]);

  const nativeIndiceItems = useMemo<NativeHymnListItem[]>(() => {
    if (!useNativeIosList) return [];
    const showChorusPrefix = indiceSection === 'todos';
    return indiceData.map((entry: any, idx: number) => {
      if (entry.type === 'main_header') {
        return {
          id: `main_header_${indiceSection}`,
          kind: 'mainHeader',
          number: '',
          title: String(entry.title),
          subtitle: '',
          pillLabel: '#',
          hasAudio: false,
        };
      }
      if (entry.type === 'header') {
        return {
          id: `letter_${indiceSection}_${entry.letter}_${idx}`,
          kind: 'letterHeader',
          number: '',
          title: `--${entry.letter}--`,
          subtitle: '',
          pillLabel: String(entry.letter),
          hasAudio: false,
        };
      }
      const idStr = String(entry.hymn.id);
      const numberLabel =
        showChorusPrefix && idStr.startsWith('E')
          ? `E${entry.hymn.number}`
          : String(entry.hymn.number);
      return {
        id: idStr,
        kind: 'hymn',
        number: numberLabel,
        title: String(entry.hymn.title),
        subtitle: '',
        pillLabel: '',
        hasAudio: hasHymnAudio(idStr),
      };
    });
  }, [indiceData, indiceSection, useNativeIosList]);

  const handleNativeIndiceHeaderScroll = useCallback(
    (offsetY: number) => {
      indiceScrollY.value = offsetY;
    },
    [indiceScrollY],
  );

  const nativePlaylists = useMemo<NativeHymnListPlaylist[]>(
    () =>
      useNativeIosList
        ? playlists.map((pl) => ({ id: pl.id, name: pl.name, hymnIds: pl.hymnIds }))
        : [],
    [playlists, useNativeIosList],
  );

  const nativeMenuLabels = useMemo<NativeHymnListMenuLabels>(
    () => ({
      play: t.favoritesPlay,
      saveFavorite: t.contextSaveFavorite,
      removeFavorite: t.contextRemoveFavorite,
      addToPlaylist: t.addToPlaylist,
      share: t.shareHymnTitle,
    }),
    [
      t.addToPlaylist,
      t.contextRemoveFavorite,
      t.contextSaveFavorite,
      t.favoritesPlay,
      t.shareHymnTitle,
    ],
  );

  const handleNativeSelectHymn = useCallback(
    (id: string) => {
      router.push(`/hymn/${id}` as any);
    },
    [router],
  );

  const handleNativeHeaderScroll = useCallback(
    (offsetY: number) => {
      hymnsHeaderScrollY.value = offsetY;
    },
    [hymnsHeaderScrollY],
  );

  const handleNativeMenuAction = useCallback(
    (payload: NativeHymnMenuActionPayload) => {
      const idStr = String(payload.hymnId);
      const hymn =
        localizedHymnsById.get(idStr) ?? localizedEstribillosById.get(idStr);
      const hymnTitle = hymn?.title ?? '';

      if (payload.action === 'play') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        openPlayer(idStr);
        return;
      }

      if (payload.action === 'toggleFavorite') {
        const wasSaved = isFavorite(idStr);
        if (wasSaved) {
          removeFavorite(idStr);
          showUndoToast(
            t.removedFromFavorites,
            t.undoAction,
            () => addFavorite(idStr),
            hymnTitle,
            {
              variant: 'undo',
              reversedMessage: t.restoredToFavorites,
              reversedVariant: 'success',
              onRedo: () => removeFavorite(idStr),
            },
          );
        } else {
          addFavorite(idStr);
          showUndoToast(
            t.addedToFavorites,
            t.undoAction,
            () => removeFavorite(idStr),
            hymnTitle,
            {
              variant: 'success',
              reversedMessage: t.removedFromFavorites,
              reversedVariant: 'undo',
              onRedo: () => addFavorite(idStr),
            },
          );
        }
        return;
      }

      if (payload.action === 'togglePlaylist' && payload.playlistId) {
        const pl = playlists.find((p) => p.id === payload.playlistId);
        if (!pl) return;
        const inList = pl.hymnIds.includes(idStr);
        if (inList) {
          removeHymnFromPlaylist(pl.id, idStr);
          showUndoToast(
            t.removedFromPlaylist,
            t.undoAction,
            () => addHymnToPlaylist(pl.id, idStr),
            pl.name,
            {
              variant: 'undo',
              reversedMessage: t.addedToPlaylist,
              reversedVariant: 'success',
              onRedo: () => removeHymnFromPlaylist(pl.id, idStr),
            },
          );
        } else {
          addHymnToPlaylist(pl.id, idStr);
          showUndoToast(
            t.addedToPlaylist,
            t.undoAction,
            () => removeHymnFromPlaylist(pl.id, idStr),
            pl.name,
            {
              variant: 'success',
              reversedMessage: t.removedFromPlaylist,
              reversedVariant: 'undo',
              onRedo: () => addHymnToPlaylist(pl.id, idStr),
            },
          );
        }
        return;
      }

      if (payload.action === 'share' && hymn) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const isChorus = idStr.startsWith('E');
        const prefix = (isChorus ? t.chorusNumberLabel : t.hymnNumberLabel).replace(
          '{n}',
          String(hymn.number),
        );
        const publicUrl = `https://himnarioebp.com/hymn/${encodeURIComponent(idStr)}/`;
        const titleLine = `${prefix} · ${hymn.title}`;
        void Share.share(
          {
            title: titleLine,
            message: `${titleLine}\n${t.appName}`,
            url: publicUrl,
          },
          { dialogTitle: t.shareHymnTitle },
        ).catch(() => {});
      }
    },
    [
      addFavorite,
      addHymnToPlaylist,
      isFavorite,
      localizedEstribillosById,
      localizedHymnsById,
      openPlayer,
      playlists,
      removeFavorite,
      removeHymnFromPlaylist,
      t.addedToFavorites,
      t.addedToPlaylist,
      t.appName,
      t.chorusNumberLabel,
      t.hymnNumberLabel,
      t.removedFromFavorites,
      t.removedFromPlaylist,
      t.restoredToFavorites,
      t.shareHymnTitle,
      t.undoAction,
    ],
  );

  const renderHimnos = () => {
    const totalHymns = filtered.length;

    if (useNativeIosList) {
      return (
        <View style={[styles.flex1, { overflow: 'hidden' }]}>
          <NativeHymnList
            ref={nativeListRef}
            style={styles.flex1}
            items={nativeHymnItems}
            favoriteIds={favoriteIds}
            playlists={nativePlaylists}
            menuLabels={nativeMenuLabels}
            rowHeight={hymnRowHeight}
            fontScale={fontScale}
            topInset={HYMN_LIST_HEADER_HEIGHT}
            bottomInset={listFooterBottomInset}
            scrubberBottomInset={hymnsScrollerBottom}
            showScrubber={!isSearchActive}
            isDarkMode={isDarkMode}
            primaryColor={theme.primary}
            onSurfaceColor={theme.onSurface}
            onSurfaceVariantColor={theme.onSurfaceVariant}
            dividerColor={hymnDividerColor}
            outlineColor={theme.outline}
            footerQuoteText={t.footerQuoteText}
            footerQuoteAuthor={t.footerQuoteAuthor}
            onSelectHymn={handleNativeSelectHymn}
            onMenuAction={handleNativeMenuAction}
            onHeaderScroll={handleNativeHeaderScroll}
          />
          <Reanimated.View
            style={[styles.hymnsFloatingHeader, hymnsFloatingHeaderStyle]}
          >
            {hymnListHeader}
          </Reanimated.View>
        </View>
      );
    }

    return (
      <View style={styles.flex1}>
        <FlatList
          ref={flatListRef}
          data={filtered}
          extraData={`${language}-${hymnSort}-${hymnRowHeight}-${isDarkMode}`}
          keyExtractor={hymnKeyExtractor}
          getItemLayout={getHymnItemLayout}
          contentContainerStyle={hymnListContentStyle}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onContentSizeChange={(_w, h) => {
            contentHeight.current = h;
          }}
          onLayout={(e) => {
            scrollViewHeight.current = e.nativeEvent.layout.height;
          }}
          initialNumToRender={16}
          maxToRenderPerBatch={20}
          updateCellsBatchingPeriod={16}
          windowSize={9}
          removeClippedSubviews={false}
          ListHeaderComponent={hymnListHeader}
          renderItem={renderHymnItem}
          ListFooterComponent={hymnListFooter}
        />

        {totalHymns > 10 && !isSearchActive && (
          <Reanimated.View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={t.hymnsHymnNumberScroller}
            accessibilityValue={{ text: initialScrollerLabel }}
            style={[
              styles.sliderContainer,
              { bottom: hymnsScrollerBottom },
              sliderContainerAnimStyle,
            ]}
          >
            <View
              ref={sliderTrackRef}
              style={styles.sliderTrack}
              onLayout={onSliderTrackLayout}
              {...panResponder.panHandlers}
            >
              <View
                style={[
                  styles.sliderTrackLine,
                  { backgroundColor: isDarkMode ? '#ffffff22' : '#6e161922' },
                ]}
              />
              <Reanimated.View
                style={[
                  styles.sliderActiveLine,
                  { backgroundColor: isDarkMode ? '#ffffff' : '#6e1619' },
                  sliderActiveLineAnimStyle,
                ]}
              />
            </View>
            <ScrubberPositionPill
              ref={scrollerPillRef}
              initialLabel={initialScrollerLabel}
              isDarkMode={isDarkMode}
              primaryColor={theme.primary}
              androidBg={theme.surfaceVariants.containerHighest}
            />
          </Reanimated.View>
        )}
      </View>
    );
  };

  // `indiceBody` includes the full-width [Todos | Himnos | Estribillos | Coritos] pill strip
  // at y=0 (it scrolls away with the list), so clear it cleanly above the A–Z glass capsule.
  const scrubberTopClearance = INDICE_PILL_BAR_HEIGHT + 8;
  const scrubberBottomClearance = nativeTabsIncludesChrome
    ? bottomNavClearance + 12
    : bottomNavClearance + (activeMiniPlayer ? resolvedMiniPlayerHeight + 14 : 10);
  const scrubberAvailableHeight =
    indiceBodyHeight > 0
      ? Math.max(240, indiceBodyHeight - scrubberTopClearance - scrubberBottomClearance - 36)
      : 444;
  const scrubberCapsuleHeight = Math.min(580, scrubberAvailableHeight);

  const measureSidebarTrack = useCallback(() => {
    sidebarTrackRef.current?.measure((_x, _y, _width, height, _pageX, pageY) => {
      if (height !== undefined && height > 0) sidebarTrackHeight.current = height;
      if (pageY !== undefined) sidebarTrackY.current = pageY;
    });
  }, []);

  useEffect(() => {
    if (activeSubTab !== 'indice') return;
    const timer = setTimeout(measureSidebarTrack, 90);
    return () => clearTimeout(timer);
  }, [activeSubTab, indiceSection, measureSidebarTrack, scrubberBottomClearance, scrubberCapsuleHeight]);

  const renderIndice = () => {
    const todosLabel = t.filterAll;
    const estribillosLabel = t.hymnsChoruses;
    const coritosLabel = t.hymnsCoritos;
    const himnosLabel = t.subTabHimnos || t.tabHymns;

    const indiceToggleHeader = (
      <View
        style={styles.indiceToggleWrap}
        onLayout={(e) => {
          indiceChipsViewportWidthRef.current = e.nativeEvent.layout.width;
        }}
      >
        <ScrollView
          ref={indiceChipsScrollRef}
          horizontal
          scrollEnabled
          bounces
          alwaysBounceHorizontal
          directionalLockEnabled
          nestedScrollEnabled
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.indiceToggleScroll}
          contentContainerStyle={styles.indiceTogglePill}
        >
          {(
            [
              { key: 'todos', label: todosLabel },
              { key: 'himnos', label: himnosLabel },
              { key: 'estribillos', label: estribillosLabel },
              { key: 'coritos', label: coritosLabel },
            ] as const
          ).map((opt) => {
            const active = indiceSection === opt.key;
            return (
              <Pressable
                key={opt.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onLayout={(e) => {
                  const { x, width } = e.nativeEvent.layout;
                  indiceChipLayoutsRef.current[opt.key] = { x, width };
                }}
                style={({ pressed }) => [
                  styles.indiceToggleBtnWrap,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] },
                ]}
                onPress={() => {
                  const layout = indiceChipLayoutsRef.current[opt.key];
                  const viewportW = indiceChipsViewportWidthRef.current;
                  if (layout && viewportW > 0 && indiceChipsScrollRef.current) {
                    const targetX = Math.max(0, layout.x - (viewportW - layout.width) / 2);
                    indiceChipsScrollRef.current.scrollTo({ x: targetX, animated: true });
                  }
                  if (indiceSection === opt.key) return;
                  Haptics.selectionAsync().catch(() => {});
                  setIndiceSection(opt.key);
                  indiceScrollY.value = 0;
                  setTimeout(() => {
                    nativeIndiceListRef.current?.scrollToTop(false);
                    indiceListRef.current?.scrollToOffset?.({ offset: 0, animated: false });
                  }, 20);
                }}
              >
                {active ? (
                  <View
                    style={[
                      styles.indiceToggleOption,
                      styles.chipActiveSolid,
                      {
                        backgroundColor: theme.primary,
                        borderColor: theme.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.indiceToggleText,
                        { color: theme.onPrimary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </View>
                ) : Platform.OS === 'ios' ? (
                  <GlassSurface
                    glassEffectStyle="regular"
                    intensity={56}
                    tonalColor={
                      isDarkMode
                        ? 'rgba(255,255,255,0.09)'
                        : theme.surfaceVariants.containerHigh
                    }
                    style={[
                      styles.indiceToggleOption,
                      styles.chipIosGlass,
                      {
                        borderColor: isDarkMode
                          ? 'rgba(255,255,255,0.16)'
                          : theme.outlineVariant + '44',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.indiceToggleText,
                        { color: theme.onSurface },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </GlassSurface>
                ) : (
                  <View
                    style={[
                      styles.indiceToggleOption,
                      styles.chipAndroidNative,
                      {
                        backgroundColor: theme.surfaceVariants.containerHighest,
                        borderColor: theme.outlineVariant + '38',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.indiceToggleText,
                        { color: theme.onSurface },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    );

    if (useNativeIosList) {
      return (
        <View style={[styles.flex1, { overflow: 'hidden' }]}>
          <NativeHymnList
            ref={nativeIndiceListRef}
            style={styles.flex1}
            mode="index"
            items={nativeIndiceItems}
            favoriteIds={favoriteIds}
            playlists={nativePlaylists}
            menuLabels={nativeMenuLabels}
            rowHeight={44 * fontScale}
            fontScale={fontScale}
            topInset={INDICE_PILL_BAR_HEIGHT}
            bottomInset={listFooterBottomInset}
            scrubberTopInset={scrubberTopClearance}
            scrubberBottomInset={scrubberBottomClearance}
            showScrubber={!isSearchActive}
            isDarkMode={isDarkMode}
            primaryColor={theme.primary}
            onPrimaryColor={theme.onPrimary}
            onSurfaceColor={theme.onSurface}
            onSurfaceVariantColor={theme.onSurfaceVariant}
            dividerColor={hymnDividerColor}
            outlineColor={theme.outline}
            indexLetterColor={isDarkMode ? '#fdf9f2' : '#4a3533'}
            indexDotColor={isDarkMode ? 'rgba(255,255,255,0.22)' : '#cbb8b2'}
            footerQuoteText={t.footerQuoteText}
            footerQuoteAuthor={t.footerQuoteAuthor}
            onSelectHymn={handleNativeSelectHymn}
            onMenuAction={handleNativeMenuAction}
            onHeaderScroll={handleNativeIndiceHeaderScroll}
          />
          <Reanimated.View
            style={[styles.indiceFloatingBar, indicePillBarAnimStyle]}
          >
            {indiceToggleHeader}
          </Reanimated.View>
        </View>
      );
    }

    return (
      <View style={styles.flex1}>
        <View
          style={[styles.indiceBody, { overflow: 'hidden' }]}
          onLayout={(e) => {
            const nextH = Math.round(e.nativeEvent.layout.height);
            if (nextH > 0 && Math.abs(nextH - indiceBodyHeight) > 1) {
              setIndiceBodyHeight(nextH);
            }
          }}
        >
          <View style={styles.indiceListContainer}>
            <FlatList
              ref={indiceListRef}
              data={indiceData}
              extraData={`${language}-${indiceSection}`}
              keyExtractor={(item, index) =>
                item.type +
                '_' +
                (item.section || 'none') +
                '_' +
                (item.letter || item.hymn?.id || index)
              }
              contentContainerStyle={{ paddingTop: INDICE_PILL_BAR_HEIGHT }}
              onScroll={(e) => {
                const y = e.nativeEvent.contentOffset.y;
                indiceScrollY.value = y;
                if (!draggingLetter) {
                  updateCurrentIndiceLetterFromScroll(y);
                }
              }}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              getItemLayout={(_, index) => {
                const entry = indexLayouts[index];
                if (entry) return { ...entry, index };
                const fallbackHeight = 44 * fontScale;
                return {
                  length: fallbackHeight,
                  offset: index * fallbackHeight,
                  index,
                };
              }}
              initialNumToRender={18}
              maxToRenderPerBatch={14}
              windowSize={3}
              renderItem={({ item }) => {
                if (item.type === 'main_header') {
                  return (
                    <View
                      style={{
                        height: 96 * fontScale,
                        justifyContent: 'center',
                      }}
                    >
                      <Text
                        style={[
                          styles.indiceMainHeader,
                          { color: theme.onSurface, marginTop: 0, marginBottom: 0 },
                        ]}
                      >
                        {item.title}
                      </Text>
                    </View>
                  );
                }
                if (item.type === 'header') {
                  return (
                    <View style={[styles.indiceLetterHeader, { height: 54 * fontScale, marginTop: 0 }]}>
                      <Text
                        style={[
                          styles.indiceLetterText,
                          { color: isDarkMode ? '#fdf9f2' : '#4a3533' },
                        ]}
                      >
                        --{item.letter}--
                      </Text>
                    </View>
                  );
                }
                return (
                  <IndiceHymnRow
                    hymn={item.hymn}
                    rowHeight={44 * fontScale}
                    showChorusPrefix={indiceSection === 'todos'}
                    textColor={theme.onSurface}
                    dotColor={isDarkMode ? 'rgba(255,255,255,0.22)' : '#cbb8b2'}
                  />
                );
              }}
              ListFooterComponent={
                <View style={styles.quoteBlock}>
                  <View style={{ marginBottom: 16 }}>
                    <AppMenuIcon
                      ios="sparkles"
                      android="auto-awesome"
                      size={30}
                      color={theme.primary}
                    />
                  </View>
                  <Text style={[styles.quoteText, { color: theme.onSurface }]}>
                    {t.footerQuoteText}
                  </Text>
                  <Text style={[styles.quoteAuthor, { color: theme.outline }]}>
                    {t.footerQuoteAuthor}
                  </Text>
                  <View
                    style={{
                      height: Math.max(32, insets.bottom + (currentHymnId ? 100 : 20)),
                    }}
                  />
                </View>
              }
            />
          </View>

          {/* Workstream F: Floating Glass / M3 Alphabet Sidebar (centered safely above MiniPlayer & bottom tabs) */}
          {!isSearchActive && (
            <View
              style={[
                styles.alphabetSidebarWrapper,
                {
                  paddingTop: scrubberTopClearance,
                  paddingBottom: scrubberBottomClearance,
                },
              ]}
            >
              <GlassSurface
                isInteractive
                glassEffectStyle="regular"
                intensity={65}
                tonalColor={theme.surfaceVariants.containerHighest}
                style={[styles.alphabetGlassCapsule, { height: scrubberCapsuleHeight }]}
              >
                <View
                  ref={sidebarTrackRef}
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel={
                    t.hymnsAlphabeticalIndex
                  }
                  accessibilityValue={{ text: draggingLetter || '' }}
                  style={styles.alphabetSidebar}
                  onLayout={(e) => {
                    sidebarTrackHeight.current = e.nativeEvent.layout.height;
                    setTimeout(measureSidebarTrack, 80);
                  }}
                  {...alphabetPanResponder.panHandlers}
                >
                  {ALPHABET.map((letter) => {
                    const hasLetter = letterIndices[letter] !== undefined;
                    const isCurrent = draggingLetter === letter;
                    return (
                      <View
                        key={letter}
                        style={[
                          styles.alphabetTouch,
                          isCurrent && {
                            backgroundColor: theme.primary,
                            borderRadius: 9,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.alphabetText,
                            {
                              color: isCurrent
                                ? theme.onPrimary
                                : hasLetter
                                ? theme.primary
                                : theme.outlineVariant + '66',
                            },
                          ]}
                          allowFontScaling={false}
                          numberOfLines={1}
                        >
                          {letter}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </GlassSurface>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.hymnsAlphabeticalIndex}
                accessibilityValue={{ text: draggingLetter || currentIndiceLetter }}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  const targetIdx = letterIndices[currentIndiceLetter];
                  if (targetIdx !== undefined && indiceListRef.current) {
                    indiceListRef.current.scrollToIndex({
                      index: targetIdx,
                      animated: true,
                      viewPosition: 0,
                    });
                  }
                }}
                style={styles.alphabetCurrentPillWrap}
              >
                {Platform.OS === 'ios' ? (
                  <GlassSurface
                    isInteractive
                    glassEffectStyle="regular"
                    intensity={65}
                    tonalColor={theme.surfaceVariants.containerHighest}
                    style={styles.alphabetCurrentGlassPill}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[
                        styles.alphabetCurrentPillText,
                        { color: isDarkMode ? '#ffffff' : theme.primary },
                      ]}
                    >
                      {draggingLetter === '#' ? currentIndiceLetter : draggingLetter || currentIndiceLetter}
                    </Text>
                  </GlassSurface>
                ) : (
                  <View
                    style={[
                      styles.alphabetCurrentAndroidPill,
                      { backgroundColor: theme.surfaceVariants.containerHighest },
                    ]}
                  >
                    <Text
                      allowFontScaling={false}
                      style={[styles.alphabetCurrentPillText, { color: theme.primary }]}
                    >
                      {draggingLetter === '#' ? currentIndiceLetter : draggingLetter || currentIndiceLetter}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
          )}

          {/* Full-width [Todos | Himnos | Estribillos | Coritos] bar scrolls away cleanly like Himnos/Estribillos */}
          <Reanimated.View
            style={[styles.indiceFloatingBar, indicePillBarAnimStyle]}
          >
            {indiceToggleHeader}
          </Reanimated.View>
        </View>

        {draggingLetter && (
          <Reanimated.View
            style={[styles.draggingBubbleContainer, bubbleAnimStyle]}
            pointerEvents="none"
          >
            {Platform.OS === 'ios' ? (
              <GlassSurface
                isInteractive
                glassEffectStyle="regular"
                intensity={80}
                style={styles.draggingGlassBubble}
              >
                <Text style={[styles.draggingBubbleText, { color: theme.primary }]}>
                  {draggingLetter}
                </Text>
              </GlassSurface>
            ) : (
              <View style={[styles.draggingBubble, { backgroundColor: theme.primary }]}>
                <Text style={[styles.draggingBubbleText, { color: theme.onPrimary }]}>
                  {draggingLetter}
                </Text>
              </View>
            )}
          </Reanimated.View>
        )}
      </View>
    );
  };

  const renderEstribillos = () => {
    return (
      <View style={styles.emptyContainer}>
        <View style={{ marginBottom: 22 }}>
          <AppMenuIcon
            ios="music.note.list"
            android="library-music"
            size={56}
            color={theme.primary + '80'}
          />
        </View>
        <Text style={[styles.emptyTitle, { color: theme.onSurface }]}>
          {t.estribillosComingSoon || 'Próximamente'}
        </Text>
        <Text style={[styles.emptySub, { color: theme.onSurfaceVariant }]}>
          {t.estribillosComingSoonSub || 'Los estribillos se agregarán pronto a esta sección.'}
        </Text>
      </View>
    );
  };

  return (
    <TabSwipeWrapper
      currentTab="hymns"
      style={[styles.root, { backgroundColor: theme.background }]}
      shouldIgnoreTouch={(_pageX, pageY) => pageY < insets.top + ipadTopOffset + 210}
    >
      <LinearGradient
        colors={[
          isDarkMode ? 'rgba(1,1,1,0.92)' : 'rgba(252,249,242,0.95)',
          isDarkMode ? 'rgba(1,1,1,0.0)' : 'rgba(252,249,242,0.0)',
        ]}
        style={[styles.statusBarScrim, { height: insets.top + 28 }]}
        pointerEvents="none"
      />

      <SafeAreaView style={styles.safe} edges={['left', 'right']}>
        {/* Decoupled 120 Hz Top Search Bar */}
        <View
          style={{
            paddingTop: insets.top + ipadTopOffset,
            zIndex: 10,
            paddingHorizontal: 16,
            paddingBottom: 6,
          }}
        >
          <HymnSearchBar
            ref={searchBarRef}
            isSearchActive={isSearchActive}
            placeholder={t.searchPlaceholder}
            closeLabel={t.close}
            clearLabel={t.searchClearText}
            onFocusChange={handleSearchFocusChange}
            onCommitQuery={handleCommitQuery}
            onSubmitQuery={handleSubmitQuery}
            onCancelSearch={handleCancelSearch}
          />
        </View>

        {/* Virtualized Search Overlay (mounted only while active or fading out) */}
        {isSearchActive || overlayMounted ? (
          <Reanimated.View
            style={[
              StyleSheet.absoluteFill,
              { zIndex: 5, top: insets.top + ipadTopOffset + 52 },
              blurOverlayAnimStyle,
            ]}
            pointerEvents={isSearchActive ? 'auto' : 'none'}
          >
            <HymnSearchOverlay
              query={search}
              searchFilter={searchFilter}
              isTopFilter={isTopFilter}
              topLoading={topLoading}
              currentFilters={currentFilters}
              himnosHits={globalSearchResults.himnos}
              estribillosHits={globalSearchResults.estribillos}
              unfilteredTotalCount={globalSearchResults.unfilteredTotalCount}
              didYouMeanHymns={globalSearchResults.didYouMean}
              activeSubTab={activeSubTab}
              recentEntries={recentEntries}
              resolveRecentHymnTitle={resolveRecentHymnTitle}
              savedIds={offline.savedIds}
              bottomClearance={hymnsScrollerBottom}
              onSelectFilter={handleFilterChange}
              onSelectHymn={handleSelectSearchHymn}
              onPlayHymn={handlePlaySearchHymn}
              onSelectRecentHymn={handleSelectRecentHymn}
              onSelectRecentQuery={handleSelectRecentQuery}
              onRemoveRecent={removeRecentSearch}
              onClearRecent={clearRecentSearches}
              onClearQuery={handleClearQueryOnly}
              onResetFilter={handleResetFilter}
              onDismissOverlay={handleCancelSearch}
            />
          </Reanimated.View>
        ) : null}

        {/* Tabs */}
        <View style={{ zIndex: 1 }}>{renderSubTabs()}</View>

        <View style={{ flex: 1, zIndex: 1 }}>
          {(activeSubTab === 'himnos' ||
            (activeSubTab === 'estribillos' && estribillosData.length > 0)) &&
            renderHimnos()}
          {activeSubTab === 'indice' && renderIndice()}
          {activeSubTab === 'estribillos' &&
            estribillosData.length === 0 &&
            renderEstribillos()}
        </View>
      </SafeAreaView>
    </TabSwipeWrapper>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  flex1: { flex: 1 },
  statusBarScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },

  // ── Sub-Tabs ───────────────────────────────────────────────
  subTabBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    marginBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(128,128,128,0.22)',
  },
  subTabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  subTabText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '500',
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  subTabActiveText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -1,
    left: 16,
    right: 16,
    height: 3,
    borderRadius: 3,
  },

  // ── Himnos List ────────────────────────────────────────────
  scroll: { paddingHorizontal: 16, paddingTop: 0 },
  searchCluster: { height: HYMN_LIST_HEADER_HEIGHT, paddingTop: 8, justifyContent: 'flex-start' },
  hymnsFloatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    zIndex: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 20,
  },
  searchInput: {
    flex: 1,
    fontFamily: SYSTEM_FONT,
    fontWeight: '400',
    fontSize: 16,
    letterSpacing: -0.15,
  },
  chips: { gap: 8, paddingRight: 12, alignItems: 'center' },
  amazonChipWrap: {
    borderRadius: 12,
  },
  chip: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActiveSolid: {
    borderWidth: 1,
  },
  chipIosGlass: {
    borderRadius: 20,
  },
  chipAndroidNative: {
    borderWidth: 1,
    elevation: 1,
  },
  chipText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
    fontSize: 14.5,
    letterSpacing: -0.25,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 10,
    paddingRight: 12,
    gap: 14,
  },
  listTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  listNum: {
    ...fonts.bold,
    fontSize: 22,
    width: 46,
    fontVariant: ['tabular-nums'],
  },
  listTitle: {
    ...fonts.regularItalic,
    fontSize: 18.5,
    marginBottom: 3,
    lineHeight: 24,
  },
  listTags: {
    ...fonts.sansRegular,
    fontSize: 11.5,
    lineHeight: 15,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  divider: { height: 1, width: '100%' },
  quoteBlock: {
    alignItems: 'center',
    paddingVertical: 80,
    opacity: 0.3,
  },
  quoteText: {
    ...fonts.regularItalic,
    fontSize: 18,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: 8,
    lineHeight: 26,
  },
  quoteAuthor: {
    ...fonts.sansRegular,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sliderContainer: {
    position: 'absolute',
    top: 58,
    right: 2,
    width: 54,
    zIndex: 100,
    alignItems: 'center',
  },
  sliderTrack: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  sliderTrackLine: {
    position: 'absolute',
    width: 6,
    top: 0,
    bottom: 0,
    borderRadius: 3,
  },
  sliderActiveLine: {
    position: 'absolute',
    width: 6,
    top: 0,
    borderRadius: 3,
  },
  sliderPositionGlassPill: {
    marginTop: 8,
    minWidth: 50,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  sliderPositionAndroidPill: {
    marginTop: 8,
    minWidth: 50,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 10,
    elevation: 2,
  },
  sliderPositionPillText: {
    ...fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.3,
    textAlign: 'center',
  },

  // ── Índice & Glass A-Z Scroller (Workstream F) ─────────────
  indiceToggleWrap: {
    width: '100%',
    flexGrow: 0,
    flexShrink: 0,
    paddingTop: 8,
    paddingBottom: 6,
  },
  indiceToggleScroll: {
    width: '100%',
    flexGrow: 0,
  },
  indiceTogglePill: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  indiceToggleBtnWrap: {
    borderRadius: 999,
  },
  indiceToggleOption: {
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  indiceToggleText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
    fontSize: 14.5,
    letterSpacing: -0.25,
  },
  indiceBody: {
    flex: 1,
    flexDirection: 'row',
    paddingTop: 0,
    position: 'relative',
  },
  indiceFloatingBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  indiceListContainer: {
    flex: 1,
  },
  indiceMainHeader: {
    ...fonts.bold,
    fontSize: 22,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 12,
    paddingLeft: 24,
    paddingRight: 10,
    letterSpacing: 1,
  },
  indiceLetterHeader: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingLeft: 24,
    paddingRight: 10,
    marginTop: 8,
  },
  indiceLetterText: {
    ...fonts.bold,
    fontSize: 18,
    letterSpacing: 1.5,
  },
  indiceRowOuter: {
    width: '100%',
  },
  indiceItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingLeft: 24,
    paddingRight: 10,
  },
  indiceItemTitle: {
    ...fonts.regular,
    fontSize: 19,
    maxWidth: '80%',
  },
  indiceDotsWrapper: {
    flex: 1,
    height: 1,
    marginHorizontal: 10,
    marginTop: 5,
    overflow: 'hidden',
  },
  indiceDots: {
    ...fonts.regular,
    fontSize: 16,
    letterSpacing: 2,
  },
  indiceItemNumber: {
    ...fonts.bold,
    fontSize: 19,
    fontVariant: ['tabular-nums'],
  },
  alphabetSidebarWrapper: {
    paddingRight: 6,
    paddingLeft: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alphabetCurrentPillWrap: {
    marginTop: 8,
  },
  alphabetCurrentGlassPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  alphabetCurrentAndroidPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  alphabetCurrentPillText: {
    ...fonts.bold,
    fontSize: 13.5,
    lineHeight: 16,
    textAlign: 'center',
    includeFontPadding: false,
  },
  alphabetGlassCapsule: {
    width: 28,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  alphabetSidebar: {
    flex: 1,
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  alphabetTouch: {
    flex: 1,
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alphabetText: {
    ...fonts.sansBold,
    fontSize: 11,
    lineHeight: 14,
    includeFontPadding: false,
  },

  // ── Empty State (Estribillos) ─────────────────────────────
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    marginTop: -80,
  },
  emptyTitle: {
    ...fonts.bold,
    fontSize: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySub: {
    ...fonts.sansRegular,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },

  // ── Dragging Bubble ───────────────────────────────────────
  draggingBubbleContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draggingGlassBubble: {
    width: 82,
    height: 82,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
  },
  draggingBubble: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  draggingBubbleText: {
    ...fonts.bold,
    fontSize: 36,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    lineHeight: 40,
  },
});
