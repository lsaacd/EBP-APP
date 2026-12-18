/**
 * FriendsScreen (iOS 26 Native SwiftUI Form) — Effortless, people-first Friends hub.
 *
 * - Streamlined 2-tab navigation: `Mis amistades` & `Mi iglesia` (Shared Playlists retired).
 * - Quick-Add section with 1-tap Invite Link (`Share.share`) & scannable `MyProfileQrModal`.
 * - Incoming friend requests pinned directly at the top of `Mis amistades` with 1-tap Accept/Decline.
 * - Live accent-insensitive congregation search inside `Mi iglesia` + 1-tap Choose Church CTA.
 * - Privacy switches in a native SwiftUI Liquid Glass BottomSheet opened from the header shield button.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Share } from 'react-native';
import type { TextFieldRef } from '@expo/ui/swift-ui';
import type { SFSymbol } from 'sf-symbols-typescript';
import * as Haptics from '../../utils/haptics';
import { useTheme } from '../../theme/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { MINISTRIES, choirDisplayName } from '../../data/communityRules';
import { useApprovedChoirs } from '../../utils/choirsStore';
import { communityError } from '../../utils/communityApi';
import { churchDisplayName } from '../../utils/churchName';
import { profileShareUrl } from '../../utils/deepLinks';
import {
  type FriendProfile,
  type FriendStatus,
} from '../../utils/friends';
import { useFriends } from '../../utils/friendsStore';
import { seedMemberPreview } from '../../utils/memberProfileCache';
import { getExpoSwiftUI } from '../../utils/expoSwiftUI';
import { showSuccessToast } from '../../utils/toast';
import MyProfileQrModal from '../MyProfileQrModal';
import UserAvatar from '../UserAvatar';
import type { FriendsScreenProps } from './FriendsScreen';

type Table = Record<string, [string, string]>;
type FriendsTab = 'friends' | 'church';

function normalizeFold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function FriendsScreenIOS({
  privacySheetOpen,
  onPrivacySheetOpenChange,
  onOpenChurchesMap,
  onOpenMember,
}: FriendsScreenProps) {
  const swiftUI = getExpoSwiftUI();
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const { user, updateProfile, refreshUser } = useAuth();
  const { currentHymnId, showFullPlayer } = useNowPlaying();
  const { bySlug: choirsBySlug } = useApprovedChoirs();
  const es = language !== 'en';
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
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [churchQuery, setChurchQuery] = useState('');
  const churchSearchRef = useRef<TextFieldRef>(null);
  const [actingUserId, setActingUserId] = useState<string | null>(null);
  const [savingSwitch, setSavingSwitch] = useState<string | null>(null);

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
    await Promise.all([refresh(), refreshSuggestions()]);
  }, [refresh, refreshSuggestions]);

  const handleShareInviteLink = useCallback(async () => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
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
    [actingUserId, es, removeFriend, t.cancel, t.churchError, t.friendsRemove, t.friendsRemoveTitle],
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

  const handleSavePrivacySwitch = useCallback(
    (
      key:
        | 'shareFavoritesWithFriends'
        | 'showFriendsList'
        | 'churchVisibility',
      value: boolean,
    ) => {
      if (savingSwitch) return;
      Haptics.selectionAsync().catch(() => {});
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
          showSuccessToast(t.profileVisibilitySaved);
          if (key === 'churchVisibility') {
            void refreshSuggestions();
          }
        })
        .catch((e: unknown) => Alert.alert(t.churchError, communityError(e, es)))
        .finally(() => setSavingSwitch(null));
    },
    [es, refreshSuggestions, savingSwitch, t.churchError, t.profileVisibilitySaved, updateProfile],
  );

  const hasLinkedChurch = Boolean(user?.churchId) || suggestions.hasChurch;
  const myChurchLabel = churchDisplayName(
    suggestions.churchName || user?.churchName || '',
  );
  const directoryMatchesChurch = !user?.churchId || user.churchId === suggestions.churchId;
  const churchMembers = useMemo(
    () => (directoryMatchesChurch ? suggestions.churchMembers : []),
    [directoryMatchesChurch, suggestions.churchMembers],
  );
  const nextOffset = directoryMatchesChurch ? suggestions.churchMembersNextOffset : null;

  const filteredChurchMembers = useMemo(() => {
    const q = normalizeFold(churchQuery);
    if (!q) return churchMembers;
    return churchMembers.filter((person) => {
      const hay = normalizeFold(`${person.name} ${roleLine(person)}`);
      return hay.includes(q);
    });
  }, [churchMembers, churchQuery, roleLine]);

  if (!swiftUI || !user) return null;

  const {
    BottomSheet,
    Button,
    Circle,
    ContentUnavailableView,
    Form,
    Group,
    Host,
    HStack,
    Image: SwiftUIImage,
    Label,
    NavigationStack,
    Picker,
    ProgressView,
    RNHostView,
    Section,
    Spacer,
    SwipeActions,
    Text,
    TextField,
    Toggle,
    Toolbar,
    ToolbarItem,
    VStack,
    ZStack,
  } = swiftUI.ui;

  const {
    buttonBorderShape,
    buttonStyle,
    contentShape,
    controlSize,
    disabled,
    font,
    foregroundStyle,
    frame,
    lineLimit,
    listRowBackground,
    listRowInsets,
    listSectionMargins,
    listSectionSpacing,
    padding,
    pickerStyle,
    preferredColorScheme,
    presentationDetents,
    presentationDragIndicator,
    refreshable,
    scrollEdgeEffectStyle,
    shapes,
    submitLabel,
    tag,
    tint,
    truncationMode,
  } = swiftUI.modifiers;

  const scheme = isDarkMode ? 'dark' : 'light';
  const symbolTint = isDarkMode ? '#FFFFFF' : theme.primary;
  const prominentFill = isDarkMode ? '#fdf9f2' : '#6e1619';
  const prominentInk = isDarkMode ? '#010101' : '#FFFFFF';
  const avatarBg = isDarkMode ? '#F3EEE8' : '#6e1619';
  const avatarText = isDarkMode ? '#1A1A1A' : '#FFFFFF';
  const toggleTint = isDarkMode ? theme.surfaceVariants.containerHighest : theme.primary;
  const primaryStyle = { type: 'hierarchical' as const, style: 'primary' as const };
  const secondaryStyle = { type: 'hierarchical' as const, style: 'secondary' as const };
  const tertiaryStyle = { type: 'hierarchical' as const, style: 'tertiary' as const };
  const bottomPad = hasMiniPlayer ? 92 : 28;
  const hasRNHost = typeof RNHostView === 'function';

  const chevron = (
    <SwiftUIImage
      systemName="chevron.right"
      size={13}
      modifiers={[foregroundStyle(tertiaryStyle)]}
    />
  );

  const renderAvatar = (person: { initials: string; avatarUrl?: string | null }) => {
    if (person.avatarUrl && hasRNHost) {
      return (
        <ZStack modifiers={[frame({ width: 40, height: 40 })]}>
          <RNHostView matchContents>
            <UserAvatar
              uri={person.avatarUrl}
              initials={person.initials}
              size={40}
              fontSize={14}
              backgroundColor={avatarBg}
              textColor={avatarText}
            />
          </RNHostView>
        </ZStack>
      );
    }
    return (
      <ZStack modifiers={[frame({ width: 40, height: 40 })]}>
        <Circle modifiers={[foregroundStyle({ type: 'color', color: avatarBg })]} />
        <Text
          modifiers={[
            font({ size: 14, weight: 'semibold' }),
            foregroundStyle({ type: 'color', color: avatarText }),
          ]}
        >
          {person.initials}
        </Text>
      </ZStack>
    );
  };

  const renderTintedIcon = (systemImage: SFSymbol, size?: number) => (
    <SwiftUIImage
      systemName={systemImage}
      size={size}
      modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
    />
  );

  const renderFriendRow = (person: FriendProfile, status: FriendStatus) => {
    const role = roleLine(person);
    const church = person.churchName ? churchDisplayName(person.churchName) : '';
    const subtitle = [role, church].filter(Boolean).join(' · ');
    const isActing = actingUserId === person.id;

    const rowCore = (
      <HStack alignment="center" spacing={12} modifiers={[contentShape(shapes.rectangle())]}>
        {renderAvatar(person)}
        <VStack alignment="leading" spacing={2}>
          <HStack alignment="center" spacing={5}>
            <Text
              modifiers={[
                font({ textStyle: 'body', weight: 'semibold' }),
                lineLimit(1),
                truncationMode('tail'),
              ]}
            >
              {person.name}
            </Text>
            {person.badgeVerified && person.ministry === 'obispo' ? (
              <SwiftUIImage
                systemName="checkmark.seal.fill"
                size={13}
                modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
              />
            ) : null}
          </HStack>
          {subtitle ? (
            <Text
              modifiers={[
                font({ textStyle: 'footnote' }),
                foregroundStyle(secondaryStyle),
                lineLimit(1),
                truncationMode('tail'),
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </VStack>
        <Spacer />
        {status === 'incoming' ? (
          <HStack alignment="center" spacing={8}>
            <Button
              onPress={() => handleAcceptRequest(person)}
              modifiers={[
                buttonStyle('borderedProminent'),
                buttonBorderShape('capsule'),
                controlSize('small'),
                tint(prominentFill),
                disabled(Boolean(actingUserId)),
              ]}
            >
              {isActing ? (
                <ProgressView />
              ) : (
                <Text
                  modifiers={[
                    font({ textStyle: 'footnote', weight: 'semibold' }),
                    foregroundStyle({ type: 'color', color: prominentInk }),
                  ]}
                >
                  {t.friendsAccept}
                </Text>
              )}
            </Button>
            <Button
              onPress={() => handleDeclineOrCancel(person)}
              modifiers={[
                buttonStyle('bordered'),
                buttonBorderShape('circle'),
                controlSize('small'),
                disabled(Boolean(actingUserId)),
              ]}
            >
              <SwiftUIImage systemName="xmark" size={11} />
            </Button>
          </HStack>
        ) : status === 'none' ? (
          <Button
            onPress={() => handleSendFriendRequest(person)}
            modifiers={[
              buttonStyle('borderedProminent'),
              buttonBorderShape('capsule'),
              controlSize('small'),
              tint(prominentFill),
              disabled(Boolean(actingUserId)),
            ]}
          >
            {isActing ? (
              <ProgressView />
            ) : (
              <Text
                modifiers={[
                  font({ textStyle: 'footnote', weight: 'semibold' }),
                  foregroundStyle({ type: 'color', color: prominentInk }),
                ]}
              >
                {t.friendsAdd}
              </Text>
            )}
          </Button>
        ) : (
          chevron
        )}
      </HStack>
    );

    const tappableRow = (
      <Button
        modifiers={[foregroundStyle(primaryStyle)]}
        onPress={() => openMemberPage(person, status)}
      >
        {rowCore}
      </Button>
    );

    if (status === 'friends') {
      return (
        <SwipeActions key={person.id}>
          {tappableRow}
          <SwipeActions.Actions edge="trailing" allowsFullSwipe={false}>
            <Button
              role="destructive"
              label={t.friendsRemove}
              systemImage="person.badge.minus"
              onPress={() => handleConfirmRemoveFriend(person)}
            />
          </SwipeActions.Actions>
        </SwipeActions>
      );
    }

    if (status === 'incoming') {
      return (
        <SwipeActions key={person.id}>
          {tappableRow}
          <SwipeActions.Actions edge="trailing" allowsFullSwipe={false}>
            <Button
              role="destructive"
              label={t.friendsDecline}
              systemImage="xmark"
              onPress={() => handleDeclineOrCancel(person)}
            />
          </SwipeActions.Actions>
        </SwipeActions>
      );
    }

    if (status === 'outgoing') {
      return (
        <SwipeActions key={person.id}>
          {tappableRow}
          <SwipeActions.Actions edge="trailing" allowsFullSwipe={false}>
            <Button
              role="destructive"
              label={t.friendsCancelRequest}
              systemImage="xmark"
              onPress={() => handleDeclineOrCancel(person)}
            />
          </SwipeActions.Actions>
        </SwipeActions>
      );
    }

    return <Group key={person.id}>{tappableRow}</Group>;
  };

  const renderChurchTab = () => {
    if (!hasLinkedChurch) {
      return (
        <>
          {suggestions.users.length > 0 ? (
            <Section title={`${t.friendsFromMyChurch} (${suggestions.users.length})`}>
              {suggestions.users.map((person) => renderFriendRow(person, 'none'))}
            </Section>
          ) : null}
          <Section
            footer={
              <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                <Text> </Text>
              </VStack>
            }
          >
            <ContentUnavailableView
              title={t.friendsNoChurchTitle}
              systemImage="building.columns"
              description={t.friendsNoChurchBody}
              modifiers={[
                listRowBackground('clear'),
                padding({ top: 18, bottom: 10 }),
              ]}
            />
            <Button
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onOpenChurchesMap();
              }}
              modifiers={[
                buttonStyle('borderedProminent'),
                buttonBorderShape('capsule'),
                tint(prominentFill),
                frame({ maxWidth: Infinity, alignment: 'center' }),
                listRowBackground('clear'),
              ]}
            >
              <Text
                modifiers={[
                  font({ textStyle: 'subheadline', weight: 'semibold' }),
                  foregroundStyle({ type: 'color', color: prominentInk }),
                  padding({ horizontal: 16, vertical: 4 }),
                ]}
              >
                {t.friendsChooseChurchCta}
              </Text>
            </Button>
          </Section>
        </>
      );
    }

    const headerTitle = myChurchLabel
      ? t.friendsChurchMembersTitle.replace('{church}', myChurchLabel.toUpperCase())
      : t.friendsFromMyChurch;

    return (
      <>
        {churchMembers.length > 0 ? (
          <Section>
            <HStack alignment="center" spacing={10}>
              <SwiftUIImage
                systemName="magnifyingglass"
                size={15}
                modifiers={[foregroundStyle(secondaryStyle)]}
              />
              <TextField
                ref={churchSearchRef}
                placeholder={t.friendsSearchChurchPlaceholder}
                onTextChange={setChurchQuery}
                modifiers={[submitLabel('search')]}
              />
              {churchQuery.length > 0 ? (
                <Button
                  onPress={() => {
                    setChurchQuery('');
                    void churchSearchRef.current?.setText?.('');
                  }}
                  modifiers={[buttonStyle('borderless')]}
                >
                  <SwiftUIImage
                    systemName="xmark.circle.fill"
                    size={16}
                    modifiers={[foregroundStyle(tertiaryStyle)]}
                  />
                </Button>
              ) : null}
            </HStack>
          </Section>
        ) : null}

        <Section
          title={headerTitle}
          footer={
            <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
              <Text> </Text>
            </VStack>
          }
        >
          {churchMembers.length === 0 ? (
            <ContentUnavailableView
              title={myChurchLabel || t.friendsTabChurch}
              systemImage="building.columns"
              description={t.friendsChurchMembersEmpty.replace(
                '{church}',
                myChurchLabel || t.friendsFromMyChurch.toLowerCase(),
              )}
              modifiers={[padding({ top: 12, bottom: 12 })]}
            />
          ) : filteredChurchMembers.length === 0 ? (
            <Text
              modifiers={[
                font({ textStyle: 'subheadline' }),
                foregroundStyle(secondaryStyle),
                padding({ vertical: 10 }),
              ]}
            >
              {t.friendsSearchChurchEmpty}
            </Text>
          ) : (
            filteredChurchMembers.map((person) => {
              const role = roleLine(person);
              const badgeText =
                person.friendStatus === 'friends'
                  ? t.churchMembersBadgeFriend
                  : person.friendStatus === 'outgoing' || person.friendStatus === 'incoming'
                    ? t.churchMembersBadgePending
                    : null;
              const isActing = actingUserId === person.id;

              return (
                <Button
                  key={person.id}
                  modifiers={[foregroundStyle(primaryStyle)]}
                  onPress={() => openMemberPage(person, person.friendStatus)}
                >
                  <HStack
                    alignment="center"
                    spacing={12}
                    modifiers={[contentShape(shapes.rectangle())]}
                  >
                    {renderAvatar(person)}
                    <VStack alignment="leading" spacing={2}>
                      <HStack alignment="center" spacing={5}>
                        <Text
                          modifiers={[
                            font({ textStyle: 'body', weight: 'semibold' }),
                            lineLimit(1),
                            truncationMode('tail'),
                          ]}
                        >
                          {person.name}
                        </Text>
                        {person.badgeVerified && person.ministry === 'obispo' ? (
                          <SwiftUIImage
                            systemName="checkmark.seal.fill"
                            size={13}
                            modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
                          />
                        ) : null}
                      </HStack>
                      {role ? (
                        <Text
                          modifiers={[
                            font({ textStyle: 'footnote' }),
                            foregroundStyle(secondaryStyle),
                            lineLimit(1),
                            truncationMode('tail'),
                          ]}
                        >
                          {role}
                        </Text>
                      ) : null}
                    </VStack>
                    <Spacer />
                    {person.friendStatus === 'none' ? (
                      <Button
                        onPress={() => handleSendFriendRequest(person)}
                        modifiers={[
                          buttonStyle('borderedProminent'),
                          buttonBorderShape('capsule'),
                          controlSize('small'),
                          tint(prominentFill),
                          disabled(Boolean(actingUserId)),
                        ]}
                      >
                        {isActing ? (
                          <ProgressView />
                        ) : (
                          <Text
                            modifiers={[
                              font({ textStyle: 'footnote', weight: 'semibold' }),
                              foregroundStyle({ type: 'color', color: prominentInk }),
                            ]}
                          >
                            {t.friendsAdd}
                          </Text>
                        )}
                      </Button>
                    ) : (
                      <HStack alignment="center" spacing={6}>
                        {badgeText ? (
                          <Text
                            modifiers={[
                              font({ textStyle: 'caption', weight: 'semibold' }),
                              foregroundStyle(
                                person.friendStatus === 'friends'
                                  ? { type: 'color', color: '#34C759' }
                                  : secondaryStyle,
                              ),
                            ]}
                          >
                            {badgeText}
                          </Text>
                        ) : null}
                        {chevron}
                      </HStack>
                    )}
                  </HStack>
                </Button>
              );
            })
          )}

          {nextOffset !== null && !churchQuery ? (
            <Button
              label={t.churchMembersLoadMore}
              onPress={() => void refreshSuggestions(nextOffset)}
            />
          ) : null}

          <Button
            modifiers={[foregroundStyle(primaryStyle)]}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onOpenChurchesMap();
            }}
          >
            <HStack
              alignment="center"
              spacing={10}
              modifiers={[contentShape(shapes.rectangle())]}
            >
              <Label
                title={t.friendsChurchViewMap}
                icon={renderTintedIcon('map.fill', 16)}
              />
              <Spacer />
              {chevron}
            </HStack>
          </Button>
        </Section>
      </>
    );
  };

  const friendsTabCount = lists.friends.length + lists.incoming.length;

  return (
    <>
      <Host style={{ flex: 1 }} colorScheme={scheme} seedColor={symbolTint}>
        <Form
          modifiers={[
            tint(symbolTint),
            listSectionSpacing('compact'),
            scrollEdgeEffectStyle('soft', 'all'),
            refreshable(handleRefresh),
          ]}
        >
          {/* ── Clean 2-Tab Native iOS 26 Segmented Picker ── */}
          <Section modifiers={[listSectionMargins({ edges: 'top', length: 6 })]}>
            <Picker
              selection={activeTab}
              onSelectionChange={(next) => {
                if (next === 'friends' || next === 'church') {
                  Haptics.selectionAsync().catch(() => {});
                  setActiveTab(next);
                }
              }}
              modifiers={[
                pickerStyle('segmented'),
                listRowBackground('clear'),
                listRowInsets({ top: 0, leading: 0, bottom: 0, trailing: 0 }),
              ]}
            >
              <Text modifiers={[tag('friends')]}>
                {friendsTabCount > 0
                  ? `${t.friendsTabMine} (${friendsTabCount})`
                  : t.friendsTabMine}
              </Text>
              <Text modifiers={[tag('church')]}>
                {churchMembers.length > 0
                  ? `${t.friendsTabChurch} (${churchMembers.length})`
                  : t.friendsTabChurch}
              </Text>
            </Picker>
          </Section>

          {/* ── Tab 1: Quick Invite + Inline Incoming Requests + Friends + Outgoing ── */}
          {activeTab === 'friends' ? (
            <>
              {/* Quick-Add Action Strip (Always 1 tap away) */}
              <Section>
                <HStack
                  alignment="center"
                  spacing={10}
                  modifiers={[
                    listRowBackground('clear'),
                    listRowInsets({ top: 0, leading: 0, bottom: 0, trailing: 0 }),
                  ]}
                >
                  <Button
                    onPress={() => void handleShareInviteLink()}
                    modifiers={[
                      buttonStyle('borderedProminent'),
                      buttonBorderShape('capsule'),
                      tint(prominentFill),
                      frame({ maxWidth: Infinity }),
                    ]}
                  >
                    <HStack alignment="center" spacing={6} modifiers={[padding({ vertical: 4 })]}>
                      <SwiftUIImage
                        systemName="square.and.arrow.up"
                        size={14}
                        modifiers={[foregroundStyle({ type: 'color', color: prominentInk })]}
                      />
                      <Text
                        modifiers={[
                          font({ textStyle: 'subheadline', weight: 'semibold' }),
                          foregroundStyle({ type: 'color', color: prominentInk }),
                          lineLimit(1),
                        ]}
                      >
                        {t.friendsInviteShare}
                      </Text>
                    </HStack>
                  </Button>

                  <Button
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setQrModalOpen(true);
                    }}
                    modifiers={[
                      buttonStyle('bordered'),
                      buttonBorderShape('capsule'),
                      frame({ maxWidth: Infinity }),
                    ]}
                  >
                    <HStack alignment="center" spacing={6} modifiers={[padding({ vertical: 4 })]}>
                      <SwiftUIImage
                        systemName="qrcode"
                        size={14}
                        modifiers={[foregroundStyle({ type: 'color', color: symbolTint })]}
                      />
                      <Text
                        modifiers={[
                          font({ textStyle: 'subheadline', weight: 'semibold' }),
                          foregroundStyle(primaryStyle),
                          lineLimit(1),
                        ]}
                      >
                        {t.friendsInviteQr}
                      </Text>
                    </HStack>
                  </Button>
                </HStack>
              </Section>

              {/* Pinned Incoming Requests (Zero extra tab hops) */}
              {lists.incoming.length > 0 ? (
                <Section title={`${t.friendsPendingHeader} (${lists.incoming.length})`}>
                  {lists.incoming.map((person) => renderFriendRow(person, 'incoming'))}
                </Section>
              ) : null}

              {/* Accepted Friends */}
              {lists.friends.length > 0 ? (
                <Section
                  title={`${t.friendsMine} (${lists.friends.length})`}
                  footer={
                    lists.outgoing.length === 0 ? (
                      <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                        <Text> </Text>
                      </VStack>
                    ) : undefined
                  }
                >
                  {lists.friends.map((person) => renderFriendRow(person, 'friends'))}
                </Section>
              ) : lists.incoming.length === 0 ? (
                <Section
                  footer={
                    lists.outgoing.length === 0 ? (
                      <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                        <Text> </Text>
                      </VStack>
                    ) : undefined
                  }
                >
                  {loading ? (
                    <HStack
                      alignment="center"
                      modifiers={[
                        frame({ maxWidth: Infinity, alignment: 'center' }),
                        padding({ top: 28, bottom: 28 }),
                        listRowBackground('clear'),
                      ]}
                    >
                      <ProgressView />
                    </HStack>
                  ) : (
                    <>
                      <ContentUnavailableView
                        title={t.friendsEmptyTitle}
                        systemImage="person.2"
                        description={t.friendsEmptyActionHint}
                        modifiers={[
                          listRowBackground('clear'),
                          padding({ top: 18, bottom: 8 }),
                        ]}
                      />
                      <Button
                        modifiers={[foregroundStyle(primaryStyle)]}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setActiveTab('church');
                        }}
                      >
                        <HStack
                          alignment="center"
                          spacing={10}
                          modifiers={[contentShape(shapes.rectangle())]}
                        >
                          <Label
                            title={hasLinkedChurch ? t.friendsTabChurch : t.friendsChooseChurchCta}
                            icon={renderTintedIcon('building.columns', 16)}
                          />
                          <Spacer />
                          {chevron}
                        </HStack>
                      </Button>
                    </>
                  )}
                </Section>
              ) : null}

              {/* Sent Outgoing Requests (compact section below friends) */}
              {lists.outgoing.length > 0 ? (
                <Section
                  title={`${t.friendsSent} (${lists.outgoing.length})`}
                  footer={
                    <VStack alignment="leading" modifiers={[padding({ bottom: bottomPad })]}>
                      <Text> </Text>
                    </VStack>
                  }
                >
                  {lists.outgoing.map((person) => renderFriendRow(person, 'outgoing'))}
                </Section>
              ) : null}
            </>
          ) : null}

          {/* ── Tab 2: Congregation Members + Search ── */}
          {activeTab === 'church' ? renderChurchTab() : null}
        </Form>
      </Host>

      {/* ── Scannable Sacred Ink Profile QR Sheet ── */}
      <MyProfileQrModal visible={qrModalOpen} onClose={() => setQrModalOpen(false)} />

      {/* ── Native Liquid Glass Privacy BottomSheet (opened from top-right shield button) ── */}
      <Host
        style={{ position: 'absolute', width: 0, height: 0 }}
        colorScheme={scheme}
        seedColor={symbolTint}
      >
        <BottomSheet
          isPresented={privacySheetOpen}
          onIsPresentedChange={onPrivacySheetOpenChange}
        >
          <Group
            modifiers={[
              presentationDetents(['medium', 'large']),
              presentationDragIndicator('visible'),
              preferredColorScheme(scheme),
            ]}
          >
            <NavigationStack>
              <Toolbar>
                <Form
                  modifiers={[
                    tint(symbolTint),
                    listSectionSpacing('compact'),
                    scrollEdgeEffectStyle('soft', 'all'),
                  ]}
                >
                  <Section
                    title={t.friendsPrivacy}
                    footer={<Text>{t.friendsPrivacySimpleNote}</Text>}
                  >
                    <Toggle
                      isOn={
                        user.showChurchLocation ||
                        user.suggestToChurchMembers ||
                        user.directoryVisibleToAll
                      }
                      onIsOnChange={(next) =>
                        handleSavePrivacySwitch('churchVisibility', next)
                      }
                      modifiers={[tint(toggleTint), disabled(savingSwitch !== null)]}
                    >
                      <VStack alignment="leading" spacing={2}>
                        <Text modifiers={[font({ textStyle: 'body' })]}>
                          {t.profileVisibilityUnifiedTitle}
                        </Text>
                        <Text
                          modifiers={[
                            font({ textStyle: 'footnote' }),
                            foregroundStyle(secondaryStyle),
                          ]}
                        >
                          {t.profileVisibilityUnifiedSub}
                        </Text>
                      </VStack>
                    </Toggle>

                    <Toggle
                      isOn={user.shareFavoritesWithFriends}
                      onIsOnChange={(next) =>
                        handleSavePrivacySwitch('shareFavoritesWithFriends', next)
                      }
                      modifiers={[tint(toggleTint), disabled(savingSwitch !== null)]}
                    >
                      <VStack alignment="leading" spacing={2}>
                        <Text modifiers={[font({ textStyle: 'body' })]}>
                          {t.friendsShareFavorites}
                        </Text>
                        <Text
                          modifiers={[
                            font({ textStyle: 'footnote' }),
                            foregroundStyle(secondaryStyle),
                          ]}
                        >
                          {t.friendsShareFavoritesSub}
                        </Text>
                      </VStack>
                    </Toggle>

                    <Toggle
                      isOn={user.showFriendsList}
                      onIsOnChange={(next) =>
                        handleSavePrivacySwitch('showFriendsList', next)
                      }
                      modifiers={[tint(toggleTint), disabled(savingSwitch !== null)]}
                    >
                      <VStack alignment="leading" spacing={2}>
                        <Text modifiers={[font({ textStyle: 'body' })]}>
                          {t.friendsShowList}
                        </Text>
                        <Text
                          modifiers={[
                            font({ textStyle: 'footnote' }),
                            foregroundStyle(secondaryStyle),
                          ]}
                        >
                          {t.friendsShowListSub}
                        </Text>
                      </VStack>
                    </Toggle>
                  </Section>
                </Form>

                <Toolbar.Content>
                  <ToolbarItem placement="principal">
                    <Text
                      modifiers={[
                        font({ textStyle: 'headline', weight: 'semibold' }),
                        foregroundStyle(primaryStyle),
                      ]}
                    >
                      {t.friendsPrivacyTitle}
                    </Text>
                  </ToolbarItem>
                  <ToolbarItem placement="confirmationAction">
                    <Button
                      label={t.done}
                      onPress={() => onPrivacySheetOpenChange(false)}
                      modifiers={[foregroundStyle(primaryStyle)]}
                    />
                  </ToolbarItem>
                </Toolbar.Content>
              </Toolbar>
            </NavigationStack>
          </Group>
        </BottomSheet>
      </Host>
    </>
  );
}
