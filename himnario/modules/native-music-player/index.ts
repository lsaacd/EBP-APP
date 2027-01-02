import React from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';

export interface NativePlayerQueueItem {
  id: string;
  number: string;
  title: string;
  subtitle: string;
}

export interface NativePlayerLyricStanza {
  id: string;
  label: string;
  isCoro: boolean;
  text: string;
}

export interface NativePlayerLabels {
  listen: string;
  read: string;
  moreOptions: string;
  stopAndClose: string;
  flip180: string;
  switchToPortrait: string;
  switchToLandscape?: string;
  tabArtwork?: string;
  openFullReader?: string;
  volume?: string;
  queueTitle: string;
  nowPlayingSection?: string;
  upNextSection?: string;
  queueCountTemplate: string;
  playlistShort: string;
  commentShort: string;
  projectShort: string;
  repeatShort?: string;
  repeatOneShort?: string;
  optionsShort?: string;
  readAlongShort?: string;
  savedOffline: string;
  downloadOffline: string;
  playbackSpeed: string;
  normalSpeed: string;
  sleepTimer: string;
  sleepShort?: string;
  sleepOff: string;
  sleepEndOfHymn: string;
  sleepMinutesTemplate: string;
  sleepHour: string;
  like: string;
  dislike: string;
  favorite: string;
  share: string;
  close: string;
  shuffleNextHint: string;
  audioUnavailable: string;
  audioError: string;
  openOfflineSettings: string;
  airPlay: string;
  changeCover?: string;
}

export interface NativeMusicPlayerViewProps {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  visible: boolean;
  hymnId: string;
  hymnBadge: string;
  title: string;
  subtitle: string;
  creditUrl?: string | null;
  queueLabel: string;
  coverUri?: string | null;
  coverIs3D?: boolean;
  isDarkMode?: boolean;
  backdropColors?: string[];
  backdropBaseColor?: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  audioAvailable: boolean;
  playbackError?: string | null;
  isFavorite: boolean;
  isSavedOffline: boolean;
  isShuffled: boolean;
  repeatMode: 'off' | 'all' | 'one';
  playbackRate: number;
  myReaction: -1 | 0 | 1;
  likesCount: number;
  isAdmin: boolean;
  dislikesCount: number;
  sleepMode: 'off' | 'endOfHymn' | 'deadline';
  sleepRemainingLabel?: string | null;
  hasPrev: boolean;
  hasNext: boolean;
  prevCaption?: string | null;
  nextCaption?: string | null;
  positionSec: number;
  durationSec: number;
  canRotateOrientation: boolean;
  queueItems: NativePlayerQueueItem[];
  lyricsStanzas?: NativePlayerLyricStanza[];
  labels: NativePlayerLabels;
  onDismiss?: () => void;
  onStopAndClose?: (e?: { nativeEvent?: { phase?: 'pauseOnly' | 'complete' } }) => void;
  onOpenLyrics?: () => void;
  onTogglePlayPause?: () => void;
  onSkipPrev?: (e: { nativeEvent: { silent?: boolean } }) => void;
  onSkipNext?: (e: { nativeEvent: { silent?: boolean } }) => void;
  onSeek?: (e: { nativeEvent: { seconds: number } }) => void;
  onToggleShuffle?: () => void;
  onCycleRepeat?: () => void;
  onToggleFavorite?: () => void;
  onShare?: () => void;
  onReact?: (e: { nativeEvent: { value: number } }) => void;
  onOpenPlaylist?: () => void;
  onOpenComments?: () => void;
  onOpenProjector?: () => void;
  onOpenCoverPicker?: () => void;
  onSetPlaybackRate?: (e: { nativeEvent: { rate: number } }) => void;
  onSleepAction?: (e: { nativeEvent: { actionId: string } }) => void;
  onOpenOfflineSettings?: () => void;
  onFlip180?: () => void;
  onSwitchPortrait?: () => void;
  onSwitchLandscape?: () => void;
  onSelectQueueTrack?: (e: { nativeEvent: { id: string } }) => void;
  onOpenCreditUrl?: (e: { nativeEvent: { url: string } }) => void;
}

export interface NativeMusicPlayerZoomSourceViewProps {
  style?: StyleProp<ViewStyle>;
  active?: boolean;
  cornerRadius?: number;
  swipeUpEnabled?: boolean;
  onSwipeUp?: () => void;
  children?: React.ReactNode;
}

const nativeModule =
  Platform.OS === 'ios' ? requireOptionalNativeModule('NativeMusicPlayer') : null;

const NativeView: React.ComponentType<NativeMusicPlayerViewProps> | null = nativeModule
  ? requireNativeView<NativeMusicPlayerViewProps>('NativeMusicPlayer', 'NativeMusicPlayerHostView')
  : null;

let NativeZoomSourceView: React.ComponentType<NativeMusicPlayerZoomSourceViewProps> | null = null;
if (nativeModule) {
  try {
    NativeZoomSourceView = requireNativeView<NativeMusicPlayerZoomSourceViewProps>(
      'NativeMusicPlayer',
      'NativeMusicPlayerZoomSourceView',
    );
  } catch {
    NativeZoomSourceView = null;
  }
}

/**
 * True on iOS native binaries containing the SwiftUI NativeMusicPlayer module (Build #58+).
 * Safely returns false on Android, Web, and older iOS builds (gracefully falling back to RN UI).
 */
export function isNativeMusicPlayerAvailable(): boolean {
  return Boolean(NativeView);
}

/**
 * True on iOS native binaries containing NativeMusicPlayerZoomSourceView (Build #64+).
 */
export function isNativeZoomSourceAvailable(): boolean {
  return Boolean(NativeZoomSourceView);
}

export function NativeMusicPlayerView(
  props: NativeMusicPlayerViewProps,
): React.ReactElement | null {
  if (!NativeView) return null;
  return React.createElement(NativeView, props);
}

export function NativeMusicPlayerZoomSourceView({
  active = true,
  cornerRadius = 0,
  swipeUpEnabled = true,
  onSwipeUp,
  style,
  children,
}: NativeMusicPlayerZoomSourceViewProps): React.ReactElement {
  if (!NativeZoomSourceView) {
    return React.createElement(View, { style, collapsable: false }, children);
  }
  return React.createElement(
    NativeZoomSourceView,
    { active, cornerRadius, swipeUpEnabled, onSwipeUp, style },
    children,
  );
}
