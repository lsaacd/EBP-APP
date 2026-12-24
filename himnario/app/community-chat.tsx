/**
 * CommunityChatScreen (`/community-chat`) — Full-screen Church Community & Testimonies.
 *
 * Clean, understated native iOS design with hand-crafted channel illustrations:
 * - 3 balanced cross-free SVG illustration channels (`Testimonios` · `Himnos` · `Peticiones`)
 * - Compact inline count + `Recientes / Populares` sort row (maximizes thread height above keyboard)
 * - Clean Apple-style hymn link cards & airy borderless replies
 * - Authentic iOS Messages bottom composer with `+` Hymn Tagging & automatic `hymnId` pre-tagging
 *   when opened from a hymn's "Comentar en Comunidad" action.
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
import { strings, useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import { choirDisplayName, ministryDisplayName, normalizeComment, wordCount } from '../data/communityRules';
import { useApprovedChoirs } from '../utils/choirsStore';
import { useApprovedMinistries } from '../utils/ministriesStore';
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
  parseHymnTagFromBody,
  resolveCommunityChannelId,
  type CommunityChatChannelId,
} from '../utils/communityChat';
import { seedMemberPreview } from '../utils/memberProfileCache';
import { showErrorToast, showInfoToast, showSuccessToast } from '../utils/toast';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from '../components/AppMenuIcon';
import CommunityChannelArtwork from '../components/CommunityChannelArtwork';
import GlassSurface from '../components/GlassSurface';
import GlassCloseButton from '../components/GlassCloseButton';
import UserAvatar from '../components/UserAvatar';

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

function getChannelLabel(id: CommunityChatChannelId, t: typeof strings.es): string {
  switch (id) {
    case 'church-testimonios':
      return t.churchChatChannelTestimonios;
    case 'church-himnos':
      return t.churchChatChannelHimnos;
    case 'church-oracion':
      return t.churchChatChannelOracion;
  }
}

function getChannelPrompt(id: CommunityChatChannelId, t: typeof strings.es): string {
  switch (id) {
    case 'church-testimonios':
      return t.churchChatPromptTestimonios;
    case 'church-himnos':
      return t.churchChatPromptHimnos;
    case 'church-oracion':
      return t.churchChatPromptOracion;
  }
}

function getComposerPlaceholder(id: CommunityChatChannelId, t: typeof strings.es): string {
  switch (id) {
    case 'church-testimonios':
      return t.churchChatComposerPlaceholder;
    case 'church-himnos':
      return t.churchChatComposerHymnsPlaceholder;
    case 'church-oracion':
      return t.churchChatComposerPrayerPlaceholder;
  }
}

export default function CommunityChatScreen() {
  const params = useLocalSearchParams<{ channel?: string; compose?: string; hymnId?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { language, hymnLanguage, t } = useLanguage();
  const { user, openAuthSheet, acceptUgcTerms } = useAuth();
  const { bySlug: choirsBySlug } = useApprovedChoirs();
  const { bySlug: ministriesBySlug } = useApprovedMinistries();
  const api = useCommunityApi();

  const es = language !== 'en';
  const displayHymnLang = hymnLanguage;
  const isAdmin =
    Boolean(user) &&
    user!.role === 'admin' &&
    user!.email.toLowerCase() === 'isaacduran167@gmail.com';

  const paramChannel = Array.isArray(params.channel) ? params.channel[0] : params.channel;
  const paramCompose = Array.isArray(params.compose) ? params.compose[0] : params.compose;
  const paramHymnId = Array.isArray(params.hymnId) ? params.hymnId[0] : params.hymnId;
  const validParamHymnId = useMemo(() => {
    const clean = (paramHymnId ?? '').trim();
    if (!clean) return null;
    if (RAW_HYMN_BY_ID.has(clean)) return clean;
    const upper = clean.toUpperCase();
    if (RAW_HYMN_BY_ID.has(upper)) return upper;
    return null;
  }, [paramHymnId]);

  const initialChannel: CommunityChatChannelId = validParamHymnId && !paramChannel
    ? 'church-himnos'
    : resolveCommunityChannelId(paramChannel);
  const [activeTab, setActiveTab] = useState<CommunityChatChannelId>(initialChannel);
  const isHymnsChannel = activeTab === 'church-himnos';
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
  const [loadingRepliesById, setLoadingRepliesById] = useState<Record<string, boolean>>({});
  const likingIdsRef = useRef<Set<string>>(new Set());
  const fetchSeqRef = useRef(0);
  const activeTabRef = useRef<CommunityChatChannelId>(activeTab);
  activeTabRef.current = activeTab;
  const sortModeRef = useRef<'newest' | 'top'>(sortMode);
  sortModeRef.current = sortMode;

  // Composer state
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [draftBody, setDraftBody] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ id: string; authorName: string } | null>(null);
  const [editTarget, setEditTarget] = useState<{ id: string; isReply?: boolean } | null>(null);
  const [taggedHymnId, setTaggedHymnId] = useState<string | null>(validParamHymnId);
  const [posting, setPosting] = useState(false);
  const requestIdRef = useRef<string>(createRequestId());

  // Hymn tag picker modal + UGC acceptance modal
  const [hymnPickerOpen, setHymnPickerOpen] = useState(false);
  const [hymnPickerQuery, setHymnPickerQuery] = useState('');
  const [ugcModalOpen, setUgcModalOpen] = useState(false);
  const [acceptingUgc, setAcceptingUgc] = useState(false);
  const [ugcError, setUgcError] = useState<string | null>(null);

  const consumedParamHymnRef = useRef<string | null>(validParamHymnId);
  const consumedComposeRef = useRef<string | null>(null);

  // Sync param changes (e.g. deep link from push notification or hymn "Comentar en Comunidad")
  useEffect(() => {
    if (paramChannel) {
      setActiveTab(resolveCommunityChannelId(paramChannel));
    } else if (validParamHymnId) {
      setActiveTab('church-himnos');
    }
  }, [paramChannel, validParamHymnId]);

  useEffect(() => {
    if (validParamHymnId && validParamHymnId !== consumedParamHymnRef.current) {
      consumedParamHymnRef.current = validParamHymnId;
      setTaggedHymnId(validParamHymnId);
    }
  }, [validParamHymnId]);

  // Hymn tagging is scoped strictly to the Himnos channel
  useEffect(() => {
    if (!isHymnsChannel) {
      setTaggedHymnId(null);
      setHymnPickerOpen(false);
    }
  }, [isHymnsChannel]);

  useEffect(() => {
    const composeKey = `${paramCompose ?? ''}:${paramChannel ?? ''}:${validParamHymnId ?? ''}`;
    if (paramCompose === '1' && user?.emailVerified && consumedComposeRef.current !== composeKey) {
      consumedComposeRef.current = composeKey;
      const timer = setTimeout(() => inputRef.current?.focus(), 260);
      return () => clearTimeout(timer);
    }
  }, [paramCompose, paramChannel, validParamHymnId, user?.emailVerified]);

  // Fresh idempotency key whenever draft/channel/reply target changes
  useEffect(() => {
    requestIdRef.current = createRequestId();
  }, [draftBody, activeTab, replyTarget?.id, taggedHymnId]);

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

  // Reset channel-specific composer & reply state only when switching channels (not sort mode)
  useEffect(() => {
    setCommentsCount(0);
    setReplyTarget(null);
    setEditTarget(null);
    setExpandedReplies({});
    setLoadingRepliesById({});
  }, [activeTab]);

  useEffect(() => {
    setComments([]);
    setNextCursor(null);
    setLoadingMore(false);
    void loadChannel(activeTab, sortMode, false);
  }, [activeTab, sortMode, loadChannel]);

  const handleLoadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    const seq = fetchSeqRef.current;
    setLoadingMore(true);
    try {
      const pageRes = await api<CommentPage>(
        `/verses/${activeTab}/comments?sort=${sortMode}&limit=20&cursor=${encodeURIComponent(nextCursor)}`,
      );
      if (seq !== fetchSeqRef.current) return;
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
      if (seq === fetchSeqRef.current) {
        showErrorToast(communityError(e, es));
      }
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoadingMore(false);
      }
    }
  }, [activeTab, api, es, loadingMore, nextCursor, sortMode]);

  const handleLoadMoreReplies = useCallback(
    async (parent: VerseComment) => {
      if (!parent?.id || !parent.repliesCursor || loadingRepliesById[parent.id]) return;
      const seq = fetchSeqRef.current;
      setLoadingRepliesById((prev) => ({ ...prev, [parent.id]: true }));
      try {
        const pageRes = await api<CommentPage>(
          `/verses/${activeTab}/comments?parentId=${encodeURIComponent(parent.id)}&limit=20&cursor=${encodeURIComponent(parent.repliesCursor)}`,
        );
        if (seq !== fetchSeqRef.current) return;
        const more = Array.isArray(pageRes?.comments) ? pageRes.comments : [];
        setComments((prev) =>
          prev.map((item) => {
            if (item.id !== parent.id) return item;
            const existing = Array.isArray(item.replies) ? item.replies : [];
            const seen = new Set(existing.map((r) => r.id));
            const merged = [...existing];
            for (const rep of more) {
              if (rep?.id && !seen.has(rep.id)) {
                seen.add(rep.id);
                merged.push(rep);
              }
            }
            return {
              ...item,
              replies: merged,
              repliesCursor: pageRes?.nextCursor ?? null,
            };
          }),
        );
        setExpandedReplies((prev) => ({ ...prev, [parent.id]: true }));
      } catch (e) {
        if (seq === fetchSeqRef.current) {
          showErrorToast(communityError(e, es));
        }
      } finally {
        if (seq === fetchSeqRef.current) {
          setLoadingRepliesById((prev) => ({ ...prev, [parent.id]: false }));
        }
      }
    },
    [activeTab, api, es, loadingRepliesById],
  );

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

      const seq = fetchSeqRef.current;
      const prevLiked = Boolean(comment.likedByMe);
      const prevCount = Math.max(0, comment.likesCount || 0);
      const nextLiked = !prevLiked;
      const nextCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));

      const applyLikeState = (
        list: VerseComment[],
        liked: boolean,
        likesCount: number,
      ): VerseComment[] =>
        list.map((item) => {
          if (!parentId && item.id === comment.id) {
            return { ...item, likedByMe: liked, likesCount };
          }
          if (parentId && item.id === parentId && Array.isArray(item.replies)) {
            return {
              ...item,
              replies: item.replies.map((rep) =>
                rep.id === comment.id ? { ...rep, likedByMe: liked, likesCount } : rep,
              ),
            };
          }
          return item;
        });

      setComments((prev) => applyLikeState(prev, nextLiked, nextCount));
      try {
        const res = await api<{ liked?: boolean; likesCount?: number }>(
          `/verse-comments/${encodeURIComponent(comment.id)}/like`,
          'POST',
          { liked: nextLiked },
        );
        if (seq === fetchSeqRef.current && res && typeof res.likesCount === 'number') {
          setComments((prev) =>
            applyLikeState(
              prev,
              typeof res.liked === 'boolean' ? res.liked : nextLiked,
              res.likesCount!,
            ),
          );
        }
      } catch (e) {
        if (seq === fetchSeqRef.current) {
          setComments((prev) => applyLikeState(prev, prevLiked, prevCount));
          showErrorToast(communityError(e, es));
        }
      } finally {
        likingIdsRef.current.delete(comment.id);
      }
    },
    [api, es, openAuthSheet, t.churchChatVerifyEmailHint, user],
  );

  // Comment overflow menu (Edit / Delete / Report / Block) — works for both posts and replies
  const handleCommentMenu = useCallback(
    (comment: VerseComment, parentId?: string) => {
      if (!comment?.id) return;
      Haptics.selectionAsync().catch(() => {});
      const safeAuthor = comment.authorName || '';
      const isOwn = Boolean(user && comment.userId && comment.userId === user.id);
      const isReply = Boolean(parentId || comment.parentId);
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
            setEditTarget({ id: comment.id, isReply });
            setTaggedHymnId(isHymnsChannel && !isReply ? parsed.hymnId : null);
            setDraftBody(isReply ? (comment.body || '') : parsed.cleanBody);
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
                      void loadChannel(activeTabRef.current, sortModeRef.current, true);
                    })
                    .catch((e) => showErrorToast(communityError(e, es)));
                },
              },
            ]);
          },
        });
      } else if (user) {
        const submitReport = (reason: 'abuse' | 'spam' | 'unsafe' | 'other') => {
          void api(`/verse-comments/${encodeURIComponent(comment.id)}/report`, 'POST', {
            reason,
          })
            .then(() => showSuccessToast(t.churchChatReportDone))
            .catch((e) => showErrorToast(communityError(e, es)));
        };
        buttons.push({
          text: t.churchChatReport,
          onPress: () => {
            Alert.alert(t.churchChatReport, t.churchChatReportConfirm, [
              { text: t.churchChatReportAbuse, onPress: () => submitReport('abuse') },
              { text: t.churchChatReportSpam, onPress: () => submitReport('spam') },
              { text: t.churchChatReportUnsafe, onPress: () => submitReport('unsafe') },
              { text: t.churchChatReportOther, onPress: () => submitReport('other') },
              { text: t.cancel, style: 'cancel' },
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
                          void loadChannel(activeTabRef.current, sortModeRef.current, true);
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
                  void loadChannel(activeTabRef.current, sortModeRef.current, true);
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
      api,
      es,
      isAdmin,
      isHymnsChannel,
      loadChannel,
      openAuthSheet,
      t.cancel,
      t.churchChatBlockConfirm,
      t.churchChatBlockDone,
      t.churchChatDeleteConfirm,
      t.churchChatDeletedToast,
      t.churchChatEdit,
      t.churchChatReport,
      t.churchChatReportAbuse,
      t.churchChatReportConfirm,
      t.churchChatReportDone,
      t.churchChatReportOther,
      t.churchChatReportSpam,
      t.churchChatReportUnsafe,
      t.delete,
      t.memberBlockUser,
      user,
    ],
  );

  // Send / Edit submit
  const handleSubmit = useCallback(async () => {
    if (posting) return;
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
      setUgcError(null);
      setUgcModalOpen(true);
      return;
    }

    const canAttachTag = isHymnsChannel && !replyTarget && !editTarget?.isReply;
    const composed = formatBodyWithHymnTag(canAttachTag ? taggedHymnId : null, draftBody);
    let normalized: string;
    try {
      normalized = normalizeComment(composed);
    } catch (e) {
      showErrorToast(communityError(e, es));
      return;
    }

    const submitChannel = activeTab;
    setPosting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      if (editTarget) {
        await api(`/verse-comments/${encodeURIComponent(editTarget.id)}`, 'PUT', {
          body: normalized,
        });
        showSuccessToast(t.churchChatEditedToast);
      } else {
        await api(`/verses/${submitChannel}/comments`, 'POST', {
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
      if (activeTabRef.current === submitChannel) {
        await loadChannel(submitChannel, sortModeRef.current, true);
      }
    } catch (e) {
      if (e instanceof Error && e.message === 'idempotency_conflict') {
        requestIdRef.current = createRequestId();
      }
      showErrorToast(communityError(e, es));
    } finally {
      setPosting(false);
    }
  }, [
    activeTab,
    api,
    draftBody,
    editTarget,
    es,
    isHymnsChannel,
    loadChannel,
    openAuthSheet,
    posting,
    replyTarget,
    t.churchChatEditedToast,
    t.churchChatVerifyEmailHint,
    taggedHymnId,
    user,
  ]);

  const handleAcceptUgc = useCallback(async () => {
    if (acceptingUgc) return;
    setAcceptingUgc(true);
    setUgcError(null);
    try {
      await acceptUgcTerms();
      setUgcModalOpen(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      setUgcError(communityError(e, es));
    } finally {
      setAcceptingUgc(false);
    }
  }, [acceptUgcTerms, acceptingUgc, es]);

  const handleGoBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/community' as any);
    }
  }, [router]);

  // Native iOS surface tokens (Pure OLED Dark / Warm Paper Light)
  const canvasBg = isDarkMode ? '#000000' : '#FAF8F5';
  const surfaceBg = isDarkMode ? '#141416' : '#FFFFFF';
  const slipBg = isDarkMode ? '#161618' : '#F3F0EA';
  const inputBg = isDarkMode ? '#141416' : '#FFFFFF';
  const neutralBtnBg = isDarkMode ? '#242426' : '#ECE8E1';
  const primaryInk = isDarkMode ? '#FFFFFF' : '#161412';
  const mutedInk = isDarkMode ? 'rgba(235,235,245,0.56)' : '#6E6760';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(22,20,18,0.09)';
  const inputBorderColor = isDarkMode ? 'rgba(255,255,255,0.16)' : 'rgba(22,20,18,0.14)';
  const sacredAccent = isDarkMode ? '#E8B4B6' : theme.primary;
  const activeRingColor = isDarkMode ? '#FFFFFF' : theme.primary;
  const avatarBg = isDarkMode ? '#272426' : '#6E1619';
  const headerBarHeight = insets.top + 48;

  const activeTagForComposer =
    isHymnsChannel && !replyTarget && !editTarget?.isReply ? taggedHymnId : null;
  const composedPreview = formatBodyWithHymnTag(activeTagForComposer, draftBody);
  const tagPrefixLength = activeTagForComposer
    ? formatBodyWithHymnTag(activeTagForComposer, '').length + 1
    : 0;
  const words = wordCount(composedPreview);
  const composedLength = composedPreview.trim().length;
  const canSend =
    draftBody.trim().length > 0 && words <= 100 && composedLength <= 1000 && !posting;

  const taggedHymnInfo = useMemo(
    () => resolveHymnInfo(taggedHymnId),
    [resolveHymnInfo, taggedHymnId],
  );

  // Render post or reply body + clean Apple-style attached hymn card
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
              styles.hymnLinkCard,
              {
                backgroundColor: isDarkMode ? 'rgba(255,255,255,0.035)' : '#FFFFFF',
                borderColor: dividerColor,
                opacity: pressed ? 0.65 : 1,
              },
            ]}
          >
            <Text style={[styles.hymnLinkNumInline, { color: sacredAccent }]}>
              {String(tagged.id).toUpperCase().startsWith('E')
                ? String(tagged.id).toUpperCase()
                : String(tagged.number)}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.hymnLinkTitle, { color: primaryInk }]}
            >
              {tagged.title}
            </Text>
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
    const ministryLabel = item.ministry
      ? ministryDisplayName(item.ministry, es, ministriesBySlug)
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
                if (editTarget) {
                  setEditTarget(null);
                  setDraftBody('');
                }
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

          {/* Threaded Replies */}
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
                        <Pressable
                          onPress={() => handleCommentMenu(rep, item.id)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={t.shareMore}
                          style={({ pressed }) => [styles.moreBtn, pressed && { opacity: 0.5 }]}
                        >
                          <AppMenuIcon
                            ios="ellipsis"
                            android="more-horiz"
                            size={13}
                            containerSize={17}
                            color={mutedInk}
                          />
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

              {item.repliesCursor && (showAllReplies || replies.length <= 2) ? (
                <Pressable
                  onPress={() => void handleLoadMoreReplies(item)}
                  disabled={Boolean(loadingRepliesById[item.id])}
                  style={styles.toggleRepliesBtn}
                >
                  {loadingRepliesById[item.id] ? (
                    <ActivityIndicator size="small" color={sacredAccent} />
                  ) : (
                    <Text style={[styles.toggleRepliesText, { color: sacredAccent }]}>
                      {t.churchChatLoadMoreReplies}
                    </Text>
                  )}
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  // 3-Channel Illustrated Strip + Compact Thread Meta Row
  const listHeader = (
    <View style={[styles.headerContent, IS_IPAD && styles.tabletCenter]}>
      {/* 1. Balanced 3-Column Illustrated Channel Strip */}
      <View accessibilityRole="tablist" style={styles.channelRow}>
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
                  { borderColor: selected ? activeRingColor : 'transparent' },
                ]}
              >
                <View
                  style={[
                    styles.channelArtworkBox,
                    {
                      borderColor: dividerColor,
                      opacity: selected ? 1 : 0.78,
                    },
                  ]}
                >
                  <CommunityChannelArtwork
                    channelId={ch.id}
                    isDarkMode={isDarkMode}
                    size={56}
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
      </View>

      {/* 2. Quiet 1-line Channel Topic (only when messages exist so empty state doesn't duplicate it) */}
      {comments.length > 0 ? (
        <Text style={[styles.topicLine, { color: mutedInk }]}>
          {getChannelPrompt(activeTab, t)}
        </Text>
      ) : null}

      {/* 3. Compact Meta & Sort Row (0 messages · Recent | Popular) */}
      <View style={[styles.metaSortRow, { borderBottomColor: dividerColor }]}>
        <Text style={[styles.metaCountText, { color: mutedInk }]}>
          {commentsCount === 1
            ? t.churchChatMessagesCount_one
            : t.churchChatMessagesCount_other.replace('{n}', String(commentsCount))}
        </Text>

        <View style={styles.sortInlineGroup}>
          {(['newest', 'top'] as const).map((mode, idx) => {
            const active = sortMode === mode;
            return (
              <React.Fragment key={mode}>
                {idx > 0 ? (
                  <Text style={[styles.sortSep, { color: dividerColor }]}>·</Text>
                ) : null}
                <Pressable
                  onPress={() => {
                    if (sortMode === mode) return;
                    Haptics.selectionAsync().catch(() => {});
                    setSortMode(mode);
                  }}
                  hitSlop={8}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [pressed && { opacity: 0.6 }]}
                >
                  <Text
                    style={[
                      styles.sortInlineLabel,
                      { color: active ? primaryInk : mutedInk },
                      active && fonts.sansSemiBold,
                    ]}
                  >
                    {mode === 'newest' ? t.churchChatSortRecent : t.churchChatSortPopular}
                  </Text>
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>
      </View>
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
            paddingBottom: 24,
            flexGrow: 1,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadChannel(activeTab, sortMode, true)}
              tintColor={sacredAccent}
              progressViewOffset={headerBarHeight}
            />
          }
        >
          {listHeader}

          {/* ─── Live Chat Thread Feed ─── */}
          <View style={[styles.feedContainer, IS_IPAD && styles.tabletCenter]}>
            {loading && comments.length === 0 ? (
              <View style={styles.stateBox}>
                <ActivityIndicator size="small" color={sacredAccent} />
              </View>
            ) : loadError && comments.length === 0 ? (
              <View style={styles.stateBox}>
                <Text style={[styles.emptyBody, { color: mutedInk }]}>{loadError}</Text>
                <Pressable
                  onPress={() => void loadChannel(activeTab, sortMode, false)}
                  style={[styles.retryPill, { backgroundColor: theme.primary }]}
                >
                  <Text style={[styles.retryPillText, { color: theme.onPrimary }]}>
                    {t.memberOfflineRetry}
                  </Text>
                </Pressable>
              </View>
            ) : comments.length === 0 ? (
              <View style={styles.stateBox}>
                <View style={[styles.emptyArtworkFrame, { borderColor: dividerColor }]}>
                  <CommunityChannelArtwork
                    channelId={activeTab}
                    isDarkMode={isDarkMode}
                    size={56}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: primaryInk }]}>
                  {t.churchChatEmptyTitle}
                </Text>
                <Text style={[styles.emptyBody, { color: mutedInk }]}>
                  {getChannelPrompt(activeTab, t)}
                </Text>
                {!user ? (
                  <Pressable
                    onPress={() => openAuthSheet()}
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
                      {t.authSignIn}
                    </Text>
                  </Pressable>
                ) : null}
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
            )}
          </View>
        </ScrollView>

        {/* ─── Crisp iOS Messages–Style Bottom Composer Bar ─── */}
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
          {replyTarget || editTarget || (isHymnsChannel && taggedHymnInfo) || words >= 75 ? (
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

              {isHymnsChannel && taggedHymnInfo && !replyTarget ? (
                <View
                  style={[
                    styles.composerContextChip,
                    { backgroundColor: slipBg, borderColor: dividerColor },
                  ]}
                >
                  <Text
                    style={[styles.composerContextText, { color: primaryInk }]}
                    numberOfLines={1}
                  >
                    {`${String(taggedHymnInfo.id).toUpperCase().startsWith('E') ? String(taggedHymnInfo.id).toUpperCase() : `#${taggedHymnInfo.number}`} · ${taggedHymnInfo.title}`}
                  </Text>
                  <Pressable onPress={() => setTaggedHymnId(null)} hitSlop={8}>
                    <AppMenuIcon
                      ios="xmark.circle.fill"
                      android="cancel"
                      size={14}
                      containerSize={16}
                      color={mutedInk}
                    />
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
            {isHymnsChannel && !replyTarget && !editTarget?.isReply ? (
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
                    backgroundColor: neutralBtnBg,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
              >
                <AppMenuIcon
                  ios="plus"
                  android="add"
                  size={16.5}
                  containerSize={20}
                  weight="medium"
                  color={primaryInk}
                />
              </Pressable>
            ) : null}

            <View
              style={[
                styles.composerInputShell,
                {
                  backgroundColor: inputBg,
                  borderColor: inputBorderColor,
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
                      : getComposerPlaceholder(activeTab, t)
                  }
                  placeholderTextColor={mutedInk}
                  multiline
                  maxLength={Math.max(100, 1000 - tagPrefixLength)}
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
                accessibilityLabel={t.churchChatSend}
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
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                void Linking.openURL('https://himnarioebp.com/terms.html#community').catch(() => {});
              }}
              accessibilityRole="button"
              accessibilityLabel={t.churchChatGuidelines}
              style={({ pressed }) => [styles.backHit, pressed && { opacity: 0.65 }]}
            >
              <AppMenuIcon
                ios="info.circle"
                android="info-outline"
                size={18}
                containerSize={21}
                weight="medium"
                color={primaryInk}
              />
            </Pressable>
          </GlassSurface>
        </View>
      </View>

      {/* ─── Hymn Tag Picker Modal (native pageSheet) ─── */}
      <Modal
        visible={hymnPickerOpen && isHymnsChannel}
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
                  <Text style={[styles.pickerNum, { color: sacredAccent }]}>
                    {String(h.id).toUpperCase().startsWith('E')
                      ? String(h.id).toUpperCase()
                      : String(h.number)}
                  </Text>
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
            {ugcError ? (
              <Text style={[styles.ugcBody, { color: '#D9383E', marginTop: 8 }]}>
                {ugcError}
              </Text>
            ) : null}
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
    height: 48,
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
  headerContent: {
    paddingTop: 12,
  },
  // Symmetric 3-column illustrated channel strip
  channelRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-evenly',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  channelItem: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  channelFrame: {
    width: 63,
    height: 63,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: 1.75,
    padding: 1.75,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelArtworkBox: {
    width: 56,
    height: 56,
    borderRadius: 15,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelLabel: {
    ...fonts.sansMedium,
    fontSize: 12.5,
    letterSpacing: -0.1,
    textAlign: 'center',
  },
  topicLine: {
    ...fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 19,
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  metaSortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metaCountText: {
    ...fonts.sansRegular,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  sortInlineGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sortSep: {
    fontSize: 13,
  },
  sortInlineLabel: {
    ...fonts.sansMedium,
    fontSize: 13,
    letterSpacing: -0.1,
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
  hymnLinkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  hymnLinkNumInline: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    letterSpacing: -0.1,
    fontVariant: ['tabular-nums'],
    minWidth: 24,
  },
  hymnLinkTitle: {
    ...fonts.sansMedium,
    fontSize: 14.5,
    letterSpacing: -0.15,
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
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 34,
    paddingHorizontal: 28,
    gap: 8,
  },
  emptyArtworkFrame: {
    width: 56,
    height: 56,
    borderRadius: 15,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 4,
  },
  emptyTitle: {
    ...fonts.sansSemiBold,
    fontSize: 16,
    letterSpacing: -0.2,
    textAlign: 'center',
    marginTop: 2,
  },
  emptyBody: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 295,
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
    paddingVertical: 6,
    borderRadius: 10,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: '92%',
  },
  composerContextText: {
    ...fonts.sansMedium,
    fontSize: 13,
    letterSpacing: -0.1,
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
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  composerInputShell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 4,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  composerInput: {
    ...fonts.sansRegular,
    flex: 1,
    fontSize: 15.5,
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
    fontSize: 15.5,
  },
  sendBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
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
