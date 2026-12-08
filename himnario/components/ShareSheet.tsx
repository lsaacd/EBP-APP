/**
 * ShareSheet — Unified share sheet used by the reader, full player, and mini player (Workstream E).
 *
 * Actions, in this exact order (nothing more):
 * 1. Messages — opens the system share menu with the hymn title and canonical link.
 * 2. WhatsApp (`https://wa.me/?text=...`, no custom URL-scheme permission needed)
 * 3. Create PDF — opens the in-app "Preparar PDF" editor (website parity: format, font size,
 *    columns, fit-to-page, include title, live preview) — see `PdfEditor.tsx`.
 * 4. Copy lyrics with title, author, reference, and canonical link
 *
 * iOS: Glass sheet with grabber. Android: Material 3 bottom sheet with ripple feedback.
 * The PDF editor renders inside this same modal (no nested modals).
 */
import SheetGrabber from './SheetGrabber';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { buildSheetPanGesture } from '../utils/useSheetBackdropGesture';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from '../utils/haptics';
import { showSuccessToast } from '../utils/toast';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, {
  Defs,
  G,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import AppMenuIcon from './AppMenuIcon';
import HymnQrPanel from './HymnQrPanel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import GlassSurface from './GlassSurface';
import PdfEditor from './PdfEditor';


const DEFAULT_COVER = require('../assets/images/EBP_HYMN_COVER.png');

/**
 * Rich iOS-style 38×38 graphic squircle icon badges for ShareSheet actions so every
 * option (PDF, Copy Link, Copy Lyrics, QR) matches the visual clarity of WhatsApp & Messages.
 */
function ShareOptionGraphic({ kind }: { kind: 'copy-link' | 'pdf' | 'copy-lyrics' | 'qr' }) {
  if (kind === 'pdf') {
    return (
      <Svg width={38} height={38} viewBox="0 0 40 40">
        <Defs>
          <SvgLinearGradient id="pdfBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#EF4444" />
            <Stop offset="1" stopColor="#B91C1C" />
          </SvgLinearGradient>
        </Defs>
        <Rect x="0" y="0" width="40" height="40" rx="9.5" fill="url(#pdfBg)" />
        {/* White folded-corner sheet */}
        <Path
          d="M11 7.5 H23.5 L29 13 V31.5 C29 32.6 28.1 33.5 27 33.5 H11 C9.9 33.5 9 32.6 9 31.5 V9.5 C9 8.4 9.9 7.5 11 7.5 Z"
          fill="#FFFFFF"
        />
        {/* Folded corner dog-ear */}
        <Path d="M23.5 7.5 V12 C23.5 12.6 23.9 13 24.5 13 H29 Z" fill="#FECACA" />
        {/* Subtle document lyric lines */}
        <Rect x="12.5" y="13.5" width="8.5" height="1.8" rx="0.9" fill="#CBD5E1" />
        <Rect x="12.5" y="17.2" width="13" height="1.8" rx="0.9" fill="#CBD5E1" />
        {/* Bold crimson PDF ribbon */}
        <Rect x="7.5" y="21.5" width="25" height="9.2" rx="3" fill="#B91C1C" />
        <SvgText
          x="20"
          y="28.6"
          fill="#FFFFFF"
          fontSize="7.8"
          fontWeight="800"
          textAnchor="middle"
          letterSpacing="0.5"
        >
          PDF
        </SvgText>
      </Svg>
    );
  }

  if (kind === 'copy-link') {
    return (
      <Svg width={38} height={38} viewBox="0 0 40 40">
        <Defs>
          <SvgLinearGradient id="linkBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#38A1FF" />
            <Stop offset="1" stopColor="#0066E5" />
          </SvgLinearGradient>
        </Defs>
        <Rect x="0" y="0" width="40" height="40" rx="9.5" fill="url(#linkBg)" />
        <G
          transform="rotate(-45 20 20)"
          stroke="#FFFFFF"
          strokeWidth="2.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <Path d="M16.8 15.5 H13.5 C10.8 15.5 8.8 17.5 8.8 20 C8.8 22.5 10.8 24.5 13.5 24.5 H16.8" />
          <Path d="M23.2 15.5 H26.5 C29.2 15.5 31.2 17.5 31.2 20 C31.2 22.5 29.2 24.5 26.5 24.5 H23.2" />
          <Path d="M15.2 20 H24.8" />
        </G>
      </Svg>
    );
  }

  if (kind === 'copy-lyrics') {
    return (
      <Svg width={38} height={38} viewBox="0 0 40 40">
        <Defs>
          <SvgLinearGradient id="lyricsBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#9B2226" />
            <Stop offset="1" stopColor="#651215" />
          </SvgLinearGradient>
        </Defs>
        <Rect x="0" y="0" width="40" height="40" rx="9.5" fill="url(#lyricsBg)" />
        {/* Back page peek */}
        <Rect
          x="13.5"
          y="8"
          width="17.5"
          height="21.5"
          rx="3"
          fill="rgba(255,255,255,0.28)"
        />
        {/* Front crisp white lyrics sheet */}
        <Rect x="9.5" y="11" width="18" height="21.5" rx="3" fill="#FFFFFF" />
        {/* Centered stanza lines */}
        <Rect x="14.5" y="15.2" width="8" height="2" rx="1" fill="#8B1E24" />
        <Rect x="12.5" y="19.5" width="12" height="1.8" rx="0.9" fill="#94A3B8" />
        <Rect x="13.5" y="23" width="10" height="1.8" rx="0.9" fill="#94A3B8" />
        <Rect x="12.5" y="26.5" width="12" height="1.8" rx="0.9" fill="#94A3B8" />
      </Svg>
    );
  }

  // QR code crisp graphic badge
  return (
    <Svg width={38} height={38} viewBox="0 0 40 40">
      <Defs>
        <SvgLinearGradient id="qrBg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3F3F46" />
          <Stop offset="1" stopColor="#18181B" />
        </SvgLinearGradient>
      </Defs>
      <Rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="9.5"
        fill="url(#qrBg)"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1"
      />
      {/* Top-left finder */}
      <Rect x="8.5" y="8.5" width="9" height="9" rx="1.8" stroke="#FFFFFF" strokeWidth="2.1" fill="none" />
      <Rect x="11.5" y="11.5" width="3" height="3" rx="0.6" fill="#FFFFFF" />
      {/* Top-right finder */}
      <Rect x="22.5" y="8.5" width="9" height="9" rx="1.8" stroke="#FFFFFF" strokeWidth="2.1" fill="none" />
      <Rect x="25.5" y="11.5" width="3" height="3" rx="0.6" fill="#FFFFFF" />
      {/* Bottom-left finder */}
      <Rect x="8.5" y="22.5" width="9" height="9" rx="1.8" stroke="#FFFFFF" strokeWidth="2.1" fill="none" />
      <Rect x="11.5" y="25.5" width="3" height="3" rx="0.6" fill="#FFFFFF" />
      {/* Bottom-right QR modules */}
      <Rect x="22" y="22" width="3.2" height="3.2" rx="0.7" fill="#FFFFFF" />
      <Rect x="28.3" y="22" width="3.2" height="3.2" rx="0.7" fill="#FFFFFF" />
      <Rect x="25.1" y="25.2" width="3.2" height="3.2" rx="0.7" fill="#FFFFFF" />
      <Rect x="22" y="28.3" width="3.2" height="3.2" rx="0.7" fill="#FFFFFF" />
      <Rect x="28.3" y="28.3" width="3.2" height="3.2" rx="0.7" fill="#FFFFFF" />
    </Svg>
  );
}

export interface ShareableHymn {
  id: string | number;
  number: string | number;
  title: string;
  lyrics?: string;
  author?: string;
  reference?: string;
  audioCredit?: {
    name?: string;
    url?: string;
  };
}

export interface ShareSheetProps {
  visible: boolean;
  onClose: () => void;
  hymn: ShareableHymn | null;
  variant?: 'reader' | 'player';
}

export default function ShareSheet({ visible, onClose, hymn, variant = 'reader' }: ShareSheetProps) {
  const { theme, isDarkMode } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const hymnEn = hymnLanguage === 'en';
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const travel = Math.max(420, Math.round(windowHeight * 0.82));
  const pdfHeight = Math.round(windowHeight * 0.92);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [mode, setMode] = useState<'menu' | 'pdf' | 'qr'>('menu');

  const progress = useSharedValue(1);
  const dragOrigin = useSharedValue(0);
  const spring = {
    damping: 28,
    stiffness: 240,
    mass: 1,
    overshootClamping: true,
  };

  const finishClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const animateClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    progress.value = withSpring(1, spring, (finished) => {
      if (finished) runOnJS(finishClose)();
    });
  }, [finishClose, progress]);

  useEffect(() => {
    if (visible) {
      progress.value = 1;
      progress.value = withSpring(0, spring);
    } else {
      setStatusMessage(null);
      setMode('menu');
      progress.value = 1;
    }
    return () => cancelAnimation(progress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pan = buildSheetPanGesture({
    progress,
    dragOrigin,
    travel,
    onFinishDismiss: finishClose,
    collapseRatio: 0.55,
    enabled: mode === 'menu',
  });

  const backdropPan = buildSheetPanGesture({
    progress,
    dragOrigin,
    travel,
    onFinishDismiss: finishClose,
    collapseRatio: 0.55,
  });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, 1 - progress.value)),
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: progress.value * travel }],
  }));

  if (!hymn) return null;

  const isChorus = String(hymn.id).startsWith('E');
  const label = `${isChorus ? (hymnEn ? 'Chorus' : 'Estribillo') : (hymnEn ? 'Hymn' : 'Himno')} ${hymn.number}`;
  const publicUrl = `https://himnarioebp.com/hymn/${encodeURIComponent(String(hymn.id))}/`;
  const linkMessage = `${label} · ${hymn.title}\nHimnario El Buen Pastor\n\n${publicUrl}`;
  const fullLyricsText = [
    `${label} · ${hymn.title}`,
    'Himnario El Buen Pastor',
    '',
    hymn.lyrics || '',
    hymn.author ? `\n${hymnEn ? 'Author' : 'Autor'}: ${hymn.author}` : '',
    hymn.reference ? `${hymnEn ? 'Reference' : 'Referencia'}: ${hymn.reference}` : '',
    `\n${publicUrl}`,
  ]
    .filter((line, idx) => idx < 4 || Boolean(line))
    .join('\n');

  const handleMessages = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStatusMessage(null);
    try {
      // Present above this modal so dismissing the native menu returns to our options.
      // iOS accepts a separate URL item; Android needs the link inside the message.
      await Share.share(
        Platform.OS === 'ios'
          ? { title: `${label} · ${hymn.title}`, message: `${label} · ${hymn.title}\nHimnario El Buen Pastor`, url: publicUrl }
          : { title: `${label} · ${hymn.title}`, message: linkMessage },
        { dialogTitle: t.shareHymnTitle },
      );
    } catch {
      setStatusMessage(t.shareSheetCouldNotOpenTheShareMenu);
    }
  };

  const handleWhatsApp = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const waText = encodeURIComponent(linkMessage);
    Linking.openURL(`https://wa.me/?text=${waText}`).catch(() => {});
    onClose();
  };

  const handleOpenPdf = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStatusMessage(null);
    setMode('pdf');
  };

  const handleCopyLink = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await Clipboard.setStringAsync(publicUrl);
    setStatusMessage(t.shareLinkCopiedToast);
    showSuccessToast(t.shareLinkCopiedToast);
  };

  const handleCopyLyrics = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await Clipboard.setStringAsync(fullLyricsText);
    setStatusMessage(t.shareLyricsCopied);
    showSuccessToast(t.toastLyricsCopied);
  };

  const options = [
    {
      key: 'copy-link',
      iosIcon: 'link' as const,
      androidIcon: 'link' as const,
      iconBg: theme.primary + '18',
      iconColor: theme.primary,
      title: t.shareCopyLink,
      subtitle: t.shareCopyLinkSub,
      onPress: handleCopyLink,
    },
    {
      key: 'pdf',
      iosIcon: 'doc.richtext' as const,
      androidIcon: 'picture-as-pdf' as const,
      iconBg: theme.primary + '18',
      iconColor: theme.primary,
      title: t.shareSheetCreatePdf,
      subtitle: t.sharePdfSubV2,
      onPress: handleOpenPdf,
    },
    {
      key: 'copy-lyrics',
      iosIcon: 'doc.on.doc' as const,
      androidIcon: 'content-copy' as const,
      iconBg: theme.primary + '18',
      iconColor: theme.primary,
      title: t.shareCopyLyrics,
      subtitle: t.shareCopyLyricsSub,
      onPress: handleCopyLyrics,
    },
    {
      key: 'qr',
      iosIcon: 'qrcode' as const,
      androidIcon: 'qr-code-2' as const,
      iconBg: theme.primary + '18',
      iconColor: theme.primary,
      title: t.hymnQrOption,
      subtitle: t.hymnQrOptionSub,
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setStatusMessage(null);
        setMode('qr');
      },
    },
    {
      key: 'whatsapp',
      iosIcon: 'message.fill' as const,
      androidIcon: 'chat' as const,
      brandImage: 'whatsapp' as const,
      iconBg: 'rgba(37, 211, 102, 0.16)',
      iconColor: '#25D366',
      title: t.shareWhatsApp,
      subtitle: t.shareWhatsAppSub,
      onPress: handleWhatsApp,
    },
    {
      key: 'messages',
      iosIcon: 'square.and.arrow.up' as const,
      androidIcon: 'share' as const,
      brandImage: 'imessage' as const,
      iconBg: 'rgba(52, 199, 89, 0.16)',
      iconColor: '#34C759',
      title: t.shareMoreApps,
      subtitle: t.shareMoreAppsSub,
      onPress: handleMessages,
    },
  ];

  const isIOS = Platform.OS === 'ios';
  const isPdf = mode === 'pdf';

  const menuBody = (
    <View style={styles.inner}>
      {/* Centered Header */}
      <View style={styles.headerRow}>
        <View style={styles.closeBtnSpacer} />
        <View pointerEvents="none" style={styles.headerCenterOverlay}>
          <Text
            style={[styles.headerTitle, { color: theme.onSurface }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            {t.shareHymnTitle}
          </Text>
        </View>
        {isIOS ? (
          <GlassSurface
            isInteractive
            glassEffectStyle="regular"
            intensity={58}
            style={styles.closeGlassBtn}
          >
            <Pressable
              onPress={animateClose}
              hitSlop={8}
              style={styles.closeBtnHit}
              accessibilityRole="button"
              accessibilityLabel={t.close}
            >
              <AppMenuIcon
                ios="xmark"
                android="close"
                size={13}
                weight="bold"
                color={theme.onSurface}
              />
            </Pressable>
          </GlassSurface>
        ) : (
          <TouchableOpacity
            onPress={animateClose}
            style={[styles.closeBtn, { backgroundColor: theme.surfaceVariants.containerHighest }]}
            accessibilityRole="button"
            accessibilityLabel={t.close}
          >
            <MaterialIcons name="close" size={18} color={theme.onSurfaceVariant} />
          </TouchableOpacity>
        )}
      </View>

          {/* Hymn Preview Card */}
      <View
        style={[
          styles.previewCard,
          variant === 'player' && styles.playerCard,
          {
            backgroundColor: isIOS
              ? isDarkMode
                ? 'rgba(255,255,255,0.08)'
                : 'rgba(255,255,255,0.68)'
              : isDarkMode
                ? 'rgba(255,255,255,0.05)'
                : 'rgba(110,22,25,0.05)',
            borderColor: isIOS
              ? isDarkMode
                ? 'rgba(255,255,255,0.14)'
                : 'rgba(255,255,255,0.82)'
              : theme.outlineVariant + '26',
          },
        ]}
      >
        <Image source={DEFAULT_COVER} style={variant === 'player' ? styles.playerCover : styles.coverArt} />
        <View style={[styles.previewTextCol, variant === 'player' && styles.playerText]}>
          <Text style={[styles.previewBadge, { color: theme.primary }]}>
            {label.toUpperCase()}
          </Text>
          <Text style={[styles.previewTitle, { color: theme.onSurface }]} numberOfLines={2}>
            {hymn.title}
          </Text>
          <Text style={[styles.previewDomain, { color: theme.onSurfaceVariant }]} numberOfLines={1}>
            himnarioebp.com/hymn/{hymn.id}
          </Text>
        </View>
      </View>

      {/* Status Toast when copied */}
      {statusMessage && (
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: theme.primary + '18', borderColor: theme.primary + '38' },
          ]}
        >
          <MaterialIcons name="check-circle" size={16} color={theme.primary} />
          <Text style={[styles.statusText, { color: theme.primary }]}>
            {statusMessage}
          </Text>
        </View>
      )}

      {/* Share Action Rows */}
      <View style={styles.optionsList}>
        {options.map((opt) => (
          <Pressable
            key={opt.key}
            android_ripple={{ color: theme.primary + '18' }}
            style={({ pressed }) => [
              styles.optionRow,
              {
                backgroundColor: isIOS
                  ? pressed
                    ? isDarkMode
                      ? 'rgba(255,255,255,0.14)'
                      : 'rgba(255,255,255,0.88)'
                    : isDarkMode
                      ? 'rgba(255,255,255,0.085)'
                      : 'rgba(255,255,255,0.72)'
                  : theme.surfaceVariants.containerLowest,
                borderColor: isIOS
                  ? isDarkMode
                    ? 'rgba(255,255,255,0.13)'
                    : 'rgba(255,255,255,0.82)'
                  : theme.outlineVariant + '22',
              },
            ]}
            onPress={opt.onPress}
          >
            <View style={[styles.optionIconWrap, { backgroundColor: 'transparent' }]}>
              {isIOS && opt.brandImage === 'imessage' ? (
                <Image source={require('../assets/images/imessage-brand.png')} style={{ width: 38, height: 38 }} resizeMode="contain" />
              ) : opt.brandImage === 'whatsapp' ? (
                <Image source={require('../assets/images/whatsapp-brand.png')} style={{ width: 38, height: 38 }} resizeMode="contain" />
              ) : opt.key === 'copy-link' ||
                opt.key === 'pdf' ||
                opt.key === 'copy-lyrics' ||
                opt.key === 'qr' ? (
                <ShareOptionGraphic kind={opt.key} />
              ) : (
                <View style={[styles.optionIconFallback, { backgroundColor: opt.iconBg }]}>
                  <AppMenuIcon
                    ios={opt.iosIcon}
                    android={opt.androidIcon}
                    size={20}
                    color={opt.iconColor}
                  />
                </View>
              )}
            </View>
            <View style={styles.optionTextCol}>
              <Text style={[styles.optionTitle, { color: theme.onSurface }]}>
                {opt.title}
              </Text>
              <Text style={[styles.optionSub, { color: theme.onSurfaceVariant }]} numberOfLines={1}>
                {opt.subtitle}
              </Text>
            </View>
            <MaterialIcons
              name="chevron-right"
              size={20}
              color={theme.onSurfaceVariant}
              style={{ opacity: 0.45 }}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );

  const sheetBody = isPdf ? (
    <View style={styles.pdfInner}>
      <PdfEditor hymn={hymn} onBack={() => setMode('menu')} onClose={onClose} />
    </View>
  ) : mode === 'qr' ? (
    <View style={styles.inner}>
      <HymnQrPanel
        url={publicUrl}
        label={label}
        title={hymn.title}
        onBack={() => setMode('menu')}
      />
    </View>
  ) : (
    menuBody
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => (mode !== 'menu' ? setMode('menu') : animateClose())}
    >
      <GestureHandlerRootView style={styles.overlay}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            isIOS ? styles.backdropIOS : styles.backdrop,
            backdropStyle,
          ]}
        />
        <GestureDetector gesture={backdropPan}>
          <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />
        </GestureDetector>

        <GestureDetector gesture={pan}>
          <Animated.View style={[{ width: '100%' }, sheetAnimatedStyle]}>
            <SheetGrabber />
            {isIOS ? (
              <GlassSurface
                intensity={82}
                stableBackdrop
                style={[
                  styles.iosSheet,
                  isPdf && [styles.pdfSheet, { height: pdfHeight }],
                  {
                    paddingBottom: isPdf
                      ? Math.max(insets.bottom, 16)
                      : Math.max(insets.bottom, 20) + 12,
                  },
                ]}
              >
                {sheetBody}
              </GlassSurface>
            ) : (
              <View
                style={[
                  styles.androidSheet,
                  isPdf && [styles.pdfSheet, { height: pdfHeight }],
                  {
                    backgroundColor: theme.surfaceVariants.containerLow,
                    paddingBottom: isPdf
                      ? Math.max(insets.bottom, 16)
                      : Math.max(insets.bottom, 20) + 14,
                  },
                ]}
              >
                {sheetBody}
              </View>
            )}
          </Animated.View>
        </GestureDetector>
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
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  backdropIOS: {
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  iosSheet: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  androidSheet: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 14,
    elevation: 18,
  },
  pdfSheet: {
    paddingHorizontal: 0,
    paddingTop: 8,
    overflow: 'hidden',
  },
  pdfInner: {
    flex: 1,
  },
  inner: {
    gap: 14,
  },
  headerRow: {
    position: 'relative',
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerCenterOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 44,
  },
  headerTitle: {
    ...fonts.bold,
    fontSize: 20,
    textAlign: 'center',
  },
  closeBtnSpacer: {
    width: 32,
    height: 32,
  },
  closeGlassBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnHit: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  playerCard: {
    flexDirection: 'column',
    alignItems: 'center',
    padding: 18,
  },
  playerCover: {
    width: 200,
    height: 200,
    borderRadius: 12,
  },
  playerText: {
    flex: 0,
    alignItems: 'center',
    gap: 6,
  },
  coverArt: {
    width: 52,
    height: 52,
    borderRadius: 10,
  },
  previewTextCol: {
    flex: 1,
    gap: 2,
  },
  previewBadge: {
    ...fonts.sansBold,
    fontSize: 10,
    letterSpacing: 1.4,
  },
  previewTitle: {
    ...fonts.boldItalic,
    fontSize: 17,
  },
  previewDomain: {
    ...fonts.sansRegular,
    fontSize: 12,
    opacity: 0.65,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusText: {
    ...fonts.sansSemiBold,
    fontSize: 13,
  },
  optionsList: {
    gap: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
    overflow: 'hidden',
  },
  optionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionIconFallback: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextCol: {
    flex: 1,
    gap: 1,
  },
  optionTitle: {
    ...fonts.sansSemiBold,
    fontSize: 15,
  },
  optionSub: {
    ...fonts.sansRegular,
    fontSize: 12,
    opacity: 0.75,
  },
});
