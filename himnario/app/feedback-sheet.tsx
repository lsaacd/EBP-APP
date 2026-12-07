/**
 * FeedbackSheet Route (`/feedback-sheet`) — Native iOS 26 Liquid Glass `formSheet`
 * (and clean Android sheet) for structured hymn error reports & app feedback.
 *
 * Submits directly to `POST /app/feedback` -> D1 `web_feedback` (visible in
 * Moderation → Feedback) + admin notification email, with a 10-character minimum
 * so blank placeholder reports can never be sent and no personal admin email is exposed.
 */
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
  const headerAccent = isDarkMode ? '#ffffff' : theme.primary;
  const openedAtRef = useRef<number>(Date.now());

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

  const formattedHymnBanner = useMemo(() => {
    if (!isHymnContext) return '';
    if (hymnNumber && hymnTitle) return `#${hymnNumber} · ${hymnTitle}`;
    return hymnNumber ? `#${hymnNumber}` : hymnTitle;
  }, [hymnNumber, hymnTitle, isHymnContext]);

  const surfaceCardBg = isDarkMode
    ? 'rgba(255,255,255,0.06)'
    : 'rgba(255,255,255,0.88)';
  const surfaceBorder = isDarkMode
    ? 'rgba(255,255,255,0.10)'
    : 'rgba(23,18,17,0.09)';
  const chipBg = isDarkMode
    ? 'rgba(255,255,255,0.07)'
    : 'rgba(23,18,17,0.05)';
  const primaryFill = isDarkMode ? '#C84B4F' : theme.primary;
  const primaryText = '#FFFFFF';
  const mutedText = theme.onSurfaceVariant;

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
    <View
      style={[
        styles.root,
        {
          backgroundColor:
            isIOS && hasGlass ? 'transparent' : theme.background,
        },
      ]}
    >
      <Stack.Screen
        options={{
          title: sheetTitle,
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
                    size={18}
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
            style={[styles.fallbackCloseBtn, { backgroundColor: primaryFill }]}
          >
            <Text style={[styles.fallbackCloseText, { color: primaryText }]}>
              {t.close}
            </Text>
          </Pressable>
        </View>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={isIOS ? 'padding' : undefined}
        keyboardVerticalOffset={isIOS ? 56 : 0}
      >
        {submitted ? (
          <View style={styles.successWrap}>
            <View
              style={[
                styles.successIconRing,
                { backgroundColor: isDarkMode ? 'rgba(72,187,120,0.16)' : 'rgba(34,139,34,0.10)' },
              ]}
            >
              <AppMenuIcon
                ios="checkmark.circle.fill"
                android="check-circle"
                color={isDarkMode ? '#6EE7B7' : '#1E7E34'}
                size={44}
                containerSize={48}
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
                  { backgroundColor: surfaceCardBg, borderColor: surfaceBorder },
                ]}
              >
                <Text style={[styles.hymnPillSuccessText, { color: theme.onSurface }]}>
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
                { backgroundColor: primaryFill },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={[styles.submitBtnText, { color: primaryText }]}>
                {t.feedbackSheetDone}
              </Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            contentInsetAdjustmentBehavior={isIOS ? 'automatic' : undefined}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            indicatorStyle={isDarkMode ? 'white' : 'black'}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 24) + 24 },
            ]}
          >
            <Text style={[styles.subtitle, { color: mutedText }]}>
              {isHymnContext
                ? t.feedbackSheetSubtitleHymn
                : t.feedbackSheetSubtitleGeneral}
            </Text>

            {isHymnContext ? (
              <View
                style={[
                  styles.hymnCard,
                  { backgroundColor: surfaceCardBg, borderColor: surfaceBorder },
                ]}
              >
                <AppMenuIcon
                  ios="music.note"
                  android="music-note"
                  color={primaryFill}
                  size={18}
                  containerSize={24}
                  weight="semibold"
                />
                <Text
                  style={[styles.hymnCardText, { color: theme.onSurface }]}
                  numberOfLines={2}
                >
                  {formattedHymnBanner}
                </Text>
              </View>
            ) : null}

            {/* Category selector */}
            <Text style={[styles.sectionLabel, { color: mutedText }]}>
              {t.feedbackSheetCategoryLabel}
            </Text>
            <View style={styles.chipWrap}>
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
                      {
                        backgroundColor: active ? primaryFill : chipBg,
                        borderColor: active ? primaryFill : surfaceBorder,
                      },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <AppMenuIcon
                      ios={cat.iosIcon}
                      android={cat.androidIcon}
                      color={active ? primaryText : theme.onSurface}
                      size={14}
                      containerSize={16}
                      weight="semibold"
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? primaryText : theme.onSurface },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Optional hymn reference when opened from Settings */}
            {!isHymnContext ? (
              <View style={styles.fieldBlock}>
                <Text style={[styles.sectionLabel, { color: mutedText }]}>
                  {t.feedbackSheetHymnOptionalLabel}
                </Text>
                <TextInput
                  value={customHymnRef}
                  onChangeText={setCustomHymnRef}
                  placeholder={t.feedbackSheetHymnOptionalPlaceholder}
                  placeholderTextColor={mutedText}
                  maxLength={80}
                  returnKeyType="next"
                  style={[
                    styles.inputSingle,
                    {
                      color: theme.onSurface,
                      backgroundColor: surfaceCardBg,
                      borderColor: surfaceBorder,
                    },
                  ]}
                />
              </View>
            ) : null}

            {/* Required description */}
            <View style={styles.fieldBlock}>
              <View style={styles.labelRow}>
                <Text style={[styles.sectionLabel, { color: mutedText, marginBottom: 0 }]}>
                  {t.feedbackSheetDetailsLabel}
                </Text>
                <Text style={[styles.charCounter, { color: mutedText }]}>
                  {`${trimmedMessage.length}/${MAX_MESSAGE_LEN}`}
                </Text>
              </View>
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
                placeholderTextColor={mutedText}
                multiline
                maxLength={MAX_MESSAGE_LEN}
                textAlignVertical="top"
                autoFocus
                style={[
                  styles.inputMulti,
                  {
                    color: theme.onSurface,
                    backgroundColor: surfaceCardBg,
                    borderColor: surfaceBorder,
                  },
                ]}
              />
              {charsRemaining > 0 ? (
                <Text style={[styles.helperHint, { color: mutedText }]}>
                  {t.feedbackSheetMinCharsHint}
                </Text>
              ) : null}
            </View>

            {/* Optional contact email */}
            <View style={styles.fieldBlock}>
              <Text style={[styles.sectionLabel, { color: mutedText }]}>
                {t.feedbackSheetEmailLabel}
              </Text>
              <TextInput
                value={contactEmail}
                onChangeText={(val) => {
                  setContactEmail(val);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={t.feedbackSheetEmailPlaceholder}
                placeholderTextColor={mutedText}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={120}
                style={[
                  styles.inputSingle,
                  {
                    color: theme.onSurface,
                    backgroundColor: surfaceCardBg,
                    borderColor: surfaceBorder,
                  },
                ]}
              />
              <Text style={[styles.helperHint, { color: mutedText }]}>
                {t.feedbackSheetEmailHint}
              </Text>
            </View>

            {errorMsg ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: isDarkMode
                      ? 'rgba(220,38,38,0.16)'
                      : 'rgba(185,28,28,0.08)',
                    borderColor: isDarkMode
                      ? 'rgba(248,113,113,0.35)'
                      : 'rgba(185,28,28,0.25)',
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
                  backgroundColor: primaryFill,
                  opacity: !canSubmit ? 0.42 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={primaryText} size="small" />
              ) : null}
              <Text style={[styles.submitBtnText, { color: primaryText }]}>
                {submitting ? t.feedbackSheetSending : t.feedbackSheetSubmit}
              </Text>
            </Pressable>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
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
    ...fonts.bold,
    fontSize: 20,
  },
  fallbackCloseBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  fallbackCloseText: {
    ...fonts.semiBold,
    fontSize: 14,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  subtitle: {
    ...fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 16,
  },
  hymnCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 18,
  },
  hymnCardText: {
    ...fonts.bold,
    fontSize: 16,
    flex: 1,
  },
  sectionLabel: {
    ...fonts.semiBold,
    fontSize: 11,
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  charCounter: {
    ...fonts.regular,
    fontSize: 11,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    ...fonts.semiBold,
    fontSize: 13,
  },
  fieldBlock: {
    marginBottom: 18,
  },
  inputSingle: {
    ...fonts.regular,
    fontSize: 15,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  inputMulti: {
    ...fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 116,
  },
  helperHint: {
    ...fonts.regular,
    fontSize: 12,
    marginTop: 6,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    ...fonts.medium,
    fontSize: 13,
    lineHeight: 19,
  },
  fallbackLinkBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  fallbackLinkText: {
    ...fonts.semiBold,
    fontSize: 13,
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
    marginTop: 4,
  },
  submitBtnText: {
    ...fonts.semiBold,
    fontSize: 16,
  },
  successWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 40,
  },
  successIconRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  successTitle: {
    ...fonts.bold,
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 10,
  },
  successBody: {
    ...fonts.regular,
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
    ...fonts.semiBold,
    fontSize: 13,
  },
  doneBtn: {
    minWidth: 180,
  },
});
