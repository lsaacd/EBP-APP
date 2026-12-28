import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';

export type NativeHymnListMode = 'catalog' | 'index';
export type NativeHymnListItemKind = 'hymn' | 'mainHeader' | 'letterHeader';

export interface NativeHymnListItem {
  id: string;
  kind?: NativeHymnListItemKind;
  number: string;
  title: string;
  subtitle: string;
  pillLabel: string;
  hasAudio: boolean;
}

export interface NativeHymnListPlaylist {
  id: string;
  name: string;
  hymnIds: string[];
}

export interface NativeHymnListMenuLabels {
  play: string;
  saveFavorite: string;
  removeFavorite: string;
  addToPlaylist: string;
  share: string;
}

export type NativeHymnMenuActionPayload = {
  action: 'play' | 'toggleFavorite' | 'togglePlaylist' | 'share';
  hymnId: string;
  playlistId?: string;
};

export interface NativeHymnListHandle {
  scrollToTop: (animated?: boolean) => void;
}

export interface NativeHymnListProps {
  style?: StyleProp<ViewStyle>;
  mode?: NativeHymnListMode;
  items: NativeHymnListItem[];
  favoriteIds: string[];
  playlists: NativeHymnListPlaylist[];
  menuLabels: NativeHymnListMenuLabels;
  rowHeight: number;
  fontScale: number;
  topInset: number;
  bottomInset: number;
  scrubberTopInset?: number;
  scrubberBottomInset: number;
  showScrubber: boolean;
  isDarkMode: boolean;
  primaryColor: string;
  onPrimaryColor?: string;
  onSurfaceColor: string;
  onSurfaceVariantColor: string;
  dividerColor: string;
  outlineColor: string;
  indexLetterColor?: string;
  indexDotColor?: string;
  footerQuoteText: string;
  footerQuoteAuthor: string;
  onSelectHymn: (hymnId: string) => void;
  onMenuAction: (payload: NativeHymnMenuActionPayload) => void;
  onHeaderScroll?: (offsetY: number) => void;
}

interface NativeHymnListInternalProps
  extends Omit<NativeHymnListProps, 'onSelectHymn' | 'onMenuAction' | 'onHeaderScroll'> {
  ref?: React.Ref<any>;
  onSelectHymn?: (event: { nativeEvent: { id: string } }) => void;
  onMenuAction?: (event: { nativeEvent: NativeHymnMenuActionPayload }) => void;
  onHeaderScroll?: (event: { nativeEvent: { offsetY: number } }) => void;
}

const nativeModule =
  Platform.OS === 'ios' ? requireOptionalNativeModule('NativeHymnList') : null;

const NativeViewComponent: React.ComponentType<NativeHymnListInternalProps> | null =
  nativeModule
    ? requireNativeView<NativeHymnListInternalProps>('NativeHymnList', 'NativeHymnListView')
    : null;

/**
 * Returns true when running on an iOS binary that includes the native Swift
 * `NativeHymnList` UITableView module (Build #57+). Returns false on Android,
 * Web, and older iOS builds so callers fall back cleanly to JS `FlatList`.
 */
export function isNativeHymnListAvailable(): boolean {
  return Boolean(NativeViewComponent);
}

export const NativeHymnList = forwardRef<NativeHymnListHandle, NativeHymnListProps>(
  function NativeHymnList(
    { onSelectHymn, onMenuAction, onHeaderScroll, ...rest },
    ref,
  ) {
    const innerRef = useRef<any>(null);

    useImperativeHandle(
      ref,
      () => ({
        scrollToTop: (animated = false) => {
          try {
            innerRef.current?.scrollToTop?.(animated);
          } catch {
            // Safe no-op if view is detaching
          }
        },
      }),
      [],
    );

    if (!NativeViewComponent) {
      return null;
    }

    return React.createElement(NativeViewComponent, {
      ...rest,
      ref: innerRef,
      onSelectHymn: (event: { nativeEvent: { id: string } }) => {
        const id = event?.nativeEvent?.id;
        if (id) onSelectHymn(id);
      },
      onMenuAction: (event: { nativeEvent: NativeHymnMenuActionPayload }) => {
        const payload = event?.nativeEvent;
        if (payload?.hymnId && payload?.action) {
          onMenuAction(payload);
        }
      },
      onHeaderScroll: onHeaderScroll
        ? (event: { nativeEvent: { offsetY: number } }) => {
            const offsetY = event?.nativeEvent?.offsetY;
            if (typeof offsetY === 'number') {
              onHeaderScroll(offsetY);
            }
          }
        : undefined,
    });
  },
);
