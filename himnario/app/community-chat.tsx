/**
 * CommunityChatScreen (`/community-chat`) — Full-screen Church Community, Hymn Chat & Testimonies.
 *
 * Inspired by clean Christian community feed layouts (channel medallions, warm featured prompt card,
 * airy borderless feed rows, floating bottom composer bar) re-imagined in Himnario El Buen Pastor's
 * Sacred Ink × Apple iOS 26 Liquid Glass design language (strictly cross-free).
 *
 * Powered 100% by existing live Cloudflare Worker endpoints:
 * - 4 live channels (`church-testimonios`, `church-himnos`, `church-gratitud`, `church-oracion`)
 *   using `/verses/:channelId/(summary|comments)` with `sort=newest|top`, likes, threaded replies,
 *   edit/delete/report/block, UGC terms gate, and push notifications.
 * - Optional Hymn Tagging (`+` button attaches `[Himno #364]` rendered as an interactive hymn card).
 * - 5th tab (`popular`): live `/hymns/top` Most Popular Hymns hub with 1-tap `Chat` opening each
 *   hymn's live `VerseDiscussionSheet` (`hymn-${slug}`), Play audio, or Read lyrics.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { uuid } from 'expo-modules-core';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { strings, translateCategories, useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useNowPlaying } from '../context/NowPlayingContext';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import { hasHymnAudio } from '../data/audioRegistry';
import { MINISTRIES, choirDisplayName, normalizeComment, wordCount } from '../data/communityRules';
import { useApprovedChoirs } from '../utils/choirsStore';
import {
  communityError,
  useCommunityApi,
  type CommentPage,
  type VerseComment,
  type VerseSummary,
} from '../utils/communityApi';
import {
  COMMUNITY_CHANNELS,
  formatBodyWithHymnTag,
  formatShortRelativeTime,
  getCommunityChannel,
  isChatChannelId,
  isCommunityTabKey,
  parseHymnTagFromBody,
  type CommunityChatChannelId,
  type CommunityTabKey,
} from '../utils/communityChat';
import { rankByLikes, useTopHymns } from '../utils/topHymns';
import { slugifyHymnId, type HymnSummary } from '../utils/hymnCommunity';
import { seedMemberPreview } from '../utils/memberProfileCache';
import { showErrorToast, showInfoToast, showSuccessToast } from '../utils/toast';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from '../components/AppMenuIcon';
import GlassSurface from '../components/GlassSurface';
import GlassCloseButton from '../components/GlassCloseButton';
import UserAvatar from '../components/UserAvatar';
import VerseDiscussionSheet from '../components/VerseDiscussionSheet';

const IS_IOS = Platform.OS === 'ios';
const IS_IPAD = IS_IOS && Boolean((Platform as any).isPad);

const ALL_RAW_HYMNS = [...hymnsData, ...estribillosData];
const RAW_HYMN_BY_ID = new Map<string, any>(
  ALL_RAW_HYMNS.map((h: any) => [String(h.id), h]),
);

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

function getComposerPlaceholder(id: CommunityChatChannelId, t: typeof strings.es): string {
  switch (id) {
    case 'church-testimonios':
      return t.churchChatComposerPlaceholder;
    case 'church-himnos':
      return t.churchChatComposerHymnsPlaceholder;
    case 'church-gratitud':
      return t.churchChatComposerGratitudePlaceholder;
    case 'church-oracion':
      return t.churchChatComposerPrayerPlaceholder;
  }
}

export default function CommunityChatScreen() {
  const params = useLocalSearchParams<{ channel?: string; compose?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { language, hymnLanguage, t } = useLanguage();
  const { user, openAuthSheet, acceptUgcTerms } = useAuth();
  const { openPlayer } = useNowPlaying();
  const { bySlug: choirsBySlug } = useApprovedChoirs();
  const api = useCommunityApi();

  const es = language !== 'en';
  const displayHymnLang = language === 'en' ? 'en' : hymnLanguage;
  const isAdmin =
    Boolean(user) &&
    user!.role === 'admin' &&
    user!.email.toLowerCase() === 'isaacduran167@gmail.com';

  const initialChannel: CommunityTabKey = isCommunityTabKey(params.channel)
    ? params.channel
    : 'church-testimonios';
  const [activeTab, setActiveTab] = useState<CommunityTabKey>(initialChannel);
  const [sortMode, setSortMode] = useState<'newest' | 'top'>('newest');

  // Chat state per active channel
  const [comments, setComments] = useState<VerseComment[]>([]);
  const [commentsCount, setCommentsCount] = useState<number>(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const likingIdsRef = useRef<Set<string>>(new Set());
  const fetchSeqRef = useRef(0);

  // Composer state
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [draftBody, setDraftBody] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ id: string; authorName: string } | null>(null);
  const [editTarget, setEditTarget] = useState<{ id: string } | null>(null);
  const [taggedHymnId, setTaggedHymnId] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const requestIdRef = useRef<string>(uuid.v4());

  // Hymn tag picker modal + UGC acceptance modal + Popular hymn discussion sheet
  const [hymnPickerOpen, setHymnPickerOpen] = useState(false);
  const [hymnPickerQuery, setHymnPickerQuery] = useState('');
  const [ugcModalOpen, setUgcModalOpen] = useState(false);
  const [acceptingUgc, setAcceptingUgc] = useState(false);
  const [popularChatHymn, setPopularChatHymn] = useState<any | null>(null);

  // Popular Hymns live ranking + summary comment counts
  const { likes: topLikes, loading: topLoading } = useTopHymns(activeTab === 'popular');
  const [hymnCommentCounts, setHymnCommentCounts] = useState<Record<string, number>>({});

  // Sync param changes (e.g. deep link from push notification)
  useEffect(() => {
    if (isCommunityTabKey(params.channel)) {
      setActiveTab(params.channel);
    }
  }, [params.channel]);

  useEffect(() => {
    if (params.compose === '1' && isChatChannelId(activeTab) && user?.emailVerified) {
      const timer = setTimeout(() => inputRef.current?.focus(), 260);
      return () => clearTimeout(timer);
    }
  }, [params.compose, activeTab, user?.emailVerified]);

  const activeMeta = getCommunityChannel(activeTab);
  const activeChatChannelId: CommunityChatChannelId | null = isChatChannelId(activeTab)
    ? activeTab
    : null;

  const loadChannel = useCallback(
    async (channelId: CommunityChatChannelId, sort: 'newest' | 'top', isRefresh = false) => {
      const seq = ++fetchSeqRef.current;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setLoadError(null);
      try {
        const [summaryRes, pageRes] = await Promise.all([
          api<VerseSummary>(`/verses/${channelId}/summary`).catch(() => null),
          api<CommentPage>(`/verses/${channelId}/comments?sort=${sort}&limit=20`),
        ]);
        if (seq !== fetchSeqRef.current) return;
        const list = Array.isArray(pageRes?.comments) ? pageRes.comments : [];
        setComments(list);
        setNextCursor(pageRes?.nextCursor ?? null);
        setCommentsCount(
          typeof summaryRes?.commentsCount === 'number'
            ? summaryRes.commentsCount
            : list.length,
        );
      } catch (e) {
        if (seq !== fetchSeqRef.current) return;
        setLoadError(communityError(e, es));
      } finally {
        if (seq === fetchSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [api, es],
  );

  useEffect(() => {
    if (!activeChatChannelId) return;
    setComments([]);
    setNextCursor(null);
    setReplyTarget(null);
    setEditTarget(null);
    void loadChannel(activeChatChannelId, sortMode, false);
  }, [activeChatChannelId, sortMode, loadChannel]);

  const handleLoadMore = useCallback(async () => {
    if (!activeChatChannelId || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const pageRes = await api<CommentPage>(
        `/verses/${activeChatChannelId}/comments?sort=${sortMode}&limit=20&cursor=${encodeURIComponent(nextCursor)}`,
      );
      const more = Array.isArray(pageRes?.comments) ? pageRes.comments : [];
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        const merged = [...prev];
        for (const item of more) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
        return merged;
      });
      setNextCursor(pageRes?.nextCursor ?? null);
    } catch (e) {
      showErrorToast(communityError(e, es));
    } finally {
      setLoadingMore(false);
    }
  }, [activeChatChannelId, api, es, loadingMore, nextCursor, sortMode]);

  // Popular Hymns list (top-liked hymns ranked live, localized)
  const popularHymns = useMemo(() => {
    if (activeTab !== 'popular') return [];
    const ranked = rankByLikes(ALL_RAW_HYMNS as any[], topLikes);
    return ranked.slice(0, 30).map((raw) => ({
      raw,
      localized: getLocalizedHymn(raw, displayHymnLang),
      slug: slugifyHymnId(raw.id),
      likes: topLikes[slugifyHymnId(raw.id)] ?? 0,
    }));
  }, [activeTab, displayHymnLang, topLikes]);

  // Quietly fetch comment counts for the top 12 popular hymns when viewing Populares
  useEffect(() => {
    if (activeTab !== 'popular' || popularHymns.length === 0) return;
    let cancelled = false;
    const topSlice = popularHymns.slice(0, 12);
    void Promise.all(
      topSlice.map(async ({ slug }) => {
        try {
          const summary = await api<HymnSummary>(`/hymns/${slug}/summary`);
          return [slug, Math.max(0, Number(summary?.commentsCount) || 0)] as const;
        } catch {
          return null;
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const updates: Record<string, number> = {};
      for (const entry of results) {
        if (entry) updates[entry[0]] = entry[1];
      }
      if (Object.keys(updates).length > 0) {
        setHymnCommentCounts((prev) => ({ ...prev, ...updates }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, api, popularHymns]);

  // Hymn search list for the "+ Tag a hymn" modal
  const pickerHymns = useMemo(() => {
    const q = hymnPickerQuery.trim().toLowerCase();
    const list = ALL_RAW_HYMNS.map((raw) => getLocalizedHymn(raw, displayHymnLang));
    if (!q) return list.slice(0, 80);
    return list
      .filter((h: any) => {
        const num = String(h.number || '').toLowerCase();
        const id = String(h.id || '').toLowerCase();
        const title = String(h.title || '').toLowerCase();
        return num.includes(q) || id.includes(q) || title.includes(q);
      })
      .slice(0, 80);
  }, [displayHymnLang, hymnPickerQuery]);

  const resolveHymnInfo = useCallback(
    (hymnId: string | null) => {
      if (!hymnId) return null;
      const raw = RAW_HYMN_BY_ID.get(hymnId) ?? RAW_HYMN_BY_ID.get(hymnId.toUpperCase());
      if (!raw) return null;
      return getLocalizedHymn(raw, displayHymnLang);
    },
    [displayHymnLang],
  );

  // Author profile tap
  const handleVisitAuthor = useCallback(
    (comment: VerseComment) => {
      if (!comment.userId) return;
      Haptics.selectionAsync().catch(() => {});
      if (user && comment.userId === user.id) {
        router.push('/my-profile' as any);
        return;
      }
      seedMemberPreview({
        id: comment.userId,
        name: comment.authorName,
        initials: comment.authorInitials,
        avatarUrl: comment.authorAvatarUrl ?? null,
        ministry: comment.ministry,
        choir: comment.choir,
        badgeVerified: comment.badgeVerified,
      });
      router.push(`/member/${encodeURIComponent(comment.userId)}` as any);
    },
    [router, user],
  );

  // Optimistic Like on comment or reply
  const handleToggleLike = useCallback(
    async (comment: VerseComment, parentId?: string) => {
      if (!user) {
        Haptics.selectionAsync().catch(() => {});
        openAuthSheet();
        return;
      }
      if (!user.emailVerified) {
        showInfoToast(t.churchChatVerifyEmailHint);
        return;
      }
      if (!user.ugcTermsAccepted) {
        setUgcModalOpen(true);
        return;
      }
      if (likingIdsRef.current.has(comment.id)) return;
      likingIdsRef.current.add(comment.id);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

      const nextLiked = !comment.likedByMe;
      const delta = nextLiked ? 1 : -1;

      const patchList = (list: VerseComment[]): VerseComment[] =>
        list.map((item) => {
          if (!parentId && item.id === comment.id) {
            return {
              ...item,
              likedByMe: nextLiked,
              likesCount: Math.max(0, (item.likesCount || 0) + delta),
            };
          }
          if (parentId && item.id === parentId && Array.isArray(item.replies)) {
            return {
              ...item,
              replies: item.replies.map((rep) =>
                rep.id === comment.id
                  ? {
                      ...rep,
                      likedByMe: nextLiked,
                      likesCount: Math.max(0, (rep.likesCount || 0) + delta),
                    }
                  : rep,
              ),
            };
          }
          return item;
        });

      const rollback = comments;
      setComments(patchList);
      try {
        await api(`/verse-comments/${encodeURIComponent(comment.id)}/like`, 'POST', {
          liked: nextLiked,
        });
      } catch (e) {
        setComments(rollback);
        showErrorToast(communityError(e, es));
      } finally {
        likingIdsRef.current.delete(comment.id);
      }
    },
    [api, comments, es, openAuthSheet, t.churchChatVerifyEmailHint, user],
  );

  // Comment overflow menu (Edit / Delete / Report / Block)
  const handleCommentMenu = useCallback(
    (comment: VerseComment) => {
      Haptics.selectionAsync().catch(() => {});
      const isOwn = Boolean(user && comment.userId && comment.userId === user.id);
      const buttons: {
        text: string;
        style?: 'cancel' | 'destructive';
        onPress?: () => void;
      }[] = [];

      if (isOwn) {
        buttons.push({
          text: t.churchChatEdit,
          onPress: () => {
            const parsed = parseHymnTagFromBody(comment.body);
            setReplyTarget(null);
            setEditTarget({ id: comment.id });
            setTaggedHymnId(parsed.hymnId);
            setDraftBody(parsed.cleanBody);
            setTimeout(() => inputRef.current?.focus(), 80);
          },
        });
        buttons.push({
          text: t.delete,
          style: 'destructive',
          onPress: () => {
            Alert.alert(t.delete, t.churchChatDeleteConfirm, [
              { text: t.cancel, style: 'cancel' },
              {
                text: t.delete,
                style: 'destructive',
                onPress: () => {
                  void api(`/verse-comments/${encodeURIComponent(comment.id)}`, 'DELETE')
                    .then(() => {
                      showSuccessToast(t.churchChatDeletedToast);
                      if (activeChatChannelId) {
                        void loadChannel(activeChatChannelId, sortMode, true);
                      }
                    })
                    .catch((e) => showErrorToast(communityError(e, es)));
                },
              },
            ]);
          },
        });
      } else if (user) {
        buttons.push({
          text: t.churchChatReport,
          onPress: () => {
            Alert.alert(t.churchChatReport, t.churchChatReportConfirm, [
              { text: t.cancel, style: 'cancel' },
              {
                text: t.churchChatReport,
                style: 'destructive',
                onPress: () => {
                  void api(`/verse-comments/${encodeURIComponent(comment.id)}/report`, 'POST', {
                    reason: 'inappropriate',
                  })
                    .then(() => showSuccessToast(t.churchChatReportDone))
                    .catch((e) => showErrorToast(communityError(e, es)));
                },
              },
            ]);
          },
        });
        if (comment.userId) {
          buttons.push({
            text: t.memberBlockUser,
            style: 'destructive',
            onPress: () => {
              Alert.alert(
                t.memberBlockUser,
                t.churchChatBlockConfirm.replace('{name}', comment.authorName),
                [
                  { text: t.cancel, style: 'cancel' },
                  {
                    text: t.memberBlockUser,
                    style: 'destructive',
                    onPress: () => {
                      void api(`/users/${encodeURIComponent(comment.userId!)}/block`, 'POST', {})
                        .then(() => {
                          showSuccessToast(t.churchChatBlockDone);
                          if (activeChatChannelId) {
                            void loadChannel(activeChatChannelId, sortMode, true);
                          }
                        })
                        .catch((e) => showErrorToast(communityError(e, es)));
                    },
                  },
                ],
              );
            },
          });
        }
        if (isAdmin) {
          buttons.push({
            text: t.delete,
            style: 'destructive',
            onPress: () => {
              void api(`/mod/comments/${encodeURIComponent(comment.id)}/hide`, 'POST', {})
                .then(() => {
                  showSuccessToast(t.churchChatDeletedToast);
                  if (activeChatChannelId) {
                    void loadChannel(activeChatChannelId, sortMode, true);
                  }
                })
                .catch((e) => showErrorToast(communityError(e, es)));
            },
          });
        }
      }

      if (buttons.length === 0) {
        openAuthSheet();
        return;
      }
      buttons.push({ text: t.cancel, style: 'cancel' });
      Alert.alert(comment.authorName, undefined, buttons);
    },
    [
      activeChatChannelId,
      api,
      es,
      isAdmin,
      loadChannel,
      openAuthSheet,
      sortMode,
      t.cancel,
      t.churchChatBlockConfirm,
      t.churchChatBlockDone,
      t.churchChatDeleteConfirm,
      t.churchChatDeletedToast,
      t.churchChatEdit,
      t.churchChatReport,
      t.churchChatReportConfirm,
      t.churchChatReportDone,
      t.delete,
      t.memberBlockUser,
      user,
    ],
  );

  // Send / Edit submit
  const handleSubmit = useCallback(async () => {
    if (!activeChatChannelId || posting) return;
    if (!user) {
      Haptics.selectionAsync().catch(() => {});
      openAuthSheet();
      return;
    }
    if (!user.emailVerified) {
      showInfoToast(t.churchChatVerifyEmailHint);
      return;
    }
    if (!user.ugcTermsAccepted) {
      setUgcModalOpen(true);
      return;
    }

    const composed = formatBodyWithHymnTag(
      replyTarget ? null : taggedHymnId,
      draftBody,
    );
    let normalized: string;
    try {
      normalized = normalizeComment(composed);
    } catch (e) {
      showErrorToast(communityError(e, es));
      return;
    }

    setPosting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      if (editTarget) {
        await api(`/verse-comments/${encodeURIComponent(editTarget.id)}`, 'PATCH', {
          body: normalized,
        });
        showSuccessToast(t.churchChatEditedToast);
      } else {
        await api(`/verses/${activeChatChannelId}/comments`, 'POST', {
          body: normalized,
          parentId: replyTarget?.id ?? null,
          clientRequestId: requestIdRef.current,
        });
        requestIdRef.current = uuid.v4();
      }
      setDraftBody('');
      setTaggedHymnId(null);
      setReplyTarget(null);
      setEditTarget(null);
      Keyboard.dismiss();
      await loadChannel(activeChatChannelId, sortMode, true);
    } catch (e) {
      if (e instanceof Error && e.message === 'idempotency_conflict') {
        requestIdRef.current = uuid.v4();
      }
      showErrorToast(communityError(e, es));
    } finally {
      setPosting(false);
    }
  }, [
    activeChatChannelId,
    api,
    draftBody,
    editTarget,
    es,
    loadChannel,
    openAuthSheet,
    posting,
    replyTarget,
    sortMode,
    t.churchChatEditedToast,
    t.churchChatVerifyEmailHint,
    taggedHymnId,
    user,
  ]);

  const handleAcceptUgc = useCallback(async () => {
    if (acceptingUgc) return;
    setAcceptingUgc(true);
    try {
      await acceptUgcTerms();
      setUgcModalOpen(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      showErrorToast(communityError(e, es));
    } finally {
      setAcceptingUgc(false);
    }
  }, [acceptUgcTerms, acceptingUgc, es]);

  // Surface tokens (Sacred Ink × Apple iOS 26)
  const canvasBg = isDarkMode ? '#09090B' : '#FAF8F5';
  const cardBg = isDarkMode ? '#161619' : '#FFFFFF';
  const primaryInk = isDarkMode ? '#F7F5F2' : '#181412';
  const mutedInk = isDarkMode ? 'rgba(235,235,245,0.58)' : '#6E6660';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(24,20,18,0.08)';
  const sacredAccent = isDarkMode ? '#F4C7C9' : theme.primary;
  const headerBarHeight = insets.top + 52;
  const words = wordCount(draftBody);
  const canSend =
    draftBody.trim().length > 0 && words <= 100 && draftBody.trim().length <= 1000 && !posting;

  const taggedHymnInfo = useMemo(
    () => resolveHymnInfo(taggedHymnId),
    [resolveHymnInfo, taggedHymnId],
  );

  // Render a single post or reply body with optional interactive Hymn Card Chip
  const renderCommentBody = (rawBody: string, isReply = false) => {
    const parsed = parseHymnTagFromBody(rawBody);
    const tagged = resolveHymnInfo(parsed.hymnId);

    return (
      <View style={styles.bodyStack}>
        {tagged ? (
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push(`/hymn/${encodeURIComponent(String(tagged.id))}` as any);
            }}
            style={({ pressed }) => [
              styles.hymnTagCard,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(244,199,201,0.10)'
                  : 'rgba(110,22,25,0.07)',
                borderColor: isDarkMode
                  ? 'rgba(244,199,201,0.22)'
                  : 'rgba(110,22,25,0.16)',
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.hymnTagNumPill,
                { backgroundColor: isDarkMode ? '#FDF9F2' : theme.primary },
              ]}
            >
              <AppMenuIcon
                ios="music.note"
                android="music-note"
                size={11}
                containerSize={13}
                color={isDarkMode ? '#181412' : '#FFFFFF'}
              />
              <Text
                style={[
                  styles.hymnTagNumText,
                  { color: isDarkMode ? '#181412' : '#FFFFFF' },
                ]}
              >
                {tagged.number}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={[styles.hymnTagTitle, { color: primaryInk }]}
            >
              {tagged.title}
            </Text>
            <AppMenuIcon
              ios="chevron.right"
              android="chevron-right"
              size={11}
              containerSize={14}
              weight="semibold"
              color={sacredAccent}
            />
          </Pressable>
        ) : null}

        {parsed.cleanBody ? (
          <Text
            selectable
            style={[
              isReply ? styles.replyBodyText : styles.postBodyText,
              { color: primaryInk },
            ]}
          >
            {parsed.cleanBody}
          </Text>
        ) : null}
      </View>
    );
  };

  // Render a single post row (Glorify airy borderless style × Sacred Ink)
  const renderPostItem = (item: VerseComment, index: number) => {
    const replies = Array.isArray(item.replies) ? item.replies : [];
    const showAllReplies = Boolean(expandedReplies[item.id]);
    const visibleReplies = showAllReplies ? replies : replies.slice(0, 2);
    const ministryLabel =
      item.ministry && (MINISTRIES as Record<string, [string, string]>)[item.ministry]
        ? (MINISTRIES as Record<string, [string, string]>)[item.ministry][es ? 0 : 1]
        : null;
    const choirLabel = item.choir ? choirDisplayName(item.choir, es, choirsBySlug) : null;
    const roleChip = ministryLabel || choirLabel;

    return (
      <View
        key={item.id}
        style={[
          styles.postRow,
          index > 0 && {
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: dividerColor,
          },
        ]}
      >
        <Pressable
          onPress={() => handleVisitAuthor(item)}
          disabled={!item.userId}
          style={styles.avatarHit}
        >
          <UserAvatar
            uri={item.authorAvatarUrl}
            initials={item.authorInitials}
            size={38}
            backgroundColor={isDarkMode ? '#2C2526' : '#6E1619'}
            textColor="#FFFFFF"
          />
        </Pressable>

        <View style={styles.postContentCol}>
          {/* Header: Name + Verified + Time + Ellipsis */}
          <View style={styles.postHeaderRow}>
            <Pressable
              onPress={() => handleVisitAuthor(item)}
              disabled={!item.userId}
              style={styles.authorMetaWrap}
            >
              <Text style={[styles.authorName, { color: primaryInk }]} numberOfLines={1}>
                {item.authorName}
              </Text>
              {item.badgeVerified ? (
                <AppMenuIcon
                  ios="checkmark.seal.fill"
                  android="verified"
                  size={13}
                  containerSize={15}
                  color={sacredAccent}
                />
              ) : null}
              <Text style={[styles.timeAgo, { color: mutedInk }]}>
                {formatShortRelativeTime(item.createdAt, es)}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleCommentMenu(item)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t.shareMore}
              style={({ pressed }) => [styles.moreBtn, pressed && { opacity: 0.55 }]}
            >
              <AppMenuIcon
                ios="ellipsis"
                android="more-horiz"
                size={16}
                containerSize={20}
                color={mutedInk}
              />
            </Pressable>
          </View>

          {roleChip ? (
            <Text style={[styles.roleLine, { color: mutedInk }]} numberOfLines={1}>
              {roleChip}
            </Text>
          ) : null}

          {/* Post body + optional tagged hymn chip */}
          {renderCommentBody(item.body, false)}

          {/* Action Row (Heart + Reply) */}
          <View style={styles.postActionsRow}>
            <Pressable
              onPress={() => void handleToggleLike(item)}
              hitSlop={8}
              style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.65 }]}
            >
              <AppMenuIcon
                ios={item.likedByMe ? 'heart.fill' : 'heart'}
                android={item.likedByMe ? 'favorite' : 'favorite-border'}
                size={17}
                containerSize={20}
                color={item.likedByMe ? '#E5484D' : mutedInk}
              />
              {(item.likesCount ?? 0) > 0 ? (
                <Text
                  style={[
                    styles.actionCount,
                    { color: item.likedByMe ? '#E5484D' : mutedInk },
                  ]}
                >
                  {item.likesCount}
                </Text>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => {
                if (!user) {
                  openAuthSheet();
                  return;
                }
                Haptics.selectionAsync().catch(() => {});
                setEditTarget(null);
                setTaggedHymnId(null);
                setReplyTarget({ id: item.id, authorName: item.authorName });
                setTimeout(() => inputRef.current?.focus(), 60);
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.65 }]}
            >
              <AppMenuIcon
                ios="bubble.right"
                android="chat-bubble-outline"
                size={16.5}
                containerSize={20}
                color={mutedInk}
              />
              {replies.length > 0 ? (
                <Text style={[styles.actionCount, { color: mutedInk }]}>
                  {replies.length}
                </Text>
              ) : null}
            </Pressable>
          </View>

          {/* Threaded Replies */}
          {visibleReplies.length > 0 ? (
            <View style={[styles.repliesWrap, { borderLeftColor: dividerColor }]}>
              {visibleReplies.map((rep) => (
                <View key={rep.id} style={styles.replyItem}>
                  <Pressable
                    onPress={() => handleVisitAuthor(rep)}
                    disabled={!rep.userId}
                  >
                    <UserAvatar
                      uri={rep.authorAvatarUrl}
                      initials={rep.authorInitials}
                      size={26}
                      backgroundColor={isDarkMode ? '#2C2526' : '#6E1619'}
                      textColor="#FFFFFF"
                    />
                  </Pressable>
                  <View style={styles.replyBodyCol}>
                    <View style={styles.replyHeaderRow}>
                      <Text style={[styles.replyAuthor, { color: primaryInk }]} numberOfLines={1}>
                        {rep.authorName}
                      </Text>
                      <Text style={[styles.timeAgo, { color: mutedInk }]}>
                        {formatShortRelativeTime(rep.createdAt, es)}
                      </Text>
                      <View style={{ flex: 1 }} />
                      <Pressable
                        onPress={() => void handleToggleLike(rep, item.id)}
                        hitSlop={8}
                        style={styles.replyLikeBtn}
                      >
                        <AppMenuIcon
                          ios={rep.likedByMe ? 'heart.fill' : 'heart'}
                          android={rep.likedByMe ? 'favorite' : 'favorite-border'}
                          size={13.5}
                          containerSize={16}
                          color={rep.likedByMe ? '#E5484D' : mutedInk}
                        />
                        {(rep.likesCount ?? 0) > 0 ? (
                          <Text
                            style={[
                              styles.replyLikeCount,
                              { color: rep.likedByMe ? '#E5484D' : mutedInk },
                            ]}
                          >
                            {rep.likesCount}
                          </Text>
                        ) : null}
                      </Pressable>
                    </View>
                    {renderCommentBody(rep.body, true)}
                  </View>
                </View>
              ))}

              {replies.length > 2 ? (
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setExpandedReplies((prev) => ({
                      ...prev,
                      [item.id]: !prev[item.id],
                    }));
                  }}
                  style={styles.toggleRepliesBtn}
                >
                  <Text style={[styles.toggleRepliesText, { color: sacredAccent }]}>
                    {showAllReplies
                      ? t.churchChatHideReplies
                      : t.churchChatViewReplies.replace('{n}', String(replies.length))}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  // Top Header + Circular Channel Strip + Warm Prompt Card (shared across Chat & Populares)
  const listHeader = (
    <View style={[styles.headerContent, IS_IPAD && styles.tabletCenter]}>
      {/* Circular Glorify-Style Channel Medallion Strip */}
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
                if (activeTab === ch.id) return;
                Haptics.selectionAsync().catch(() => {});
                setActiveTab(ch.id);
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
                    size={24}
                    containerSize={28}
                    weight="semibold"
                    color="#FFFFFF"
                  />
                </LinearGradient>
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.channelLabel,
                  { color: selected ? primaryInk : mutedInk },
                  selected && fonts.sansSemiBold,
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Featured Warm Prompt Banner Card (Sacred Ink × Glorify) */}
      <LinearGradient
        colors={isDarkMode ? activeMeta.promptDarkBg : activeMeta.promptLightBg}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.promptCard,
          {
            borderColor: isDarkMode
              ? 'rgba(255,255,255,0.10)'
              : 'rgba(110,22,25,0.10)',
          },
        ]}
      >
        <Text
          style={[
            styles.promptKicker,
            { color: isDarkMode ? activeMeta.accentDark : activeMeta.accentLight },
          ]}
        >
          {getChannelLabel(activeTab, t)}
        </Text>
        <Text style={[styles.promptHeadline, { color: primaryInk }]}>
          {getChannelPrompt(activeTab, t)}
        </Text>
        <View style={styles.promptFooterRow}>
          <View style={styles.promptMetaChip}>
            <AppMenuIcon
              ios={activeChatChannelId ? 'bubble.left' : 'flame.fill'}
              android={activeChatChannelId ? 'chat-bubble-outline' : 'local-fire-department'}
              size={14}
              containerSize={16}
              color={isDarkMode ? activeMeta.accentDark : activeMeta.accentLight}
            />
            <Text style={[styles.promptMetaText, { color: mutedInk }]}>
              {activeChatChannelId
                ? commentsCount === 1
                  ? t.churchChatMessagesCount_one
                  : t.churchChatMessagesCount_other.replace('{n}', String(commentsCount))
                : `${popularHymns.length} ${t.tabHymns.toLowerCase()}`}
            </Text>
          </View>

          {activeChatChannelId ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                void Linking.openURL('https://himnarioebp.com/terms.html#community').catch(() => {});
              }}
              hitSlop={8}
            >
              <Text style={[styles.guidelinesLink, { color: mutedInk }]}>
                {t.churchChatGuidelines}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </LinearGradient>
    </View>
  );

  const composerBottomPad = Math.max(insets.bottom, 12);

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <KeyboardAvoidingView
        style={styles.flex1}
        behavior={IS_IOS ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={styles.flex1}
          contentContainerStyle={{
            paddingTop: headerBarHeight + 6,
            paddingBottom: activeChatChannelId ? 24 : Math.max(insets.bottom, 24) + 24,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          refreshControl={
            activeChatChannelId ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadChannel(activeChatChannelId, sortMode, true)}
                tintColor={sacredAccent}
                progressViewOffset={headerBarHeight}
              />
            ) : undefined
          }
        >
          {listHeader}

          {/* ─── CHANNEL BODY: Live Chat Feed OR Most Popular Hymns ─── */}
          <View style={[styles.feedContainer, IS_IPAD && styles.tabletCenter]}>
            {activeChatChannelId ? (
              loading && comments.length === 0 ? (
                <View style={styles.stateBox}>
                  <ActivityIndicator size="small" color={sacredAccent} />
                </View>
              ) : loadError && comments.length === 0 ? (
                <View style={styles.stateBox}>
                  <Text style={[styles.emptyBody, { color: mutedInk }]}>{loadError}</Text>
                  <Pressable
                    onPress={() => void loadChannel(activeChatChannelId, sortMode, false)}
                    style={[styles.retryPill, { backgroundColor: theme.primary }]}
                  >
                    <Text style={[styles.retryPillText, { color: theme.onPrimary }]}>
                      {t.offlineAudioRetry}
                    </Text>
                  </Pressable>
                </View>
              ) : comments.length === 0 ? (
                <View style={styles.stateBox}>
                  <View
                    style={[
                      styles.emptyIconCircle,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.08)'
                          : 'rgba(110,22,25,0.08)',
                      },
                    ]}
                  >
                    <AppMenuIcon
                      ios={activeMeta.iosIcon as any}
                      android={activeMeta.androidIcon as any}
                      size={26}
                      containerSize={32}
                      color={sacredAccent}
                    />
                  </View>
                  <Text style={[styles.emptyTitle, { color: primaryInk }]}>
                    {t.churchChatEmptyTitle}
                  </Text>
                  <Text style={[styles.emptyBody, { color: mutedInk }]}>
                    {t.churchChatEmptyBody}
                  </Text>
                  <Pressable
                    onPress={() => {
                      if (!user) {
                        openAuthSheet();
                      } else {
                        inputRef.current?.focus();
                      }
                    }}
                    style={({ pressed }) => [
                      styles.retryPill,
                      { backgroundColor: isDarkMode ? '#FDF9F2' : theme.primary },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.retryPillText,
                        { color: isDarkMode ? '#141211' : theme.onPrimary },
                      ]}
                    >
                      {user ? t.churchChatStartWriting : t.authSignIn}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  {comments.map((item, idx) => renderPostItem(item, idx))}
                  {nextCursor ? (
                    <Pressable
                      onPress={() => void handleLoadMore()}
                      disabled={loadingMore}
                      style={({ pressed }) => [
                        styles.loadMoreBtn,
                        { borderColor: dividerColor, opacity: pressed ? 0.7 : 1 },
                      ]}
                    >
                      {loadingMore ? (
                        <ActivityIndicator size="small" color={sacredAccent} />
                      ) : (
                        <Text style={[styles.loadMoreText, { color: sacredAccent }]}>
                          {t.churchChatLoadMore}
                        </Text>
                      )}
                    </Pressable>
                  ) : null}
                </>
              )
            ) : topLoading && popularHymns.length === 0 ? (
              <View style={styles.stateBox}>
                <ActivityIndicator size="small" color={sacredAccent} />
              </View>
            ) : popularHymns.length === 0 ? (
              <View style={styles.stateBox}>
                <Text style={[styles.emptyBody, { color: mutedInk }]}>
                  {t.churchChatPopularEmpty}
                </Text>
              </View>
            ) : (
              <View style={styles.popularList}>
                {popularHymns.map((entry, idx) => {
                  const idStr = String(entry.localized.id);
                  const canPlay = hasHymnAudio(idStr);
                  const commentCount = hymnCommentCounts[entry.slug] ?? 0;
                  const rankColor =
                    idx < 3
                      ? isDarkMode
                        ? '#F2CE8E'
                        : '#8C5614'
                      : mutedInk;
                  const catLabel = entry.raw.categories
                    ? translateCategories(entry.raw.categories, language)
                    : '';

                  return (
                    <View
                      key={idStr}
                      style={[
                        styles.popularRow,
                        idx > 0 && {
                          borderTopWidth: StyleSheet.hairlineWidth,
                          borderTopColor: dividerColor,
                        },
                      ]}
                    >
                      <Text style={[styles.popularRank, { color: rankColor }]}>
                        {idx + 1}
                      </Text>

                      <Pressable
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          router.push(`/hymn/${encodeURIComponent(idStr)}` as any);
                        }}
                        style={styles.popularMainHit}
                      >
                        <View style={styles.popularTitleRow}>
                          <Text style={[styles.popularHymnNum, { color: sacredAccent }]}>
                            {entry.localized.number}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[styles.popularHymnTitle, { color: primaryInk }]}
                          >
                            {entry.localized.title}
                          </Text>
                        </View>
                        <View style={styles.popularMetaRow}>
                          <AppMenuIcon
                            ios="heart.fill"
                            android="favorite"
                            size={11}
                            containerSize={13}
                            color="#E5484D"
                          />
                          <Text style={[styles.popularMetaText, { color: mutedInk }]}>
                            {entry.likes}
                          </Text>
                          {commentCount > 0 ? (
                            <>
                              <Text style={[styles.popularMetaDot, { color: mutedInk }]}>·</Text>
                              <AppMenuIcon
                                ios="bubble.left"
                                android="chat-bubble-outline"
                                size={11}
                                containerSize={13}
                                color={mutedInk}
                              />
                              <Text style={[styles.popularMetaText, { color: mutedInk }]}>
                                {commentCount}
                              </Text>
                            </>
                          ) : null}
                          {catLabel ? (
                            <>
                              <Text style={[styles.popularMetaDot, { color: mutedInk }]}>·</Text>
                              <Text
                                numberOfLines={1}
                                style={[styles.popularMetaText, { color: mutedInk, flexShrink: 1 }]}
                              >
                                {catLabel}
                              </Text>
                            </>
                          ) : null}
                        </View>
                      </Pressable>

                      {canPlay ? (
                        <Pressable
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                            openPlayer(
                              idStr,
                              popularHymns.map((p) => String(p.localized.id)),
                              { label: t.churchChatChannelPopular, shuffle: false },
                            );
                          }}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel={t.favoritesPlayNow}
                          style={({ pressed }) => [
                            styles.popularIconBtn,
                            {
                              backgroundColor: isDarkMode
                                ? 'rgba(255,255,255,0.08)'
                                : 'rgba(24,20,18,0.06)',
                              opacity: pressed ? 0.7 : 1,
                            },
                          ]}
                        >
                          <AppMenuIcon
                            ios="play.fill"
                            android="play-arrow"
                            size={13}
                            containerSize={16}
                            color={primaryInk}
                          />
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setPopularChatHymn(entry.localized);
                        }}
                        style={({ pressed }) => [
                          styles.popularChatPill,
                          {
                            backgroundColor: isDarkMode
                              ? 'rgba(244,199,201,0.14)'
                              : 'rgba(110,22,25,0.09)',
                            opacity: pressed ? 0.75 : 1,
                          },
                        ]}
                      >
                        <AppMenuIcon
                          ios="bubble.left.and.bubble.right"
                          android="forum"
                          size={13}
                          containerSize={15}
                          color={sacredAccent}
                        />
                        <Text style={[styles.popularChatPillText, { color: sacredAccent }]}>
                          {t.churchChatOpenHymnChat}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* ─── Floating Glorify × Liquid Glass Bottom Composer Bar ─── */}
        {activeChatChannelId ? (
          <View
            style={[
              styles.composerWrap,
              IS_IPAD && styles.tabletCenter,
              {
                paddingBottom: composerBottomPad,
                backgroundColor: canvasBg,
                borderTopColor: dividerColor,
              },
            ]}
          >
            {/* Active context chip (Replying / Editing / Tagged Hymn) */}
            {replyTarget || editTarget || taggedHymnInfo ? (
              <View style={styles.composerChipsRow}>
                {replyTarget ? (
                  <View
                    style={[
                      styles.composerContextChip,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.09)'
                          : 'rgba(110,22,25,0.08)',
                      },
                    ]}
                  >
                    <Text style={[styles.composerContextText, { color: primaryInk }]} numberOfLines={1}>
                      {t.churchChatReplyingTo.replace('{name}', replyTarget.authorName)}
                    </Text>
                    <Pressable onPress={() => setReplyTarget(null)} hitSlop={8}>
                      <AppMenuIcon ios="xmark" android="close" size={12} color={mutedInk} />
                    </Pressable>
                  </View>
                ) : null}

                {editTarget ? (
                  <View
                    style={[
                      styles.composerContextChip,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.09)'
                          : 'rgba(110,22,25,0.08)',
                      },
                    ]}
                  >
                    <Text style={[styles.composerContextText, { color: primaryInk }]}>
                      {t.churchChatEditing}
                    </Text>
                    <Pressable
                      onPress={() => {
                        setEditTarget(null);
                        setDraftBody('');
                        setTaggedHymnId(null);
                      }}
                      hitSlop={8}
                    >
                      <AppMenuIcon ios="xmark" android="close" size={12} color={mutedInk} />
                    </Pressable>
                  </View>
                ) : null}

                {taggedHymnInfo && !replyTarget ? (
                  <View
                    style={[
                      styles.composerContextChip,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(244,199,201,0.14)'
                          : 'rgba(110,22,25,0.09)',
                      },
                    ]}
                  >
                    <AppMenuIcon ios="music.note" android="music-note" size={12} color={sacredAccent} />
                    <Text
                      style={[styles.composerContextText, { color: sacredAccent }]}
                      numberOfLines={1}
                    >
                      {`${taggedHymnInfo.number} · ${taggedHymnInfo.title}`}
                    </Text>
                    <Pressable onPress={() => setTaggedHymnId(null)} hitSlop={8}>
                      <AppMenuIcon ios="xmark" android="close" size={12} color={sacredAccent} />
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ) : null}

            <GlassSurface
              glassEffectStyle="regular"
              isInteractive
              intensity={76}
              tonalColor={isDarkMode ? '#1C1C20' : '#FFFFFF'}
              style={[
                styles.composerPill,
                {
                  borderColor: isDarkMode
                    ? 'rgba(255,255,255,0.14)'
                    : 'rgba(24,20,18,0.10)',
                  backgroundColor: IS_IOS ? undefined : cardBg,
                },
              ]}
            >
              {/* Left "+" Hymn Tag Button (like Glorify's circular +) */}
              {!replyTarget ? (
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    if (!user) {
                      openAuthSheet();
                      return;
                    }
                    setHymnPickerQuery('');
                    setHymnPickerOpen(true);
                  }}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t.churchChatTagHymn}
                  style={({ pressed }) => [
                    styles.plusBtn,
                    {
                      backgroundColor: taggedHymnId
                        ? isDarkMode
                          ? '#FDF9F2'
                          : theme.primary
                        : isDarkMode
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(24,20,18,0.08)',
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <AppMenuIcon
                    ios={taggedHymnId ? 'music.note' : 'plus'}
                    android={taggedHymnId ? 'music-note' : 'add'}
                    size={16}
                    containerSize={20}
                    weight="bold"
                    color={
                      taggedHymnId
                        ? isDarkMode
                          ? '#141211'
                          : '#FFFFFF'
                        : primaryInk
                    }
                  />
                </Pressable>
              ) : null}

              {user ? (
                <TextInput
                  ref={inputRef}
                  value={draftBody}
                  onChangeText={setDraftBody}
                  placeholder={
                    replyTarget
                      ? t.churchChatComposerReplyPlaceholder
                      : getComposerPlaceholder(activeChatChannelId, t)
                  }
                  placeholderTextColor={mutedInk}
                  multiline
                  maxLength={1000}
                  style={[styles.composerInput, { color: primaryInk }]}
                />
              ) : (
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    openAuthSheet();
                  }}
                  style={styles.composerGuestHit}
                >
                  <Text style={[styles.composerGuestText, { color: mutedInk }]} numberOfLines={1}>
                    {t.churchChatComposerSignIn}
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={() => void handleSubmit()}
                disabled={!canSend && Boolean(user)}
                accessibilityRole="button"
                accessibilityLabel={t.sendFeedback}
                style={({ pressed }) => [
                  styles.sendBtn,
                  {
                    backgroundColor: canSend
                      ? isDarkMode
                        ? '#FDF9F2'
                        : theme.primary
                      : isDarkMode
                        ? 'rgba(255,255,255,0.10)'
                        : 'rgba(24,20,18,0.08)',
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                {posting ? (
                  <ActivityIndicator
                    size="small"
                    color={isDarkMode ? '#141211' : '#FFFFFF'}
                  />
                ) : (
                  <AppMenuIcon
                    ios="arrow.up"
                    android="arrow-upward"
                    size={16}
                    containerSize={18}
                    weight="bold"
                    color={
                      canSend
                        ? isDarkMode
                          ? '#141211'
                          : '#FFFFFF'
                        : mutedInk
                    }
                  />
                )}
              </Pressable>
            </GlassSurface>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      {/* ─── Floating Frosted Top Navigation Bar ─── */}
      <View style={[styles.topBar, { height: headerBarHeight, paddingTop: insets.top }]}>
        {IS_IOS ? (
          <BlurView
            intensity={82}
            tint={isDarkMode ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: isDarkMode ? 'rgba(9,9,11,0.96)' : 'rgba(250,248,245,0.96)' },
            ]}
          />
        )}
        <View style={[styles.topBarBorder, { backgroundColor: dividerColor }]} />

        <View style={[styles.topBarInner, IS_IPAD && styles.tabletCenter]}>
          <GlassSurface
            glassEffectStyle="regular"
            isInteractive
            intensity={64}
            style={[
              styles.backCircle,
              !IS_IOS && {
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(24,20,18,0.06)',
              },
            ]}
          >
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                router.back();
              }}
              accessibilityRole="button"
              accessibilityLabel={t.goBack}
              style={({ pressed }) => [styles.backHit, pressed && { opacity: 0.7 }]}
            >
              <AppMenuIcon
                ios="chevron.left"
                android="arrow-back"
                size={19}
                containerSize={22}
                weight="semibold"
                color={primaryInk}
              />
            </Pressable>
          </GlassSurface>

          <Text style={[styles.topBarTitle, { color: primaryInk }]} numberOfLines={1}>
            {t.churchChatTitle}
          </Text>

          {activeChatChannelId ? (
            <View
              style={[
                styles.sortPillGroup,
                {
                  backgroundColor: isDarkMode
                    ? 'rgba(255,255,255,0.09)'
                    : 'rgba(24,20,18,0.06)',
                },
              ]}
            >
              {(['newest', 'top'] as const).map((mode) => {
                const active = sortMode === mode;
                return (
                  <Pressable
                    key={mode}
                    onPress={() => {
                      if (sortMode === mode) return;
                      Haptics.selectionAsync().catch(() => {});
                      setSortMode(mode);
                    }}
                    style={[
                      styles.sortPillBtn,
                      active && {
                        backgroundColor: isDarkMode ? '#FDF9F2' : theme.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.sortPillText,
                        {
                          color: active
                            ? isDarkMode
                              ? '#141211'
                              : '#FFFFFF'
                            : mutedInk,
                        },
                      ]}
                    >
                      {mode === 'newest' ? t.churchChatSortRecent : t.churchChatSortPopular}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={{ width: 38 }} />
          )}
        </View>
      </View>

      {/* ─── Hymn Tag Picker Modal (native pageSheet) ─── */}
      <Modal
        visible={hymnPickerOpen}
        animationType="slide"
        presentationStyle={IS_IOS ? 'pageSheet' : 'fullScreen'}
        onRequestClose={() => setHymnPickerOpen(false)}
      >
        <View style={[styles.modalRoot, { backgroundColor: canvasBg }]}>
          <View
            style={[
              styles.modalHeader,
              {
                paddingTop: IS_IOS ? 18 : insets.top + 14,
                borderBottomColor: dividerColor,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: primaryInk }]}>
              {t.churchChatTagHymnTitle}
            </Text>
            <GlassCloseButton
              onPress={() => setHymnPickerOpen(false)}
              accessibilityLabel={t.close}
            />
          </View>

          <View style={styles.modalSearchWrap}>
            <View
              style={[
                styles.modalSearchBox,
                {
                  backgroundColor: isDarkMode ? '#1C1C20' : '#FFFFFF',
                  borderColor: dividerColor,
                },
              ]}
            >
              <AppMenuIcon ios="magnifyingglass" android="search" size={16} color={mutedInk} />
              <TextInput
                value={hymnPickerQuery}
                onChangeText={setHymnPickerQuery}
                placeholder={t.churchChatTagHymnSearch}
                placeholderTextColor={mutedInk}
                style={[styles.modalSearchInput, { color: primaryInk }]}
                autoFocus
                clearButtonMode="while-editing"
              />
            </View>
          </View>

          <FlatList
            data={pickerHymns}
            keyExtractor={(h: any) => String(h.id)}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 16 }}
            renderItem={({ item: h }) => {
              const selected = taggedHymnId === String(h.id);
              return (
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setTaggedHymnId(String(h.id));
                    setHymnPickerOpen(false);
                    setTimeout(() => inputRef.current?.focus(), 180);
                  }}
                  style={({ pressed }) => [
                    styles.pickerRow,
                    {
                      borderBottomColor: dividerColor,
                      backgroundColor: pressed
                        ? isDarkMode
                          ? 'rgba(255,255,255,0.06)'
                          : 'rgba(110,22,25,0.05)'
                        : 'transparent',
                    },
                  ]}
                >
                  <Text style={[styles.pickerNum, { color: sacredAccent }]}>{h.number}</Text>
                  <Text numberOfLines={1} style={[styles.pickerTitle, { color: primaryInk }]}>
                    {h.title}
                  </Text>
                  {selected ? (
                    <AppMenuIcon ios="checkmark.circle.fill" android="check-circle" size={18} color={sacredAccent} />
                  ) : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>

      {/* ─── UGC Community Guidelines Acceptance Modal (App Store Guideline 1.2) ─── */}
      <Modal
        visible={ugcModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUgcModalOpen(false)}
      >
        <View style={styles.ugcOverlay}>
          <View
            style={[
              styles.ugcCard,
              { backgroundColor: cardBg, borderColor: dividerColor },
            ]}
          >
            <Text style={[styles.ugcTitle, { color: primaryInk }]}>
              {t.churchChatUgcTitle}
            </Text>
            <Text style={[styles.ugcBody, { color: mutedInk }]}>
              {t.churchChatUgcBody}
            </Text>
            <View style={styles.ugcActions}>
              <Pressable
                onPress={() => setUgcModalOpen(false)}
                style={[styles.ugcSecondaryBtn, { borderColor: dividerColor }]}
              >
                <Text style={[styles.ugcSecondaryText, { color: primaryInk }]}>{t.cancel}</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleAcceptUgc()}
                disabled={acceptingUgc}
                style={[
                  styles.ugcPrimaryBtn,
                  { backgroundColor: isDarkMode ? '#FDF9F2' : theme.primary },
                ]}
              >
                {acceptingUgc ? (
                  <ActivityIndicator size="small" color={isDarkMode ? '#141211' : '#FFFFFF'} />
                ) : (
                  <Text
                    style={[
                      styles.ugcPrimaryText,
                      { color: isDarkMode ? '#141211' : '#FFFFFF' },
                    ]}
                  >
                    {t.churchChatUgcAccept}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ─── Per-Hymn Live Discussion Sheet (from Populares tab) ─── */}
      {popularChatHymn ? (
        <VerseDiscussionSheet
          visible={Boolean(popularChatHymn)}
          onClose={() => setPopularChatHymn(null)}
          verse={{
            id: `hymn-${slugifyHymnId(popularChatHymn.id)}`,
            es: { ref: `${popularChatHymn.number} · ${popularChatHymn.title}`, text: '' },
            en: { ref: `${popularChatHymn.number} · ${popularChatHymn.title}`, text: '' },
          }}
          titleOverride={{
            es: strings.es.readerHymnCommentsTitle,
            en: strings.en.readerHymnCommentsTitle,
          }}
          subtitleOverride={`${
            String(popularChatHymn.id).startsWith('E') ? t.readerChorusWord : t.readerHymnWord
          } ${popularChatHymn.number} · ${popularChatHymn.title}`}
          onChanged={() => {
            const slug = slugifyHymnId(popularChatHymn.id);
            void api<HymnSummary>(`/hymns/${slug}/summary`)
              .then((s) => {
                if (typeof s?.commentsCount === 'number') {
                  setHymnCommentCounts((prev) => ({ ...prev, [slug]: s.commentsCount }));
                }
              })
              .catch(() => {});
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex1: {
    flex: 1,
  },
  tabletCenter: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    justifyContent: 'flex-end',
  },
  topBarBorder: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  topBarInner: {
    height: 52,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  backCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
  },
  backHit: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    ...fonts.roundedBold,
    fontSize: 18,
    letterSpacing: -0.3,
    flex: 1,
  },
  sortPillGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  sortPillBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  sortPillText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
    letterSpacing: -0.1,
  },
  headerContent: {
    paddingTop: 10,
  },
  channelStrip: {
    paddingHorizontal: 16,
    gap: 14,
    paddingBottom: 14,
  },
  channelItem: {
    alignItems: 'center',
    width: 72,
    gap: 6,
  },
  channelRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2.25,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelLabel: {
    ...fonts.sansMedium,
    fontSize: 12,
    letterSpacing: -0.15,
    textAlign: 'center',
  },
  promptCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 8,
  },
  promptKicker: {
    ...fonts.sansBold,
    fontSize: 11.5,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  promptHeadline: {
    ...fonts.roundedSemiBold,
    fontSize: 17.5,
    lineHeight: 23.5,
    letterSpacing: -0.25,
  },
  promptFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  promptMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  promptMetaText: {
    ...fonts.sansMedium,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  guidelinesLink: {
    ...fonts.sansMedium,
    fontSize: 12.5,
    textDecorationLine: 'underline',
  },
  feedContainer: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  postRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 16,
  },
  avatarHit: {
    paddingTop: 1,
  },
  postContentCol: {
    flex: 1,
    gap: 4,
  },
  postHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  authorMetaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  authorName: {
    ...fonts.sansSemiBold,
    fontSize: 15,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  timeAgo: {
    ...fonts.sansRegular,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  roleLine: {
    ...fonts.sansRegular,
    fontSize: 12,
    marginTop: -2,
    marginBottom: 2,
  },
  moreBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  bodyStack: {
    gap: 8,
    marginTop: 2,
  },
  hymnTagCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingLeft: 7,
    paddingRight: 10,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  hymnTagNumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  hymnTagNumText: {
    ...fonts.sansBold,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  hymnTagTitle: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    flex: 1,
  },
  postBodyText: {
    ...fonts.sansRegular,
    fontSize: 15.5,
    lineHeight: 22,
  },
  postActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionCount: {
    ...fonts.sansMedium,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  repliesWrap: {
    marginTop: 10,
    paddingLeft: 12,
    borderLeftWidth: 2,
    gap: 10,
  },
  replyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  replyBodyCol: {
    flex: 1,
    gap: 2,
  },
  replyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  replyAuthor: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    flexShrink: 1,
  },
  replyBodyText: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 19.5,
  },
  replyLikeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  replyLikeCount: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  toggleRepliesBtn: {
    paddingVertical: 2,
  },
  toggleRepliesText: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    ...fonts.roundedBold,
    fontSize: 18,
    textAlign: 'center',
  },
  emptyBody: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 300,
  },
  retryPill: {
    marginTop: 6,
    paddingHorizontal: 20,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryPillText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
  loadMoreBtn: {
    marginVertical: 14,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  loadMoreText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
  },
  // Popular Hymns list
  popularList: {
    paddingTop: 4,
  },
  popularRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
  },
  popularRank: {
    ...fonts.roundedBold,
    fontSize: 15,
    width: 24,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  popularMainHit: {
    flex: 1,
    gap: 3,
  },
  popularTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  popularHymnNum: {
    ...fonts.bold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  popularHymnTitle: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
    flex: 1,
    letterSpacing: -0.2,
  },
  popularMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  popularMetaText: {
    ...fonts.sansRegular,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  popularMetaDot: {
    fontSize: 12,
  },
  popularIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popularChatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 34,
    borderRadius: 999,
  },
  popularChatPillText: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
  },
  // Floating Glorify × Liquid Glass Composer Bar
  composerWrap: {
    paddingHorizontal: 14,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  composerChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 2,
  },
  composerContextChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    maxWidth: '92%',
  },
  composerContextText: {
    ...fonts.sansMedium,
    fontSize: 12.5,
    flexShrink: 1,
  },
  composerPill: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: 28,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  plusBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    ...fonts.sansRegular,
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    maxHeight: 96,
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  composerGuestHit: {
    flex: 1,
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  composerGuestText: {
    ...fonts.sansRegular,
    fontSize: 15,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Hymn Tag Picker Modal
  modalRoot: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    ...fonts.roundedBold,
    fontSize: 19,
    letterSpacing: -0.3,
  },
  modalSearchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modalSearchInput: {
    ...fonts.sansRegular,
    flex: 1,
    fontSize: 15,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerNum: {
    ...fonts.bold,
    fontSize: 16,
    width: 44,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  pickerTitle: {
    ...fonts.sansMedium,
    fontSize: 15.5,
    flex: 1,
  },
  // UGC Modal
  ugcOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  ugcCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    gap: 12,
  },
  ugcTitle: {
    ...fonts.roundedBold,
    fontSize: 19,
  },
  ugcBody: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    lineHeight: 20.5,
  },
  ugcActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  ugcSecondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ugcSecondaryText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
  ugcPrimaryBtn: {
    flex: 1.4,
    height: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ugcPrimaryText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
});
