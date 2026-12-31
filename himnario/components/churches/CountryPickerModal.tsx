import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { fonts } from '../../theme/theme';
import {
  buildCountryPickerSections,
  searchCountries,
  type CountryCallingCode,
} from '../../data/countryCallingCodes';
import * as Haptics from '../../utils/haptics';
import AppMenuIcon from '../AppMenuIcon';
import GlassCloseButton from '../GlassCloseButton';

export interface CountryPickerModalProps {
  visible: boolean;
  /** 'dial' shows calling codes (+1, +57) for phone/WhatsApp; 'country' hides codes for address country. */
  mode?: 'dial' | 'country';
  /** Currently selected ISO code (e.g. 'US', 'CO'). */
  selectedIso?: string | null;
  /** Optional detected church country ISO to pin at the very top of Suggested. */
  preferredIso?: string | null;
  language: 'es' | 'en';
  title: string;
  searchPlaceholder: string;
  suggestedLabel: string;
  allLabel: string;
  emptyLabel: string;
  closeLabel: string;
  onSelect: (country: CountryCallingCode) => void;
  onClose: () => void;
}

interface PickerSection {
  key: string;
  title: string;
  data: CountryCallingCode[];
}

export default function CountryPickerModal({
  visible,
  mode = 'dial',
  selectedIso,
  preferredIso,
  language,
  title,
  searchPlaceholder,
  suggestedLabel,
  allLabel,
  emptyLabel,
  closeLabel,
  onSelect,
  onClose,
}: CountryPickerModalProps) {
  const { theme, isDarkMode } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const searchRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!visible) {
      setQuery('');
    }
  }, [visible]);

  const sections = useMemo<PickerSection[]>(() => {
    const trimmed = query.trim();
    if (trimmed) {
      const results = searchCountries(trimmed, language);
      return results.length > 0 ? [{ key: 'results', title: '', data: results }] : [];
    }
    const { suggested, all } = buildCountryPickerSections(language, preferredIso);
    return [
      { key: 'suggested', title: suggestedLabel, data: suggested },
      { key: 'all', title: allLabel, data: all },
    ];
  }, [allLabel, language, preferredIso, query, suggestedLabel]);

  const sheetBg = isDarkMode ? '#1C1B1A' : '#FAF5EE';
  const cardBg = isDarkMode ? '#262422' : '#FFFFFF';
  const searchBg = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(23,18,17,0.06)';
  const dividerColor = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(23,18,17,0.08)';
  const mutedText = isDarkMode ? 'rgba(253,249,242,0.56)' : theme.onSurfaceVariant;
  const isIOS = Platform.OS === 'ios';

  const handlePick = (item: CountryCallingCode) => {
    Keyboard.dismiss();
    Haptics.selectionAsync();
    onSelect(item);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={isIOS ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            backgroundColor: sheetBg,
            paddingTop: isIOS ? 12 : Math.max(insets.top, 12),
          },
        ]}
      >
        {isIOS && (
          <View
            style={[
              styles.grabber,
              {
                backgroundColor: isDarkMode
                  ? 'rgba(255,255,255,0.22)'
                  : 'rgba(23,18,17,0.18)',
              },
            ]}
          />
        )}

        {/* Calm Apple-style Sheet Header */}
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <Text
            numberOfLines={1}
            style={[
              styles.headerTitle,
              { color: theme.onSurface },
            ]}
          >
            {title}
          </Text>
          <GlassCloseButton
            onPress={() => {
              Keyboard.dismiss();
              onClose();
            }}
            accessibilityLabel={closeLabel}
            size={34}
          />
        </View>

        {/* Native iOS-style Search Field */}
        <View style={styles.searchWrap}>
          <View style={[styles.searchBox, { backgroundColor: searchBg }]}>
            <AppMenuIcon
              ios="magnifyingglass"
              android="search"
              size={15}
              color={mutedText}
            />
            <TextInput
              ref={searchRef}
              value={query}
              onChangeText={setQuery}
              placeholder={searchPlaceholder}
              placeholderTextColor={mutedText}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="never"
              style={[styles.searchInput, { color: theme.onSurface }]}
            />
            {query.length > 0 && (
              <Pressable
                onPress={() => setQuery('')}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={closeLabel}
              >
                <AppMenuIcon
                  ios="xmark.circle.fill"
                  android="cancel"
                  size={16}
                  color={mutedText}
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* Inset-Grouped Country List */}
        <SectionList
          sections={sections}
          keyExtractor={(item, idx) => `${item.iso}-${idx}`}
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={isIOS ? 'interactive' : 'on-drag'}
          initialNumToRender={24}
          maxToRenderPerBatch={24}
          windowSize={9}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 4,
            paddingBottom: Math.max(insets.bottom, 24) + 12,
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyText, { color: mutedText }]}>
                {emptyLabel}
              </Text>
            </View>
          }
          renderSectionHeader={({ section }) =>
            section.title ? (
              <Text style={[styles.sectionEyebrow, { color: mutedText }]}>
                {section.title}
              </Text>
            ) : null
          }
          renderItem={({ item, index, section }) => {
            const isFirst = index === 0;
            const isLast = index === section.data.length - 1;
            const isSelected =
              Boolean(selectedIso) &&
              item.iso.toUpperCase() === selectedIso?.toUpperCase();
            const label = language === 'en' ? item.en : item.es;

            return (
              <Pressable
                onPress={() => handlePick(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={
                  mode === 'dial' ? `${label} +${item.dial}` : label
                }
                style={({ pressed }) => [
                  styles.row,
                  {
                    backgroundColor: pressed
                      ? isDarkMode
                        ? 'rgba(255,255,255,0.09)'
                        : 'rgba(23,18,17,0.05)'
                      : cardBg,
                    borderTopLeftRadius: isFirst ? 14 : 0,
                    borderTopRightRadius: isFirst ? 14 : 0,
                    borderBottomLeftRadius: isLast ? 14 : 0,
                    borderBottomRightRadius: isLast ? 14 : 0,
                    borderColor: dividerColor,
                    borderTopWidth: isFirst ? StyleSheet.hairlineWidth : 0,
                    borderBottomWidth: isLast ? StyleSheet.hairlineWidth : 0,
                    borderLeftWidth: StyleSheet.hairlineWidth,
                    borderRightWidth: StyleSheet.hairlineWidth,
                    marginBottom: isLast ? 14 : 0,
                  },
                ]}
              >
                <Text style={styles.flag}>{item.flag}</Text>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.countryName,
                    { color: theme.onSurface },
                    isSelected && fonts.sansSemiBold,
                  ]}
                >
                  {label}
                </Text>

                {mode === 'dial' && (
                  <Text
                    style={[
                      styles.dialCode,
                      {
                        color: isSelected ? theme.primary : mutedText,
                      },
                    ]}
                  >
                    +{item.dial}
                  </Text>
                )}

                <View style={styles.checkSlot}>
                  {isSelected && (
                    <AppMenuIcon
                      ios="checkmark"
                      android="check"
                      size={14}
                      weight="semibold"
                      color={theme.primary}
                    />
                  )}
                </View>

                {!isLast && (
                  <View
                    pointerEvents="none"
                    style={[styles.rowDivider, { backgroundColor: dividerColor }]}
                  />
                )}
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  grabber: {
    width: 36,
    height: 4.5,
    borderRadius: 999,
    alignSelf: 'center',
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerSpacer: {
    width: 34,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    ...fonts.sansSemiBold,
    fontSize: 17,
    letterSpacing: -0.2,
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    ...fonts.sansRegular,
    fontSize: 15.5,
    paddingVertical: 0,
    includeFontPadding: false,
  },
  sectionEyebrow: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    letterSpacing: 0.7,
    marginTop: 6,
    marginBottom: 6,
    marginLeft: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 11,
    position: 'relative',
  },
  flag: {
    fontSize: 20,
    width: 28,
    textAlign: 'center',
    marginRight: 10,
  },
  countryName: {
    flex: 1,
    ...fonts.sansRegular,
    fontSize: 15.5,
    marginRight: 8,
  },
  dialCode: {
    ...fonts.sansMedium,
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
    marginRight: 8,
  },
  checkSlot: {
    width: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowDivider: {
    position: 'absolute',
    left: 52,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  emptyWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    ...fonts.sansRegular,
    fontSize: 14.5,
  },
});
