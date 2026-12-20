/**
 * HymnCoverPopover — Floating iOS 26 Liquid Glass hymnal cover switcher.
 *
 * Triggered when tapping the hero Hymnal cover on `Mis Favoritos`.
 * Displays the bundled leather cover and all Cloudflare R2 cloud covers with
 * real disk-cached previews (`expo-image`), offline/cloud status, and 1-tap
 * selection via `selectHymnCover` (syncing instantly across Home, Favorites,
 * VerseCard, and cloud preferences).
 */
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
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
import {
  HYMN_COVERS,
  hymnCoversStore,
  initHymnCovers,
  selectHymnCover,
} from '../data/hymnCovers';
import * as Haptics from '../utils/haptics';
import GlassSurface from './GlassSurface';
import GlassCloseButton from './GlassCloseButton';
import AppMenuIcon from './AppMenuIcon';

const IS_IOS = Platform.OS === 'ios';

function formatMb(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

export interface HymnCoverPopoverProps {
  visible: boolean;
  onClose: () => void;
  onSelected?: (coverId: string) => void;
}

export default function HymnCoverPopover({
  visible,
  onClose,
  onSelected,
}: HymnCoverPopoverProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { theme, isDarkMode } = useTheme();
  const { t, language } = useLanguage();

  const coverState = useSyncExternalStore(
    hymnCoversStore.subscribe,
    hymnCoversStore.getSnapshot,
    hymnCoversStore.getSnapshot,
  );

  const [rendered, setRendered] = useState(visible);
  if (visible && !rendered) {
    setRendered(true);
  }
  const progress = useSharedValue(0);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  useEffect(() => {
    if (visible) {
      clearCloseTimer();
      void initHymnCovers();
      progress.value = 0;
      const raf = requestAnimationFrame(() => {
        progress.value = withSpring(1, {
          damping: 22,
          stiffness: 320,
          mass: 0.72,
        });
      });
      return () => cancelAnimationFrame(raf);
    }
    if (rendered) {
      clearCloseTimer();
      progress.value = withTiming(
        0,
        { duration: 155, easing: Easing.inOut(Easing.cubic) },
        (done) => {
          if (done) runOnJS(setRendered)(false);
        },
      );
    }
    return undefined;
  }, [clearCloseTimer, progress, rendered, visible]);

  const handleDismiss = useCallback(() => {
    clearCloseTimer();
    Haptics.selectionAsync().catch(() => {});
    onClose();
  }, [clearCloseTimer, onClose]);

  const handleSelect = useCallback(
    (id: string) => {
      clearCloseTimer();
      Haptics.selectionAsync().catch(() => {});
      selectHymnCover(id);
      onSelected?.(id);
      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null;
        onClose();
      }, 160);
    },
    [clearCloseTimer, onClose, onSelected],
  );

  const scrimAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.value,
      [0, 0.25, 1],
      [0, 1, 1],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        translateY: interpolate(
          progress.value,
          [0, 1],
          [-14, 0],
          Extrapolation.CLAMP,
        ),
      },
      {
        scale: interpolate(
          progress.value,
          [0, 1],
          [0.88, 1],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  if (!rendered) return null;

  const primaryInk = isDarkMode ? '#FFFFFF' : '#181412';
  const mutedInk = isDarkMode
    ? 'rgba(235,235,245,0.60)'
    : 'rgba(28,24,22,0.56)';
  const accentInk = isDarkMode ? '#FFFFFF' : theme.primary;
  const hairline = isDarkMode
    ? 'rgba(255,255,255,0.12)'
    : 'rgba(24,20,18,0.10)';
  const selectedBg = isDarkMode
    ? 'rgba(255,255,255,0.11)'
    : 'rgba(110,22,25,0.08)';
  const pressedBg = isDarkMode
    ? 'rgba(255,255,255,0.07)'
    : 'rgba(24,20,18,0.05)';
  const scrimBg = isDarkMode ? 'rgba(0,0,0,0.48)' : 'rgba(16,12,10,0.24)';

  const cardWidth = Math.min(windowWidth - 36, 354);
  const maxListHeight = Math.min(windowHeight * 0.62, 420);

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      <View
        style={[
          styles.overlayRoot,
          {
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 12,
          },
        ]}
      >
        <Reanimated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: scrimBg },
            scrimAnimStyle,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.close}
            style={StyleSheet.absoluteFill}
            onPress={handleDismiss}
          />
        </Reanimated.View>

        <Reanimated.View
          style={[
            styles.cardWrap,
            {
              width: cardWidth,
              shadowOpacity: isDarkMode ? 0.52 : 0.22,
            },
            cardAnimStyle,
          ]}
        >
          <GlassSurface
            glassEffectStyle="regular"
            intensity={84}
            tonalColor={isDarkMode ? '#1C1C1E' : '#F8F5F0'}
            style={styles.glassCard}
          >
            {/* Header */}
            <View style={styles.headerRow}>
              <Text
                style={[styles.headerTitle, { color: primaryInk }]}
                numberOfLines={1}
              >
                {t.verseCardHymnalCover}
              </Text>
              <GlassCloseButton
                size={30}
                onPress={handleDismiss}
                accessibilityLabel={t.close}
              />
            </View>

            <View
              style={[styles.headerDivider, { backgroundColor: hairline }]}
            />

            {/* Covers List */}
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: maxListHeight }}
              contentContainerStyle={styles.listContent}
            >
              {HYMN_COVERS.map((item) => {
                const isSelected = coverState.selectedId === item.id;
                const isSaved = coverState.savedIds.has(item.id);
                const isDownloading = coverState.downloadingIds.has(item.id);
                const previewSrc = item.bundledSource
                  ? item.bundledSource
                  : coverState.localUris[item.id]
                    ? { uri: coverState.localUris[item.id] }
                    : { uri: item.remoteUrl! };

                const statusText = item.remoteUrl
                  ? isSaved
                    ? t.verseCardSavedOnPhone2
                    : `${t.verseCardCloud} · ${formatMb(item.approxBytes || 0)}`
                  : t.verseCardBuiltInOffline2;

                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={item.label[language]}
                    onPress={() => handleSelect(item.id)}
                    style={({ pressed }) => [
                      styles.coverRow,
                      isSelected && { backgroundColor: selectedBg },
                      pressed && { backgroundColor: pressedBg },
                    ]}
                  >
                    <View
                      style={[
                        styles.thumbFrame,
                        item.is3D
                          ? styles.thumbFrame3D
                          : [
                              styles.thumbFrameFlat,
                              {
                                borderColor: isSelected ? accentInk : hairline,
                                borderWidth: isSelected
                                  ? 1.5
                                  : StyleSheet.hairlineWidth,
                              },
                            ],
                      ]}
                    >
                      <ExpoImage
                        source={previewSrc}
                        contentFit={item.is3D ? 'contain' : 'cover'}
                        cachePolicy="disk"
                        style={styles.thumbImage}
                        accessibilityIgnoresInvertColors
                      />
                    </View>

                    <View style={styles.textCol}>
                      <Text
                        style={[
                          styles.coverTitle,
                          isSelected ? fonts.sansSemiBold : fonts.sansMedium,
                          { color: primaryInk },
                        ]}
                        numberOfLines={1}
                      >
                        {item.label[language]}
                      </Text>
                      <Text
                        style={[styles.coverSub, { color: mutedInk }]}
                        numberOfLines={1}
                      >
                        {statusText}
                      </Text>
                    </View>

                    <View style={styles.trailingSlot}>
                      {isDownloading ? (
                        <ActivityIndicator size="small" color={accentInk} />
                      ) : isSelected ? (
                        <AppMenuIcon
                          ios="checkmark.circle.fill"
                          android="check-circle"
                          size={21}
                          containerSize={24}
                          color={accentInk}
                        />
                      ) : item.remoteUrl && !isSaved ? (
                        <AppMenuIcon
                          ios="icloud.and.arrow.down"
                          android="cloud-download"
                          size={18}
                          containerSize={22}
                          color={mutedInk}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </GlassSurface>
        </Reanimated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  cardWrap: {
    shadowColor: '#000000',
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 18,
  },
  glassCard: {
    borderRadius: 28,
    borderCurve: 'continuous',
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 14,
    paddingTop: 15,
    paddingBottom: 12,
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.3,
  },
  headerDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
    marginBottom: 6,
  },
  listContent: {
    paddingHorizontal: 8,
    gap: 2,
  },
  coverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 16,
    borderCurve: 'continuous',
    gap: 12,
  },
  thumbFrame: {
    width: 38,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumbFrameFlat: {
    borderRadius: 7,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#2b0912',
  },
  thumbFrame3D: {
    backgroundColor: 'transparent',
    ...(IS_IOS
      ? {
          shadowColor: '#000000',
          shadowOpacity: 0.22,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 },
        }
      : null),
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  coverTitle: {
    fontSize: 15,
    letterSpacing: -0.2,
  },
  coverSub: {
    ...fonts.sansRegular,
    fontSize: 12.5,
    lineHeight: 16,
  },
  trailingSlot: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
