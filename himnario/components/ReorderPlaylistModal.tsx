/**
 * ReorderPlaylistModal — Native iOS 26 drag-to-reorder sheet (SwiftUI List.ForEach `onMove`
 * with `editMode: 'active'`) plus tactile Android Up/Down fallback.
 */
import React, { useEffect, useState } from 'react';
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
import * as Haptics from '../utils/haptics';
import { getExpoSwiftUI } from '../utils/expoSwiftUI';
import AppMenuIcon from './AppMenuIcon';
import GlassCloseButton from './GlassCloseButton';

const IS_IOS = Platform.OS === 'ios';

export interface ReorderHymnItem {
  id: string;
  number: string | number;
  title: string;
}

export function reorderByMove<T>(
  items: T[],
  sourceIndices: number[],
  destination: number,
): T[] {
  if (!Array.isArray(sourceIndices) || sourceIndices.length === 0) return items;
  const sorted = Array.from(new Set(sourceIndices))
    .filter((i) => i >= 0 && i < items.length)
    .sort((a, b) => a - b);
  if (sorted.length === 0) return items;
  const movingSet = new Set(sorted);
  const moving = sorted.map((i) => items[i]);
  const remaining = items.filter((_, i) => !movingSet.has(i));
  const removedBefore = sorted.filter((i) => i < destination).length;
  const insertAt = Math.max(
    0,
    Math.min(remaining.length, destination - removedBefore),
  );
  return [...remaining.slice(0, insertAt), ...moving, ...remaining.slice(insertAt)];
}

export default function ReorderPlaylistModal({
  visible,
  items,
  playlistName,
  onClose,
  onSave,
}: {
  visible: boolean;
  items: ReorderHymnItem[];
  playlistName: string;
  onClose: () => void;
  onSave: (nextIds: string[]) => void;
}) {
  const insets = useSafeAreaInsets();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const [draft, setDraft] = useState<ReorderHymnItem[]>(items);

  useEffect(() => {
    if (visible) {
      setDraft(items);
    }
  }, [visible, items]);

  const swiftUI = IS_IOS ? getExpoSwiftUI() : null;
  const canUseSwiftUIList = Boolean(swiftUI?.ui.List && swiftUI?.ui.List.ForEach);

  const canvasBg = isDarkMode ? '#000000' : IS_IOS ? '#F2F2F7' : '#FCF9F2';
  const cardBg = isDarkMode ? '#1C1C1E' : '#FFFFFF';
  const ink = isDarkMode ? '#FDF9F2' : '#1A1614';
  const muted = isDarkMode ? 'rgba(235,235,245,0.58)' : '#6C645E';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(26,22,20,0.09)';
  const pillBg = isDarkMode ? '#FDF9F2' : theme.primary;
  const pillInk = isDarkMode ? '#0D0D0F' : '#FFFFFF';

  const moveStep = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= draft.length) return;
    Haptics.selectionAsync().catch(() => {});
    setDraft((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleSave = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSave(draft.map((it) => it.id));
    onClose();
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
            paddingTop: IS_IOS ? 14 : Math.max(insets.top, 14),
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: hairline }]}>
          <GlassCloseButton onPress={onClose} accessibilityLabel={t.close} />
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: ink }]} numberOfLines={1}>
              {t.playlistReorderTitle}
            </Text>
            <Text style={[styles.headerSub, { color: muted }]} numberOfLines={1}>
              {playlistName}
            </Text>
          </View>
          <Pressable
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel={t.playlistSaveAction}
            style={({ pressed }) => [
              styles.savePill,
              { backgroundColor: pillBg },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Text style={[styles.savePillText, { color: pillInk }]}>
              {t.playlistSaveAction}
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.hint, { color: muted }]}>
          {t.playlistReorderHint}
        </Text>

        {canUseSwiftUIList && swiftUI ? (() => {
          const { Host, HStack, List, Spacer, Text: SwiftText } = swiftUI.ui;
          const { deleteDisabled, environment, font, foregroundStyle, frame, lineLimit } =
            swiftUI.modifiers;
          return (
            <Host
              style={styles.flex1}
              colorScheme={isDarkMode ? 'dark' : 'light'}
              seedColor={theme.primary}
            >
              <List
                modifiers={[
                  environment('editMode', 'active'),
                ]}
              >
                <List.ForEach
                  data={draft}
                  keyExtractor={(item) => item.id}
                  onMove={(sourceIndices, destination) => {
                    Haptics.selectionAsync().catch(() => {});
                    setDraft((prev) => reorderByMove(prev, sourceIndices, destination));
                  }}
                >
                  {({ item }) => (
                    <HStack
                      key={item.id}
                      alignment="center"
                      spacing={12}
                      modifiers={[deleteDisabled(true)]}
                    >
                      <SwiftText
                        modifiers={[
                          font({ size: 14, weight: 'semibold' }),
                          foregroundStyle({ type: 'color', color: muted }),
                          frame({ width: 34, alignment: 'leading' }),
                        ]}
                      >
                        {String(item.number)}
                      </SwiftText>
                      <SwiftText
                        modifiers={[
                          font({ size: 16, weight: 'medium' }),
                          foregroundStyle({ type: 'color', color: ink }),
                          lineLimit(1),
                        ]}
                      >
                        {item.title}
                      </SwiftText>
                      <Spacer />
                    </HStack>
                  )}
                </List.ForEach>
              </List>
            </Host>
          );
        })() : (
          <ScrollView
            style={styles.flex1}
            contentContainerStyle={styles.androidList}
          >
            <View style={[styles.androidCard, { backgroundColor: cardBg }]}>
              {draft.map((item, idx) => (
                <View
                  key={item.id}
                  style={[
                    styles.androidRow,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: hairline,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.androidNum,
                      { color: muted, fontVariant: ['tabular-nums'] },
                    ]}
                  >
                    {item.number}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.androidTitle, { color: ink }]}
                  >
                    {item.title}
                  </Text>
                  <Pressable
                    disabled={idx === 0}
                    onPress={() => moveStep(idx, -1)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title} up`}
                    hitSlop={6}
                    style={({ pressed }) => [
                      styles.stepBtn,
                      idx === 0 && { opacity: 0.25 },
                      pressed && idx > 0 && { opacity: 0.6 },
                    ]}
                  >
                    <AppMenuIcon
                      ios="chevron.up"
                      android="arrow-upward"
                      size={16}
                      color={ink}
                      weight="semibold"
                    />
                  </Pressable>
                  <Pressable
                    disabled={idx === draft.length - 1}
                    onPress={() => moveStep(idx, 1)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.title} down`}
                    hitSlop={6}
                    style={({ pressed }) => [
                      styles.stepBtn,
                      idx === draft.length - 1 && { opacity: 0.25 },
                      pressed && idx < draft.length - 1 && { opacity: 0.6 },
                    ]}
                  >
                    <AppMenuIcon
                      ios="chevron.down"
                      android="arrow-downward"
                      size={16}
                      color={ink}
                      weight="semibold"
                    />
                  </Pressable>
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex1: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    ...fonts.sansBold,
    fontSize: 17,
    letterSpacing: -0.25,
  },
  headerSub: {
    ...fonts.sansRegular,
    fontSize: 12.5,
  },
  savePill: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savePillText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
  },
  hint: {
    ...fonts.sansRegular,
    fontSize: 13,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 6,
  },
  androidList: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  androidCard: {
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  androidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    minHeight: 54,
    gap: 10,
  },
  androidNum: {
    ...fonts.sansMedium,
    fontSize: 14,
    width: 34,
  },
  androidTitle: {
    flex: 1,
    ...fonts.sansMedium,
    fontSize: 15.5,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
