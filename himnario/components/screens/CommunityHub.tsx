/**
 * CommunityHub (`/(tabs)/community`) — Dedicated 5th tab ("Iglesia" / "Church").
 *
 * Features:
 * - Full-bleed edge-to-edge Templo Mayor SVG hero extending behind the status bar
 *   with a smooth entrance fade, 120Hz scroll-linked parallax, centered church motto,
 *   and a seamless bottom gradient melt into the page surface.
 * - Floating "Buscar tu iglesia" pill anchoring the base of the artwork -> `/churches`.
 * - 1-tap access to Comunidad (Amistades, Notificaciones with live badges),
 *   Mi Servicio y Perfil (Mi iglesia, Ministerio, Coro, Bloqueados),
 *   Nuestra Iglesia (Mapa de Iglesias, Nombre/Lema/Fundamento/Finalidad),
 *   and Admin Moderation (strictly gated).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import Reanimated, {
  Extrapolation,
  FadeIn,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeContext';
import { fonts } from '../../theme/theme';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { useFriends } from '../../utils/friendsStore';
import { useNotifications } from '../../utils/notificationsStore';
import { useApprovedChoirs } from '../../utils/choirsStore';
import { MINISTRIES, choirDisplayName } from '../../data/communityRules';
import { churchDisplayName } from '../../utils/churchName';
import * as Haptics from '../../utils/haptics';
import TemploMayorArtwork from '../TemploMayorArtwork';
import AppMenuIcon from '../AppMenuIcon';
import TabSwipeWrapper from '../TabSwipeWrapper';

const IS_IOS = Platform.OS === 'ios';
const IS_IPAD = IS_IOS && Boolean((Platform as any).isPad);

interface HubRowProps {
  title: string;
  iosIcon: string;
  androidIcon: string;
  detail?: string | null;
  badgeCount?: number;
  onPress: () => void;
  isFirst?: boolean;
  isDarkMode: boolean;
  primaryColor: string;
  textColor: string;
  mutedColor: string;
  dividerColor: string;
}

function HubRow({
  title,
  iosIcon,
  androidIcon,
  detail,
  badgeCount = 0,
  onPress,
  isFirst = false,
  isDarkMode,
  primaryColor,
  textColor,
  mutedColor,
  dividerColor,
}: HubRowProps) {
  const iconColor = isDarkMode ? '#FFFFFF' : primaryColor;
  const pressedBg = isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';

  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.row,
        !isFirst && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: dividerColor,
        },
        pressed && { backgroundColor: pressedBg },
      ]}
    >
      <View style={styles.rowIconWrap}>
        <AppMenuIcon
          ios={iosIcon as any}
          android={androidIcon as any}
          size={19}
          containerSize={24}
          weight="medium"
          color={iconColor}
        />
      </View>

      <Text style={[styles.rowTitle, { color: textColor }]} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.rowTrailing}>
        {detail ? (
          <Text
            style={[
              styles.rowDetail,
              { color: mutedColor },
            ]}
            numberOfLines={1}
          >
            {detail}
          </Text>
        ) : null}

        {badgeCount > 0 ? (
          <View style={styles.rowBadge}>
            <Text style={styles.rowBadgeText}>
              {badgeCount > 99 ? '99+' : String(badgeCount)}
            </Text>
          </View>
        ) : null}

        <AppMenuIcon
          ios="chevron.right"
          android="chevron-right"
          size={13}
          containerSize={16}
          weight="semibold"
          color={isDarkMode ? 'rgba(235,235,245,0.34)' : 'rgba(60,60,67,0.34)'}
        />
      </View>
    </Pressable>
  );
}

export default function CommunityHub() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const { user, refreshUser, openAuthSheet } = useAuth();
  const { currentHymnId, showFullPlayer } = useNowPlaying();
  const {
    lists: friendsLists,
    badgeCount: friendsBadge,
    refreshIfStale: refreshFriends,
  } = useFriends();
  const {
    unreadCount: notificationsUnread,
    refreshIfStale: refreshNotifications,
  } = useNotifications();
  const { bySlug: choirsBySlug } = useApprovedChoirs();

  const es = language !== 'en';
  const scrollViewRef = useRef<any>(null);
  const scrollY = useSharedValue(0);
  const [refreshing, setRefreshing] = useState(false);

  const hasMiniPlayer = Boolean(currentHymnId) && !showFullPlayer;
  const bottomClearance = Math.max(insets.bottom, 20) + (hasMiniPlayer ? 148 : 96);
  const ipadTopOffset = IS_IPAD ? 48 : 0;
  const heroHeight = Math.max(432, Math.round(insets.top + ipadTopOffset + 382));

  useEffect(() => {
    if (user) {
      void refreshFriends();
      void refreshNotifications();
    }
  }, [user, refreshFriends, refreshNotifications]);

  // Android: tapping active tab scrolls to top
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const unsubscribe = navigation.addListener('tabPress' as any, () => {
      if (navigation.isFocused()) {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      }
    });
    return unsubscribe;
  }, [navigation]);

  // Android: hardware back returns to Home tab instead of exiting
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        router.navigate('/(tabs)/home' as any);
        return true;
      });
      return () => sub.remove();
    }, [router]),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (user) {
        await Promise.all([
          refreshUser(),
          refreshFriends(0),
          refreshNotifications(0),
        ]);
      }
    } catch {
      // Ignore refresh network hiccups
    } finally {
      setRefreshing(false);
    }
  }, [user, refreshUser, refreshFriends, refreshNotifications]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  // 120Hz parallax + overscroll pull-down zoom + gentle scroll-away fade on the SVG hero
  const artworkAnimStyle = useAnimatedStyle(() => {
    const y = scrollY.value;
    const scale =
      y < 0
        ? interpolate(y, [-140, 0], [1.14, 1], Extrapolation.CLAMP)
        : 1;
    const translateY =
      y < 0
        ? y * 0.45
        : interpolate(y, [0, heroHeight], [0, heroHeight * 0.24], Extrapolation.CLAMP);
    const opacity = interpolate(
      y,
      [0, heroHeight * 0.72, heroHeight],
      [1, 0.88, 0.35],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ translateY }, { scale }],
    };
  });

  // Floating sticky header fades in cleanly once the user scrolls past the sky motto
  const stickyHeaderAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [heroHeight - 170, heroHeight - 95],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const stickyTitleAnimStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [heroHeight - 170, heroHeight - 95],
          [6, 0],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  // Surface tokens — pageBg MUST match TemploMayorArtwork fadeToColor for zero seam
  const pageBg = isDarkMode ? '#010101' : IS_IOS ? '#F2F2F7' : '#FAF7F2';
  const cardBg = isDarkMode ? '#1C1C1E' : '#FFFFFF';
  const cardBorder = isDarkMode
    ? 'rgba(255,255,255,0.08)'
    : 'rgba(0,0,0,0.06)';
  const textColor = isDarkMode ? '#FFFFFF' : '#111111';
  const mutedColor = isDarkMode ? 'rgba(235,235,245,0.62)' : '#6E6E73';
  const sectionLabelColor = isDarkMode ? 'rgba(235,235,245,0.58)' : '#6E6E73';
  const dividerColor = isDarkMode
    ? 'rgba(255,255,255,0.09)'
    : 'rgba(60,60,67,0.12)';

  const ministryLabel =
    (user?.ministry &&
      (MINISTRIES as Record<string, [string, string]>)[user.ministry]?.[es ? 0 : 1]) ||
    t.accountNotSet;
  const choirLabel =
    (user?.choir && choirDisplayName(user.choir, es, choirsBySlug)) ||
    t.accountNotSet;
  const churchLabel =
    (user?.churchName ? churchDisplayName(user.churchName) : '') ||
    t.accountNotSet;
  const isAdmin =
    Boolean(user) &&
    user!.role === 'admin' &&
    user!.email.toLowerCase() === 'isaacduran167@gmail.com';

  const openChurchesMap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push(
      (user?.churchId
        ? `/churches?id=${encodeURIComponent(user.churchId)}`
        : '/churches') as any,
    );
  };

  const openChurchIdentity = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push('/church-identity' as any);
  };

  const openProfileSection = (section: string) => {
    router.push(`/my-profile/${section}` as any);
  };

  const sharedRowProps = {
    isDarkMode,
    primaryColor: theme.primary,
    textColor,
    mutedColor,
    dividerColor,
  };

  const content = (
    <View style={[styles.root, { backgroundColor: pageBg }]}>
      <Reanimated.ScrollView
        ref={scrollViewRef}
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: bottomClearance }}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={isDarkMode ? '#FFFFFF' : theme.primary}
            progressViewOffset={insets.top + 16}
          />
        }
      >
        {/* ─── Full-Bleed Edge-to-Edge Templo Mayor Hero (bleeds behind status bar + melts into pageBg) ─── */}
        <View
          style={[
            styles.heroStage,
            {
              height: heroHeight,
              backgroundColor: isDarkMode ? '#1F132B' : '#D6E2F0',
            },
          ]}
        >
          <Reanimated.View
            entering={FadeIn.duration(420)}
            style={[StyleSheet.absoluteFill, artworkAnimStyle]}
            pointerEvents="none"
          >
            <TemploMayorArtwork
              isDarkMode={isDarkMode}
              heroMode
              fadeToColor={pageBg}
            />
          </Reanimated.View>

          {/* Hero Foreground Overlay: Top Title + Sky Motto + Bottom Search Pill */}
          <View
            style={[
              styles.heroOverlay,
              IS_IPAD && styles.tabletCenter,
              { paddingTop: insets.top + ipadTopOffset + 10 },
            ]}
          >
            {/* Top-left large title inside the open sky */}
            <View style={styles.heroTopBar}>
              <Text
                style={[
                  styles.heroScreenTitle,
                  isDarkMode ? styles.heroTextDark : styles.heroTextLight,
                ]}
                numberOfLines={1}
              >
                {t.tabChurch}
              </Text>
            </View>

            {/* Centered Sky Motto Block (tapping opens full-screen /church-identity) */}
            <Pressable
              onPress={openChurchIdentity}
              accessibilityRole="button"
              accessibilityLabel={`${t.doctrineCardTitle} — ${t.churchMottoText}`}
              style={({ pressed }) => [
                styles.mottoBlock,
                pressed && { opacity: 0.82 },
              ]}
            >
              <Text
                style={[
                  styles.mottoEyebrow,
                  {
                    color: isDarkMode
                      ? 'rgba(244,226,204,0.92)'
                      : '#5C3538',
                  },
                ]}
                numberOfLines={1}
              >
                {t.homeOurChurchMotto}
              </Text>

              <Text
                style={[
                  styles.mottoHeadline,
                  isDarkMode ? styles.heroTextDark : styles.heroTextLight,
                ]}
              >
                {`“${t.churchMottoText}”`}
              </Text>

              <View
                style={[
                  styles.mottoChip,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.14)'
                      : 'rgba(255,255,255,0.68)',
                    borderColor: isDarkMode
                      ? 'rgba(255,255,255,0.20)'
                      : 'rgba(92,53,56,0.14)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.mottoChipText,
                    { color: isDarkMode ? '#FFFFFF' : '#5C3538' },
                  ]}
                  numberOfLines={1}
                >
                  {t.churchTabReadIdentity}
                </Text>
                <AppMenuIcon
                  ios="chevron.right"
                  android="chevron-right"
                  size={11}
                  containerSize={14}
                  weight="semibold"
                  color={isDarkMode ? 'rgba(255,255,255,0.82)' : '#5C3538'}
                />
              </View>
            </Pressable>

            {/* Spacer lets the Templo Mayor facade shine cleanly in the middle */}
            <View style={styles.heroArtworkSpacer} pointerEvents="none" />

            {/* Floating White Search Pill straddling the soft bottom fade */}
            <Pressable
              onPress={openChurchesMap}
              accessibilityRole="button"
              accessibilityLabel={t.churchTabSearchPlaceholder}
              style={({ pressed }) => [
                styles.searchPill,
                isDarkMode ? styles.searchPillDark : styles.searchPillLight,
                pressed && {
                  opacity: 0.92,
                  transform: [{ scale: 0.985 }],
                },
              ]}
            >
              <AppMenuIcon
                ios="magnifyingglass"
                android="search"
                size={18}
                containerSize={22}
                weight="semibold"
                color="#7A1C1C"
              />
              <Text style={styles.searchPillText} numberOfLines={1}>
                {t.churchTabSearchPlaceholder}
              </Text>
              <AppMenuIcon
                ios="map"
                android="map"
                size={16}
                containerSize={20}
                weight="medium"
                color="rgba(27,23,38,0.48)"
              />
            </Pressable>
          </View>
        </View>

        {/* ─── Inset-Grouped Sections Below the Seamless Fade ─── */}
        <View style={[styles.sectionsWrap, IS_IPAD && styles.tabletCenter]}>
          {user ? (
            <>
              {/* 1. Comunidad (Amistades & Notificaciones) */}
              <Text style={[styles.sectionHeader, { color: sectionLabelColor }]}>
                {t.communitySectionTitle}
              </Text>
              <View
                style={[
                  styles.cardGroup,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <HubRow
                  title={t.friendsTitle}
                  iosIcon="person.2"
                  androidIcon="people-outline"
                  detail={String(friendsLists.friends.length)}
                  badgeCount={friendsBadge}
                  onPress={() => openProfileSection('friends')}
                  isFirst
                  {...sharedRowProps}
                />
                <HubRow
                  title={t.notificationsTitle}
                  iosIcon="bell"
                  androidIcon="notifications-outline"
                  badgeCount={notificationsUnread}
                  onPress={() => openProfileSection('notifications')}
                  {...sharedRowProps}
                />
              </View>

              {/* 2. Mi Servicio y Perfil (Mi iglesia, Ministerio, Coro, Bloqueados) */}
              <Text style={[styles.sectionHeader, { color: sectionLabelColor }]}>
                {t.churchTabServiceSection}
              </Text>
              <View
                style={[
                  styles.cardGroup,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <HubRow
                  title={t.profileMyChurch}
                  iosIcon="building.columns"
                  androidIcon="account-balance"
                  detail={churchLabel}
                  onPress={() => openProfileSection('church-location')}
                  isFirst
                  {...sharedRowProps}
                />
                <HubRow
                  title={t.profileMinistry}
                  iosIcon="person.text.rectangle"
                  androidIcon="badge"
                  detail={ministryLabel}
                  onPress={() => openProfileSection('ministry')}
                  {...sharedRowProps}
                />
                <HubRow
                  title={t.profileChoir}
                  iosIcon="music.note.list"
                  androidIcon="queue-music"
                  detail={choirLabel}
                  onPress={() => openProfileSection('choir')}
                  {...sharedRowProps}
                />
                <HubRow
                  title={t.profileBlocked}
                  iosIcon="hand.raised"
                  androidIcon="block"
                  onPress={() => openProfileSection('blocks')}
                  {...sharedRowProps}
                />
              </View>
            </>
          ) : (
            /* Guest Sign-In Prompt Card */
            <View
              style={[
                styles.guestCard,
                { backgroundColor: cardBg, borderColor: cardBorder },
              ]}
            >
              <View
                style={[
                  styles.guestIconBadge,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.10)'
                      : 'rgba(110,22,25,0.09)',
                  },
                ]}
              >
                <AppMenuIcon
                  ios="person.2.fill"
                  android="people"
                  size={20}
                  containerSize={26}
                  weight="semibold"
                  color={isDarkMode ? '#FFFFFF' : theme.primary}
                />
              </View>
              <Text style={[styles.guestTitle, { color: textColor }]}>
                {t.churchTabGuestTitle}
              </Text>
              <Text style={[styles.guestSub, { color: mutedColor }]}>
                {t.churchTabGuestSubtitle}
              </Text>
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  openAuthSheet();
                }}
                accessibilityRole="button"
                accessibilityLabel={t.authSignIn}
                style={({ pressed }) => [
                  styles.guestCta,
                  { backgroundColor: theme.primary },
                  pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
                ]}
              >
                <Text style={[styles.guestCtaText, { color: theme.onPrimary }]}>
                  {t.authSignIn}
                </Text>
              </Pressable>
            </View>
          )}

          {/* 3. Nuestra Iglesia (Always available for guests & members) */}
          <Text style={[styles.sectionHeader, { color: sectionLabelColor }]}>
            {t.churchTabDirectorySection}
          </Text>
          <View
            style={[
              styles.cardGroup,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <HubRow
              title={t.churchTabExploreMap}
              iosIcon="map"
              androidIcon="map"
              detail={t.profileMap}
              onPress={openChurchesMap}
              isFirst
              {...sharedRowProps}
            />
            <HubRow
              title={t.doctrineCardTitle}
              iosIcon="book.closed"
              androidIcon="menu-book"
              onPress={openChurchIdentity}
              {...sharedRowProps}
            />
          </View>

          {/* 4. Administración (Strictly gated for Admin) */}
          {isAdmin ? (
            <>
              <Text style={[styles.sectionHeader, { color: sectionLabelColor }]}>
                {t.adminSectionTitle}
              </Text>
              <View
                style={[
                  styles.cardGroup,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <HubRow
                  title={t.profileModeration}
                  iosIcon="shield.lefthalf.filled"
                  androidIcon="admin-panel-settings"
                  onPress={() => openProfileSection('moderation')}
                  isFirst
                  {...sharedRowProps}
                />
              </View>
            </>
          ) : null}
        </View>
      </Reanimated.ScrollView>

      {/* Floating Scroll-In Blur Header */}
      <Reanimated.View
        pointerEvents="none"
        style={[
          styles.stickyHeader,
          {
            paddingTop: insets.top + ipadTopOffset,
            height: insets.top + ipadTopOffset + 44,
          },
          stickyHeaderAnimStyle,
        ]}
      >
        {IS_IOS ? (
          <BlurView
            intensity={85}
            tint={isDarkMode ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(13,13,13,0.94)'
                  : 'rgba(250,247,242,0.96)',
              },
            ]}
          />
        )}
        <View
          style={[
            styles.stickyBorder,
            { backgroundColor: dividerColor },
          ]}
        />
        <Reanimated.View style={[styles.stickyTitleWrap, stickyTitleAnimStyle]}>
          <Text style={[styles.stickyTitle, { color: textColor }]} numberOfLines={1}>
            {t.tabChurch}
          </Text>
        </Reanimated.View>
      </Reanimated.View>
    </View>
  );

  return <TabSwipeWrapper currentTab="community">{content}</TabSwipeWrapper>;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  tabletCenter: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  heroStage: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  heroOverlay: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 14,
    justifyContent: 'space-between',
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  heroScreenTitle: {
    ...fonts.roundedBold,
    fontSize: 32,
    letterSpacing: -0.6,
  },
  heroTextDark: {
    color: '#FFFFFF',
    textShadowColor: 'rgba(18, 8, 28, 0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  heroTextLight: {
    color: '#1D1A26',
    textShadowColor: 'rgba(255, 255, 255, 0.72)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  mottoBlock: {
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 5,
  },
  mottoEyebrow: {
    ...fonts.roundedSemiBold,
    fontSize: 12,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  mottoHeadline: {
    ...fonts.roundedBold,
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.35,
    textAlign: 'center',
    maxWidth: 330,
  },
  mottoChip: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mottoChipText: {
    ...fonts.sansSemiBold,
    fontSize: 12,
    letterSpacing: -0.1,
  },
  heroArtworkSpacer: {
    flex: 1,
    minHeight: 112,
  },
  searchPill: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 10,
  },
  searchPillLight: {
    shadowColor: '#1B1726',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 4,
  },
  searchPillDark: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.36,
    shadowRadius: 16,
    elevation: 5,
  },
  searchPillText: {
    ...fonts.sansMedium,
    flex: 1,
    fontSize: 16,
    color: '#3A3A3C',
  },
  sectionsWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  sectionHeader: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginTop: 18,
    marginBottom: 7,
    marginLeft: 14,
  },
  cardGroup: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowIconWrap: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    ...fonts.sansMedium,
    flex: 1,
    fontSize: 16,
  },
  rowTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '48%',
  },
  rowDetail: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    flexShrink: 1,
  },
  rowBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: '#D64545',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBadgeText: {
    ...fonts.sansBold,
    fontSize: 12,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  guestCard: {
    marginTop: 14,
    borderRadius: 18,
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: 8,
  },
  guestIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  guestTitle: {
    ...fonts.roundedSemiBold,
    fontSize: 18,
    textAlign: 'center',
  },
  guestSub: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 300,
  },
  guestCta: {
    marginTop: 8,
    height: 44,
    paddingHorizontal: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCtaText: {
    ...fonts.sansSemiBold,
    fontSize: 15,
  },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  stickyBorder: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  stickyTitleWrap: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
  },
});
