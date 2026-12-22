/**
 * FriendsScreen — Ultra-clean, Instagram-inspired Friends & Church Members list.
 *
 * - Full-width underline tabs (`N Amistades` | `N Mi iglesia`) — zero segmented pill clutter
 * - Single pill search bar filtering both Friends and Church Members live
 * - Pinned compact `Solicitudes de amistad` row (only when pending requests exist)
 * - Flat edge-to-edge rows (46px avatar · name & subtle subtitle · compact action pill + ×)
 * - Top-right `+👤` button in parent header triggers native Invite Link / QR Code sheet
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Haptics from '../../utils/haptics';
import { useTheme } from '../../theme/ThemeContext';
import { fonts } from '../../theme/theme';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { MINISTRIES, choirDisplayName } from '../../data/communityRules';
import { useApprovedChoirs } from '../../utils/choirsStore';
import { communityError } from '../../utils/communityApi';
import { churchDisplayName } from '../../utils/churchName';
import { profileShareUrl } from '../../utils/deepLinks';
import { type FriendProfile, type FriendStatus } from '../../utils/friends';
import { useFriends } from '../../utils/friendsStore';
import { seedMemberPreview } from '../../utils/memberProfileCache';
import { showSuccessToast } from '../../utils/toast';
import AppMenuIcon from '../AppMenuIcon';
import MyProfileQrModal from '../MyProfileQrModal';
import UserAvatar from '../UserAvatar';

export interface FriendsScreenProps {
  /** Incremented by parent header `+👤` button to open the Invite / QR action menu. */
  inviteTrigger?: number;
  onOpenChurchesMap: () => void;
  onOpenHymn?: (hymnId: string) => void;
  onOpenMember: (memberId: string) => void;
}

type Table = Record<string, [string, string]>;
type FriendsTab = 'friends' | 'church';

function normalizeFold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function FriendsScreen({
  inviteTrigger = 0,
  onOpenChurchesMap,
  onOpenMember,
}: FriendsScreenProps) {
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const { user, refreshUser } = useAuth();
  const { currentHymnId, showFullPlayer } = useNowPlaying();
  const { bySlug: choirsBySlug } = useApprovedChoirs();
  const es = language !== 'en';
  const isIOS = Platform.OS === 'ios';
  const hasMiniPlayer = Boolean(currentHymnId) && !showFullPlayer;

  const {
    lists,
    suggestions,
    loading,
    refresh,
    refreshSuggestions,
    request: requestFriend,
    accept: acceptFriend,
    remove: removeFriend,
  } = useFriends();

  const [activeTab, setActiveTab] = useState<FriendsTab>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [requestsExpanded, setRequestsExpanded] = useState(true);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actingUserId, setActingUserId] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
    void refreshSuggestions();
  }, [refresh, refreshSuggestions, user?.churchId, user?.churchName]);

  useEffect(() => {
    if (user && !user.churchId && suggestions.churchId) {
      void refreshUser().catch(() => {});
    }
  }, [refreshUser, suggestions.churchId, user]);

  const friendsList = useMemo(() => (Array.isArray(lists?.friends) ? lists.friends : []), [lists?.friends]);
  const incomingList = useMemo(() => (Array.isArray(lists?.incoming) ? lists.incoming : []), [lists?.incoming]);
  const outgoingList = useMemo(() => (Array.isArray(lists?.outgoing) ? lists.outgoing : []), [lists?.outgoing]);

  useEffect(() => {
    for (const friend of friendsList) {
      seedMemberPreview({
        id: friend.id,
        name: friend.name,
        initials: friend.initials,
        avatarUrl: friend.avatarUrl ?? null,
        ministry: friend.ministry,
        choir: friend.choir,
        badgeVerified: friend.badgeVerified,
        memberSince: friend.memberSince,
        churchId: friend.churchId,
        churchName: friend.churchName,
        location: friend.location,
        friendStatus: 'friends',
      });
    }
  }, [friendsList]);

  const handleShareInviteLink = useCallback(async () => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const url = profileShareUrl(user.id);
    try {
      await Share.share(
        isIOS
          ? { message: `${t.friendsInviteShareMessage}${url}`, url }
          : { message: `${t.friendsInviteShareMessage}${url}` },
      );
    } catch {
      // User dismissed share sheet
    }
  }, [isIOS, t.friendsInviteShareMessage, user]);

  // Triggered when tapping the top-right `+👤` button in the navigation header
  useEffect(() => {
    if (!inviteTrigger || !user) return;
    Alert.alert(t.friendsAdd, undefined, [
      {
        text: t.friendsInviteShare,
        onPress: () => void handleShareInviteLink(),
      },
      {
        text: t.friendsInviteQr,
        onPress: () => setQrModalOpen(true),
      },
      { text: t.cancel, style: 'cancel' },
    ]);
  }, [
    handleShareInviteLink,
    inviteTrigger,
    t.cancel,
    t.friendsAdd,
    t.friendsInviteQr,
    t.friendsInviteShare,
    user,
  ]);

  const roleLine = useCallback(
    (person: FriendProfile) =>
      [
        person.ministry ? (MINISTRIES as Table)[person.ministry]?.[es ? 0 : 1] : null,
        person.choir ? choirDisplayName(person.choir, es, choirsBySlug) : null,
      ]
        .filter(Boolean)
        .join(' · '),
    [choirsBySlug, es],
  );

  const openMemberPage = useCallback(
    (person: FriendProfile, status: FriendStatus) => {
      Haptics.selectionAsync().catch(() => {});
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
        friendStatus: status,
      });
      onOpenMember(person.id);
    },
    [onOpenMember],
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([refresh(), refreshSuggestions()]);
    } finally {
      setRefreshing(false);
    }
  }, [refresh, refreshSuggestions]);

  const handleAcceptRequest = useCallback(
    (person: FriendProfile) => {
      if (actingUserId) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setActingUserId(person.id);
      acceptFriend(person.id)
        .then(() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        })
        .catch((e: unknown) => Alert.alert(t.churchError, communityError(e, es)))
        .finally(() => setActingUserId(null));
    },
    [acceptFriend, actingUserId, es, t.churchError],
  );

  const handleDeclineOrCancel = useCallback(
    (person: FriendProfile) => {
      if (actingUserId) return;
      Haptics.selectionAsync().catch(() => {});
      setActingUserId(person.id);
      removeFriend(person.id)
        .catch((e: unknown) => Alert.alert(t.churchError, communityError(e, es)))
        .finally(() => setActingUserId(null));
    },
    [actingUserId, es, removeFriend, t.churchError],
  );

  const handleConfirmRemoveFriend = useCallback(
    (person: FriendProfile) => {
      if (actingUserId) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      Alert.alert(t.friendsRemoveTitle, person.name, [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.friendsRemove,
          style: 'destructive',
          onPress: () => {
            setActingUserId(person.id);
            removeFriend(person.id)
              .catch((e: unknown) => Alert.alert(t.churchError, communityError(e, es)))
              .finally(() => setActingUserId(null));
          },
        },
      ]);
    },
    [
      actingUserId,
      es,
      removeFriend,
      t.cancel,
      t.churchError,
      t.friendsRemove,
      t.friendsRemoveTitle,
    ],
  );

  const handleSendFriendRequest = useCallback(
    (person: FriendProfile) => {
      if (actingUserId) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setActingUserId(person.id);
      requestFriend(person.id)
        .then(() => {
          showSuccessToast(t.friendsRequestSent);
        })
        .catch((e: unknown) => Alert.alert(t.churchError, communityError(e, es)))
        .finally(() => setActingUserId(null));
    },
    [actingUserId, es, requestFriend, t.churchError, t.friendsRequestSent],
  );

  const hasLinkedChurch = Boolean(user?.churchId) || suggestions.hasChurch;
  const myChurchLabel = churchDisplayName(
    suggestions.churchName || user?.churchName || '',
  );
  const directoryMatchesChurch = !user?.churchId || user.churchId === suggestions.churchId;
  const churchMembers = useMemo(
    () =>
      directoryMatchesChurch && Array.isArray(suggestions?.churchMembers)
        ? suggestions.churchMembers.filter(
            (person) => person.id !== user?.id && person.friendStatus !== 'self',
          )
        : [],
    [directoryMatchesChurch, suggestions?.churchMembers, user?.id],
  );
  const nextOffset = directoryMatchesChurch ? suggestions?.churchMembersNextOffset ?? null : null;

  const q = useMemo(() => normalizeFold(searchQuery), [searchQuery]);

  const matchesQuery = useCallback(
    (person: FriendProfile) => {
      if (!q) return true;
      const church = person.churchName ? churchDisplayName(person.churchName) : '';
      return normalizeFold(`${person.name || ''} ${roleLine(person)} ${church}`).includes(q);
    },
    [q, roleLine],
  );

  const filteredFriends = useMemo(
    () => friendsList.filter(matchesQuery),
    [friendsList, matchesQuery],
  );
  const filteredIncoming = useMemo(
    () => incomingList.filter(matchesQuery),
    [incomingList, matchesQuery],
  );
  const filteredOutgoing = useMemo(
    () => outgoingList.filter(matchesQuery),
    [outgoingList, matchesQuery],
  );
  const filteredChurchMembers = useMemo(
    () => churchMembers.filter(matchesQuery),
    [churchMembers, matchesQuery],
  );

  if (!user) return null;

  // Calm pure-canvas tokens matching MemberProfileScreen
  const bg = isDarkMode ? '#000000' : '#FFFFFF';
  const primaryInk = isDarkMode ? '#FFFFFF' : '#141210';
  const mutedText = isDarkMode ? 'rgba(235,235,245,0.58)' : '#6C6660';
  const subtleIcon = isDarkMode ? 'rgba(235,235,245,0.44)' : 'rgba(60,60,67,0.42)';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.11)' : 'rgba(28,24,20,0.09)';
  const searchBg = isDarkMode ? '#1C1C1E' : '#F2F2F7';
  const softBtnBg = isDarkMode ? '#242426' : '#F1ECE6';
  const softAccentFill = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(110,22,25,0.08)';
  const accentColor = isDarkMode ? '#FFFFFF' : theme.primary;
  const prominentBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const prominentInk = isDarkMode ? '#111111' : '#FFFFFF';
  const avatarBg = isDarkMode ? '#2C2C2E' : '#6E1619';
  const pressedRowBg = isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(120,120,128,0.06)';
  const bottomPad = Math.max(insets.bottom, 24) + (hasMiniPlayer ? 88 : 20);

  const friendsTabLabel =
    friendsList.length > 0
      ? `${friendsList.length} ${t.friendsTabMine}`
      : t.friendsTabMine;
  const churchTabLabel =
    churchMembers.length > 0
      ? `${churchMembers.length} ${t.friendsTabChurch}`
      : t.friendsTabChurch;

  const incomingPreviewSub =
    incomingList.length === 1
      ? incomingList[0].name || ''
      : incomingList.length > 1
        ? t.friendsRequestsPlusOthers
            .replace('{name}', incomingList[0].name || '')
            .replace('{n}', String(incomingList.length - 1))
        : '';

  const renderPersonRow = (
    person: FriendProfile,
    status: FriendStatus,
    mode: 'friends' | 'church' | 'incoming' | 'outgoing',
  ) => {
    const church = person.churchName ? churchDisplayName(person.churchName) : '';
    const role = roleLine(person);
    const subtitle = mode === 'church' ? role : church || role;
    const isActing = actingUserId === person.id;

    return (
      <View key={`${mode}-${person.id}`} style={styles.personRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => openMemberPage(person, status)}
          style={({ pressed }) => [styles.personTapArea, pressed && { opacity: 0.72 }]}
        >
          <UserAvatar
            uri={person.avatarUrl}
            initials={person.initials || '—'}
            size={46}
            fontSize={16}
            backgroundColor={avatarBg}
            textColor="#FFFFFF"
          />

          <View style={styles.personMeta}>
            <View style={styles.personNameRow}>
              <Text numberOfLines={1} style={[styles.personName, { color: primaryInk }]}>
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
            {subtitle ? (
              <Text numberOfLines={1} style={[styles.personSub, { color: mutedText }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </Pressable>

        {/* Right-side compact Instagram-style controls */}
        <View style={styles.rowActions}>
          {mode === 'friends' ? (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => openMemberPage(person, 'friends')}
                style={({ pressed }) => [
                  styles.secondaryActionPill,
                  { backgroundColor: softBtnBg, opacity: pressed ? 0.72 : 1 },
                ]}
              >
                <Text style={[styles.actionPillText, { color: primaryInk }]}>
                  {t.friendsViewProfile}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.friendsRemove}
                hitSlop={8}
                disabled={Boolean(actingUserId)}
                onPress={() => handleConfirmRemoveFriend(person)}
                style={({ pressed }) => [
                  styles.dismissBtn,
                  pressed && { opacity: 0.55 },
                ]}
              >
                {isActing ? (
                  <ActivityIndicator size="small" color={mutedText} />
                ) : (
                  <AppMenuIcon
                    ios="xmark"
                    android="close"
                    color={subtleIcon}
                    size={14}
                    weight="semibold"
                  />
                )}
              </Pressable>
            </>
          ) : mode === 'incoming' ? (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={Boolean(actingUserId)}
                onPress={() => handleAcceptRequest(person)}
                style={({ pressed }) => [
                  styles.primaryActionPill,
                  { backgroundColor: prominentBg, opacity: pressed ? 0.82 : 1 },
                ]}
              >
                {isActing ? (
                  <ActivityIndicator size="small" color={prominentInk} />
                ) : (
                  <Text style={[styles.actionPillText, { color: prominentInk }]}>
                    {t.friendsAccept}
                  </Text>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.friendsDecline}
                hitSlop={8}
                disabled={Boolean(actingUserId)}
                onPress={() => handleDeclineOrCancel(person)}
                style={({ pressed }) => [styles.dismissBtn, pressed && { opacity: 0.55 }]}
              >
                <AppMenuIcon
                  ios="xmark"
                  android="close"
                  color={subtleIcon}
                  size={14}
                  weight="semibold"
                />
              </Pressable>
            </>
          ) : mode === 'outgoing' ? (
            <>
              <View style={[styles.secondaryActionPill, { backgroundColor: softBtnBg }]}>
                <Text style={[styles.actionPillText, { color: mutedText }]}>
                  {t.churchMembersBadgePending}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.friendsCancelRequest}
                hitSlop={8}
                disabled={Boolean(actingUserId)}
                onPress={() => handleDeclineOrCancel(person)}
                style={({ pressed }) => [styles.dismissBtn, pressed && { opacity: 0.55 }]}
              >
                {isActing ? (
                  <ActivityIndicator size="small" color={mutedText} />
                ) : (
                  <AppMenuIcon
                    ios="xmark"
                    android="close"
                    color={subtleIcon}
                    size={14}
                    weight="semibold"
                  />
                )}
              </Pressable>
            </>
          ) : status === 'none' ? (
            <Pressable
              accessibilityRole="button"
              disabled={Boolean(actingUserId)}
              onPress={() => handleSendFriendRequest(person)}
              style={({ pressed }) => [
                styles.primaryActionPill,
                { backgroundColor: prominentBg, opacity: pressed ? 0.82 : 1 },
              ]}
            >
              {isActing ? (
                <ActivityIndicator size="small" color={prominentInk} />
              ) : (
                <Text style={[styles.actionPillText, { color: prominentInk }]}>
                  {t.friendsAdd}
                </Text>
              )}
            </Pressable>
          ) : status === 'incoming' ? (
            <Pressable
              accessibilityRole="button"
              disabled={Boolean(actingUserId)}
              onPress={() => handleAcceptRequest(person)}
              style={({ pressed }) => [
                styles.primaryActionPill,
                { backgroundColor: prominentBg, opacity: pressed ? 0.82 : 1 },
              ]}
            >
              {isActing ? (
                <ActivityIndicator size="small" color={prominentInk} />
              ) : (
                <Text style={[styles.actionPillText, { color: prominentInk }]}>
                  {t.friendsAccept}
                </Text>
              )}
            </Pressable>
          ) : status === 'friends' ? (
            <View style={[styles.secondaryActionPill, { backgroundColor: softBtnBg }]}>
              <Text style={[styles.actionPillText, { color: primaryInk }]}>
                {t.churchMembersBadgeFriend}
              </Text>
            </View>
          ) : status === 'outgoing' ? (
            <View style={[styles.secondaryActionPill, { backgroundColor: softBtnBg }]}>
              <Text style={[styles.actionPillText, { color: mutedText }]}>
                {t.churchMembersBadgePending}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <ScrollView
        contentInsetAdjustmentBehavior={isIOS ? 'automatic' : undefined}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={mutedText}
          />
        }
        contentContainerStyle={{ flexGrow: 1, paddingBottom: bottomPad }}
      >
        {/* ── 1. Clean Full-Width Underline Tabs (Instagram Style) ── */}
        <View
          accessibilityRole="tablist"
          style={[styles.tabBar, { borderBottomColor: hairline }]}
        >
          {(
            [
              { key: 'friends', label: friendsTabLabel },
              { key: 'church', label: churchTabLabel },
            ] as const
          ).map((item) => {
            const active = activeTab === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  if (active) return;
                  Haptics.selectionAsync().catch(() => {});
                  setActiveTab(item.key);
                }}
                style={styles.tabItem}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    active ? fonts.sansSemiBold : fonts.sansMedium,
                    { color: active ? primaryInk : mutedText },
                  ]}
                >
                  {item.label}
                </Text>
                <View
                  style={[
                    styles.tabIndicator,
                    { backgroundColor: active ? accentColor : 'transparent' },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>

        {/* ── 2. Single Clean Pill Search Bar ── */}
        <View style={styles.searchWrap}>
          <View style={[styles.searchPill, { backgroundColor: searchBg }]}>
            <AppMenuIcon
              ios="magnifyingglass"
              android="search"
              color={mutedText}
              size={15}
            />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t.friendsSearchPlaceholder}
              placeholderTextColor={mutedText}
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="while-editing"
              style={[styles.searchInput, { color: primaryInk }]}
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

        {/* ── 3. Tab Content ── */}
        {activeTab === 'friends' ? (
          <Animated.View key="friends-list" entering={FadeIn.duration(140)}>
            {/* Pinned Instagram-Style Incoming Friend Requests Row */}
            {incomingList.length > 0 && !q ? (
              <View style={[styles.requestsWrap, { borderBottomColor: hairline }]}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setRequestsExpanded((v) => !v);
                  }}
                  style={({ pressed }) => [
                    styles.requestsHeaderRow,
                    pressed && { backgroundColor: pressedRowBg },
                  ]}
                >
                  <UserAvatar
                    uri={incomingList[0].avatarUrl}
                    initials={incomingList[0].initials || '—'}
                    size={44}
                    fontSize={15}
                    backgroundColor={avatarBg}
                    textColor="#FFFFFF"
                  />
                  <View style={styles.personMeta}>
                    <Text numberOfLines={1} style={[styles.personName, { color: primaryInk }]}>
                      {t.friendsRequestsRowTitle}
                    </Text>
                    <Text numberOfLines={1} style={[styles.personSub, { color: mutedText }]}>
                      {incomingPreviewSub}
                    </Text>
                  </View>
                  <View style={styles.requestsDot} />
                  <AppMenuIcon
                    ios={requestsExpanded ? 'chevron.down' : 'chevron.right'}
                    android={requestsExpanded ? 'expand-more' : 'chevron-right'}
                    color={subtleIcon}
                    size={13}
                    weight="semibold"
                  />
                </Pressable>

                {requestsExpanded ? (
                  <View style={styles.requestsList}>
                    {filteredIncoming.map((person) =>
                      renderPersonRow(person, 'incoming', 'incoming'),
                    )}
                  </View>
                ) : null}
              </View>
            ) : filteredIncoming.length > 0 ? (
              <View style={styles.requestsList}>
                {filteredIncoming.map((person) =>
                  renderPersonRow(person, 'incoming', 'incoming'),
                )}
              </View>
            ) : null}

            {/* Friends Rows */}
            {filteredFriends.length > 0 ? (
              <View style={styles.listSection}>
                {filteredFriends.map((person) =>
                  renderPersonRow(person, 'friends', 'friends'),
                )}
              </View>
            ) : incomingList.length === 0 && outgoingList.length === 0 ? (
              <View style={styles.emptyWrap}>
                {loading ? (
                  <ActivityIndicator color={mutedText} />
                ) : (
                  <>
                    <View style={[styles.emptyCircle, { backgroundColor: softAccentFill }]}>
                      <AppMenuIcon
                        ios="person.2"
                        android="group"
                        color={accentColor}
                        size={26}
                      />
                    </View>
                    <Text style={[styles.emptyTitle, { color: primaryInk }]}>
                      {q ? t.hymnsNoResultsFound : t.friendsEmptyTitle}
                    </Text>
                    {!q ? (
                      <>
                        <Text style={[styles.emptySub, { color: mutedText }]}>
                          {t.friendsEmptyActionHint}
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void handleShareInviteLink()}
                          style={({ pressed }) => [
                            styles.emptyCta,
                            { backgroundColor: prominentBg, opacity: pressed ? 0.84 : 1 },
                          ]}
                        >
                          <Text style={[styles.emptyCtaText, { color: prominentInk }]}>
                            {t.friendsInviteShare}
                          </Text>
                        </Pressable>
                      </>
                    ) : null}
                  </>
                )}
              </View>
            ) : q && filteredIncoming.length === 0 && filteredOutgoing.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={[styles.emptySub, { color: mutedText }]}>
                  {t.hymnsNoResultsFound}
                </Text>
              </View>
            ) : null}

            {/* Outgoing Requests (Quiet footer list if any) */}
            {filteredOutgoing.length > 0 ? (
              <View style={[styles.subGroupWrap, { borderTopColor: hairline }]}>
                <Text style={[styles.subGroupLabel, { color: mutedText }]}>
                  {t.friendsSent}
                </Text>
                {filteredOutgoing.map((person) =>
                  renderPersonRow(person, 'outgoing', 'outgoing'),
                )}
              </View>
            ) : null}
          </Animated.View>
        ) : (
          <Animated.View key="church-list" entering={FadeIn.duration(140)}>
            {!hasLinkedChurch ? (
              <View style={styles.emptyWrap}>
                <View style={[styles.emptyCircle, { backgroundColor: softAccentFill }]}>
                  <AppMenuIcon
                    ios="building.columns"
                    android="account-balance"
                    color={accentColor}
                    size={26}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: primaryInk }]}>
                  {t.friendsNoChurchTitle}
                </Text>
                <Text style={[styles.emptySub, { color: mutedText }]}>
                  {t.friendsNoChurchBody}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onOpenChurchesMap();
                  }}
                  style={({ pressed }) => [
                    styles.emptyCta,
                    { backgroundColor: prominentBg, opacity: pressed ? 0.84 : 1 },
                  ]}
                >
                  <Text style={[styles.emptyCtaText, { color: prominentInk }]}>
                    {t.friendsChooseChurchCta}
                  </Text>
                </Pressable>
              </View>
            ) : filteredChurchMembers.length === 0 ? (
              <View style={styles.emptyWrap}>
                <View style={[styles.emptyCircle, { backgroundColor: softAccentFill }]}>
                  <AppMenuIcon
                    ios="building.columns"
                    android="account-balance"
                    color={accentColor}
                    size={26}
                  />
                </View>
                <Text style={[styles.emptySub, { color: mutedText }]}>
                  {q
                    ? t.friendsSearchChurchEmpty
                    : t.friendsChurchMembersEmpty.replace(
                        '{church}',
                        myChurchLabel || t.friendsFromMyChurch.toLowerCase(),
                      )}
                </Text>
              </View>
            ) : (
              <View style={styles.listSection}>
                {filteredChurchMembers.map((person) =>
                  renderPersonRow(person, person.friendStatus, 'church'),
                )}
                {nextOffset !== null && !q ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void refreshSuggestions(nextOffset)}
                    style={({ pressed }) => [
                      styles.loadMoreBtn,
                      pressed && { opacity: 0.65 },
                    ]}
                  >
                    <Text style={[styles.loadMoreText, { color: accentColor }]}>
                      {t.churchMembersLoadMore}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}
          </Animated.View>
        )}
      </ScrollView>

      {/* ── Scannable Sacred Ink Profile QR Sheet ── */}
      <MyProfileQrModal visible={qrModalOpen} onClose={() => setQrModalOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 11,
  },
  tabLabel: {
    fontSize: 14.5,
    letterSpacing: -0.15,
    paddingBottom: 10,
    fontVariant: ['tabular-nums'],
  },
  tabIndicator: {
    height: 2,
    width: '100%',
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  searchInput: {
    flex: 1,
    ...fonts.sansRegular,
    fontSize: 15,
    paddingVertical: 0,
  },
  requestsWrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 6,
    marginBottom: 4,
  },
  requestsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  requestsDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D64545',
  },
  requestsList: {
    paddingTop: 2,
  },
  listSection: {
    paddingTop: 2,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  personTapArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  personMeta: {
    flex: 1,
    gap: 1.5,
  },
  personNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  personName: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
    letterSpacing: -0.15,
    flexShrink: 1,
  },
  personSub: {
    ...fonts.sansRegular,
    fontSize: 13.5,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  primaryActionPill: {
    height: 32,
    minWidth: 74,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionPill: {
    height: 32,
    minWidth: 64,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPillText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  dismissBtn: {
    width: 28,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subGroupWrap: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  subGroupLabel: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
    letterSpacing: 0.3,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  emptyWrap: {
    paddingVertical: 56,
    paddingHorizontal: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyCircle: {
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
  emptySub: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: 6,
    height: 40,
    paddingHorizontal: 22,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
  },
  loadMoreBtn: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  loadMoreText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
  },
});
