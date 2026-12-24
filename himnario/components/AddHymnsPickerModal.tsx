/**
 * AddHymnsPickerModal — Native iOS `pageSheet` / clean Android searchable hymn picker
 * shared by both "Mis Favoritos" (`+` button) and Playlist Detail ("+ Agregar himnos").
 *
 * Features:
 * - Native iOS `pageSheet` presentation (smooth native swipe-to-dismiss, zero floating
 *   grabber artifact over artwork behind the modal).
 * - Clean sans-serif rows with tabular hymn numbers, audio waveform micro-badge, and
 *   tactile `+` / filled burgundy `✓` buttons.
 * - Full-width high-contrast bottom snackbar inside the modal (`Agregado` / `Quitado`)
 *   with a live `Deshacer` / `Undo` action that both removes and fetches hymns back.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Reanimated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import { hasHymnAudio } from '../data/audioRegistry';
import * as Haptics from '../utils/haptics';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import GlassSurface from './GlassSurface';
import AppMenuIcon from './AppMenuIcon';
import ToastCapsule from './ToastCapsule';

const IS_IOS = Platform.OS === 'ios';
const SNACKBAR_DURATION_MS = 4600;

function fold(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export interface AddHymnsPickerModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  selectedIds: Set<string>;
  onToggleHymn: (hymnId: string, currentlyIncluded: boolean) => void;
}

interface FeedbackState {
  id: number;
  hymnId: string;
  added: boolean;
  title: string;
}

export default function AddHymnsPickerModal({
  visible,
  onClose,
  title,
  subtitle,
  selectedIds,
  onToggleHymn,
}: AddHymnsPickerModalProps) {
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useAccessibilityPrefs();
  const { theme, isDarkMode } = useTheme();
  const { t, language, hymnLanguage } = useLanguage();
  const displayLang = language === 'en' ? 'en' : hymnLanguage;

  // Modals mounted inside NativeTabs inherit the tab bar's bottom safe area (~83pt on iOS 26)
  // even though a pageSheet has no tab bar. Read the physical window inset so the snackbar
  // stays grounded right above the home indicator.
  const rawBottomInset = IS_IOS
    ? (initialWindowMetrics?.insets.bottom ?? Math.min(insets.bottom, 34))
    : insets.bottom;
  const snackbarBottom = IS_IOS
    ? Math.max(rawBottomInset - 6, 14)
    : Math.max(rawBottomInset, 14) + 6;

  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackSeqRef = useRef(0);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setFeedback(null);
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
    }
  }, [visible]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const allLocalizedHymns = useMemo(
    () =>
      [...hymnsData, ...estribillosData].map((raw) =>
        getLocalizedHymn(raw as any, displayLang),
      ),
    [displayLang],
  );

  const filteredHymns = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return allLocalizedHymns;
    return allLocalizedHymns.filter(
      (h) => fold(String(h.number)).includes(q) || fold(h.title).includes(q),
    );
  }, [allLocalizedHymns, query]);

  const showFeedbackSnackbar = useCallback(
    (hymnId: string, added: boolean, hymnTitle: string) => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      feedbackSeqRef.current += 1;
      setFeedback({
        id: feedbackSeqRef.current,
        hymnId,
        added,
        title: hymnTitle,
      });
      feedbackTimerRef.current = setTimeout(() => {
        setFeedback(null);
        feedbackTimerRef.current = null;
      }, SNACKBAR_DURATION_MS);
    },
    [],
  );

  const handleRowPress = useCallback(
    (hymnId: string, hymnTitle: string) => {
      const included = selectedIds.has(hymnId);
      if (included) {
        Haptics.selectionAsync().catch(() => {});
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      onToggleHymn(hymnId, included);
      showFeedbackSnackbar(hymnId, !included, hymnTitle);
    },
    [onToggleHymn, selectedIds, showFeedbackSnackbar],
  );

  const handleUndoFeedback = useCallback(() => {
    if (!feedback) return;
    const { hymnId, added, title: hymnTitle } = feedback;
    const isCurrentlyIncluded = selectedIds.has(hymnId);
    Haptics.haptic.tap();

    // Idempotent reversal: if we just added it, remove it; if we just removed it, fetch it back.
    if (added && isCurrentlyIncluded) {
      onToggleHymn(hymnId, true);
    } else if (!added && !isCurrentlyIncluded) {
      onToggleHymn(hymnId, false);
    }
    // Flip snackbar state in place so the user can also fetch it back (or remove again).
    showFeedbackSnackbar(hymnId, !added, hymnTitle);
  }, [feedback, onToggleHymn, selectedIds, showFeedbackSnackbar]);

  const sheetBg = isDarkMode ? '#121214' : '#FAF7F2';
  const primaryInk = isDarkMode ? '#FFFFFF' : '#18181B';
  const mutedSub = isDarkMode ? 'rgba(235,235,245,0.56)' : '#6E6E73';
  const accentColor = isDarkMode ? '#E87378' : theme.primary;
  const checkBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const checkInk = isDarkMode ? '#141414' : '#FFFFFF';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(60,60,67,0.12)';
  const searchBg = isDarkMode ? 'rgba(255,255,255,0.09)' : '#FFFFFF';
  const searchBorder = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)';

  const countText = `${selectedIds.size} ${
    selectedIds.size === 1 ? t.songCount_one : t.songCount_other
  }`;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={IS_IOS ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            backgroundColor: sheetBg,
            paddingTop: IS_IOS ? 14 : Math.max(insets.top, 14),
          },
        ]}
      >
        {/* Header: Title + Live Count + Circular Done Checkmark */}
        <View style={styles.header}>
          <View style={styles.headerTitleCol}>
            <Text style={[styles.headerTitle, { color: primaryInk }]} numberOfLines={1}>
              {title}
            </Text>
            <Text style={[styles.headerSub, { color: mutedSub }]} numberOfLines={1}>
              {subtitle ? `${countText} · ${subtitle}` : countText}
            </Text>
          </View>

          <GlassSurface
            isInteractive
            glassEffectStyle="regular"
            intensity={64}
            style={[
              styles.doneBtn,
              !IS_IOS && {
                backgroundColor: checkBg,
                overflow: 'hidden',
              },
            ]}
          >
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel={t.close}
              style={[
                styles.doneBtnHit,
                IS_IOS && { backgroundColor: checkBg },
              ]}
            >
              <AppMenuIcon
                ios="checkmark"
                android="check"
                size={18}
                containerSize={22}
                weight="bold"
                color={checkInk}
              />
            </Pressable>
          </GlassSurface>
        </View>

        {/* Search Field */}
        <View
          style={[
            styles.searchBar,
            { backgroundColor: searchBg, borderColor: searchBorder },
          ]}
        >
          <AppMenuIcon
            ios="magnifyingglass"
            android="search"
            size={16}
            containerSize={20}
            weight="medium"
            color={mutedSub}
          />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.playlistSearchHymnsPlaceholder}
            placeholderTextColor={mutedSub}
            style={[styles.searchInput, { color: primaryInk }]}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
          {!IS_IOS && query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <AppMenuIcon
                ios="xmark.circle.fill"
                android="cancel"
                size={18}
                color={mutedSub}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Searchable Multi-Select Hymn List */}
        <FlatList
          data={filteredHymns}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          initialNumToRender={18}
          maxToRenderPerBatch={24}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingBottom: Math.max(rawBottomInset, 20) + 84,
          }}
          renderItem={({ item, index }) => {
            const hId = String(item.id);
            const included = selectedIds.has(hId);
            const hasAudio = hasHymnAudio(hId);
            return (
              <Pressable
                onPress={() => handleRowPress(hId, item.title)}
                accessibilityRole="button"
                accessibilityState={{ selected: included }}
                accessibilityLabel={`${item.number} ${item.title}`}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: hairline,
                  },
                  pressed && {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(0,0,0,0.03)',
                    transform: [{ scale: 0.992 }],
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rowNum,
                    { color: included ? accentColor : mutedSub },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {item.number}
                </Text>

                <View style={styles.rowTitleCol}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.rowTitle,
                      {
                        color: primaryInk,
                        ...(included ? fonts.sansSemiBold : fonts.sansMedium),
                      },
                    ]}
                  >
                    {item.title}
                  </Text>
                </View>

                {hasAudio ? (
                  <View
                    style={[
                      styles.audioBadge,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.09)'
                          : 'rgba(110,22,25,0.08)',
                      },
                    ]}
                  >
                    <AppMenuIcon
                      ios="waveform"
                      android="graphic-eq"
                      size={10}
                      color={accentColor}
                      weight="semibold"
                    />
                  </View>
                ) : null}

                <View
                  style={[
                    styles.statusCircle,
                    included
                      ? { backgroundColor: checkBg, borderColor: checkBg }
                      : {
                          backgroundColor: 'transparent',
                          borderColor: isDarkMode
                            ? 'rgba(255,255,255,0.26)'
                            : 'rgba(110,22,25,0.34)',
                        },
                  ]}
                >
                  <AppMenuIcon
                    ios={included ? 'checkmark' : 'plus'}
                    android={included ? 'check' : 'add'}
                    size={13}
                    containerSize={16}
                    weight="bold"
                    color={included ? checkInk : accentColor}
                  />
                </View>
              </Pressable>
            );
          }}
        />

        {/* Full-Width High-Contrast Undo Snackbar grounded above the home indicator */}
        {feedback ? (
          <Reanimated.View
            key="picker-snackbar"
            entering={
              reduceMotion
                ? FadeIn.duration(140)
                : FadeInDown.springify().damping(24).stiffness(320).mass(0.72)
            }
            exiting={reduceMotion ? FadeOut.duration(120) : FadeOutDown.duration(160)}
            pointerEvents="box-none"
            style={[
              styles.feedbackWrap,
              { bottom: snackbarBottom },
            ]}
          >
            <ToastCapsule
              variant={feedback.added ? 'success' : 'undo'}
              message={
                subtitle
                  ? (feedback.added ? t.addedToTarget : t.removedFromTarget).replace(
                      '{target}',
                      subtitle,
                    )
                  : feedback.added
                    ? t.hymnAddedBanner
                    : t.hymnRemovedBanner
              }
              description={feedback.title}
              durationMs={SNACKBAR_DURATION_MS}
              toastKey={feedback.id}
              horizontalInset={14}
              action={{
                label: t.undoAction,
                onPress: handleUndoFeedback,
              }}
            />
          </Reanimated.View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 12,
    gap: 12,
  },
  headerTitleCol: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    ...fonts.roundedBold,
    fontSize: 24,
    letterSpacing: -0.4,
  },
  headerSub: {
    ...fonts.sansRegular,
    fontSize: 13.5,
  },
  doneBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: 'hidden',
  },
  doneBtnHit: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    marginHorizontal: 18,
    marginBottom: 10,
    height: 44,
    borderRadius: 13,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    ...fonts.sansRegular,
    flex: 1,
    fontSize: 15.5,
    paddingVertical: 0,
  },
  row: {
    minHeight: 54,
    paddingVertical: 11,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowNum: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    width: 38,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  rowTitleCol: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15.5,
    letterSpacing: -0.15,
  },
  audioBadge: {
    width: 20,
    height: 16,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 50,
  },
});
