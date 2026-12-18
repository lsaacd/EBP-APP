/**
 * CommunityChatScreen (`/community-chat`) — Full-screen Church Community, Hymn Chat & Testimonies.
 *
 * Calm, typographic, Apple-editorial design in Himnario El Buen Pastor's Sacred Ink language:
 * - Hand-crafted cross-free architectural & bookplate SVG tiles (`CommunityChannelArtwork`)
 * - Editorial serif prompt masthead with a 2.5pt Sacred Ink left rule (zero heavy gradient boxes)
 * - Airy borderless thread stream with printed-hymnal-slip hymn tags & threaded replies
 * - Crisp iOS Messages–style bottom composer with `+` Hymn Tagging
 * - 5th tab (`popular`): live `/hymns/top` Most Popular Hymns hub with 1-tap `Chat` opening each
 *   hymn's live `VerseDiscussionSheet` (`hymn-${slug}`), Play audio, or Read lyrics.
 *
 * Powered 100% by existing live Cloudflare Worker endpoints with zero backend schema changes.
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
  isChatChannelId,
  isCommunityTabKey,
  parseHymnTagFromBody,
  rankPopularHymns,
  type CommunityChatChannelId,
  type CommunityTabKey,
} from '../utils/communityChat';
import { useTopHymns } from '../utils/topHymns';
import { slugifyHymnId, type HymnSummary } from '../utils/hymnCommunity';
import { seedMemberPreview } from '../utils/memberProfileCache';
import { showErrorToast, showInfoToast, showSuccessToast } from '../utils/toast';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from '../components/AppMenuIcon';
import CommunityChannelArtwork from '../components/CommunityChannelArtwork';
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

function createRequestId(): string {
  try {
    const id = uuid?.v4?.();
    if (typeof id === 'string' && id.length >= 16) return id;
  } catch {
    // Fallback below if native crypto/uuid module is unavailable
  }
  const rand = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).slice(1);
  return `${rand()}${rand()}-${rand()}-4${rand().slice(1)}-a${rand().slice(1)}-${rand()}${rand()}${rand()}`;
}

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

  const paramChannel = Array.isArray(params.channel) ? params.channel[0] : params.channel;
  const paramCompose = Array.isArray(params.compose) ? params.compose[0] : params.compose;

  const initialChannel: CommunityTabKey = isCommunityTabKey(paramChannel)
    ? paramChannel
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
  const requestIdRef = useRef<string>(createRequestId());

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
    if (isCommunityTabKey(paramChannel)) {
      setActiveTab(paramChannel);
    }
  }, [paramChannel]);

  useEffect(() => {
    if (paramCompose === '1' && isChatChannelId(activeTab) && user?.emailVerified) {
      const timer = setTimeout(() => inputRef.current?.focus(), 260);
      return () => clearTimeout(timer);
    }
  }, [paramCompose, activeTab, user?.emailVerified]);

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
          if (item?.id && !seen.has(item.id)) {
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

  // Popular Hymns list — strictly type-safe wrapper preventing rankByLikes crashes
  const popularHymns = useMemo(() => {
    if (activeTab !== 'popular') return [];
    return rankPopularHymns(ALL_RAW_HYMNS, topLikes, 30).map(({ hymn, slug, likes }) => ({
      raw: hymn,
      localized: getLocalizedHymn(hymn, displayHymnLang),
      slug,
      likes,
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
        const num = String(h?.number ?? '').toLowerCase();
        const id = String(h?.id ?? '').toLowerCase();
        const title = String(h?.title ?? '').toLowerCase();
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
      if (!comment?.userId) return;
      Haptics.selectionAsync().catch(() => {});
      if (user && comment.userId === user.id) {
        router.push('/my-profile' as any);
        return;
      }
      seedMemberPreview({
        id: comment.userId,
        name: comment.authorName || '',
        initials: comment.authorInitials || '•',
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
      if (!comment?.id || likingIdsRef.current.has(comment.id)) return;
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
      if (!comment?.id) return;
      Haptics.selectionAsync().catch(() => {});
      const safeAuthor = comment.authorName || '';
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
            const parsed = parseHymnTagFromBody(comment.body || '');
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
                t.churchChatBlockConfirm.replace('{name}', safeAuthor),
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
      Alert.alert(safeAuthor, undefined, buttons);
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
        requestIdRef.current = createRequestId();
      }
      setDraftBody('');
      setTaggedHymnId(null);
      setReplyTarget(null);
      setEditTarget(null);
      Keyboard.dismiss();
      await loadChannel(activeChatChannelId, sortMode, true);
    } catch (e) {
      if (e instanceof Error && e.message === 'idempotency_conflict') {
        requestIdRef.current = createRequestId();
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

  const handleGoBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/church' as any);
    }
  }, [router]);

  // Unified editorial surface tokens (Warm Archival Paper Light / Pure OLED Dark)
  const canvasBg = isDarkMode ? '#000000' : '#FAF8F5';
  const surfaceBg = isDarkMode ? '#141416' : '#FFFFFF';
  const slipBg = isDarkMode ? '#161619' : '#F3EFE8';
  const inputBg = isDarkMode ? '#1C1C1E' : '#F1EDE6';
  const primaryInk = isDarkMode ? '#F5F3EF' : '#161412';
  const mutedInk = isDarkMode ? 'rgba(235,235,245,0.56)' : '#6E6760';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(22,20,18,0.09)';
  const sacredAccent = isDarkMode ? '#E8B4B6' : theme.primary;
  const sacredRule = isDarkMode ? '#B85A5E' : theme.primary;
  const avatarBg = isDarkMode ? '#272426' : '#6E1619';
  const headerBarHeight = insets.top + 50;

  const words = wordCount(draftBody);
  const canSend =
    draftBody.trim().length > 0 && words <= 100 && draftBody.trim().length <= 1000 && !posting;

  const taggedHymnInfo = useMemo(
    () => resolveHymnInfo(taggedHymnId),
    [resolveHymnInfo, taggedHymnId],
  );

  // Render post or reply body + miniature printed-hymnal-slip tag
  const renderCommentBody = (rawBody: string, isReply = false) => {
    const parsed = parseHymnTagFromBody(rawBody || '');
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
              styles.hymnSlip,
              {
                backgroundColor: slipBg,
                borderColor: dividerColor,
                borderLeftColor: sacredRule,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <View style={styles.hymnSlipBody}>
              <Text style={[styles.hymnSlipNum, { color: sacredAccent }]}>
                {`#${tagged.number}`}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.hymnSlipTitle, { color: primaryInk }]}
              >
                {tagged.title}
              </Text>
            </View>
            <AppMenuIcon
              ios="chevron.right"
              android="chevron-right"
              size={11}
              containerSize={14}
              weight="semibold"
              color={mutedInk}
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

  // Render a single borderless editorial thread row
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
    const relTime = formatShortRelativeTime(item.createdAt, es);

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
            initials={item.authorInitials || '•'}
            size={36}
            backgroundColor={avatarBg}
            textColor="#FFFFFF"
          />
        </Pressable>

        <View style={styles.postContentCol}>
          {/* Header: Name + Verified + · Time + Overflow */}
          <View style={styles.postHeaderRow}>
            <Pressable
              onPress={() => handleVisitAuthor(item)}
              disabled={!item.userId}
              style={styles.authorMetaWrap}
            >
              <Text style={[styles.authorName, { color: primaryInk }]} numberOfLines={1}>
                {item.authorName || ''}
              </Text>
              {item.badgeVerified ? (
                <AppMenuIcon
                  ios="checkmark.seal.fill"
                  android="verified"
                  size={12.5}
                  containerSize={14}
                  color={sacredAccent}
                />
              ) : null}
              {relTime ? (
                <Text style={[styles.timeAgo, { color: mutedInk }]}>
                  {`· ${relTime}`}
                </Text>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => handleCommentMenu(item)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t.shareMore}
              style={({ pressed }) => [styles.moreBtn, pressed && { opacity: 0.5 }]}
            >
              <AppMenuIcon
                ios="ellipsis"
                android="more-horiz"
                size={15}
                containerSize={19}
                color={mutedInk}
              />
            </Pressable>
          </View>

          {roleChip ? (
            <Text style={[styles.roleLine, { color: mutedInk }]} numberOfLines={1}>
              {roleChip}
            </Text>
          ) : null}

          {renderCommentBody(item.body, false)}

          {/* Minimalist Ghost Actions (Heart + Reply) */}
          <View style={styles.postActionsRow}>
            <Pressable
              onPress={() => void handleToggleLike(item)}
              hitSlop={8}
              style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.6 }]}
            >
              <AppMenuIcon
                ios={item.likedByMe ? 'heart.fill' : 'heart'}
                android={item.likedByMe ? 'favorite' : 'favorite-border'}
                size={16.5}
                containerSize={19}
                color={item.likedByMe ? '#D9383E' : mutedInk}
              />
              {(item.likesCount ?? 0) > 0 ? (
                <Text
                  style={[
                    styles.actionCount,
                    { color: item.likedByMe ? '#D9383E' : mutedInk },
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
                setReplyTarget({ id: item.id, authorName: item.authorName || '' });
                setTimeout(() => inputRef.current?.focus(), 60);
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.6 }]}
            >
              <AppMenuIcon
                ios="bubble.right"
                android="chat-bubble-outline"
                size={16}
                containerSize={19}
                color={mutedInk}
              />
              {replies.length > 0 ? (
                <Text style={[styles.actionCount, { color: mutedInk }]}>
                  {replies.length}
                </Text>
              ) : null}
            </Pressable>
          </View>

          {/* Threaded Replies with hairline thread rail */}
          {visibleReplies.length > 0 ? (
            <View style={[styles.repliesWrap, { borderLeftColor: dividerColor }]}>
              {visibleReplies.map((rep) => {
                const repTime = formatShortRelativeTime(rep.createdAt, es);
                return (
                  <View key={rep.id} style={styles.replyItem}>
                    <Pressable
                      onPress={() => handleVisitAuthor(rep)}
                      disabled={!rep.userId}
                    >
                      <UserAvatar
                        uri={rep.authorAvatarUrl}
                        initials={rep.authorInitials || '•'}
                        size={24}
                        backgroundColor={avatarBg}
                        textColor="#FFFFFF"
                      />
                    </Pressable>
                    <View style={styles.replyBodyCol}>
                      <View style={styles.replyHeaderRow}>
                        <Text style={[styles.replyAuthor, { color: primaryInk }]} numberOfLines={1}>
                          {rep.authorName || ''}
                        </Text>
                        {repTime ? (
                          <Text style={[styles.timeAgo, { color: mutedInk }]}>
                            {`· ${repTime}`}
                          </Text>
                        ) : null}
                        <View style={{ flex: 1 }} />
                        <Pressable
                          onPress={() => void handleToggleLike(rep, item.id)}
                          hitSlop={8}
                          style={styles.replyLikeBtn}
                        >
                          <AppMenuIcon
                            ios={rep.likedByMe ? 'heart.fill' : 'heart'}
                            android={rep.likedByMe ? 'favorite' : 'favorite-border'}
                            size={13}
                            containerSize={15}
                            color={rep.likedByMe ? '#D9383E' : mutedInk}
                          />
                          {(rep.likesCount ?? 0) > 0 ? (
                            <Text
                              style={[
                                styles.replyLikeCount,
                                { color: rep.likedByMe ? '#D9383E' : mutedInk },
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
                );
              })}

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

  // Top Bookplate Channel Strip + Editorial Serif Prompt Masthead + Sort Bar
  const listHeader = (
    <View style={[styles.headerContent, IS_IPAD && styles.tabletCenter]}>
      {/* 1. Hand-Crafted Bookplate SVG Channel Tiles */}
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
                if (activeTab === ch.id) return;
                Haptics.selectionAsync().catch(() => {});
                setActiveTab(ch.id);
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
                  {
                    borderColor: selected ? sacredRule : 'transparent',
                  },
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
                    size={58}
                  />
                </View>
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

      {/* 2. Serene Editorial Prompt Masthead (Left Sacred Ink Rule, Zero Gradient Box) */}
      <View style={styles.mastheadWrap}>
        <View style={[styles.mastheadRuleBlock, { borderLeftColor: sacredRule }]}>
          <View style={styles.mastheadKickerRow}>
            <Text style={[styles.mastheadKicker, { color: sacredAccent }]}>
              {getChannelLabel(activeTab, t)}
            </Text>
            <Text style={[styles.mastheadDot, { color: mutedInk }]}>·</Text>
            <Text style={[styles.mastheadCount, { color: mutedInk }]}>
              {activeChatChannelId
                ? commentsCount === 1
                  ? t.churchChatMessagesCount_one
                  : t.churchChatMessagesCount_other.replace('{n}', String(commentsCount))
                : `${popularHymns.length} ${t.tabHymns.toLowerCase()}`}
            </Text>
            <View style={{ flex: 1 }} />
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

          <Text style={[styles.mastheadPrompt, { color: primaryInk }]}>
            {getChannelPrompt(activeTab, t)}
          </Text>
        </View>
      </View>

      {/* 3. Clean Editorial Sort Strip (Recientes / Populares) or Hairline Divider */}
      {activeChatChannelId ? (
        <View style={[styles.sortBar, { borderBottomColor: dividerColor }]}>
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
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={styles.sortTabBtn}
              >
                <Text
                  style={[
                    styles.sortTabText,
                    { color: active ? primaryInk : mutedInk },
                    active && fonts.sansSemiBold,
                  ]}
                >
                  {mode === 'newest' ? t.churchChatSortRecent : t.churchChatSortPopular}
                </Text>
                <View
                  style={[
                    styles.sortTabIndicator,
                    { backgroundColor: active ? sacredRule : 'transparent' },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={[styles.mastheadHairline, { backgroundColor: dividerColor }]} />
      )}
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
                      styles.emptyArtworkFrame,
                      { borderColor: dividerColor },
                    ]}
                  >
                    <CommunityChannelArtwork
                      channelId={activeTab}
                      isDarkMode={isDarkMode}
                      size={68}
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
                      { backgroundColor: isDarkMode ? '#F5F3EF' : theme.primary },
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
                        { borderColor: dividerColor, opacity: pressed ? 0.65 : 1 },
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
                <View
                  style={[
                    styles.emptyArtworkFrame,
                    { borderColor: dividerColor },
                  ]}
                >
                  <CommunityChannelArtwork
                    channelId="popular"
                    isDarkMode={isDarkMode}
                    size={68}
                  />
                </View>
                <Text style={[styles.emptyBody, { color: mutedInk }]}>
                  {t.churchChatPopularEmpty}
                </Text>
              </View>
            ) : (
              <View style={styles.popularList}>
                {popularHymns.map((entry, idx) => {
                  const idStr = String(entry.localized?.id ?? entry.raw.id);
                  const canPlay = hasHymnAudio(idStr);
                  const commentCount = hymnCommentCounts[entry.slug] ?? 0;
                  const rankColor = idx < 3 ? sacredAccent : mutedInk;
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
                            size={10.5}
                            containerSize={12.5}
                            color="#D9383E"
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
                                size={10.5}
                                containerSize={12.5}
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
                              borderColor: dividerColor,
                              backgroundColor: surfaceBg,
                              opacity: pressed ? 0.65 : 1,
                            },
                          ]}
                        >
                          <AppMenuIcon
                            ios="play.fill"
                            android="play-arrow"
                            size={12}
                            containerSize={14}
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
                            borderColor: dividerColor,
                            backgroundColor: surfaceBg,
                            opacity: pressed ? 0.7 : 1,
                          },
                        ]}
                      >
                        <AppMenuIcon
                          ios="bubble.right"
                          android="chat-bubble-outline"
                          size={12.5}
                          containerSize={14}
                          color={sacredAccent}
                        />
                        <Text style={[styles.popularChatPillText, { color: primaryInk }]}>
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

        {/* ─── Crisp iOS Messages–Style Bottom Composer Bar ─── */}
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
            {replyTarget || editTarget || taggedHymnInfo || words >= 75 ? (
              <View style={styles.composerChipsRow}>
                {replyTarget ? (
                  <View
                    style={[
                      styles.composerContextChip,
                      { backgroundColor: inputBg, borderColor: dividerColor },
                    ]}
                  >
                    <Text style={[styles.composerContextText, { color: primaryInk }]} numberOfLines={1}>
                      {t.churchChatReplyingTo.replace('{name}', replyTarget.authorName)}
                    </Text>
                    <Pressable onPress={() => setReplyTarget(null)} hitSlop={8}>
                      <AppMenuIcon ios="xmark" android="close" size={11.5} color={mutedInk} />
                    </Pressable>
                  </View>
                ) : null}

                {editTarget ? (
                  <View
                    style={[
                      styles.composerContextChip,
                      { backgroundColor: inputBg, borderColor: dividerColor },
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
                      <AppMenuIcon ios="xmark" android="close" size={11.5} color={mutedInk} />
                    </Pressable>
                  </View>
                ) : null}

                {taggedHymnInfo && !replyTarget ? (
                  <View
                    style={[
                      styles.composerContextChip,
                      { backgroundColor: slipBg, borderColor: dividerColor },
                    ]}
                  >
                    <AppMenuIcon ios="music.note" android="music-note" size={11.5} color={sacredAccent} />
                    <Text
                      style={[styles.composerContextText, { color: sacredAccent }]}
                      numberOfLines={1}
                    >
                      {`${taggedHymnInfo.number} · ${taggedHymnInfo.title}`}
                    </Text>
                    <Pressable onPress={() => setTaggedHymnId(null)} hitSlop={8}>
                      <AppMenuIcon ios="xmark" android="close" size={11.5} color={mutedInk} />
                    </Pressable>
                  </View>
                ) : null}

                {words >= 75 ? (
                  <View style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'center' }}>
                    <Text
                      style={[
                        styles.wordCountText,
                        { color: words > 100 ? '#D9383E' : mutedInk },
                      ]}
                    >
                      {`${words}/100`}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.composerRow}>
              {/* Left "+" Hymn Tag Button */}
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
                      backgroundColor: taggedHymnId ? sacredRule : inputBg,
                      borderColor: taggedHymnId ? 'transparent' : dividerColor,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <AppMenuIcon
                    ios={taggedHymnId ? 'music.note' : 'plus'}
                    android={taggedHymnId ? 'music-note' : 'add'}
                    size={16}
                    containerSize={20}
                    weight="semibold"
                    color={taggedHymnId ? '#FFFFFF' : primaryInk}
                  />
                </Pressable>
              ) : null}

              <View
                style={[
                  styles.composerInputShell,
                  {
                    backgroundColor: inputBg,
                    borderColor: dividerColor,
                  },
                ]}
              >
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
                          ? '#F5F3EF'
                          : theme.primary
                        : isDarkMode
                          ? 'rgba(255,255,255,0.09)'
                          : 'rgba(22,20,18,0.08)',
                      opacity: pressed ? 0.78 : 1,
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
                      size={15}
                      containerSize={17}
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
              </View>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      {/* ─── Clean Centered Frosted Top Navigation Bar ─── */}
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
              { backgroundColor: isDarkMode ? 'rgba(0,0,0,0.96)' : 'rgba(250,248,245,0.96)' },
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
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(22,20,18,0.06)',
              },
            ]}
          >
            <Pressable
              onPress={handleGoBack}
              accessibilityRole="button"
              accessibilityLabel={t.goBack}
              style={({ pressed }) => [styles.backHit, pressed && { opacity: 0.65 }]}
            >
              <AppMenuIcon
                ios="chevron.left"
                android="arrow-back"
                size={18}
                containerSize={21}
                weight="semibold"
                color={primaryInk}
              />
            </Pressable>
          </GlassSurface>

          <Text style={[styles.topBarTitle, { color: primaryInk }]} numberOfLines={1}>
            {t.churchChatTitle}
          </Text>

          <View style={styles.topBarSpacer} />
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
                  backgroundColor: surfaceBg,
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
                          ? 'rgba(255,255,255,0.05)'
                          : 'rgba(110,22,25,0.04)'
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
              { backgroundColor: surfaceBg, borderColor: dividerColor },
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
                  { backgroundColor: isDarkMode ? '#F5F3EF' : theme.primary },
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
      {popularChatHymn && popularChatHymn.id != null ? (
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
    maxWidth: 700,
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
    height: 50,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  backHit: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.25,
    textAlign: 'center',
    flex: 1,
  },
  topBarSpacer: {
    width: 36,
  },
  headerContent: {
    paddingTop: 12,
  },
  channelStrip: {
    paddingHorizontal: 18,
    gap: 12,
    paddingBottom: 16,
  },
  channelItem: {
    alignItems: 'center',
    width: 68,
    gap: 6,
  },
  channelFrame: {
    width: 65,
    height: 65,
    borderRadius: 19,
    borderCurve: 'continuous',
    borderWidth: 2,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelArtworkBox: {
    width: 58,
    height: 58,
    borderRadius: 15,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelLabel: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    letterSpacing: -0.1,
    textAlign: 'center',
  },
  // Editorial serif masthead
  mastheadWrap: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 16,
  },
  mastheadRuleBlock: {
    borderLeftWidth: 2.5,
    paddingLeft: 14,
    gap: 6,
  },
  mastheadKickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mastheadKicker: {
    ...fonts.sansBold,
    fontSize: 11,
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  mastheadDot: {
    fontSize: 12,
  },
  mastheadCount: {
    ...fonts.sansMedium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  guidelinesLink: {
    ...fonts.sansMedium,
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  mastheadPrompt: {
    ...fonts.regular,
    fontSize: 18.5,
    lineHeight: 25.5,
    letterSpacing: -0.2,
  },
  mastheadHairline: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 18,
  },
  // Underlined editorial sort bar
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sortTabBtn: {
    paddingTop: 4,
    paddingBottom: 10,
    position: 'relative',
  },
  sortTabText: {
    ...fonts.sansMedium,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  sortTabIndicator: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
    borderRadius: 1,
  },
  // Feed
  feedContainer: {
    paddingHorizontal: 18,
    paddingTop: 2,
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
    fontSize: 14.5,
    letterSpacing: -0.15,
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
  // Miniature printed-hymnal-slip tag
  hymnSlip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 9,
    paddingLeft: 12,
    paddingRight: 10,
    borderRadius: 10,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 3,
  },
  hymnSlipBody: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
    flex: 1,
  },
  hymnSlipNum: {
    ...fonts.bold,
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  hymnSlipTitle: {
    ...fonts.semiBold,
    fontSize: 14,
    flex: 1,
  },
  postBodyText: {
    ...fonts.sansRegular,
    fontSize: 15.5,
    lineHeight: 22.5,
  },
  postActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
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
    marginTop: 12,
    paddingLeft: 12,
    borderLeftWidth: 1.5,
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
    gap: 5,
  },
  replyAuthor: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    flexShrink: 1,
  },
  replyBodyText: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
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
  // Empty / loading states
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyArtworkFrame: {
    width: 68,
    height: 68,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 4,
  },
  emptyTitle: {
    ...fonts.semiBold,
    fontSize: 19,
    textAlign: 'center',
  },
  emptyBody: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    lineHeight: 20.5,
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
  // Popular Hymns editorial list
  popularList: {
    paddingTop: 4,
  },
  popularRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
  },
  popularRank: {
    ...fonts.bold,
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
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  popularHymnTitle: {
    ...fonts.semiBold,
    fontSize: 15.5,
    flex: 1,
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
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popularChatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 32,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  popularChatPillText: {
    ...fonts.sansMedium,
    fontSize: 12.5,
  },
  // iOS Messages–style bottom composer
  composerWrap: {
    paddingHorizontal: 14,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 7,
  },
  composerChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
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
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: '90%',
  },
  composerContextText: {
    ...fonts.sansMedium,
    fontSize: 12.5,
    flexShrink: 1,
  },
  wordCountText: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  plusBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  composerInputShell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5,
    borderRadius: 22,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  composerInput: {
    ...fonts.sansRegular,
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    maxHeight: 96,
    paddingVertical: 6,
  },
  composerGuestHit: {
    flex: 1,
    minHeight: 32,
    justifyContent: 'center',
  },
  composerGuestText: {
    ...fonts.sansRegular,
    fontSize: 15,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Hymn tag picker modal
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
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.25,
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
    borderCurve: 'continuous',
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
    fontSize: 15,
    width: 44,
    fontVariant: ['tabular-nums'],
  },
  pickerTitle: {
    ...fonts.sansMedium,
    fontSize: 15,
    flex: 1,
  },
  // UGC acceptance modal
  ugcOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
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
    padding: 22,
    gap: 12,
  },
  ugcTitle: {
    ...fonts.semiBold,
    fontSize: 19,
  },
  ugcBody: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    lineHeight: 21,
  },
  ugcActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  ugcSecondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ugcSecondaryText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
  },
  ugcPrimaryBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ugcPrimaryText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
  },
});
