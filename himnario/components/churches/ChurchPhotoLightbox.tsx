/**
 * ChurchPhotoLightbox — 120Hz Apple Photos–style fullscreen church photo viewer.
 *
 * Capabilities (100% OTA-safe using modules already compiled into SDK 58):
 * - Pinch-to-zoom (1×–4×) anchored to finger midpoint with soft edge rubber-banding.
 * - Double-tap anywhere to spring-zoom (1× ↔ 2.5×) directly onto the tapped detail.
 * - Smooth 2D pan while zoomed, clamped cleanly to the photo's real aspect ratio
 *   (locks horizontal gallery swipe while zoomed so panning never flips slides).
 * - Swipe down (or up) at 1× to dismiss with live backdrop fade & gentle scale-down
 *   (fails cleanly on horizontal swipes so gallery paging stays effortless).
 * - Single-tap toggles immersive full-bleed mode (hides/shows Liquid Glass chrome).
 * - Bottom thumbnail filmstrip scrubber when a church has 2+ photos.
 * - Bottom Liquid Glass action bar: 1-thumb Zoom In/Out, native Share/Save Image
 *   (downloads to cache + opens iOS/Android Share Sheet), Directions, and iOS Look Around.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  useWindowDimensions,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import * as Haptics from '../../utils/haptics';
import { fonts } from '../../theme/theme';
import { useLanguage } from '../../context/LanguageContext';
import { useAccessibilityPrefs } from '../../utils/useAccessibilityPrefs';
import {
  PHOTO_DOUBLE_TAP_SCALE,
  PHOTO_MAX_SCALE,
  PHOTO_MIN_SCALE,
  clampOffset,
  computeContainedPhotoSize,
  computeDoubleTapZoomTarget,
  computePanBounds,
} from '../../utils/photoViewerMath';
import AppMenuIcon from '../AppMenuIcon';
import GlassCloseButton from '../GlassCloseButton';
import GlassSurface from '../GlassSurface';

const SPRING_CONFIG = {
  damping: 26,
  stiffness: 300,
  mass: 0.78,
};

const THUMB_SIZE = 46;
const THUMB_GAP = 8;

interface ZoomCommand {
  id: number;
  target: 'in' | 'out';
}

interface ZoomablePhotoSlideProps {
  uri: string;
  screenWidth: number;
  screenHeight: number;
  isActive: boolean;
  isZoomed: boolean;
  zoomCommand: ZoomCommand | null;
  dismissY: SharedValue<number>;
  reduceMotion: boolean;
  onZoomChange: (zoomed: boolean) => void;
  onToggleChrome: () => void;
  onDismiss: () => void;
}

const ZoomablePhotoSlide = React.memo(function ZoomablePhotoSlide({
  uri,
  screenWidth,
  screenHeight,
  isActive,
  isZoomed,
  zoomCommand,
  dismissY,
  reduceMotion,
  onZoomChange,
  onToggleChrome,
  onDismiss,
}: ZoomablePhotoSlideProps) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  const renderedW = useSharedValue(screenWidth);
  const renderedH = useSharedValue(screenHeight);
  const [loaded, setLoaded] = useState(false);

  // Reset zoom cleanly whenever this slide is no longer the active slide
  useEffect(() => {
    if (!isActive) {
      scale.set(1);
      savedScale.set(1);
      translateX.set(0);
      translateY.set(0);
      savedTranslateX.set(0);
      savedTranslateY.set(0);
    }
  }, [isActive, savedScale, savedTranslateX, savedTranslateY, scale, translateX, translateY]);

  // Execute one-thumb Zoom In / Zoom Out toolbar command on the active slide
  const lastCommandIdRef = useRef(0);
  useEffect(() => {
    if (!isActive || !zoomCommand || zoomCommand.id === lastCommandIdRef.current) return;
    lastCommandIdRef.current = zoomCommand.id;
    const animateTo = (val: number) =>
      reduceMotion ? withTiming(val, { duration: 150 }) : withSpring(val, SPRING_CONFIG);
    if (zoomCommand.target === 'in') {
      scale.set(animateTo(PHOTO_DOUBLE_TAP_SCALE));
      savedScale.set(PHOTO_DOUBLE_TAP_SCALE);
      translateX.set(animateTo(0));
      translateY.set(animateTo(0));
      savedTranslateX.set(0);
      savedTranslateY.set(0);
    } else {
      scale.set(animateTo(PHOTO_MIN_SCALE));
      savedScale.set(PHOTO_MIN_SCALE);
      translateX.set(animateTo(0));
      translateY.set(animateTo(0));
      savedTranslateX.set(0);
      savedTranslateY.set(0);
    }
  }, [
    isActive,
    reduceMotion,
    savedScale,
    savedTranslateX,
    savedTranslateY,
    scale,
    translateX,
    translateY,
    zoomCommand,
  ]);

  const fireLightHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const fireSelectionHaptic = useCallback(() => {
    Haptics.haptic.selection();
  }, []);

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .onStart((e) => {
          'worklet';
          savedScale.set(scale.get());
          savedTranslateX.set(translateX.get());
          savedTranslateY.set(translateY.get());
          focalX.set(e.focalX - screenWidth / 2);
          focalY.set(e.focalY - screenHeight / 2);
        })
        .onUpdate((e) => {
          'worklet';
          const baseScale = savedScale.get();
          const raw = baseScale * e.scale;
          const nextScale = Math.max(0.76, Math.min(PHOTO_MAX_SCALE + 0.6, raw));
          const ratio = nextScale / Math.max(0.01, baseScale);
          scale.set(nextScale);
          translateX.set(savedTranslateX.get() * ratio + focalX.get() * (1 - ratio));
          translateY.set(savedTranslateY.get() * ratio + focalY.get() * (1 - ratio));
        })
        .onEnd(() => {
          'worklet';
          const anim = (v: number) =>
            reduceMotion ? withTiming(v, { duration: 140 }) : withSpring(v, SPRING_CONFIG);
          const curScale = scale.get();
          if (curScale <= 1.04) {
            scale.set(anim(PHOTO_MIN_SCALE));
            savedScale.set(PHOTO_MIN_SCALE);
            translateX.set(anim(0));
            translateY.set(anim(0));
            savedTranslateX.set(0);
            savedTranslateY.set(0);
            runOnJS(onZoomChange)(false);
          } else {
            const clampedScale = Math.min(PHOTO_MAX_SCALE, curScale);
            const { maxX, maxY } = computePanBounds(
              screenWidth,
              screenHeight,
              renderedW.get(),
              renderedH.get(),
              clampedScale,
            );
            const clampedX = clampOffset(translateX.get(), maxX);
            const clampedY = clampOffset(translateY.get(), maxY);
            scale.set(anim(clampedScale));
            savedScale.set(clampedScale);
            translateX.set(anim(clampedX));
            translateY.set(anim(clampedY));
            savedTranslateX.set(clampedX);
            savedTranslateY.set(clampedY);
            runOnJS(onZoomChange)(true);
          }
        }),
    [
      focalX,
      focalY,
      onZoomChange,
      reduceMotion,
      renderedH,
      renderedW,
      savedScale,
      savedTranslateX,
      savedTranslateY,
      scale,
      screenHeight,
      screenWidth,
      translateX,
      translateY,
    ],
  );

  // 2D Pan while zoomed (FlatList horizontal scroll is locked while `isZoomed`)
  const zoomPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(isZoomed)
        .minPointers(1)
        .maxPointers(2)
        .onStart(() => {
          'worklet';
          savedTranslateX.set(translateX.get());
          savedTranslateY.set(translateY.get());
        })
        .onUpdate((e) => {
          'worklet';
          const { maxX, maxY } = computePanBounds(
            screenWidth,
            screenHeight,
            renderedW.get(),
            renderedH.get(),
            scale.get(),
          );
          const rawX = savedTranslateX.get() + e.translationX;
          const rawY = savedTranslateY.get() + e.translationY;
          // Soft rubber-band resistance beyond the real photo edges
          const overX = rawX > maxX ? rawX - maxX : rawX < -maxX ? rawX + maxX : 0;
          const overY = rawY > maxY ? rawY - maxY : rawY < -maxY ? rawY + maxY : 0;
          translateX.set(clampOffset(rawX, maxX) + overX * 0.28);
          translateY.set(clampOffset(rawY, maxY) + overY * 0.28);
        })
        .onEnd(() => {
          'worklet';
          const anim = (v: number) =>
            reduceMotion ? withTiming(v, { duration: 140 }) : withSpring(v, SPRING_CONFIG);
          const { maxX, maxY } = computePanBounds(
            screenWidth,
            screenHeight,
            renderedW.get(),
            renderedH.get(),
            scale.get(),
          );
          const clampedX = clampOffset(translateX.get(), maxX);
          const clampedY = clampOffset(translateY.get(), maxY);
          translateX.set(anim(clampedX));
          translateY.set(anim(clampedY));
          savedTranslateX.set(clampedX);
          savedTranslateY.set(clampedY);
        }),
    [
      isZoomed,
      reduceMotion,
      renderedH,
      renderedW,
      savedTranslateX,
      savedTranslateY,
      scale,
      screenHeight,
      screenWidth,
      translateX,
      translateY,
    ],
  );

  // Vertical swipe-to-dismiss at 1× (fails immediately on horizontal gallery swipe)
  const dismissPanGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!isZoomed)
        .maxPointers(1)
        .activeOffsetY([-18, 18])
        .failOffsetX([-12, 12])
        .onUpdate((e) => {
          'worklet';
          dismissY.set(e.translationY);
        })
        .onEnd((e) => {
          'worklet';
          const shouldClose =
            Math.abs(e.translationY) > 105 || Math.abs(e.velocityY) > 720;
          if (shouldClose) {
            const targetY = e.translationY >= 0 ? screenHeight * 0.72 : -screenHeight * 0.72;
            runOnJS(fireLightHaptic)();
            dismissY.set(
              withTiming(
                targetY,
                { duration: reduceMotion ? 90 : 175 },
                (finished) => {
                  if (finished) {
                    runOnJS(onDismiss)();
                  }
                },
              ),
            );
          } else {
            dismissY.set(
              reduceMotion
                ? withTiming(0, { duration: 120 })
                : withSpring(0, SPRING_CONFIG),
            );
          }
        }),
    [dismissY, fireLightHaptic, isZoomed, onDismiss, reduceMotion, screenHeight],
  );

  const doubleTapGesture = useMemo(
    () =>
      Gesture.Tap()
        .numberOfTaps(2)
        .maxDuration(260)
        .onEnd((e, success) => {
          'worklet';
          if (!success) return;
          const anim = (v: number) =>
            reduceMotion ? withTiming(v, { duration: 150 }) : withSpring(v, SPRING_CONFIG);
          runOnJS(fireSelectionHaptic)();
          if (scale.get() > 1.05) {
            scale.set(anim(PHOTO_MIN_SCALE));
            savedScale.set(PHOTO_MIN_SCALE);
            translateX.set(anim(0));
            translateY.set(anim(0));
            savedTranslateX.set(0);
            savedTranslateY.set(0);
            runOnJS(onZoomChange)(false);
          } else {
            const target = computeDoubleTapZoomTarget({
              tapX: e.x,
              tapY: e.y,
              viewportWidth: screenWidth,
              viewportHeight: screenHeight,
              renderedWidth: renderedW.get(),
              renderedHeight: renderedH.get(),
              targetScale: PHOTO_DOUBLE_TAP_SCALE,
            });
            scale.set(anim(target.scale));
            savedScale.set(target.scale);
            translateX.set(anim(target.x));
            translateY.set(anim(target.y));
            savedTranslateX.set(target.x);
            savedTranslateY.set(target.y);
            runOnJS(onZoomChange)(true);
          }
        }),
    [
      fireSelectionHaptic,
      onZoomChange,
      reduceMotion,
      renderedH,
      renderedW,
      savedScale,
      savedTranslateX,
      savedTranslateY,
      scale,
      screenHeight,
      screenWidth,
      translateX,
      translateY,
    ],
  );

  const singleTapGesture = useMemo(
    () =>
      Gesture.Tap()
        .numberOfTaps(1)
        .onEnd((_e, success) => {
          'worklet';
          if (!success) return;
          runOnJS(onToggleChrome)();
        }),
    [onToggleChrome],
  );

  const composedGesture = useMemo(
    () =>
      Gesture.Simultaneous(
        pinchGesture,
        zoomPanGesture,
        dismissPanGesture,
        Gesture.Exclusive(doubleTapGesture, singleTapGesture),
      ),
    [dismissPanGesture, doubleTapGesture, pinchGesture, singleTapGesture, zoomPanGesture],
  );

  const photoAnimStyle = useAnimatedStyle(() => {
    const dragScale = isActive
      ? interpolate(Math.abs(dismissY.value), [0, 260], [1, 0.84], Extrapolation.CLAMP)
      : 1;
    const dragY = isActive ? dismissY.value : 0;
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value + dragY },
        { scale: scale.value * dragScale },
      ],
    };
  }, [isActive]);

  return (
    <GestureDetector gesture={composedGesture}>
      <View style={[styles.slideFrame, { width: screenWidth, height: screenHeight }]}>
        {!loaded ? (
          <View style={styles.loaderOverlay} pointerEvents="none">
            <ActivityIndicator size="small" color="rgba(255,255,255,0.72)" />
          </View>
        ) : null}
        <Animated.View
          style={[
            styles.imageWrap,
            { width: screenWidth, height: screenHeight },
            photoAnimStyle,
          ]}
        >
          <ExpoImage
            source={{ uri }}
            style={{ width: screenWidth, height: screenHeight }}
            contentFit="contain"
            cachePolicy="memory-disk"
            transition={140}
            onLoad={(e) => {
              setLoaded(true);
              const rect = computeContainedPhotoSize(
                screenWidth,
                screenHeight,
                e.source?.width ?? 0,
                e.source?.height ?? 0,
              );
              renderedW.set(rect.width);
              renderedH.set(rect.height);
            }}
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
});

export interface ChurchPhotoLightboxProps {
  visible: boolean;
  photos: readonly string[];
  initialIndex: number;
  churchTitle: string;
  churchSubtitle?: string;
  onClose: () => void;
  onDirections?: () => void;
  onLookAround?: () => void;
}

interface ChurchPhotoLightboxBodyProps {
  photos: readonly string[];
  initialIndex: number;
  churchTitle: string;
  churchSubtitle?: string;
  onClose: () => void;
  onDirections?: () => void;
  onLookAround?: () => void;
}

function ChurchPhotoLightboxBody({
  photos,
  initialIndex,
  churchTitle,
  churchSubtitle,
  onClose,
  onDirections,
  onLookAround,
}: ChurchPhotoLightboxBodyProps) {
  const { t } = useLanguage();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const isIOS = Platform.OS === 'ios';

  const safeInitialIndex = Math.max(0, Math.min(Math.max(0, photos.length - 1), initialIndex));
  const [activeIndex, setActiveIndex] = useState(safeInitialIndex);
  const [isZoomed, setIsZoomed] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [sharingPhoto, setSharingPhoto] = useState(false);
  const [zoomCommand, setZoomCommand] = useState<ZoomCommand | null>(null);

  const flatListRef = useRef<FlatList<string> | null>(null);
  const filmstripRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const dismissY = useSharedValue(0);
  const chromeOpacity = useSharedValue(1);

  // Animate chrome fade cleanly on single-tap
  useEffect(() => {
    chromeOpacity.set(
      withTiming(chromeVisible ? 1 : 0, {
        duration: reduceMotion ? 90 : 185,
      }),
    );
  }, [chromeOpacity, chromeVisible, reduceMotion]);

  // Keep thumbnail filmstrip centered on the active photo
  useEffect(() => {
    if (photos.length <= 1) return;
    const itemStep = THUMB_SIZE + THUMB_GAP;
    const targetX = Math.max(
      0,
      activeIndex * itemStep - screenWidth / 2 + THUMB_SIZE / 2 + 16,
    );
    filmstripRef.current?.scrollTo({ x: targetX, animated: !reduceMotion });
  }, [activeIndex, photos.length, reduceMotion, screenWidth]);

  const handleToggleChrome = useCallback(() => {
    setChromeVisible((prev) => !prev);
  }, []);

  const handleZoomChange = useCallback((zoomed: boolean) => {
    setIsZoomed(zoomed);
  }, []);

  const handleCloseImmediate = useCallback(() => {
    setIsZoomed(false);
    onClose();
  }, [onClose]);

  const handleMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const nextIdx = Math.max(
        0,
        Math.min(photos.length - 1, Math.round(x / Math.max(1, screenWidth))),
      );
      if (nextIdx !== activeIndex) {
        setActiveIndex(nextIdx);
        setIsZoomed(false);
      }
    },
    [activeIndex, photos.length, screenWidth],
  );

  const handleJumpToIndex = useCallback(
    (idx: number) => {
      if (idx === activeIndex || idx < 0 || idx >= photos.length) return;
      Haptics.haptic.selection();
      setIsZoomed(false);
      setActiveIndex(idx);
      flatListRef.current?.scrollToIndex({ index: idx, animated: !reduceMotion });
    },
    [activeIndex, photos.length, reduceMotion],
  );

  const handleToggleZoomButton = useCallback(() => {
    Haptics.haptic.selection();
    const nextZoomed = !isZoomed;
    setIsZoomed(nextZoomed);
    setZoomCommand((prev) => ({
      id: (prev?.id ?? 0) + 1,
      target: nextZoomed ? 'in' : 'out',
    }));
  }, [isZoomed]);

  const handleSharePhoto = useCallback(async () => {
    const uri = photos[activeIndex];
    if (!uri || sharingPhoto) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSharingPhoto(true);
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert(churchTitle, t.churchPhotoShareError);
        return;
      }
      // Stable hash-based cache filename so re-sharing is instant
      let hash = 0;
      for (let i = 0; i < uri.length; i += 1) {
        hash = (hash * 31 + uri.charCodeAt(i)) | 0;
      }
      const extMatch = uri.match(/\.(jpe?g|png|webp|heic)(?:[?#]|$)/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
      const localPath = `${FileSystem.cacheDirectory ?? ''}church-photo-${Math.abs(hash)}.${ext}`;
      const info = await FileSystem.getInfoAsync(localPath);
      const targetUri = info.exists
        ? localPath
        : (await FileSystem.downloadAsync(uri, localPath)).uri;
      await Sharing.shareAsync(targetUri, {
        mimeType: ext === 'png' ? 'image/png' : 'image/jpeg',
        dialogTitle: churchTitle,
        UTI: ext === 'png' ? 'public.png' : 'public.jpeg',
      });
    } catch {
      Alert.alert(churchTitle, t.churchPhotoShareError);
    } finally {
      setSharingPhoto(false);
    }
  }, [activeIndex, churchTitle, photos, sharingPhoto, t.churchPhotoShareError]);

  const handleDirectionsPress = useCallback(() => {
    if (!onDirections) return;
    Haptics.haptic.tap();
    onClose();
    setTimeout(() => onDirections(), 180);
  }, [onClose, onDirections]);

  const handleLookAroundPress = useCallback(() => {
    if (!onLookAround) return;
    Haptics.haptic.tap();
    onClose();
    setTimeout(() => onLookAround(), 180);
  }, [onClose, onLookAround]);

  const backdropAnimStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      Math.abs(dismissY.value),
      [0, 260],
      [0.98, 0.22],
      Extrapolation.CLAMP,
    );
    return { opacity };
  });

  const chromeAnimStyle = useAnimatedStyle(() => {
    const dragFade = interpolate(
      Math.abs(dismissY.value),
      [0, 90],
      [1, 0],
      Extrapolation.CLAMP,
    );
    return {
      opacity: chromeOpacity.value * dragFade,
    };
  });

  const getItemLayout = useCallback(
    (_data: ArrayLike<string> | null | undefined, index: number) => ({
      length: screenWidth,
      offset: screenWidth * index,
      index,
    }),
    [screenWidth],
  );

  const renderSlide = useCallback(
    ({ item, index }: { item: string; index: number }) => (
      <ZoomablePhotoSlide
        uri={item}
        screenWidth={screenWidth}
        screenHeight={screenHeight}
        isActive={index === activeIndex}
        isZoomed={index === activeIndex && isZoomed}
        zoomCommand={index === activeIndex ? zoomCommand : null}
        dismissY={dismissY}
        reduceMotion={reduceMotion}
        onZoomChange={handleZoomChange}
        onToggleChrome={handleToggleChrome}
        onDismiss={handleCloseImmediate}
      />
    ),
    [
      activeIndex,
      dismissY,
      handleCloseImmediate,
      handleToggleChrome,
      handleZoomChange,
      isZoomed,
      reduceMotion,
      screenHeight,
      screenWidth,
      zoomCommand,
    ],
  );

  const counterLabel =
    photos.length > 1
      ? activeIndex === 0
        ? `1 / ${photos.length} · ${t.churchPhotoCoverBadge}`
        : `${activeIndex + 1} / ${photos.length}`
      : churchSubtitle || undefined;

  return (
    <GestureHandlerRootView style={styles.root}>
      {/* Animated pitch-black backdrop that fades smoothly during vertical swipe-to-dismiss */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.backdrop, backdropAnimStyle]}
      />

      {/* 120Hz Paging Photo Gallery */}
      <FlatList
        ref={flatListRef}
        data={photos as string[]}
        keyExtractor={(uri, idx) => `${uri}-${idx}`}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        scrollEnabled={!isZoomed}
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={safeInitialIndex}
        getItemLayout={getItemLayout}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        windowSize={3}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        removeClippedSubviews={Platform.OS === 'android'}
        style={styles.pager}
      />

      {/* Top Liquid Glass Header Bar */}
      <Animated.View
        pointerEvents={chromeVisible ? 'box-none' : 'none'}
        style={[
          styles.topChromeWrap,
          { paddingTop: insets.top + 10 },
          chromeAnimStyle,
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0.72)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0)']}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.topBarRow}>
          <GlassCloseButton
            onPress={handleCloseImmediate}
            accessibilityLabel={t.close}
            size={38}
            forceDark
          />

          <View style={styles.topTitleCenter}>
            <Text style={styles.topChurchTitle} numberOfLines={1}>
              {churchTitle}
            </Text>
            {counterLabel ? (
              <Text style={styles.topCounterText} numberOfLines={1}>
                {counterLabel}
              </Text>
            ) : null}
          </View>

          {isZoomed ? (
            <GlassSurface
              isInteractive
              forceDark
              glassEffectStyle="regular"
              intensity={65}
              style={[styles.zoomResetPill, !isIOS && styles.androidGlassFallback]}
            >
              <Pressable
                onPress={handleToggleZoomButton}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t.churchPhotoZoomOut}
                style={styles.zoomResetHit}
              >
                <Text style={styles.zoomResetText}>1×</Text>
              </Pressable>
            </GlassSurface>
          ) : (
            <View style={styles.topRightSpacer} />
          )}
        </View>
      </Animated.View>

      {/* Bottom Filmstrip Scrubber + Floating Liquid Glass Action Toolbar */}
      <Animated.View
        pointerEvents={chromeVisible ? 'box-none' : 'none'}
        style={[
          styles.bottomChromeWrap,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
          chromeAnimStyle,
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.42)', 'rgba(0,0,0,0.78)']}
          style={StyleSheet.absoluteFill}
        />

        {photos.length > 1 ? (
          <ScrollView
            ref={filmstripRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filmstripContent}
            style={styles.filmstrip}
          >
            {photos.map((uri, idx) => {
              const selected = idx === activeIndex;
              return (
                <Pressable
                  key={`${uri}-thumb-${idx}`}
                  onPress={() => handleJumpToIndex(idx)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${idx + 1} / ${photos.length}`}
                  style={({ pressed }) => [
                    styles.thumbCard,
                    selected && styles.thumbCardActive,
                    pressed && { opacity: 0.78 },
                  ]}
                >
                  <ExpoImage
                    source={{ uri }}
                    style={styles.thumbImage}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={styles.actionPillWrap}>
          <GlassSurface
            isInteractive
            forceDark
            glassEffectStyle="regular"
            intensity={68}
            style={[styles.actionPill, !isIOS && styles.androidGlassFallback]}
          >
            <Pressable
              onPress={handleToggleZoomButton}
              accessibilityRole="button"
              accessibilityLabel={isZoomed ? t.churchPhotoZoomOut : t.churchPhotoZoomIn}
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && { opacity: 0.62 },
              ]}
            >
              <AppMenuIcon
                ios={isZoomed ? 'minus.magnifyingglass' : 'plus.magnifyingglass'}
                android={isZoomed ? 'zoom-out' : 'zoom-in'}
                size={19}
                containerSize={22}
                weight="medium"
                color="#FFFFFF"
              />
              <Text style={styles.actionLabel} numberOfLines={1}>
                {isZoomed ? t.churchPhotoZoomOut : t.churchPhotoZoomIn}
              </Text>
            </Pressable>

            <View style={styles.actionDivider} />

            <Pressable
              onPress={() => void handleSharePhoto()}
              disabled={sharingPhoto}
              accessibilityRole="button"
              accessibilityLabel={t.churchShareAction}
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && { opacity: 0.62 },
              ]}
            >
              {sharingPhoto ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <AppMenuIcon
                  ios="square.and.arrow.up"
                  android="share"
                  size={19}
                  containerSize={22}
                  weight="medium"
                  color="#FFFFFF"
                />
              )}
              <Text style={styles.actionLabel} numberOfLines={1}>
                {t.churchShareAction}
              </Text>
            </Pressable>

            {onDirections ? (
              <>
                <View style={styles.actionDivider} />
                <Pressable
                  onPress={handleDirectionsPress}
                  accessibilityRole="button"
                  accessibilityLabel={t.churchDirections}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    pressed && { opacity: 0.62 },
                  ]}
                >
                  <AppMenuIcon
                    ios="arrow.triangle.turn.up.right.diamond.fill"
                    android="directions"
                    size={18}
                    containerSize={22}
                    weight="medium"
                    color="#FFFFFF"
                  />
                  <Text style={styles.actionLabel} numberOfLines={1}>
                    {t.churchDirections}
                  </Text>
                </Pressable>
              </>
            ) : null}

            {isIOS && onLookAround ? (
              <>
                <View style={styles.actionDivider} />
                <Pressable
                  onPress={handleLookAroundPress}
                  accessibilityRole="button"
                  accessibilityLabel={t.churchLookAround}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    pressed && { opacity: 0.62 },
                  ]}
                >
                  <AppMenuIcon
                    ios="binoculars.fill"
                    android="streetview"
                    size={18}
                    containerSize={22}
                    weight="medium"
                    color="#FFFFFF"
                  />
                  <Text style={styles.actionLabel} numberOfLines={1}>
                    {t.churchLookAroundShort}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </GlassSurface>
        </View>
      </Animated.View>
    </GestureHandlerRootView>
  );
}

export default function ChurchPhotoLightbox({
  visible,
  photos,
  initialIndex,
  churchTitle,
  churchSubtitle,
  onClose,
  onDirections,
  onLookAround,
}: ChurchPhotoLightboxProps) {
  const isOpen = visible && photos.length > 0;
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {isOpen ? (
        <ChurchPhotoLightboxBody
          photos={photos}
          initialIndex={initialIndex}
          churchTitle={churchTitle}
          churchSubtitle={churchSubtitle}
          onClose={onClose}
          onDirections={onDirections}
          onLookAround={onLookAround}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    backgroundColor: '#000000',
  },
  pager: {
    flex: 1,
  },
  slideFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imageWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topChromeWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 24,
    zIndex: 20,
  },
  topBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  topTitleCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  topChurchTitle: {
    ...fonts.sansSemiBold,
    fontSize: 16.5,
    letterSpacing: -0.25,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  topCounterText: {
    ...fonts.sansMedium,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.78)',
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  topRightSpacer: {
    width: 38,
    height: 38,
  },
  zoomResetPill: {
    height: 34,
    minWidth: 42,
    borderRadius: 17,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  zoomResetHit: {
    paddingHorizontal: 12,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomResetText: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  bottomChromeWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 28,
    gap: 14,
    zIndex: 20,
  },
  filmstrip: {
    flexGrow: 0,
  },
  filmstripContent: {
    paddingHorizontal: 16,
    gap: THUMB_GAP,
    alignItems: 'center',
  },
  thumbCard: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 10,
    borderCurve: 'continuous',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.22)',
    opacity: 0.65,
  },
  thumbCardActive: {
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    opacity: 1,
    transform: [{ scale: 1.07 }],
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  actionPillWrap: {
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 28,
    borderCurve: 'continuous',
    paddingHorizontal: 6,
    height: 54,
    maxWidth: 460,
    width: '100%',
    overflow: 'hidden',
  },
  actionBtn: {
    flex: 1,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 4,
    minWidth: 0,
  },
  actionLabel: {
    ...fonts.sansMedium,
    fontSize: 11,
    color: 'rgba(255,255,255,0.92)',
    letterSpacing: -0.1,
  },
  actionDivider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  androidGlassFallback: {
    backgroundColor: 'rgba(26,24,25,0.82)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
  },
});
