/**
 * HymnPeekPreview — Featherweight, strictly bounded iOS `<Link.Preview>` card.
 *
 * Why this exists (fixes intermittent iOS long-press crashes in Índice & hymn lists):
 * - Avoids mounting the full 2,600-line `HymnDetail` route (with `PageFlipTransition`,
 *   `GestureDetector`, 20+ Reanimated values, 4 neighbor lyric trees, `Stack.Screen`,
 *   network fetches, and 6 Modals) inside UIKit's `UIContextMenuInteraction` preview.
 * - Uses explicit bounded `width`/`height` + `overflow: 'hidden'` so Yoga can never
 *   measure an unbounded width inside flex-row list containers (Expo Router #53334).
 */
import React, { useMemo } from 'react';
import { Dimensions, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import { DEFAULT_LINE_HEIGHT_MULTIPLIER, useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { getReaderFonts } from '../theme/fonts';
import { useLanguage } from '../context/LanguageContext';
import { renderWordSpacedLine } from '../utils/wordSpacing';
import { estimateAutoFitFontSize, type AutoFitLineCandidate } from '../utils/readerLayoutFit';

const HEADER_LOGO_LIGHT = require('../assets/images/ebp-logo-light-header.png');
const HEADER_LOGO_DARK = require('../assets/images/ebp-logo-dark-header.png');
const CORO_RE = /^((?:\d+\s*(?:er|do|ro|to|ndo|st|nd|rd|th)?\.?\s*)?(?:coro|chorus))[:\s]*/i;

const ALL_HYMNS_BY_ID = new Map<string, any>(
  [...(hymnsData as any[]), ...(estribillosData as any[])].map((item) => [
    String(item.id),
    item,
  ]),
);

function formatChorusLabel(rawLabel: string | undefined, hymnLanguage: 'es' | 'en'): string {
  const fallback = hymnLanguage === 'en' ? 'CHORUS' : 'CORO';
  if (!rawLabel) return fallback;
  const upper = rawLabel.trim().toUpperCase();
  if (hymnLanguage === 'en') {
    return upper
      .replace(/\b1\s*ER\.?\s*CORO\b/, '1ST CHORUS')
      .replace(/\b2\s*DO\.?\s*CORO\b/, '2ND CHORUS')
      .replace(/\b3\s*ER\.?\s*CORO\b/, '3RD CHORUS')
      .replace(/\bCORO\b/, 'CHORUS');
  }
  return upper.replace(/\bCHORUS\b/, 'CORO');
}

function parsePreviewStanzas(lyrics: string, hymnLanguage: 'es' | 'en') {
  let verseCounter = 0;
  return lyrics
    .split('\n\n')
    .slice(0, 4)
    .map((raw) => {
      const trimmed = raw.trimStart();
      const match = trimmed.match(CORO_RE);
      const isCoro = Boolean(match);
      const coroLabel = isCoro ? formatChorusLabel(match![1], hymnLanguage) : undefined;
      const text = isCoro ? trimmed.replace(CORO_RE, '').trim() : trimmed;
      if (!isCoro) verseCounter += 1;
      return { isCoro, text, verseNum: isCoro ? 0 : verseCounter, coroLabel };
    });
}

function computePreviewTitleSize(title: string, width: number): number {
  const usable = Math.max(220, width - 44);
  const len = Math.max(1, title.trim().length);
  return Math.min(28, Math.max(17, Math.floor((usable / len) * 1.9)));
}

/** Explicit bounded preview dimensions for `<Link.Preview style={...}>`. */
export function getHymnPeekDimensions(): { width: number; height: number } {
  const win = Dimensions.get('window');
  const width = Math.min(360, Math.max(280, Math.round(win.width - 32)));
  const height = Math.min(480, Math.max(360, Math.round(win.height * 0.54)));
  return { width, height };
}

export interface HymnPeekPreviewProps {
  hymnId: string;
  width?: number;
  height?: number;
}

const HymnPeekPreview = React.memo(function HymnPeekPreview({
  hymnId,
  width: widthProp,
  height: heightProp,
}: HymnPeekPreviewProps) {
  const {
    theme,
    isDarkMode,
    fontSizeMultiplier,
    lineHeightMultiplier,
    readerFontStyle,
    readerBoldText,
    readerCustomLayout,
    readerLetterSpacing,
    readerWordSpacing,
    readerTextAlign,
    readerAutoFitWidth,
    readerCenterBlock,
  } = useTheme();
  const { t, hymnLanguage } = useLanguage();

  const dims = useMemo(() => {
    if (widthProp && heightProp) return { width: widthProp, height: heightProp };
    return getHymnPeekDimensions();
  }, [heightProp, widthProp]);

  const rawHymn = ALL_HYMNS_BY_ID.get(String(hymnId));
  const hymn = useMemo(
    () => (rawHymn ? getLocalizedHymn(rawHymn, hymnLanguage) : undefined),
    [rawHymn, hymnLanguage],
  );
  const readerFonts = useMemo(
    () => getReaderFonts(readerFontStyle, readerBoldText),
    [readerBoldText, readerFontStyle],
  );
  const stanzas = useMemo(
    () => (hymn?.lyrics ? parsePreviewStanzas(hymn.lyrics, hymnLanguage) : []),
    [hymn?.lyrics, hymnLanguage],
  );

  if (!hymn) {
    return (
      <View
        style={[
          styles.root,
          {
            width: dims.width,
            height: dims.height,
            maxWidth: dims.width,
            maxHeight: dims.height,
            backgroundColor: theme.background,
            justifyContent: 'center',
            alignItems: 'center',
          },
        ]}
      >
        <Text style={[styles.notFoundText, { color: theme.onSurfaceVariant }]}>
          {t.hymnNotFound}
        </Text>
      </View>
    );
  }

  const isChorus = String(hymn.id).startsWith('E');
  const eyebrow = (isChorus ? t.chorusNumberLabel : t.hymnNumberLabel).replace(
    '{n}',
    String(hymn.number),
  );
  const titleColor = isDarkMode ? '#FCF9F2' : theme.primary;
  const coroColor = isDarkMode ? '#FCF9F2' : '#6e1619';
  const titleSize = computePreviewTitleSize(hymn.title, dims.width);

  // Keep preview typography comfortable even if user uses giant projector-sized font
  const clampedMult = Math.min(1.28, Math.max(0.82, fontSizeMultiplier));
  const manualLyricFontSize = Math.round(19 * clampedMult);
  const effectiveLetterSpacingPct = readerCustomLayout ? readerLetterSpacing : 0;
  const effectiveWordSpacing = readerCustomLayout ? readerWordSpacing : 0;
  const lyricFontSize = readerAutoFitWidth
    ? estimateAutoFitFontSize({
        lines: stanzas.flatMap<AutoFitLineCandidate>((st) =>
          st.text
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((text) => ({ text, isCoro: st.isCoro })),
        ),
        availableWidth: Math.max(180, dims.width - 44),
        fontStyle: readerFontStyle,
        boldText: readerBoldText,
        letterSpacingPct: effectiveLetterSpacingPct,
        wordSpacingPct: effectiveWordSpacing,
        maxPx: 22,
      })
    : manualLyricFontSize;
  const effectiveLineHeightMult = readerCustomLayout
    ? Math.min(1.85, Math.max(1.15, lineHeightMultiplier))
    : Math.min(1.48, DEFAULT_LINE_HEIGHT_MULTIPLIER);
  const lyricLineHeight = Math.max(
    Math.round(lyricFontSize * effectiveLineHeightMult),
    Math.round(lyricFontSize * 1.24),
  );
  const effectiveLetterSpacing = readerCustomLayout
    ? (lyricFontSize * readerLetterSpacing) / 100
    : 0;
  const effectiveTextAlign = readerCustomLayout ? readerTextAlign : 'center';
  const isBlockCentered =
    readerCustomLayout && readerTextAlign === 'left' && readerCenterBlock;
  const effectiveAlignItems =
    effectiveTextAlign === 'left' ? ('flex-start' as const) : ('center' as const);

  return (
    <View
      style={[
        styles.root,
        {
          width: dims.width,
          height: dims.height,
          maxWidth: dims.width,
          maxHeight: dims.height,
          backgroundColor: theme.background,
        },
      ]}
    >
      <View style={styles.emblemWrap}>
        <Image
          source={isDarkMode ? HEADER_LOGO_DARK : HEADER_LOGO_LIGHT}
          style={styles.emblem}
          resizeMode="contain"
        />
      </View>

      <View style={styles.body}>
        <View style={styles.titleBlock}>
          <Text style={[styles.eyebrow, { color: theme.onSurfaceVariant }]}>
            {eyebrow}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.62}
            style={[
              styles.title,
              readerFonts.title,
              {
                color: titleColor,
                fontSize: titleSize,
                lineHeight: Math.round(titleSize * 1.2),
              },
            ]}
          >
            {hymn.title}
          </Text>
        </View>

        <View style={[styles.lyricsWrap, isBlockCentered && styles.lyricsWrapCentered]}>
          <View style={isBlockCentered ? styles.centeredColumn : styles.fullWidthColumn}>
            {stanzas.map((stanza, idx) => (
              <View
                key={idx}
                style={[
                  isBlockCentered ? styles.stanzaBlockCentered : styles.stanzaBlock,
                  !isBlockCentered && { alignItems: effectiveAlignItems },
                  idx < stanzas.length - 1 && styles.stanzaGap,
                ]}
              >
                <Text
                  style={[
                    styles.stanzaLabel,
                    stanza.isCoro
                      ? [styles.stanzaLabelCoro, { color: coroColor }]
                      : [styles.stanzaLabelVerse, { color: theme.onSurfaceVariant }],
                  ]}
                >
                  {stanza.isCoro
                    ? stanza.coroLabel || formatChorusLabel(undefined, hymnLanguage)
                    : String(stanza.verseNum)}
                </Text>
                <View
                  style={
                    isBlockCentered
                      ? styles.linesWrapCentered
                      : [styles.linesWrap, { alignItems: effectiveAlignItems }]
                  }
                >
                  {stanza.text.split('\n').map((line, lineIdx) => (
                    <Text
                      key={lineIdx}
                      style={[
                        isBlockCentered ? styles.lineTextCentered : styles.lineText,
                        stanza.isCoro
                          ? [styles.coroLine, readerFonts.coro]
                          : readerFonts.lyric,
                        {
                          color: theme.onSurface,
                          fontSize: lyricFontSize,
                          lineHeight: lyricLineHeight,
                          letterSpacing: effectiveLetterSpacing,
                          textAlign: effectiveTextAlign,
                        },
                      ]}
                    >
                      {renderWordSpacedLine(
                        line,
                        lyricFontSize,
                        effectiveWordSpacing,
                        effectiveLetterSpacing,
                      )}
                    </Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>

      <LinearGradient
        pointerEvents="none"
        colors={[
          isDarkMode ? 'rgba(1,1,1,0)' : 'rgba(252,249,242,0)',
          isDarkMode ? 'rgba(1,1,1,0.92)' : 'rgba(252,249,242,0.94)',
        ]}
        style={styles.bottomFade}
      />
    </View>
  );
});

export default HymnPeekPreview;

const styles = StyleSheet.create({
  root: {
    overflow: 'hidden',
  },
  emblemWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 14,
    paddingBottom: 6,
  },
  emblem: {
    width: 124,
    height: 24,
  },
  body: {
    flex: 1,
    paddingHorizontal: 22,
    overflow: 'hidden',
  },
  titleBlock: {
    alignItems: 'center',
    marginBottom: 14,
  },
  eyebrow: {
    ...fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    marginBottom: 3,
    opacity: 0.72,
    fontVariant: ['tabular-nums'],
  },
  title: {
    textAlign: 'center',
  },
  lyricsWrap: {
    width: '100%',
  },
  lyricsWrapCentered: {
    alignItems: 'center',
  },
  centeredColumn: {
    alignSelf: 'center',
    alignItems: 'stretch',
    maxWidth: '100%',
  },
  fullWidthColumn: {
    width: '100%',
  },
  stanzaBlock: {
    width: '100%',
  },
  stanzaBlockCentered: {
    alignItems: 'stretch',
    maxWidth: '100%',
  },
  stanzaGap: {
    marginBottom: 14,
  },
  stanzaLabel: {
    alignSelf: 'center',
    textAlign: 'center',
    marginBottom: 4,
  },
  stanzaLabelCoro: {
    ...fonts.sansBold,
    fontSize: 10.5,
    letterSpacing: 1.8,
  },
  stanzaLabelVerse: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    opacity: 0.65,
    fontVariant: ['tabular-nums'],
  },
  linesWrap: {
    width: '100%',
  },
  linesWrapCentered: {
    alignItems: 'flex-start',
    maxWidth: '100%',
  },
  lineText: {
    width: '100%',
  },
  lineTextCentered: {
    maxWidth: '100%',
  },
  coroLine: {
    opacity: 0.96,
  },
  notFoundText: {
    ...fonts.regular,
    fontSize: 16,
  },
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 60,
  },
});
