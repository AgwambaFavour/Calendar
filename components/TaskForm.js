import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, radius, typography } from '../constants/theme';

const REPEAT_OPTIONS = [
  { value: 'none', label: 'Never' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'weekdays', label: 'Custom' },
];

const WEEKDAYS = [
  { value: 0, label: 'S' },
  { value: 1, label: 'M' },
  { value: 2, label: 'T' },
  { value: 3, label: 'W' },
  { value: 4, label: 'T' },
  { value: 5, label: 'F' },
  { value: 6, label: 'S' },
];

export default function TaskForm({ initialValues, onSubmit, submitLabel }) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [notes, setNotes] = useState(initialValues?.notes ?? '');
  const [time, setTime] = useState(initialValues?.time ?? '09:00');
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [repeat, setRepeat] = useState(initialValues?.repeat ?? 'none');
  const [repeatDays, setRepeatDays] = useState(initialValues?.repeatDays ?? []);
  const [reminderType, setReminderType] = useState(
    initialValues?.reminderType ?? 'notification'
  );

  const timeAsDate = (() => {
    const [h, m] = time.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
  })();

  function handleTimeChange(event, selected) {
    setShowTimePicker(Platform.OS === 'ios'); // iOS picker stays inline
    if (selected) {
      const h = String(selected.getHours()).padStart(2, '0');
      const m = String(selected.getMinutes()).padStart(2, '0');
      setTime(`${h}:${m}`);
    }
  }

  function toggleWeekday(day) {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  }

  function handleSubmit() {
    if (!title.trim()) return; // simple guard — title is required
    onSubmit({
      title: title.trim(),
      notes: notes.trim(),
      time,
      repeat,
      repeatDays: repeat === 'weekdays' ? repeatDays : null,
      reminderType,
    });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Title</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="What do you need to do?"
        placeholderTextColor={colors.textTertiary}
      />

      <Text style={styles.label}>Notes (optional)</Text>
      <TextInput
        style={[styles.input, styles.inputMultiline]}
        value={notes}
        onChangeText={setNotes}
        placeholder="Add details..."
        placeholderTextColor={colors.textTertiary}
        multiline
      />

      <Text style={styles.label}>Time</Text>
      <Pressable
        style={styles.input}
        onPress={() => setShowTimePicker(true)}
      >
        <Text style={styles.timeText}>{time}</Text>
      </Pressable>
      {showTimePicker && (
        <DateTimePicker
          value={timeAsDate}
          mode="time"
          is24Hour={false}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleTimeChange}
        />
      )}

      <Text style={styles.label}>Repeat</Text>
      <View style={styles.optionRow}>
        {REPEAT_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => setRepeat(opt.value)}
            style={[styles.chip, repeat === opt.value && styles.chipActive]}
          >
            <Text
              style={[
                styles.chipText,
                repeat === opt.value && styles.chipTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {repeat === 'weekdays' && (
        <View style={styles.weekdayRow}>
          {WEEKDAYS.map((wd) => (
            <Pressable
              key={wd.value}
              onPress={() => toggleWeekday(wd.value)}
              style={[
                styles.weekdayCircle,
                repeatDays.includes(wd.value) && styles.weekdayCircleActive,
              ]}
            >
              <Text
                style={[
                  styles.weekdayText,
                  repeatDays.includes(wd.value) && styles.weekdayTextActive,
                ]}
              >
                {wd.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <Text style={styles.label}>Reminder</Text>
      <View style={styles.optionRow}>
        <Pressable
          onPress={() => setReminderType('notification')}
          style={[
            styles.reminderOption,
            reminderType === 'notification' && styles.reminderOptionActive,
          ]}
        >
          <Text
            style={[
              styles.reminderOptionTitle,
              reminderType === 'notification' && styles.reminderOptionTitleActive,
            ]}
          >
            Notification
          </Text>
          <Text style={styles.reminderOptionDesc}>
            Quiet, respects silent mode
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setReminderType('alarm')}
          style={[
            styles.reminderOption,
            reminderType === 'alarm' && styles.reminderOptionActive,
          ]}
        >
          <Text
            style={[
              styles.reminderOptionTitle,
              reminderType === 'alarm' && styles.reminderOptionTitleActive,
            ]}
          >
            Alarm
          </Text>
          <Text style={styles.reminderOptionDesc}>Rings, even on silent</Text>
        </Pressable>
      </View>

      <Pressable style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitButtonText}>{submitLabel}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  label: {
    color: colors.textSecondary,
    fontSize: typography.label.fontSize,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.body.fontSize,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  timeText: {
    color: colors.textPrimary,
    fontSize: typography.body.fontSize,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.accentText,
  },
  weekdayRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  weekdayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  weekdayCircleActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  weekdayText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  weekdayTextActive: {
    color: colors.accentText,
  },
  reminderOption: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  reminderOptionActive: {
    borderColor: colors.textPrimary,
    backgroundColor: colors.surfaceRaised,
  },
  reminderOptionTitle: {
    color: colors.textPrimary,
    fontSize: typography.body.fontSize,
    fontWeight: '600',
    marginBottom: 2,
  },
  reminderOptionTitleActive: {
    color: colors.textPrimary,
  },
  reminderOptionDesc: {
    color: colors.textTertiary,
    fontSize: typography.caption.fontSize,
  },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  submitButtonText: {
    color: colors.accentText,
    fontSize: typography.body.fontSize,
    fontWeight: '700',
  },
});
