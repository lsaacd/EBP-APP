/**
 * AddHymnsPickerModal — Native iOS `pageSheet` / clean Android searchable hymn picker
 * shared by both "Mis Favoritos" (`+` button) and Playlist Detail ("+ Agregar himnos").
 *
 * Modeled on Code with Beto's Oyelo & Kujun sheet restraint:
 * - Crisp title, single-line count (no echoed subtitle), and native `Done` pill.
 * - Borderless system-style search field.
 * - Calm rows: neutral tabular number, full-width title, title-aligned hairline divider,
 *   and a single trailing animated `checkmark.circle.fill` / `circle` control (zero micro-badges,
 *   zero Reachability-conflicting bottom toast).
 */
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import * as Haptics from '../utils/haptics';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import AppMenuIcon from './AppMenuIcon';

const IS_IOS = Platform.OS === 'ios';

interface PickerCheckIconProps {
  checked: boolean;
  selectedColor: string;
  unselectedColor: string;
  reduceMotion: boolean;
}

const PickerCheckIcon = React.memo(function PickerCheckIcon({
  checked,
  selectedColor,
  unselectedColor,
  reduceMotion,
}: PickerCheckIconProps) {
  const scale = useSharedValue(1);
  const prevCheckedRef = useRef(checked);

  useEffect(() => {
    const prev = prevCheckedRef.current;
    prevCheckedRef.current = checked;
    if (prev === checked || reduceMotion) return;
    if (checked) {
      scale.value = withSequence(
        withTiming(0.8, { duration: 60 }),
        withSpring(1, { damping: 14, stiffness: 420, mass: 0.6 }),
      );
    } else {
      scale.value = withSequence(
        withTiming(0.88, { duration: 55 }),
        withSpring(1, { damping: 18, stiffness: 380, mass: 0.65 }),
      );
    }
  }, [checked, reduceMotion, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Reanimated.View style={[styles.checkWrap, animStyle]}>
      <AppMenuIcon
        ios={checked ? 'checkmark.circle.fill' : 'circle'}
        android={checked ? 'check-circle' : 'radio-button-unchecked'}
        size={22}
        containerSize={24}
        weight="regular"
        color={checked ? selectedColor : unselectedColor}
      />
    </Reanimated.View>
  );
});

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

interface IndexedPickerHymn {
  id: string;
  numberLabel: string;
  title: string;
  searchId: string;
  searchNum: string;
  searchTitle: string;
}

const PickerHymnRow = React.memo(function PickerHymnRow({
  item,
  included,
  rowHeight,
  isDarkMode,
  primaryInk,
  mutedSub,
  selectedIconColor,
  unselectedIconColor,
  hairline,
  reduceMotion,
  onPress,
}: {
  item: IndexedPickerHymn;
  included: boolean;
  rowHeight: number;
  isDarkMode: boolean;
  primaryInk: string;
  mutedSub: string;
  selectedIconColor: string;
  unselectedIconColor: string;
  hairline: string;
  reduceMotion: boolean;
  onPress: (hymnId: string) => void;
}) {
  return (
    <View style={{ height: rowHeight }}>
      <Pressable
        onPress={() => onPress(item.id)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: included }}
        accessibilityLabel={`${item.numberLabel} ${item.title}`}
        style={({ pressed }) => [
          styles.row,
          { height: rowHeight - StyleSheet.hairlineWidth },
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
          {item.numberLabel}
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

        <PickerCheckIcon
          checked={included}
          selectedColor={selectedIconColor}
          unselectedColor={unselectedIconColor}
          reduceMotion={reduceMotion}
        />
      </Pressable>
      <View style={[styles.separator, { backgroundColor: hairline }]} />
    </View>
  );
});

export interface AddHymnsPickerModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  selectedIds: Set<string>;
  onToggleHymn: (hymnId: string, currentlyIncluded: boolean) => void;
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
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const rowHeight = Math.round(52 * Math.min(Math.max(fontScale, 1), 1.6));
  const { reduceMotion } = useAccessibilityPrefs();
  const { theme, isDarkMode } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const displayLang = hymnLanguage;

  const [keyboardOverlap, setKeyboardOverlap] = useState(0);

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
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    if (!visible) {
      setQuery('');
    }
  }, [visible]);

  const indexedHymns = useMemo<IndexedPickerHymn[]>(
    () =>
      [...hymnsData, ...estribillosData].map((raw) => {
        const h = getLocalizedHymn(raw as any, displayLang);
        const id = String(h.id);
        const numberLabel = id.startsWith('E') ? `E${h.number}` : String(h.number);
        const title = String(h.title);
        return {
          id,
          numberLabel,
          title,
          searchId: fold(id),
          searchNum: fold(String(h.number)),
          searchTitle: fold(title),
        };
      }),
    [displayLang],
  );

  const filteredHymns = useMemo(() => {
    const q = fold(deferredQuery.trim());
    if (!q) return indexedHymns;
    return indexedHymns.filter(
      (h) =>
        h.searchId.includes(q) ||
        h.searchNum.includes(q) ||
        h.searchTitle.includes(q),
    );
  }, [deferredQuery, indexedHymns]);

  const keyExtractor = useCallback((item: IndexedPickerHymn) => item.id, []);
  const getItemLayout = useCallback(
    (_data: ArrayLike<IndexedPickerHymn> | null | undefined, index: number) => ({
      length: rowHeight,
      offset: rowHeight * index,
      index,
    }),
    [rowHeight],
  );

  const handleRowPress = useCallback(
    (hymnId: string) => {
      const included = selectedIds.has(hymnId);
      if (included) {
        Haptics.selectionAsync().catch(() => {});
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      onToggleHymn(hymnId, included);
    },
    [onToggleHymn, selectedIds],
  );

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
      supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']}
      onRequestClose={onClose}
    >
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

        {/* Calm Full-Width Hymn Rows (Zero Micro-Badges, O(1) getItemLayout) */}
        <FlatList
          data={filteredHymns}
          keyExtractor={keyExtractor}
          getItemLayout={getItemLayout}
          extraData={selectedIds}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={IS_IOS}
          showsVerticalScrollIndicator={false}
          initialNumToRender={18}
          maxToRenderPerBatch={24}
          windowSize={9}
          removeClippedSubviews={false}
          contentContainerStyle={{
            paddingBottom:
              keyboardOverlap > 0
                ? (IS_IOS ? 24 : keyboardOverlap + 24)
                : Math.max(insets.bottom, 20) + 16,
          }}
          renderItem={({ item }) => (
            <PickerHymnRow
              item={item}
              included={selectedIds.has(item.id)}
              rowHeight={rowHeight}
              isDarkMode={isDarkMode}
              primaryInk={primaryInk}
              mutedSub={mutedSub}
              selectedIconColor={selectedIconColor}
              unselectedIconColor={unselectedIconColor}
              hairline={hairline}
              reduceMotion={reduceMotion}
              onPress={handleRowPress}
            />
          )}
        />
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
});
