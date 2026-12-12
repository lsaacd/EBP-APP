/**
 * ChurchScheduleEditor — Simplified multi-day & native Expo SDK 58 time picker.
 *
 * - iOS (Expo SDK 58 `@expo/ui/swift-ui`): renders native Apple compact
 *   `<DatePicker displayedComponents={['hourAndMinute']} />` pills tinted in
 *   Sacred Ink, opening iOS's native wheel/keypad popover for any exact minute.
 * - Multi-day batch bar: select 1+ days (e.g. Mar, Jue, Vie), pick Start/End
 *   once, and tap "Agregar" to add them all in 3 taps.
 * - Concise rows: notes stay hidden behind "+ Nota" until needed; 1-tap
 *   starter templates fill a week when empty.
 * - Always writes via `serializeSchedule()` so cards, web & search stay in sync.
 */
import React, { useState } from 'react';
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
type FallbackTarget =
  | { kind: 'draft'; field: 'start' | 'end' }
  | { kind: 'row'; key: number; field: 'start' | 'end' }
  | null;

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
  const [draftDays, setDraftDays] = useState<number[]>([]);
  const [draftStart, setDraftStart] = useState(19 * 60);
  const [draftEnd, setDraftEnd] = useState(21 * 60);
  const [draftNoEnd, setDraftNoEnd] = useState(false);
  const [expandedNotes, setExpandedNotes] = useState<Record<number, boolean>>({});
  const [fallbackActive, setFallbackActive] = useState<FallbackTarget>(null);

  const commit = (next: Entry[]) => {
    setEntries(next);
    onChange(serializeSchedule(next));
  };

  const toggleDraftDay = (dayIndex: number) => {
    if (disabled || entries.length >= MAX_SERVICES) return;
    Haptics.selectionAsync();
    setDraftDays((prev) => {
      const exists = prev.includes(dayIndex);
      const next = exists ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex];
      // Smart default: if picking Sunday alone, default to 10 AM–12 PM; otherwise evening 7–9 PM.
      if (prev.length === 0 && next.length === 1) {
        const s = dayIndex === 0 ? 10 * 60 : 19 * 60;
        setDraftStart(s);
        setDraftEnd(s + 120);
      }
      return next;
    });
  };

  const commitDraftBatch = () => {
    if (disabled || draftDays.length === 0) return;
    let keyCursor = nextKey;
    const additions: Entry[] = [];
    for (const dayIndex of draftDays) {
      if (entries.length + additions.length >= MAX_SERVICES) break;
      const already = entries.some(
        (e) => e.dayIndex === dayIndex && e.start === draftStart,
      );
      if (already) continue;
      additions.push({
        key: keyCursor++,
        dayIndex,
        start: draftStart,
        end: draftNoEnd ? null : Math.max(draftStart + 30, draftEnd),
        note: '',
      });
    }
    if (additions.length === 0) {
      setDraftDays([]);
      return;
    }
    const next = [...entries, ...additions];
    if (serializeSchedule(next).length > MAX_TEXT_LENGTH) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNextKey(keyCursor);
    setDraftDays([]);
    setFallbackActive(null);
    commit(next);
  };

  const applyStarterTemplate = (
    items: { dayIndex: number; start: number; end: number | null }[],
  ) => {
    if (disabled) return;
    let keyCursor = nextKey;
    const built: Entry[] = items.slice(0, MAX_SERVICES).map((item) => ({
      key: keyCursor++,
      dayIndex: item.dayIndex,
      start: item.start,
      end: item.end,
      note: '',
    }));
    if (serializeSchedule(built).length > MAX_TEXT_LENGTH) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNextKey(keyCursor);
    setDraftDays([]);
    setFallbackActive(null);
    commit(built);
  };

  const updateRow = (key: number, patch: Partial<ScheduleEntry>) => {
    const next = entries.map((entry) =>
      entry.key === key ? { ...entry, ...patch } : entry,
    );
    if (serializeSchedule(next).length > MAX_TEXT_LENGTH) return;
    commit(next);
  };

  const removeRow = (key: number) => {
    Haptics.selectionAsync();
    if (fallbackActive?.kind === 'row' && fallbackActive.key === key) {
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

  const handleNativeDraftTimeChange = (field: 'start' | 'end', date: Date) => {
    const minutes = dateToMinutes(date);
    if (field === 'start') {
      const dur = Math.max(30, draftEnd - draftStart);
      setDraftStart(minutes);
      setDraftEnd(Math.min(23 * 60 + 55, minutes + dur));
    } else {
      setDraftEnd(minutes <= draftStart ? Math.min(23 * 60 + 55, draftStart + 30) : minutes);
    }
  };

  const pickFallbackTime = (minutes: number) => {
    if (!fallbackActive) return;
    Haptics.selectionAsync();
    if (fallbackActive.kind === 'draft') {
      if (fallbackActive.field === 'start') {
        const dur = Math.max(30, draftEnd - draftStart);
        setDraftStart(minutes);
        setDraftEnd(Math.min(23 * 60 + 30, minutes + dur));
      } else {
        setDraftEnd(minutes <= draftStart ? Math.min(23 * 60 + 30, draftStart + 30) : minutes);
      }
      setFallbackActive(null);
      return;
    }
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
  const canAddMore = !disabled && entries.length < MAX_SERVICES;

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
      fallbackActive.kind === fallbackTarget.kind &&
      fallbackActive.field === fallbackTarget.field &&
      (fallbackTarget.kind === 'draft' ||
        (fallbackActive.kind === 'row' && fallbackActive.key === fallbackTarget.key));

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

  const fallbackMinStart =
    fallbackActive?.kind === 'draft'
      ? draftStart
      : fallbackActive?.kind === 'row'
        ? entries.find((e) => e.key === fallbackActive.key)?.start ?? 0
        : 0;
  const fallbackSelectedVal =
    fallbackActive?.kind === 'draft'
      ? fallbackActive.field === 'start'
        ? draftStart
        : draftEnd
      : fallbackActive?.kind === 'row'
        ? entries.find((e) => e.key === fallbackActive.key)?.[fallbackActive.field] ?? null
        : null;

  return (
    <View style={styles.root}>
      {/* 1. Multi-Day Selector Pills */}
      <View style={styles.dayRow}>
        {DAYS.map((day) => {
          const picked = draftDays.includes(day.index);
          const hasSaved = entries.some((e) => e.dayIndex === day.index);
          return (
            <Pressable
              key={day.index}
              disabled={!canAddMore}
              onPress={() => toggleDraftDay(day.index)}
              accessibilityRole="button"
              accessibilityState={{ selected: picked }}
              accessibilityLabel={`${t.churchScheduleAddService}: ${es ? day.esFull : day.enFull}`}
              style={({ pressed }) => [
                styles.dayChip,
                {
                  backgroundColor: picked
                    ? theme.primary
                    : hasSaved
                      ? theme.primary + (isDarkMode ? '28' : '14')
                      : chipBg,
                  borderColor: picked || hasSaved ? theme.primary : 'transparent',
                  opacity: !canAddMore ? 0.45 : pressed ? 0.72 : 1,
                },
              ]}
            >
              <Text
                style={{
                  ...(picked || hasSaved ? fonts.sansSemiBold : fonts.sansMedium),
                  fontSize: 13,
                  color: picked
                    ? theme.onPrimary
                    : hasSaved
                      ? theme.primary
                      : theme.onSurface,
                }}
              >
                {es ? day.es : day.en}
              </Text>
              {hasSaved && !picked ? (
                <View
                  style={[styles.savedDot, { backgroundColor: theme.primary }]}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* 2. Batch Time Bar (appears cleanly once 1+ days are selected) */}
      {draftDays.length > 0 && canAddMore ? (
        <View
          style={[
            styles.batchBox,
            {
              backgroundColor: isDarkMode
                ? 'rgba(255,255,255,0.06)'
                : 'rgba(110,22,25,0.05)',
              borderColor: theme.primary + '38',
            },
          ]}
        >
          <View style={styles.batchTimeRow}>
            {renderTimeControl(
              draftStart,
              t.churchScheduleStarts,
              (d) => handleNativeDraftTimeChange('start', d),
              { kind: 'draft', field: 'start' },
            )}
            {!draftNoEnd ? (
              <>
                <Text style={{ color: mutedText, ...fonts.sansRegular, fontSize: 13 }}>–</Text>
                {renderTimeControl(
                  draftEnd,
                  t.churchScheduleEnds,
                  (d) => handleNativeDraftTimeChange('end', d),
                  { kind: 'draft', field: 'end' },
                )}
              </>
            ) : null}
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={commitDraftBatch}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.batchAddBtn,
                { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Text
                style={{
                  color: theme.onPrimary,
                  ...fonts.sansSemiBold,
                  fontSize: 13,
                }}
              >
                {draftDays.length === 1
                  ? t.churchScheduleAddBatch
                  : t.churchScheduleAddDays.replace('{n}', String(draftDays.length))}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync();
              setDraftNoEnd((v) => !v);
            }}
            hitSlop={6}
            style={styles.noEndRow}
          >
            <AppMenuIcon
              ios={draftNoEnd ? 'checkmark.circle.fill' : 'circle'}
              android={draftNoEnd ? 'check-circle' : 'radio-button-unchecked'}
              color={draftNoEnd ? theme.primary : mutedText}
              size={14}
            />
            <Text style={{ color: mutedText, ...fonts.sansMedium, fontSize: 12 }}>
              {t.churchScheduleNoEndTime}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* 3. Smart Starter Templates (only when empty & not composing) */}
      {sorted.length === 0 && draftDays.length === 0 && canAddMore ? (
        <View style={{ gap: 8 }}>
          <Text style={{ ...fonts.sansRegular, fontSize: 12.5, color: mutedText, marginLeft: 2 }}>
            {t.churchScheduleQuickHint}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.templateRow}
          >
            <Pressable
              onPress={() =>
                applyStarterTemplate([
                  { dayIndex: 3, start: 19 * 60, end: 21 * 60 },
                  { dayIndex: 0, start: 10 * 60, end: 12 * 60 },
                ])
              }
              style={({ pressed }) => [
                styles.templateChip,
                { backgroundColor: chipBg, borderColor: hairline, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Text style={{ ...fonts.sansMedium, fontSize: 12, color: theme.onSurface }}>
                + {t.churchScheduleTemplate1}
              </Text>
            </Pressable>
            <Pressable
              onPress={() =>
                applyStarterTemplate([
                  { dayIndex: 2, start: 19 * 60, end: 21 * 60 },
                  { dayIndex: 4, start: 19 * 60, end: 21 * 60 },
                  { dayIndex: 5, start: 19 * 60, end: 21 * 60 },
                  { dayIndex: 0, start: 15 * 60, end: 18 * 60 },
                ])
              }
              style={({ pressed }) => [
                styles.templateChip,
                { backgroundColor: chipBg, borderColor: hairline, opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <Text style={{ ...fonts.sansMedium, fontSize: 12, color: theme.onSurface }}>
                + {t.churchScheduleTemplate2}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      ) : null}

      {/* 4. Saved Services List */}
      {sorted.length > 0 ? (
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
                    { kind: 'row', key: entry.key, field: 'start' },
                  )}

                  {entry.end !== null ? (
                    <>
                      <Text style={{ color: mutedText, ...fonts.sansRegular, fontSize: 13 }}>–</Text>
                      {renderTimeControl(
                        entry.end,
                        t.churchScheduleEnds,
                        (d) => handleNativeRowTimeChange(entry, 'end', d),
                        { kind: 'row', key: entry.key, field: 'end' },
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
                ) : !disabled ? (
                  <Pressable
                    hitSlop={6}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setExpandedNotes((prev) => ({ ...prev, [entry.key]: true }));
                    }}
                    style={styles.addNoteBtn}
                  >
                    <Text style={{ color: mutedText, ...fonts.sansMedium, fontSize: 12 }}>
                      {t.churchScheduleAddNote}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}

      {/* 5. Android / Web Fallback Time Strip */}
      {!hasNativeDatePicker && fallbackActive ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.timeStrip}
        >
          {TIME_OPTIONS.filter(
            (minutes) => fallbackActive.field === 'start' || minutes > fallbackMinStart,
          ).map((minutes) => {
            const selected = minutes === fallbackSelectedVal;
            return (
              <Pressable
                key={minutes}
                onPress={() => pickFallbackTime(minutes)}
                accessibilityRole="button"
                accessibilityLabel={formatClock(minutes)}
                style={[
                  styles.timeOption,
                  { backgroundColor: selected ? theme.primary : chipBg },
                ]}
              >
                <Text
                  style={{
                    ...fonts.sansMedium,
                    fontSize: 13.5,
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
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  savedDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  batchBox: {
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
    gap: 8,
  },
  batchTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  batchAddBtn: {
    paddingHorizontal: 13,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noEndRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  templateRow: {
    gap: 7,
    paddingVertical: 1,
  },
  templateChip: {
    paddingHorizontal: 11,
    height: 30,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  entry: { paddingVertical: 9, gap: 5 },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeChip: {
    paddingHorizontal: 9,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addNoteBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 1,
  },
  note: {
    ...fonts.sansRegular,
    fontSize: 13,
    paddingVertical: 2,
  },
  timeStrip: { gap: 7, paddingRight: 8 },
  timeOption: {
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
