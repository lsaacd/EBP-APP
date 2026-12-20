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
  startTransition,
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
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Reanimated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { FlashList } from '@shopify/flash-list';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../../theme/ThemeContext';
import { useLanguage, translateCategory, translateCategories } from '../../context/LanguageContext';
import { hymnsData, estribillosData } from '../../data/alabanzasPaginas';
import { getLocalizedHymns } from '../../data/alabanzasEnglish';
import { fonts } from '../../theme/theme';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from '../../utils/haptics';
import { useNowPlaying } from '../../context/NowPlayingContext';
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
  RECENT_SEARCHES_STORAGE_KEY,
  parseStoredRecentSearches,
  recordRecentHymnEntry,
  recordRecentQueryEntry,
  removeRecentSearchEntry,
  type RecentSearchEntry,
} from '../../utils/recentSearches';

const ALPHABET = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
const SYSTEM_FONT = Platform.OS === 'ios' ? undefined : 'sans-serif';

const IndiceHymnRow = React.memo(function IndiceHymnRow({
  hymn,
  rowHeight,
  isSaved,
  showChorusPrefix,
  textColor,
  primaryColor,
  dotColor,
}: {
  hymn: any;
  rowHeight: number;
  isSaved: boolean;
  showChorusPrefix?: boolean;
  textColor: string;
  primaryColor: string;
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
        {isSaved ? (
          <View style={styles.indiceSavedIcon}>
            <AppMenuIcon
              ios="arrow.down.circle.fill"
              android="offline-pin"
              size={14}
              color={primaryColor}
            />
          </View>
        ) : null}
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
  const bubbleFadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flatListRef = useRef<any>(null);
  const indiceListRef = useRef<any>(null);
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

  // ── Vertical scroll-position slider state ──────────────────────────────
  const [scrollFraction, setScrollFraction] = useState(0);
  const [sliderVisible, setSliderVisible] = useState(false);
  const sliderTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sliderTrackHeight, setSliderTrackHeight] = useState(0);
  const isDragging = useRef(false);
  const sliderTrackY = useRef(0);

  const handleScroll = useCallback((event: any) => {
    const currentOffset = event.nativeEvent.contentOffset.y;
    const maxY = contentHeight.current - scrollViewHeight.current;
    if (maxY > 0) {
      if (!isDragging.current) setScrollFraction(previous => Math.abs(previous - currentOffset / maxY) > 0.002 ? Math.min(1, Math.max(0, currentOffset / maxY)) : previous);
    }

    setSliderVisible(true);
    if (sliderTimeout.current) clearTimeout(sliderTimeout.current);
    if (!isDragging.current) {
      sliderTimeout.current = setTimeout(() => setSliderVisible(false), 2000);
    }
  }, []);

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

  const scrubFrame = useRef<number | null>(null);
  const latestScrubFraction = useRef(0);
  const flushScrub = useCallback(() => {
    scrubFrame.current = null;
    const fraction = latestScrubFraction.current;
    setScrollFraction(fraction);
    const maxY = Math.max(0, contentHeight.current - scrollViewHeight.current);
    flatListRef.current?.scrollToOffset({ offset: fraction * maxY, animated: false });
  }, []);
  const queueScrub = useCallback((pageY: number) => {
    if (sliderTrackHeight <= 0) return;
    latestScrubFraction.current = Math.min(1, Math.max(0, (pageY - sliderTrackY.current) / sliderTrackHeight));
    if (scrubFrame.current === null) scrubFrame.current = requestAnimationFrame(flushScrub);
  }, [sliderTrackHeight, flushScrub]);
  const finishScrub = useCallback(() => {
    if (scrubFrame.current !== null) { cancelAnimationFrame(scrubFrame.current); flushScrub(); }
    isDragging.current = false;
    if (sliderTimeout.current) clearTimeout(sliderTimeout.current);
    sliderTimeout.current = setTimeout(() => setSliderVisible(false), 2000);
  }, [flushScrub]);
  useEffect(() => () => { if (scrubFrame.current !== null) cancelAnimationFrame(scrubFrame.current); }, []);
  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: event => {
      isDragging.current = true;
      setSliderVisible(true);
      if (sliderTimeout.current) clearTimeout(sliderTimeout.current);
      queueScrub(event.nativeEvent.pageY);
    },
    onPanResponderMove: event => queueScrub(event.nativeEvent.pageY),
    onPanResponderRelease: finishScrub,
    onPanResponderTerminate: finishScrub,
  }), [queueScrub, finishScrub]);

  const measureSliderTrack = useCallback(() => {
    sliderTrackRef.current?.measure((_x, _y, _width, height, _pageX, pageY) => {
      if (height !== undefined && height > 0) setSliderTrackHeight(height);
      if (pageY !== undefined) sliderTrackY.current = pageY;
    });
  }, []);

  const onSliderTrackLayout = useCallback((e: LayoutChangeEvent) => {
    setSliderTrackHeight(e.nativeEvent.layout.height);
    setTimeout(measureSliderTrack, 100);
  }, [measureSliderTrack]);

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

  const renderHymnBadges = (hymnId: string | number) => {
    const idStr = String(hymnId);
    const isSaved = offline.savedIds.has(idStr);
    const hasAudio = hasHymnAudio(idStr);
    if (!isSaved && !hasAudio) return null;
    return (
      <View style={styles.badgesRow}>
        {isSaved ? (
          <View
            style={[
              styles.savedBadgePill,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(110,22,25,0.08)',
              },
            ]}
          >
            <AppMenuIcon
              ios="arrow.down.circle.fill"
              android="offline-pin"
              size={14}
              color={theme.primary}
            />
          </View>
        ) : hasAudio ? (
          <View style={{ opacity: 0.75 }}>
            <AppMenuIcon
              ios="speaker.wave.2.fill"
              android="volume-up"
              size={14}
              color={theme.outlineVariant}
            />
          </View>
        ) : null}
      </View>
    );
  };

  // ── Render Sections ──────────────────────────────────────────

  const selectSubTab = (nextKey: 'himnos' | 'estribillos' | 'indice') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveSubTab(nextKey);
    setSearchFilter('Todos');
    setScrollFraction(0);
    latestScrubFraction.current = 0;
    chipsScrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    indiceChipsScrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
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
  const activeMiniPlayer = Boolean(currentHymnId) && !showFullPlayer;
  const resolvedMiniPlayerHeight =
    miniPlayerHeight > 0 ? miniPlayerHeight : Platform.OS === 'android' ? 74 : 58;
  // Floating iOS 26 Liquid Glass tab bar clears ~60pt above the home-indicator safe area;
  // iPad keeps tabs at the top so only bottom safe-area breathing room is needed.
  const bottomNavClearance =
    Platform.OS === 'ios'
      ? isPad
        ? Math.max(insets.bottom, 20)
        : 60 + insets.bottom
      : insets.bottom + ANDROID_BOTTOM_BAR_HEIGHT;
  const hymnsScrollerBottom =
    bottomNavClearance + (activeMiniPlayer ? resolvedMiniPlayerHeight + 14 : 8);

  useEffect(() => {
    if (activeSubTab === 'indice') return;
    const timer = setTimeout(measureSliderTrack, 90);
    return () => clearTimeout(timer);
  }, [activeSubTab, hymnsScrollerBottom, measureSliderTrack]);

  const renderHimnos = () => {
    const totalHymns = filtered.length;
    const currentIndex = Math.max(
      0,
      Math.min(totalHymns - 1, Math.round(scrollFraction * (totalHymns - 1)))
    );
    const scrollerLabel = getHymnScrollerLabel(
      filtered,
      currentIndex,
      hymnSort,
    );

    return (
      <View style={styles.flex1}>
        <FlashList
          ref={flatListRef}
          data={filtered}
          extraData={`${language}-${offline.saved}-${hymnSort}`}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[styles.scroll, { paddingRight: 28 }]}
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
          // @ts-ignore
          estimatedItemSize={93}
          drawDistance={800}
          ListHeaderComponent={
            <View style={[styles.searchCluster, { marginTop: 0 }]}>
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
                    setScrollFraction(0);
                    latestScrubFraction.current = 0;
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
                          <Text
                            style={[
                              styles.chipText,
                              { color: theme.onPrimary },
                            ]}
                          >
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
                          <Text
                            style={[
                              styles.chipText,
                              { color: theme.onSurface },
                            ]}
                          >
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
                          <Text
                            style={[
                              styles.chipText,
                              { color: theme.onSurface },
                            ]}
                          >
                            {displayLabel}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          }
          renderItem={({ item: hymn }) => (
            <View key={hymn.id}>
              <HymnRowLink
                hymn={hymn}
                href={`/hymn/${hymn.id}`}
                style={styles.listItem}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.listNum, { color: theme.primary }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                >
                  {hymn.number}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.listTitle, { color: theme.onSurface }]}>
                    {hymn.title}
                  </Text>
                  <Text
                    style={[
                      styles.listTags,
                      { color: theme.onSurfaceVariant, opacity: 0.7 },
                    ]}
                  >
                    {translateCategories(hymn.categories, language)}
                  </Text>
                </View>
                {renderHymnBadges(hymn.id)}
              </HymnRowLink>
              <View
                style={[styles.divider, { backgroundColor: theme.outlineVariant + '1A' }]}
              />
            </View>
          )}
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
                style={{ height: Math.max(32, insets.bottom + (currentHymnId ? 100 : 20)) }}
              />
            </View>
          }
        />

        {totalHymns > 10 && !isSearchActive && (
          <View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={
              t.hymnsHymnNumberScroller
            }
            accessibilityValue={{ text: scrollerLabel }}
            style={[
              styles.sliderContainer,
              {
                bottom: hymnsScrollerBottom,
                opacity: sliderVisible ? 1 : 0.35,
              },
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
              <View
                style={[
                  styles.sliderActiveLine,
                  {
                    backgroundColor: isDarkMode ? '#ffffff' : '#6e1619',
                    height: Math.max(12, scrollFraction * sliderTrackHeight),
                  },
                ]}
              />
            </View>
            {Platform.OS === 'ios' ? (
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
                  {scrollerLabel}
                </Text>
              </GlassSurface>
            ) : (
              <View
                style={[
                  styles.sliderPositionAndroidPill,
                  { backgroundColor: theme.surfaceVariants.containerHighest },
                ]}
              >
                <Text
                  style={[
                    styles.sliderPositionPillText,
                    { color: theme.primary },
                  ]}
                >
                  {scrollerLabel}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  // `indiceBody` starts directly below the full-width [Todos | Himnos | Estribillos | Coritos] pill strip,
  // so only a small top breathing gap is needed above the A–Z glass capsule.
  const scrubberTopClearance = 8;
  const scrubberBottomClearance =
    bottomNavClearance + (activeMiniPlayer ? resolvedMiniPlayerHeight + 14 : 10);
  const scrubberAvailableHeight =
    indiceBodyHeight > 0
      ? Math.max(240, indiceBodyHeight - scrubberTopClearance - scrubberBottomClearance)
      : 480;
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
                  setTimeout(() => {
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

    return (
      <View style={styles.flex1}>
        {indiceToggleHeader}
        <View
          style={styles.indiceBody}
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
              extraData={`${language}-${offline.saved}-${indiceSection}`}
              keyExtractor={(item, index) =>
                item.type +
                '_' +
                (item.section || 'none') +
                '_' +
                (item.letter || item.hymn?.id || index)
              }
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
                const isSaved = offline.savedIds.has(String(item.hymn.id));
                return (
                  <IndiceHymnRow
                    hymn={item.hymn}
                    rowHeight={44 * fontScale}
                    isSaved={isSaved}
                    showChorusPrefix={indiceSection === 'todos'}
                    textColor={theme.onSurface}
                    primaryColor={theme.primary}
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
            </View>
          )}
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
  scroll: { paddingHorizontal: 16, paddingTop: 8 },
  searchCluster: { marginBottom: 30 },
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
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 20,
  },
  listNum: {
    ...fonts.bold,
    fontSize: 24,
    width: 56,
    fontVariant: ['tabular-nums'],
  },
  listTitle: {
    ...fonts.regularItalic,
    fontSize: 20,
    marginBottom: 4,
    lineHeight: 26,
  },
  listTags: {
    ...fonts.sansRegular,
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  savedBadgePill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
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
  indiceSavedIcon: {
    marginLeft: 6,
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
    maxWidth: '72%',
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
