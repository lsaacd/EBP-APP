/**
 * CommunityChatShowcaseCard — Live "Comunidad y Testimonios" Bento Card embedded inside
 * the Iglesia tab (`CommunityHub.tsx`).
 *
 * Features:
 * - 5 circular Sacred Ink channel medallions (Testimonios, Himnos, Gratitud, Oración, Populares)
 * - Featured warm prompt card with live count & Recent/Popular sort pill
 * - Real-time 2-post preview (with avatars, timestamps, and tagged hymn chips) or Top 3 Popular Hymns
 * - Glorify-inspired bottom "Comparte tu testimonio…" bar jumping directly into `/community-chat`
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
import { LinearGradient } from 'expo-linear-gradient';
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
  getCommunityChannel,
  isChatChannelId,
  parseHymnTagFromBody,
  type CommunityChatChannelId,
  type CommunityTabKey,
} from '../utils/communityChat';
import { rankByLikes, useTopHymns } from '../utils/topHymns';
import { slugifyHymnId } from '../utils/hymnCommunity';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from './AppMenuIcon';
import UserAvatar from './UserAvatar';

const ALL_RAW_HYMNS = [...hymnsData, ...estribillosData];
const RAW_HYMN_BY_ID = new Map<string, any>(
  ALL_RAW_HYMNS.map((h: any) => [String(h.id), h]),
);

// Lightweight in-memory preview cache so switching tabs stays instantaneous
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

  const activeMeta = getCommunityChannel(activeTab);
  const activeChatId: CommunityChatChannelId | null = isChatChannelId(activeTab)
    ? activeTab
    : null;
  const sacredAccent = isDarkMode ? '#F4C7C9' : theme.primary;

  const { likes: topLikes, loading: topLoading } = useTopHymns(activeTab === 'popular');

  const topThreeHymns = useMemo(() => {
    if (activeTab !== 'popular') return [];
    return rankByLikes(ALL_RAW_HYMNS as any[], topLikes)
      .slice(0, 3)
      .map((raw) => ({
        localized: getLocalizedHymn(raw, displayHymnLang),
        likes: topLikes[slugifyHymnId(raw.id)] ?? 0,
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

  const openChat = (channel: CommunityTabKey, compose = false) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const query = compose
      ? `?channel=${encodeURIComponent(channel)}&compose=1`
      : `?channel=${encodeURIComponent(channel)}`;
    router.push(`/community-chat${query}` as any);
  };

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
          style={({ pressed }) => [styles.seeAllBtn, pressed && { opacity: 0.65 }]}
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

      {/* Main Bento Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: cardBg, borderColor: cardBorder },
          isDarkMode ? styles.shadowDark : styles.shadowLight,
        ]}
      >
        {/* 1. Circular 5-Channel Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.channelStrip}
        >
          {COMMUNITY_CHANNELS.map((ch) => {
            const selected = activeTab === ch.id;
            const label = getChannelLabel(ch.id, t);
            const grad = isDarkMode ? ch.darkGradient : ch.lightGradient;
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
                  pressed && { opacity: 0.82, transform: [{ scale: 0.96 }] },
                ]}
              >
                <View
                  style={[
                    styles.channelRing,
                    {
                      borderColor: selected
                        ? isDarkMode
                          ? ch.accentDark
                          : ch.accentLight
                        : 'transparent',
                    },
                  ]}
                >
                  <LinearGradient
                    colors={grad}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.channelCircle}
                  >
                    <AppMenuIcon
                      ios={ch.iosIcon as any}
                      android={ch.androidIcon as any}
                      size={20}
                      containerSize={24}
                      weight="semibold"
                      color="#FFFFFF"
                    />
                  </LinearGradient>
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

        {/* 2. Featured Warm Prompt Banner */}
        <Pressable
          onPress={() => openChat(activeTab, false)}
          style={({ pressed }) => [
            styles.promptWrap,
            pressed && { opacity: 0.9 },
          ]}
        >
          <LinearGradient
            colors={isDarkMode ? activeMeta.promptDarkBg : activeMeta.promptLightBg}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.promptCard,
              {
                borderColor: isDarkMode
                  ? 'rgba(255,255,255,0.09)'
                  : 'rgba(110,22,25,0.09)',
              },
            ]}
          >
            <View style={styles.promptTopRow}>
              <Text
                style={[
                  styles.promptKicker,
                  { color: isDarkMode ? activeMeta.accentDark : activeMeta.accentLight },
                ]}
              >
                {getChannelLabel(activeTab, t)}
              </Text>

              {activeChatId ? (
                <View
                  style={[
                    styles.miniSortGroup,
                    {
                      backgroundColor: isDarkMode
                        ? 'rgba(0,0,0,0.28)'
                        : 'rgba(255,255,255,0.68)',
                    },
                  ]}
                >
                  {(['newest', 'top'] as const).map((mode) => {
                    const isActive = sortMode === mode;
                    return (
                      <Pressable
                        key={mode}
                        onPress={(e) => {
                          e.stopPropagation?.();
                          if (sortMode === mode) return;
                          Haptics.selectionAsync().catch(() => {});
                          setSortMode(mode);
                        }}
                        style={[
                          styles.miniSortBtn,
                          isActive && {
                            backgroundColor: isDarkMode
                              ? 'rgba(255,255,255,0.16)'
                              : '#FFFFFF',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.miniSortText,
                            { color: isActive ? textColor : mutedColor },
                          ]}
                        >
                          {mode === 'newest'
                            ? t.churchChatSortRecent
                            : t.churchChatSortPopular}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            <Text style={[styles.promptText, { color: textColor }]} numberOfLines={3}>
              {getChannelPrompt(activeTab, t)}
            </Text>

            <View style={styles.promptMetaRow}>
              <AppMenuIcon
                ios={activeChatId ? 'bubble.left' : 'flame.fill'}
                android={activeChatId ? 'chat-bubble-outline' : 'local-fire-department'}
                size={13}
                containerSize={15}
                color={isDarkMode ? activeMeta.accentDark : activeMeta.accentLight}
              />
              <Text style={[styles.promptMetaCount, { color: mutedColor }]}>
                {activeChatId
                  ? previewCount === 1
                    ? t.churchChatMessagesCount_one
                    : t.churchChatMessagesCount_other.replace('{n}', String(previewCount))
                  : t.churchChatOpenFullPrompt}
              </Text>
            </View>
          </LinearGradient>
        </Pressable>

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
                style={({ pressed }) => [styles.emptyPreview, pressed && { opacity: 0.72 }]}
              >
                <Text style={[styles.emptyPreviewText, { color: mutedColor }]}>
                  {t.churchChatEmptyBody}
                </Text>
              </Pressable>
            ) : (
              previewPosts.map((post, idx) => {
                const parsed = parseHymnTagFromBody(post.body);
                const taggedRaw = parsed.hymnId
                  ? RAW_HYMN_BY_ID.get(parsed.hymnId) ??
                    RAW_HYMN_BY_ID.get(parsed.hymnId.toUpperCase())
                  : null;
                const taggedHymn = taggedRaw
                  ? getLocalizedHymn(taggedRaw, displayHymnLang)
                  : null;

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
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <UserAvatar
                      uri={post.authorAvatarUrl}
                      initials={post.authorInitials}
                      size={32}
                      backgroundColor={isDarkMode ? '#2C2526' : '#6E1619'}
                      textColor="#FFFFFF"
                    />
                    <View style={styles.previewPostCol}>
                      <View style={styles.previewPostHeader}>
                        <Text
                          numberOfLines={1}
                          style={[styles.previewAuthor, { color: textColor }]}
                        >
                          {post.authorName}
                        </Text>
                        <Text style={[styles.previewTime, { color: mutedColor }]}>
                          {formatShortRelativeTime(post.createdAt, es)}
                        </Text>
                      </View>
                      {taggedHymn ? (
                        <Text
                          numberOfLines={1}
                          style={[styles.previewHymnBadge, { color: sacredAccent }]}
                        >
                          {`♪ ${taggedHymn.number} · ${taggedHymn.title}`}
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
                  pressed && { opacity: 0.75 },
                ]}
              >
                <Text
                  style={[
                    styles.popularRankNum,
                    { color: isDarkMode ? '#F2CE8E' : '#8C5614' },
                  ]}
                >
                  {idx + 1}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.popularPreviewTitle, { color: textColor }]}
                >
                  {`${entry.localized.number} · ${entry.localized.title}`}
                </Text>
                <View style={styles.popularLikesBadge}>
                  <AppMenuIcon ios="heart.fill" android="favorite" size={11} color="#E5484D" />
                  <Text style={[styles.popularLikesText, { color: mutedColor }]}>
                    {entry.likes}
                  </Text>
                </View>
              </Pressable>
            ))
          )}
        </View>

        {/* 4. Glorify-Style Floating Input Bar CTA -> Opens Full Chat Ready to Type */}
        <View style={styles.composerBarWrap}>
          <Pressable
            onPress={() => openChat(activeTab, Boolean(activeChatId))}
            accessibilityRole="button"
            accessibilityLabel={getComposerPlaceholder(activeTab, t)}
            style={({ pressed }) => [
              styles.composerBar,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(255,255,255,0.07)'
                  : 'rgba(24,20,18,0.045)',
                borderColor: dividerColor,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.composerPlusCircle,
                { backgroundColor: isDarkMode ? '#FDF9F2' : theme.primary },
              ]}
            >
              <AppMenuIcon
                ios={activeChatId ? 'plus' : 'flame.fill'}
                android={activeChatId ? 'add' : 'local-fire-department'}
                size={14}
                containerSize={16}
                weight="bold"
                color={isDarkMode ? '#141211' : '#FFFFFF'}
              />
            </View>
            <Text
              numberOfLines={1}
              style={[styles.composerPlaceholderText, { color: mutedColor }]}
            >
              {getComposerPlaceholder(activeTab, t)}
            </Text>
            <AppMenuIcon
              ios="arrow.right"
              android="arrow-forward"
              size={14}
              containerSize={16}
              weight="semibold"
              color={sacredAccent}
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
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  shadowDark: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.36,
    shadowRadius: 16,
    elevation: 4,
  },
  channelStrip: {
    paddingHorizontal: 14,
    gap: 10,
    paddingBottom: 12,
  },
  channelItem: {
    alignItems: 'center',
    width: 64,
    gap: 5,
  },
  channelRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelLabel: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    letterSpacing: -0.15,
    textAlign: 'center',
  },
  promptWrap: {
    paddingHorizontal: 14,
  },
  promptCard: {
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  promptTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  promptKicker: {
    ...fonts.sansBold,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  miniSortGroup: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 2,
    gap: 2,
  },
  miniSortBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  miniSortText: {
    ...fonts.sansSemiBold,
    fontSize: 11,
  },
  promptText: {
    ...fonts.roundedSemiBold,
    fontSize: 15.5,
    lineHeight: 20.5,
    letterSpacing: -0.2,
  },
  promptMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  promptMetaCount: {
    ...fonts.sansMedium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  previewBody: {
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  previewLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyPreview: {
    paddingVertical: 12,
    paddingHorizontal: 4,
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
    paddingVertical: 10,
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
    ...fonts.sansSemiBold,
    fontSize: 12,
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
    paddingVertical: 10,
  },
  popularRankNum: {
    ...fonts.roundedBold,
    fontSize: 14,
    width: 18,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  popularPreviewTitle: {
    ...fonts.sansMedium,
    fontSize: 14,
    flex: 1,
  },
  popularLikesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  popularLikesText: {
    ...fonts.sansMedium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  composerBarWrap: {
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    paddingLeft: 7,
    paddingRight: 14,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  composerPlusCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerPlaceholderText: {
    ...fonts.sansRegular,
    fontSize: 14,
    flex: 1,
  },
});
