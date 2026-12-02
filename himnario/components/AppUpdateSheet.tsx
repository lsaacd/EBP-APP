/**
 * AppUpdateSheet — Server-driven App Store update prompt modeled directly after
 * `WhatsNewSheet.tsx` for seamless native iOS 26 Liquid Glass & Sacred Ink parity.
 *
 * - On iOS 26+: Renders via native SwiftUI `<BottomSheet>` with `.large` detent,
 *   editorial serif bold title, cross-free SF Symbol highlight rows, prominent
 *   Sacred Ink capsule CTA ("Actualizar en App Store"), and a quiet "Más tarde"
 *   dismissal action in `soft` mode.
 * - On pre-SwiftUI iOS: Renders a clean elevated native `pageSheet` Modal using
 *   the same Sacred Ink palette and system font tokens.
 */
import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  View,
} from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { ComponentProps } from 'react';
import type { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import { getExpoSwiftUI } from '../utils/expoSwiftUI';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from './AppMenuIcon';
import {
  normalizeHighlights,
  openAppStoreUpdate,
  type UpdateEvaluation,
} from '../utils/appVersionCheck';

export interface AppUpdateSheetProps {
  visible: boolean;
  evaluation: UpdateEvaluation | null;
  onDismiss: () => void;
}

export default function AppUpdateSheet({
  visible,
  evaluation,
  onDismiss,
}: AppUpdateSheetProps) {
  const { theme, isDarkMode } = useTheme();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const swiftUI = getExpoSwiftUI();

  const isForced = evaluation?.action === 'force';
  const langCopy =
    language === 'en'
      ? evaluation?.copy?.en ?? evaluation?.copy?.es ?? null
      : evaluation?.copy?.es ?? evaluation?.copy?.en ?? null;

  const versionLabel = evaluation?.latestVersion ?? '2.0.0';
  const eyebrow =
    langCopy?.eyebrow?.trim() || `${t.updateAvailableEyebrow} · v${versionLabel}`;
  const title = langCopy?.title?.trim() || t.updateAvailableTitle;
  const subtitle = langCopy?.subtitle?.trim() || t.updateAvailableSubtitle;
  const highlights = normalizeHighlights(langCopy?.highlights);
  const ctaLabel = langCopy?.cta?.trim() || t.updateNowCta;
  const laterLabel = langCopy?.later?.trim() || t.updateLaterAction;

  const handleUpdatePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (evaluation) {
      void openAppStoreUpdate(evaluation.storeUrl, evaluation.fallbackUrl);
    }
  };

  const handleDismiss = () => {
    if (isForced) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onDismiss();
  };

  const isPresented = Boolean(visible && evaluation);

  if (Platform.OS === 'ios' && swiftUI) {
    const {
      BottomSheet,
      Button,
      Group,
      Host,
      HStack,
      Image: SwiftUIImage,
      RoundedRectangle,
      ScrollView: SwiftUIScrollView,
      Spacer,
      Text,
      VStack,
      ZStack,
    } = swiftUI.ui;

    const {
      buttonBorderShape,
      buttonStyle,
      controlSize,
      font,
      foregroundStyle,
      frame,
      padding,
      preferredColorScheme,
      presentationDetents,
      presentationDragIndicator,
      scrollEdgeEffectStyle,
      tint,
    } = swiftUI.modifiers;

    const maybeInteractiveDismissDisabled = (
      swiftUI.modifiers as Record<string, unknown>
    ).interactiveDismissDisabled;

    const scheme = isDarkMode ? 'dark' : 'light';
    const accent = isDarkMode ? '#FDF9F2' : '#6E1619';
    const prominentFill = isDarkMode ? '#FDF9F2' : '#6E1619';
    const prominentInk = isDarkMode ? '#010101' : '#FFFFFF';
    const iconWell = isDarkMode ? '#242428' : '#F2EAE4';
    const primaryStyle = { type: 'hierarchical' as const, style: 'primary' as const };
    const secondaryStyle = { type: 'hierarchical' as const, style: 'secondary' as const };

    const groupModifiers = [
      presentationDetents(['large']),
      presentationDragIndicator(isForced ? 'hidden' : 'visible'),
      preferredColorScheme(scheme),
      ...(isForced && typeof maybeInteractiveDismissDisabled === 'function'
        ? [(maybeInteractiveDismissDisabled as (disabled: boolean) => any)(true)]
        : []),
    ];

    return (
      <Host
        style={{ position: 'absolute', width: 0, height: 0 }}
        colorScheme={scheme}
        seedColor={accent}
      >
        <BottomSheet
          isPresented={isPresented}
          onIsPresentedChange={(next) => {
            if (!next && !isForced) onDismiss();
          }}
          onDismiss={() => {
            if (!isForced) onDismiss();
          }}
        >
          <Group modifiers={groupModifiers}>
            <VStack spacing={0} modifiers={[tint(accent)]}>
              <SwiftUIScrollView modifiers={[scrollEdgeEffectStyle('soft', 'all')]}>
                <VStack
                  alignment="leading"
                  spacing={22}
                  modifiers={[padding({ horizontal: 26, top: 34, bottom: 20 })]}
                >
                  <VStack alignment="leading" spacing={8}>
                    <Text
                      modifiers={[
                        font({ textStyle: 'footnote', weight: 'semibold' }),
                        foregroundStyle({ type: 'color', color: accent }),
                      ]}
                    >
                      {eyebrow}
                    </Text>
                    <Text
                      modifiers={[
                        font({ design: 'serif', size: 32, weight: 'bold' }),
                        foregroundStyle(primaryStyle),
                      ]}
                    >
                      {title}
                    </Text>
                    {subtitle ? (
                      <Text
                        modifiers={[
                          font({ textStyle: 'subheadline' }),
                          foregroundStyle(secondaryStyle),
                        ]}
                      >
                        {subtitle}
                      </Text>
                    ) : null}
                  </VStack>

                  {highlights.map((item) => (
                    <HStack key={item.id} alignment="top" spacing={16}>
                      <ZStack alignment="center">
                        <RoundedRectangle
                          cornerRadius={14}
                          modifiers={[
                            foregroundStyle({ type: 'color', color: iconWell }),
                            frame({ width: 48, height: 48 }),
                          ]}
                        />
                        <SwiftUIImage
                          systemName={item.iosIcon as SFSymbol}
                          size={22}
                          modifiers={[foregroundStyle({ type: 'color', color: accent })]}
                        />
                      </ZStack>
                      <VStack alignment="leading" spacing={4}>
                        <Text
                          modifiers={[
                            font({ textStyle: 'headline', weight: 'semibold' }),
                            foregroundStyle(primaryStyle),
                          ]}
                        >
                          {item.title}
                        </Text>
                        {item.body ? (
                          <Text
                            modifiers={[
                              font({ textStyle: 'subheadline' }),
                              foregroundStyle(secondaryStyle),
                            ]}
                          >
                            {item.body}
                          </Text>
                        ) : null}
                      </VStack>
                    </HStack>
                  ))}
                </VStack>
              </SwiftUIScrollView>

              <VStack
                spacing={10}
                modifiers={[padding({ horizontal: 24, top: 12, bottom: 18 })]}
              >
                <Button
                  onPress={handleUpdatePress}
                  modifiers={[
                    buttonStyle('borderedProminent'),
                    buttonBorderShape('capsule'),
                    controlSize('large'),
                    tint(prominentFill),
                  ]}
                >
                  <HStack alignment="center" spacing={8}>
                    <Spacer />
                    <Text
                      modifiers={[
                        font({ textStyle: 'body', weight: 'semibold' }),
                        foregroundStyle({ type: 'color', color: prominentInk }),
                      ]}
                    >
                      {ctaLabel}
                    </Text>
                    <SwiftUIImage
                      systemName="arrow.up.right"
                      size={14}
                      modifiers={[foregroundStyle({ type: 'color', color: prominentInk })]}
                    />
                    <Spacer />
                  </HStack>
                </Button>

                {!isForced ? (
                  <Button onPress={handleDismiss} modifiers={[buttonStyle('plain')]}>
                    <HStack
                      alignment="center"
                      modifiers={[padding({ vertical: 6 })]}
                    >
                      <Spacer />
                      <Text
                        modifiers={[
                          font({ textStyle: 'subheadline', weight: 'medium' }),
                          foregroundStyle(secondaryStyle),
                        ]}
                      >
                        {laterLabel}
                      </Text>
                      <Spacer />
                    </HStack>
                  </Button>
                ) : null}
              </VStack>
            </VStack>
          </Group>
        </BottomSheet>
      </Host>
    );
  }

  if (!isPresented) return null;

  return (
    <Modal
      visible={isPresented}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleDismiss}
    >
      <View
        style={[
          styles.fallbackRoot,
          {
            backgroundColor: theme.background,
            paddingTop: Math.max(insets.top, 20),
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.fallbackScroll}
          showsVerticalScrollIndicator={false}
        >
          <RNText style={[styles.eyebrow, { color: theme.primary }]}>{eyebrow}</RNText>
          <RNText style={[styles.title, { color: theme.onSurface }]}>{title}</RNText>
          {subtitle ? (
            <RNText style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
              {subtitle}
            </RNText>
          ) : null}

          {highlights.length > 0 ? (
            <View style={styles.list}>
              {highlights.map((item) => (
                <View key={item.id} style={styles.row}>
                  <View
                    style={[
                      styles.iconBox,
                      {
                        backgroundColor: isDarkMode
                          ? 'rgba(255,255,255,0.08)'
                          : theme.primary + '14',
                      },
                    ]}
                  >
                    <AppMenuIcon
                      ios={item.iosIcon as SFSymbol}
                      android={item.androidIcon as ComponentProps<typeof MaterialIcons>['name']}
                      size={22}
                      color={theme.primary}
                    />
                  </View>
                  <View style={styles.rowCopy}>
                    <RNText style={[styles.rowTitle, { color: theme.onSurface }]}>
                      {item.title}
                    </RNText>
                    {item.body ? (
                      <RNText style={[styles.rowBody, { color: theme.onSurfaceVariant }]}>
                        {item.body}
                      </RNText>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={handleUpdatePress}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <RNText style={[styles.ctaText, { color: theme.onPrimary }]}>{ctaLabel}</RNText>
          </Pressable>

          {!isForced ? (
            <Pressable
              onPress={handleDismiss}
              style={({ pressed }) => [
                styles.laterBtn,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <RNText style={[styles.laterText, { color: theme.onSurfaceVariant }]}>
                {laterLabel}
              </RNText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fallbackRoot: {
    flex: 1,
  },
  fallbackScroll: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  eyebrow: {
    ...fonts.sansBold,
    fontSize: 12,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    ...fonts.bold,
    fontSize: 30,
    lineHeight: 36,
    marginBottom: 10,
  },
  subtitle: {
    ...fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
  },
  list: {
    gap: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowCopy: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    ...fonts.sansBold,
    fontSize: 16,
  },
  rowBody: {
    ...fonts.sansRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 8,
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
    ...fonts.sansBold,
    fontSize: 16,
  },
  laterBtn: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterText: {
    ...fonts.sansMedium,
    fontSize: 15,
  },
});
