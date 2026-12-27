/**
 * FeedbackSheet Route (`/feedback-sheet`) — Redesigned Apple iOS 26 / Linear-inspired
 * native Liquid Glass `formSheet` (with Android fallback).
 *
 * Design principles:
 * - Native iOS 26 dual `<Stack.Toolbar>` (`xmark` on left, prominent Send `arrow.up`
 *   on right so Send stays reachable even while the keyboard is open).
 * - Crisp elevated white/charcoal composer card on top of Liquid Glass (zero muddy
 *   gray-on-gray boxes or bleed-through glare).
 * - Clean 3-way iOS segmented control (`Letra` · `Audio` · `Otro`) in hymn context,
 *   paired with dynamic 1-tap stanza chips extracted from the actual hymn (`Título`,
 *   `Estrofa 1`, `Coro`, ...) and 1-tap Audio diagnostic tags (`Falta audio`,
 *   `No reproduce`, `Se corta`, `Audio incorrecto`) that enable 2-tap audio reporting.
 * - Submits directly to `POST /app/feedback` -> D1 `web_feedback` + admin notification.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from '../utils/haptics';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { fonts } from '../theme/theme';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import { hasHymnAudio } from '../data/audioRegistry';
import AppMenuIcon from '../components/AppMenuIcon';
import { isIOSLiquidGlassAvailable } from '../utils/expoSwiftUI';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import {
  type FeedbackCategory,
  type FeedbackFormType,
  openFeedbackForm,
  submitAppFeedback,
} from '../utils/feedback';
import {
  type AudioQuickTagId,
  composeFeedbackSubmission,
  extractHymnSectionTags,
} from '../utils/feedbackComposer';

const MAX_MESSAGE_LEN = 2000;
const EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;
const ALL_HYMNS: readonly any[] = [...hymnsData, ...estribillosData];

interface CategoryOption {
  id: FeedbackCategory;
  formType: FeedbackFormType;
  label: string;
  iosIcon: React.ComponentProps<typeof AppMenuIcon>['ios'];
  androidIcon: React.ComponentProps<typeof AppMenuIcon>['android'];
}

interface AudioTagOption {
  id: AudioQuickTagId;
  label: string;
  iosIcon: React.ComponentProps<typeof AppMenuIcon>['ios'];
  androidIcon: React.ComponentProps<typeof AppMenuIcon>['android'];
}

export default function FeedbackSheetScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { theme, isDarkMode } = useTheme();
  const { t, language, hymnLanguage } = useLanguage();
  const { user, token } = useAuth();
  const params = useLocalSearchParams<{
    hymnId?: string;
    hymnNumber?: string;
    hymnTitle?: string;
    category?: string;
  }>();

  const hymnIdParam = typeof params.hymnId === 'string' ? params.hymnId.trim() : '';
  const hymnNumber = typeof params.hymnNumber === 'string' ? params.hymnNumber.trim() : '';
  const hymnTitle = typeof params.hymnTitle === 'string' ? params.hymnTitle.trim() : '';
  const isHymnContext = hymnIdParam.length > 0 || hymnNumber.length > 0 || hymnTitle.length > 0;

  const resolvedHymn = useMemo(() => {
    if (!isHymnContext) return undefined;
    let found: any;
    if (hymnIdParam) {
      found = ALL_HYMNS.find((h) => String(h.id) === hymnIdParam);
    }
    if (!found && hymnNumber) {
      const hymnMatch = hymnsData.find((h: any) => String(h.number) === hymnNumber);
      const chorusMatch = estribillosData.find((h: any) => String(h.number) === hymnNumber);
      if (hymnTitle && chorusMatch) {
        const norm = (v: string) =>
          v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
        const target = norm(hymnTitle);
        const chorusTitle = norm(String(chorusMatch.title || ''));
        const hymnTitleNorm = norm(String(hymnMatch?.title || ''));
        if (chorusTitle && chorusTitle === target && hymnTitleNorm !== target) {
          found = chorusMatch;
        }
      }
      if (!found) {
        found = hymnMatch ?? chorusMatch;
      }
    }
    return found ? getLocalizedHymn(found, hymnLanguage) : undefined;
  }, [hymnIdParam, hymnLanguage, hymnNumber, hymnTitle, isHymnContext]);

  const effectiveHymnId = resolvedHymn ? String(resolvedHymn.id) : hymnIdParam;
  const isEstribillo = effectiveHymnId.startsWith('E');
  const displayNumber = hymnNumber || (resolvedHymn ? String(resolvedHymn.number) : '');
  const displayTitle = hymnTitle || resolvedHymn?.title || '';
  const hymnBadgeText = displayNumber
    ? isEstribillo
      ? `E${displayNumber}`
      : `#${displayNumber}`
    : '';
  const hymnHasAudio = effectiveHymnId ? hasHymnAudio(effectiveHymnId) : true;

  const isIOS = Platform.OS === 'ios';
  const { reduceTransparency } = useAccessibilityPrefs();
  const hasGlass = isIOSLiquidGlassAvailable() && !reduceTransparency;
  const headerAccent = isDarkMode ? '#FFFFFF' : theme.primary;
  const openedAtRef = useRef<number>(0);
  useEffect(() => {
    openedAtRef.current = Date.now();
  }, []);

  // Liquid Glass at the compact 0.68 detent; smoothly fades to solid opaque
  // surface when the user swipes up or expands to full height.
  // Animated directly on root View so ScrollView stays subviews[0] for iOS 26 formSheet sizing.
  const expandedProgress = useSharedValue(0);
  const isExpandedRef = useRef(false);

  const handleRootLayout = useCallback(
    (e: LayoutChangeEvent) => {
      if (!isIOS || !hasGlass) return;
      const h = e.nativeEvent.layout.height;
      const expanded = h > windowHeight * 0.76;
      if (expanded !== isExpandedRef.current) {
        isExpandedRef.current = expanded;
        expandedProgress.set(withTiming(expanded ? 1 : 0, { duration: 210 }));
      }
    },
    [expandedProgress, hasGlass, isIOS, windowHeight],
  );

  const solidSheetBg = isDarkMode ? '#141414' : '#F6F3EE';
  const rootAnimatedBgStyle = useAnimatedStyle(() => {
    if (!isIOS || !hasGlass) {
      return { backgroundColor: solidSheetBg };
    }
    return {
      backgroundColor: interpolateColor(
        expandedProgress.value,
        [0, 1],
        isDarkMode
          ? ['rgba(20,20,20,0)', 'rgba(20,20,20,1)']
          : ['rgba(246,243,238,0)', 'rgba(246,243,238,1)'],
      ),
    };
  }, [hasGlass, isDarkMode, isIOS, solidSheetBg]);

  // Clean 3-segment taxonomy in Hymn mode (Letra · Audio · Otro);
  // full 5-category rail in General Settings mode.
  const categories = useMemo<CategoryOption[]>(() => {
    if (isHymnContext) {
      return [
        {
          id: 'lyrics_error',
          formType: 'audio',
          label: t.feedbackCatLyrics,
          iosIcon: 'text.quote',
          androidIcon: 'spellcheck',
        },
        {
          id: 'audio_error',
          formType: 'audio',
          label: t.feedbackCatAudio,
          iosIcon: 'waveform',
          androidIcon: 'graphic-eq',
        },
        {
          id: 'other',
          formType: 'audio',
          label: t.feedbackCatOther,
          iosIcon: 'ellipsis.circle',
          androidIcon: 'more-horiz',
        },
      ];
    }
    return [
      {
        id: 'suggestion',
        formType: 'site',
        label: t.feedbackCatSuggestion,
        iosIcon: 'lightbulb',
        androidIcon: 'lightbulb-outline',
      },
      {
        id: 'bug',
        formType: 'site',
        label: t.feedbackCatBug,
        iosIcon: 'exclamationmark.bubble',
        androidIcon: 'bug-report',
      },
      {
        id: 'lyrics_error',
        formType: 'audio',
        label: t.feedbackCatLyrics,
        iosIcon: 'text.quote',
        androidIcon: 'spellcheck',
      },
      {
        id: 'projector',
        formType: 'site',
        label: t.feedbackCatProjector,
        iosIcon: 'rectangle.on.rectangle',
        androidIcon: 'cast',
      },
      {
        id: 'other',
        formType: 'site',
        label: t.feedbackCatOther,
        iosIcon: 'ellipsis.circle',
        androidIcon: 'more-horiz',
      },
    ];
  }, [isHymnContext, t]);

  const requestedCat = typeof params.category === 'string' ? params.category.trim() : '';

  const initialCategory = useMemo<FeedbackCategory>(() => {
    if (isHymnContext && requestedCat === 'missing_audio') {
      return 'audio_error';
    }
    const match = categories.find((c) => c.id === requestedCat);
    return match ? match.id : categories[0].id;
  }, [categories, isHymnContext, requestedCat]);

  const [selectedCategory, setSelectedCategory] = useState<FeedbackCategory>(initialCategory);
  const [selectedSectionTag, setSelectedSectionTag] = useState<string | null>(null);
  const [selectedAudioTag, setSelectedAudioTag] = useState<AudioQuickTagId | null>(
    isHymnContext && requestedCat === 'missing_audio' ? 'missing_audio' : null,
  );
  const [customHymnRef, setCustomHymnRef] = useState('');
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email ?? '');
  const [editingEmail, setEditingEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showWebFallback, setShowWebFallback] = useState(false);

  const selectedOption =
    categories.find((c) => c.id === selectedCategory) ?? categories[0];

  const sectionTags = useMemo(
    () => extractHymnSectionTags(resolvedHymn?.lyrics, language),
    [language, resolvedHymn?.lyrics],
  );

  const audioTags = useMemo<AudioTagOption[]>(() => {
    const missingOpt: AudioTagOption = {
      id: 'missing_audio',
      label: t.feedbackCatMissingAudio,
      iosIcon: 'waveform.slash',
      androidIcon: 'music-off',
    };
    const rest: AudioTagOption[] = [
      {
        id: 'wont_play',
        label: t.feedbackAudioWontPlay,
        iosIcon: 'play.slash',
        androidIcon: 'error-outline',
      },
      {
        id: 'cuts_out',
        label: t.feedbackAudioCutsOut,
        iosIcon: 'speaker.wave.1',
        androidIcon: 'volume-down',
      },
      {
        id: 'wrong_audio',
        label: t.feedbackAudioWrong,
        iosIcon: 'arrow.triangle.2.circlepath',
        androidIcon: 'swap-horiz',
      },
    ];
    return hymnHasAudio ? [...rest, missingOpt] : [missingOpt, ...rest];
  }, [hymnHasAudio, t]);

  const activeAudioTagOption = useMemo(
    () => audioTags.find((item) => item.id === selectedAudioTag) ?? null,
    [audioTags, selectedAudioTag],
  );

  const formattedHymnBanner = useMemo(() => {
    if (!isHymnContext) return '';
    if (hymnBadgeText && displayTitle) return `${hymnBadgeText} · ${displayTitle}`;
    return hymnBadgeText || displayTitle;
  }, [displayTitle, hymnBadgeText, isHymnContext]);

  const composed = useMemo(
    () =>
      composeFeedbackSubmission({
        baseCategory: selectedOption.id,
        sectionTag: selectedOption.id === 'lyrics_error' ? selectedSectionTag : null,
        audioTagId: selectedOption.id === 'audio_error' ? selectedAudioTag : null,
        audioTagLabel:
          selectedOption.id === 'audio_error' ? activeAudioTagOption?.label : null,
        userMessage: message,
        hymnBanner: formattedHymnBanner,
        lang: language,
      }),
    [
      activeAudioTagOption?.label,
      formattedHymnBanner,
      language,
      message,
      selectedAudioTag,
      selectedOption.id,
      selectedSectionTag,
    ],
  );

  const canSubmit = composed.isReady && !submitting;

  const sheetTitle = isHymnContext
    ? t.feedbackSheetTitleHymn
    : t.feedbackSheetTitleGeneral;

  const submitLabel = isHymnContext
    ? t.feedbackSheetSubmit
    : t.feedbackSheetSubmitGeneral;

  const composerPlaceholder = useMemo(() => {
    if (!isHymnContext) return t.feedbackSheetDetailsPlaceholderGeneral;
    if (selectedOption.id === 'lyrics_error') {
      if (selectedSectionTag) {
        return t.feedbackSheetPlaceholderLyricsTag.replace('{tag}', selectedSectionTag);
      }
      return t.feedbackSheetPlaceholderLyrics;
    }
    if (selectedOption.id === 'audio_error') {
      return t.feedbackSheetPlaceholderAudio;
    }
    return t.feedbackSheetPlaceholderOther;
  }, [isHymnContext, selectedOption.id, selectedSectionTag, t]);

  // Crisp Apple iOS 26 Liquid Glass elevated surfaces (bright white cards on light glass,
  // clean charcoal cards on dark glass — never muddy gray-on-gray).
  const cardBg = isDarkMode ? 'rgba(32,32,35,0.90)' : 'rgba(255,255,255,0.92)';
  const cardBorder = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(23,18,17,0.08)';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(23,18,17,0.075)';
  const segTrackBg = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(23,18,17,0.065)';
  const segActiveBg = isDarkMode ? 'rgba(255,255,255,0.16)' : '#FFFFFF';
  const accentTint = isDarkMode ? '#E58085' : theme.primary;
  const tagIdleBg = isDarkMode ? 'rgba(255,255,255,0.07)' : 'rgba(23,18,17,0.05)';
  const tagActiveBg = isDarkMode ? 'rgba(196,69,75,0.24)' : 'rgba(110,22,25,0.11)';
  const tagActiveBorder = isDarkMode ? 'rgba(229,128,133,0.65)' : theme.primary;
  const tagActiveInk = isDarkMode ? '#FFE2E3' : theme.primary;
  const ctaActiveBg = isDarkMode ? '#FCF9F2' : theme.primary;
  const ctaActiveInk = isDarkMode ? '#141112' : '#FFFFFF';
  const ctaDisabledBg = isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(110,22,25,0.22)';
  const ctaDisabledInk = isDarkMode ? 'rgba(255,255,255,0.44)' : 'rgba(255,255,255,0.85)';
  const mutedText = isDarkMode ? 'rgba(255,255,255,0.58)' : 'rgba(23,18,17,0.54)';
  const placeholderColor = isDarkMode ? 'rgba(255,255,255,0.36)' : 'rgba(23,18,17,0.38)';

  const handleSelectCategory = (id: FeedbackCategory) => {
    if (id === selectedCategory) return;
    Haptics.selectionAsync().catch(() => {});
    setSelectedCategory(id);
    if (id !== 'lyrics_error') setSelectedSectionTag(null);
    if (id !== 'audio_error') setSelectedAudioTag(null);
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    if (!composed.isReady) {
      setErrorMsg(t.feedbackSheetErrShort);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return;
    }

    const cleanEmail = contactEmail.trim();
    if (cleanEmail.length > 0 && !EMAIL_RE.test(cleanEmail)) {
      setErrorMsg(t.feedbackSheetErrEmail);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setShowWebFallback(false);

    const hymnRef = isHymnContext
      ? formattedHymnBanner
      : customHymnRef.trim() || undefined;

    const elapsedMs = Math.max(1500, Date.now() - openedAtRef.current);

    const res = await submitAppFeedback({
      formType: selectedOption.formType,
      category: composed.category,
      hymnRef,
      message: composed.message,
      contactEmail: cleanEmail || undefined,
      elapsedMs,
      token,
    });

    setSubmitting(false);

    if (res.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSubmitted(true);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    if (res.status === 429 || res.errorCode === 'rate_limited') {
      setErrorMsg(t.feedbackSheetErrRateLimit);
    } else if (res.errorCode === 'message_too_short') {
      setErrorMsg(t.feedbackSheetErrShort);
    } else if (res.errorCode === 'invalid_email') {
      setErrorMsg(t.feedbackSheetErrEmail);
    } else {
      setErrorMsg(t.feedbackSheetErrNetwork);
      setShowWebFallback(true);
    }
  }, [
    composed.category,
    composed.isReady,
    composed.message,
    contactEmail,
    customHymnRef,
    formattedHymnBanner,
    isHymnContext,
    selectedOption.formType,
    submitting,
    t,
    token,
  ]);

  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.back();
  }, [router]);

  const showQuickTags =
    isHymnContext &&
    (selectedOption.id === 'lyrics_error' || selectedOption.id === 'audio_error');

  return (
    <Animated.View
      onLayout={handleRootLayout}
      style={[styles.root, rootAnimatedBgStyle]}
    >
      <Stack.Screen
        options={{
          title: sheetTitle,
          headerTitle: sheetTitle,
          headerTitleStyle: {
            color: isDarkMode ? '#FFFFFF' : '#171211',
            fontWeight: '700',
          },
        }}
      />

      {/* Native iOS 26 Dual Liquid Glass Toolbar: Close (Left) · Send (Right) */}
      {isIOS ? (
        <>
          <Stack.Toolbar placement="left">
            <Stack.Toolbar.Button
              icon="xmark"
              tintColor={headerAccent}
              accessibilityLabel={t.close}
              onPress={handleClose}
            >
              {t.close}
            </Stack.Toolbar.Button>
          </Stack.Toolbar>

          {!submitted ? (
            <Stack.Toolbar placement="right">
              <Stack.Toolbar.Button
                icon="arrow.up"
                variant={canSubmit ? 'prominent' : 'plain'}
                tintColor={canSubmit ? (isDarkMode ? '#9E2F34' : theme.primary) : undefined}
                disabled={!canSubmit}
                accessibilityLabel={submitLabel}
                onPress={handleSubmit}
              >
                {t.feedbackSheetSendShort}
              </Stack.Toolbar.Button>
            </Stack.Toolbar>
          ) : null}
        </>
      ) : null}

      {!isIOS && (
        <View style={[styles.fallbackHeader, { paddingTop: insets.top + 12 }]}>
          <Text style={[styles.fallbackTitle, { color: theme.onSurface }]}>
            {sheetTitle}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.close}
            onPress={handleClose}
            style={[styles.fallbackCloseBtn, { backgroundColor: ctaActiveBg }]}
          >
            <Text style={[styles.fallbackCloseText, { color: ctaActiveInk }]}>
              {t.close}
            </Text>
          </Pressable>
        </View>
      )}

      {/* ScrollView MUST be the direct first subview of root on iOS so react-native-screens
          RNSScreen.tryFindDescendantScrollView sizes it reliably inside formSheet detents. */}
      <ScrollView
        style={styles.scroll}
        contentInsetAdjustmentBehavior={isIOS ? 'automatic' : undefined}
        automaticallyAdjustKeyboardInsets={isIOS}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          submitted ? styles.successScrollContent : styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 18) + 20 },
        ]}
      >
        {submitted ? (
          <View style={styles.successWrap}>
            <View
              style={[
                styles.successIconRing,
                {
                  backgroundColor: isDarkMode
                    ? 'rgba(52,211,153,0.16)'
                    : 'rgba(22,163,74,0.10)',
                },
              ]}
            >
              <AppMenuIcon
                ios="checkmark.circle.fill"
                android="check-circle"
                color={isDarkMode ? '#34D399' : '#15803D'}
                size={42}
                containerSize={46}
                weight="semibold"
              />
            </View>
            <Text style={[styles.successTitle, { color: theme.onSurface }]}>
              {t.feedbackSheetSuccessTitle}
            </Text>
            <Text style={[styles.successBody, { color: mutedText }]}>
              {t.feedbackSheetSuccessBody}
            </Text>
            {isHymnContext ? (
              <View
                style={[
                  styles.hymnPillSuccess,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <Text
                  style={[styles.hymnPillSuccessText, { color: theme.onSurface }]}
                  numberOfLines={1}
                >
                  {formattedHymnBanner}
                </Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={handleClose}
              style={({ pressed }) => [
                styles.submitBtn,
                styles.doneBtn,
                { backgroundColor: ctaActiveBg },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={[styles.submitBtnText, { color: ctaActiveInk }]}>
                {t.feedbackSheetDone}
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Editorial Hymn Context Row (clean badge + serif italic title — zero gray box) */}
            {isHymnContext ? (
              <View style={styles.hymnContextRow}>
                {hymnBadgeText ? (
                  <View
                    style={[
                      styles.hymnNumBadge,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(229,128,133,0.18)'
                          : 'rgba(110,22,25,0.10)',
                      },
                    ]}
                  >
                    <Text
                      style={[styles.hymnNumBadgeText, { color: accentTint }]}
                      numberOfLines={1}
                    >
                      {hymnBadgeText}
                    </Text>
                  </View>
                ) : null}
                <Text
                  style={[styles.hymnContextTitle, { color: theme.onSurface }]}
                  numberOfLines={1}
                >
                  {displayTitle || formattedHymnBanner}
                </Text>
              </View>
            ) : null}

            {/* Clean Single-Row Category Control */}
            {isHymnContext ? (
              <View style={[styles.segmentedTrack, { backgroundColor: segTrackBg }]}>
                {categories.map((cat) => {
                  const active = cat.id === selectedCategory;
                  return (
                    <Pressable
                      key={cat.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => handleSelectCategory(cat.id)}
                      style={({ pressed }) => [
                        styles.segmentBtn,
                        active && [
                          styles.segmentBtnActive,
                          {
                            backgroundColor: segActiveBg,
                            shadowOpacity: isDarkMode ? 0 : 0.08,
                          },
                        ],
                        pressed && !active && { opacity: 0.7 },
                      ]}
                    >
                      <AppMenuIcon
                        ios={cat.iosIcon}
                        android={cat.androidIcon}
                        color={active ? accentTint : mutedText}
                        size={14}
                        containerSize={16}
                        weight="semibold"
                      />
                      <Text
                        style={[
                          styles.segmentLabel,
                          { color: active ? theme.onSurface : mutedText },
                        ]}
                        numberOfLines={1}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.generalChipsRow}
                keyboardShouldPersistTaps="handled"
              >
                {categories.map((cat) => {
                  const active = cat.id === selectedCategory;
                  return (
                    <Pressable
                      key={cat.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => handleSelectCategory(cat.id)}
                      style={({ pressed }) => [
                        styles.generalChip,
                        {
                          backgroundColor: active ? ctaActiveBg : cardBg,
                          borderColor: active ? ctaActiveBg : cardBorder,
                        },
                        pressed && { opacity: 0.78 },
                      ]}
                    >
                      <AppMenuIcon
                        ios={cat.iosIcon}
                        android={cat.androidIcon}
                        color={active ? ctaActiveInk : theme.onSurface}
                        size={13.5}
                        containerSize={16}
                        weight="semibold"
                      />
                      <Text
                        style={[
                          styles.generalChipLabel,
                          { color: active ? ctaActiveInk : theme.onSurface },
                        ]}
                        numberOfLines={1}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {/* Unified Crisp Elevated Composer Card (Quick Tags + Details + Built-in Email Footer) */}
            <View
              style={[
                styles.composerCard,
                {
                  backgroundColor: cardBg,
                  borderColor: cardBorder,
                  shadowOpacity: isDarkMode ? 0 : 0.05,
                },
              ]}
            >
              {/* Zone 1: Contextual 1-tap Stanza / Audio Tags (Hymn mode) or Optional Hymn Ref (Settings) */}
              {showQuickTags ? (
                <>
                  <View style={styles.quickTagsSection}>
                    <Text style={[styles.quickTagsHeading, { color: mutedText }]}>
                      {selectedOption.id === 'lyrics_error'
                        ? t.feedbackSheetWhereLabel
                        : t.feedbackSheetAudioIssueLabel}
                    </Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.quickTagsStrip}
                      keyboardShouldPersistTaps="handled"
                    >
                      {selectedOption.id === 'lyrics_error'
                        ? sectionTags.map((tag) => {
                            const active = selectedSectionTag === tag;
                            return (
                              <Pressable
                                key={tag}
                                accessibilityRole="button"
                                accessibilityState={{ selected: active }}
                                onPress={() => {
                                  Haptics.selectionAsync().catch(() => {});
                                  setSelectedSectionTag((cur) => (cur === tag ? null : tag));
                                }}
                                style={({ pressed }) => [
                                  styles.quickTagPill,
                                  {
                                    backgroundColor: active ? tagActiveBg : tagIdleBg,
                                    borderColor: active ? tagActiveBorder : 'transparent',
                                  },
                                  pressed && { opacity: 0.74 },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.quickTagText,
                                    { color: active ? tagActiveInk : theme.onSurface },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {tag}
                                </Text>
                              </Pressable>
                            );
                          })
                        : audioTags.map((opt) => {
                            const active = selectedAudioTag === opt.id;
                            return (
                              <Pressable
                                key={opt.id}
                                accessibilityRole="button"
                                accessibilityState={{ selected: active }}
                                onPress={() => {
                                  Haptics.selectionAsync().catch(() => {});
                                  setSelectedAudioTag((cur) =>
                                    cur === opt.id ? null : opt.id,
                                  );
                                  if (errorMsg) setErrorMsg(null);
                                }}
                                style={({ pressed }) => [
                                  styles.quickTagPill,
                                  {
                                    backgroundColor: active ? tagActiveBg : tagIdleBg,
                                    borderColor: active ? tagActiveBorder : 'transparent',
                                  },
                                  pressed && { opacity: 0.74 },
                                ]}
                              >
                                <AppMenuIcon
                                  ios={opt.iosIcon}
                                  android={opt.androidIcon}
                                  size={12.5}
                                  containerSize={14}
                                  weight="semibold"
                                  color={active ? tagActiveInk : mutedText}
                                />
                                <Text
                                  style={[
                                    styles.quickTagText,
                                    { color: active ? tagActiveInk : theme.onSurface },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {opt.label}
                                </Text>
                              </Pressable>
                            );
                          })}
                    </ScrollView>
                  </View>
                  <View style={[styles.cardDivider, { backgroundColor: hairline }]} />
                </>
              ) : !isHymnContext ? (
                <>
                  <View style={styles.inlineFieldRow}>
                    <AppMenuIcon
                      ios="music.note"
                      android="music-note"
                      size={14}
                      containerSize={16}
                      weight="medium"
                      color={mutedText}
                    />
                    <TextInput
                      value={customHymnRef}
                      onChangeText={setCustomHymnRef}
                      placeholder={t.feedbackSheetHymnOptionalPlaceholder}
                      placeholderTextColor={placeholderColor}
                      maxLength={80}
                      returnKeyType="next"
                      style={[styles.inlineFieldInput, { color: theme.onSurface }]}
                    />
                  </View>
                  <View style={[styles.cardDivider, { backgroundColor: hairline }]} />
                </>
              ) : null}

              {/* Zone 2: Clean Borderless Multiline Details Composer */}
              <View style={styles.composerBody}>
                <TextInput
                  value={message}
                  onChangeText={(val) => {
                    setMessage(val);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={composerPlaceholder}
                  placeholderTextColor={placeholderColor}
                  multiline
                  maxLength={MAX_MESSAGE_LEN}
                  textAlignVertical="top"
                  style={[styles.composerInput, { color: theme.onSurface }]}
                />
                {message.trim().length > 0 && composed.charsRemaining > 0 ? (
                  <Text style={[styles.charHint, { color: mutedText }]}>
                    {t.feedbackSheetMinCharsHint.replace(
                      '{n}',
                      String(composed.charsRemaining),
                    )}
                  </Text>
                ) : null}
              </View>

              <View style={[styles.cardDivider, { backgroundColor: hairline }]} />

              {/* Zone 3: Quiet Built-in Reply Email Footer */}
              {!editingEmail && contactEmail.trim().length > 0 ? (
                <View style={styles.cardEmailFooter}>
                  <View style={styles.cardEmailLeft}>
                    <AppMenuIcon
                      ios="envelope"
                      android="mail-outline"
                      size={14}
                      containerSize={16}
                      weight="medium"
                      color={mutedText}
                    />
                    <Text
                      style={[styles.cardEmailText, { color: mutedText }]}
                      numberOfLines={1}
                    >
                      {contactEmail.trim()}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setEditingEmail(true);
                    }}
                    hitSlop={10}
                  >
                    <Text style={[styles.cardEmailAction, { color: accentTint }]}>
                      {t.feedbackSheetChangeEmail}
                    </Text>
                  </Pressable>
                </View>
              ) : !editingEmail ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setEditingEmail(true);
                  }}
                  style={({ pressed }) => [
                    styles.cardEmailFooter,
                    pressed && { opacity: 0.65 },
                  ]}
                >
                  <View style={styles.cardEmailLeft}>
                    <AppMenuIcon
                      ios="envelope"
                      android="mail-outline"
                      size={14}
                      containerSize={16}
                      weight="medium"
                      color={mutedText}
                    />
                    <Text style={[styles.cardEmailText, { color: mutedText }]}>
                      {t.feedbackSheetAddEmail}
                    </Text>
                  </View>
                  <AppMenuIcon
                    ios="plus"
                    android="add"
                    size={13}
                    containerSize={15}
                    weight="semibold"
                    color={mutedText}
                  />
                </Pressable>
              ) : (
                <View style={styles.inlineFieldRow}>
                  <AppMenuIcon
                    ios="envelope"
                    android="mail-outline"
                    size={14}
                    containerSize={16}
                    weight="medium"
                    color={mutedText}
                  />
                  <TextInput
                    value={contactEmail}
                    onChangeText={(val) => {
                      setContactEmail(val);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder={t.feedbackSheetEmailPlaceholder}
                    placeholderTextColor={placeholderColor}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoFocus
                    maxLength={120}
                    style={[styles.inlineFieldInput, { color: theme.onSurface }]}
                  />
                  {contactEmail.trim().length > 0 ? (
                    <Pressable
                      hitSlop={8}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setEditingEmail(false);
                      }}
                    >
                      <Text style={[styles.cardEmailAction, { color: accentTint }]}>
                        {t.feedbackSheetDone}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              )}
            </View>

            {errorMsg ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(239,68,68,0.14)'
                      : 'rgba(185,28,28,0.08)',
                    borderColor: isDarkMode
                      ? 'rgba(248,113,113,0.32)'
                      : 'rgba(185,28,28,0.22)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.errorText,
                    { color: isDarkMode ? '#FCA5A5' : '#991B1B' },
                  ]}
                >
                  {errorMsg}
                </Text>
                {showWebFallback ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      void openFeedbackForm(
                        displayNumber || undefined,
                        displayTitle || undefined,
                      );
                    }}
                    style={({ pressed }) => [
                      styles.fallbackLinkBtn,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.fallbackLinkText,
                        { color: isDarkMode ? '#FECACA' : theme.primary },
                      ]}
                    >
                      {t.feedbackSheetOpenWebFallback}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {/* Primary Submit Pill (paired with native iOS 26 top-right Send toolbar button) */}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSubmit }}
              disabled={!canSubmit}
              onPress={handleSubmit}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: canSubmit ? ctaActiveBg : ctaDisabledBg,
                  opacity: pressed && canSubmit ? 0.86 : 1,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={ctaActiveInk} size="small" />
              ) : null}
              <Text
                style={[
                  styles.submitBtnText,
                  { color: canSubmit ? ctaActiveInk : ctaDisabledInk },
                ]}
              >
                {submitting ? t.feedbackSheetSending : submitLabel}
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  successScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  fallbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  fallbackTitle: {
    ...fonts.sansBold,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  fallbackCloseBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  fallbackCloseText: {
    ...fonts.sansBold,
    fontSize: 14,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    gap: 12,
  },
  hymnContextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  hymnNumBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderCurve: 'continuous',
  },
  hymnNumBadgeText: {
    ...fonts.sansBold,
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.1,
  },
  hymnContextTitle: {
    ...fonts.regularItalic,
    fontSize: 16.5,
    flexShrink: 1,
  },
  segmentedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 13,
    borderCurve: 'continuous',
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  segmentBtnActive: {
    shadowColor: '#000000',
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  segmentLabel: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    letterSpacing: -0.15,
  },
  generalChipsRow: {
    gap: 7,
    paddingVertical: 1,
  },
  generalChip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  generalChipLabel: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: -0.1,
  },
  composerCard: {
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  quickTagsSection: {
    paddingTop: 11,
    paddingBottom: 11,
    gap: 7,
  },
  quickTagsHeading: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    letterSpacing: 0.25,
    paddingHorizontal: 14,
  },
  quickTagsStrip: {
    paddingHorizontal: 14,
    gap: 6,
    alignItems: 'center',
  },
  quickTagPill: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  quickTagText: {
    ...fonts.sansSemiBold,
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 14,
  },
  composerBody: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 6,
  },
  composerInput: {
    ...fonts.sansRegular,
    fontSize: 15.5,
    lineHeight: 22,
    minHeight: 104,
    padding: 0,
  },
  charHint: {
    ...fonts.sansMedium,
    fontSize: 12,
  },
  cardEmailFooter: {
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardEmailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  cardEmailText: {
    ...fonts.sansMedium,
    fontSize: 13,
    flexShrink: 1,
  },
  cardEmailAction: {
    ...fonts.sansSemiBold,
    fontSize: 13,
  },
  inlineFieldRow: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineFieldInput: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    flex: 1,
    padding: 0,
  },
  errorBox: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 6,
  },
  errorText: {
    ...fonts.sansMedium,
    fontSize: 13.5,
    lineHeight: 19,
  },
  fallbackLinkBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  fallbackLinkText: {
    ...fonts.sansBold,
    fontSize: 13.5,
    textDecorationLine: 'underline',
  },
  submitBtn: {
    height: 48,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  submitBtnText: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
    letterSpacing: -0.15,
  },
  successWrap: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 24,
    gap: 12,
  },
  successIconRing: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  successTitle: {
    ...fonts.sansBold,
    fontSize: 22,
    letterSpacing: -0.35,
    textAlign: 'center',
  },
  successBody: {
    ...fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
  },
  hymnPillSuccess: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
  },
  hymnPillSuccessText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
  doneBtn: {
    marginTop: 14,
    minWidth: 180,
    paddingHorizontal: 28,
  },
});
