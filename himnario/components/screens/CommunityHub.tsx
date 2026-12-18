/**
 * CommunityHub (`/(tabs)/community`) — Dedicated 5th tab ("Iglesia" / "Church").
 *
 * Features:
 * - Stretchy full-bleed Templo Mayor SVG hero extending seamlessly behind the status bar
 *   (zero overscroll gap/spinner, 120Hz parallax, generous sky headroom above the crown,
 *   centered motto + "Read identity & purpose" chip, melting softly into the page surface).
 * - Web-inspired live Apple Maps Bento Card showing verified church pins & user's home
 *   church -> 1-tap open into `/churches`.
 * - 1-tap inset-grouped hub for Comunidad (Amistades, Notificaciones with live badges),
 *   Mi Servicio y Perfil (Mi iglesia, Ministerio, Coro, Bloqueados), and Admin Moderation.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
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
import { useAuth, computeUserInitials } from '../../context/AuthContext';
import { useNowPlaying } from '../../context/NowPlayingContext';
import { useFriends } from '../../utils/friendsStore';
import { useNotifications } from '../../utils/notificationsStore';
import { useApprovedChoirs } from '../../utils/choirsStore';
import { useCommunityApi } from '../../utils/communityApi';
import { MINISTRIES, choirDisplayName } from '../../data/communityRules';
import { churchDisplayName } from '../../utils/churchName';
import * as Haptics from '../../utils/haptics';
import TemploMayorArtwork from '../TemploMayorArtwork';
import AppMenuIcon from '../AppMenuIcon';
import GlassSurface from '../GlassSurface';
import CommunityChatShowcaseCard from '../CommunityChatShowcaseCard';
import UserAvatar from '../UserAvatar';
import TabSwipeWrapper from '../TabSwipeWrapper';

const IS_IOS = Platform.OS === 'ios';
const IS_IPAD = IS_IOS && Boolean((Platform as any).isPad);

const CHURCH_PIN_IMG = require('../../assets/images/church-pin.png');
const CHURCH_PIN_SELECTED_IMG = require('../../assets/images/church-pin-selected.png');

interface PreviewChurch {
  id: string;
  name: string;
  lat: number;
  lng: number;
  city?: string | null;
  state?: string | null;
}

const DEFAULT_MAP_REGION: Region = {
  latitude: 30.0,
  longitude: -107.0,
  latitudeDelta: 24,
  longitudeDelta: 26,
};

let cachedPreviewChurches: PreviewChurch[] | null = null;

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
          <Text style={[styles.rowDetail, { color: mutedColor }]} numberOfLines={1}>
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
  const { user, openAuthSheet } = useAuth();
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
  const api = useCommunityApi();

  const es = language !== 'en';
  const scrollViewRef = useRef<any>(null);
  const mapRef = useRef<MapView | null>(null);
  const scrollY = useSharedValue(0);
  const [previewChurches, setPreviewChurches] = useState<PreviewChurch[]>(
    cachedPreviewChurches ?? [],
  );

  const hasMiniPlayer = Boolean(currentHymnId) && !showFullPlayer;
  const bottomClearance = Math.max(insets.bottom, 20) + (hasMiniPlayer ? 148 : 104);
  const ipadTopOffset = IS_IPAD ? 48 : 0;
  // Tall, airy hero leaves generous open sky above the Templo Mayor roof crown
  const heroHeight = Math.max(516, Math.round(insets.top + ipadTopOffset + 456));

  // Silently keep community badges fresh when focusing this tab (no jarring pull-to-refresh gap)
  useFocusEffect(
    useCallback(() => {
      if (user) {
        void refreshFriends();
        void refreshNotifications();
      }
    }, [user, refreshFriends, refreshNotifications]),
  );

  // Load verified churches once for the live Map Bento Card
  useEffect(() => {
    if (cachedPreviewChurches && cachedPreviewChurches.length > 0) return;
    let cancelled = false;
    void api<{ churches?: PreviewChurch[] }>('/churches')
      .then((res) => {
        if (cancelled) return;
        const valid = (res.churches || []).filter(
          (c) =>
            typeof c.lat === 'number' &&
            typeof c.lng === 'number' &&
            Number.isFinite(c.lat) &&
            Number.isFinite(c.lng),
        );
        cachedPreviewChurches = valid;
        setPreviewChurches(valid);
      })
      .catch(() => {
        // Non-blocking: card still renders map & opens full directory cleanly
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  // Compute balanced regional framing with generous margins so pins sit in the
  // optical center clear of both top-right glass badge and bottom card melt gradient.
  const mapRegion = useMemo<Region>(() => {
    if (previewChurches.length >= 2) {
      const lats = previewChurches.map((c) => c.lat);
      const lngs = previewChurches.map((c) => c.lng);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);
      const latDelta = Math.max(8.8, (maxLat - minLat) * 2.15);
      const lngDelta = Math.max(8.8, (maxLng - minLng) * 2.15);
      return {
        // Shift viewport center subtly south so pins lift cleanly above the bottom fade
        latitude: (minLat + maxLat) / 2 - latDelta * 0.05,
        longitude: (minLng + maxLng) / 2,
        latitudeDelta: latDelta,
        longitudeDelta: lngDelta,
      };
    }
    if (previewChurches.length === 1) {
      return {
        latitude: previewChurches[0].lat - 0.18,
        longitude: previewChurches[0].lng,
        latitudeDelta: 4.2,
        longitudeDelta: 4.2,
      };
    }
    return DEFAULT_MAP_REGION;
  }, [previewChurches]);

  useEffect(() => {
    mapRef.current?.animateToRegion(mapRegion, 350);
  }, [mapRegion]);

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

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  // Seamless stretchy overscroll (like Hallow) + gentle parallax on scroll down
  const artworkAnimStyle = useAnimatedStyle(() => {
    const y = scrollY.value;
    if (y < 0) {
      const stretch = 1 + Math.min(-y, 260) / heroHeight;
      return {
        opacity: 1,
        transform: [{ translateY: y * 0.5 }, { scale: stretch }],
      };
    }
    const translateY = interpolate(
      y,
      [0, heroHeight],
      [0, heroHeight * 0.2],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      y,
      [0, heroHeight * 0.78, heroHeight],
      [1, 0.9, 0.42],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ translateY }, { scale: 1 }],
    };
  });

  // Gently fade hero text out as user scrolls so it never collides behind the Dynamic Island
  const heroOverlayAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [8, 108], [1, 0], Extrapolation.CLAMP),
    transform: [
      {
        translateY: interpolate(scrollY.value, [0, 108], [0, -10], Extrapolation.CLAMP),
      },
    ],
  }));

  // Floating sticky header fades in cleanly as the hero text clears
  const stickyHeaderAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [96, 160],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const stickyTitleAnimStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [96, 160],
          [6, 0],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  // Surface tokens — pageBg MUST match TemploMayorArtwork fadeToColor for zero seam
  const skyTopColor = isDarkMode ? '#1F132B' : '#D6E2F0';
  const pageBg = isDarkMode ? '#000000' : IS_IOS ? '#F2F2F7' : '#FAF7F2';
  const cardBg = isDarkMode ? '#1C1C1E' : '#FFFFFF';
  const cardBgTransparent = isDarkMode ? 'rgba(28,28,30,0)' : 'rgba(255,255,255,0)';
  const cardBorder = isDarkMode
    ? 'rgba(255,255,255,0.10)'
    : 'rgba(0,0,0,0.06)';
  const mapCtaBg = isDarkMode ? '#FDF9F2' : theme.primary;
  const mapCtaInk = isDarkMode ? '#141211' : theme.onPrimary;
  const mapCountLabel =
    previewChurches.length === 1
      ? t.churchTabMapCount_one
      : t.churchTabMapCount_other.replace('{n}', String(previewChurches.length));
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

  const openSelfPreview = (mode: 'friend' | 'public') => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push({
      pathname: '/member/[id]',
      params: { id: user.id, preview: mode },
    } as any);
  };

  const userDisplayName = user ? user.displayName || user.email.split('@')[0] : '';
  const userInitials = user
    ? user.initials || computeUserInitials(user.displayName, user.email)
    : '';
  const hasDirectoryVisibility = Boolean(
    user &&
      (user.showChurchLocation ||
        user.suggestToChurchMembers ||
        user.directoryVisibleToAll),
  );
  const visibilityPart = !hasDirectoryVisibility
    ? t.churchTabProfileHiddenDirectory
    : user?.churchName
      ? t.churchTabProfileVisibleIn.replace('{church}', churchDisplayName(user.churchName))
      : t.churchTabProfileVisibleGeneral;
  const favoritesPart = user?.shareFavoritesWithFriends
    ? t.churchTabProfileFavoritesOn
    : t.churchTabProfileFavoritesOff;
  const liveVisibilityLine = `${visibilityPart} · ${favoritesPart}`;
  const friendsRowDetail =
    friendsLists.incoming.length > 0
      ? friendsLists.incoming.length === 1
        ? t.friendsPendingSubtitle_one
        : t.friendsPendingSubtitle_other.replace('{n}', String(friendsLists.incoming.length))
      : String(friendsLists.friends.length);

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
        contentContainerStyle={{ flexGrow: 1, paddingBottom: bottomClearance }}
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        bounces={true}
      >
        {/* Seamless sky extension above y=0 so rubber-band pull-down never shows a grey/white gap */}
        <View
          pointerEvents="none"
          style={[styles.overscrollSkyCap, { backgroundColor: skyTopColor }]}
        />

        {/* ─── Full-Bleed Stretchy Templo Mayor Hero (bleeds behind status bar + melts cleanly into pageBg) ─── */}
        <View
          style={[
            styles.heroStage,
            {
              height: heroHeight,
              backgroundColor: skyTopColor,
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

          {/* Hero Foreground: Top Title + Sky Motto positioned strictly above the Templo Mayor roof */}
          <Reanimated.View
            style={[
              styles.heroOverlay,
              IS_IPAD && styles.tabletCenter,
              { paddingTop: insets.top + ipadTopOffset + 6 },
              heroOverlayAnimStyle,
            ]}
          >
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
                      : 'rgba(255,255,255,0.74)',
                    borderColor: isDarkMode
                      ? 'rgba(255,255,255,0.22)'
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
          </Reanimated.View>
        </View>

        {/* ─── Content Below the Seamless Hero Melt ─── */}
        <View style={[styles.sectionsWrap, IS_IPAD && styles.tabletCenter]}>
          {/* 1. Apple Maps Muted Bento Card (Verified Congregations -> /churches) */}
          <Pressable
            onPress={openChurchesMap}
            accessibilityRole="button"
            accessibilityLabel={t.churchTabSearchPlaceholder}
            style={({ pressed }) => [
              styles.mapBentoCard,
              {
                backgroundColor: cardBg,
                borderColor: cardBorder,
              },
              isDarkMode ? styles.cardShadowDark : styles.cardShadowLight,
              pressed && { opacity: 0.94, transform: [{ scale: 0.988 }] },
            ]}
          >
            <View style={styles.mapCanvasWrap} pointerEvents="none">
              <MapView
                ref={mapRef}
                style={StyleSheet.absoluteFill}
                initialRegion={mapRegion}
                mapType={IS_IOS ? 'mutedStandard' : 'standard'}
                userInterfaceStyle={isDarkMode ? 'dark' : 'light'}
                mapPadding={{ top: 14, right: 14, bottom: 26, left: 14 }}
                showsBuildings
                showsPointsOfInterests={false}
                scrollEnabled={false}
                zoomEnabled={false}
                rotateEnabled={false}
                pitchEnabled={false}
                showsCompass={false}
                showsScale={false}
                showsUserLocation={false}
                toolbarEnabled={false}
                liteMode={Platform.OS === 'android'}
              >
                {previewChurches.slice(0, 60).map((ch) => {
                  const isHome = Boolean(user?.churchId && ch.id === user.churchId);
                  return (
                    <Marker
                      key={ch.id}
                      coordinate={{ latitude: ch.lat, longitude: ch.lng }}
                      anchor={{ x: 0.5, y: 0.88 }}
                      tracksViewChanges={false}
                      zIndex={isHome ? 20 : 1}
                    >
                      <View collapsable={false}>
                        <Image
                          source={isHome ? CHURCH_PIN_SELECTED_IMG : CHURCH_PIN_IMG}
                          style={{ width: isHome ? 36 : 30, height: isHome ? 32 : 27 }}
                          resizeMode="contain"
                          fadeDuration={0}
                        />
                      </View>
                    </Marker>
                  );
                })}
              </MapView>

              {/* Soft bottom melt from muted map directly into card footer (Apple Weather / Place Card polish) */}
              <LinearGradient
                colors={[cardBgTransparent, cardBg]}
                locations={[0, 1]}
                style={styles.mapBottomFade}
                pointerEvents="none"
              />

              {/* Compact top-right live count glass chip (clear of coastline & pins) */}
              {previewChurches.length > 0 ? (
                <GlassSurface
                  glassEffectStyle="regular"
                  intensity={70}
                  tonalColor={
                    isDarkMode ? 'rgba(28,28,32,0.84)' : 'rgba(255,255,255,0.88)'
                  }
                  style={[
                    styles.mapCountChip,
                    {
                      borderColor: isDarkMode
                        ? 'rgba(255,255,255,0.16)'
                        : 'rgba(0,0,0,0.08)',
                      backgroundColor: IS_IOS
                        ? undefined
                        : isDarkMode
                          ? 'rgba(28,28,32,0.88)'
                          : 'rgba(255,255,255,0.92)',
                    },
                  ]}
                >
                  <View style={styles.mapLiveDot} />
                  <Text
                    style={[
                      styles.mapCountText,
                      { color: isDarkMode ? '#FFFFFF' : '#1C1C1E' },
                    ]}
                    numberOfLines={1}
                  >
                    {mapCountLabel}
                  </Text>
                </GlassSurface>
              ) : null}
            </View>

            {/* Seamless Bento Footer */}
            <View style={styles.mapBentoFoot}>
              <View style={styles.mapFootTextCol}>
                <View style={styles.mapFootEyebrowRow}>
                  <View
                    style={[
                      styles.mapEyebrowDot,
                      { backgroundColor: isDarkMode ? '#F4C7C9' : theme.primary },
                    ]}
                  />
                  <Text
                    style={[
                      styles.mapFootEyebrow,
                      { color: isDarkMode ? '#F4C7C9' : theme.primary },
                    ]}
                    numberOfLines={1}
                  >
                    {t.churchTabMapBadge}
                  </Text>
                </View>
                <Text
                  style={[styles.mapFootTitle, { color: textColor }]}
                  numberOfLines={1}
                >
                  {t.churchTabSearchPlaceholder}
                </Text>
                <Text
                  style={[styles.mapFootSub, { color: mutedColor }]}
                  numberOfLines={1}
                >
                  {user?.churchName
                    ? `${t.churchTabYourChurchPrefix} · ${churchDisplayName(user.churchName)}`
                    : t.churchTabMapSubtitle}
                </Text>
              </View>

              <View style={[styles.mapOpenPill, { backgroundColor: mapCtaBg }]}>
                <Text style={[styles.mapOpenPillText, { color: mapCtaInk }]}>
                  {t.churchTabExplore}
                </Text>
                <AppMenuIcon
                  ios="arrow.up.right"
                  android="north-east"
                  size={12}
                  containerSize={14}
                  weight="bold"
                  color={mapCtaInk}
                />
              </View>
            </View>
          </Pressable>

          {/* 2. Live Community, Hymn Chat & Testimonies Showcase */}
          <CommunityChatShowcaseCard
            cardBg={cardBg}
            cardBorder={cardBorder}
            textColor={textColor}
            mutedColor={mutedColor}
            sectionLabelColor={sectionLabelColor}
            dividerColor={dividerColor}
          />

          {/* 3. Comunidad & Mi Servicio y Perfil (or Guest Sign-In Card) */}
          {user ? (
            <>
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
                  detail={friendsRowDetail}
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

              {/* Live "Cómo te ven otros" Identity Preview Card */}
              <Text style={[styles.sectionHeader, { color: sectionLabelColor }]}>
                {t.churchTabHowOthersSeeYou}
              </Text>
              <View
                style={[
                  styles.profilePreviewCard,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <Pressable
                  onPress={() => openSelfPreview('friend')}
                  accessibilityRole="button"
                  accessibilityLabel={t.profileViewAsAction}
                  style={({ pressed }) => [
                    styles.profilePreviewTop,
                    pressed && {
                      backgroundColor: isDarkMode
                        ? 'rgba(255,255,255,0.05)'
                        : 'rgba(110,22,25,0.04)',
                    },
                  ]}
                >
                  <UserAvatar
                    uri={user.avatarUrl}
                    initials={userInitials}
                    size={46}
                    fontSize={16}
                    backgroundColor={isDarkMode ? '#2A2527' : theme.primary}
                    textColor="#FFFFFF"
                  />
                  <View style={styles.profilePreviewMeta}>
                    <View style={styles.profilePreviewNameRow}>
                      <Text
                        numberOfLines={1}
                        style={[styles.profilePreviewName, { color: textColor }]}
                      >
                        {userDisplayName}
                      </Text>
                      {user.badgeVerified ? (
                        <AppMenuIcon
                          ios="checkmark.seal.fill"
                          android="verified"
                          size={14}
                          containerSize={16}
                          color={isDarkMode ? '#E8B4B6' : theme.primary}
                        />
                      ) : null}
                    </View>
                    <Text
                      numberOfLines={2}
                      style={[styles.profilePreviewSub, { color: mutedColor }]}
                    >
                      {liveVisibilityLine}
                    </Text>
                  </View>
                  <AppMenuIcon
                    ios="chevron.right"
                    android="chevron-right"
                    size={13}
                    containerSize={16}
                    weight="semibold"
                    color={isDarkMode ? 'rgba(235,235,245,0.34)' : 'rgba(60,60,67,0.34)'}
                  />
                </Pressable>

                <View style={[styles.profilePreviewDivider, { backgroundColor: dividerColor }]} />

                <View style={styles.profilePreviewBtnRow}>
                  <Pressable
                    onPress={() => openSelfPreview('friend')}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.previewFriendBtn,
                      {
                        backgroundColor: mapCtaBg,
                        opacity: pressed ? 0.84 : 1,
                      },
                    ]}
                  >
                    <AppMenuIcon
                      ios="person.2.fill"
                      android="people"
                      size={14}
                      containerSize={16}
                      weight="semibold"
                      color={mapCtaInk}
                    />
                    <Text
                      numberOfLines={1}
                      style={[styles.previewActionText, { color: mapCtaInk }]}
                    >
                      {t.profilePreviewAsFriend}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => openSelfPreview('public')}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.previewPublicBtn,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.07)'
                          : 'rgba(22,20,18,0.045)',
                        borderColor: dividerColor,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <AppMenuIcon
                      ios="globe"
                      android="public"
                      size={14}
                      containerSize={16}
                      weight="medium"
                      color={textColor}
                    />
                    <Text
                      numberOfLines={1}
                      style={[styles.previewActionText, { color: textColor }]}
                    >
                      {t.profilePreviewAsPublic}
                    </Text>
                  </Pressable>
                </View>
              </View>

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

          {/* 3. Administración (Strictly gated for Admin) */}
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
        <View style={[styles.stickyBorder, { backgroundColor: dividerColor }]} />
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
  overscrollSkyCap: {
    position: 'absolute',
    top: -600,
    left: 0,
    right: 0,
    height: 606,
  },
  heroStage: {
    width: '100%',
    overflow: 'visible',
    position: 'relative',
  },
  heroOverlay: {
    paddingHorizontal: 20,
    alignItems: 'stretch',
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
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
    marginTop: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mottoChipText: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
  sectionsWrap: {
    paddingHorizontal: 16,
    marginTop: -6,
  },
  // Apple Maps Muted Bento Card
  mapBentoCard: {
    borderRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardShadowLight: {
    shadowColor: '#1B1726',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  cardShadowDark: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.42,
    shadowRadius: 18,
    elevation: 4,
  },
  mapCanvasWrap: {
    width: '100%',
    height: 214,
    position: 'relative',
    overflow: 'hidden',
  },
  mapBottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 44,
  },
  mapCountChip: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  mapLiveDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
    backgroundColor: '#30A46C',
  },
  mapCountText: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    letterSpacing: -0.1,
    fontVariant: ['tabular-nums'],
  },
  mapBentoFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 15,
  },
  mapFootTextCol: {
    flex: 1,
    gap: 2,
  },
  mapFootEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 1,
  },
  mapEyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  mapFootEyebrow: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.35,
    textTransform: 'uppercase',
  },
  mapFootTitle: {
    ...fonts.roundedBold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  mapFootSub: {
    ...fonts.sansRegular,
    fontSize: 13.5,
  },
  mapOpenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    flexShrink: 0,
  },
  mapOpenPillText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  sectionHeader: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginTop: 22,
    marginBottom: 7,
    marginLeft: 14,
  },
  cardGroup: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  profilePreviewCard: {
    borderRadius: 18,
    borderCurve: 'continuous',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  profilePreviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  profilePreviewMeta: {
    flex: 1,
    gap: 3,
  },
  profilePreviewNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  profilePreviewName: {
    ...fonts.sansSemiBold,
    fontSize: 16,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  profilePreviewSub: {
    ...fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
  },
  profilePreviewDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 15,
  },
  profilePreviewBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  previewFriendBtn: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  previewPublicBtn: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  previewActionText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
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
    marginTop: 18,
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
