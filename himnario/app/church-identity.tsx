/**
 * ChurchIdentityScreen — Full-screen editorial reading page for
 * "Name, Motto, Foundation & Purpose" / "Nombre, Lema, Fundamento y Finalidad".
 *
 * Styled like a calm printed hymnal preface / Apple Books essay:
 * - Unified archival paper surface (zero dashboard cards, zero icon badges, zero callout boxes)
 * - Floating Liquid Glass close button + scroll-triggered frosted header title
 * - Quiet table-of-contents chapter jump row (Nombre · Lema · Fundamento · Finalidad)
 * - Preserves 100% verbatim doctrinal text from LanguageContext
 */
import React, { useCallback, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import GlassCloseButton from '../components/GlassCloseButton';
import { useLanguage } from '../context/LanguageContext';
import { useNowPlaying } from '../context/NowPlayingContext';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import * as Haptics from '../utils/haptics';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';

const IS_IOS = Platform.OS === 'ios';
const IS_IPAD = IS_IOS && Boolean((Platform as any).isPad);
const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV'] as const;

export default function ChurchIdentityScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { currentHymnId } = useNowPlaying();
  const { reduceTransparency } = useAccessibilityPrefs();

  const scrollRef = useRef<any>(null);
  const sectionOffsets = useRef<Record<string, number>>({});
  const [headerHeight, setHeaderHeight] = useState(0);
  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const compactHeaderBgStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [36, 92], [0, 1], Extrapolation.CLAMP),
  }));

  const compactTitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [56, 108], [0, 1], Extrapolation.CLAMP),
    transform: [
      {
        translateY: interpolate(scrollY.value, [56, 108], [6, 0], Extrapolation.CLAMP),
      },
    ],
  }));

  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  }, [router]);

  const sections = [
    { key: 'name', numeral: ROMAN_NUMERALS[0], title: t.doctrineName, body: t.doctrineNameBody },
    { key: 'motto', numeral: ROMAN_NUMERALS[1], title: t.doctrineMotto, body: t.doctrineMottoBody },
    { key: 'foundation', numeral: ROMAN_NUMERALS[2], title: t.doctrineFoundation, body: t.doctrineFoundationBody },
    { key: 'purpose', numeral: ROMAN_NUMERALS[3], title: t.doctrinePurpose, body: t.doctrinePurposeBody },
  ] as const;

  const headerTopPad = insets.top + (IS_IOS ? 8 : 12);
  const topClearance = Math.max(headerHeight, headerTopPad + 48) + 12;

  const jumpToSection = useCallback(
    (key: string) => {
      const targetY = sectionOffsets.current[key];
      if (typeof targetY !== 'number') return;
      Haptics.selectionAsync();
      const topOffset = Math.max(headerHeight, insets.top + 56) + 8;
      scrollRef.current?.scrollTo({
        y: Math.max(0, topClearance + targetY - topOffset),
        animated: true,
      });
    },
    [headerHeight, insets.top, topClearance],
  );

  // Archival paper palette (calm, book-like, zero card clutter)
  const pageBg = isDarkMode ? '#0F0E0E' : '#FCF9F4';
  const inkHeading = isDarkMode ? '#F7F3EC' : '#161210';
  const inkBody = isDarkMode ? 'rgba(242,237,228,0.88)' : '#28221F';
  const inkMuted = isDarkMode ? 'rgba(235,228,218,0.56)' : '#6F655E';
  const ruleColor = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(28,22,18,0.11)';
  const accentQuiet = isDarkMode ? '#D8A39D' : theme.primary;
  const bottomClearance = Math.max(insets.bottom, 24) + (currentHymnId ? 96 : 36);

  // Split Scripture epigraph purely on newline for typographic hierarchy (verbatim text preserved)
  const verseLines = t.doctrineVerse.split('\n');
  const verseQuote = verseLines[0] ?? t.doctrineVerse;
  const verseRef = verseLines.slice(1).join('\n');

  return (
    <View style={[styles.root, { backgroundColor: pageBg }]}>
      <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
        <Reanimated.ScrollView
          ref={scrollRef as any}
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={true}
          indicatorStyle={isDarkMode ? 'white' : 'black'}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: topClearance,
              paddingBottom: bottomClearance,
            },
          ]}
        >
          <View style={styles.column}>
            {/* Editorial Title Block */}
            <View style={styles.titleBlock}>
              <Text style={[styles.kicker, { color: accentQuiet }]}>
                {t.homeOurChurchMotto.toUpperCase()}
              </Text>
              <Text style={[styles.pageTitle, { color: inkHeading }]}>
                {t.doctrineModalTitle}
              </Text>
            </View>

            {/* Quiet Table-of-Contents Anchor Bar */}
            <View
              style={[
                styles.tocRow,
                { borderTopColor: ruleColor, borderBottomColor: ruleColor },
              ]}
            >
              {sections.map((sec, idx) => (
                <React.Fragment key={sec.key}>
                  <Pressable
                    onPress={() => jumpToSection(sec.key)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={sec.title}
                    style={({ pressed }) => [styles.tocItem, pressed && { opacity: 0.55 }]}
                  >
                    <Text style={[styles.tocText, { color: inkMuted }]}>{sec.title}</Text>
                  </Pressable>
                  {idx < sections.length - 1 && (
                    <Text style={[styles.tocDot, { color: inkMuted }]} accessible={false}>
                      ·
                    </Text>
                  )}
                </React.Fragment>
              ))}
            </View>

            {/* Preface / Intro Prose (verbatim) */}
            <View style={styles.prefaceBlock}>
              {t.doctrineIntro.split('\n\n').map((para, idx) => (
                <Text key={idx} style={[styles.introParagraph, { color: inkBody }]}>
                  {para}
                </Text>
              ))}
            </View>

            {/* Printed Hymnal Scripture Epigraph (no box, no left accent bar) */}
            <View style={styles.epigraphBlock}>
              <View style={[styles.epigraphRule, { backgroundColor: ruleColor }]} />
              <Text style={[styles.epigraphQuote, { color: inkHeading }]}>
                {verseQuote}
              </Text>
              {verseRef ? (
                <Text style={[styles.epigraphRef, { color: inkMuted }]}>
                  {verseRef}
                </Text>
              ) : null}
              <View style={[styles.epigraphRule, { backgroundColor: ruleColor }]} />
            </View>

            {/* Four Continuous Editorial Chapters (verbatim text, zero cards, zero icon boxes) */}
            {sections.map((sec) => {
              const paragraphs = sec.body.split('\n\n');
              return (
                <View
                  key={sec.key}
                  onLayout={(e) => {
                    sectionOffsets.current[sec.key] = e.nativeEvent.layout.y;
                  }}
                  style={[styles.chapterSection, { borderTopColor: ruleColor }]}
                >
                  <Text style={[styles.chapterNumeral, { color: accentQuiet }]}>
                    {sec.numeral}
                  </Text>
                  <Text style={[styles.chapterTitle, { color: inkHeading }]}>
                    {sec.title}
                  </Text>
                  <View style={styles.chapterParagraphs}>
                    {paragraphs.map((para, pIdx) => (
                      <Text key={pIdx} style={[styles.bodyParagraph, { color: inkBody }]}>
                        {para}
                      </Text>
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        </Reanimated.ScrollView>
      </SafeAreaView>

      {/* Floating Editorial Top Bar (Liquid Glass close button + scroll-reveal title) */}
      <View
        onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
        pointerEvents="box-none"
        style={[styles.floatingHeader, { paddingTop: headerTopPad }]}
      >
        <Reanimated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: ruleColor },
            compactHeaderBgStyle,
          ]}
        >
          {IS_IOS && !reduceTransparency ? (
            <BlurView
              intensity={68}
              tint={isDarkMode ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: isDarkMode
                    ? 'rgba(15,14,14,0.96)'
                    : 'rgba(252,249,244,0.96)',
                },
              ]}
            />
          )}
        </Reanimated.View>

        <View style={styles.headerInner}>
          <GlassCloseButton
            onPress={handleClose}
            accessibilityLabel={t.close}
            size={38}
          />
          <Reanimated.Text
            numberOfLines={1}
            style={[
              styles.compactTitle,
              { color: inkHeading },
              compactTitleStyle,
            ]}
          >
            {t.doctrineModalTitle}
          </Reanimated.Text>
          <View style={styles.headerSpacer} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: IS_IPAD ? 40 : 24,
  },
  column: {
    width: '100%',
    maxWidth: 660,
    alignSelf: 'center',
  },
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingBottom: 10,
    paddingHorizontal: 18,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  compactTitle: {
    flex: 1,
    ...fonts.semiBold,
    fontSize: 16,
    lineHeight: 20,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  headerSpacer: {
    width: 38,
    height: 38,
  },
  titleBlock: {
    paddingTop: 4,
    paddingBottom: 20,
    gap: 8,
  },
  kicker: {
    ...(IS_IOS ? fonts.sansSemiBold : fonts.semiBold),
    fontSize: 11.5,
    letterSpacing: 1.6,
  },
  pageTitle: {
    ...fonts.bold,
    fontSize: IS_IPAD ? 36 : 31,
    lineHeight: IS_IPAD ? 43 : 37,
    letterSpacing: -0.5,
  },
  tocRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 13,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 26,
  },
  tocItem: {
    paddingVertical: 2,
  },
  tocText: {
    ...(IS_IOS ? fonts.sansMedium : fonts.medium),
    fontSize: 14,
    lineHeight: 19,
  },
  tocDot: {
    fontSize: 14,
    opacity: 0.45,
  },
  prefaceBlock: {
    gap: 15,
  },
  introParagraph: {
    ...fonts.regular,
    fontSize: IS_IPAD ? 18 : 17,
    lineHeight: IS_IPAD ? 30 : 28,
  },
  epigraphBlock: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 10,
    marginVertical: 10,
    gap: 12,
  },
  epigraphRule: {
    width: 44,
    height: 1,
  },
  epigraphQuote: {
    ...fonts.regularItalic,
    fontSize: IS_IPAD ? 19 : 17.5,
    lineHeight: IS_IPAD ? 30 : 28,
    textAlign: 'center',
  },
  epigraphRef: {
    ...(IS_IOS ? fonts.sansMedium : fonts.medium),
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  chapterSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 28,
    paddingBottom: 30,
  },
  chapterNumeral: {
    ...(IS_IOS ? fonts.sansSemiBold : fonts.semiBold),
    fontSize: 11.5,
    letterSpacing: 2.2,
    marginBottom: 6,
  },
  chapterTitle: {
    ...fonts.bold,
    fontSize: IS_IPAD ? 27 : 24,
    lineHeight: IS_IPAD ? 33 : 30,
    letterSpacing: -0.35,
    marginBottom: 14,
  },
  chapterParagraphs: {
    gap: 15,
  },
  bodyParagraph: {
    ...fonts.regular,
    fontSize: IS_IPAD ? 17.5 : 16.5,
    lineHeight: IS_IPAD ? 29 : 27,
  },
});
