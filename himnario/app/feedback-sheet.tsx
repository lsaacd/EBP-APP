/**
 * FeedbackSheet Route (`/feedback-sheet`) — Clean, native iOS 26 Liquid Glass `formSheet`
 * (and Android fallback) using San Francisco / system sans-serif UI typography.
 *
 * Submits directly to `POST /app/feedback` -> D1 `web_feedback` + admin notification,
 * enforcing a 10-character minimum so blank placeholder reports can never be sent.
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
import AppMenuIcon from '../components/AppMenuIcon';
import { isIOSLiquidGlassAvailable } from '../utils/expoSwiftUI';
import {
  FeedbackCategory,
  FeedbackFormType,
  openFeedbackForm,
  submitAppFeedback,
} from '../utils/feedback';

const MIN_MESSAGE_LEN = 10;
const MAX_MESSAGE_LEN = 2000;
const EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;

interface CategoryOption {
  id: FeedbackCategory;
  formType: FeedbackFormType;
  label: string;
  iosIcon: React.ComponentProps<typeof AppMenuIcon>['ios'];
  androidIcon: React.ComponentProps<typeof AppMenuIcon>['android'];
}

export default function FeedbackSheetScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { user, token } = useAuth();
  const params = useLocalSearchParams<{
    hymnNumber?: string;
    hymnTitle?: string;
    category?: string;
  }>();

  const hymnNumber = typeof params.hymnNumber === 'string' ? params.hymnNumber.trim() : '';
  const hymnTitle = typeof params.hymnTitle === 'string' ? params.hymnTitle.trim() : '';
  const isHymnContext = hymnNumber.length > 0 || hymnTitle.length > 0;

  const isIOS = Platform.OS === 'ios';
  const hasGlass = isIOSLiquidGlassAvailable();
  const headerAccent = isDarkMode ? '#FFFFFF' : theme.primary;
  const openedAtRef = useRef<number>(0);
  useEffect(() => {
    openedAtRef.current = Date.now();
  }, []);

  // Liquid Glass at the compact 0.68 detent; smoothly fades to solid opaque
  // white (Light Mode) or deep charcoal (Dark Mode) when the user swipes up.
  // Animated directly on the root View so ScrollView stays subviews[0] for iOS 26 formSheet sizing!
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

  const solidSheetBg = isDarkMode ? '#141414' : '#FFFFFF';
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
          : ['rgba(255,255,255,0)', 'rgba(255,255,255,1)'],
      ),
    };
  }, [hasGlass, isDarkMode, isIOS, solidSheetBg]);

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
          iosIcon: 'speaker.wave.2',
          androidIcon: 'volume-up',
        },
        {
          id: 'missing_audio',
          formType: 'audio',
          label: t.feedbackCatMissingAudio,
          iosIcon: 'waveform.slash',
          androidIcon: 'music-off',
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

  const initialCategory = useMemo<FeedbackCategory>(() => {
    const requested = typeof params.category === 'string' ? params.category.trim() : '';
    const match = categories.find((c) => c.id === requested);
    return match ? match.id : categories[0].id;
  }, [categories, params.category]);

  const [selectedCategory, setSelectedCategory] = useState<FeedbackCategory>(initialCategory);
  const [customHymnRef, setCustomHymnRef] = useState('');
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email ?? '');
  const [editingEmail, setEditingEmail] = useState(!user?.email);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showWebFallback, setShowWebFallback] = useState(false);

  const selectedOption =
    categories.find((c) => c.id === selectedCategory) ?? categories[0];

  const trimmedMessage = message.trim();
  const charsRemaining = Math.max(0, MIN_MESSAGE_LEN - trimmedMessage.length);
  const canSubmit = trimmedMessage.length >= MIN_MESSAGE_LEN && !submitting;

  const sheetTitle = isHymnContext
    ? t.feedbackSheetTitleHymn
    : t.feedbackSheetTitleGeneral;

  const submitLabel = isHymnContext
    ? t.feedbackSheetSubmit
    : t.feedbackSheetSubmitGeneral;

  const formattedHymnBanner = useMemo(() => {
    if (!isHymnContext) return '';
    if (hymnNumber && hymnTitle) return `#${hymnNumber} · ${hymnTitle}`;
    return hymnNumber ? `#${hymnNumber}` : hymnTitle;
  }, [hymnNumber, hymnTitle, isHymnContext]);

  // Apple-native calm surfaces & crisp contrast (works on both Liquid Glass and solid white/dark)
  const fieldBg = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(23,18,17,0.055)';
  const fieldBorder = isDarkMode ? 'rgba(255,255,255,0.11)' : 'rgba(23,18,17,0.09)';
  const chipBg = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(23,18,17,0.055)';
  const chipActiveBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const chipActiveInk = isDarkMode ? '#141112' : '#FFFFFF';
  const ctaActiveBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const ctaActiveInk = isDarkMode ? '#141112' : '#FFFFFF';
  const ctaDisabledBg = isDarkMode ? 'rgba(255,255,255,0.13)' : 'rgba(23,18,17,0.09)';
  const ctaDisabledInk = isDarkMode ? 'rgba(255,255,255,0.42)' : 'rgba(23,18,17,0.36)';
  const mutedText = isDarkMode ? 'rgba(255,255,255,0.60)' : 'rgba(23,18,17,0.56)';
  const placeholderColor = isDarkMode ? 'rgba(255,255,255,0.38)' : 'rgba(23,18,17,0.40)';

  const handleSelectCategory = (id: FeedbackCategory) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedCategory(id);
    if (errorMsg) setErrorMsg(null);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const cleanMsg = message.trim();
    if (cleanMsg.length < MIN_MESSAGE_LEN) {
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
      category: selectedOption.id,
      hymnRef,
      message: cleanMsg,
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
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.back();
  };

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
            color: isDarkMode ? '#FFFFFF' : '#000000',
            fontWeight: '700',
          },
          headerRight: isIOS
            ? () => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.close}
                  onPress={handleClose}
                  style={({ pressed }) => [
                    styles.headerCloseBtn,
                    pressed && { opacity: 0.65 },
                  ]}
                >
                  <AppMenuIcon
                    ios="xmark"
                    android="close"
                    color={headerAccent}
                    size={17}
                    containerSize={20}
                    weight="semibold"
                  />
                </Pressable>
              )
            : undefined,
        }}
      />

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
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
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
                size={40}
                containerSize={44}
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
                  { backgroundColor: fieldBg, borderColor: fieldBorder },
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
            {/* Compact hymn context pill */}
            {isHymnContext ? (
              <View
                style={[
                  styles.hymnPill,
                  { backgroundColor: fieldBg, borderColor: fieldBorder },
                ]}
              >
                <AppMenuIcon
                  ios="music.note"
                  android="music-note"
                  color={isDarkMode ? '#E5A3A6' : theme.primary}
                  size={15}
                  containerSize={18}
                  weight="semibold"
                />
                <Text
                  style={[styles.hymnPillText, { color: theme.onSurface }]}
                  numberOfLines={1}
                >
                  {formattedHymnBanner}
                </Text>
              </View>
            ) : null}

            {/* Clean category pills */}
            <View style={isHymnContext ? styles.chipGrid2x2 : styles.chipWrap}>
              {categories.map((cat) => {
                const active = cat.id === selectedCategory;
                return (
                  <Pressable
                    key={cat.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => handleSelectCategory(cat.id)}
                    style={({ pressed }) => [
                      styles.chip,
                      isHymnContext && styles.chipHalf,
                      {
                        backgroundColor: active ? chipActiveBg : chipBg,
                        borderColor: active ? chipActiveBg : fieldBorder,
                      },
                      pressed && { opacity: 0.78 },
                    ]}
                  >
                    <AppMenuIcon
                      ios={cat.iosIcon}
                      android={cat.androidIcon}
                      color={active ? chipActiveInk : theme.onSurface}
                      size={14}
                      containerSize={16}
                      weight="semibold"
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? chipActiveInk : theme.onSurface },
                      ]}
                      numberOfLines={1}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Optional hymn reference (Settings flow only) */}
            {!isHymnContext ? (
              <TextInput
                value={customHymnRef}
                onChangeText={setCustomHymnRef}
                placeholder={t.feedbackSheetHymnOptionalPlaceholder}
                placeholderTextColor={placeholderColor}
                maxLength={80}
                returnKeyType="next"
                style={[
                  styles.inputSingle,
                  {
                    color: theme.onSurface,
                    backgroundColor: fieldBg,
                    borderColor: fieldBorder,
                  },
                ]}
              />
            ) : null}

            {/* Clean message box */}
            <View style={styles.messageBlock}>
              <TextInput
                value={message}
                onChangeText={(val) => {
                  setMessage(val);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={
                  isHymnContext
                    ? t.feedbackSheetDetailsPlaceholderHymn
                    : t.feedbackSheetDetailsPlaceholderGeneral
                }
                placeholderTextColor={placeholderColor}
                multiline
                maxLength={MAX_MESSAGE_LEN}
                textAlignVertical="top"
                style={[
                  styles.inputMulti,
                  {
                    color: theme.onSurface,
                    backgroundColor: fieldBg,
                    borderColor: fieldBorder,
                  },
                ]}
              />
              {trimmedMessage.length > 0 && charsRemaining > 0 ? (
                <Text style={[styles.subtleHint, { color: mutedText }]}>
                  {t.feedbackSheetMinCharsHint.replace('{n}', String(charsRemaining))}
                </Text>
              ) : null}
            </View>

            {/* Compact contact email row (1-line summary when signed in; compact optional field for guests) */}
            {!editingEmail && contactEmail.trim().length > 0 ? (
              <View style={styles.emailSummaryRow}>
                <Text
                  style={[styles.emailSummaryText, { color: mutedText }]}
                  numberOfLines={1}
                >
                  {`${t.feedbackSheetReplyTo} ${contactEmail.trim()}`}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setEditingEmail(true);
                  }}
                  hitSlop={8}
                >
                  <Text
                    style={[
                      styles.emailChangeBtn,
                      { color: isDarkMode ? '#FFFFFF' : theme.primary },
                    ]}
                  >
                    {t.feedbackSheetChangeEmail}
                  </Text>
                </Pressable>
              </View>
            ) : (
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
                maxLength={120}
                style={[
                  styles.inputSingle,
                  {
                    color: theme.onSurface,
                    backgroundColor: fieldBg,
                    borderColor: fieldBorder,
                  },
                ]}
              />
            )}

            {errorMsg ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(239,68,68,0.14)'
                      : 'rgba(185,28,28,0.07)',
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
                        hymnNumber || undefined,
                        hymnTitle || undefined,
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
  headerCloseBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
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
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 14,
  },
  hymnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  hymnPillText: {
    ...fonts.sansBold,
    fontSize: 15,
    flex: 1,
    letterSpacing: -0.25,
  },
  chipGrid2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipHalf: {
    flexGrow: 1,
    flexBasis: '46%',
  },
  chipText: {
    ...fonts.sansBold,
    fontSize: 14,
    letterSpacing: -0.2,
  },
  messageBlock: {
    gap: 6,
  },
  inputSingle: {
    ...fonts.sansMedium,
    fontSize: 15,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputMulti: {
    ...fonts.sansMedium,
    fontSize: 15.5,
    lineHeight: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 13,
    minHeight: 124,
  },
  subtleHint: {
    ...fonts.sansMedium,
    fontSize: 12.5,
    paddingHorizontal: 4,
  },
  emailSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 4,
  },
  emailSummaryText: {
    ...fonts.sansMedium,
    fontSize: 13,
    flex: 1,
  },
  emailChangeBtn: {
    ...fonts.sansBold,
    fontSize: 13,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 6,
  },
  errorText: {
    ...fonts.sansSemiBold,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginTop: 2,
  },
  submitBtnText: {
    ...fonts.sansBold,
    fontSize: 16,
    letterSpacing: -0.25,
  },
  successWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 36,
  },
  successIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    ...fonts.sansBold,
    fontSize: 22,
    letterSpacing: -0.3,
    textAlign: 'center',
    marginBottom: 8,
  },
  successBody: {
    ...fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 18,
  },
  hymnPillSuccess: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 22,
  },
  hymnPillSuccessText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
  },
  doneBtn: {
    minWidth: 180,
  },
});
