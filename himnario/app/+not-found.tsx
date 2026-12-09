/**
 * Graceful deep-link fallback route (`+not-found.tsx`).
 * Catches unmatched Universal Links, QR paths, or stale shortcuts and returns
 * the user cleanly to the Home sanctuary screen.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import AppMenuIcon from '../components/AppMenuIcon';
import TactilePressable from '../components/TactilePressable';
import { haptic } from '../utils/haptics';

export default function NotFoundScreen() {
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const router = useRouter();

  const iconBg = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(110,22,25,0.08)';
  const ctaBg = isDarkMode ? '#FFFFFF' : theme.primary;
  const ctaInk = isDarkMode ? '#010101' : '#FFFFFF';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.background }]}>
      <View style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
          <AppMenuIcon
            ios="book.closed"
            android="menu-book"
            size={34}
            color={isDarkMode ? '#FFFFFF' : theme.primary}
          />
        </View>
        <Text style={[styles.title, { color: theme.onSurface }]}>
          {t.notFoundTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
          {t.notFoundSubtitle}
        </Text>
        <TactilePressable
          onPress={() => {
            haptic.tap();
            router.replace('/(tabs)/home');
          }}
          style={[styles.button, { backgroundColor: ctaBg }]}
          accessibilityLabel={t.notFoundGoHome}
        >
          <Text style={[styles.buttonText, { color: ctaInk }]}>
            {t.notFoundGoHome}
          </Text>
        </TactilePressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  title: {
    ...fonts.bold,
    fontSize: 22,
    textAlign: 'center',
  },
  subtitle: {
    ...fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 300,
    marginBottom: 8,
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 999,
    minHeight: 44,
    justifyContent: 'center',
  },
  buttonText: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
  },
});
