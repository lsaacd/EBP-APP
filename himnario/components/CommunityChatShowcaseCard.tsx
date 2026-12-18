/**
 * CommunityChatShowcaseCard — Calm, editorial "Comunidad y Testimonios" card embedded
 * inside the Iglesia tab (`CommunityHub.tsx`).
 *
 * Uses the exact same hand-crafted cross-free architectural & bookplate SVG tiles
 * (`CommunityChannelArtwork`) and Sacred Ink editorial typography as `/community-chat`,
 * with zero rainbow gradient circles, zero nested gradient boxes, zero nested Pressables,
 * and type-safe Popular Hymns ranking via `rankPopularHymns`.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { strings, useLanguage } from '../context/LanguageContext';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import {
  useCommunityApi,
  type CommentPage,
  type VerseComment,
  type VerseSummary,
} from '../utils/communityApi';
import {
  COMMUNITY_CHANNELS,
  formatShortRelativeTime,
  isChatChannelId,
  parseHymnTagFromBody,
  rankPopularHymns,
  type CommunityChatChannelId,
  type CommunityTabKey,
} from '../utils/communityChat';
import { useTopHymns } from '../utils/topHymns';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from './AppMenuIcon';
import CommunityChannelArtwork from './CommunityChannelArtwork';
import UserAvatar from './UserAvatar';

const ALL_RAW_HYMNS = [...hymnsData, ...estribillosData];
const RAW_HYMN_BY_ID = new Map<string, any>(
  ALL_RAW_HYMNS.map((h: any) => [String(h.id), h]),
);

// Lightweight in-memory preview cache so switching channels stays instantaneous
const previewCache = new Map<
  string,
  { comments: VerseComment[]; count: number; fetchedAt: number }
>();

function getChannelLabel(id: CommunityTabKey, t: typeof strings.es): string {
  switch (id) {
    case 'church-testimonios':
      return t.churchChatChannelTestimonios;
    case 'church-himnos':
      return t.churchChatChannelHimnos;
    case 'church-gratitud':
      return t.churchChatChannelGratitud;
    case 'church-oracion':
      return t.churchChatChannelOracion;
    case 'popular':
      return t.churchChatChannelPopular;
  }
}

function getChannelPrompt(id: CommunityTabKey, t: typeof strings.es): string {
  switch (id) {
    case 'church-testimonios':
      return t.churchChatPromptTestimonios;
    case 'church-himnos':
      return t.churchChatPromptHimnos;
    case 'church-gratitud':
      return t.churchChatPromptGratitud;
    case 'church-oracion':
      return t.churchChatPromptOracion;
    case 'popular':
      return t.churchChatPromptPopular;
  }
}

function getComposerPlaceholder(id: CommunityTabKey, t: typeof strings.es): string {
  switch (id) {
    case 'church-testimonios':
      return t.churchChatComposerPlaceholder;
    case 'church-himnos':
      return t.churchChatComposerHymnsPlaceholder;
    case 'church-gratitud':
      return t.churchChatComposerGratitudePlaceholder;
    case 'church-oracion':
      return t.churchChatComposerPrayerPlaceholder;
    case 'popular':
      return t.churchChatOpenFullPrompt;
  }
}

export interface CommunityChatShowcaseCardProps {
  cardBg: string;
  cardBorder: string;
  textColor: string;
  mutedColor: string;
  sectionLabelColor: string;
  dividerColor: string;
}

export default function CommunityChatShowcaseCard({
  cardBg,
  cardBorder,
  textColor,
  mutedColor,
  sectionLabelColor,
  dividerColor,
}: CommunityChatShowcaseCardProps) {
  const router = useRouter();
  const { theme, isDarkMode } = useTheme();
  const { language, hymnLanguage, t } = useLanguage();
  const api = useCommunityApi();
  const es = language !== 'en';
  const displayHymnLang = language === 'en' ? 'en' : hymnLanguage;

  const [activeTab, setActiveTab] = useState<CommunityTabKey>('church-testimonios');
  const [sortMode, setSortMode] = useState<'newest' | 'top'>('newest');
  const [previewPosts, setPreviewPosts] = useState<VerseComment[]>([]);
  const [previewCount, setPreviewCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const fetchSeqRef = useRef(0);

  const activeChatId: CommunityChatChannelId | null = isChatChannelId(activeTab)
    ? activeTab
    : null;
  const sacredAccent = isDarkMode ? '#E8B4B6' : theme.primary;
  const sacredRule = isDarkMode ? '#B85A5E' : theme.primary;
  const avatarBg = isDarkMode ? '#272426' : '#6E1619';

  const { likes: topLikes, loading: topLoading } = useTopHymns(activeTab === 'popular');

  // Crash-free type-safe ranking via rankPopularHymns
  const topThreeHymns = useMemo(() => {
    if (activeTab !== 'popular') return [];
    return rankPopularHymns(ALL_RAW_HYMNS, topLikes, 3).map(({ hymn, likes }) => ({
      localized: getLocalizedHymn(hymn, displayHymnLang),
      likes,
    }));
  }, [activeTab, displayHymnLang, topLikes]);

  const loadPreview = useCallback(
    async (channelId: CommunityChatChannelId, sort: 'newest' | 'top') => {
      const cacheKey = `${channelId}:${sort}`;
      const cached = previewCache.get(cacheKey);
      if (cached) {
        setPreviewPosts(cached.comments);
        setPreviewCount(cached.count);
        if (Date.now() - cached.fetchedAt < 45_000) return;
      } else {
        setLoading(true);
      }

      const seq = ++fetchSeqRef.current;
      try {
        const [summaryRes, pageRes] = await Promise.all([
          api<VerseSummary>(`/verses/${channelId}/summary`).catch(() => null),
          api<CommentPage>(`/verses/${channelId}/comments?sort=${sort}&limit=3`),
        ]);
        if (seq !== fetchSeqRef.current) return;
        const list = Array.isArray(pageRes?.comments) ? pageRes.comments.slice(0, 2) : [];
        const count =
          typeof summaryRes?.commentsCount === 'number'
            ? summaryRes.commentsCount
            : list.length;
        previewCache.set(cacheKey, { comments: list, count, fetchedAt: Date.now() });
        setPreviewPosts(list);
        setPreviewCount(count);
      } catch {
        // Non-blocking preview: card still opens full chat cleanly
      } finally {
        if (seq === fetchSeqRef.current) setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    if (!activeChatId) return;
    void loadPreview(activeChatId, sortMode);
  }, [activeChatId, sortMode, loadPreview]);

  const openChat = useCallback(
    (channel: CommunityTabKey, compose = false) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      router.push({
        pathname: '/community-chat',
        params: compose ? { channel, compose: '1' } : { channel },
      } as any);
    },
    [router],
  );

  return (
    <View style={styles.sectionWrap}>
      {/* Section Header Row */}
      <View style={styles.headerRow}>
        <Text style={[styles.sectionHeader, { color: sectionLabelColor }]}>
          {t.churchChatSectionHeader}
        </Text>
        <Pressable
          onPress={() => openChat(activeTab, false)}
          hitSlop={8}
          style={({ pressed }) => [styles.seeAllBtn, pressed && { opacity: 0.6 }]}
        >
          <Text style={[styles.seeAllText, { color: sacredAccent }]}>
            {t.churchChatSeeAll}
          </Text>
          <AppMenuIcon
            ios="chevron.right"
            android="chevron-right"
            size={11}
            containerSize={13}
            weight="semibold"
            color={sacredAccent}
          />
        </Pressable>
      </View>

      {/* Main Calm Editorial Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: cardBg, borderColor: cardBorder },
          isDarkMode ? styles.shadowDark : styles.shadowLight,
        ]}
      >
        {/* 1. Hand-Crafted Bookplate SVG Channel Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.channelStrip}
        >
          {COMMUNITY_CHANNELS.map((ch) => {
            const selected = activeTab === ch.id;
            const label = getChannelLabel(ch.id, t);
            return (
              <Pressable
                key={ch.id}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  if (activeTab === ch.id) {
                    openChat(ch.id, false);
                  } else {
                    setActiveTab(ch.id);
                  }
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={label}
                style={({ pressed }) => [
                  styles.channelItem,
                  pressed && { opacity: 0.78, transform: [{ scale: 0.96 }] },
                ]}
              >
                <View
                  style={[
                    styles.channelFrame,
                    { borderColor: selected ? sacredRule : 'transparent' },
                  ]}
                >
                  <View
                    style={[
                      styles.channelArtworkBox,
                      {
                        borderColor: dividerColor,
                        opacity: selected ? 1 : 0.84,
                      },
                    ]}
                  >
                    <CommunityChannelArtwork
                      channelId={ch.id}
                      isDarkMode={isDarkMode}
                      size={50}
                    />
                  </View>
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.channelLabel,
                    { color: selected ? textColor : mutedColor },
                    selected && fonts.sansSemiBold,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={[styles.hairline, { backgroundColor: dividerColor }]} />

        {/* 2. Editorial Prompt Band (Zero Nested Pressables, Zero Gradient Box) */}
        <View style={styles.promptBand}>
          {/* Sibling Top Meta Row: Kicker + Count on Left, Clean Sort Links on Right */}
          <View style={styles.promptMetaBar}>
            <View style={styles.promptKickerGroup}>
              <Text style={[styles.promptKicker, { color: sacredAccent }]}>
                {getChannelLabel(activeTab, t)}
              </Text>
              {activeChatId ? (
                <>
                  <Text style={[styles.metaDot, { color: mutedColor }]}>·</Text>
                  <Text style={[styles.metaCount, { color: mutedColor }]}>
                    {previewCount === 1
                      ? t.churchChatMessagesCount_one
                      : t.churchChatMessagesCount_other.replace('{n}', String(previewCount))}
                  </Text>
                </>
              ) : null}
            </View>

            {activeChatId ? (
              <View style={styles.sortInlineRow}>
                {(['newest', 'top'] as const).map((mode, i) => {
                  const isActive = sortMode === mode;
                  return (
                    <React.Fragment key={mode}>
                      {i > 0 ? (
                        <Text style={[styles.metaDot, { color: dividerColor }]}>|</Text>
                      ) : null}
                      <Pressable
                        onPress={() => {
                          if (sortMode === mode) return;
                          Haptics.selectionAsync().catch(() => {});
                          setSortMode(mode);
                        }}
                        hitSlop={6}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isActive }}
                      >
                        <Text
                          style={[
                            styles.sortInlineText,
                            { color: isActive ? textColor : mutedColor },
                            isActive && fonts.sansSemiBold,
                          ]}
                        >
                          {mode === 'newest'
                            ? t.churchChatSortRecent
                            : t.churchChatSortPopular}
                        </Text>
                      </Pressable>
                    </React.Fragment>
                  );
                })}
              </View>
            ) : null}
          </View>

          {/* Tappable Left-Ruled Editorial Serif Prompt */}
          <Pressable
            onPress={() => openChat(activeTab, false)}
            style={({ pressed }) => [
              styles.promptQuoteHit,
              { borderLeftColor: sacredRule },
              pressed && { opacity: 0.72 },
            ]}
          >
            <Text style={[styles.promptText, { color: textColor }]} numberOfLines={3}>
              {getChannelPrompt(activeTab, t)}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.hairline, { backgroundColor: dividerColor }]} />

        {/* 3. Live Preview Posts (or Top 3 Popular Hymns) */}
        <View style={styles.previewBody}>
          {activeChatId ? (
            loading && previewPosts.length === 0 ? (
              <View style={styles.previewLoader}>
                <ActivityIndicator size="small" color={sacredAccent} />
              </View>
            ) : previewPosts.length === 0 ? (
              <Pressable
                onPress={() => openChat(activeTab, true)}
                style={({ pressed }) => [styles.emptyPreview, pressed && { opacity: 0.7 }]}
              >
                <Text style={[styles.emptyPreviewText, { color: mutedColor }]}>
                  {t.churchChatEmptyBody}
                </Text>
              </Pressable>
            ) : (
              previewPosts.map((post, idx) => {
                const parsed = parseHymnTagFromBody(post.body || '');
                const taggedRaw = parsed.hymnId
                  ? RAW_HYMN_BY_ID.get(parsed.hymnId) ??
                    RAW_HYMN_BY_ID.get(parsed.hymnId.toUpperCase())
                  : null;
                const taggedHymn = taggedRaw
                  ? getLocalizedHymn(taggedRaw, displayHymnLang)
                  : null;
                const relTime = formatShortRelativeTime(post.createdAt, es);

                return (
                  <Pressable
                    key={post.id}
                    onPress={() => openChat(activeTab, false)}
                    style={({ pressed }) => [
                      styles.previewPostRow,
                      idx > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: dividerColor,
                      },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <UserAvatar
                      uri={post.authorAvatarUrl}
                      initials={post.authorInitials || '•'}
                      size={30}
                      backgroundColor={avatarBg}
                      textColor="#FFFFFF"
                    />
                    <View style={styles.previewPostCol}>
                      <View style={styles.previewPostHeader}>
                        <Text
                          numberOfLines={1}
                          style={[styles.previewAuthor, { color: textColor }]}
                        >
                          {post.authorName || ''}
                        </Text>
                        {relTime ? (
                          <Text style={[styles.previewTime, { color: mutedColor }]}>
                            {relTime}
                          </Text>
                        ) : null}
                      </View>
                      {taggedHymn ? (
                        <Text
                          numberOfLines={1}
                          style={[styles.previewHymnBadge, { color: sacredAccent }]}
                        >
                          {`#${taggedHymn.number} · ${taggedHymn.title}`}
                        </Text>
                      ) : null}
                      {parsed.cleanBody ? (
                        <Text
                          numberOfLines={2}
                          style={[styles.previewPostText, { color: mutedColor }]}
                        >
                          {parsed.cleanBody}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })
            )
          ) : topLoading && topThreeHymns.length === 0 ? (
            <View style={styles.previewLoader}>
              <ActivityIndicator size="small" color={sacredAccent} />
            </View>
          ) : topThreeHymns.length === 0 ? (
            <Pressable
              onPress={() => openChat('popular', false)}
              style={styles.emptyPreview}
            >
              <Text style={[styles.emptyPreviewText, { color: mutedColor }]}>
                {t.churchChatPopularEmpty}
              </Text>
            </Pressable>
          ) : (
            topThreeHymns.map((entry, idx) => (
              <Pressable
                key={String(entry.localized.id)}
                onPress={() => openChat('popular', false)}
                style={({ pressed }) => [
                  styles.popularPreviewRow,
                  idx > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: dividerColor,
                  },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <Text style={[styles.popularRankNum, { color: sacredAccent }]}>
                  {idx + 1}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.popularPreviewTitle, { color: textColor }]}
                >
                  {`${entry.localized.number} · ${entry.localized.title}`}
                </Text>
                <View style={styles.popularLikesBadge}>
                  <AppMenuIcon ios="heart.fill" android="favorite" size={10.5} color="#D9383E" />
                  <Text style={[styles.popularLikesText, { color: mutedColor }]}>
                    {entry.likes}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>

        {/* 4. Understated Native Composer Entry Bar -> Opens Full Chat */}
        <View style={styles.composerBarWrap}>
          <Pressable
            onPress={() => openChat(activeTab, Boolean(activeChatId))}
            accessibilityRole="button"
            accessibilityLabel={getComposerPlaceholder(activeTab, t)}
            style={({ pressed }) => [
              styles.composerBar,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(255,255,255,0.06)'
                  : 'rgba(22,20,18,0.04)',
                borderColor: dividerColor,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <AppMenuIcon
              ios={activeChatId ? 'square.and.pencil' : 'music.note.list'}
              android={activeChatId ? 'edit' : 'queue-music'}
              size={15}
              containerSize={18}
              weight="medium"
              color={sacredAccent}
            />
            <Text
              numberOfLines={1}
              style={[styles.composerPlaceholderText, { color: mutedColor }]}
            >
              {getComposerPlaceholder(activeTab, t)}
            </Text>
            <AppMenuIcon
              ios="arrow.right"
              android="arrow-forward"
              size={13.5}
              containerSize={15}
              weight="semibold"
              color={mutedColor}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: {
    marginTop: 22,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
    paddingHorizontal: 14,
  },
  sectionHeader: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
  },
  card: {
    borderRadius: 24,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingTop: 14,
    paddingBottom: 14,
  },
  shadowLight: {
    shadowColor: '#1B1726',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  shadowDark: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 16,
    elevation: 4,
  },
  channelStrip: {
    paddingHorizontal: 14,
    gap: 10,
    paddingBottom: 13,
  },
  channelItem: {
    alignItems: 'center',
    width: 62,
    gap: 5,
  },
  channelFrame: {
    width: 56,
    height: 56,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelArtworkBox: {
    width: 50,
    height: 50,
    borderRadius: 13,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelLabel: {
    ...fonts.sansMedium,
    fontSize: 11,
    letterSpacing: -0.1,
    textAlign: 'center',
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
  promptBand: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 8,
  },
  promptMetaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  promptKickerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  promptKicker: {
    ...fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  metaDot: {
    fontSize: 11.5,
  },
  metaCount: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  sortInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sortInlineText: {
    ...fonts.sansMedium,
    fontSize: 11.5,
  },
  promptQuoteHit: {
    borderLeftWidth: 2,
    paddingLeft: 11,
  },
  promptText: {
    ...fonts.regular,
    fontSize: 15.5,
    lineHeight: 21.5,
    letterSpacing: -0.15,
  },
  previewBody: {
    paddingHorizontal: 16,
    paddingTop: 2,
  },
  previewLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyPreview: {
    paddingVertical: 12,
  },
  emptyPreviewText: {
    ...fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 19,
  },
  previewPostRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 11,
  },
  previewPostCol: {
    flex: 1,
    gap: 2,
  },
  previewPostHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewAuthor: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    flexShrink: 1,
  },
  previewTime: {
    ...fonts.sansRegular,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  previewHymnBadge: {
    ...fonts.semiBold,
    fontSize: 12.5,
  },
  previewPostText: {
    ...fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 18.5,
  },
  popularPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 11,
  },
  popularRankNum: {
    ...fonts.bold,
    fontSize: 14,
    width: 18,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  popularPreviewTitle: {
    ...fonts.semiBold,
    fontSize: 14,
    flex: 1,
  },
  popularLikesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  popularLikesText: {
    ...fonts.sansMedium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  composerBarWrap: {
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  composerPlaceholderText: {
    ...fonts.sansRegular,
    fontSize: 14,
    flex: 1,
  },
});
