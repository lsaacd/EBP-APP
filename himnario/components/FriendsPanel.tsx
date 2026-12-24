/**
 * FriendsPanel — Cross-platform (Android / fallback) friendships hub matching
 * `FriendsScreen.ios.tsx`:
 * - Clean 2-tab segmented control (`Mis amistades` | `Mi iglesia`)
 * - Quick-Add bar (`Invitar enlace` + scannable `MyProfileQrModal`)
 * - Inline incoming requests pinned at the top of `Mis amistades`
 * - Live congregation search inside `Mi iglesia` & simplified privacy switches
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { fonts } from '../theme/theme';
import { choirDisplayName, ministryDisplayName } from '../data/communityRules';
import { useApprovedChoirs } from '../utils/choirsStore';
import { useApprovedMinistries } from '../utils/ministriesStore';
import * as Haptics from '../utils/haptics';
import { communityError } from '../utils/communityApi';
import { churchDisplayName } from '../utils/churchName';
import { profileShareUrl } from '../utils/deepLinks';
import {
  type FriendProfile,
  type FriendStatus,
} from '../utils/friends';
import { useFriends } from '../utils/friendsStore';
import { seedMemberPreview } from '../utils/memberProfileCache';
import AppMenuIcon from './AppMenuIcon';
import LiquidGlassSegmented from './LiquidGlassSegmented';
import FriendButton from './FriendButton';
import MyProfileQrModal from './MyProfileQrModal';
import UserAvatar from './UserAvatar';

type Table = Record<string, [string, string]>;
type FriendsTab = 'friends' | 'church';

function normalizeFold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function FriendsPanel({
  onOpenChurchesMap,
  onOpenMember,
}: {
  onOpenHymn?: (hymnId: string) => void;
  onOpenChurchesMap?: () => void;
  onOpenMember?: (memberId: string) => void;
}) {
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const { user, updateProfile, refreshUser } = useAuth();
  const es = language !== 'en';

  const {
    lists,
    suggestions,
    loading,
    refresh,
    refreshSuggestions,
    accept: acceptFriend,
    remove: declineFriend,
  } = useFriends();

  const [activeTab, setActiveTab] = useState<FriendsTab>('friends');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [churchQuery, setChurchQuery] = useState('');
  const [actingRequestId, setActingRequestId] = useState<string | null>(null);
  const [savingSwitch, setSavingSwitch] = useState<string | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    void refresh();
    void refreshSuggestions();
  }, [refresh, refreshSuggestions, user?.churchId, user?.churchName]);

  useEffect(() => {
    if (user && !user.churchId && suggestions.churchId) {
      void refreshUser().catch(() => {});
    }
  }, [refreshUser, suggestions.churchId, user]);

  useEffect(() => {
    for (const friend of lists.friends) {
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
  }, [lists.friends]);

  const switchTab = useCallback((next: FriendsTab) => {
    Haptics.selectionAsync();
    setActiveTab(next);
  }, []);

  const handleShareInviteLink = useCallback(async () => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const url = profileShareUrl(user.id);
    try {
      await Share.share({
        message: `${t.friendsInviteShareMessage}${url}`,
        url,
      });
    } catch {
      // User dismissed share sheet
    }
  }, [t.friendsInviteShareMessage, user]);

  const cardBg = isDarkMode ? '#1C1C1E' : '#FFFFFF';
  const cardBorder = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(60,60,67,0.08)';
  const mutedText = isDarkMode ? 'rgba(235,235,245,0.60)' : theme.onSurfaceVariant;
  const divider = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.12)';

  const { bySlug: choirsBySlug } = useApprovedChoirs();
  const { bySlug: ministriesBySlug } = useApprovedMinistries();
  const roleLine = useCallback(
    (person: FriendProfile) =>
      [
        person.ministry ? ministryDisplayName(person.ministry, es, ministriesBySlug) : null,
        person.choir ? choirDisplayName(person.choir, es, choirsBySlug) : null,
      ]
        .filter(Boolean)
        .join(' · '),
    [choirsBySlug, es, ministriesBySlug],
  );

  const openMemberPage = (person: FriendProfile, status: FriendStatus) => {
    Haptics.selectionAsync();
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
    onOpenMember?.(person.id);
  };

  const handleAcceptRequest = (person: FriendProfile) => {
    if (actingRequestId) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActingRequestId(person.id);
    acceptFriend(person.id)
      .then(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      })
      .catch((e: unknown) => Alert.alert(t.churchError, communityError(e, es)))
      .finally(() => setActingRequestId(null));
  };

  const handleDeclineRequest = (person: FriendProfile) => {
    if (actingRequestId) return;
    Haptics.selectionAsync();
    setActingRequestId(person.id);
    declineFriend(person.id)
      .catch((e: unknown) => Alert.alert(t.churchError, communityError(e, es)))
      .finally(() => setActingRequestId(null));
  };

  const renderPeopleSection = (title: string, people: FriendProfile[], status: FriendStatus) => {
    if (people.length === 0) return null;
    return (
      <View style={{ gap: 8 }}>
        <Text style={[styles.sectionHeader, { color: mutedText }]}>
          {`${title} (${people.length})`}
        </Text>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          {people.map((person, index) => {
            const role = roleLine(person);
            const church = person.churchName ? churchDisplayName(person.churchName) : '';
            const subtitle = [role, church].filter(Boolean).join(' · ');
            const isActing = actingRequestId === person.id;
            return (
              <View key={person.id}>
                {index > 0 && <View style={[styles.divider, { backgroundColor: divider }]} />}
                <View style={styles.rowContainer}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => openMemberPage(person, status)}
                    style={({ pressed }) => [
                      styles.rowMainHit,
                      pressed && {
                        backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : theme.primary + '0D',
                      },
                    ]}
                  >
                    <UserAvatar
                      uri={person.avatarUrl}
                      initials={person.initials}
                      size={40}
                      fontSize={14}
                      backgroundColor={isDarkMode ? '#F3EEE8' : theme.primary}
                      textColor={isDarkMode ? '#1A1A1A' : '#FFFFFF'}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Text
                          numberOfLines={1}
                          style={{
                            ...fonts.sansSemiBold,
                            fontSize: 15.5,
                            color: theme.onSurface,
                            flexShrink: 1,
                          }}
                        >
                          {person.name}
                        </Text>
                        {person.badgeVerified && person.ministry === 'obispo' ? (
                          <AppMenuIcon
                            ios="checkmark.seal.fill"
                            android="verified"
                            color={theme.primary}
                            size={14}
                          />
                        ) : null}
                      </View>
                      {subtitle ? (
                        <Text
                          numberOfLines={1}
                          style={{ ...fonts.sansRegular, fontSize: 12.5, color: mutedText }}
                        >
                          {subtitle}
                        </Text>
                      ) : null}
                    </View>
                    {status !== 'incoming' && status !== 'none' ? (
                      <AppMenuIcon
                        ios="chevron.right"
                        android="chevron-right"
                        color={mutedText}
                        size={13}
                        weight="semibold"
                      />
                    ) : null}
                  </Pressable>

                  {status === 'incoming' ? (
                    <View style={styles.inlineActions}>
                      <Pressable
                        disabled={Boolean(actingRequestId)}
                        accessibilityRole="button"
                        onPress={() => handleAcceptRequest(person)}
                        style={({ pressed }) => [
                          styles.acceptPill,
                          {
                            backgroundColor: isDarkMode ? '#FFFFFF' : theme.primary,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                      >
                        {isActing ? (
                          <ActivityIndicator size="small" color={isDarkMode ? '#000000' : '#FFFFFF'} />
                        ) : (
                          <Text
                            style={{
                              ...fonts.sansSemiBold,
                              fontSize: 13,
                              color: isDarkMode ? '#000000' : '#FFFFFF',
                            }}
                          >
                            {t.friendsAccept}
                          </Text>
                        )}
                      </Pressable>
                      <Pressable
                        disabled={Boolean(actingRequestId)}
                        accessibilityRole="button"
                        accessibilityLabel={t.friendsDecline}
                        onPress={() => handleDeclineRequest(person)}
                        style={({ pressed }) => [
                          styles.declineCircle,
                          {
                            backgroundColor: isDarkMode
                              ? 'rgba(255,255,255,0.10)'
                              : 'rgba(60,60,67,0.08)',
                            opacity: pressed ? 0.72 : 1,
                          },
                        ]}
                      >
                        <AppMenuIcon ios="xmark" android="close" color={mutedText} size={13} weight="bold" />
                      </Pressable>
                    </View>
                  ) : null}

                  {status === 'none' ? (
                    <View style={{ paddingRight: 12 }}>
                      <FriendButton
                        userId={person.id}
                        name={person.name}
                        status="none"
                        compact
                        onStatusChange={() => void refreshSuggestions()}
                      />
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const handleSavePrivacySwitch = (
    key: 'shareFavoritesWithFriends' | 'showFriendsList' | 'churchVisibility',
    value: boolean,
  ) => {
    if (savingSwitch) return;
    Haptics.selectionAsync();
    setSavingSwitch(key);
    const payload =
      key === 'churchVisibility'
        ? {
            showChurchLocation: value,
            suggestToChurchMembers: value,
            directoryVisibleToAll: value,
          }
        : { [key]: value };
    updateProfile(payload)
      .then(() => {
        if (key === 'churchVisibility') void refreshSuggestions();
      })
      .catch((e: unknown) => Alert.alert(t.churchError, communityError(e, es)))
      .finally(() => setSavingSwitch(null));
  };

  const switchRow = (
    key: 'shareFavoritesWithFriends' | 'showFriendsList' | 'churchVisibility',
    title: string,
    sub: string,
    value: boolean,
  ) => (
    <View style={styles.switchRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ ...fonts.sansMedium, fontSize: 15, color: theme.onSurface }}>{title}</Text>
        <Text style={{ ...fonts.sansRegular, fontSize: 12.5, lineHeight: 17, color: mutedText }}>
          {sub}
        </Text>
      </View>
      <Switch
        value={value}
        disabled={savingSwitch !== null}
        onValueChange={(next) => handleSavePrivacySwitch(key, next)}
        trackColor={{
          false: isDarkMode ? 'rgba(255,255,255,0.16)' : theme.outlineVariant,
          true: isDarkMode ? theme.surfaceVariants.containerHighest : theme.primary,
        }}
        thumbColor="#ffffff"
      />
    </View>
  );

  const hasLinkedChurch = Boolean(user?.churchId) || suggestions.hasChurch;
  const myChurchLabel = churchDisplayName(
    suggestions.churchName || user?.churchName || '',
  );
  const directoryMatchesChurch = !user?.churchId || user.churchId === suggestions.churchId;
  const churchMembers = useMemo(
    () =>
      directoryMatchesChurch
        ? suggestions.churchMembers.filter(
            (person) => person.id !== user?.id && person.friendStatus !== 'self',
          )
        : [],
    [directoryMatchesChurch, suggestions.churchMembers, user?.id],
  );
  const filteredChurchMembers = useMemo(() => {
    const q = normalizeFold(churchQuery);
    if (!q) return churchMembers;
    return churchMembers.filter((person) =>
      normalizeFold(`${person.name} ${roleLine(person)}`).includes(q),
    );
  }, [churchMembers, churchQuery, roleLine]);

  const renderMyChurchMembersSection = () => {
    if (!hasLinkedChurch) return null;
    const headerTitle = myChurchLabel
      ? t.friendsChurchMembersTitle.replace('{church}', myChurchLabel.toUpperCase())
      : t.friendsFromMyChurch;
    const nextOffset = directoryMatchesChurch ? suggestions.churchMembersNextOffset : null;
    return (
      <View style={{ gap: 10 }}>
        {churchMembers.length > 0 ? (
          <View
            style={[
              styles.searchBox,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <AppMenuIcon ios="magnifyingglass" android="search" size={16} color={mutedText} />
            <TextInput
              value={churchQuery}
              onChangeText={setChurchQuery}
              placeholder={t.friendsSearchChurchPlaceholder}
              placeholderTextColor={mutedText}
              style={[styles.searchInput, { color: theme.onSurface }]}
            />
            {churchQuery.length > 0 ? (
              <Pressable onPress={() => setChurchQuery('')} hitSlop={8}>
                <AppMenuIcon ios="xmark.circle.fill" android="cancel" size={16} color={mutedText} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 14,
          }}
        >
          <Text style={[styles.sectionHeader, { color: mutedText, paddingHorizontal: 0 }]}>
            {headerTitle}
          </Text>
          {onOpenChurchesMap ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => {
                Haptics.selectionAsync();
                onOpenChurchesMap();
              }}
            >
              <Text style={{ ...fonts.sansSemiBold, fontSize: 12.5, color: theme.primary }}>
                {t.friendsChurchViewMap}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          {churchMembers.length === 0 ? (
            <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <AppMenuIcon
                ios="building.columns"
                android="account-balance"
                color={mutedText}
                size={20}
              />
              <Text
                style={{
                  flex: 1,
                  ...fonts.sansRegular,
                  fontSize: 13.5,
                  lineHeight: 19,
                  color: mutedText,
                }}
              >
                {t.friendsChurchMembersEmpty.replace(
                  '{church}',
                  myChurchLabel || t.friendsFromMyChurch.toLowerCase(),
                )}
              </Text>
            </View>
          ) : filteredChurchMembers.length === 0 ? (
            <Text
              style={{
                padding: 16,
                ...fonts.sansRegular,
                fontSize: 13.5,
                color: mutedText,
                textAlign: 'center',
              }}
            >
              {t.friendsSearchChurchEmpty}
            </Text>
          ) : (
            filteredChurchMembers.map((person, index) => {
              const role = roleLine(person);
              const badgeText =
                person.friendStatus === 'friends'
                  ? t.churchMembersBadgeFriend
                  : person.friendStatus === 'outgoing' || person.friendStatus === 'incoming'
                    ? t.churchMembersBadgePending
                    : null;
              return (
                <View key={person.id}>
                  {index > 0 && <View style={[styles.divider, { backgroundColor: divider }]} />}
                  <View style={styles.rowContainer}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => openMemberPage(person, person.friendStatus)}
                      style={({ pressed }) => [
                        styles.rowMainHit,
                        pressed && {
                          backgroundColor: isDarkMode
                            ? 'rgba(255,255,255,0.06)'
                            : theme.primary + '0D',
                        },
                      ]}
                    >
                      <UserAvatar
                        uri={person.avatarUrl}
                        initials={person.initials}
                        size={40}
                        fontSize={14}
                        backgroundColor={isDarkMode ? '#F3EEE8' : theme.primary}
                        textColor={isDarkMode ? '#1A1A1A' : '#FFFFFF'}
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                          <Text
                            numberOfLines={1}
                            style={{
                              ...fonts.sansSemiBold,
                              fontSize: 15.5,
                              color: theme.onSurface,
                              flexShrink: 1,
                            }}
                          >
                            {person.name}
                          </Text>
                          {person.badgeVerified && person.ministry === 'obispo' ? (
                            <AppMenuIcon
                              ios="checkmark.seal.fill"
                              android="verified"
                              color={theme.primary}
                              size={14}
                            />
                          ) : null}
                        </View>
                        {role ? (
                          <Text
                            numberOfLines={1}
                            style={{ ...fonts.sansRegular, fontSize: 12.5, color: mutedText }}
                          >
                            {role}
                          </Text>
                        ) : null}
                      </View>
                      {badgeText ? (
                        <View
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 999,
                            backgroundColor:
                              person.friendStatus === 'friends'
                                ? isDarkMode
                                  ? 'rgba(52,199,89,0.18)'
                                  : 'rgba(52,199,89,0.12)'
                                : isDarkMode
                                  ? 'rgba(255,255,255,0.09)'
                                  : theme.surfaceVariants.containerHigh,
                          }}
                        >
                          <Text
                            style={{
                              ...fonts.sansSemiBold,
                              fontSize: 11.5,
                              color:
                                person.friendStatus === 'friends'
                                  ? isDarkMode
                                    ? '#4CD964'
                                    : '#248A3D'
                                  : mutedText,
                            }}
                          >
                            {badgeText}
                          </Text>
                        </View>
                      ) : null}
                      {person.friendStatus !== 'none' ? (
                        <AppMenuIcon
                          ios="chevron.right"
                          android="chevron-right"
                          color={mutedText}
                          size={13}
                          weight="semibold"
                        />
                      ) : null}
                    </Pressable>

                    {person.friendStatus === 'none' ? (
                      <View style={{ paddingRight: 12 }}>
                        <FriendButton
                          userId={person.id}
                          name={person.name}
                          status="none"
                          compact
                          onStatusChange={() => void refreshSuggestions()}
                        />
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
          {nextOffset !== null && !churchQuery && (
            <Pressable
              accessibilityRole="button"
              onPress={() => void refreshSuggestions(nextOffset)}
              style={{ padding: 14, alignItems: 'center' }}
            >
              <Text style={{ ...fonts.sansSemiBold, color: theme.primary }}>
                {t.churchMembersLoadMore}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={{ gap: 16 }}>
      {/* Clean 2-Tab Liquid Glass Segmented Control */}
      <LiquidGlassSegmented
        compact
        glassTrack
        value={activeTab}
        onChange={(next) => switchTab(next)}
        items={[
          {
            key: 'friends',
            label: t.friendsTabMine,
            count: lists.friends.length + lists.incoming.length,
            highlightBadge: lists.incoming.length > 0,
          },
          {
            key: 'church',
            label: t.friendsTabChurch,
            count: churchMembers.length > 0 ? churchMembers.length : null,
          },
        ]}
      />

      {activeTab === 'friends' && (
        <Animated.View key="tab-friends" entering={FadeIn.duration(150)} style={{ gap: 16 }}>
          {/* Quick-Add Action Strip */}
          {user ? (
            <View style={styles.inviteRow}>
              <Pressable
                onPress={() => void handleShareInviteLink()}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.invitePrimaryBtn,
                  {
                    backgroundColor: isDarkMode ? '#F5F3EF' : theme.primary,
                    opacity: pressed ? 0.84 : 1,
                  },
                ]}
              >
                <AppMenuIcon
                  ios="square.and.arrow.up"
                  android="share"
                  size={15}
                  color={isDarkMode ? '#141211' : '#FFFFFF'}
                />
                <Text
                  style={[
                    styles.inviteBtnText,
                    { color: isDarkMode ? '#141211' : '#FFFFFF' },
                  ]}
                  numberOfLines={1}
                >
                  {t.friendsInviteShare}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setQrModalOpen(true);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.inviteSecondaryBtn,
                  {
                    backgroundColor: cardBg,
                    borderColor: cardBorder,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <AppMenuIcon
                  ios="qrcode"
                  android="qr-code"
                  size={15}
                  color={theme.primary}
                />
                <Text
                  style={[styles.inviteBtnText, { color: theme.onSurface }]}
                  numberOfLines={1}
                >
                  {t.friendsInviteQr}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {/* Pinned Incoming Requests */}
          {renderPeopleSection(t.friendsPendingHeader, lists.incoming, 'incoming')}

          {/* Friends */}
          {renderPeopleSection(t.friendsMine, lists.friends, 'friends')}

          {lists.friends.length === 0 && lists.incoming.length === 0 && (
            <View
              style={[
                styles.card,
                styles.emptyCard,
                { backgroundColor: cardBg, borderColor: cardBorder },
              ]}
            >
              {loading ? (
                <ActivityIndicator color={theme.primary} />
              ) : (
                <>
                  <AppMenuIcon ios="person.2" android="group" color={mutedText} size={30} />
                  <Text
                    style={{
                      ...fonts.sansSemiBold,
                      fontSize: 16,
                      color: theme.onSurface,
                      textAlign: 'center',
                    }}
                  >
                    {t.friendsEmptyTitle}
                  </Text>
                  <Text
                    style={{
                      ...fonts.sansRegular,
                      fontSize: 14,
                      lineHeight: 20,
                      color: mutedText,
                      textAlign: 'center',
                    }}
                  >
                    {t.friendsEmptyActionHint}
                  </Text>
                  <Pressable
                    onPress={() => switchTab('church')}
                    style={({ pressed }) => [
                      styles.emptyActionBtn,
                      { borderColor: cardBorder, opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    <Text style={{ ...fonts.sansSemiBold, fontSize: 13.5, color: theme.primary }}>
                      {hasLinkedChurch ? t.friendsTabChurch : t.friendsChooseChurchCta}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          )}

          {/* Outgoing Requests */}
          {renderPeopleSection(t.friendsSent, lists.outgoing, 'outgoing')}
        </Animated.View>
      )}

      {activeTab === 'church' && (
        <Animated.View key="tab-church" entering={FadeIn.duration(150)} style={{ gap: 16 }}>
          {hasLinkedChurch
            ? renderMyChurchMembersSection()
            : renderPeopleSection(t.friendsFromMyChurch, suggestions.users, 'none')}

          {!hasLinkedChurch && onOpenChurchesMap ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                Haptics.selectionAsync();
                onOpenChurchesMap();
              }}
              style={({ pressed }) => [
                styles.card,
                styles.churchPrompt,
                { backgroundColor: cardBg, borderColor: cardBorder, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <AppMenuIcon
                ios="building.columns"
                android="account-balance"
                color={theme.primary}
                size={22}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ ...fonts.sansSemiBold, fontSize: 15, color: theme.onSurface }}>
                  {t.friendsNoChurchTitle}
                </Text>
                <Text
                  style={{
                    ...fonts.sansRegular,
                    fontSize: 13,
                    lineHeight: 18,
                    color: mutedText,
                  }}
                >
                  {t.friendsNoChurchBody}
                </Text>
              </View>
              <AppMenuIcon
                ios="chevron.right"
                android="chevron-right"
                color={mutedText}
                size={13}
                weight="semibold"
              />
            </Pressable>
          ) : null}
        </Animated.View>
      )}

      {user ? (
        <View style={{ gap: 8 }}>
          <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: privacyOpen }}
              onPress={() => {
                Haptics.selectionAsync();
                setPrivacyOpen((prev) => !prev);
              }}
              style={({ pressed }) => [
                styles.rowMainHit,
                pressed && {
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : theme.primary + '0D',
                },
              ]}
            >
              <AppMenuIcon ios="shield" android="shield" color={theme.primary} size={20} />
              <Text style={{ flex: 1, ...fonts.sansSemiBold, fontSize: 15.5, color: theme.onSurface }}>
                {t.friendsPrivacyTitle}
              </Text>
              <AppMenuIcon
                ios={privacyOpen ? 'chevron.up' : 'chevron.down'}
                android={privacyOpen ? 'expand-less' : 'expand-more'}
                color={mutedText}
                size={13}
                weight="semibold"
              />
            </Pressable>

            {privacyOpen ? (
              <>
                <View style={[styles.divider, { backgroundColor: divider, marginLeft: 14 }]} />
                {switchRow(
                  'churchVisibility',
                  t.profileVisibilityUnifiedTitle,
                  t.profileVisibilityUnifiedSub,
                  user.showChurchLocation || user.suggestToChurchMembers || user.directoryVisibleToAll,
                )}
                <View style={[styles.divider, { backgroundColor: divider, marginLeft: 14 }]} />
                {switchRow(
                  'shareFavoritesWithFriends',
                  t.friendsShareFavorites,
                  t.friendsShareFavoritesSub,
                  user.shareFavoritesWithFriends,
                )}
                <View style={[styles.divider, { backgroundColor: divider, marginLeft: 14 }]} />
                {switchRow(
                  'showFriendsList',
                  t.friendsShowList,
                  t.friendsShowListSub,
                  user.showFriendsList,
                )}
              </>
            ) : null}
          </View>

          {privacyOpen ? (
            <Text
              style={{
                ...fonts.sansRegular,
                fontSize: 12.5,
                lineHeight: 18,
                color: mutedText,
                paddingHorizontal: 14,
              }}
            >
              {t.friendsPrivacySimpleNote}
            </Text>
          ) : null}
        </View>
      ) : null}

      <MyProfileQrModal visible={qrModalOpen} onClose={() => setQrModalOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    ...fonts.sansSemiBold,
    fontSize: 12,
    letterSpacing: 0.9,
    paddingHorizontal: 14,
  },
  card: {
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  inviteRow: {
    flexDirection: 'row',
    gap: 10,
  },
  invitePrimaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  inviteSecondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  inviteBtnText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    ...fonts.sansRegular,
    flex: 1,
    fontSize: 14.5,
  },
  emptyCard: {
    padding: 22,
    alignItems: 'center',
    gap: 8,
  },
  emptyActionBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  churchPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 66,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
  },
  rowMainHit: {
    flex: 1,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inlineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 12,
  },
  acceptPill: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
