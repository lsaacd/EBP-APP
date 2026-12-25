/**
 * WhatsNewSheet — One-time release highlights sheet shown once per minor/major update.
 *
 * Features a full-bleed warm sunset Templo Mayor architectural header that fades
 * cleanly into the sheet canvas, followed by 4 concise highlights paired with
 * bespoke cross-free editorial SVG tiles (`WhatsNewArtwork.tsx`).
 */
import React from 'react';
import {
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
import TemploMayorArtwork from './TemploMayorArtwork';
import WhatsNewArtwork from './WhatsNewArtwork';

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

  const sheetBg = isDarkMode ? '#110D0E' : '#FAF6F0';
  const titleColor = isDarkMode ? '#FAF4EB' : '#1E1514';
  const bodyColor = isDarkMode ? 'rgba(244, 232, 218, 0.68)' : 'rgba(68, 52, 49, 0.78)';
  const versionPillBg = isDarkMode ? 'rgba(240, 196, 124, 0.14)' : 'rgba(110, 22, 25, 0.09)';
  const versionPillInk = isDarkMode ? '#F0C47C' : '#6E1619';
  const ctaBg = isDarkMode ? '#FAF4EB' : '#6E1619';
  const ctaInk = isDarkMode ? '#110D0E' : '#FFFFFF';
  const grabberColor = isDarkMode ? 'rgba(255,255,255,0.34)' : 'rgba(42,24,24,0.22)';
  const footerBorder = isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(110,22,25,0.07)';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={handleDismiss}
    >
      <View style={[styles.root, { backgroundColor: sheetBg }]}>
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Edge-to-edge warm sunset Templo Mayor architectural hero */}
          <View style={styles.heroWrap}>
            <TemploMayorArtwork
              isDarkMode={isDarkMode}
              width="100%"
              height={196}
              fadeToColor={sheetBg}
            />
            <View
              pointerEvents="none"
              style={[styles.grabber, { backgroundColor: grabberColor }]}
            />
          </View>

          <View style={styles.bodyContainer}>
            {/* Understated version pill + New York editorial serif title */}
            <View style={styles.headerBlock}>
              <View style={[styles.versionPill, { backgroundColor: versionPillBg }]}>
                <Text style={[styles.versionText, { color: versionPillInk }]}>
                  {`${t.whatsNewVersionPrefix} ${WHATS_NEW_VERSION}`}
                </Text>
              </View>
              <Text style={[styles.title, { color: titleColor }]}>
                {t.whatsNewTitle}
              </Text>
            </View>

            {/* 4 concise editorial feature rows with custom cross-free SVGs */}
            <View style={styles.list}>
              {WHATS_NEW_ITEMS.map((item) => (
                <View key={item.id} style={styles.row}>
                  <View style={styles.artTile}>
                    <WhatsNewArtwork
                      artwork={item.artwork}
                      isDarkMode={isDarkMode}
                      size={52}
                    />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text style={[styles.rowTitle, { color: titleColor }]}>
                      {es ? item.titleEs : item.titleEn}
                    </Text>
                    <Text style={[styles.rowBody, { color: bodyColor }]}>
                      {es ? item.bodyEs : item.bodyEn}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>

        {/* Clean pinned Sacred Ink capsule CTA */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: sheetBg,
              borderTopColor: footerBorder,
              paddingBottom: Math.max(insets.bottom, 18) + 8,
            },
          ]}
        >
          <Pressable
            onPress={handleDismiss}
            accessibilityRole="button"
            accessibilityLabel={t.whatsNewContinue}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: ctaBg, opacity: pressed ? 0.86 : 1 },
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
  scrollContent: {
    paddingBottom: 24,
  },
  heroWrap: {
    width: '100%',
    height: 196,
    overflow: 'hidden',
  },
  grabber: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    width: 38,
    height: 5,
    borderRadius: 99,
  },
  bodyContainer: {
    paddingHorizontal: 26,
    marginTop: -6,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 28,
    gap: 10,
  },
  versionPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 99,
  },
  versionText: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  title: {
    ...fonts.bold,
    fontSize: 31,
    lineHeight: 37,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  list: {
    gap: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  artTile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    overflow: 'hidden',
    flexShrink: 0,
  },
  rowCopy: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    ...fonts.sansSemiBold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  rowBody: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 19,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    maxWidth: 560,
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
