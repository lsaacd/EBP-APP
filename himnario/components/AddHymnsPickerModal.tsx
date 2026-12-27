/**
 * AddHymnsPickerModal — Native iOS `pageSheet` / clean Android searchable hymn picker
 * shared by both "Mis Favoritos" (`+` button) and Playlist Detail ("+ Agregar himnos").
 *
 * Modeled on Code with Beto's Oyelo & Kujun sheet restraint:
 * - Crisp title, single-line count (no echoed subtitle), and native `Done` pill.
 * - Borderless system-style search field.
 * - Calm rows: neutral tabular number, full-width title, title-aligned hairline divider,
 *   and a single trailing `checkmark.circle.fill` / `circle` control (zero micro-badges).
 * - Concise, non-truncating Undo snackbar (`Agregado` / `Eliminado` + hymn title).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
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
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import * as Haptics from '../utils/haptics';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import AppMenuIcon from './AppMenuIcon';
import ToastCapsule from './ToastCapsule';

const IS_IOS = Platform.OS === 'ios';
const SNACKBAR_DURATION_MS = 4200;

function fold(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isRedundantSubtitle(title: string, subtitle?: string): boolean {
  if (!subtitle) return true;
  const normTitle = fold(title);
  const normSub = fold(subtitle).replace(/\b(mis|my)\s+/g, '').trim();
  return Boolean(normSub) && normTitle.includes(normSub);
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
  const { height: windowHeight } = useWindowDimensions();
  const { reduceMotion } = useAccessibilityPrefs();
  const { theme, isDarkMode } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const displayLang = hymnLanguage;

  // Modals mounted inside NativeTabs inherit the tab bar's bottom safe area (~83pt on iOS 26)
  // even though a pageSheet has no tab bar. Read the physical window inset so the snackbar
  // stays grounded right above the home indicator (or lifts above the keyboard when open).
  const rawBottomInset = IS_IOS
    ? (initialWindowMetrics?.insets.bottom ?? Math.min(insets.bottom, 34))
    : insets.bottom;
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const snackbarBottom =
    keyboardOverlap > 0
      ? keyboardOverlap + 10
      : IS_IOS
        ? Math.max(rawBottomInset - 6, 14)
        : Math.max(rawBottomInset, 14) + 6;

  useEffect(() => {
    if (!visible) {
      setKeyboardOverlap(0);
      return;
    }
    const showEvent = IS_IOS ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = IS_IOS ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (e: any) => {
      const endY = e?.endCoordinates?.screenY;
      const kbH = e?.endCoordinates?.height ?? 0;
      const overlap =
        typeof endY === 'number' && endY > 0 && windowHeight > endY
          ? windowHeight - endY
          : kbH;
      setKeyboardOverlap(Math.max(0, Math.round(overlap)));
    };
    const onHide = () => setKeyboardOverlap(0);
    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [visible, windowHeight]);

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
      (h) =>
        fold(String(h.id)).includes(q) ||
        fold(String(h.number)).includes(q) ||
        fold(h.title).includes(q),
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

  const dismissFeedback = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    setFeedback(null);
  }, []);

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

    if (added && isCurrentlyIncluded) {
      onToggleHymn(hymnId, true);
    } else if (!added && !isCurrentlyIncluded) {
      onToggleHymn(hymnId, false);
    }
    showFeedbackSnackbar(hymnId, !added, hymnTitle);
  }, [feedback, onToggleHymn, selectedIds, showFeedbackSnackbar]);

  const sheetBg = isDarkMode ? '#121214' : '#FCF9F2';
  const primaryInk = isDarkMode ? '#FFFFFF' : '#18181B';
  const mutedSub = isDarkMode ? 'rgba(235,235,245,0.52)' : '#78716C';
  const selectedIconColor = isDarkMode ? '#FFFFFF' : theme.primary;
  const unselectedIconColor = isDarkMode
    ? 'rgba(235,235,245,0.28)'
    : 'rgba(60,60,67,0.28)';
  const doneBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const doneInk = isDarkMode ? '#141414' : '#FFFFFF';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(60,60,67,0.10)';
  const searchBg = isDarkMode
    ? 'rgba(255,255,255,0.10)'
    : 'rgba(118,118,128,0.11)';

  const countText = `${selectedIds.size} ${
    selectedIds.size === 1 ? t.songCount_one : t.songCount_other
  }`;
  const headerSubtitle = isRedundantSubtitle(title, subtitle)
    ? countText
    : `${countText} · ${subtitle}`;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={IS_IOS ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
      <View
        style={[
          styles.root,
          {
            backgroundColor: sheetBg,
            paddingTop: IS_IOS ? 18 : Math.max(insets.top, 14),
          },
        ]}
      >
        {/* Minimal Native Header: Title + Concise Count + Done Pill */}
        <View style={styles.header}>
          <View style={styles.headerTitleCol}>
            <Text style={[styles.headerTitle, { color: primaryInk }]} numberOfLines={1}>
              {title}
            </Text>
            <Text
              style={[
                styles.headerSub,
                { color: mutedSub, fontVariant: ['tabular-nums'] },
              ]}
              numberOfLines={1}
            >
              {headerSubtitle}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onClose();
            }}
            accessibilityRole="button"
            accessibilityLabel={t.done}
            style={({ pressed }) => [
              styles.donePill,
              { backgroundColor: doneBg },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Text style={[styles.donePillText, { color: doneInk }]}>
              {t.done}
            </Text>
          </Pressable>
        </View>

        {/* System-Style Borderless Search Bar */}
        <View style={[styles.searchBar, { backgroundColor: searchBg }]}>
          <AppMenuIcon
            ios="magnifyingglass"
            android="search"
            size={16}
            containerSize={18}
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

        <View style={[styles.topRule, { backgroundColor: hairline }]} />

        {/* Calm Full-Width Hymn Rows (Zero Micro-Badges) */}
        <FlatList
          data={filteredHymns}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={IS_IOS}
          showsVerticalScrollIndicator={false}
          initialNumToRender={18}
          maxToRenderPerBatch={24}
          contentContainerStyle={{
            paddingBottom:
              keyboardOverlap > 0
                ? (IS_IOS ? 76 : keyboardOverlap + 84)
                : Math.max(rawBottomInset, 20) + 84,
          }}
          ItemSeparatorComponent={() => (
            <View style={[styles.separator, { backgroundColor: hairline }]} />
          )}
          renderItem={({ item }) => {
            const hId = String(item.id);
            const included = selectedIds.has(hId);
            const numberLabel = hId.startsWith('E')
              ? `E${item.number}`
              : String(item.number);
            return (
              <Pressable
                onPress={() => handleRowPress(hId, item.title)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: included }}
                accessibilityLabel={`${numberLabel} ${item.title}`}
                style={({ pressed }) => [
                  styles.row,
                  pressed && {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(0,0,0,0.035)',
                  },
                ]}
              >
                <Text
                  style={[styles.rowNum, { color: mutedSub }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {numberLabel}
                </Text>

                <Text
                  numberOfLines={1}
                  style={[
                    styles.rowTitle,
                    {
                      color: primaryInk,
                      ...(included ? fonts.sansSemiBold : fonts.sansRegular),
                    },
                  ]}
                >
                  {item.title}
                </Text>

                <View style={styles.checkWrap}>
                  <AppMenuIcon
                    ios={included ? 'checkmark.circle.fill' : 'circle'}
                    android={included ? 'check-circle' : 'radio-button-unchecked'}
                    size={22}
                    containerSize={24}
                    weight="regular"
                    color={included ? selectedIconColor : unselectedIconColor}
                  />
                </View>
              </Pressable>
            );
          }}
        />

        {/* Concise Non-Truncating Undo Snackbar */}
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
            style={[styles.feedbackWrap, { bottom: snackbarBottom }]}
          >
            <ToastCapsule
              variant={feedback.added ? 'success' : 'undo'}
              message={feedback.added ? t.hymnAddedBanner : t.hymnRemovedBanner}
              description={feedback.title}
              durationMs={SNACKBAR_DURATION_MS}
              toastKey={feedback.id}
              horizontalInset={14}
              onDismiss={dismissFeedback}
              action={{
                label: t.undoAction,
                onPress: handleUndoFeedback,
              }}
            />
          </Reanimated.View>
        ) : null}
      </View>
      </GestureHandlerRootView>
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
    paddingBottom: 12,
    gap: 12,
  },
  headerTitleCol: {
    flex: 1,
    gap: 1,
  },
  headerTitle: {
    ...fonts.sansBold,
    fontSize: 22,
    letterSpacing: -0.35,
  },
  headerSub: {
    ...fonts.sansRegular,
    fontSize: 13.5,
  },
  donePill: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donePillText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    letterSpacing: -0.15,
  },
  searchBar: {
    marginHorizontal: 16,
    marginBottom: 10,
    height: 40,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    ...fonts.sansRegular,
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
  topRule: {
    height: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 52,
    paddingVertical: 11,
    paddingLeft: 12,
    paddingRight: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowNum: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    width: 46,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  rowTitle: {
    flex: 1,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  checkWrap: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 66,
  },
  feedbackWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 50,
  },
});
