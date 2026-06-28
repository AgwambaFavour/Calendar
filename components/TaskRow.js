import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { format } from 'date-fns';
import { colors, spacing, radius, typography } from '../constants/theme';
import { repeatLabel } from '../utils/recurrence';

// A task counts as "past due" if its date+time has already passed AND it's
// not marked done yet. Repeating tasks are never shown as past-due, since
// "overdue" doesn't really make sense for something that recurs forever —
// today's occurrence either already happened (fine) or hasn't yet (fine).
function isPastDue(task) {
  if (task.isDone) return false;
  if (task.repeat !== 'none') return false;

  const [hours, minutes] = task.time.split(':').map(Number);
  const [year, month, day] = task.date.split('-').map(Number);
  const taskDateTime = new Date(year, month - 1, day, hours, minutes);

  return taskDateTime.getTime() < Date.now();
}

export default function TaskRow({ task, onToggleDone, onDelete, showDate }) {
  const isAlarm = task.reminderType === 'alarm';
  const pastDue = isPastDue(task);

  function renderRightActions() {
    return (
      <Pressable
        style={styles.deleteAction}
        onPress={() => onDelete?.(task)}
      >
        <Text style={styles.deleteActionText}>Delete</Text>
      </Pressable>
    );
  }

  const row = (
    <Pressable
      onPress={() => router.push(`/task/${task.id}`)}
      style={[styles.row, pastDue && styles.rowPastDue]}
    >
      <Pressable
        onPress={() => onToggleDone(task)}
        style={[styles.checkbox, task.isDone && styles.checkboxDone]}
        hitSlop={8}
      >
        {task.isDone && <View style={styles.checkboxInner} />}
      </Pressable>

      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            task.isDone && styles.titleDone,
            pastDue && styles.titlePastDue,
          ]}
          numberOfLines={1}
        >
          {task.title}
        </Text>
        <View style={styles.metaRow}>
          {showDate && (
            <>
              <Text style={styles.meta}>
                {format(new Date(task.date + 'T00:00:00'), 'MMM d')}
              </Text>
              <Text style={styles.metaDot}>·</Text>
            </>
          )}
          <Text style={[styles.time, pastDue && styles.timePastDue]}>
            {task.time}
          </Text>
          {task.repeat !== 'none' && (
            <>
              <Text style={styles.metaDot}>·</Text>
              <Text style={styles.meta}>{repeatLabel(task)}</Text>
            </>
          )}
          {pastDue && (
            <>
              <Text style={styles.metaDot}>·</Text>
              <Text style={styles.overdueLabel}>Missed</Text>
            </>
          )}
        </View>
      </View>

      <View style={[styles.badge, isAlarm && styles.badgeAlarm]}>
        <Text style={styles.badgeText}>{isAlarm ? 'ALARM' : 'NOTIFY'}</Text>
      </View>
    </Pressable>
  );

  // Only wrap in Swipeable if a delete handler was actually provided —
  // keeps this component usable read-only elsewhere if ever needed.
  if (!onDelete) return row;

  return (
    <Swipeable
      renderRightActions={renderRightActions}
      overshootRight={false}
      rightThreshold={40}
    >
      {row}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  rowPastDue: {
    borderWidth: 1,
    borderColor: colors.danger,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkboxInner: {
    width: 10,
    height: 10,
    borderRadius: 2,
    backgroundColor: colors.accentText,
  },
  content: {
    flex: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.body.fontSize,
    fontWeight: '600',
    marginBottom: 2,
  },
  titleDone: {
    color: colors.textTertiary,
    textDecorationLine: 'line-through',
  },
  titlePastDue: {
    color: colors.danger,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  time: {
    color: colors.textSecondary,
    fontSize: typography.caption.fontSize,
  },
  timePastDue: {
    color: colors.danger,
  },
  metaDot: {
    color: colors.textTertiary,
    marginHorizontal: 4,
  },
  meta: {
    color: colors.textTertiary,
    fontSize: typography.caption.fontSize,
  },
  overdueLabel: {
    color: colors.danger,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeAlarm: {
    borderColor: colors.textPrimary,
  },
  badgeText: {
    color: colors.textTertiary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  deleteAction: {
    backgroundColor: colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    marginLeft: spacing.sm,
  },
  deleteActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: typography.caption.fontSize,
  },
});
