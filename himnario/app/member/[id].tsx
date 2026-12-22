/**
 * MemberProfileScreen — Clean, easy-to-navigate user profile screen.
 *
 * Layout modeled for clarity and calm devotional hierarchy:
 * - Full-bleed adaptive misty-horizon editorial banner (cross-free SVG) with floating
 *   circular Liquid Glass `<` Back and `···` More controls
 * - Left-aligned overlapping circular avatar with verified Obispo seal / self edit badge
 * - Left-aligned crisp Name, compact role badge, and single scannable church/location line
 * - Single primary full-width action pill (`Edit Profile` / `Add Friend` / `Friends ✓` / `Accept`)
 *   paired with a circular Share button opening the native iOS/Android Share Sheet
 * - Optional compact native iOS SwiftUI `Como amistad | Como público` self-preview bar (`isSelf`)
 * - Unified tappable stats card (`Favorites` · `Friends` · `Church`)
 * - Full-width editorial underline tab bar (`Favorites N` · `Friends N` · `Church`)
 * - Calm list views + soft circular-icon empty states + inline filter only for long lists (> 6)
 */
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeContext';
import { useLanguage, categoryTranslations } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { fonts } from '../../theme/theme';
import { useCommunityApi, communityError } from '../../utils/communityApi';
import {
  memberSinceLabel,
  parseFriendFavorites,
  parseFriendStatus,
  type ChurchMemberProfile,
  type FriendStatus,
} from '../../utils/friends';
import { useFriends } from '../../utils/friendsStore';
import {
  buildInitialMemberProfile,
  loadCachedMemberProfile,
  parsePublicFriendsResponse,
  saveCachedMemberProfile,
  seedMemberPreview,
  type CachedMemberProfile,
} from '../../utils/memberProfileCache';
import { MINISTRIES, choirDisplayName } from '../../data/communityRules';
import { useApprovedChoirs } from '../../utils/choirsStore';
import { churchDisplayName, servantDisplayName } from '../../utils/churchName';
import { getNextServiceSummary, parseServiceTimes } from '../../utils/churchSchedule';
import { hymnsData, estribillosData } from '../../data/alabanzasPaginas';
import { getLocalizedHymn } from '../../data/alabanzasEnglish';
import { getExpoSwiftUI } from '../../utils/expoSwiftUI';
import { profileShareUrl as buildProfileShareUrl } from '../../utils/deepLinks';
import { showSuccessToast } from '../../utils/toast';
import AppMenuIcon from '../../components/AppMenuIcon';
import GlassSurface from '../../components/GlassSurface';
import UserAvatar from '../../components/UserAvatar';
import * as Haptics from '../../utils/haptics';

type ProfileTab = 'favorites' | 'friends' | 'church';
type PreviewAudience = 'friend' | 'public';

type EmbeddedChurch = {
  id: string;
  name: string;
  pastorName?: string | null;
  address: string;
  city: string;
  state?: string | null;
  country: string;
  postalCode?: string | null;
  lat: number;
  lng: number;
  serviceTimes?: string | null;
};

const ADMIN_EMAIL = 'isaacduran167@gmail.com';
const INLINE_SEARCH_THRESHOLD = 6;

function formatProfileLocation(raw: string | null | undefined, es: boolean): string | null {
  const cleaned = (raw ?? '').trim();
  if (!cleaned) return null;
  const parts = cleaned
    .split('·')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 1) {
    const firstLower = parts[0].toLowerCase();
    if (
      firstLower === 'estados unidos' ||
      firstLower === 'united states' ||
      firstLower === 'usa' ||
      firstLower === 'us'
    ) {
      return parts.slice(1).join(' · ');
    }
    return parts.join(' · ');
  }
  const lower = cleaned.toLowerCase();
  if (!es && lower === 'estados unidos') return 'United States';
  if (es && (lower === 'united states' || lower === 'usa')) return 'Estados Unidos';
  return cleaned;
}

/** Calm, cross-free misty hillside editorial cover banner harmonized for Light & Dark Mode. */
function ProfileCoverBanner({ isDarkMode, height }: { isDarkMode: boolean; height: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const skyTop = isDarkMode ? '#240E11' : '#C9B9B5';
  const skyMid = isDarkMode ? '#341317' : '#DFD2CC';
  const skyBot = isDarkMode ? '#17090B' : '#EFE6DF';
  const hillBack = isDarkMode ? '#3E171C' : '#C5B3AD';
  const hillMid = isDarkMode ? '#2B1014' : '#AF9B95';
  const hillFront = isDarkMode ? '#1C0A0D' : '#96827C';
  const warmGlow = isDarkMode ? '#D99B6A' : '#FFF7EE';

  return (
    <View style={[styles.coverBanner, { height }]}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 180"
        preserveAspectRatio="xMidYMid slice"
      >
        <Defs>
          <SvgLinearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={skyTop} />
            <Stop offset="55%" stopColor={skyMid} />
            <Stop offset="100%" stopColor={skyBot} />
          </SvgLinearGradient>
          <RadialGradient id={`sun-${uid}`} cx="72%" cy="32%" r="58%">
            <Stop offset="0%" stopColor={warmGlow} stopOpacity={isDarkMode ? 0.2 : 0.45} />
            <Stop offset="100%" stopColor={skyMid} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={400} height={180} fill={`url(#sky-${uid})`} />
        <Rect x={0} y={0} width={400} height={180} fill={`url(#sun-${uid})`} />
        <Path
          d="M 0 124 Q 95 88 205 112 T 400 96 L 400 180 L 0 180 Z"
          fill={hillBack}
          opacity={0.7}
        />
        <Path
          d="M 0 142 Q 130 112 245 134 T 400 122 L 400 180 L 0 180 Z"
          fill={hillMid}
          opacity={0.78}
        />
        <Path
          d="M 0 158 Q 115 138 240 154 T 400 146 L 400 180 L 0 180 Z"
          fill={hillFront}
          opacity={0.85}
        />
      </Svg>
      {/* Subtle top vignette for crisp status-bar & floating button legibility */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(0,0,0,0.34)', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0)']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

export default function MemberProfileScreen() {
  const params = useLocalSearchParams<{ id?: string; preview?: string }>();
  const memberId = typeof params.id === 'string' ? params.id.trim() : '';
  const initialPreview: PreviewAudience =
    params.preview === 'public' ? 'public' : 'friend';

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { language, hymnLanguage, t } = useLanguage();
  const { user, openAuthSheet } = useAuth();
  const { favoriteIds: myFavoriteIds } = useFavorites();
  const { currentHymnId } = useNowPlaying();
  const api = useCommunityApi();
  const {
    lists: myFriendsLists,
    refresh: refreshFriendsStore,
    request: sendFriendRequest,
    accept: acceptFriendRequest,
    remove: removeFriendLink,
  } = useFriends();
  const { bySlug: choirsBySlug } = useApprovedChoirs();

  const es = language !== 'en';
  const isIOS = Platform.OS === 'ios';
  const swiftUI = isIOS ? getExpoSwiftUI() : null;
  const isAdmin =
    user?.role === 'admin' && user.email.toLowerCase() === ADMIN_EMAIL;
  const isSelf = Boolean(user && memberId && user.id === memberId);

  const [previewAs, setPreviewAs] = useState<PreviewAudience>(initialPreview);
  const [profile, setProfile] = useState<CachedMemberProfile | null>(() =>
    memberId ? buildInitialMemberProfile(user?.id, memberId) : null,
  );
  const [loading, setLoading] = useState<boolean>(() => !profile && !isSelf);
  const [refreshing, setRefreshing] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('favorites');
  const [didSetInitialTab, setDidSetInitialTab] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [friendBusy, setFriendBusy] = useState(false);
  const [adminBusy, setAdminBusy] = useState(false);
  const [avatarLightboxOpen, setAvatarLightboxOpen] = useState(false);
  const [embeddedChurch, setEmbeddedChurch] = useState<EmbeddedChurch | null>(null);

  const fetchSeqRef = useRef(0);
  const profileRef = useRef<CachedMemberProfile | null>(profile);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const displayHymnLang = language === 'en' ? 'en' : hymnLanguage;

  const hymnById = useMemo(() => {
    const map = new Map<
      string,
      { id: string; number: string; title: string; category: string }
    >();
    for (const raw of [...hymnsData, ...estribillosData]) {
      const hymn = getLocalizedHymn(raw as any, displayHymnLang) as any;
      const rawCat = String((raw as any).category || '');
      const cat =
        displayHymnLang === 'en' && rawCat
          ? (categoryTranslations as Record<string, string>)[rawCat] || rawCat
          : rawCat;
      map.set(String(raw.id), {
        id: String(raw.id),
        number: String(hymn.number),
        title: String(hymn.title),
        category: cat,
      });
    }
    return map;
  }, [displayHymnLang]);

  const handleBackToMain = useCallback(() => {
    Haptics.selectionAsync();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home' as any);
    }
  }, [router]);

  const loadMemberData = useCallback(
    async (isPullRefresh = false) => {
      if (!memberId || !/^[a-z0-9_-]{1,64}$/i.test(memberId)) {
        setLoading(false);
        return;
      }
      const seq = ++fetchSeqRef.current;
      if (isPullRefresh) setRefreshing(true);
      else if (!profileRef.current && !isSelf) setLoading(true);

      let base = profileRef.current;
      if (!base || base.cachedAt === 0) {
        const stored = await loadCachedMemberProfile(user?.id, memberId);
        if (seq !== fetchSeqRef.current) return;
        if (stored) {
          const merged: CachedMemberProfile = base
            ? {
                ...stored,
                name: base.name || stored.name,
                initials: base.initials || stored.initials,
                friendStatus: base.friendStatus ?? stored.friendStatus,
              }
            : stored;
          base = merged;
          setProfile(merged);
          setLoading(false);
        }
      }

      try {
        const pubRes = await api<{
          user?: {
            id: string;
            name: string;
            initials?: string;
            avatarUrl?: string | null;
            ministry?: string | null;
            choir?: string | null;
            badgeVerified?: boolean;
            memberSince?: string | null;
            friendCount?: number;
            showFriendsList?: boolean;
            friendStatus?: unknown;
            churchId?: string | null;
            churchName?: string | null;
            location?: string | null;
          };
        }>(`/users/${encodeURIComponent(memberId)}/public-profile`);

        if (seq !== fetchSeqRef.current || !pubRes?.user) return;
        const u = pubRes.user;
        const status = parseFriendStatus(u.friendStatus);

        let friendsVisible: boolean | null = u.showFriendsList !== false;
        let friendsList: ChurchMemberProfile[] = base?.friends ?? [];
        let friendCount =
          typeof u.friendCount === 'number'
            ? u.friendCount
            : (base?.friendCount ?? 0);

        if (user) {
          try {
            const fRes = await api(`/users/${encodeURIComponent(memberId)}/friends`);
            const parsedFriends = parsePublicFriendsResponse(fRes);
            friendsVisible = parsedFriends.visible;
            friendsList = parsedFriends.friends;
            friendCount = parsedFriends.count;
          } catch {
            // Keep prior cached friends on transient error
          }
        }

        let favoritesShared: boolean | null = base?.favoritesShared ?? null;
        let favorites: string[] = base?.favorites ?? [];
        if (user && status === 'friends') {
          try {
            const favRes = await api(
              `/friends/${encodeURIComponent(memberId)}/favorites`,
            );
            const parsedFavs = parseFriendFavorites(favRes);
            favoritesShared = parsedFavs.shared;
            favorites = parsedFavs.favorites;
          } catch {
            // Keep cached favorites if offline
          }
        } else if (status !== 'friends') {
          favoritesShared = null;
          favorites = [];
        }

        if (seq !== fetchSeqRef.current) return;

        const fresh: CachedMemberProfile = {
          id: u.id,
          name: u.name,
          initials: u.initials || base?.initials || '—',
          avatarUrl: u.avatarUrl ?? null,
          ministry: u.ministry ?? null,
          choir: u.choir ?? null,
          badgeVerified: Boolean(u.badgeVerified),
          memberSince: u.memberSince ?? null,
          churchId: u.churchId ?? null,
          churchName: u.churchName ?? null,
          location: u.location ?? null,
          friendCount,
          showFriendsList: u.showFriendsList !== false,
          friendStatus: status,
          favoritesShared,
          favorites,
          friendsVisible,
          friends: friendsList,
          cachedAt: Date.now(),
        };

        setOfflineMode(false);
        setProfile(fresh);
        void saveCachedMemberProfile(user?.id, fresh);
      } catch {
        if (seq !== fetchSeqRef.current) return;
        setOfflineMode(true);
      } finally {
        if (seq === fetchSeqRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [api, isSelf, memberId, user],
  );

  useEffect(() => {
    setPreviewAs(initialPreview);
    setDidSetInitialTab(false);
    setSearchQuery('');
    const initial = memberId ? buildInitialMemberProfile(user?.id, memberId) : null;
    setProfile(initial);
    setLoading(!initial && !isSelf);
    setOfflineMode(false);
    void loadMemberData(false);
  }, [initialPreview, isSelf, loadMemberData, memberId, user?.id]);

  // Effective profile respecting live privacy toggles in self-preview mode
  const effective = useMemo(() => {
    if (isSelf && user) {
      const showChurchByPrivacy =
        previewAs === 'friend' || user.showChurchLocation === true;
      const showFavsByPrivacy =
        previewAs === 'friend' && user.shareFavoritesWithFriends !== false;
      const showFriendsByPrivacy = user.showFriendsList !== false;
      const myFriendsAsMembers: ChurchMemberProfile[] = myFriendsLists.friends.map(
        (f) => ({ ...f, friendStatus: 'friends' as const }),
      );
      return {
        id: user.id,
        name: user.displayName || user.email.split('@')[0],
        initials: user.initials || '—',
        avatarUrl: user.avatarUrl,
        ministry: user.ministry,
        choir: user.choir,
        badgeVerified: user.badgeVerified && user.ministry === 'obispo',
        memberSince: profile?.memberSince ?? null,
        churchId: showChurchByPrivacy ? user.churchId : null,
        churchName: showChurchByPrivacy ? user.churchName : null,
        location: showChurchByPrivacy ? user.location : null,
        friendStatus: (previewAs === 'friend' ? 'friends' : 'none') as FriendStatus,
        friendCount: profile?.friendCount ?? myFriendsLists.friends.length,
        friendsVisible: showFriendsByPrivacy,
        friends: showFriendsByPrivacy
          ? profile?.friends.length
            ? profile.friends
            : myFriendsAsMembers
          : [],
        favoritesShared: showFavsByPrivacy,
        favorites: showFavsByPrivacy ? myFavoriteIds : [],
      };
    }
    if (!profile) return null;
    return {
      id: profile.id,
      name: profile.name,
      initials: profile.initials,
      avatarUrl: profile.avatarUrl,
      ministry: profile.ministry,
      choir: profile.choir,
      badgeVerified: profile.badgeVerified && profile.ministry === 'obispo',
      memberSince: profile.memberSince,
      churchId: profile.churchId,
      churchName: profile.churchName,
      location: profile.location,
      friendStatus: profile.friendStatus,
      friendCount:
        typeof profile.friendCount === 'number'
          ? profile.friendCount
          : profile.friends.length,
      friendsVisible: profile.friendsVisible !== false,
      friends: profile.friends,
      favoritesShared:
        profile.friendStatus === 'friends' && profile.favoritesShared !== false,
      favorites:
        profile.friendStatus === 'friends' && profile.favoritesShared !== false
          ? profile.favorites
          : [],
    };
  }, [isSelf, myFavoriteIds, myFriendsLists.friends, previewAs, profile, user]);

  useEffect(() => {
    if (!effective || didSetInitialTab) return;
    setActiveTab(effective.favoritesShared ? 'favorites' : 'friends');
    setDidSetInitialTab(true);
  }, [didSetInitialTab, effective]);

  const targetChurchId = effective?.churchId ?? null;
  useEffect(() => {
    if (!targetChurchId) {
      setEmbeddedChurch(null);
      return;
    }
    let cancelled = false;
    api<{ churches?: EmbeddedChurch[] }>('/churches')
      .then((res) => {
        if (cancelled) return;
        const match = (res?.churches || []).find((c) => c.id === targetChurchId) ?? null;
        setEmbeddedChurch(match);
      })
      .catch(() => {
        if (!cancelled) setEmbeddedChurch(null);
      });
    return () => {
      cancelled = true;
    };
  }, [api, targetChurchId]);

  const knownFavorites = useMemo(
    () =>
      (effective?.favorites ?? [])
        .map((id) => hymnById.get(id))
        .filter(Boolean) as {
        id: string;
        number: string;
        title: string;
        category: string;
      }[],
    [effective?.favorites, hymnById],
  );

  const normalizedQuery = useMemo(
    () =>
      searchQuery
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase(),
    [searchQuery],
  );

  const filteredFavorites = useMemo(() => {
    if (!normalizedQuery) return knownFavorites;
    return knownFavorites.filter((h) => {
      const hay = `${h.number} ${h.title} ${h.category}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [knownFavorites, normalizedQuery]);

  const filteredFriends = useMemo(() => {
    const list = effective?.friends ?? [];
    if (!normalizedQuery) return list;
    return list.filter((p) => {
      const hay = `${p.name} ${p.churchName || ''} ${p.ministry || ''} ${p.choir || ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [effective?.friends, normalizedQuery]);

  const churchLabel = effective?.churchName
    ? churchDisplayName(effective.churchName)
    : '';
  const hasChurchTab = Boolean(churchLabel || effective?.churchId);
  const sinceLabel = effective?.memberSince
    ? memberSinceLabel(effective.memberSince, es)
    : '';
  const ministryLabel =
    effective?.ministry
      ? (MINISTRIES as Record<string, [string, string]>)[effective.ministry]?.[
          es ? 0 : 1
        ] ?? null
      : null;
  const choirLabel = effective?.choir
    ? choirDisplayName(effective.choir, es, choirsBySlug)
    : null;

  useEffect(() => {
    if (activeTab === 'church' && !hasChurchTab) {
      setActiveTab(effective?.favoritesShared ? 'favorites' : 'friends');
    }
  }, [activeTab, effective?.favoritesShared, hasChurchTab]);

  const profileShareUrl = buildProfileShareUrl(effective?.id || memberId);

  const handleShareProfile = useCallback(async () => {
    if (!effective) return;
    Haptics.selectionAsync();
    const parts = [
      effective.name,
      ministryLabel,
      choirLabel,
      churchLabel ? churchLabel : null,
    ].filter(Boolean);
    const titleLine = `${parts.join(' · ')} — Himnario El Buen Pastor`;
    try {
      await Share.share(
        isIOS
          ? {
              title: effective.name,
              message: titleLine,
              url: profileShareUrl,
            }
          : {
              title: effective.name,
              message: `${titleLine}\n${profileShareUrl}`,
            },
      );
    } catch {}
  }, [choirLabel, churchLabel, effective, isIOS, ministryLabel, profileShareUrl]);

  const handleCopyLink = useCallback(async () => {
    Haptics.selectionAsync();
    await Clipboard.setStringAsync(profileShareUrl);
    showSuccessToast(t.toastLinkCopied);
  }, [profileShareUrl, t.toastLinkCopied]);

  const handleOpenChurchOnMap = useCallback(() => {
    if (!effective?.churchId) return;
    Haptics.selectionAsync();
    router.push(`/churches?id=${encodeURIComponent(effective.churchId)}` as any);
  }, [effective?.churchId, router]);

  const handleOpenDirections = useCallback(() => {
    if (!embeddedChurch) return;
    Haptics.selectionAsync();
    const q = encodeURIComponent(
      `${embeddedChurch.address}, ${embeddedChurch.city}, ${embeddedChurch.state || ''} ${embeddedChurch.country}`,
    );
    const url = isIOS
      ? `http://maps.apple.com/?daddr=${embeddedChurch.lat},${embeddedChurch.lng}&q=${q}`
      : `https://www.google.com/maps/dir/?api=1&destination=${embeddedChurch.lat},${embeddedChurch.lng}`;
    void Linking.openURL(url).catch(() => {});
  }, [embeddedChurch, isIOS]);

  const handleFriendAction = useCallback(
    async (kind: 'request' | 'accept' | 'remove') => {
      if (!effective || friendBusy || isSelf) return;
      if (!user) {
        openAuthSheet();
        return;
      }
      Haptics.selectionAsync();
      setFriendBusy(true);
      try {
        let next: FriendStatus | null = null;
        if (kind === 'request') next = await sendFriendRequest(effective.id);
        else if (kind === 'accept') next = await acceptFriendRequest(effective.id);
        else next = await removeFriendLink(effective.id);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                friendStatus:
                  next ??
                  (kind === 'request'
                    ? 'outgoing'
                    : kind === 'accept'
                      ? 'friends'
                      : 'none'),
              }
            : prev,
        );
        void loadMemberData(false);
      } catch (e) {
        Alert.alert(t.churchError, communityError(e, es));
      } finally {
        setFriendBusy(false);
      }
    },
    [
      acceptFriendRequest,
      effective,
      es,
      friendBusy,
      isSelf,
      loadMemberData,
      openAuthSheet,
      removeFriendLink,
      sendFriendRequest,
      t.churchError,
      user,
    ],
  );

  const confirmRemoveFriend = useCallback(
    (title: string, actionLabel: string) => {
      if (!effective) return;
      Alert.alert(title, effective.name, [
        { text: t.cancel, style: 'cancel' },
        {
          text: actionLabel,
          style: 'destructive',
          onPress: () => void handleFriendAction('remove'),
        },
      ]);
    },
    [effective, handleFriendAction, t.cancel],
  );

  const handleBlockMember = useCallback(() => {
    if (!user || !effective || isSelf) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      t.memberBlockConfirmTitle.replace('{name}', effective.name),
      t.memberBlockConfirmBody,
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.memberBlockUser,
          style: 'destructive',
          onPress: () => {
            void api(`/users/${encodeURIComponent(effective.id)}/block`, 'POST', {})
              .then(() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                void refreshFriendsStore();
                router.back();
              })
              .catch((e) => Alert.alert(t.churchError, communityError(e, es)));
          },
        },
      ],
    );
  }, [
    api,
    effective,
    es,
    isSelf,
    refreshFriendsStore,
    router,
    t.cancel,
    t.churchError,
    t.memberBlockConfirmBody,
    t.memberBlockConfirmTitle,
    t.memberBlockUser,
    user,
  ]);

  const handleAdminAction = useCallback(
    (action: 'verify-obispo' | 'clear-avatar' | 'suspend') => {
      if (!isAdmin || !effective || isSelf || adminBusy) return;
      Haptics.selectionAsync();
      if (action === 'verify-obispo') {
        const nextVerified = !effective.badgeVerified;
        setAdminBusy(true);
        void api(`/mod/users/${encodeURIComponent(effective.id)}/verify-obispo`, 'POST', {
          verified: nextVerified,
        })
          .then(() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            void loadMemberData(false);
          })
          .catch((e) => Alert.alert(t.churchError, communityError(e, es)))
          .finally(() => setAdminBusy(false));
        return;
      }
      if (action === 'clear-avatar') {
        Alert.alert(
          t.profileAdminClearAvatar,
          t.profileAdminClearAvatarConfirm.replace('{name}', effective.name),
          [
            { text: t.cancel, style: 'cancel' },
            {
              text: t.delete,
              style: 'destructive',
              onPress: () => {
                setAdminBusy(true);
                void api(`/mod/users/${encodeURIComponent(effective.id)}/clear-avatar`, 'POST', {})
                  .then(() => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    showSuccessToast(t.profileAdminClearAvatarDone);
                    void loadMemberData(false);
                  })
                  .catch((e) => Alert.alert(t.churchError, communityError(e, es)))
                  .finally(() => setAdminBusy(false));
              },
            },
          ],
        );
        return;
      }
      Alert.alert(t.profileAdminSuspend, effective.name, [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.profileAdminSuspend,
          style: 'destructive',
          onPress: () => {
            setAdminBusy(true);
            void api(`/mod/users/${encodeURIComponent(effective.id)}/suspend`, 'POST', {})
              .then(() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                router.back();
              })
              .catch((e) => Alert.alert(t.churchError, communityError(e, es)))
              .finally(() => setAdminBusy(false));
          },
        },
      ]);
    },
    [
      adminBusy,
      api,
      effective,
      es,
      isAdmin,
      isSelf,
      loadMemberData,
      router,
      t.cancel,
      t.churchError,
      t.delete,
      t.profileAdminClearAvatar,
      t.profileAdminClearAvatarConfirm,
      t.profileAdminClearAvatarDone,
      t.profileAdminSuspend,
    ],
  );

  const openMoreMenu = useCallback(() => {
    if (!effective) return;
    Haptics.selectionAsync();
    const buttons: {
      text: string;
      style?: 'cancel' | 'destructive';
      onPress?: () => void;
    }[] = [{ text: t.profileCopyProfileLink, onPress: () => void handleCopyLink() }];
    if (effective.churchId) {
      buttons.push({
        text: t.profileViewChurch,
        onPress: handleOpenChurchOnMap,
      });
    }
    if (!isSelf && effective.friendStatus === 'friends') {
      buttons.push({
        text: t.friendsRemove,
        style: 'destructive',
        onPress: () => confirmRemoveFriend(t.friendsRemoveTitle, t.friendsRemove),
      });
    }
    if (!isSelf && user) {
      buttons.push({
        text: t.memberBlockUser,
        style: 'destructive',
        onPress: handleBlockMember,
      });
    }
    if (isAdmin && !isSelf) {
      if (effective.ministry === 'obispo') {
        buttons.push({
          text: effective.badgeVerified
            ? t.profileAdminRevokeObispo
            : t.profileAdminVerifyObispo,
          onPress: () => handleAdminAction('verify-obispo'),
        });
      }
      if (effective.avatarUrl) {
        buttons.push({
          text: t.profileAdminClearAvatar,
          style: 'destructive',
          onPress: () => handleAdminAction('clear-avatar'),
        });
      }
      buttons.push({
        text: t.profileAdminSuspend,
        style: 'destructive',
        onPress: () => handleAdminAction('suspend'),
      });
    }
    buttons.push({ text: t.cancel, style: 'cancel' });
    Alert.alert(effective.name, undefined, buttons);
  }, [
    confirmRemoveFriend,
    effective,
    handleAdminAction,
    handleBlockMember,
    handleCopyLink,
    handleOpenChurchOnMap,
    isAdmin,
    isSelf,
    t.cancel,
    t.friendsRemove,
    t.friendsRemoveTitle,
    t.memberBlockUser,
    t.profileAdminClearAvatar,
    t.profileAdminRevokeObispo,
    t.profileAdminSuspend,
    t.profileAdminVerifyObispo,
    t.profileCopyProfileLink,
    t.profileViewChurch,
    user,
  ]);

  const openOtherMember = useCallback(
    (person: ChurchMemberProfile) => {
      Haptics.selectionAsync();
      if (person.id === memberId) return;
      seedMemberPreview({
        id: person.id,
        name: person.name,
        initials: person.initials,
        avatarUrl: person.avatarUrl ?? null,
        ministry: person.ministry,
        choir: person.choir,
        badgeVerified: person.badgeVerified,
        memberSince: person.memberSince,
        churchId: person.churchId,
        churchName: person.churchName,
        location: person.location,
        friendStatus: person.friendStatus,
      });
      router.push(`/member/${encodeURIComponent(person.id)}` as any);
    },
    [memberId, router],
  );

  // Calm Sacred Ink × Apple System Light/Dark Tokens
  const bg = isDarkMode ? '#000000' : '#FFFFFF';
  const surfaceBg = isDarkMode ? '#141416' : '#FAF8F5';
  const cardBg = isDarkMode ? '#161618' : '#FFFFFF';
  const primaryInk = isDarkMode ? '#FFFFFF' : '#141210';
  const mutedText = isDarkMode ? 'rgba(235,235,245,0.60)' : '#6C6660';
  const subtleChevron = isDarkMode ? 'rgba(235,235,245,0.34)' : 'rgba(60,60,67,0.32)';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.11)' : 'rgba(28,24,20,0.09)';
  const softFill = isDarkMode ? 'rgba(255,255,255,0.10)' : '#F1ECE6';
  const softAccentFill = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(110,22,25,0.08)';
  const accentColor = isDarkMode ? '#FFFFFF' : theme.primary;
  const primaryBtnBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const primaryBtnInk = isDarkMode ? '#111111' : '#FFFFFF';
  const avatarFallbackBg = isDarkMode ? '#3A3A3C' : '#6E1619';
  const bannerCapBg = isDarkMode ? '#240E11' : '#C9B9B5';
  const bannerHeight = insets.top + 114;

  const cleanLocation = useMemo(
    () => formatProfileLocation(effective?.location, es),
    [effective?.location, es],
  );
  const churchScheduleRows = useMemo(
    () => parseServiceTimes(embeddedChurch?.serviceTimes) ?? [],
    [embeddedChurch?.serviceTimes],
  );
  const nextChurchService = useMemo(() => {
    const next = getNextServiceSummary(churchScheduleRows);
    if (!next) return null;
    return next.isToday
      ? `${t.churchToday} · ${next.startClock}`
      : `${t.churchNextService}: ${es ? next.dayShortEs : next.dayShortEn} ${next.startClock}`;
  }, [churchScheduleRows, es, t.churchNextService, t.churchToday]);

  // Single concise role pill above name (e.g. Obispo / Ministro / Coro Filadelfia)
  const roleBadgeText = ministryLabel || choirLabel || null;
  // Clean 1–2 line subtitle combining secondary details cleanly without chip clutter
  const subtitleParts = [
    ministryLabel && choirLabel ? choirLabel : null,
    churchLabel || cleanLocation || null,
    sinceLabel || null,
  ].filter(Boolean);
  const subtitleText = subtitleParts.join(' · ');

  const tabItems: { key: ProfileTab; label: string; count?: number | null }[] = [
    {
      key: 'favorites',
      label: t.profileTabFavorites,
      count: effective?.favoritesShared ? knownFavorites.length : null,
    },
    {
      key: 'friends',
      label: t.profileTabFriends,
      count: effective?.friendsVisible ? effective.friendCount : null,
    },
    ...(hasChurchTab ? [{ key: 'church' as const, label: t.profileTabChurch }] : []),
  ];

  const showInlineFilter =
    (activeTab === 'favorites' &&
      effective?.favoritesShared &&
      (knownFavorites.length > INLINE_SEARCH_THRESHOLD || searchQuery.length > 0)) ||
    (activeTab === 'friends' &&
      Boolean(user) &&
      effective?.friendsVisible &&
      ((effective?.friends.length ?? 0) > INLINE_SEARCH_THRESHOLD ||
        searchQuery.length > 0));

  const switchTab = (next: ProfileTab) => {
    if (next === activeTab) return;
    Haptics.selectionAsync();
    setSearchQuery('');
    setActiveTab(next);
  };

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      {/* ── Minimal Floating Top Controls over Cover Banner: `<` Left · `···` Right ── */}
      <View
        pointerEvents="box-none"
        style={[styles.topBar, { paddingTop: insets.top + 8 }]}
      >
        <GlassSurface
          isInteractive
          forceDark
          glassEffectStyle="regular"
          intensity={56}
          style={[
            styles.topCircleGlass,
            !isIOS && {
              backgroundColor: 'rgba(20,20,22,0.48)',
              overflow: 'hidden',
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.homeMenuBack}
            onPress={handleBackToMain}
            style={({ pressed }) => [styles.topCircleHit, pressed && { opacity: 0.68 }]}
          >
            <AppMenuIcon
              ios="chevron.left"
              android="arrow-back"
              color="#FFFFFF"
              size={20}
              containerSize={24}
              weight="semibold"
            />
          </Pressable>
        </GlassSurface>

        {effective ? (
          <GlassSurface
            isInteractive
            forceDark
            glassEffectStyle="regular"
            intensity={56}
            style={[
              styles.topCircleGlass,
              !isIOS && {
                backgroundColor: 'rgba(20,20,22,0.48)',
                overflow: 'hidden',
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.churchMoreActions}
              onPress={openMoreMenu}
              style={({ pressed }) => [styles.topCircleHit, pressed && { opacity: 0.68 }]}
            >
              <AppMenuIcon
                ios="ellipsis"
                android="more-horiz"
                color="#FFFFFF"
                size={20}
                containerSize={24}
                weight="semibold"
              />
            </Pressable>
          </GlassSurface>
        ) : (
          <View style={styles.topCircleGlass} />
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadMemberData(true)}
            tintColor="#FFFFFF"
            progressViewOffset={insets.top + 12}
          />
        }
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: Math.max(insets.bottom, 28) + (currentHymnId ? 84 : 24),
        }}
      >
        {/* Overscroll sky cap so rubber-band pull-down above banner is seamless */}
        <View
          pointerEvents="none"
          style={[styles.overscrollCap, { backgroundColor: bannerCapBg }]}
        />

        {/* 1. Full-Bleed Misty Horizon Editorial Banner */}
        <ProfileCoverBanner isDarkMode={isDarkMode} height={bannerHeight} />

        {!effective ? (
          <View style={styles.emptyWrap}>
            {loading ? (
              <ActivityIndicator color={mutedText} />
            ) : (
              <>
                <View style={[styles.emptyIconCircle, { backgroundColor: softAccentFill }]}>
                  <AppMenuIcon ios="wifi.slash" android="wifi-off" color={accentColor} size={26} />
                </View>
                <Text style={[styles.emptyTitle, { color: primaryInk }]}>
                  {t.memberOfflineNotCached}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadMemberData(false)}
                  style={[styles.emptyCtaPill, { backgroundColor: primaryBtnBg }]}
                >
                  <Text style={{ ...fonts.sansSemiBold, fontSize: 14, color: primaryBtnInk }}>
                    {t.memberOfflineRetry}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        ) : (
          <>
            {/* 2. Left-Aligned Overlapping Avatar + Clean Identity Masthead */}
            <View style={styles.profileHeaderSection}>
              <View style={styles.avatarRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isSelf ? t.profileEditButton : effective.name}
                  disabled={!effective.avatarUrl && !isSelf}
                  onPress={() => {
                    Haptics.selectionAsync();
                    if (isSelf && !effective.avatarUrl) {
                      router.push('/my-profile/account-edit' as any);
                    } else if (effective.avatarUrl) {
                      setAvatarLightboxOpen(true);
                    }
                  }}
                  style={[
                    styles.avatarRing,
                    {
                      backgroundColor: bg,
                      borderColor: bg,
                    },
                    !isDarkMode && styles.avatarShadowLight,
                  ]}
                >
                  <UserAvatar
                    uri={effective.avatarUrl}
                    initials={effective.initials}
                    size={82}
                    fontSize={27}
                    backgroundColor={avatarFallbackBg}
                    textColor="#FFFFFF"
                  />
                  {effective.badgeVerified ? (
                    <View
                      style={[
                        styles.avatarBadge,
                        { backgroundColor: bg },
                      ]}
                    >
                      <AppMenuIcon
                        ios="checkmark.seal.fill"
                        android="verified"
                        color={isDarkMode ? '#FFFFFF' : theme.primary}
                        size={20}
                      />
                    </View>
                  ) : isSelf ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.profileEditButton}
                      onPress={() => {
                        Haptics.selectionAsync();
                        router.push('/my-profile/account-edit' as any);
                      }}
                      style={[
                        styles.avatarEditBadge,
                        { backgroundColor: softFill, borderColor: bg },
                      ]}
                    >
                      <AppMenuIcon
                        ios="camera.fill"
                        android="photo-camera"
                        color={primaryInk}
                        size={13}
                      />
                    </Pressable>
                  ) : null}
                </Pressable>
              </View>

              {offlineMode ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void loadMemberData(true)}
                  style={[
                    styles.offlineBanner,
                    { backgroundColor: surfaceBg, borderColor: hairline },
                  ]}
                >
                  <AppMenuIcon ios="wifi.slash" android="wifi-off" color={mutedText} size={14} />
                  <Text style={{ flex: 1, ...fonts.sansMedium, fontSize: 12.5, color: mutedText }}>
                    {t.memberOfflineSaved}
                  </Text>
                  <Text style={{ ...fonts.sansSemiBold, fontSize: 12.5, color: primaryInk }}>
                    {t.memberOfflineRetry}
                  </Text>
                </Pressable>
              ) : null}

              {/* Optional single calm role pill (mirrors "Verified Voice") */}
              {roleBadgeText ? (
                <View style={[styles.roleBadge, { backgroundColor: softAccentFill }]}>
                  <Text style={[styles.roleBadgeText, { color: accentColor }]}>
                    {roleBadgeText}
                  </Text>
                </View>
              ) : null}

              <Text style={[styles.displayName, { color: primaryInk }]}>
                {effective.name}
              </Text>

              {subtitleText ? (
                <Pressable
                  disabled={!effective.churchId}
                  onPress={handleOpenChurchOnMap}
                  style={({ pressed }) => [pressed && effective.churchId ? { opacity: 0.7 } : null]}
                >
                  <Text style={[styles.subtitleText, { color: mutedText }]}>
                    {subtitleText}
                  </Text>
                </Pressable>
              ) : null}

              {/* 3. Primary Full-Width Action Pill + Circular Share Button */}
              <View style={styles.actionRow}>
                {isSelf ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      Haptics.selectionAsync();
                      router.push('/my-profile/account-edit' as any);
                    }}
                    style={({ pressed }) => [
                      styles.primaryPillBtn,
                      {
                        backgroundColor: softFill,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Text style={[styles.primaryPillText, { color: primaryInk }]}>
                      {t.profileEditButton}
                    </Text>
                  </Pressable>
                ) : effective.friendStatus === 'friends' ? (
                  <Pressable
                    disabled={friendBusy}
                    accessibilityRole="button"
                    onPress={() =>
                      confirmRemoveFriend(t.friendsRemoveTitle, t.friendsRemove)
                    }
                    style={({ pressed }) => [
                      styles.primaryPillBtn,
                      {
                        backgroundColor: softFill,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    {friendBusy ? (
                      <ActivityIndicator size="small" color={primaryInk} />
                    ) : (
                      <>
                        <AppMenuIcon
                          ios="checkmark"
                          android="check"
                          color={primaryInk}
                          size={14}
                          weight="bold"
                        />
                        <Text
                          numberOfLines={1}
                          style={[styles.primaryPillText, { color: primaryInk }]}
                        >
                          {t.friendsAreFriends}
                        </Text>
                      </>
                    )}
                  </Pressable>
                ) : effective.friendStatus === 'outgoing' ? (
                  <Pressable
                    disabled={friendBusy}
                    accessibilityRole="button"
                    onPress={() =>
                      confirmRemoveFriend(
                        t.friendsCancelRequestTitle,
                        t.friendsCancelRequest,
                      )
                    }
                    style={({ pressed }) => [
                      styles.primaryPillBtn,
                      {
                        backgroundColor: softFill,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    {friendBusy ? (
                      <ActivityIndicator size="small" color={primaryInk} />
                    ) : (
                      <Text
                        numberOfLines={1}
                        style={[styles.primaryPillText, { color: primaryInk }]}
                      >
                        {t.friendsRequestSent}
                      </Text>
                    )}
                  </Pressable>
                ) : effective.friendStatus === 'incoming' ? (
                  <>
                    <Pressable
                      disabled={friendBusy}
                      accessibilityRole="button"
                      onPress={() => void handleFriendAction('accept')}
                      style={({ pressed }) => [
                        styles.primaryPillBtn,
                        { backgroundColor: primaryBtnBg, opacity: pressed ? 0.85 : 1 },
                      ]}
                    >
                      {friendBusy ? (
                        <ActivityIndicator size="small" color={primaryBtnInk} />
                      ) : (
                        <>
                          <AppMenuIcon
                            ios="checkmark"
                            android="check"
                            color={primaryBtnInk}
                            size={14}
                            weight="bold"
                          />
                          <Text
                            numberOfLines={1}
                            style={[styles.primaryPillText, { color: primaryBtnInk }]}
                          >
                            {t.friendsAccept}
                          </Text>
                        </>
                      )}
                    </Pressable>
                    <Pressable
                      disabled={friendBusy}
                      accessibilityRole="button"
                      accessibilityLabel={t.friendsDecline}
                      onPress={() => void handleFriendAction('remove')}
                      style={({ pressed }) => [
                        styles.circleOutlineBtn,
                        {
                          borderColor: hairline,
                          backgroundColor: cardBg,
                          opacity: pressed ? 0.68 : 1,
                        },
                      ]}
                    >
                      <AppMenuIcon
                        ios="xmark"
                        android="close"
                        color={primaryInk}
                        size={17}
                        weight="semibold"
                      />
                    </Pressable>
                  </>
                ) : (
                  <Pressable
                    disabled={friendBusy}
                    accessibilityRole="button"
                    onPress={() => void handleFriendAction('request')}
                    style={({ pressed }) => [
                      styles.primaryPillBtn,
                      { backgroundColor: primaryBtnBg, opacity: pressed ? 0.86 : 1 },
                    ]}
                  >
                    {friendBusy ? (
                      <ActivityIndicator size="small" color={primaryBtnInk} />
                    ) : (
                      <>
                        <AppMenuIcon
                          ios="person.badge.plus"
                          android="person-add"
                          color={primaryBtnInk}
                          size={16}
                          weight="semibold"
                        />
                        <Text
                          numberOfLines={1}
                          style={[styles.primaryPillText, { color: primaryBtnInk }]}
                        >
                          {t.friendsAdd}
                        </Text>
                      </>
                    )}
                  </Pressable>
                )}

                {/* Companion Circular Share Button (Native Share Sheet) */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.profileShareProfile}
                  onPress={() => void handleShareProfile()}
                  style={({ pressed }) => [
                    styles.circleOutlineBtn,
                    {
                      borderColor: hairline,
                      backgroundColor: cardBg,
                      opacity: pressed ? 0.68 : 1,
                    },
                  ]}
                >
                  <AppMenuIcon
                    ios="square.and.arrow.up"
                    android="share"
                    color={primaryInk}
                    size={18}
                    containerSize={22}
                    weight="medium"
                  />
                </Pressable>
              </View>

              {/* 4. Compact Self-Preview Switcher (ONLY when previewing own profile) */}
              {isSelf && user ? (
                <View style={styles.previewControlWrap}>
                  {swiftUI?.ui.Picker ? (() => {
                    const { Host, Picker: SwiftPicker, Text: SwiftText } = swiftUI.ui;
                    const { pickerStyle, tag } = swiftUI.modifiers;
                    return (
                      <Host
                        style={styles.nativeSegmentedHost}
                        colorScheme={isDarkMode ? 'dark' : 'light'}
                        seedColor={accentColor}
                      >
                        <SwiftPicker
                          label={t.profilePreviewAsFriend}
                          selection={previewAs}
                          onSelectionChange={(next) => {
                            if (
                              (next === 'friend' || next === 'public') &&
                              next !== previewAs
                            ) {
                              Haptics.selectionAsync();
                              setPreviewAs(next);
                            }
                          }}
                          modifiers={[pickerStyle('segmented')]}
                        >
                          <SwiftText modifiers={[tag('friend')]}>
                            {t.profilePreviewAsFriend}
                          </SwiftText>
                          <SwiftText modifiers={[tag('public')]}>
                            {t.profilePreviewAsPublic}
                          </SwiftText>
                        </SwiftPicker>
                      </Host>
                    );
                  })() : (
                    <View
                      accessibilityRole="tablist"
                      style={[
                        styles.fallbackSegmentTrack,
                        { backgroundColor: softFill },
                      ]}
                    >
                      {(['friend', 'public'] as const).map((mode) => {
                        const active = previewAs === mode;
                        return (
                          <Pressable
                            key={mode}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            onPress={() => {
                              if (previewAs === mode) return;
                              Haptics.selectionAsync();
                              setPreviewAs(mode);
                            }}
                            style={[
                              styles.fallbackSegmentPill,
                              active && {
                                backgroundColor: isDarkMode ? '#2C2C2E' : '#FFFFFF',
                              },
                            ]}
                          >
                            <Text
                              numberOfLines={1}
                              style={{
                                ...fonts.sansSemiBold,
                                fontSize: 13,
                                color: active ? primaryInk : mutedText,
                              }}
                            >
                              {mode === 'friend'
                                ? t.profilePreviewAsFriend
                                : t.profilePreviewAsPublic}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              ) : null}

              {/* 5. Clean Unified Stats Card (Tap any column to jump directly to its tab) */}
              <View
                style={[
                  styles.statsCard,
                  { backgroundColor: cardBg, borderColor: hairline },
                  !isDarkMode && styles.statsShadowLight,
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => switchTab('favorites')}
                  style={({ pressed }) => [styles.statCol, pressed && { opacity: 0.65 }]}
                >
                  {effective.favoritesShared ? (
                    <Text style={[styles.statValue, { color: primaryInk }]}>
                      {knownFavorites.length}
                    </Text>
                  ) : (
                    <View style={styles.statIconWrap}>
                      <AppMenuIcon
                        ios="lock.fill"
                        android="lock"
                        size={15}
                        color={mutedText}
                      />
                    </View>
                  )}
                  <Text style={[styles.statLabel, { color: mutedText }]} numberOfLines={1}>
                    {t.profileTabFavorites}
                  </Text>
                </Pressable>

                <View style={[styles.statDivider, { backgroundColor: hairline }]} />

                <Pressable
                  accessibilityRole="button"
                  onPress={() => switchTab('friends')}
                  style={({ pressed }) => [styles.statCol, pressed && { opacity: 0.65 }]}
                >
                  {effective.friendsVisible ? (
                    <Text style={[styles.statValue, { color: primaryInk }]}>
                      {effective.friendCount}
                    </Text>
                  ) : (
                    <View style={styles.statIconWrap}>
                      <AppMenuIcon
                        ios="lock.fill"
                        android="lock"
                        size={15}
                        color={mutedText}
                      />
                    </View>
                  )}
                  <Text style={[styles.statLabel, { color: mutedText }]} numberOfLines={1}>
                    {t.profileTabFriends}
                  </Text>
                </Pressable>

                {hasChurchTab ? (
                  <>
                    <View style={[styles.statDivider, { backgroundColor: hairline }]} />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => switchTab('church')}
                      style={({ pressed }) => [styles.statCol, pressed && { opacity: 0.65 }]}
                    >
                      <Text
                        style={[styles.statChurchValue, { color: primaryInk }]}
                        numberOfLines={1}
                      >
                        {churchLabel || '—'}
                      </Text>
                      <Text style={[styles.statLabel, { color: mutedText }]} numberOfLines={1}>
                        {t.profileTabChurch}
                      </Text>
                    </Pressable>
                  </>
                ) : null}
              </View>
            </View>

            {/* 6. Full-Width Editorial Underline Tab Bar (`Favorites N` · `Friends N` · `Church`) */}
            <View
              accessibilityRole="tablist"
              style={[styles.underlineTabBar, { borderBottomColor: hairline }]}
            >
              {tabItems.map((tabItem) => {
                const active = activeTab === tabItem.key;
                return (
                  <Pressable
                    key={tabItem.key}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => switchTab(tabItem.key)}
                    style={styles.underlineTabItem}
                  >
                    <View style={styles.underlineTabLabelRow}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.underlineTabText,
                          active ? fonts.sansSemiBold : fonts.sansMedium,
                          { color: active ? primaryInk : mutedText },
                        ]}
                      >
                        {tabItem.label}
                      </Text>
                      {typeof tabItem.count === 'number' && tabItem.count > 0 ? (
                        <Text
                          style={[
                            styles.underlineTabCount,
                            { color: active ? accentColor : mutedText },
                          ]}
                        >
                          {tabItem.count}
                        </Text>
                      ) : null}
                    </View>
                    <View
                      style={[
                        styles.underlineIndicator,
                        { backgroundColor: active ? accentColor : 'transparent' },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>

            {/* Optional Quiet Inline Filter (only appears for long lists > 6 items) */}
            {showInlineFilter ? (
              <View style={styles.inlineFilterWrap}>
                <View
                  style={[
                    styles.inlineFilterBox,
                    { backgroundColor: surfaceBg, borderColor: hairline },
                  ]}
                >
                  <AppMenuIcon
                    ios="magnifyingglass"
                    android="search"
                    color={mutedText}
                    size={15}
                  />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder={t.profileSearchPlaceholder}
                    placeholderTextColor={mutedText}
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                    style={[styles.inlineFilterInput, { color: primaryInk }]}
                  />
                  {searchQuery.length > 0 && !isIOS ? (
                    <Pressable
                      hitSlop={8}
                      onPress={() => setSearchQuery('')}
                      accessibilityLabel={t.churchClear}
                    >
                      <AppMenuIcon
                        ios="xmark.circle.fill"
                        android="cancel"
                        color={mutedText}
                        size={16}
                      />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* ── Tab 1: Favorites ── */}
            {activeTab === 'favorites' ? (
              <Animated.View key="tab-favorites" entering={FadeIn.duration(150)}>
                {!effective.favoritesShared ? (
                  <View style={styles.emptyWrap}>
                    <View style={[styles.emptyIconCircle, { backgroundColor: softAccentFill }]}>
                      <AppMenuIcon
                        ios={effective.friendStatus === 'friends' ? 'lock.fill' : 'bookmark'}
                        android={effective.friendStatus === 'friends' ? 'lock' : 'bookmark-border'}
                        color={accentColor}
                        size={26}
                      />
                    </View>
                    <Text style={[styles.emptyBody, { color: mutedText }]}>
                      {isSelf
                        ? t.profileFavoritesLockedHint
                        : effective.friendStatus === 'friends'
                          ? t.friendsFavoritesHidden
                          : t.memberFavoritesFriendsOnly}
                    </Text>
                    {!isSelf && effective.friendStatus === 'none' ? (
                      <Pressable
                        disabled={friendBusy}
                        accessibilityRole="button"
                        onPress={() => void handleFriendAction('request')}
                        style={({ pressed }) => [
                          styles.emptyCtaPill,
                          { backgroundColor: primaryBtnBg, opacity: pressed ? 0.85 : 1 },
                        ]}
                      >
                        <Text style={{ ...fonts.sansSemiBold, fontSize: 14, color: primaryBtnInk }}>
                          {t.friendsAdd}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : filteredFavorites.length === 0 ? (
                  <View style={styles.emptyWrap}>
                    <View style={[styles.emptyIconCircle, { backgroundColor: softAccentFill }]}>
                      <AppMenuIcon
                        ios="bookmark"
                        android="bookmark-border"
                        color={accentColor}
                        size={26}
                      />
                    </View>
                    <Text style={[styles.emptyBody, { color: mutedText }]}>
                      {normalizedQuery ? t.hymnsNoResultsFound : t.friendsFavoritesEmpty}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.listWrap}>
                    {filteredFavorites.map((hymn, idx) => (
                      <View key={hymn.id}>
                        {idx > 0 ? (
                          <View
                            style={[styles.hymnDivider, { backgroundColor: hairline }]}
                          />
                        ) : null}
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            Haptics.selectionAsync();
                            router.push(`/hymn/${encodeURIComponent(hymn.id)}` as any);
                          }}
                          style={({ pressed }) => [
                            styles.hymnRow,
                            pressed && {
                              backgroundColor: isDarkMode
                                ? 'rgba(255,255,255,0.05)'
                                : 'rgba(120,120,128,0.06)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.hymnNumber,
                              { color: mutedText, fontVariant: ['tabular-nums'] },
                            ]}
                          >
                            {hymn.number}
                          </Text>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text
                              numberOfLines={1}
                              style={[styles.hymnTitle, { color: primaryInk }]}
                            >
                              {hymn.title}
                            </Text>
                            {hymn.category ? (
                              <Text
                                numberOfLines={1}
                                style={[styles.hymnCategory, { color: mutedText }]}
                              >
                                {hymn.category}
                              </Text>
                            ) : null}
                          </View>
                          <AppMenuIcon
                            ios="chevron.right"
                            android="chevron-right"
                            color={subtleChevron}
                            size={12.5}
                            weight="semibold"
                          />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
              </Animated.View>
            ) : null}

            {/* ── Tab 2: Friends ── */}
            {activeTab === 'friends' ? (
              <Animated.View key="tab-friends" entering={FadeIn.duration(150)}>
                {isSelf && user ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      Haptics.selectionAsync();
                      router.push('/my-profile/friends' as any);
                    }}
                    style={({ pressed }) => [
                      styles.manageFriendsRow,
                      {
                        backgroundColor: surfaceBg,
                        borderColor: hairline,
                        opacity: pressed ? 0.76 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.manageFriendsIcon,
                        { backgroundColor: softAccentFill },
                      ]}
                    >
                      <AppMenuIcon
                        ios="person.badge.plus"
                        android="person-add"
                        color={accentColor}
                        size={16}
                      />
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[styles.manageFriendsText, { color: primaryInk }]}
                    >
                      {t.friendsAdd}
                    </Text>
                    {myFriendsLists.incoming.length > 0 ? (
                      <View
                        style={[
                          styles.pendingPill,
                          { backgroundColor: theme.primary },
                        ]}
                      >
                        <Text style={styles.pendingPillText}>
                          {myFriendsLists.incoming.length}
                        </Text>
                      </View>
                    ) : null}
                    <AppMenuIcon
                      ios="chevron.right"
                      android="chevron-right"
                      color={subtleChevron}
                      size={12.5}
                      weight="semibold"
                    />
                  </Pressable>
                ) : null}
                {!user ? (
                  <View style={styles.emptyWrap}>
                    <View style={[styles.emptyIconCircle, { backgroundColor: softAccentFill }]}>
                      <AppMenuIcon ios="person.2" android="group" color={accentColor} size={26} />
                    </View>
                    <Text style={[styles.emptyBody, { color: mutedText }]}>
                      {t.memberSignInForFriends}
                    </Text>
                  </View>
                ) : !effective.friendsVisible ? (
                  <View style={styles.emptyWrap}>
                    <View style={[styles.emptyIconCircle, { backgroundColor: softAccentFill }]}>
                      <AppMenuIcon ios="lock.fill" android="lock" color={accentColor} size={24} />
                    </View>
                    <Text style={[styles.emptyBody, { color: mutedText }]}>
                      {isSelf ? t.profileFriendsHiddenHint : t.memberFriendsPrivate}
                    </Text>
                  </View>
                ) : filteredFriends.length === 0 ? (
                  <View style={styles.emptyWrap}>
                    {loading ? (
                      <ActivityIndicator color={mutedText} />
                    ) : (
                      <>
                        <View style={[styles.emptyIconCircle, { backgroundColor: softAccentFill }]}>
                          <AppMenuIcon
                            ios="person.2"
                            android="group"
                            color={accentColor}
                            size={26}
                          />
                        </View>
                        <Text style={[styles.emptyBody, { color: mutedText }]}>
                          {normalizedQuery ? t.hymnsNoResultsFound : t.memberFriendsEmpty}
                        </Text>
                      </>
                    )}
                  </View>
                ) : (
                  <View style={styles.listWrap}>
                    {filteredFriends.map((person, idx) => {
                      const pRole = [
                        person.ministry
                          ? (MINISTRIES as Record<string, [string, string]>)[person.ministry]?.[
                              es ? 0 : 1
                            ]
                          : null,
                        person.choir
                          ? choirDisplayName(person.choir, es, choirsBySlug)
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      const pChurch = person.churchName
                        ? churchDisplayName(person.churchName)
                        : '';
                      const sub = [pRole, pChurch].filter(Boolean).join(' · ');
                      return (
                        <View key={person.id}>
                          {idx > 0 ? (
                            <View
                              style={[styles.memberDivider, { backgroundColor: hairline }]}
                            />
                          ) : null}
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => openOtherMember(person)}
                            style={({ pressed }) => [
                              styles.memberRow,
                              pressed && {
                                backgroundColor: isDarkMode
                                  ? 'rgba(255,255,255,0.05)'
                                  : 'rgba(120,120,128,0.06)',
                              },
                            ]}
                          >
                            <UserAvatar
                              uri={person.avatarUrl}
                              initials={person.initials}
                              size={42}
                              fontSize={14}
                              backgroundColor={avatarFallbackBg}
                              textColor="#FFFFFF"
                            />
                            <View style={{ flex: 1, gap: 2 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                                <Text
                                  numberOfLines={1}
                                  style={{
                                    ...fonts.sansSemiBold,
                                    fontSize: 15.5,
                                    color: primaryInk,
                                    flexShrink: 1,
                                  }}
                                >
                                  {person.name}
                                </Text>
                                {person.badgeVerified && person.ministry === 'obispo' ? (
                                  <AppMenuIcon
                                    ios="checkmark.seal.fill"
                                    android="verified"
                                    color={accentColor}
                                    size={14}
                                  />
                                ) : null}
                              </View>
                              {sub ? (
                                <Text
                                  numberOfLines={1}
                                  style={{
                                    ...fonts.sansRegular,
                                    fontSize: 13,
                                    color: mutedText,
                                  }}
                                >
                                  {sub}
                                </Text>
                              ) : null}
                            </View>
                            <AppMenuIcon
                              ios="chevron.right"
                              android="chevron-right"
                              color={subtleChevron}
                              size={12.5}
                              weight="semibold"
                            />
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Animated.View>
            ) : null}

            {/* ── Tab 3: Church ── */}
            {activeTab === 'church' && hasChurchTab ? (
              <Animated.View
                key="tab-church"
                entering={FadeIn.duration(150)}
                style={styles.churchTabWrap}
              >
                <View
                  style={[
                    styles.churchCard,
                    { backgroundColor: cardBg, borderColor: hairline },
                    !isDarkMode && styles.statsShadowLight,
                  ]}
                >
                  <View style={styles.churchHeaderRow}>
                    <View
                      style={[
                        styles.churchBadgeCircle,
                        { backgroundColor: softAccentFill },
                      ]}
                    >
                      <AppMenuIcon
                        ios="building.columns.fill"
                        android="account-balance"
                        color={accentColor}
                        size={19}
                      />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.churchNameText, { color: primaryInk }]}>
                          {embeddedChurch
                            ? churchDisplayName(embeddedChurch.name, embeddedChurch.city)
                            : churchLabel}
                        </Text>
                        {embeddedChurch ? (
                          <AppMenuIcon
                            ios="checkmark.seal.fill"
                            android="verified"
                            color={accentColor}
                            size={15}
                          />
                        ) : null}
                      </View>
                      {embeddedChurch ? (
                        <Text style={{ ...fonts.sansRegular, fontSize: 13.5, color: mutedText }}>
                          {`${embeddedChurch.address}, ${embeddedChurch.city}${embeddedChurch.state ? `, ${embeddedChurch.state}` : ''} ${embeddedChurch.postalCode || ''}`.trim()}
                        </Text>
                      ) : effective.location ? (
                        <Text style={{ ...fonts.sansRegular, fontSize: 13.5, color: mutedText }}>
                          {effective.location}
                        </Text>
                      ) : null}
                      {embeddedChurch?.pastorName ? (
                        <Text
                          style={{
                            ...fonts.sansMedium,
                            fontSize: 13.5,
                            color: primaryInk,
                            marginTop: 2,
                          }}
                        >
                          {servantDisplayName(embeddedChurch.pastorName)}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  {churchScheduleRows.length > 0 ? (
                    <View style={[styles.churchScheduleBox, { borderTopColor: hairline }]}>
                      <View style={styles.churchScheduleHeader}>
                        <Text style={[styles.churchScheduleEyebrow, { color: mutedText }]}>
                          {t.churchServiceTimes.toUpperCase()}
                        </Text>
                        {nextChurchService ? (
                          <View
                            style={[
                              styles.nextServiceBadge,
                              { backgroundColor: softAccentFill },
                            ]}
                          >
                            <Text
                              style={{
                                ...fonts.sansSemiBold,
                                fontSize: 11.5,
                                color: accentColor,
                              }}
                            >
                              {nextChurchService}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      {churchScheduleRows.map((row, idx) => (
                        <View
                          key={`${row.day}-${idx}`}
                          style={[
                            styles.churchScheduleRow,
                            idx > 0 && {
                              borderTopWidth: StyleSheet.hairlineWidth,
                              borderTopColor: hairline,
                            },
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                ...fonts.sansMedium,
                                fontSize: 14.5,
                                color: primaryInk,
                              }}
                            >
                              {row.day}
                            </Text>
                            {row.note ? (
                              <Text
                                style={{
                                  ...fonts.sansRegular,
                                  fontSize: 12.5,
                                  color: mutedText,
                                }}
                              >
                                {row.note}
                              </Text>
                            ) : null}
                          </View>
                          <Text
                            style={{
                              ...fonts.sansMedium,
                              fontSize: 14,
                              color: primaryInk,
                              fontVariant: ['tabular-nums'],
                            }}
                          >
                            {row.time}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>

                {effective.churchId ? (
                  <View style={styles.churchActionRow}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={handleOpenChurchOnMap}
                      style={({ pressed }) => [
                        styles.primaryPillBtn,
                        { backgroundColor: primaryBtnBg, opacity: pressed ? 0.85 : 1 },
                      ]}
                    >
                      <AppMenuIcon
                        ios="map.fill"
                        android="map"
                        color={primaryBtnInk}
                        size={15}
                      />
                      <Text style={[styles.primaryPillText, { color: primaryBtnInk }]}>
                        {t.profileOpenOnMap}
                      </Text>
                    </Pressable>
                    {embeddedChurch ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={handleOpenDirections}
                        style={({ pressed }) => [
                          styles.secondaryPillBtn,
                          {
                            backgroundColor: softFill,
                            opacity: pressed ? 0.72 : 1,
                          },
                        ]}
                      >
                        <AppMenuIcon
                          ios="arrow.triangle.turn.up.right.diamond"
                          android="directions"
                          color={primaryInk}
                          size={15}
                        />
                        <Text style={[styles.primaryPillText, { color: primaryInk }]}>
                          {t.churchDirections}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
              </Animated.View>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* ── Full-Screen Avatar Lightbox ── */}
      <Modal
        visible={avatarLightboxOpen && Boolean(effective?.avatarUrl)}
        transparent
        animationType="fade"
        onRequestClose={() => setAvatarLightboxOpen(false)}
      >
        <Pressable
          style={styles.lightboxBackdrop}
          onPress={() => setAvatarLightboxOpen(false)}
        >
          {effective?.avatarUrl ? (
            <Image
              source={{ uri: effective.avatarUrl }}
              style={styles.lightboxImage}
              resizeMode="cover"
            />
          ) : null}
          <Text style={styles.lightboxCaption}>{effective?.name}</Text>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overscrollCap: {
    position: 'absolute',
    top: -400,
    left: 0,
    right: 0,
    height: 404,
  },
  coverBanner: {
    width: '100%',
    overflow: 'hidden',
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
    paddingBottom: 8,
  },
  topCircleGlass: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  topCircleHit: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHeaderSection: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  avatarRow: {
    marginTop: -43,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  avatarRing: {
    position: 'relative',
    borderRadius: 45,
    borderWidth: 3.5,
  },
  avatarShadowLight: {
    shadowColor: '#1B1726',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 4,
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEditBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineBanner: {
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 4.5,
    borderRadius: 999,
    marginBottom: 8,
  },
  roleBadgeText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
    letterSpacing: 0.1,
  },
  displayName: {
    ...fonts.sansBold,
    fontSize: 27,
    letterSpacing: -0.6,
    lineHeight: 31,
  },
  subtitleText: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  primaryPillBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 18,
  },
  secondaryPillBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
  },
  primaryPillText: {
    ...fonts.sansSemiBold,
    fontSize: 15,
    letterSpacing: -0.15,
  },
  circleOutlineBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewControlWrap: {
    width: '100%',
    marginTop: 14,
  },
  nativeSegmentedHost: {
    width: '100%',
    height: 36,
  },
  fallbackSegmentTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    gap: 3,
  },
  fallbackSegmentPill: {
    flex: 1,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
  },
  statsShadowLight: {
    shadowColor: '#1B1726',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    gap: 2,
  },
  statValue: {
    ...fonts.sansBold,
    fontSize: 18,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  statChurchValue: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  statIconWrap: {
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    ...fonts.sansRegular,
    fontSize: 12,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  underlineTabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  underlineTabItem: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 10,
  },
  underlineTabLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingBottom: 10,
  },
  underlineTabText: {
    fontSize: 14.5,
    letterSpacing: -0.15,
  },
  underlineTabCount: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  underlineIndicator: {
    height: 2.5,
    width: '68%',
    borderRadius: 2,
  },
  inlineFilterWrap: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 4,
  },
  inlineFilterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  inlineFilterInput: {
    flex: 1,
    ...fonts.sansRegular,
    fontSize: 14.5,
    paddingVertical: 0,
  },
  listWrap: {
    paddingTop: 6,
  },
  manageFriendsRow: {
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  manageFriendsIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageFriendsText: {
    flex: 1,
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    letterSpacing: -0.15,
  },
  pendingPill: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingPillText: {
    ...fonts.sansBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  emptyWrap: {
    paddingVertical: 48,
    paddingHorizontal: 32,
    alignItems: 'center',
    gap: 12,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.25,
    textAlign: 'center',
  },
  emptyBody: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
  },
  emptyCtaPill: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 4,
  },
  hymnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 13,
  },
  hymnNumber: {
    ...fonts.sansMedium,
    fontSize: 15,
    width: 34,
    textAlign: 'right',
  },
  hymnTitle: {
    ...fonts.sansMedium,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  hymnCategory: {
    ...fonts.sansRegular,
    fontSize: 12.5,
  },
  hymnDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 66,
    marginRight: 20,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  memberDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 74,
    marginRight: 20,
  },
  churchTabWrap: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 14,
  },
  churchCard: {
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 14,
  },
  churchHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  churchBadgeCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  churchNameText: {
    ...fonts.bold,
    fontSize: 19,
  },
  churchScheduleBox: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    gap: 4,
  },
  churchScheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  churchScheduleEyebrow: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    letterSpacing: 0.7,
  },
  nextServiceBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  churchScheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 12,
  },
  churchActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  lightboxImage: {
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  lightboxCaption: {
    ...fonts.sansSemiBold,
    fontSize: 18,
    color: '#FFFFFF',
  },
});
