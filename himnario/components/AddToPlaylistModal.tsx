/**
 * AddToPlaylistModal — Native iOS `pageSheet` / clean Android playlist picker
 * matching the Apple Music iOS 26 aesthetic of `Favoritos → Listas` and `AddHymnsPickerModal`.
 *
 * Features:
 * - True native iOS `pageSheet` presentation (works cleanly above HymnDetail,
 *   FavoritesScreen, AND MusicPlayer with native swipe-down dismiss anywhere).
 * - Minimal native header: title, current hymn reference subtitle, and a single
 *   top-right `Listo` pill (no redundant bottom button, no Reachability-triggering
 *   bottom toast).
 * - Apple Music–style playlist rows with 48×48 cover artwork thumbnails, live
 *   hymn counts, animated `checkmark.circle.fill` / `circle`, and semantic haptics.
 * - Embedded Apple Music "Nueva lista" step (cover photo picker + centered title)
 *   that avoids nested iOS `<Modal>` bugs and automatically adds the current hymn
 *   into the newly created playlist in one step.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  FadeIn,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { usePlaylists, type Playlist } from '../context/PlaylistsContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import * as Haptics from '../utils/haptics';
import { persistPlaylistCover } from '../utils/playlistCovers';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import AppMenuIcon from './AppMenuIcon';
import GlassSurface from './GlassSurface';

const IS_IOS = Platform.OS === 'ios';
const EBP_HYMN_COVER = require('../assets/images/EBP_HYMN_COVER.png');

const PLAYLIST_TINTS = [
  'rgba(110, 22, 25, 0.34)',
  'rgba(22, 54, 92, 0.36)',
  'rgba(122, 86, 28, 0.34)',
  'rgba(24, 78, 56, 0.34)',
  'rgba(78, 34, 86, 0.34)',
];

const ALL_HYMNS_BY_ID = new Map<string, any>(
  [...(hymnsData as any[]), ...(estribillosData as any[])].map((item) => [
    String(item.id),
    item,
  ]),
);

function fold(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

interface AnimatedCheckIconProps {
  checked: boolean;
  selectedColor: string;
  unselectedColor: string;
  reduceMotion: boolean;
}

const AnimatedCheckIcon = React.memo(function AnimatedCheckIcon({
  checked,
  selectedColor,
  unselectedColor,
  reduceMotion,
}: AnimatedCheckIconProps) {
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

export interface AddToPlaylistModalProps {
  visible: boolean;
  onClose: () => void;
  hymnId: string;
}

export default function AddToPlaylistModal({
  visible,
  onClose,
  hymnId,
}: AddToPlaylistModalProps) {
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useAccessibilityPrefs();
  const { theme, isDarkMode } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const {
    playlists,
    createPlaylist,
    addHymnToPlaylist,
    removeHymnFromPlaylist,
    isHymnInPlaylist,
  } = usePlaylists();

  const [mode, setMode] = useState<'list' | 'create'>('list');
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newCoverUri, setNewCoverUri] = useState<string | undefined>(undefined);
  const [failedCovers, setFailedCovers] = useState<Record<string, true>>({});

  useEffect(() => {
    if (!visible) {
      setMode('list');
      setQuery('');
      setNewName('');
      setNewCoverUri(undefined);
    }
  }, [visible]);

  const hymnSummary = useMemo(() => {
    const raw = ALL_HYMNS_BY_ID.get(String(hymnId));
    if (!raw) return '';
    const loc = getLocalizedHymn(raw, hymnLanguage);
    const numTag = String(loc.id).startsWith('E')
      ? `E${loc.number}`
      : `#${loc.number}`;
    return `${numTag} · ${loc.title}`;
  }, [hymnId, hymnLanguage]);

  const sortedPlaylists = useMemo<Playlist[]>(() => {
    const ordered = [...playlists].sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0),
    );
    const q = fold(query.trim());
    if (!q) return ordered;
    return ordered.filter((p) => fold(p.name).includes(q));
  }, [playlists, query]);

  const showSearch = playlists.length >= 5;

  const handleRequestClose = useCallback(() => {
    if (mode === 'create') {
      Keyboard.dismiss();
      setMode('list');
      setNewName('');
      setNewCoverUri(undefined);
      return;
    }
    Keyboard.dismiss();
    onClose();
  }, [mode, onClose]);

  const handleCloseDone = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const handleTogglePlaylist = useCallback(
    (playlistId: string) => {
      const included = isHymnInPlaylist(playlistId, hymnId);
      if (included) {
        Haptics.selectionAsync().catch(() => {});
        removeHymnFromPlaylist(playlistId, hymnId);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        addHymnToPlaylist(playlistId, hymnId);
      }
    },
    [addHymnToPlaylist, hymnId, isHymnInPlaylist, removeHymnFromPlaylist],
  );

  const openCreateStep = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Keyboard.dismiss();
    setNewName('');
    setNewCoverUri(undefined);
    setMode('create');
  }, []);

  const cancelCreateStep = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    Keyboard.dismiss();
    setMode('list');
    setNewName('');
    setNewCoverUri(undefined);
  }, []);

  const handleCreateConfirm = useCallback(() => {
    const trimmed = newName.trim().slice(0, 100);
    if (!trimmed) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Keyboard.dismiss();
    const initialIds = hymnId ? [String(hymnId)] : undefined;
    createPlaylist(trimmed, newCoverUri, initialIds);
    setNewName('');
    setNewCoverUri(undefined);
    setQuery('');
    setMode('list');
  }, [createPlaylist, hymnId, newCoverUri, newName]);

  const pickFromLibrary = useCallback(async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const durableUri = await persistPlaylistCover(result.assets[0].uri);
        setNewCoverUri(durableUri);
      }
    } catch {
      // Ignore picker cancellation/errors
    }
  }, []);

  const pickFromCamera = useCallback(async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const durableUri = await persistPlaylistCover(result.assets[0].uri);
        setNewCoverUri(durableUri);
      }
    } catch {
      // Ignore camera cancellation/errors
    }
  }, []);

  const openCoverPicker = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Keyboard.dismiss();

    if (IS_IOS) {
      const options = newCoverUri
        ? [
            t.playlistCoverTakePhoto,
            t.playlistCoverChoosePhoto,
            t.playlistCoverRemovePhoto,
            t.cancel,
          ]
        : [t.playlistCoverTakePhoto, t.playlistCoverChoosePhoto, t.cancel];
      const cancelButtonIndex = options.length - 1;
      const destructiveButtonIndex = newCoverUri ? 2 : undefined;

      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex, destructiveButtonIndex },
        (idx) => {
          if (idx === 0) void pickFromCamera();
          else if (idx === 1) void pickFromLibrary();
          else if (newCoverUri && idx === 2) setNewCoverUri(undefined);
        },
      );
      return;
    }

    Alert.alert(t.playlistsNewTitle, undefined, [
      { text: t.playlistCoverTakePhoto, onPress: () => void pickFromCamera() },
      { text: t.playlistCoverChoosePhoto, onPress: () => void pickFromLibrary() },
      ...(newCoverUri
        ? [
            {
              text: t.playlistCoverRemovePhoto,
              style: 'destructive' as const,
              onPress: () => setNewCoverUri(undefined),
            },
          ]
        : []),
      { text: t.cancel, style: 'cancel' },
    ]);
  }, [
    newCoverUri,
    pickFromCamera,
    pickFromLibrary,
    t.cancel,
    t.playlistCoverChoosePhoto,
    t.playlistCoverRemovePhoto,
    t.playlistCoverTakePhoto,
    t.playlistsNewTitle,
  ]);

  const sheetBg = isDarkMode ? '#121214' : '#FCF9F2';
  const primaryInk = isDarkMode ? '#FFFFFF' : '#18181B';
  const mutedSub = isDarkMode ? 'rgba(235,235,245,0.52)' : '#78716C';
  const accentColor = isDarkMode ? '#FFFFFF' : theme.primary;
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
  const artworkCardBg = isDarkMode ? '#222226' : '#F3F3F5';
  const artworkBorder = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(60,60,67,0.16)';
  const disabledCheckBg = isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(120,120,128,0.16)';
  const disabledCheckInk = isDarkMode ? 'rgba(255,255,255,0.34)' : 'rgba(60,60,67,0.38)';
  const canCreate = newName.trim().length > 0;
  const cleanTitle = t.addToPlaylist.replace(/\.+$/, '');

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={IS_IOS ? 'pageSheet' : 'fullScreen'}
      supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']}
      onRequestClose={handleRequestClose}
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
        {mode === 'create' ? (
          <Reanimated.View
            key="create-step"
            entering={reduceMotion ? FadeIn.duration(120) : FadeInRight.duration(180)}
            style={styles.root}
          >
            <KeyboardAvoidingView
              behavior={IS_IOS ? 'padding' : undefined}
              style={styles.createRoot}
            >
              {/* Apple Music Top Bar: Circular Back | Centered Title | Circular Checkmark */}
              <View style={styles.createTopBar}>
                <GlassSurface
                  isInteractive
                  glassEffectStyle="regular"
                  intensity={62}
                  style={[
                    styles.roundBtn,
                    !IS_IOS && {
                      backgroundColor: isDarkMode
                        ? 'rgba(255,255,255,0.10)'
                        : 'rgba(0,0,0,0.06)',
                    },
                  ]}
                >
                  <Pressable
                    onPress={cancelCreateStep}
                    accessibilityRole="button"
                    accessibilityLabel={t.cancel}
                    style={styles.roundBtnHit}
                  >
                    <AppMenuIcon
                      ios="chevron.left"
                      android="arrow-back"
                      size={17}
                      containerSize={22}
                      weight="semibold"
                      color={primaryInk}
                    />
                  </Pressable>
                </GlassSurface>

                <Text style={[styles.createBarTitle, { color: primaryInk }]} numberOfLines={1}>
                  {t.playlistsNewTitle}
                </Text>

                <Pressable
                  onPress={handleCreateConfirm}
                  disabled={!canCreate}
                  accessibilityRole="button"
                  accessibilityLabel={t.playlistsCreateButton}
                  style={({ pressed }) => [
                    styles.roundBtnHit,
                    {
                      backgroundColor: canCreate ? doneBg : disabledCheckBg,
                      opacity: pressed && canCreate ? 0.82 : 1,
                    },
                  ]}
                >
                  <AppMenuIcon
                    ios="checkmark"
                    android="check"
                    size={17}
                    containerSize={22}
                    weight="bold"
                    color={canCreate ? doneInk : disabledCheckInk}
                  />
                </Pressable>
              </View>

              {/* Centered Cover Square + Title Field + Auto-Include Hymn Pill */}
              <View style={styles.createBody}>
                <Pressable
                  onPress={openCoverPicker}
                  accessibilityRole="button"
                  accessibilityLabel={t.playlistCoverChoosePhoto}
                  style={({ pressed }) => [
                    styles.artworkSquare,
                    {
                      backgroundColor: artworkCardBg,
                      borderColor: artworkBorder,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  {newCoverUri ? (
                    <Image
                      source={{ uri: newCoverUri }}
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.photoBadge,
                        { backgroundColor: isDarkMode ? '#FFFFFF' : '#141414' },
                      ]}
                    >
                      <AppMenuIcon
                        ios="photo"
                        android="add-photo-alternate"
                        size={22}
                        containerSize={28}
                        weight="medium"
                        color={isDarkMode ? '#141414' : '#FFFFFF'}
                      />
                    </View>
                  )}
                </Pressable>

                <View style={[styles.titleInputWrap, { borderBottomColor: dividerColor }]}>
                  <TextInput
                    value={newName}
                    onChangeText={setNewName}
                    placeholder={t.playlistTitleInputPlaceholder}
                    placeholderTextColor={mutedSub}
                    maxLength={80}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={handleCreateConfirm}
                    textAlign="center"
                    selectionColor={theme.primary}
                    keyboardAppearance={isDarkMode ? 'dark' : 'light'}
                    style={[styles.titleInput, { color: primaryInk }]}
                  />
                </View>

                {hymnSummary ? (
                  <View
                    style={[
                      styles.subtitlePill,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.09)'
                          : 'rgba(110,22,25,0.08)',
                      },
                    ]}
                  >
                    <AppMenuIcon
                      ios="music.note.list"
                      android="queue-music"
                      size={13}
                      weight="semibold"
                      color={isDarkMode ? '#F4C7C9' : theme.primary}
                    />
                    <Text
                      style={[
                        styles.subtitlePillText,
                        {
                          color: isDarkMode ? '#F4C7C9' : theme.primary,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {hymnSummary}
                    </Text>
                  </View>
                ) : null}
              </View>
            </KeyboardAvoidingView>
          </Reanimated.View>
        ) : (
          <Reanimated.View
            key="list-step"
            entering={FadeIn.duration(140)}
            style={styles.root}
          >
            {/* Minimal Native Header: Title + Hymn Reference + Single Done Pill */}
            <View style={styles.header}>
              <View style={styles.headerTitleCol}>
                <Text style={[styles.headerTitle, { color: primaryInk }]} numberOfLines={1}>
                  {cleanTitle}
                </Text>
                {hymnSummary ? (
                  <Text
                    style={[
                      styles.headerSub,
                      { color: mutedSub, fontVariant: ['tabular-nums'] },
                    ]}
                    numberOfLines={1}
                  >
                    {hymnSummary}
                  </Text>
                ) : null}
              </View>

              <Pressable
                onPress={handleCloseDone}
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

            {/* System-Style Search Bar (auto-appears when 5+ playlists exist) */}
            {showSearch ? (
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
                  placeholder={t.playlistsSearchPlaceholder}
                  placeholderTextColor={mutedSub}
                  style={[styles.searchInput, { color: primaryInk }]}
                  clearButtonMode="while-editing"
                  returnKeyType="search"
                  keyboardAppearance={isDarkMode ? 'dark' : 'light'}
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
            ) : null}

            <View style={[styles.topRule, { backgroundColor: hairline }]} />

            {/* Apple Music / Favoritos → Listas Playlist Rows */}
            <FlatList
              data={sortedPlaylists}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              automaticallyAdjustKeyboardInsets={IS_IOS}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: Math.max(insets.bottom, 24) + 16,
              }}
              ListHeaderComponent={
                query.trim().length === 0 ? (
                  <View>
                    <Pressable
                      onPress={openCreateStep}
                      accessibilityRole="button"
                      accessibilityLabel={t.playlistsNewTitle}
                      style={({ pressed }) => [
                        styles.row,
                        pressed && {
                          backgroundColor: isDarkMode
                            ? 'rgba(255,255,255,0.05)'
                            : 'rgba(0,0,0,0.035)',
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.newPlaylistThumb,
                          {
                            backgroundColor: isDarkMode
                              ? 'rgba(255,255,255,0.07)'
                              : 'rgba(110,22,25,0.07)',
                            borderColor: isDarkMode
                              ? 'rgba(255,255,255,0.12)'
                              : 'rgba(110,22,25,0.14)',
                          },
                        ]}
                      >
                        <AppMenuIcon
                          ios="plus"
                          android="add"
                          size={22}
                          color={accentColor}
                          weight="semibold"
                        />
                      </View>
                      <View style={styles.rowTextCol}>
                        <Text
                          numberOfLines={1}
                          style={[styles.rowTitle, fonts.sansSemiBold, { color: accentColor }]}
                        >
                          {t.playlistsNewTitle}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[styles.rowSub, { color: mutedSub }]}
                        >
                          {t.playlistsCreateButton}
                        </Text>
                      </View>
                      <AppMenuIcon
                        ios="chevron.right"
                        android="chevron-right"
                        size={15}
                        containerSize={20}
                        weight="semibold"
                        color={unselectedIconColor}
                      />
                    </Pressable>
                    {sortedPlaylists.length > 0 ? (
                      <View style={[styles.separator, { backgroundColor: hairline }]} />
                    ) : null}
                  </View>
                ) : undefined
              }
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <Text style={[styles.emptyText, { color: mutedSub }]}>
                    {query.trim().length > 0
                      ? t.hymnsNoResultsFound
                      : t.playlistsNewSubtitle}
                  </Text>
                </View>
              }
              ItemSeparatorComponent={() => (
                <View style={[styles.separator, { backgroundColor: hairline }]} />
              )}
              renderItem={({ item, index }) => {
                const included = isHymnInPlaylist(item.id, hymnId);
                const tintWash = PLAYLIST_TINTS[index % PLAYLIST_TINTS.length];
                const hasCustomCover = Boolean(item.coverUri && !failedCovers[item.id]);
                const countLabel = `${item.hymnIds.length} ${
                  item.hymnIds.length === 1 ? t.songCount_one : t.songCount_other
                }`;

                return (
                  <Pressable
                    onPress={() => handleTogglePlaylist(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: included }}
                    accessibilityLabel={`${item.name}, ${countLabel}`}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.05)'
                          : 'rgba(0,0,0,0.035)',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.coverThumb,
                        { backgroundColor: isDarkMode ? '#1C1C1E' : '#2A1214' },
                      ]}
                    >
                      <Image
                        source={hasCustomCover ? { uri: item.coverUri! } : EBP_HYMN_COVER}
                        style={styles.coverThumbImg}
                        resizeMode="cover"
                        onError={
                          hasCustomCover
                            ? () =>
                                setFailedCovers((prev) =>
                                  prev[item.id] ? prev : { ...prev, [item.id]: true },
                                )
                            : undefined
                        }
                      />
                      {!hasCustomCover ? (
                        <LinearGradient
                          colors={[tintWash, 'rgba(0,0,0,0.36)']}
                          style={StyleSheet.absoluteFill}
                        />
                      ) : null}
                    </View>

                    <View style={styles.rowTextCol}>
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
                        {item.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rowSub,
                          { color: mutedSub, fontVariant: ['tabular-nums'] },
                        ]}
                      >
                        {countLabel}
                      </Text>
                    </View>

                    <AnimatedCheckIcon
                      checked={included}
                      selectedColor={selectedIconColor}
                      unselectedColor={unselectedIconColor}
                      reduceMotion={reduceMotion}
                    />
                  </Pressable>
                );
              }}
            />
          </Reanimated.View>
        )}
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
    minHeight: 64,
    paddingVertical: 9,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  newPlaylistThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderCurve: 'continuous',
    overflow: 'hidden',
    position: 'relative',
  },
  coverThumbImg: {
    width: 48,
    height: 48,
  },
  rowTextCol: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 16,
    letterSpacing: -0.2,
  },
  rowSub: {
    ...fonts.sansRegular,
    fontSize: 13,
  },
  checkWrap: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 78,
  },
  emptyWrap: {
    paddingHorizontal: 28,
    paddingTop: 28,
    alignItems: 'center',
  },
  emptyText: {
    ...fonts.sansRegular,
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 20,
  },
  // Embedded Apple Music "Nueva lista" step
  createRoot: {
    flex: 1,
    paddingHorizontal: 18,
  },
  createTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
  },
  roundBtnHit: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createBarTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  createBody: {
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  artworkSquare: {
    width: 156,
    height: 156,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 34,
  },
  photoBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleInputWrap: {
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 12,
  },
  titleInput: {
    ...fonts.sansSemiBold,
    fontSize: 22,
    letterSpacing: -0.3,
    paddingVertical: 4,
  },
  subtitlePill: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    maxWidth: '100%',
  },
  subtitlePillText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: -0.1,
    flexShrink: 1,
  },
});
