/**
 * CreatePlaylistModal — Apple Music iOS 26–style "Nueva lista" modal.
 *
 * Features:
 * - Expands smoothly from the top-right `+` corner (spring scale + diagonal translate)
 *   instead of sliding rigidly from the bottom, and collapses back toward the top-right.
 * - Matches Apple Music's clean iOS 26 layout: circular Liquid Glass `✕` on the left,
 *   centered bold "Nueva lista" title, circular `✓` confirm button on the right (lights
 *   up burgundy once a title is entered), centered tappable square cover artwork picker
 *   (Take Photo / Choose Photo / Remove Photo), and centered "Título de la lista" field.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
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
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import * as Haptics from '../utils/haptics';
import { persistPlaylistCover } from '../utils/playlistCovers';
import GlassSurface from './GlassSurface';
import AppMenuIcon from './AppMenuIcon';

const IS_IOS = Platform.OS === 'ios';

export interface CreatePlaylistModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate?: (name: string, coverUri?: string) => void;
  /** Optional edit-mode handler; when `mode="edit"` saves both name and local cover atomically. */
  onSave?: (name: string, coverUri?: string) => void;
  mode?: 'create' | 'edit';
  initialName?: string;
  initialCoverUri?: string;
  /** Optional pill badge shown under the title field (e.g. "5 selected" when creating from Favorites multi-select). */
  subtitle?: string | null;
}

export default function CreatePlaylistModal({
  visible,
  onClose,
  onCreate,
  onSave,
  mode = 'create',
  initialName,
  initialCoverUri,
  subtitle,
}: CreatePlaylistModalProps) {
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const isEdit = mode === 'edit';

  const [mounted, setMounted] = useState(visible);
  const [name, setName] = useState(initialName ?? '');
  const [coverUri, setCoverUri] = useState<string | undefined>(initialCoverUri);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setName(isEdit ? (initialName ?? '') : '');
      setCoverUri(isEdit ? initialCoverUri : undefined);
      setMounted(true);
      progress.value = 0;
      requestAnimationFrame(() => {
        progress.value = withSpring(1, {
          damping: 24,
          stiffness: 270,
          mass: 0.85,
        });
      });
    } else if (mounted) {
      Keyboard.dismiss();
      progress.value = withTiming(
        0,
        { duration: 200, easing: Easing.inOut(Easing.cubic) },
        (done) => {
          if (done) runOnJS(setMounted)(false);
        },
      );
    }
  }, [initialCoverUri, initialName, isEdit, mounted, progress, visible]);

  const handleDismiss = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const handleConfirm = useCallback(() => {
    const trimmed = name.trim();
    if (!trimmed) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Keyboard.dismiss();
    if (isEdit && onSave) {
      onSave(trimmed, coverUri);
    } else {
      onCreate?.(trimmed, coverUri);
    }
    onClose();
  }, [coverUri, isEdit, name, onClose, onCreate, onSave]);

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
        setCoverUri(durableUri);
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
        setCoverUri(durableUri);
      }
    } catch {
      // Ignore camera cancellation/errors
    }
  }, []);

  const openCoverPicker = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Keyboard.dismiss();

    if (IS_IOS) {
      const options = coverUri
        ? [t.playlistCoverTakePhoto, t.playlistCoverChoosePhoto, t.playlistCoverRemovePhoto, t.cancel]
        : [t.playlistCoverTakePhoto, t.playlistCoverChoosePhoto, t.cancel];
      const cancelButtonIndex = options.length - 1;
      const destructiveButtonIndex = coverUri ? 2 : undefined;

      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex, destructiveButtonIndex },
        (idx) => {
          if (idx === 0) void pickFromCamera();
          else if (idx === 1) void pickFromLibrary();
          else if (coverUri && idx === 2) setCoverUri(undefined);
        },
      );
      return;
    }

    Alert.alert(t.playlistsNewTitle, undefined, [
      { text: t.playlistCoverTakePhoto, onPress: () => void pickFromCamera() },
      { text: t.playlistCoverChoosePhoto, onPress: () => void pickFromLibrary() },
      ...(coverUri
        ? [{ text: t.playlistCoverRemovePhoto, style: 'destructive' as const, onPress: () => setCoverUri(undefined) }]
        : []),
      { text: t.cancel, style: 'cancel' },
    ]);
  }, [
    coverUri,
    pickFromCamera,
    pickFromLibrary,
    t.cancel,
    t.playlistCoverChoosePhoto,
    t.playlistCoverRemovePhoto,
    t.playlistCoverTakePhoto,
    t.playlistsNewTitle,
  ]);

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 1], Extrapolation.CLAMP),
  }));

  // Expands cleanly out of the top-right `+` corner like Apple Music on iOS 26
  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.22, 1], [0, 1, 1], Extrapolation.CLAMP),
    transform: [
      {
        translateX: interpolate(progress.value, [0, 1], [116, 0], Extrapolation.CLAMP),
      },
      {
        translateY: interpolate(progress.value, [0, 1], [-185, 0], Extrapolation.CLAMP),
      },
      {
        scale: interpolate(progress.value, [0, 1], [0.22, 1], Extrapolation.CLAMP),
      },
    ],
  }));

  if (!mounted) return null;

  const canCreate = name.trim().length > 0;
  const surfaceBg = isDarkMode ? '#141416' : '#FFFFFF';
  const primaryInk = isDarkMode ? '#FFFFFF' : '#111111';
  const mutedInk = isDarkMode ? 'rgba(235,235,245,0.44)' : 'rgba(60,60,67,0.38)';
  const artworkCardBg = isDarkMode ? '#222226' : '#F3F3F5';
  const artworkBorder = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(60,60,67,0.16)';
  const activeCheckBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const activeCheckInk = isDarkMode ? '#141414' : '#FFFFFF';
  const disabledCheckBg = isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(120,120,128,0.16)';
  const disabledCheckInk = isDarkMode ? 'rgba(255,255,255,0.34)' : 'rgba(60,60,67,0.38)';

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']}
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      <View style={styles.overlayRoot}>
        <Reanimated.View style={[styles.scrim, scrimStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleDismiss} />
        </Reanimated.View>

        <KeyboardAvoidingView
          behavior={IS_IOS ? 'padding' : undefined}
          style={[
            styles.cardPositioner,
            { paddingTop: Math.max(insets.top, 18) + 8 },
          ]}
        >
          <Reanimated.View
            style={[
              styles.card,
              { backgroundColor: surfaceBg },
              cardAnimStyle,
            ]}
          >
            {/* Top Apple Music Bar: Circular X | Centered Title | Circular Checkmark */}
            <View style={styles.topBar}>
              <GlassSurface
                isInteractive
                glassEffectStyle="regular"
                intensity={62}
                style={[
                  styles.roundBtn,
                  !IS_IOS && {
                    backgroundColor: isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)',
                  },
                ]}
              >
                <Pressable
                  onPress={handleDismiss}
                  accessibilityRole="button"
                  accessibilityLabel={t.close}
                  style={styles.roundBtnHit}
                >
                  <AppMenuIcon
                    ios="xmark"
                    android="close"
                    size={17}
                    containerSize={22}
                    weight="semibold"
                    color={primaryInk}
                  />
                </Pressable>
              </GlassSurface>

              <Text style={[styles.barTitle, { color: primaryInk }]} numberOfLines={1}>
                {isEdit ? t.playlistEditTitle : t.playlistsNewTitle}
              </Text>

              <Pressable
                onPress={handleConfirm}
                disabled={!canCreate}
                accessibilityRole="button"
                accessibilityLabel={isEdit ? t.playlistSaveAction : t.playlistsCreateButton}
                style={({ pressed }) => [
                  styles.roundBtnHit,
                  {
                    backgroundColor: canCreate ? activeCheckBg : disabledCheckBg,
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
                  color={canCreate ? activeCheckInk : disabledCheckInk}
                />
              </Pressable>
            </View>

            {/* Centered Artwork Square + Photo Picker */}
            <View style={styles.body}>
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
                {coverUri ? (
                  <>
                    <Image
                      source={{ uri: coverUri }}
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                    />
                    <View style={styles.editPhotoCornerBadge}>
                      <AppMenuIcon
                        ios="camera.fill"
                        android="photo-camera"
                        size={14}
                        containerSize={18}
                        weight="semibold"
                        color="#FFFFFF"
                      />
                    </View>
                  </>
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

              {/* Centered Apple Music Playlist Title Input */}
              <View style={[styles.titleInputWrap, { borderBottomColor: dividerColor }]}>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={t.playlistTitleInputPlaceholder}
                  placeholderTextColor={mutedInk}
                  maxLength={80}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={handleConfirm}
                  textAlign="center"
                  selectionColor={theme.primary}
                  style={[styles.titleInput, { color: primaryInk }]}
                />
              </View>

              {subtitle ? (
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
                    {subtitle}
                  </Text>
                </View>
              ) : null}
            </View>
          </Reanimated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.44)',
  },
  cardPositioner: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  card: {
    flex: 1,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 18,
    paddingTop: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 14,
  },
  topBar: {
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
  barTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  body: {
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  artworkSquare: {
    width: 156,
    height: 156,
    borderRadius: 18,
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
  editPhotoCornerBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(18,18,20,0.72)',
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
  },
  subtitlePillText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
    letterSpacing: -0.1,
  },
});
