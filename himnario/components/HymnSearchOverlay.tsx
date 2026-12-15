/**
 * HymnSearchOverlay — Zero-lag, virtualized search experience for EBP App.
 *
 * Performance design (YouTube Music / Apple Music pattern):
 * - Memoized subtree decoupled from live keystroke state so typing stays locked at 120 Hz.
 * - Single virtualized `<FlashList>` mounting only the ~10 visible rows (never 655 rows at once).
 * - Lightweight `SearchResultRow` (no per-row UIMenu / Link.Preview allocations during typing).
 * - Lazy on-demand lyric snippet extraction (`extractLyricSnippet`) only for visible rows.
 * - Clean Discovery empty state (never shows "No results" before typing) + Filter-Rescue &
 *   "Did you mean?" recovery on genuinely empty searches.
 */
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { FlashList } from '@shopify/flash-list';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import {
  useLanguage,
  translateCategory,
  translateCategories,
} from '../context/LanguageContext';
import { hasHymnAudio } from '../data/audioRegistry';
import { TOP_HYMNS_FILTER } from '../utils/topHymns';
import {
  extractLyricSnippet,
  segmentTextByRanges,
  type SearchResult,
} from '../utils/search-engine';
import * as Haptics from '../utils/haptics';
import {
  getRecentSearchKey,
  type RecentSearchEntry,
} from '../utils/recentSearches';
import AppMenuIcon from './AppMenuIcon';
import GlassCloseButton from './GlassCloseButton';

const SYSTEM_FONT = Platform.OS === 'ios' ? undefined : 'sans-serif';
const SEARCH_DEBOUNCE_MS = 85;

export interface HymnSearchBarHandle {
  focus: () => void;
  blur: () => void;
  setDraft: (value: string, commitImmediate?: boolean) => void;
}

export interface HymnSearchBarProps {
  isSearchActive: boolean;
  placeholder: string;
  closeLabel: string;
  clearLabel: string;
  onFocusChange: (focused: boolean) => void;
  onCommitQuery: (query: string) => void;
  onSubmitQuery: (query: string) => void;
  onCancelSearch: () => void;
}

/**
 * Isolated local-state search input bar.
 * Typing updates ONLY this lightweight component (0 ms main-list or root-context work),
 * while committing debounced/instant queries to the virtualized overlay via startTransition.
 */
export const HymnSearchBar = React.memo(
  forwardRef<HymnSearchBarHandle, HymnSearchBarProps>(function HymnSearchBar(
    {
      isSearchActive,
      placeholder,
      closeLabel,
      clearLabel,
      onFocusChange,
      onCommitQuery,
      onSubmitQuery,
      onCancelSearch,
    },
    ref,
  ) {
    const { theme, isDarkMode } = useTheme();
    const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [draft, setDraftState] = useState('');
    const [focused, setFocused] = useState(false);

    const clearTimer = useCallback(() => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    }, []);

    useEffect(() => clearTimer, [clearTimer]);

    const scheduleCommit = useCallback(
      (nextText: string, immediate = false) => {
        clearTimer();
        const trimmed = nextText.trim();
        // Clearing or typing a pure hymn number commits immediately (< 1 ms lookup).
        if (immediate || !trimmed || /^\d{1,3}$/.test(trimmed)) {
          onCommitQuery(nextText);
          return;
        }
        debounceRef.current = setTimeout(() => {
          debounceRef.current = null;
          onCommitQuery(nextText);
        }, SEARCH_DEBOUNCE_MS);
      },
      [clearTimer, onCommitQuery],
    );

    useImperativeHandle(
      ref,
      () => ({
        focus: () => inputRef.current?.focus(),
        blur: () => inputRef.current?.blur(),
        setDraft: (value: string, commitImmediate = true) => {
          setDraftState(value);
          scheduleCommit(value, commitImmediate);
        },
      }),
      [scheduleCommit],
    );

    const handleChangeText = useCallback(
      (text: string) => {
        setDraftState(text);
        scheduleCommit(text, false);
      },
      [scheduleCommit],
    );

    const handleClearTextOnly = useCallback(() => {
      Haptics.haptic.selection();
      clearTimer();
      setDraftState('');
      onCommitQuery('');
      inputRef.current?.focus();
    }, [clearTimer, onCommitQuery]);

    const handleCancelPress = useCallback(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      clearTimer();
      setDraftState('');
      inputRef.current?.blur();
      onCancelSearch();
    }, [clearTimer, onCancelSearch]);

    const handleSubmit = useCallback(() => {
      clearTimer();
      onCommitQuery(draft);
      onSubmitQuery(draft);
    }, [clearTimer, draft, onCommitQuery, onSubmitQuery]);

    const pillBg = isDarkMode
      ? focused
        ? 'rgba(255,255,255,0.13)'
        : 'rgba(255,255,255,0.095)'
      : focused
        ? 'rgba(23,18,17,0.075)'
        : 'rgba(23,18,17,0.055)';
    const pillBorder = isDarkMode
      ? focused
        ? 'rgba(255,255,255,0.18)'
        : 'rgba(255,255,255,0.06)'
      : focused
        ? theme.primary + '38'
        : 'rgba(23,18,17,0.06)';
    const placeholderColor = isDarkMode
      ? 'rgba(255,255,255,0.52)'
      : 'rgba(23,18,17,0.46)';
    const leadingIconColor = focused
      ? isDarkMode
        ? '#FFFFFF'
        : theme.primary
      : isDarkMode
        ? 'rgba(255,255,255,0.62)'
        : 'rgba(23,18,17,0.50)';

    return (
      <View style={styles.searchBarRowOuter}>
        <View
          style={[
            styles.searchPill,
            {
              backgroundColor: pillBg,
              borderColor: pillBorder,
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => inputRef.current?.focus()}
            activeOpacity={0.5}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.searchLeadingIcon}
          >
            <AppMenuIcon
              ios="magnifyingglass"
              android="search"
              size={17}
              weight="medium"
              color={leadingIconColor}
            />
          </TouchableOpacity>

          <TextInput
            ref={inputRef}
            placeholder={placeholder}
            placeholderTextColor={placeholderColor}
            style={[styles.searchInput, { color: theme.onSurface }]}
            value={draft}
            onChangeText={handleChangeText}
            onFocus={() => {
              setFocused(true);
              onFocusChange(true);
            }}
            onBlur={() => {
              setFocused(false);
              onFocusChange(false);
            }}
            onSubmitEditing={handleSubmit}
            returnKeyType="search"
            autoCorrect={true}
            spellCheck={true}
            keyboardAppearance={isDarkMode ? 'dark' : 'light'}
            enablesReturnKeyAutomatically={true}
          />

          {draft.length > 0 ? (
            <TouchableOpacity
              onPress={handleClearTextOnly}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={clearLabel}
              style={styles.clearBtn}
            >
              <AppMenuIcon
                ios="xmark.circle.fill"
                android="cancel"
                size={18}
                color={isDarkMode ? 'rgba(255,255,255,0.55)' : 'rgba(23,18,17,0.38)'}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        {isSearchActive ? (
          <GlassCloseButton
            onPress={handleCancelPress}
            accessibilityLabel={closeLabel}
            size={40}
          />
        ) : null}
      </View>
    );
  }),
);

export interface HymnSearchOverlayProps {
  query: string;
  searchFilter: string;
  isTopFilter: boolean;
  topLoading: boolean;
  currentFilters: string[];
  himnosHits: SearchResult<any>[];
  estribillosHits: SearchResult<any>[];
  unfilteredTotalCount: number;
  didYouMeanHymns: any[];
  activeSubTab: 'himnos' | 'estribillos' | 'indice';
  recentEntries: RecentSearchEntry[];
  resolveRecentHymnTitle?: (id: string, fallback: string) => string;
  savedIds: ReadonlySet<string>;
  bottomClearance: number;
  onSelectFilter: (filter: string) => void;
  onSelectHymn: (hymn: any) => void;
  onPlayHymn: (hymn: any) => void;
  onSelectRecentHymn: (hymnId: string) => void;
  onSelectRecentQuery: (term: string) => void;
  onRemoveRecent: (key: string) => void;
  onClearRecent: () => void;
  onClearQuery: () => void;
  onResetFilter: () => void;
  onDismissOverlay: () => void;
}

type SearchListItem =
  | { kind: 'number-jump'; key: string; hymn: any }
  | { kind: 'summary'; key: string; total: number }
  | {
      kind: 'section-header';
      key: string;
      title: string;
      count: number;
      icon: 'music' | 'chorus';
    }
  | {
      kind: 'result-row';
      key: string;
      result: SearchResult<any>;
      isFirst: boolean;
      isLast: boolean;
    };

const HighlightedText = React.memo(function HighlightedText({
  text,
  query,
  style,
  highlightColor,
  numberOfLines,
}: {
  text: string;
  query: string;
  style: any;
  highlightColor: string;
  numberOfLines?: number;
}) {
  const segments = useMemo(() => segmentTextByRanges(text, query), [text, query]);
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {segments.map((seg, idx) =>
        seg.highlight ? (
          <Text
            key={idx}
            style={{
              backgroundColor: highlightColor,
              ...fonts.boldItalic,
            }}
          >
            {seg.text}
          </Text>
        ) : (
          <Text key={idx}>{seg.text}</Text>
        ),
      )}
    </Text>
  );
});

interface SearchResultRowProps {
  result: SearchResult<any>;
  query: string;
  isFirst: boolean;
  isLast: boolean;
  isSaved: boolean;
  highlightBg: string;
  isDarkMode: boolean;
  theme: any;
  language: 'es' | 'en';
  inLyricsLabel: string;
  quickPlayLabel: string;
  onSelectHymn: (hymn: any) => void;
  onPlayHymn: (hymn: any) => void;
}

const SearchResultRow = React.memo(function SearchResultRow({
  result,
  query,
  isFirst,
  isLast,
  isSaved,
  highlightBg,
  isDarkMode,
  theme,
  language,
  inLyricsLabel,
  quickPlayLabel,
  onSelectHymn,
  onPlayHymn,
}: SearchResultRowProps) {
  const { hymn, matchedInLyrics } = result;
  const idStr = String(hymn.id);
  const canPlay = hasHymnAudio(idStr);

  // Compute lyric snippet lazily ONLY for mounted visible rows (zero off-screen cost).
  const displaySnippet = useMemo(() => {
    if (result.snippet) return result.snippet;
    if (matchedInLyrics && query) {
      return extractLyricSnippet(hymn.lyrics, query);
    }
    return '';
  }, [result.snippet, matchedInLyrics, hymn.lyrics, query]);

  return (
    <Pressable
      onPress={() => onSelectHymn(hymn)}
      style={({ pressed }) => [
        styles.resultRow,
        {
          backgroundColor: isDarkMode
            ? theme.surfaceVariants.containerLow
            : theme.surfaceVariants.containerLowest,
          borderTopLeftRadius: isFirst ? 16 : 0,
          borderTopRightRadius: isFirst ? 16 : 0,
          borderBottomLeftRadius: isLast ? 16 : 0,
          borderBottomRightRadius: isLast ? 16 : 0,
          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: theme.outlineVariant + '38',
          marginBottom: isLast ? 20 : 0,
          opacity: pressed ? 0.72 : 1,
        },
      ]}
    >
      <Text
        style={[styles.resultNum, { color: theme.primary }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {hymn.number}
      </Text>

      <View style={styles.resultBody}>
        <HighlightedText
          text={hymn.title}
          query={query}
          highlightColor={highlightBg}
          numberOfLines={1}
          style={[styles.resultTitle, { color: theme.onSurface }]}
        />

        {displaySnippet ? (
          <View style={styles.snippetWrap}>
            {matchedInLyrics ? (
              <View
                style={[
                  styles.inLyricsPill,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.08)'
                      : 'rgba(110,22,25,0.08)',
                  },
                ]}
              >
                <Text style={[styles.inLyricsText, { color: theme.primary }]}>
                  {inLyricsLabel}
                </Text>
              </View>
            ) : null}
            <HighlightedText
              text={displaySnippet}
              query={query}
              highlightColor={highlightBg}
              numberOfLines={2}
              style={[styles.resultSnippet, { color: theme.onSurfaceVariant }]}
            />
          </View>
        ) : hymn.categories ? (
          <Text
            style={[styles.resultCategories, { color: theme.onSurfaceVariant + 'AA' }]}
            numberOfLines={1}
          >
            {translateCategories(hymn.categories, language)}
          </Text>
        ) : null}
      </View>

      <View style={styles.rowRight}>
        {isSaved ? (
          <View
            style={[
              styles.savedDot,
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
        ) : null}

        {canPlay ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              Haptics.haptic.tap();
              onPlayHymn(hymn);
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={quickPlayLabel}
            style={({ pressed }) => [
              styles.quickPlayBtn,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(255,255,255,0.09)'
                  : 'rgba(110,22,25,0.09)',
                opacity: pressed ? 0.65 : 1,
                transform: [{ scale: pressed ? 0.92 : 1 }],
              },
            ]}
          >
            <AppMenuIcon
              ios="play.fill"
              android="play-arrow"
              size={12}
              color={theme.primary}
            />
          </Pressable>
        ) : (
          <View style={styles.chevronWrap}>
            <AppMenuIcon
              ios="chevron.right"
              android="chevron-right"
              size={13}
              weight="semibold"
              color={theme.outlineVariant}
            />
          </View>
        )}
      </View>
    </Pressable>
  );
});

const SearchCategoryChips = React.memo(function SearchCategoryChips({
  currentFilters,
  searchFilter,
  onSelectFilter,
}: {
  currentFilters: string[];
  searchFilter: string;
  onSelectFilter: (filter: string) => void;
}) {
  const { theme, isDarkMode } = useTheme();
  const { t, language } = useLanguage();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  return (
    <View style={styles.chipsWrap}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContent}
        keyboardShouldPersistTaps="handled"
      >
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
              key={`search-chip-${f}`}
              onPress={() => {
                Haptics.haptic.selection();
                onSelectFilter(f);
                scrollRef.current?.scrollTo({ x: 0, animated: true });
              }}
              style={({ pressed }) => [
                styles.chipTouch,
                pressed && { opacity: 0.72, transform: [{ scale: 0.97 }] },
              ]}
            >
              <View
                style={[
                  styles.chip,
                  active
                    ? { backgroundColor: theme.primary }
                    : {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.08)'
                          : 'rgba(23,18,17,0.055)',
                      },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: active
                        ? theme.onPrimary
                        : isDarkMode
                          ? 'rgba(255,255,255,0.86)'
                          : theme.onSurface,
                    },
                  ]}
                >
                  {displayLabel}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

function HymnSearchOverlayInner({
  query,
  searchFilter,
  isTopFilter,
  topLoading,
  currentFilters,
  himnosHits,
  estribillosHits,
  unfilteredTotalCount,
  didYouMeanHymns,
  activeSubTab,
  recentEntries,
  resolveRecentHymnTitle,
  savedIds,
  bottomClearance,
  onSelectFilter,
  onSelectHymn,
  onPlayHymn,
  onSelectRecentHymn,
  onSelectRecentQuery,
  onRemoveRecent,
  onClearRecent,
  onClearQuery,
  onResetFilter,
  onDismissOverlay,
}: HymnSearchOverlayProps) {
  const { theme, isDarkMode } = useTheme();
  const { t, language } = useLanguage();

  const trimmedQuery = query.trim();
  const isAllFilter = searchFilter === 'Todos' || searchFilter === 'All';
  const totalResults = himnosHits.length + estribillosHits.length;
  const isDiscoveryState = !trimmedQuery && isAllFilter;
  const highlightBg = isDarkMode
    ? 'rgba(255, 214, 102, 0.24)'
    : 'rgba(110, 22, 25, 0.14)';

  const activeFilterLabel = useMemo(() => {
    if (isAllFilter) return t.filterAll;
    if (isTopFilter) return t.hymnsMostLiked;
    return translateCategory(searchFilter, language);
  }, [isAllFilter, isTopFilter, searchFilter, language, t.filterAll, t.hymnsMostLiked]);

  // Flatten grouped results into a single virtualized FlashList feed.
  const listData = useMemo<SearchListItem[]>(() => {
    if (totalResults === 0) return [];
    const rows: SearchListItem[] = [];

    if (/^\d{1,3}$/.test(trimmedQuery)) {
      const exactMatch = himnosHits.find(
        (r) => String(r.hymn.number) === trimmedQuery,
      );
      if (exactMatch) {
        rows.push({
          kind: 'number-jump',
          key: `jump-${exactMatch.hymn.id}`,
          hymn: exactMatch.hymn,
        });
      }
    }

    rows.push({
      kind: 'summary',
      key: 'summary',
      total: totalResults,
    });

    const appendSection = (
      items: SearchResult<any>[],
      title: string,
      icon: 'music' | 'chorus',
      prefix: string,
    ) => {
      if (items.length === 0) return;
      rows.push({
        kind: 'section-header',
        key: `sec-${prefix}`,
        title,
        count: items.length,
        icon,
      });
      for (let i = 0; i < items.length; i++) {
        rows.push({
          kind: 'result-row',
          key: `${prefix}-${items[i].hymn.id}`,
          result: items[i],
          isFirst: i === 0,
          isLast: i === items.length - 1,
        });
      }
    };

    if (activeSubTab === 'estribillos') {
      appendSection(estribillosHits, t.sectionEstribillos || 'Estribillos', 'chorus', 'e');
      appendSection(himnosHits, t.sectionHimnos || 'Himnos', 'music', 'h');
    } else {
      appendSection(himnosHits, t.sectionHimnos || 'Himnos', 'music', 'h');
      appendSection(estribillosHits, t.sectionEstribillos || 'Estribillos', 'chorus', 'e');
    }

    return rows;
  }, [
    totalResults,
    trimmedQuery,
    himnosHits,
    estribillosHits,
    activeSubTab,
    t.sectionHimnos,
    t.sectionEstribillos,
  ]);

  const countLabel =
    totalResults === 1
      ? t.searchResultsCount_one || (language === 'es' ? 'resultado' : 'result')
      : t.searchResultsCount_other || (language === 'es' ? 'resultados' : 'results');

  return (
    <View style={styles.root}>
      {/* Frosted backdrop */}
      <Pressable
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor:
              Platform.OS === 'android'
                ? isDarkMode
                  ? 'rgba(1,1,1,0.97)'
                  : 'rgba(252,249,242,0.97)'
                : isDarkMode
                  ? 'rgba(1,1,1,0.74)'
                  : 'rgba(252,249,242,0.80)',
          },
        ]}
        onPress={onDismissOverlay}
      >
        <BlurView
          intensity={Platform.OS === 'ios' ? 60 : 100}
          tint={isDarkMode ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      </Pressable>

      <View style={styles.contentLayer}>
        <SearchCategoryChips
          currentFilters={currentFilters}
          searchFilter={searchFilter}
          onSelectFilter={onSelectFilter}
        />

        {totalResults > 0 ? (
          <View style={styles.flex1}>
            <FlashList
              data={listData}
              keyExtractor={(item) => item.key}
              getItemType={(item) => item.kind}
              extraData={`${trimmedQuery}-${savedIds.size}-${isDarkMode}`}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingTop: 6,
                paddingBottom: bottomClearance + 220,
              }}
              renderItem={({ item }) => {
                if (item.kind === 'number-jump') {
                  return (
                    <Pressable
                      onPress={() => {
                        Haptics.haptic.tap();
                        onSelectHymn(item.hymn);
                      }}
                      style={({ pressed }) => [
                        styles.numberJumpCard,
                        {
                          backgroundColor: theme.primary,
                          opacity: pressed ? 0.86 : 1,
                          transform: [{ scale: pressed ? 0.99 : 1 }],
                        },
                      ]}
                    >
                      <View style={styles.numberJumpBody}>
                        <Text
                          style={[
                            styles.numberJumpEyebrow,
                            { color: theme.onPrimary },
                          ]}
                        >
                          {t.openHymnNumber.replace('{n}', String(item.hymn.number))}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[styles.numberJumpTitle, { color: theme.onPrimary }]}
                        >
                          {item.hymn.title}
                        </Text>
                      </View>
                      <AppMenuIcon
                        ios="arrow.right.circle.fill"
                        android="arrow-circle-right"
                        size={24}
                        color={theme.onPrimary}
                      />
                    </Pressable>
                  );
                }

                if (item.kind === 'summary') {
                  return (
                    <View style={styles.summaryWrap}>
                      <View
                        style={[
                          styles.summaryPill,
                          {
                            backgroundColor: isDarkMode
                              ? 'rgba(255,255,255,0.08)'
                              : 'rgba(110,22,25,0.08)',
                          },
                        ]}
                      >
                        <Text style={[styles.summaryText, { color: theme.primary }]}>
                          {`${item.total} ${countLabel}`}
                        </Text>
                      </View>
                    </View>
                  );
                }

                if (item.kind === 'section-header') {
                  return (
                    <View style={styles.sectionHeader}>
                      <AppMenuIcon
                        ios={item.icon === 'music' ? 'music.note' : 'text.quote'}
                        android={item.icon === 'music' ? 'music-note' : 'queue-music'}
                        size={15}
                        weight="semibold"
                        color={theme.primary}
                      />
                      <Text style={[styles.sectionTitle, { color: theme.primary }]}>
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.sectionCount,
                          { color: theme.onSurfaceVariant },
                        ]}
                      >
                        {item.count}
                      </Text>
                      <View
                        style={[
                          styles.sectionRule,
                          { backgroundColor: theme.primary + '2B' },
                        ]}
                      />
                    </View>
                  );
                }

                return (
                  <SearchResultRow
                    result={item.result}
                    query={trimmedQuery}
                    isFirst={item.isFirst}
                    isLast={item.isLast}
                    isSaved={savedIds.has(String(item.result.hymn.id))}
                    highlightBg={highlightBg}
                    isDarkMode={isDarkMode}
                    theme={theme}
                    language={language}
                    inLyricsLabel={t.searchInLyricsTag}
                    quickPlayLabel={t.searchQuickPlay}
                    onSelectHymn={onSelectHymn}
                    onPlayHymn={onPlayHymn}
                  />
                );
              }}
            />
          </View>
        ) : isDiscoveryState ? (
          /* ── Minimal Apple Music / Spotify Discovery State (Recents rows only) ── */
          <ScrollView
            style={styles.flex1}
            contentContainerStyle={[
              styles.discoveryScroll,
              { paddingBottom: bottomClearance + 220 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {recentEntries.length > 0 ? (
              <View style={styles.recentListBlock}>
                <View style={styles.discoveryHeader}>
                  <Text
                    style={[
                      styles.discoveryHeading,
                      { color: theme.onSurfaceVariant },
                    ]}
                  >
                    {t.searchRecentHeading}
                  </Text>
                  <Pressable onPress={onClearRecent} hitSlop={10}>
                    <Text style={[styles.discoveryAction, { color: theme.primary }]}>
                      {t.clearRecentSearches}
                    </Text>
                  </Pressable>
                </View>

                {recentEntries.map((entry, idx) => {
                  const entryKey = getRecentSearchKey(entry);
                  const isHymn = entry.type === 'hymn';
                  const displayTitle = isHymn
                    ? resolveRecentHymnTitle
                      ? resolveRecentHymnTitle(entry.id, entry.title)
                      : entry.title
                    : entry.term;
                  const showDivider = idx < recentEntries.length - 1;

                  return (
                    <View key={entryKey}>
                      <View style={styles.recentRowOuter}>
                        <Pressable
                          onPress={() => {
                            Haptics.haptic.selection();
                            if (isHymn) {
                              onSelectRecentHymn(entry.id);
                            } else {
                              onSelectRecentQuery(entry.term);
                            }
                          }}
                          style={({ pressed }) => [
                            styles.recentRowMain,
                            pressed && { opacity: 0.62 },
                          ]}
                        >
                          {isHymn ? (
                            <View
                              style={[
                                styles.recentNumBadge,
                                {
                                  backgroundColor: isDarkMode
                                    ? 'rgba(255,255,255,0.09)'
                                    : 'rgba(110,22,25,0.08)',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.recentNumText,
                                  { color: isDarkMode ? '#FCF9F2' : theme.primary },
                                ]}
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.72}
                              >
                                {entry.isChorus ? `E${entry.number}` : entry.number}
                              </Text>
                            </View>
                          ) : (
                            <View style={styles.recentIconSlot}>
                              <AppMenuIcon
                                ios="clock.arrow.circlepath"
                                android="history"
                                size={16}
                                color={theme.onSurfaceVariant}
                              />
                            </View>
                          )}

                          <Text
                            style={[
                              isHymn ? styles.recentRowHymnTitle : styles.recentRowQueryText,
                              { color: theme.onSurface },
                            ]}
                            numberOfLines={1}
                          >
                            {displayTitle}
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() => {
                            Haptics.haptic.selection();
                            onRemoveRecent(entryKey);
                          }}
                          hitSlop={10}
                          accessibilityRole="button"
                          accessibilityLabel={t.searchRemoveRecent}
                          style={({ pressed }) => [
                            styles.recentRowRemoveBtn,
                            pressed && { opacity: 0.45 },
                          ]}
                        >
                          <AppMenuIcon
                            ios="xmark"
                            android="close"
                            size={13}
                            weight="medium"
                            color={
                              isDarkMode
                                ? 'rgba(255,255,255,0.44)'
                                : 'rgba(23,18,17,0.38)'
                            }
                          />
                        </Pressable>
                      </View>

                      {showDivider ? (
                        <View
                          style={[
                            styles.recentRowDivider,
                            {
                              backgroundColor: isDarkMode
                                ? 'rgba(255,255,255,0.08)'
                                : 'rgba(23,18,17,0.07)',
                            },
                          ]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.quietEmptyHint}>
                <AppMenuIcon
                  ios="magnifyingglass"
                  android="search"
                  size={22}
                  color={
                    isDarkMode
                      ? 'rgba(255,255,255,0.36)'
                      : 'rgba(23,18,17,0.34)'
                  }
                />
                <Text style={[styles.quietEmptyText, { color: theme.onSurfaceVariant }]}>
                  {t.searchDiscoverySub}
                </Text>
              </View>
            )}
          </ScrollView>
        ) : (
          /* ── Upgraded "No Results" State (with Filter-Rescue & Did-You-Mean) ── */
          <ScrollView
            style={styles.flex1}
            contentContainerStyle={[
              styles.noResultsScroll,
              { paddingBottom: bottomClearance + 220 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.emblemOuter,
                {
                  backgroundColor: isDarkMode
                    ? 'rgba(255,255,255,0.045)'
                    : 'rgba(110,22,25,0.055)',
                },
              ]}
            >
              <View
                style={[
                  styles.emblemInner,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.085)'
                      : 'rgba(110,22,25,0.10)',
                  },
                ]}
              >
                {isTopFilter && topLoading ? (
                  <ActivityIndicator color={theme.primary} />
                ) : (
                  <AppMenuIcon
                    ios={isTopFilter && !trimmedQuery ? 'heart' : 'text.magnifyingglass'}
                    android={
                      isTopFilter && !trimmedQuery ? 'favorite-border' : 'manage-search'
                    }
                    size={30}
                    weight="medium"
                    color={theme.primary}
                  />
                )}
              </View>
            </View>

            <Text style={[styles.emptyTitle, { color: theme.onSurface }]}>
              {isTopFilter && !trimmedQuery
                ? t.hymnsMostLikedEmpty
                : t.hymnsNoResultsFound}
            </Text>

            <Text style={[styles.emptySub, { color: theme.onSurfaceVariant }]}>
              {isTopFilter && !trimmedQuery
                ? t.hymnsMostLikedEmptySub
                : trimmedQuery
                  ? t.searchNoResultsFor.replace('{q}', trimmedQuery)
                  : t.searchDiscoverySub}
            </Text>

            {/* Smart Filter Rescue: when a category chip is hiding real matches */}
            {!isAllFilter && unfilteredTotalCount > 0 ? (
              <View style={styles.rescueWrap}>
                <Text
                  style={[styles.rescueHint, { color: theme.onSurfaceVariant }]}
                >
                  {t.searchNoResultsFilteredHint.replace('{filter}', activeFilterLabel)}
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.haptic.tap();
                    onResetFilter();
                  }}
                  style={({ pressed }) => [
                    styles.primaryActionBtn,
                    {
                      backgroundColor: theme.primary,
                      opacity: pressed ? 0.84 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.primaryActionText, { color: theme.onPrimary }]}>
                    {unfilteredTotalCount === 1
                      ? t.searchSeeAllResultOne
                      : t.searchSeeAllResults.replace(
                          '{n}',
                          String(unfilteredTotalCount),
                        )}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {/* "Did you mean...?" relaxed typo suggestions */}
            {didYouMeanHymns.length > 0 ? (
              <View style={styles.didYouMeanBlock}>
                <Text
                  style={[
                    styles.discoveryHeading,
                    {
                      color: theme.onSurfaceVariant,
                      textAlign: 'center',
                      marginBottom: 10,
                    },
                  ]}
                >
                  {t.searchDidYouMean}
                </Text>
                {didYouMeanHymns.map((hymn, idx) => (
                  <Pressable
                    key={`dym-${hymn.id}`}
                    onPress={() => {
                      Haptics.haptic.tap();
                      onSelectHymn(hymn);
                    }}
                    style={({ pressed }) => [
                      styles.dymRow,
                      {
                        backgroundColor: isDarkMode
                          ? theme.surfaceVariants.containerLow
                          : theme.surfaceVariants.containerLowest,
                        borderTopLeftRadius: idx === 0 ? 14 : 0,
                        borderTopRightRadius: idx === 0 ? 14 : 0,
                        borderBottomLeftRadius:
                          idx === didYouMeanHymns.length - 1 ? 14 : 0,
                        borderBottomRightRadius:
                          idx === didYouMeanHymns.length - 1 ? 14 : 0,
                        borderBottomWidth:
                          idx < didYouMeanHymns.length - 1
                            ? StyleSheet.hairlineWidth
                            : 0,
                        borderBottomColor: theme.outlineVariant + '38',
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.dymNum, { color: theme.primary }]}>
                      {hymn.number}
                    </Text>
                    <Text
                      style={[styles.dymTitle, { color: theme.onSurface }]}
                      numberOfLines={1}
                    >
                      {hymn.title}
                    </Text>
                    <AppMenuIcon
                      ios="chevron.right"
                      android="chevron-right"
                      size={13}
                      color={theme.outlineVariant}
                    />
                  </Pressable>
                ))}
              </View>
            ) : null}

            {/* 1-tap Clear Search pill */}
            {trimmedQuery.length > 0 ? (
              <Pressable
                onPress={() => {
                  Haptics.haptic.selection();
                  onClearQuery();
                }}
                style={({ pressed }) => [
                  styles.secondaryActionBtn,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.09)'
                      : 'rgba(110,22,25,0.09)',
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <AppMenuIcon
                  ios="arrow.counterclockwise"
                  android="refresh"
                  size={14}
                  weight="semibold"
                  color={theme.primary}
                />
                <Text style={[styles.secondaryActionText, { color: theme.primary }]}>
                  {t.searchClearText}
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const HymnSearchOverlay = React.memo(HymnSearchOverlayInner);
export default HymnSearchOverlay;

const styles = StyleSheet.create({
  searchBarRowOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    height: 44,
  },
  searchLeadingIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: SYSTEM_FONT,
    fontWeight: '400',
    fontSize: 16,
    letterSpacing: -0.15,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
    marginLeft: 4,
  },
  root: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  contentLayer: {
    flex: 1,
    zIndex: 10,
  },
  chipsWrap: {
    paddingTop: 6,
    paddingBottom: 8,
  },
  chipsContent: {
    paddingHorizontal: 16,
    gap: 7,
    alignItems: 'center',
  },
  chipTouch: {
    borderRadius: 999,
  },
  chip: {
    height: 32,
    paddingHorizontal: 13,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: -0.15,
  },
  numberJumpCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 16,
    borderCurve: 'continuous',
    marginBottom: 14,
  },
  numberJumpBody: {
    flex: 1,
    marginRight: 10,
  },
  numberJumpEyebrow: {
    ...fonts.sansBold,
    fontSize: 11.5,
    letterSpacing: 0.4,
    opacity: 0.85,
    fontVariant: ['tabular-nums'],
  },
  numberJumpTitle: {
    ...fonts.bold,
    fontSize: 17,
    marginTop: 2,
  },
  summaryWrap: {
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryPill: {
    paddingHorizontal: 13,
    paddingVertical: 4,
    borderRadius: 999,
  },
  summaryText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 2,
    gap: 7,
  },
  sectionTitle: {
    ...fonts.sansBold,
    fontSize: 12.5,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  sectionCount: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    opacity: 0.65,
    fontVariant: ['tabular-nums'],
  },
  sectionRule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    marginLeft: 6,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderCurve: 'continuous',
  },
  resultNum: {
    ...fonts.bold,
    fontSize: 20,
    width: 46,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  resultBody: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
  },
  resultTitle: {
    ...fonts.regularItalic,
    fontSize: 17,
    lineHeight: 22,
  },
  snippetWrap: {
    marginTop: 3,
    gap: 2,
  },
  inLyricsPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    marginBottom: 1,
  },
  inLyricsText: {
    ...fonts.sansBold,
    fontSize: 9.5,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  resultSnippet: {
    ...fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
  },
  resultCategories: {
    ...fonts.sansRegular,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  savedDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPlayBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronWrap: {
    paddingLeft: 4,
  },
  discoveryScroll: {
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  recentListBlock: {
    marginBottom: 16,
  },
  discoveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  discoveryHeading: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  discoveryAction: {
    ...fonts.sansMedium,
    fontSize: 13.5,
  },
  recentRowOuter: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  recentRowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    gap: 12,
  },
  recentNumBadge: {
    width: 38,
    height: 30,
    borderRadius: 9,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  recentNumText: {
    ...fonts.bold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  recentIconSlot: {
    width: 38,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentRowHymnTitle: {
    flex: 1,
    ...fonts.sansMedium,
    fontSize: 15.5,
    letterSpacing: -0.15,
  },
  recentRowQueryText: {
    flex: 1,
    ...fonts.sansRegular,
    fontSize: 15.5,
    letterSpacing: -0.1,
  },
  recentRowRemoveBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  recentRowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 50,
  },
  quietEmptyHint: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 56,
    paddingHorizontal: 28,
    gap: 10,
  },
  quietEmptyText: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 270,
    opacity: 0.72,
  },
  noResultsScroll: {
    alignItems: 'center',
    paddingTop: 52,
    paddingHorizontal: 22,
  },
  emblemOuter: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emblemInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...fonts.sansSemiBold,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  emptySub: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 300,
    opacity: 0.78,
  },
  rescueWrap: {
    alignItems: 'center',
    marginTop: 18,
    gap: 10,
  },
  rescueHint: {
    ...fonts.sansRegular,
    fontSize: 13,
    textAlign: 'center',
  },
  primaryActionBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
  },
  primaryActionText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
  didYouMeanBlock: {
    width: '100%',
    marginTop: 22,
  },
  dymRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderCurve: 'continuous',
    gap: 10,
  },
  dymNum: {
    ...fonts.bold,
    fontSize: 16,
    width: 38,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  dymTitle: {
    ...fonts.regularItalic,
    fontSize: 16,
    flex: 1,
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  secondaryActionText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
});
