import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeContext';
import { fonts } from '../../theme/theme';
import {
  formatNationalPhone,
  parseStoredPhone,
  type CountryCallingCode,
} from '../../data/countryCallingCodes';
import * as Haptics from '../../utils/haptics';
import AppMenuIcon from '../AppMenuIcon';

const ERROR_COLOR = '#D64545';

type TextInputHandle = React.ComponentRef<typeof TextInput>;

export interface PhoneContactFieldProps {
  /** Small top label matching AnimatedField grouped (e.g. 'Teléfono', 'WhatsApp'). */
  label: string;
  /** Active country calling code entry (e.g. US +1, CO +57, MX +52). */
  country: CountryCallingCode;
  /** National digits only (e.g. '3005550140' or '2095550140'). Empty when field is blank. */
  nationalDigits: string;
  /** Called whenever the user edits, pastes, autofills, or clears the number. */
  onChangePhone: (nextCountry: CountryCallingCode, nextNationalDigits: string) => void;
  /** Called when the user taps the inline flag + dial code selector. */
  onPressCountry: () => void;
  /** Optional inline validation error text (shown calmly below the number when non-empty). */
  errorText?: string | null;
  /** Optional iOS InputAccessoryView nativeID for the Next / Done keyboard toolbar. */
  inputAccessoryViewID?: string;
  /** Accessibility label for the country selector button. */
  countryPickerA11yLabel: string;
  /** Accessibility label for the clear button. */
  clearA11yLabel: string;
  editable?: boolean;
  isLast?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
}

/**
 * Calm, zero-AI iOS inset-grouped international phone input matching `AnimatedField grouped` 1:1.
 *
 * - Inline borderless country dial button (`🇺🇸 +1 ⌄`) + vertical hairline + formatted national input.
 * - Live country-aware formatting (`(209) 555-0140`, `300 555 0140`, `55 1234 5678`) that never traps Backspace.
 * - Smart paste & iOS QuickType autofill: pasting `+57 310 555 0140` auto-switches to Colombia `+57`;
 *   autofilling `(408) 375-0157` keeps the active country (`+1`) cleanly.
 */
export const PhoneContactField = forwardRef<TextInputHandle, PhoneContactFieldProps>(
  function PhoneContactField(
    {
      label,
      country,
      nationalDigits,
      onChangePhone,
      onPressCountry,
      errorText,
      inputAccessoryViewID,
      countryPickerA11yLabel,
      clearA11yLabel,
      editable = true,
      isLast = false,
      onFocus,
      onBlur,
    },
    forwardedRef,
  ) {
    const { theme, isDarkMode } = useTheme();
    const innerRef = useRef<TextInputHandle>(null);
    const [focused, setFocused] = useState(false);

    useImperativeHandle(forwardedRef, () => innerRef.current as TextInputHandle);

    const hasError = Boolean(errorText);
    const focusProgress = useSharedValue(0);

    useEffect(() => {
      focusProgress.value = withTiming(focused ? 1 : 0, { duration: 180 });
    }, [focused, focusProgress]);

    const groupedFocusWash = isDarkMode ? theme.primary + '1C' : theme.primary + '0B';
    const dividerColor = isDarkMode ? 'rgba(255,255,255,0.10)' : theme.outlineVariant + '48';
    const mutedLabel = isDarkMode ? 'rgba(253,249,242,0.62)' : theme.onSurfaceVariant;
    const chevronColor = isDarkMode ? 'rgba(253,249,242,0.44)' : theme.onSurfaceVariant + 'AA';

    const groupedRowStyle = useAnimatedStyle(() => ({
      backgroundColor: interpolateColor(
        focusProgress.value,
        [0, 1],
        ['rgba(0,0,0,0)', groupedFocusWash],
      ),
    }));

    const accentBarStyle = useAnimatedStyle(() => ({
      opacity: hasError ? 1 : focusProgress.value,
      transform: [{ scaleY: hasError ? 1 : interpolate(focusProgress.value, [0, 1], [0.35, 1]) }],
    }));

    const formattedDisplay = formatNationalPhone(nationalDigits, country);

    const handleChangeText = (rawText: string) => {
      const trimmed = rawText.trim();

      // 1. International paste/autofill (e.g. "+57 310 555 0140" or "0057 310...")
      if (
        trimmed.startsWith('+') ||
        (trimmed.startsWith('00') && trimmed.replace(/\D/g, '').length >= 9)
      ) {
        const parsed = parseStoredPhone(trimmed, country);
        onChangePhone(parsed.country, parsed.nationalDigits);
        return;
      }

      // 2. Backspace-friendly deletion: if the user deleted a formatting punctuation char
      // (e.g. ')' or '-' or space) so rawText got shorter without digit count decreasing,
      // remove the trailing digit so Backspace never feels stuck.
      let nextDigits = rawText.replace(/\D/g, '');
      if (
        rawText.length < formattedDisplay.length &&
        nextDigits === nationalDigits &&
        nextDigits.length > 0
      ) {
        nextDigits = nextDigits.slice(0, -1);
      }

      // 3. Handle 11-digit NANP paste starting with '1' (e.g. "1 (408) 375-0157")
      if (country.dial === '1' && nextDigits.length === 11 && nextDigits.startsWith('1')) {
        const parsed = parseStoredPhone(nextDigits, country);
        onChangePhone(parsed.country, parsed.nationalDigits);
        return;
      }

      onChangePhone(country, nextDigits.slice(0, 15));
    };

    return (
      <Animated.View style={[styles.wrapper, groupedRowStyle]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.accentBar,
            { backgroundColor: hasError ? ERROR_COLOR : theme.primary },
            accentBarStyle,
          ]}
        />

        <Pressable
          accessible={false}
          onPress={() => {
            if (editable !== false) {
              innerRef.current?.focus();
            }
          }}
          style={styles.content}
        >
          {/* Crisp top field label aligned with AnimatedField grouped */}
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                color: hasError
                  ? ERROR_COLOR
                  : focused
                    ? theme.primary
                    : mutedLabel,
              },
            ]}
          >
            {label}
          </Text>

          {/* Inline Dial Code Picker + Hairline + Formatted National Number */}
          <View style={styles.inputRow}>
            <Pressable
              disabled={!editable}
              onPress={() => {
                Haptics.selectionAsync();
                onPressCountry();
              }}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`${countryPickerA11yLabel}: +${country.dial}`}
              style={({ pressed }) => [
                styles.countryBtn,
                !editable && styles.disabled,
                pressed && { opacity: 0.58 },
              ]}
            >
              <Text style={styles.flag}>{country.flag}</Text>
              <Text style={[styles.dialText, { color: theme.onSurface }]}>
                +{country.dial}
              </Text>
              <AppMenuIcon
                ios="chevron.up.chevron.down"
                android="unfold-more"
                size={10.5}
                weight="semibold"
                color={chevronColor}
              />
            </Pressable>

            <View
              style={[styles.verticalDivider, { backgroundColor: dividerColor }]}
            />

            <TextInput
              ref={innerRef}
              value={formattedDisplay}
              onChangeText={handleChangeText}
              placeholder={country.example}
              placeholderTextColor={theme.onSurfaceVariant + '68'}
              editable={editable}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              maxLength={24}
              inputAccessoryViewID={
                Platform.OS === 'ios' ? inputAccessoryViewID : undefined
              }
              accessibilityLabel={`${label} (+${country.dial})`}
              onFocus={() => {
                setFocused(true);
                if (editable) Haptics.selectionAsync();
                onFocus?.();
              }}
              onBlur={() => {
                setFocused(false);
                onBlur?.();
              }}
              style={[
                styles.input,
                { color: theme.onSurface },
                !editable && styles.disabled,
              ]}
            />

            {editable && nationalDigits.length > 0 && (
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  onChangePhone(country, '');
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={clearA11yLabel}
                style={({ pressed }) => [
                  styles.clearBtn,
                  pressed && { opacity: 0.55 },
                ]}
              >
                <AppMenuIcon
                  ios="xmark.circle.fill"
                  android="cancel"
                  size={16}
                  color={chevronColor}
                />
              </Pressable>
            )}
          </View>

          {hasError ? (
            <Text style={styles.errorCaption}>{errorText}</Text>
          ) : null}
        </Pressable>

        {!isLast && (
          <View
            pointerEvents="none"
            style={[styles.bottomDivider, { backgroundColor: dividerColor }]}
          />
        )}
      </Animated.View>
    );
  },
);

export default PhoneContactField;

const styles = StyleSheet.create({
  wrapper: {
    minHeight: 58,
    justifyContent: 'center',
    position: 'relative',
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  bottomDivider: {
    position: 'absolute',
    left: 14,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  content: {
    paddingLeft: 14,
    paddingRight: 12,
    paddingTop: 7.5,
    paddingBottom: 9,
  },
  label: {
    ...fonts.sansSemiBold,
    fontSize: 11.5,
    lineHeight: 14,
    marginBottom: 2,
    includeFontPadding: false,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 28,
  },
  countryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 3,
    paddingRight: 9,
  },
  flag: {
    fontSize: 16.5,
    lineHeight: 20,
  },
  dialText: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    height: 18,
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 2,
    paddingHorizontal: 0,
    margin: 0,
    ...fonts.sansRegular,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  clearBtn: {
    paddingLeft: 6,
    paddingVertical: 2,
  },
  errorCaption: {
    ...fonts.sansMedium,
    fontSize: 11.5,
    color: ERROR_COLOR,
    marginTop: 4,
    includeFontPadding: false,
  },
  disabled: {
    opacity: 0.6,
  },
});
