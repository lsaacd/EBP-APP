/**
 * ChurchScheduleEditor — Simple 1-tap day & native Expo SDK 58 time picker.
 *
 * - Tap any day pill (Lun–Dom) to toggle a service on/off immediately (no
 *   separate batch-confirm box and no quick-add preset chips).
 * - Weekday additions inherit the last adjusted weekday time so adding
 *   multiple days with the same time takes 1 tap per day.
 * - iOS (Expo SDK 58 `@expo/ui/swift-ui`): renders native Apple compact
 *   `<DatePicker displayedComponents={['hourAndMinute']} />` pills tinted in
 *   Sacred Ink.
 * - Always writes via `serializeSchedule()` so cards, web & search stay in sync.
 */
import React, { useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import * as Haptics from '../utils/haptics';
import { getExpoSwiftUI } from '../utils/expoSwiftUI';
import AppMenuIcon from './AppMenuIcon';
import {
  formatClock,
  parseServiceTimes,
  serializeSchedule,
  sortScheduleEntries,
  type ScheduleEntry,
} from '../utils/churchSchedule';

const MAX_SERVICES = 8;
const MAX_TEXT_LENGTH = 240;
const NOTE_MAX = 40;
// Half-hour steps from 5:00 AM to 11:00 PM for Android / Web fallback.
const TIME_OPTIONS = Array.from({ length: 37 }, (_, i) => 5 * 60 + i * 30);

const DAYS: { index: number; es: string; en: string; esFull: string; enFull: string }[] = [
  { index: 1, es: 'Lun', en: 'Mon', esFull: 'Lunes', enFull: 'Monday' },
  { index: 2, es: 'Mar', en: 'Tue', esFull: 'Martes', enFull: 'Tuesday' },
  { index: 3, es: 'Mié', en: 'Wed', esFull: 'Miércoles', enFull: 'Wednesday' },
  { index: 4, es: 'Jue', en: 'Thu', esFull: 'Jueves', enFull: 'Thursday' },
  { index: 5, es: 'Vie', en: 'Fri', esFull: 'Viernes', enFull: 'Friday' },
  { index: 6, es: 'Sáb', en: 'Sat', esFull: 'Sábado', enFull: 'Saturday' },
  { index: 0, es: 'Dom', en: 'Sun', esFull: 'Domingo', enFull: 'Sunday' },
];

type Entry = ScheduleEntry & { key: number };
type FallbackTarget = { key: number; field: 'start' | 'end' } | null;

function minutesToDate(minutes: number): Date {
  const safe = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  return new Date(2026, 0, 1, Math.floor(safe / 60), safe % 60, 0, 0);
}

function dateToMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** True when `text` is empty or something this editor can load without losing anything. */
export function canEditSchedule(text: string): boolean {
  return !text.trim() || parseServiceTimes(text) !== null;
}

type Props = {
  value: string;
  onChange: (text: string) => void;
  disabled?: boolean;
};

export default function ChurchScheduleEditor({ value, onChange, disabled }: Props) {
  const { theme, isDarkMode } = useTheme();
  const { language, t } = useLanguage();
  const es = language !== 'en';
  const isIOS = Platform.OS === 'ios';
  const swiftUI = isIOS ? getExpoSwiftUI() : null;
  const hasNativeDatePicker = Boolean(
    swiftUI &&
      typeof swiftUI.ui.Host === 'function' &&
      typeof swiftUI.ui.DatePicker === 'function' &&
      typeof swiftUI.modifiers.datePickerStyle === 'function',
  );

  // Loaded once from incoming text; parent uses `key` when switching churches.
  const [entries, setEntries] = useState<Entry[]>(() =>
    (parseServiceTimes(value) ?? []).map((row, i) => ({
      key: i + 1,
      dayIndex: row.dayIndex,
      start: row.start,
      end: row.end,
      note: row.note ?? '',
    })),
  );
  const [nextKey, setNextKey] = useState(() => entries.length + 1);
  const [expandedNotes, setExpandedNotes] = useState<Record<number, boolean>>({});
  const [fallbackActive, setFallbackActive] = useState<FallbackTarget>(null);
  // Remember the last edited weekday time so tapping multiple weekdays applies the same time effortlessly.
  const lastWeekdayTimeRef = useRef<{ start: number; end: number | null }>({
    start: 19 * 60,
    end: 21 * 60,
  });

  const commit = (next: Entry[]) => {
    setEntries(next);
    onChange(serializeSchedule(next));
  };

  const toggleDay = (dayIndex: number) => {
    if (disabled) return;
    const existingForDay = entries.filter((e) => e.dayIndex === dayIndex);
    if (existingForDay.length === 1) {
      Haptics.selectionAsync();
      const targetKey = existingForDay[0].key;
      if (fallbackActive?.key === targetKey) setFallbackActive(null);
      commit(entries.filter((e) => e.key !== targetKey));
      return;
    }
    if (existingForDay.length > 1 || entries.length >= MAX_SERVICES) return;

    const defaults =
      dayIndex === 0
        ? { start: 10 * 60, end: 12 * 60 }
        : { ...lastWeekdayTimeRef.current };
    const created: Entry = {
      key: nextKey,
      dayIndex,
      start: defaults.start,
      end: defaults.end,
      note: '',
    };
    const next = [...entries, created];
    if (serializeSchedule(next).length > MAX_TEXT_LENGTH) return;
    Haptics.selectionAsync();
    setNextKey((k) => k + 1);
    commit(next);
  };

  const updateRow = (key: number, patch: Partial<ScheduleEntry>) => {
    const next = entries.map((entry) => {
      if (entry.key !== key) return entry;
      const merged = { ...entry, ...patch };
      if (merged.dayIndex !== 0 && (patch.start !== undefined || patch.end !== undefined)) {
        lastWeekdayTimeRef.current = { start: merged.start, end: merged.end };
      }
      return merged;
    });
    if (serializeSchedule(next).length > MAX_TEXT_LENGTH) return;
    commit(next);
  };

  const removeRow = (key: number) => {
    Haptics.selectionAsync();
    if (fallbackActive?.key === key) {
      setFallbackActive(null);
    }
    commit(entries.filter((entry) => entry.key !== key));
  };

  const handleNativeRowTimeChange = (
    entry: Entry,
    field: 'start' | 'end',
    date: Date,
  ) => {
    const minutes = dateToMinutes(date);
    if (field === 'start') {
      const duration =
        entry.end === null ? null : Math.max(30, entry.end - entry.start);
      updateRow(entry.key, {
        start: minutes,
        end:
          duration === null
            ? null
            : Math.min(23 * 60 + 55, minutes + duration),
      });
    } else {
      updateRow(entry.key, {
        end: minutes <= entry.start ? Math.min(23 * 60 + 55, entry.start + 30) : minutes,
      });
    }
  };

  const pickFallbackTime = (minutes: number) => {
    if (!fallbackActive) return;
    Haptics.selectionAsync();
    const entry = entries.find((e) => e.key === fallbackActive.key);
    if (!entry) return;
    if (fallbackActive.field === 'start') {
      const length = entry.end === null ? null : Math.max(30, entry.end - entry.start);
      updateRow(entry.key, {
        start: minutes,
        end: length === null ? null : Math.min(23 * 60 + 30, minutes + length),
      });
    } else {
      updateRow(entry.key, {
        end: minutes <= entry.start ? Math.min(23 * 60 + 30, entry.start + 30) : minutes,
      });
    }
    setFallbackActive(null);
  };

  const mutedText = isDarkMode ? 'rgba(235,235,245,0.60)' : theme.onSurfaceVariant;
  const chipBg = isDarkMode ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.055)';
  const hairline = isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
  const sorted = sortScheduleEntries(entries);

  const renderTimeControl = (
    minutes: number,
    a11yLabel: string,
    onNativeChange: (d: Date) => void,
    fallbackTarget: Exclude<FallbackTarget, null>,
  ) => {
    if (hasNativeDatePicker && swiftUI && !disabled) {
      const { Host, DatePicker } = swiftUI.ui;
      const { datePickerStyle, labelsHidden } = swiftUI.modifiers;
      return (
        <Host
          matchContents
          colorScheme={isDarkMode ? 'dark' : 'light'}
          seedColor={theme.primary}
        >
          <DatePicker
            title={a11yLabel}
            selection={minutesToDate(minutes)}
            displayedComponents={['hourAndMinute']}
            onDateChange={onNativeChange}
            modifiers={[
              datePickerStyle('compact'),
              ...(typeof labelsHidden === 'function' ? [labelsHidden()] : []),
            ]}
          />
        </Host>
      );
    }

    const isSelected =
      fallbackActive !== null &&
      fallbackActive.key === fallbackTarget.key &&
      fallbackActive.field === fallbackTarget.field;

    return (
      <Pressable
        disabled={disabled}
        onPress={() => {
          Haptics.selectionAsync();
          setFallbackActive(isSelected ? null : fallbackTarget);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${a11yLabel}: ${formatClock(minutes)}`}
        style={[
          styles.timeChip,
          { backgroundColor: isSelected ? theme.primary : chipBg },
        ]}
      >
        <Text
          style={{
            ...fonts.sansMedium,
            fontSize: 13.5,
            fontVariant: ['tabular-nums'],
            color: isSelected ? theme.onPrimary : theme.onSurface,
          }}
        >
          {formatClock(minutes)}
        </Text>
      </Pressable>
    );
  };

  const fallbackEntry = fallbackActive
    ? entries.find((e) => e.key === fallbackActive.key) ?? null
    : null;
  const fallbackMinStart = fallbackEntry?.start ?? 0;
  const fallbackSelectedVal =
    fallbackEntry && fallbackActive ? fallbackEntry[fallbackActive.field] ?? null : null;

  return (
    <View style={styles.root}>
      {/* 1. Simple 1-Tap Day Pills */}
      <View style={styles.dayRow}>
        {DAYS.map((day) => {
          const hasSaved = entries.some((e) => e.dayIndex === day.index);
          const dayDisabled =
            Boolean(disabled) || (!hasSaved && entries.length >= MAX_SERVICES);
          return (
            <Pressable
              key={day.index}
              disabled={dayDisabled}
              onPress={() => toggleDay(day.index)}
              accessibilityRole="button"
              accessibilityState={{ selected: hasSaved }}
              accessibilityLabel={`${hasSaved ? t.churchScheduleRemoveService : t.churchScheduleAddService}: ${es ? day.esFull : day.enFull}`}
              style={({ pressed }) => [
                styles.dayChip,
                {
                  backgroundColor: hasSaved ? theme.primary : chipBg,
                  borderColor: hasSaved ? theme.primary : 'transparent',
                  opacity: dayDisabled ? 0.42 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text
                style={{
                  ...(hasSaved ? fonts.sansSemiBold : fonts.sansMedium),
                  fontSize: 13,
                  color: hasSaved ? theme.onPrimary : theme.onSurface,
                }}
              >
                {es ? day.es : day.en}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 2. Quiet 1-line prompt when empty (zero quick add-ins) */}
      {sorted.length === 0 ? (
        <Text style={{ ...fonts.sansRegular, fontSize: 12.5, color: mutedText, marginLeft: 2 }}>
          {t.churchScheduleTapADay}
        </Text>
      ) : (
        /* 3. Saved Services List */
        <View style={[styles.list, { borderColor: hairline }]}>
          {sorted.map((entry, i) => {
            const day = DAYS.find((d) => d.index === entry.dayIndex)!;
            const noteOpen = Boolean(expandedNotes[entry.key] || entry.note.trim());
            return (
              <View
                key={entry.key}
                style={[
                  styles.entry,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: hairline },
                ]}
              >
                <View style={styles.entryTop}>
                  <Text
                    numberOfLines={1}
                    style={{
                      ...fonts.sansSemiBold,
                      fontSize: 14.5,
                      color: theme.onSurface,
                      flex: 1,
                    }}
                  >
                    {es ? day.esFull : day.enFull}
                  </Text>

                  {renderTimeControl(
                    entry.start,
                    t.churchScheduleStarts,
                    (d) => handleNativeRowTimeChange(entry, 'start', d),
                    { key: entry.key, field: 'start' },
                  )}

                  {entry.end !== null ? (
                    <>
                      <Text style={{ color: mutedText, ...fonts.sansRegular, fontSize: 13 }}>–</Text>
                      {renderTimeControl(
                        entry.end,
                        t.churchScheduleEnds,
                        (d) => handleNativeRowTimeChange(entry, 'end', d),
                        { key: entry.key, field: 'end' },
                      )}
                    </>
                  ) : null}

                  <Pressable
                    hitSlop={10}
                    disabled={disabled}
                    onPress={() => removeRow(entry.key)}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.churchScheduleRemoveService}: ${es ? day.esFull : day.enFull}`}
                  >
                    <AppMenuIcon
                      ios="minus.circle.fill"
                      android="remove-circle"
                      color={mutedText}
                      size={19}
                    />
                  </Pressable>
                </View>

                {noteOpen ? (
                  <TextInput
                    value={entry.note}
                    onChangeText={(text) =>
                      updateRow(entry.key, { note: text.slice(0, NOTE_MAX) })
                    }
                    placeholder={t.churchScheduleNotePlaceholder}
                    placeholderTextColor={mutedText}
                    maxLength={NOTE_MAX}
                    editable={!disabled}
                    style={[styles.note, { color: theme.onSurface }]}
                  />
                ) : null}

                {!disabled ? (
                  <View style={styles.rowActions}>
                    {!noteOpen ? (
                      <Pressable
                        hitSlop={6}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setExpandedNotes((prev) => ({ ...prev, [entry.key]: true }));
                        }}
                        style={styles.rowActionBtn}
                      >
                        <Text style={{ color: mutedText, ...fonts.sansMedium, fontSize: 12 }}>
                          {t.churchScheduleAddNote}
                        </Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      hitSlop={6}
                      onPress={() => {
                        Haptics.selectionAsync();
                        if (entry.end === null) {
                          updateRow(entry.key, {
                            end: Math.min(23 * 60 + 55, entry.start + 120),
                          });
                        } else {
                          updateRow(entry.key, { end: null });
                        }
                      }}
                      style={styles.rowActionBtn}
                    >
                      <Text style={{ color: mutedText, ...fonts.sansMedium, fontSize: 12 }}>
                        {entry.end === null
                          ? t.churchScheduleAddEndTime
                          : t.churchScheduleNoEndTime}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {/* 4. Android / Web Fallback Time Strip */}
      {!hasNativeDatePicker && fallbackActive ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.timeList}
        >
          {TIME_OPTIONS.filter(
            (m) => fallbackActive.field === 'start' || m > fallbackMinStart,
          ).map((minutes) => {
            const selected = fallbackSelectedVal === minutes;
            return (
              <Pressable
                key={minutes}
                onPress={() => pickFallbackTime(minutes)}
                style={[
                  styles.timeOption,
                  {
                    backgroundColor: selected ? theme.primary : chipBg,
                  },
                ]}
              >
                <Text
                  style={{
                    ...fonts.sansMedium,
                    fontSize: 13,
                    fontVariant: ['tabular-nums'],
                    color: selected ? theme.onPrimary : theme.onSurface,
                  }}
                >
                  {formatClock(minutes)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 10 },
  dayRow: { flexDirection: 'row', gap: 6 },
  dayChip: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  entry: { paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeChip: {
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    ...fonts.sansRegular,
    fontSize: 13.5,
    paddingVertical: 2,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: -2,
  },
  rowActionBtn: {
    paddingVertical: 2,
  },
  timeList: { gap: 6, paddingVertical: 2 },
  timeOption: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
