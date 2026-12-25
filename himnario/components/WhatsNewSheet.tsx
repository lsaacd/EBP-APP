/**
 * WhatsNewSheet — Minimalist native What's New sheet modeled after Oyelo & Apple apps.
 *
 * Pure black/white canvas, centered EBP crest, crisp headline + quiet version line,
 * bare accent SF Symbols (no gradient boxes or badges), and a full-width capsule CTA.
 */
import React from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import { WHATS_NEW_ITEMS, WHATS_NEW_VERSION } from '../data/whatsNewCatalog';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from './AppMenuIcon';

const EBP_CREST = require('../assets/images/EBP-LOGO1.png');

export interface WhatsNewSheetProps {
  visible: boolean;
  onClose: () => void;
}

export default function WhatsNewSheet({ visible, onClose }: WhatsNewSheetProps) {
  const { isDarkMode } = useTheme();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const es = language !== 'en';

  const handleDismiss = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onClose();
  };

  if (!visible) return null;

  const sheetBg = isDarkMode ? '#000000' : '#FFFFFF';
  const titleColor = isDarkMode ? '#FFFFFF' : '#111111';
  const secondaryColor = isDarkMode ? '#8E8E93' : '#636366';
  const iconAccent = isDarkMode ? '#E3A857' : '#6E1619';
  const ctaBg = isDarkMode ? '#FFFFFF' : '#6E1619';
  const ctaInk = isDarkMode ? '#000000' : '#FFFFFF';
  const grabberColor = isDarkMode ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.18)';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={handleDismiss}
    >
      <View style={[styles.root, { backgroundColor: sheetBg }]}>
        {Platform.OS === 'ios' ? (
          <View style={styles.grabberRow}>
            <View style={[styles.grabber, { backgroundColor: grabberColor }]} />
          </View>
        ) : null}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            Platform.OS !== 'ios' ? { paddingTop: Math.max(insets.top, 28) + 20 } : null,
          ]}
        >
          <View style={styles.headerBlock}>
            <Image
              source={EBP_CREST}
              style={styles.crest}
              resizeMode="contain"
            />
            <Text style={[styles.title, { color: titleColor }]}>
              {t.whatsNewTitle}
            </Text>
            <Text style={[styles.versionLine, { color: secondaryColor }]}>
              {es ? `Versión ${WHATS_NEW_VERSION}` : `Version ${WHATS_NEW_VERSION}`}
            </Text>
          </View>

          <View style={styles.list}>
            {WHATS_NEW_ITEMS.map((item) => (
              <View key={item.id} style={styles.row}>
                <View style={styles.iconCol}>
                  <AppMenuIcon
                    ios={item.iosIcon}
                    android={item.androidIcon}
                    size={24}
                    color={iconAccent}
                  />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={[styles.rowTitle, { color: titleColor }]}>
                    {es ? item.titleEs : item.titleEn}
                  </Text>
                  <Text style={[styles.rowBody, { color: secondaryColor }]}>
                    {es ? item.bodyEs : item.bodyEn}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: sheetBg,
              paddingBottom: Math.max(insets.bottom, 20) + 10,
            },
          ]}
        >
          <Pressable
            onPress={handleDismiss}
            accessibilityRole="button"
            accessibilityLabel={t.whatsNewContinue}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: ctaBg, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={[styles.ctaText, { color: ctaInk }]}>
              {t.whatsNewContinue}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  grabberRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 99,
  },
  scrollContent: {
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 28,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 40,
  },
  crest: {
    width: 74,
    height: 74,
    marginBottom: 20,
  },
  title: {
    ...fonts.sansBold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  versionLine: {
    ...fonts.sansRegular,
    fontSize: 16,
    lineHeight: 22,
    marginTop: 6,
    textAlign: 'center',
  },
  list: {
    gap: 26,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  iconCol: {
    width: 32,
    paddingTop: 2,
    alignItems: 'center',
    flexShrink: 0,
  },
  rowCopy: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    ...fonts.sansSemiBold,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  rowBody: {
    ...fonts.sansRegular,
    fontSize: 15,
    lineHeight: 21,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  cta: {
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    ...fonts.sansSemiBold,
    fontSize: 16,
    letterSpacing: -0.1,
  },
});
