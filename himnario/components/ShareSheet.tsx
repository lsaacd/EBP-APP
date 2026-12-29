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
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  SHEET_OPEN_SPRING,
  buildSheetPanGesture,
  dismissSheetFromJS,
} from '../utils/useSheetBackdropGesture';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from '../utils/haptics';
import { showSuccessToast } from '../utils/toast';
import { MaterialIcons } from '@expo/vector-icons';
import AppMenuIcon from './AppMenuIcon';
import GlassCloseButton from './GlassCloseButton';
import HymnQrPanel from './HymnQrPanel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { formatRepeatMarks } from '../utils/repeatMarks';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import GlassSurface from './GlassSurface';
import PdfEditor from './PdfEditor';


const DEFAULT_COVER = require('../assets/images/EBP_HYMN_COVER.png');
const SHARE_ICON_IMESSAGE = require('../assets/images/imessage-brand.png');
const SHARE_ICON_WHATSAPP = require('../assets/images/whatsapp-brand.png');
const SHARE_ICON_PDF = require('../assets/images/share-icon-pdf.png');
const SHARE_ICON_QR = require('../assets/images/share-icon-qr.png');
const SHARE_ICON_LYRICS = require('../assets/images/share-icon-lyrics.png');
const SHARE_ICON_LINK = require('../assets/images/share-icon-link.png');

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
  const { theme, isDarkMode, readerRepeatMarkStyle } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const hymnEn = hymnLanguage === 'en';
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isCompactLandscape = windowWidth > windowHeight && windowHeight < 520;
  const travel = Math.max(320, Math.round(windowHeight * 0.82));
  const safeMaxSheetHeight = isCompactLandscape
    ? Math.max(260, windowHeight - Math.max(insets.top, 12) - 12)
    : Math.max(360, windowHeight - Math.max(insets.top, 44) - 24);
  const pdfHeight = Math.min(Math.round(windowHeight * 0.90), safeMaxSheetHeight);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [mode, setMode] = useState<'menu' | 'pdf' | 'qr'>('menu');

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
      setStatusMessage(null);
      setMode('menu');
      progress.value = 1;
    }
    return () => cancelAnimation(progress);
  }, [progress, visible]);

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
  const formattedLyrics = formatRepeatMarks(hymn.lyrics || '', readerRepeatMarkStyle);
  const formattedHymn: ShareableHymn = { ...hymn, lyrics: formattedLyrics };
  const fullLyricsText = [
    `${label} · ${hymn.title}`,
    'Himnario El Buen Pastor',
    '',
    formattedLyrics,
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
    setStatusMessage(null);
    await Clipboard.setStringAsync(publicUrl);
    showSuccessToast(t.shareLinkCopiedToast);
  };

  const handleCopyLyrics = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setStatusMessage(null);
    await Clipboard.setStringAsync(fullLyricsText);
    showSuccessToast(t.toastLyricsCopied);
  };

  // Exact chronological v2.0.0 order: Messages → WhatsApp → PDF → QR → Copy Lyrics (+ Copy Link)
  const options = [
    {
      key: 'messages',
      iosIcon: 'square.and.arrow.up' as const,
      androidIcon: 'share' as const,
      iconImage: Platform.OS === 'ios' ? SHARE_ICON_IMESSAGE : null,
      iconBg: 'rgba(52, 199, 89, 0.16)',
      iconColor: '#34C759',
      title: t.shareMoreApps,
      subtitle: t.shareMoreAppsSub,
      onPress: handleMessages,
    },
    {
      key: 'whatsapp',
      iosIcon: 'message.fill' as const,
      androidIcon: 'chat' as const,
      iconImage: SHARE_ICON_WHATSAPP,
      iconBg: 'rgba(37, 211, 102, 0.16)',
      iconColor: '#25D366',
      title: t.shareWhatsApp,
      subtitle: t.shareWhatsAppSub,
      onPress: handleWhatsApp,
    },
    {
      key: 'pdf',
      iosIcon: 'doc.richtext' as const,
      androidIcon: 'picture-as-pdf' as const,
      iconImage: SHARE_ICON_PDF,
      iconBg: theme.primary + '18',
      iconColor: theme.primary,
      title: t.shareSheetCreatePdf,
      subtitle: t.sharePdfSubV2,
      onPress: handleOpenPdf,
    },
    {
      key: 'qr',
      iosIcon: 'qrcode' as const,
      androidIcon: 'qr-code-2' as const,
      iconImage: SHARE_ICON_QR,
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
      key: 'copy-lyrics',
      iosIcon: 'doc.on.doc' as const,
      androidIcon: 'content-copy' as const,
      iconImage: SHARE_ICON_LYRICS,
      iconBg: theme.primary + '18',
      iconColor: theme.primary,
      title: t.shareCopyLyrics,
      subtitle: t.shareCopyLyricsSub,
      onPress: handleCopyLyrics,
    },
    {
      key: 'copy-link',
      iosIcon: 'link' as const,
      androidIcon: 'link' as const,
      iconImage: SHARE_ICON_LINK,
      iconBg: theme.primary + '18',
      iconColor: theme.primary,
      title: t.shareCopyLink,
      subtitle: t.shareCopyLinkSub,
      onPress: handleCopyLink,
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
        <GlassCloseButton
          onPress={animateClose}
          accessibilityLabel={t.close}
          size={36}
        />
      </View>

      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.menuScrollContent}
      >
        {/* Sleek Horizontal Hymn Preview Card (never collides with status bar) */}
        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: isIOS
                ? isDarkMode
                  ? 'rgba(255,255,255,0.085)'
                  : 'rgba(255,255,255,0.74)'
                : isDarkMode
                  ? 'rgba(255,255,255,0.05)'
                  : 'rgba(110,22,25,0.05)',
              borderColor: isIOS
                ? isDarkMode
                  ? 'rgba(255,255,255,0.14)'
                  : 'rgba(255,255,255,0.85)'
                : theme.outlineVariant + '26',
            },
          ]}
        >
          <Image
            source={DEFAULT_COVER}
            style={variant === 'player' ? styles.playerCoverCompact : styles.coverArt}
          />
          <View style={styles.previewTextCol}>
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

        {/* Error-only banner (copy actions use single global toast) */}
        {statusMessage && (
          <View
            style={[
              styles.statusBanner,
              {
                backgroundColor: isDarkMode ? 'rgba(255,69,58,0.16)' : 'rgba(185,28,28,0.09)',
                borderColor: isDarkMode
                  ? 'rgba(255,69,58,0.32)'
                  : 'rgba(185,28,28,0.20)',
              },
            ]}
          >
            <MaterialIcons
              name="error-outline"
              size={18}
              color={isDarkMode ? '#FF6961' : '#B91C1C'}
            />
            <Text
              style={[
                styles.statusText,
                { color: isDarkMode ? '#FFD2CF' : '#7F1D1D' },
              ]}
            >
              {statusMessage}
            </Text>
          </View>
        )}

        {/* Inset-Grouped Native Share Action Card */}
        <View
          style={[
            styles.optionsGroup,
            {
              backgroundColor: isIOS
                ? isDarkMode
                  ? 'rgba(255,255,255,0.085)'
                  : 'rgba(255,255,255,0.78)'
                : theme.surfaceVariants.containerLowest,
              borderColor: isIOS
                ? isDarkMode
                  ? 'rgba(255,255,255,0.13)'
                  : 'rgba(255,255,255,0.85)'
                : theme.outlineVariant + '22',
            },
          ]}
        >
          {options.map((opt, idx) => (
            <React.Fragment key={opt.key}>
              {idx > 0 && (
                <View
                  style={[
                    styles.optionDivider,
                    {
                      backgroundColor: isDarkMode
                        ? 'rgba(255,255,255,0.10)'
                        : 'rgba(36,37,31,0.09)',
                    },
                  ]}
                />
              )}
              <Pressable
                android_ripple={{ color: theme.primary + '18' }}
                style={({ pressed }) => [
                  styles.optionRow,
                  pressed && {
                    backgroundColor: isDarkMode
                      ? 'rgba(255,255,255,0.08)'
                      : 'rgba(36,37,31,0.05)',
                  },
                ]}
                onPress={opt.onPress}
              >
                <View style={[styles.optionIconWrap, { backgroundColor: 'transparent' }]}>
                  {opt.iconImage ? (
                    <Image source={opt.iconImage} style={styles.optionIconImg} resizeMode="contain" />
                  ) : (
                    <View style={[styles.optionIconFallback, { backgroundColor: opt.iconBg }]}>
                      <AppMenuIcon
                        ios={opt.iosIcon}
                        android={opt.androidIcon}
                        size={19}
                        color={opt.iconColor}
                      />
                    </View>
                  )}
                </View>
                <View style={styles.optionTextCol}>
                  <Text style={[styles.optionTitle, { color: theme.onSurface }]} numberOfLines={1}>
                    {opt.title}
                  </Text>
                  <Text style={[styles.optionSub, { color: theme.onSurfaceVariant }]} numberOfLines={1}>
                    {opt.subtitle}
                  </Text>
                </View>
                <MaterialIcons
                  name="chevron-right"
                  size={19}
                  color={theme.onSurfaceVariant}
                  style={{ opacity: 0.42 }}
                />
              </Pressable>
            </React.Fragment>
          ))}
        </View>
      </ScrollView>
    </View>
  );

  const sheetBody = isPdf ? (
    <View style={styles.pdfInner}>
      <PdfEditor hymn={formattedHymn} onBack={() => setMode('menu')} onClose={onClose} />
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
      supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']}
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
                  { maxHeight: safeMaxSheetHeight },
                  isPdf && [styles.pdfSheet, { height: pdfHeight }],
                  {
                    paddingBottom: isPdf
                      ? Math.max(insets.bottom, 16)
                      : Math.max(insets.bottom, 18) + 10,
                  },
                ]}
              >
                {sheetBody}
              </GlassSurface>
            ) : (
              <View
                style={[
                  styles.androidSheet,
                  { maxHeight: safeMaxSheetHeight },
                  isPdf && [styles.pdfSheet, { height: pdfHeight }],
                  {
                    backgroundColor: theme.surfaceVariants.containerLow,
                    paddingBottom: isPdf
                      ? Math.max(insets.bottom, 16)
                      : Math.max(insets.bottom, 18) + 12,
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
    gap: 12,
    flexShrink: 1,
  },
  menuScrollContent: {
    gap: 12,
  },
  headerRow: {
    position: 'relative',
    minHeight: 36,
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
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  playerCoverCompact: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  coverArt: {
    width: 54,
    height: 54,
    borderRadius: 11,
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
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusText: {
    ...fonts.sansMedium,
    fontSize: 13.5,
    flex: 1,
  },
  optionsGroup: {
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  optionDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 56,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 12,
  },
  optionIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionIconImg: {
    width: 34,
    height: 34,
  },
  optionIconFallback: {
    width: 34,
    height: 34,
    borderRadius: 9,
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
