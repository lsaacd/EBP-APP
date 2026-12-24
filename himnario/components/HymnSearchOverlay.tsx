/**
 * HymnSearchOverlay — Zero-lag, calm native search experience for EBP App.
 *
 * Design principles (Code with Beto Oyelo / Endlessly + iOS Spotlight restraint):
 * - Memoized subtree decoupled from live keystroke state so typing stays locked at 120 Hz.
 * - Single virtualized `<FlashList>` mounting only visible rows.
 * - Minimal rows: bare tabular number (`E` prefix for estribillos), crisp single-line title,
 *   title-aligned hairline divider, and a single quiet trailing affordance (no number pill boxes,
 *   no redundant category tags, no offline download badges, no highlighter background boxes).
 * - Lyric snippet appears only when matched inside lyrics (no uppercase micro-badge).
 * - Calm Discovery (Recents) and No-Results states (no concentric AI icon circles).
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
import { useLanguage, translateCategory } from '../context/LanguageContext';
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

const IS_IOS = Platform.OS === 'ios';
const SYSTEM_FONT = IS_IOS ? undefined : 'sans-serif';
const SEARCH_DEBOUNCE_MS = 85;

function formatHymnNumber(hymn: { id: string | number; number: string | number }): string {
  const idStr = String(hymn.id);
  const numStr = String(hymn.number);
  if (idStr.startsWith('E') && !numStr.startsWith('E')) {
    return `E${numStr}`;
  }
  return numStr;
}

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
      ? 'rgba(255,255,255,0.10)'
      : 'rgba(118,118,128,0.11)';
    const mutedIconColor = isDarkMode
      ? 'rgba(235,235,245,0.52)'
      : 'rgba(60,60,67,0.52)';

    return (
      <View style={styles.searchBarRowOuter}>
        <View style={[styles.searchPill, { backgroundColor: pillBg }]}>
          <TouchableOpacity
            onPress={() => inputRef.current?.focus()}
            activeOpacity={0.5}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.searchLeadingIcon}
          >
            <AppMenuIcon
              ios="magnifyingglass"
              android="search"
              size={16}
              weight="medium"
              color={mutedIconColor}
            />
          </TouchableOpacity>

          <TextInput
            ref={inputRef}
            placeholder={placeholder}
            placeholderTextColor={mutedIconColor}
            style={[styles.searchInput, { color: theme.onSurface }]}
            value={draft}
            onChangeText={handleChangeText}
            onFocus={() => onFocusChange(true)}
            onBlur={() => onFocusChange(false)}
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
                size={17}
                color={mutedIconColor}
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
  savedIds?: ReadonlySet<string>;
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
  | {
      kind: 'section-header';
      key: string;
      title: string;
      isFirstSection: boolean;
    }
  | {
      kind: 'result-row';
      key: string;
      result: SearchResult<any>;
      isExactNumber: boolean;
      isLast: boolean;
    };

/**
 * Quiet typographic emphasis on matched substrings (bold weight + primary tint)
 * without highlighter background boxes.
 */
const HighlightedText = React.memo(function HighlightedText({
  text,
  query,
  style,
  matchColor,
  numberOfLines,
}: {
  text: string;
  query: string;
  style: any;
  matchColor: string;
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
              ...fonts.sansSemiBold,
              color: matchColor,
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
  isExactNumber: boolean;
  isLast: boolean;
  isDarkMode: boolean;
  theme: any;
  quickPlayLabel: string;
  onSelectHymn: (hymn: any) => void;
  onPlayHymn: (hymn: any) => void;
}

const SearchResultRow = React.memo(function SearchResultRow({
  result,
  query,
  isExactNumber,
  isLast,
  isDarkMode,
  theme,
  quickPlayLabel,
  onSelectHymn,
  onPlayHymn,
}: SearchResultRowProps) {
  const { hymn, matchedInLyrics } = result;
  const idStr = String(hymn.id);
  const numberLabel = formatHymnNumber(hymn);
  const canPlay = hasHymnAudio(idStr);

  // Compute lyric snippet lazily ONLY for mounted visible rows (zero off-screen cost).
  const displaySnippet = useMemo(() => {
    if (result.snippet) return result.snippet;
    if (matchedInLyrics && query) {
      return extractLyricSnippet(hymn.lyrics, query);
    }
    return '';
  }, [result.snippet, matchedInLyrics, hymn.lyrics, query]);

  const primaryInk = isDarkMode ? '#FFFFFF' : '#18181B';
  const mutedInk = isDarkMode ? 'rgba(235,235,245,0.52)' : '#78716C';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(60,60,67,0.10)';
  const matchAccent = isDarkMode ? '#FFFFFF' : theme.primary;

  return (
    <View style={isLast ? styles.resultRowLastWrap : undefined}>
      <Pressable
        onPress={() => onSelectHymn(hymn)}
        accessibilityRole="button"
        accessibilityLabel={`${numberLabel} ${hymn.title}`}
        style={({ pressed }) => [
          styles.resultRow,
          pressed && {
            backgroundColor: isDarkMode
              ? 'rgba(255,255,255,0.05)'
              : 'rgba(0,0,0,0.035)',
          },
        ]}
      >
        <Text
          style={[
            styles.resultNum,
            isExactNumber
              ? { ...fonts.sansBold, color: isDarkMode ? '#FFFFFF' : theme.primary }
              : { ...fonts.sansRegular, color: mutedInk },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {numberLabel}
        </Text>

        <View style={styles.resultBody}>
          <HighlightedText
            text={hymn.title}
            query={query}
            matchColor={matchAccent}
            numberOfLines={1}
            style={[
              styles.resultTitle,
              {
                color: primaryInk,
                ...(isExactNumber ? fonts.sansMedium : fonts.sansRegular),
              },
            ]}
          />

          {displaySnippet ? (
            <HighlightedText
              text={displaySnippet}
              query={query}
              matchColor={matchAccent}
              numberOfLines={1}
              style={[styles.resultSnippet, { color: mutedInk }]}
            />
          ) : null}
        </View>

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
              pressed && { opacity: 0.45 },
            ]}
          >
            <AppMenuIcon
              ios="play.fill"
              android="play-arrow"
              size={13}
              color={isDarkMode ? 'rgba(255,255,255,0.62)' : theme.primary}
            />
          </Pressable>
        ) : (
          <View style={styles.chevronWrap}>
            <AppMenuIcon
              ios="chevron.right"
              android="chevron-right"
              size={13}
              weight="semibold"
              color={
                isDarkMode
                  ? 'rgba(255,255,255,0.26)'
                  : 'rgba(60,60,67,0.28)'
              }
            />
          </View>
        )}
      </Pressable>
      {!isLast ? (
        <View style={[styles.resultRowDivider, { backgroundColor: hairline }]} />
      ) : null}
    </View>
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
                pressed && { opacity: 0.72 },
              ]}
            >
              <View
                style={[
                  styles.chip,
                  active
                    ? { backgroundColor: isDarkMode ? '#FFFFFF' : theme.primary }
                    : {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.09)'
                          : 'rgba(118,118,128,0.11)',
                      },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: active
                        ? isDarkMode
                          ? '#141414'
                          : '#FFFFFF'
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
  const isPureNumberQuery = /^\d{1,3}$/.test(trimmedQuery);
  const totalResults = himnosHits.length + estribillosHits.length;
  const isDiscoveryState = !trimmedQuery && isAllFilter;
  // Show the category filter strip only when a category filter is actively narrowing results.
  const showCategoryChips = !isAllFilter;

  const primaryInk = isDarkMode ? '#FFFFFF' : '#18181B';
  const mutedInk = isDarkMode ? 'rgba(235,235,245,0.52)' : '#78716C';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(60,60,67,0.10)';

  const activeFilterLabel = useMemo(() => {
    if (isAllFilter) return t.filterAll;
    if (isTopFilter) return t.hymnsMostLiked;
    return translateCategory(searchFilter, language);
  }, [isAllFilter, isTopFilter, searchFilter, language, t.filterAll, t.hymnsMostLiked]);

  // Show section labels only when needed (both groups match, or only Estribillos matched while browsing Himnos).
  const listData = useMemo<SearchListItem[]>(() => {
    if (totalResults === 0) return [];
    const rows: SearchListItem[] = [];
    const hasBothSections = himnosHits.length > 0 && estribillosHits.length > 0;
    const showHeaders =
      hasBothSections ||
      (estribillosHits.length > 0 && activeSubTab !== 'estribillos');
    let sectionIndex = 0;

    const appendSection = (
      items: SearchResult<any>[],
      title: string,
      prefix: string,
    ) => {
      if (items.length === 0) return;
      if (showHeaders) {
        rows.push({
          kind: 'section-header',
          key: `sec-${prefix}`,
          title,
          isFirstSection: sectionIndex === 0,
        });
      }
      sectionIndex += 1;
      for (let i = 0; i < items.length; i++) {
        rows.push({
          kind: 'result-row',
          key: `${prefix}-${items[i].hymn.id}`,
          result: items[i],
          isExactNumber:
            isPureNumberQuery && String(items[i].hymn.number) === trimmedQuery,
          isLast: i === items.length - 1,
        });
      }
    };

    if (activeSubTab === 'estribillos') {
      appendSection(estribillosHits, t.sectionEstribillos || 'Estribillos', 'e');
      appendSection(himnosHits, t.sectionHimnos || 'Himnos', 'h');
    } else {
      appendSection(himnosHits, t.sectionHimnos || 'Himnos', 'h');
      appendSection(estribillosHits, t.sectionEstribillos || 'Estribillos', 'e');
    }

    return rows;
  }, [
    totalResults,
    isPureNumberQuery,
    trimmedQuery,
    himnosHits,
    estribillosHits,
    activeSubTab,
    t.sectionHimnos,
    t.sectionEstribillos,
  ]);

  return (
    <View style={styles.root}>
      {/* Calm native backdrop */}
      <Pressable
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor:
              Platform.OS === 'android'
                ? isDarkMode
                  ? 'rgba(1,1,1,0.98)'
                  : 'rgba(252,249,242,0.98)'
                : isDarkMode
                  ? 'rgba(12,12,14,0.88)'
                  : 'rgba(252,249,242,0.92)',
          },
        ]}
        onPress={onDismissOverlay}
      >
        <BlurView
          intensity={IS_IOS ? 65 : 100}
          tint={isDarkMode ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      </Pressable>

      <View style={styles.contentLayer}>
        {showCategoryChips ? (
          <SearchCategoryChips
            currentFilters={currentFilters}
            searchFilter={searchFilter}
            onSelectFilter={onSelectFilter}
          />
        ) : null}

        {totalResults > 0 ? (
          <View style={styles.flex1}>
            <FlashList
              data={listData}
              keyExtractor={(item) => item.key}
              getItemType={(item) => item.kind}
              extraData={`${trimmedQuery}-${isDarkMode}`}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              automaticallyAdjustKeyboardInsets={IS_IOS}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingTop: showCategoryChips ? 2 : 6,
                paddingBottom: bottomClearance + 48,
              }}
              renderItem={({ item }) => {
                if (item.kind === 'section-header') {
                  return (
                    <View
                      style={[
                        styles.sectionHeader,
                        !item.isFirstSection && styles.sectionHeaderSpaced,
                      ]}
                    >
                      <Text style={[styles.sectionTitle, { color: mutedInk }]}>
                        {item.title}
                      </Text>
                    </View>
                  );
                }

                return (
                  <SearchResultRow
                    result={item.result}
                    query={trimmedQuery}
                    isExactNumber={item.isExactNumber}
                    isLast={item.isLast}
                    isDarkMode={isDarkMode}
                    theme={theme}
                    quickPlayLabel={t.searchQuickPlay}
                    onSelectHymn={onSelectHymn}
                    onPlayHymn={onPlayHymn}
                  />
                );
              }}
            />
          </View>
        ) : isDiscoveryState ? (
          /* ── Minimal Discovery State (Recents only) ── */
          <ScrollView
            style={styles.flex1}
            contentContainerStyle={[
              styles.discoveryScroll,
              { paddingBottom: bottomClearance + 48 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets={IS_IOS}
            showsVerticalScrollIndicator={false}
          >
            {recentEntries.length > 0 ? (
              <View>
                <View style={styles.discoveryHeader}>
                  <Text style={[styles.discoveryHeading, { color: mutedInk }]}>
                    {t.searchRecentHeading}
                  </Text>
                  <Pressable onPress={onClearRecent} hitSlop={10}>
                    <Text
                      style={[
                        styles.discoveryAction,
                        { color: isDarkMode ? '#FFFFFF' : theme.primary },
                      ]}
                    >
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
                            pressed && { opacity: 0.6 },
                          ]}
                        >
                          {isHymn ? (
                            <Text
                              style={[styles.resultNum, { color: mutedInk }]}
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.75}
                            >
                              {entry.isChorus ? `E${entry.number}` : entry.number}
                            </Text>
                          ) : (
                            <View style={styles.recentIconSlot}>
                              <AppMenuIcon
                                ios="clock"
                                android="history"
                                size={15}
                                color={mutedInk}
                              />
                            </View>
                          )}

                          <Text
                            style={[styles.recentRowTitle, { color: primaryInk }]}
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
                            pressed && { opacity: 0.4 },
                          ]}
                        >
                          <AppMenuIcon
                            ios="xmark"
                            android="close"
                            size={13}
                            weight="medium"
                            color={mutedInk}
                          />
                        </Pressable>
                      </View>

                      {showDivider ? (
                        <View
                          style={[
                            styles.resultRowDivider,
                            { backgroundColor: hairline },
                          ]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.quietEmptyHint}>
                <Text style={[styles.quietEmptyText, { color: mutedInk }]}>
                  {t.searchDiscoverySub}
                </Text>
              </View>
            )}
          </ScrollView>
        ) : (
          /* ── Calm Native No-Results State (Oyelo / Endlessly restraint) ── */
          <ScrollView
            style={styles.flex1}
            contentContainerStyle={[
              styles.noResultsScroll,
              { paddingBottom: bottomClearance + 48 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets={IS_IOS}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.emptyIconWrap}>
              {isTopFilter && topLoading ? (
                <ActivityIndicator color={mutedInk} />
              ) : (
                <AppMenuIcon
                  ios={isTopFilter && !trimmedQuery ? 'heart' : 'magnifyingglass'}
                  android={
                    isTopFilter && !trimmedQuery ? 'favorite-border' : 'search'
                  }
                  size={28}
                  weight="regular"
                  color={mutedInk}
                />
              )}
            </View>

            <Text style={[styles.emptyTitle, { color: primaryInk }]}>
              {isTopFilter && !trimmedQuery
                ? t.hymnsMostLikedEmpty
                : t.hymnsNoResultsFound}
            </Text>

            <Text style={[styles.emptySub, { color: mutedInk }]}>
              {isTopFilter && !trimmedQuery
                ? t.hymnsMostLikedEmptySub
                : trimmedQuery
                  ? t.searchNoResultsFor.replace('{q}', trimmedQuery)
                  : t.searchDiscoverySub}
            </Text>

            {/* Filter rescue when an active category chip hides matches */}
            {!isAllFilter && unfilteredTotalCount > 0 ? (
              <View style={styles.rescueWrap}>
                <Text style={[styles.rescueHint, { color: mutedInk }]}>
                  {t.searchNoResultsFilteredHint.replace(
                    '{filter}',
                    activeFilterLabel,
                  )}
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.haptic.tap();
                    onResetFilter();
                  }}
                  style={({ pressed }) => [
                    styles.primaryActionBtn,
                    {
                      backgroundColor: isDarkMode ? '#FFFFFF' : theme.primary,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.primaryActionText,
                      { color: isDarkMode ? '#141414' : '#FFFFFF' },
                    ]}
                  >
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

            {/* Typo suggestions rendered as calm native rows */}
            {didYouMeanHymns.length > 0 ? (
              <View style={styles.didYouMeanBlock}>
                <Text style={[styles.sectionTitle, styles.dymHeading, { color: mutedInk }]}>
                  {t.searchDidYouMean}
                </Text>
                {didYouMeanHymns.map((hymn, idx) => {
                  const numberLabel = formatHymnNumber(hymn);
                  const showDivider = idx < didYouMeanHymns.length - 1;
                  return (
                    <View key={`dym-${hymn.id}`}>
                      <Pressable
                        onPress={() => {
                          Haptics.haptic.tap();
                          onSelectHymn(hymn);
                        }}
                        style={({ pressed }) => [
                          styles.resultRow,
                          pressed && { opacity: 0.6 },
                        ]}
                      >
                        <Text
                          style={[styles.resultNum, { color: mutedInk }]}
                          numberOfLines={1}
                        >
                          {numberLabel}
                        </Text>
                        <Text
                          style={[styles.resultTitle, styles.flex1, { color: primaryInk }]}
                          numberOfLines={1}
                        >
                          {hymn.title}
                        </Text>
                        <View style={styles.chevronWrap}>
                          <AppMenuIcon
                            ios="chevron.right"
                            android="chevron-right"
                            size={13}
                            weight="semibold"
                            color={
                              isDarkMode
                                ? 'rgba(255,255,255,0.26)'
                                : 'rgba(60,60,67,0.28)'
                            }
                          />
                        </View>
                      </Pressable>
                      {showDivider ? (
                        <View
                          style={[
                            styles.resultRowDivider,
                            { backgroundColor: hairline },
                          ]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}

            {trimmedQuery.length > 0 ? (
              <Pressable
                onPress={() => {
                  Haptics.haptic.selection();
                  onClearQuery();
                }}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.clearQueryLink,
                  pressed && { opacity: 0.55 },
                ]}
              >
                <Text
                  style={[
                    styles.clearQueryLinkText,
                    { color: isDarkMode ? '#FFFFFF' : theme.primary },
                  ]}
                >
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
    paddingHorizontal: 14,
    height: 42,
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
    paddingBottom: 6,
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
  sectionHeader: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 4,
  },
  sectionHeaderSpaced: {
    paddingTop: 18,
  },
  sectionTitle: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: -0.1,
  },
  resultRowLastWrap: {
    marginBottom: 4,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingVertical: 11,
    paddingLeft: 14,
    paddingRight: 16,
    gap: 8,
  },
  resultRowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 66,
  },
  resultNum: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    width: 44,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  resultBody: {
    flex: 1,
    marginRight: 6,
  },
  resultTitle: {
    ...fonts.sansRegular,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  resultSnippet: {
    ...fonts.sansRegular,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  quickPlayBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronWrap: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discoveryScroll: {
    paddingTop: 10,
  },
  discoveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginBottom: 4,
  },
  discoveryHeading: {
    ...fonts.sansSemiBold,
    fontSize: 13,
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
    paddingLeft: 14,
    paddingRight: 10,
  },
  recentRowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  recentIconSlot: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentRowTitle: {
    flex: 1,
    ...fonts.sansRegular,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  recentRowRemoveBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quietEmptyHint: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 52,
    paddingHorizontal: 32,
  },
  quietEmptyText: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 260,
  },
  noResultsScroll: {
    alignItems: 'center',
    paddingTop: 52,
  },
  emptyIconWrap: {
    marginBottom: 12,
  },
  emptyTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    textAlign: 'center',
    marginBottom: 4,
    paddingHorizontal: 24,
    letterSpacing: -0.2,
  },
  emptySub: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 280,
    paddingHorizontal: 24,
  },
  rescueWrap: {
    alignItems: 'center',
    marginTop: 18,
    paddingHorizontal: 24,
    gap: 10,
  },
  rescueHint: {
    ...fonts.sansRegular,
    fontSize: 13,
    textAlign: 'center',
  },
  primaryActionBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  primaryActionText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
  didYouMeanBlock: {
    width: '100%',
    marginTop: 28,
  },
  dymHeading: {
    paddingHorizontal: 18,
    marginBottom: 4,
  },
  clearQueryLink: {
    marginTop: 18,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  clearQueryLinkText: {
    ...fonts.sansMedium,
    fontSize: 15,
  },
});
