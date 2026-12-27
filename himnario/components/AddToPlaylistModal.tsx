import SheetGrabber from './SheetGrabber';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import {
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { usePlaylists, type Playlist } from '../context/PlaylistsContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { MaterialIcons } from '@expo/vector-icons';
import * as Haptics from '../utils/haptics';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import GlassCloseButton from './GlassCloseButton';
import ToastCapsule from './ToastCapsule';
import {
  SHEET_OPEN_SPRING,
  buildSheetPanGesture,
  dismissSheetFromJS,
} from '../utils/useSheetBackdropGesture';

const SNACKBAR_DURATION_MS = 4600;

type PlaylistModalFeedback =
  | {
      id: number;
      kind: 'hymn';
      playlistId: string;
      playlistName: string;
      added: boolean;
    }
  | {
      id: number;
      kind: 'playlist';
      playlist: Playlist;
      exists: boolean;
    };

interface AddToPlaylistModalProps {
  visible: boolean;
  onClose: () => void;
  hymnId: string;
}

export default function AddToPlaylistModal({ visible, onClose, hymnId }: AddToPlaylistModalProps) {
  const insets = useSafeAreaInsets();
  const { reduceMotion } = useAccessibilityPrefs();
  const rawBottomInset =
    Platform.OS === 'ios'
      ? (initialWindowMetrics?.insets.bottom ?? Math.min(insets.bottom, 34))
      : insets.bottom;
  const snackbarBottom =
    Platform.OS === 'ios'
      ? Math.max(rawBottomInset - 6, 14)
      : Math.max(rawBottomInset, 14) + 6;
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const {
    playlists,
    createPlaylist,
    restorePlaylist,
    deletePlaylist,
    addHymnToPlaylist,
    removeHymnFromPlaylist,
    isHymnInPlaylist,
  } = usePlaylists();
  
  const [isCreating, setIsCreating] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [feedback, setFeedback] = useState<PlaylistModalFeedback | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackSeqRef = useRef(0);
  const { height: windowHeight } = useWindowDimensions();
  const travel = Math.max(460, windowHeight * 0.7);
  const progress = useSharedValue(1);
  const dragOrigin = useSharedValue(0);
  const finishClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const animateClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dismissSheetFromJS(progress, finishClose, { travel });
  }, [finishClose, progress, travel]);

  useEffect(() => {
    if (visible) {
      progress.value = 1;
      progress.value = withSpring(0, SHEET_OPEN_SPRING);
    } else {
      setIsCreating(false);
      setNewPlaylistName('');
      setFeedback(null);
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
      progress.value = 1;
    }
    return () => cancelAnimation(progress);
  }, [progress, visible]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const showModalFeedback = useCallback(
    (
      next:
        | Omit<Extract<PlaylistModalFeedback, { kind: 'hymn' }>, 'id'>
        | Omit<Extract<PlaylistModalFeedback, { kind: 'playlist' }>, 'id'>,
    ) => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      feedbackSeqRef.current += 1;
      setFeedback({ ...next, id: feedbackSeqRef.current } as PlaylistModalFeedback);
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

  const backdropPan = buildSheetPanGesture({
    progress,
    dragOrigin,
    travel,
    onFinishDismiss: finishClose,
    collapseRatio: 0.45,
  });

  const headerPan = buildSheetPanGesture({
    progress,
    dragOrigin,
    travel,
    onFinishDismiss: finishClose,
    collapseRatio: 0.45,
  });

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, 1 - progress.value)),
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: progress.value * travel }],
  }));

  const handleCreate = () => {
    const clean = newPlaylistName.trim().slice(0, 100);
    if (clean) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const created = createPlaylist(clean);
      setNewPlaylistName('');
      setIsCreating(false);
      if (created) {
        showModalFeedback({
          kind: 'playlist',
          playlist: created,
          exists: true,
        });
      }
    }
  };

  const handleToggleHymn = (playlistId: string, playlistName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const wasInList = isHymnInPlaylist(playlistId, hymnId);
    if (wasInList) {
      removeHymnFromPlaylist(playlistId, hymnId);
    } else {
      addHymnToPlaylist(playlistId, hymnId);
    }
    showModalFeedback({
      kind: 'hymn',
      playlistId,
      playlistName,
      added: !wasInList,
    });
  };

  const handleUndoFeedback = useCallback(() => {
    if (!feedback) return;
    Haptics.haptic.tap();
    if (feedback.kind === 'hymn') {
      const currentlyIn = isHymnInPlaylist(feedback.playlistId, hymnId);
      if (feedback.added && currentlyIn) {
        removeHymnFromPlaylist(feedback.playlistId, hymnId);
      } else if (!feedback.added && !currentlyIn) {
        addHymnToPlaylist(feedback.playlistId, hymnId);
      }
      showModalFeedback({
        kind: 'hymn',
        playlistId: feedback.playlistId,
        playlistName: feedback.playlistName,
        added: !feedback.added,
      });
    } else {
      if (feedback.exists) {
        deletePlaylist(feedback.playlist.id);
      } else {
        restorePlaylist(feedback.playlist);
      }
      showModalFeedback({
        kind: 'playlist',
        playlist: feedback.playlist,
        exists: !feedback.exists,
      });
    }
  }, [
    addHymnToPlaylist,
    deletePlaylist,
    feedback,
    hymnId,
    isHymnInPlaylist,
    removeHymnFromPlaylist,
    restorePlaylist,
    showModalFeedback,
  ]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={animateClose}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={styles.overlay} behavior="padding">
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.backdrop, backdropAnimStyle]}
          />
          <GestureDetector gesture={backdropPan}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => {
                if (isCreating) {
                  setIsCreating(false);
                  setNewPlaylistName('');
                } else {
                  animateClose();
                }
              }}
            />
          </GestureDetector>

          <Animated.View
            style={[
              styles.modalContainer,
              { backgroundColor: theme.surfaceVariants.containerLow },
              sheetAnimStyle,
            ]}
          >
            <SheetGrabber />
            <GestureDetector gesture={headerPan}>
              <View style={styles.header}>
                <Text style={[styles.title, { color: theme.onSurface }]}>
                  {isCreating ? t.createPlaylist : t.addToPlaylist}
                </Text>
                <GlassCloseButton
                  onPress={animateClose}
                  accessibilityLabel={t.close}
                  size={36}
                />
              </View>
            </GestureDetector>

          {isCreating ? (
            <View style={styles.createContainer}>
              <TextInput
                style={[styles.input, { 
                  backgroundColor: theme.background, 
                  color: theme.onSurface,
                  borderColor: theme.outlineVariant 
                }]}
                placeholder={t.newPlaylistName}
                placeholderTextColor={theme.outline}
                value={newPlaylistName}
                onChangeText={setNewPlaylistName}
                maxLength={100}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleCreate}
                keyboardAppearance={isDarkMode ? 'dark' : 'light'}
              />
              <View style={styles.createActions}>
                <TouchableOpacity 
                  style={styles.actionBtn} 
                  onPress={() => {
                    setIsCreating(false);
                    setNewPlaylistName('');
                  }}
                >
                  <Text style={[styles.actionBtnText, { color: theme.onSurfaceVariant }]}>{t.cancel}</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.actionBtnPrimary, { backgroundColor: theme.primary }]} 
                  onPress={handleCreate}
                >
                  <Text style={[styles.actionBtnText, { color: theme.onPrimary }]}>{t.create}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
                <TouchableOpacity 
                  style={styles.createPlaylistRow} 
                  onPress={() => setIsCreating(true)}
                >
                  <View style={[styles.iconBox, { backgroundColor: theme.primary + '1A' }]}>
                    <MaterialIcons name="add" size={24} color={theme.primary} />
                  </View>
                  <Text style={[styles.createPlaylistText, { color: theme.primary }]}>
                    {t.createPlaylist}
                  </Text>
                </TouchableOpacity>

                <View style={[styles.divider, { backgroundColor: theme.outlineVariant + '30' }]} />

                {playlists.map(playlist => {
                  const isAdded = isHymnInPlaylist(playlist.id, hymnId);
                  return (
                    <TouchableOpacity 
                      key={playlist.id} 
                      style={styles.playlistRow}
                      onPress={() => handleToggleHymn(playlist.id, playlist.name)}
                    >
                      <MaterialIcons 
                        name={isAdded ? "check-box" : "check-box-outline-blank"} 
                        size={24} 
                        color={isAdded ? theme.primary : theme.outline} 
                      />
                      <Text style={[styles.playlistName, { color: theme.onSurface }]} numberOfLines={1}>
                        {playlist.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              
              <View style={styles.doneBtnContainer}>
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.actionBtnPrimary, styles.fullWidthBtn, { backgroundColor: theme.primary }]} 
                  onPress={animateClose}
                >
                  <Text style={[styles.actionBtnText, { color: theme.onPrimary, textAlign: 'center' }]}>
                    {t.done}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
          </Animated.View>

          {feedback ? (
            <Animated.View
              key="playlist-modal-snackbar"
              entering={
                reduceMotion
                  ? FadeIn.duration(140)
                  : FadeInDown.springify().damping(24).stiffness(320).mass(0.72)
              }
              exiting={reduceMotion ? FadeOut.duration(120) : FadeOutDown.duration(160)}
              pointerEvents="box-none"
              style={[
                styles.snackbarWrap,
                { bottom: snackbarBottom },
              ]}
            >
              <ToastCapsule
                variant={
                  feedback.kind === 'hymn'
                    ? feedback.added
                      ? 'success'
                      : 'undo'
                    : feedback.exists
                      ? 'success'
                      : 'undo'
                }
                message={
                  feedback.kind === 'hymn'
                    ? feedback.added
                      ? t.addedToPlaylist
                      : t.removedFromPlaylist
                    : feedback.exists
                      ? t.playlistCreatedToast
                      : t.playlistDeletedToast
                }
                description={
                  feedback.kind === 'hymn'
                    ? feedback.playlistName
                    : feedback.playlist.name
                }
                durationMs={SNACKBAR_DURATION_MS}
                toastKey={feedback.id}
                horizontalInset={14}
                onDismiss={dismissFeedback}
                action={{
                  label: t.undoAction,
                  onPress: handleUndoFeedback,
                }}
              />
            </Animated.View>
          ) : null}
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '80%',
    minHeight: 300,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    ...fonts.bold,
    fontSize: 20,
  },
  closeBtn: {
    padding: 4,
  },
  listContainer: {
    flexGrow: 0,
  },
  createPlaylistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  createPlaylistText: {
    ...fonts.sansSemiBold,
    fontSize: 16,
  },
  divider: {
    height: 1,
    width: '100%',
    marginVertical: 8,
  },
  playlistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  playlistName: {
    ...fonts.sansRegular,
    fontSize: 16,
    marginLeft: 16,
    flex: 1,
  },
  createContainer: {
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    ...fonts.sansRegular,
    marginBottom: 24,
  },
  createActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  actionBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  actionBtnPrimary: {
    paddingHorizontal: 24,
  },
  actionBtnText: {
    ...fonts.sansSemiBold,
    fontSize: 15,
  },
  doneBtnContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(150,150,150,0.2)',
  },
  fullWidthBtn: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 14,
  },
  snackbarWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 80,
  },
});
