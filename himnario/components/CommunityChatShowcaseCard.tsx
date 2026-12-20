/**
 * CommunityChatShowcaseCard — Editorial full-bleed horizontal swipeable SVG card carousel
 * for "Comunidad y Testimonios" inside the Iglesia tab (`CommunityHub.tsx`).
 *
 * Mirrors the clean Light & Dark editorial plan-carousel rhythm:
 * - Serif section heading (`Comunidad y Testimonios`) + `Ver todo` action
 * - Full-bleed horizontally swipeable landscape SVG illustration cards
 *   (`Testimonios` -> `Himnos` -> `Peticiones`) with smooth magnetic snapping and next-card peek
 * - Live top-right message-count badge on each card + 1-tap launch straight into that channel's chat
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { strings, useLanguage } from '../context/LanguageContext';
import { useCommunityApi, type VerseSummary } from '../utils/communityApi';
import {
  COMMUNITY_CHANNELS,
  type CommunityChatChannelId,
} from '../utils/communityChat';
import * as Haptics from '../utils/haptics';
import CommunityChannelArtwork from './CommunityChannelArtwork';

const IS_IPAD = Platform.OS === 'ios' && Boolean((Platform as any).isPad);
const CARD_GAP = 12;
const SECTION_GUTTER = 16;

// Lightweight in-memory count cache so carousel badges stay instant across tab switches
const summaryCountCache = new Map<
  CommunityChatChannelId,
  { count: number; fetchedAt: number }
>();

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

function getChannelTagline(id: CommunityChatChannelId, t: typeof strings.es): string {
  switch (id) {
    case 'church-testimonios':
      return t.churchChatCardSubTestimonios;
    case 'church-himnos':
      return t.churchChatCardSubHimnos;
    case 'church-oracion':
      return t.churchChatCardSubOracion;
  }
}

export interface CommunityChatShowcaseCardProps {
  cardBg: string;
  cardBorder: string;
  textColor: string;
  mutedColor: string;
  sectionLabelColor: string;
  dividerColor: string;
  onCarouselTouchChange?: (active: boolean) => void;
}

export default function CommunityChatShowcaseCard({
  textColor,
  onCarouselTouchChange,
}: CommunityChatShowcaseCardProps) {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const api = useCommunityApi();

  const [activeIndex, setActiveIndex] = useState(0);
  const [counts, setCounts] = useState<Partial<Record<CommunityChatChannelId, number>>>(() => {
    const initial: Partial<Record<CommunityChatChannelId, number>> = {};
    for (const ch of COMMUNITY_CHANNELS) {
      const hit = summaryCountCache.get(ch.id);
      if (hit) initial[ch.id] = hit.count;
    }
    return initial;
  });
  const fetchSeqRef = useRef(0);

  useEffect(() => {
    const now = Date.now();
    const allFresh = COMMUNITY_CHANNELS.every((ch) => {
      const hit = summaryCountCache.get(ch.id);
      return Boolean(hit && now - hit.fetchedAt < 45_000);
    });
    if (allFresh) return;

    let cancelled = false;
    const seq = ++fetchSeqRef.current;

    void Promise.all(
      COMMUNITY_CHANNELS.map(async (ch) => {
        const res = await api<VerseSummary>(`/verses/${ch.id}/summary`).catch(() => null);
        const count = typeof res?.commentsCount === 'number' ? res.commentsCount : null;
        return { id: ch.id, count };
      }),
    )
      .then((results) => {
        if (cancelled || seq !== fetchSeqRef.current) return;
        const next: Partial<Record<CommunityChatChannelId, number>> = {};
        for (const r of results) {
          if (r.count !== null) {
            summaryCountCache.set(r.id, { count: r.count, fetchedAt: Date.now() });
            next[r.id] = r.count;
          }
        }
        if (Object.keys(next).length > 0) {
          setCounts((prev) => ({ ...prev, ...next }));
        }
      })
      .catch(() => {
        // Non-blocking: cards still open full chat immediately
      });

    return () => {
      cancelled = true;
    };
  }, [api]);

  const openChat = useCallback(
    (channel: CommunityChatChannelId) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      router.push({
        pathname: '/community-chat',
        params: { channel },
      } as any);
    },
    [router],
  );

  // Landscape editorial proportions matching the reference screenshots (~72% viewport width so next card peeks cleanly)
  const effectiveWidth = IS_IPAD ? Math.min(windowWidth, 680) : windowWidth;
  const cardWidth = Math.max(246, Math.min(296, Math.round(effectiveWidth * 0.72)));
  const cardHeight = Math.round(cardWidth * 0.62);
  const snapInterval = cardWidth + CARD_GAP;

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.max(
        0,
        Math.min(COMMUNITY_CHANNELS.length - 1, Math.round(x / snapInterval)),
      );
      setActiveIndex(idx);
    },
    [snapInterval],
  );

  const seeAllColor = isDarkMode ? '#E8B4B6' : theme.primary;
  const activeChannelId = COMMUNITY_CHANNELS[activeIndex]?.id ?? 'church-testimonios';

  return (
    <View style={styles.sectionWrap}>
      {/* Editorial Serif Section Header + See All */}
      <View style={styles.headerRow}>
        <Text
          style={[styles.sectionTitle, { color: textColor }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.86}
        >
          {t.churchChatSectionHeader}
        </Text>
        <Pressable
          onPress={() => openChat(activeChannelId)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t.churchChatSeeAll}
          style={({ pressed }) => [styles.seeAllBtn, pressed && { opacity: 0.6 }]}
        >
          <Text style={[styles.seeAllText, { color: seeAllColor }]}>
            {t.churchChatSeeAll}
          </Text>
        </Pressable>
      </View>

      {/* Full-Bleed Horizontal Swipeable SVG Illustration Carousel */}
      <View
        accessibilityRole="tablist"
        style={[styles.carouselBleed, IS_IPAD && styles.carouselNoBleed]}
        onTouchStart={() => onCarouselTouchChange?.(true)}
        onTouchEnd={() => onCarouselTouchChange?.(false)}
        onTouchCancel={() => onCarouselTouchChange?.(false)}
      >
        <ScrollView
          horizontal
          scrollEnabled
          bounces
          alwaysBounceHorizontal
          directionalLockEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          snapToInterval={snapInterval}
          snapToAlignment="start"
          decelerationRate="fast"
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          contentContainerStyle={[
            styles.carouselContent,
            IS_IPAD && styles.carouselContentTablet,
          ]}
        >
          {COMMUNITY_CHANNELS.map((ch, idx) => {
            const label = getChannelLabel(ch.id, t);
            const tagline = getChannelTagline(ch.id, t);
            const count = counts[ch.id] ?? 0;
            const badgeText =
              count > 0
                ? count === 1
                  ? t.churchChatMessagesCount_one
                  : t.churchChatMessagesCount_other.replace('{n}', String(count))
                : t.churchChatJoinBadge;

            const isLightAlabasterCard =
              ch.id === 'church-testimonios' && !isDarkMode;
            const titleColor = isLightAlabasterCard ? '#2B1415' : '#FDF9F2';
            const eyebrowColor = isLightAlabasterCard
              ? 'rgba(74,20,23,0.72)'
              : 'rgba(253,249,242,0.74)';
            const subtitleColor = isLightAlabasterCard
              ? 'rgba(56,34,36,0.78)'
              : 'rgba(253,249,242,0.82)';
            const badgeBg = isLightAlabasterCard
              ? 'rgba(255,255,255,0.88)'
              : isDarkMode
                ? 'rgba(0,0,0,0.42)'
                : 'rgba(255,255,255,0.20)';
            const badgeInk = isLightAlabasterCard ? '#4A1417' : '#FDF9F2';
            const cardStroke = isDarkMode
              ? 'rgba(255,255,255,0.12)'
              : isLightAlabasterCard
                ? 'rgba(74,20,23,0.09)'
                : 'rgba(0,0,0,0.08)';

            return (
              <Pressable
                key={ch.id}
                onPress={() => openChat(ch.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeIndex === idx }}
                accessibilityLabel={`${label} — ${tagline}`}
                style={({ pressed }) => [
                  styles.cardShadowWrap,
                  { width: cardWidth, height: cardHeight },
                  isDarkMode ? styles.shadowDark : styles.shadowLight,
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={[styles.cardInner, { borderColor: cardStroke }]}>
                  {/* Full-Bleed Cross-Free Editorial SVG Illustration */}
                  <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <CommunityChannelArtwork
                      channelId={ch.id}
                      isDarkMode={isDarkMode}
                      variant="banner"
                      width={cardWidth}
                      height={cardHeight}
                    />
                  </View>

                  {/* Top-Right Status / Activity Pill (mirrors "90 DAYS" / "365 DAYS") */}
                  <View style={styles.badgeRow} pointerEvents="none">
                    <View style={[styles.badgePill, { backgroundColor: badgeBg }]}>
                      <Text
                        style={[styles.badgeText, { color: badgeInk }]}
                        numberOfLines={1}
                      >
                        {badgeText}
                      </Text>
                    </View>
                  </View>

                  {/* Editorial Serif Title & Concise Tagline */}
                  <View style={styles.textBlock} pointerEvents="none">
                    <Text
                      style={[styles.cardEyebrow, { color: eyebrowColor }]}
                      numberOfLines={1}
                    >
                      {t.churchChatTitle}
                    </Text>
                    <Text
                      style={[styles.cardTitle, { color: titleColor }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.82}
                    >
                      {label}
                    </Text>
                    <Text
                      style={[styles.cardSubtitle, { color: subtitleColor }]}
                      numberOfLines={2}
                    >
                      {tagline}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: {
    marginTop: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    flex: 1,
    ...fonts.bold,
    fontSize: 21,
    letterSpacing: -0.35,
  },
  seeAllBtn: {
    flexShrink: 0,
    paddingVertical: 2,
  },
  seeAllText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    letterSpacing: -0.1,
  },
  carouselBleed: {
    marginHorizontal: -SECTION_GUTTER,
  },
  carouselNoBleed: {
    marginHorizontal: 0,
  },
  carouselContent: {
    paddingHorizontal: SECTION_GUTTER,
    paddingTop: 2,
    paddingBottom: 12,
    gap: CARD_GAP,
  },
  carouselContentTablet: {
    paddingHorizontal: 0,
  },
  cardShadowWrap: {
    borderRadius: 20,
    borderCurve: 'continuous',
  },
  cardInner: {
    flex: 1,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.975 }],
  },
  shadowLight: {
    shadowColor: '#1B1726',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 3,
  },
  shadowDark: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.36,
    shadowRadius: 18,
    elevation: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 999,
  },
  badgeText: {
    ...fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontVariant: ['tabular-nums'],
  },
  textBlock: {
    maxWidth: '64%',
    gap: 2,
  },
  cardEyebrow: {
    ...fonts.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  cardTitle: {
    ...fonts.bold,
    fontSize: 27,
    lineHeight: 31,
    letterSpacing: -0.6,
  },
  cardSubtitle: {
    ...fonts.sansMedium,
    fontSize: 13,
    lineHeight: 17.5,
    marginTop: 2,
  },
});
