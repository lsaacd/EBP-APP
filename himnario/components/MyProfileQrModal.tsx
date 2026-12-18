/**
 * MyProfileQrModal — Clean, scannable Sacred Ink QR profile invite sheet for in-person
 * friend discovery in church (powered by pure-SVG `buildQrPath` + Universal Link
 * `https://himnarioebp.com/member/?id=<id>`). Zero extra native modules required.
 */
import React, { useMemo } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import Svg, { Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import { useAuth, computeUserInitials } from '../context/AuthContext';
import { churchDisplayName } from '../utils/churchName';
import { profileShareUrl } from '../utils/deepLinks';
import { buildQrPath } from '../utils/qrPath';
import { showSuccessToast } from '../utils/toast';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from './AppMenuIcon';
import GlassCloseButton from './GlassCloseButton';
import UserAvatar from './UserAvatar';

const IS_IOS = Platform.OS === 'ios';

export interface MyProfileQrModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function MyProfileQrModal({ visible, onClose }: MyProfileQrModalProps) {
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();

  const shareUrl = useMemo(() => (user ? profileShareUrl(user.id) : ''), [user]);
  const qr = useMemo(() => (shareUrl ? buildQrPath(shareUrl, 2) : null), [shareUrl]);

  if (!user || !qr) return null;

  const displayName = user.displayName || user.email.split('@')[0];
  const initials = user.initials || computeUserInitials(user.displayName, user.email);
  const churchLabel = user.churchName ? churchDisplayName(user.churchName) : '';

  const canvasBg = isDarkMode ? '#0A0A0C' : '#FAF8F5';
  const cardBg = isDarkMode ? '#161619' : '#FFFFFF';
  const primaryInk = isDarkMode ? '#F5F3EF' : '#161412';
  const mutedInk = isDarkMode ? 'rgba(235,235,245,0.58)' : '#6E6760';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(22,20,18,0.09)';
  const ctaBg = isDarkMode ? '#F5F3EF' : theme.primary;
  const ctaInk = isDarkMode ? '#141211' : '#FFFFFF';

  const handleCopy = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    await Clipboard.setStringAsync(shareUrl);
    showSuccessToast(t.friendsQrLinkCopied);
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await Share.share({
        message: `${t.friendsInviteShareMessage}${shareUrl}`,
        url: shareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={IS_IOS ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            backgroundColor: canvasBg,
            paddingTop: IS_IOS ? 18 : insets.top + 14,
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <Text style={[styles.headerTitle, { color: primaryInk }]}>
            {t.friendsQrTitle}
          </Text>
          <GlassCloseButton onPress={onClose} accessibilityLabel={t.close} />
        </View>

        {/* Centered Editorial QR Plate */}
        <View style={styles.centerContent}>
          <View
            style={[
              styles.qrCard,
              {
                backgroundColor: cardBg,
                borderColor: dividerColor,
              },
            ]}
          >
            <UserAvatar
              uri={user.avatarUrl}
              initials={initials}
              size={58}
              fontSize={20}
              backgroundColor={isDarkMode ? '#2A2527' : '#6E1619'}
              textColor="#FFFFFF"
            />
            <View style={styles.identityMeta}>
              <Text style={[styles.nameText, { color: primaryInk }]} numberOfLines={1}>
                {displayName}
              </Text>
              {churchLabel ? (
                <Text style={[styles.churchText, { color: mutedInk }]} numberOfLines={1}>
                  {churchLabel}
                </Text>
              ) : null}
            </View>

            {/* Always pure white plate so any phone camera reads it cleanly in Dark & Light modes */}
            <View style={styles.qrPlate}>
              <Svg width={212} height={212} viewBox={`0 0 ${qr.extent} ${qr.extent}`}>
                <Rect x={0} y={0} width={qr.extent} height={qr.extent} fill="#FFFFFF" />
                <Path d={qr.path} fill="#161412" />
              </Svg>
            </View>

            <Text style={[styles.subtitle, { color: mutedInk }]}>
              {t.friendsQrSubtitle}
            </Text>
          </View>

          {/* Actions: Share Invite + Copy Link */}
          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => void handleCopy()}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.secondaryBtn,
                {
                  backgroundColor: cardBg,
                  borderColor: dividerColor,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <AppMenuIcon
                ios="doc.on.doc"
                android="content-copy"
                size={15}
                containerSize={17}
                color={primaryInk}
              />
              <Text style={[styles.btnText, { color: primaryInk }]}>
                {t.friendsQrCopyLink}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleShare()}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: ctaBg,
                  opacity: pressed ? 0.84 : 1,
                },
              ]}
            >
              <AppMenuIcon
                ios="square.and.arrow.up"
                android="share"
                size={15}
                containerSize={17}
                color={ctaInk}
              />
              <Text style={[styles.btnText, { color: ctaInk }]}>
                {t.friendsInviteShare}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerSpacer: {
    width: 36,
  },
  headerTitle: {
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.25,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    maxWidth: 360,
    width: '100%',
    alignSelf: 'center',
  },
  qrCard: {
    width: '100%',
    borderRadius: 26,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
    gap: 14,
  },
  identityMeta: {
    alignItems: 'center',
    gap: 2,
  },
  nameText: {
    ...fonts.semiBold,
    fontSize: 20,
  },
  churchText: {
    ...fonts.sansMedium,
    fontSize: 13.5,
  },
  qrPlate: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 20,
    borderCurve: 'continuous',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  subtitle: {
    ...fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    maxWidth: 260,
  },
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
  },
});
