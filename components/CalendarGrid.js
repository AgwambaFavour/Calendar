import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useMemo } from 'react';
import { colors, spacing, radius, typography } from '../constants/theme';
import { toDateKey } from '../utils/recurrence';

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const SWIPE_DISTANCE_THRESHOLD = 50; // px the finger must travel horizontally
const SWIPE_VELOCITY_THRESHOLD = 300; // px/sec, catches quick flicks too

// Builds a 6-row x 7-col grid of dates for the given month, padding with
// the trailing days of the previous/next month so the grid always lines up.
function buildMonthGrid(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();

  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay(); // 0 = Sunday

  const gridStart = new Date(year, month, 1 - startOffset);

  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    days.push(d);
  }
  return days;
}

export default function CalendarGrid({
  monthDate,
  selectedDate,
  onSelectDate,
  taskCounts, // { 'yyyy-MM-dd': count }
  onSwipeLeft,  // called when the person swipes left -> go to next month
  onSwipeRight, // called when the person swipes right -> go to previous month
}) {
  const days = useMemo(() => buildMonthGrid(monthDate), [monthDate]);
  const todayKey = toDateKey(new Date());
  const currentMonth = monthDate.getMonth();

  // A horizontal pan that ends with enough distance OR speed triggers a
  // month change. Vertical drags (e.g. the parent ScrollView, if any) pass
  // through untouched since we only react to predominantly horizontal moves.
  const swipeGesture = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .failOffsetY([-20, 20])
    .onEnd((event) => {
      const { translationX, velocityX } = event;
      const movedFarEnough = Math.abs(translationX) > SWIPE_DISTANCE_THRESHOLD;
      const flickedFastEnough = Math.abs(velocityX) > SWIPE_VELOCITY_THRESHOLD;

      if (!movedFarEnough && !flickedFastEnough) return;

      if (translationX < 0) {
        onSwipeLeft?.();
      } else {
        onSwipeRight?.();
      }
    });

  return (
    <GestureDetector gesture={swipeGesture}>
      <View>
        <View style={styles.weekdayRow}>
          {WEEKDAY_LABELS.map((label, i) => (
            <Text key={i} style={styles.weekdayLabel}>
              {label}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {days.map((day, idx) => {
            const dateKey = toDateKey(day);
            const isCurrentMonth = day.getMonth() === currentMonth;
            const isToday = dateKey === todayKey;
            const isSelected = dateKey === selectedDate;
            const taskCount = taskCounts[dateKey] ?? 0;

            return (
              <Pressable
                key={idx}
                onPress={() => onSelectDate(dateKey)}
                style={styles.cell}
              >
                <View
                  style={[
                    styles.dayCircle,
                    isSelected && styles.dayCircleSelected,
                    isToday && !isSelected && styles.dayCircleToday,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      !isCurrentMonth && styles.dayTextFaded,
                      isSelected && styles.dayTextSelected,
                    ]}
                  >
                    {day.getDate()}
                  </Text>
                </View>
                {taskCount > 0 && (
                  <View style={styles.dotsRow}>
                    {Array.from({ length: Math.min(taskCount, 3) }).map((_, i) => (
                      <View
                        key={i}
                        style={[styles.dot, isSelected && styles.dotSelected]}
                      />
                    ))}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </GestureDetector>
  );
}

const CELL_SIZE = 42;

const styles = StyleSheet.create({
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    color: colors.textTertiary,
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.28%',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  dayCircle: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderRadius: CELL_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleSelected: {
    backgroundColor: colors.accent,
  },
  dayCircleToday: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  dayText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  dayTextFaded: {
    color: colors.textTertiary,
  },
  dayTextSelected: {
    color: colors.accentText,
    fontWeight: '700',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
    height: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textSecondary,
  },
  dotSelected: {
    backgroundColor: colors.textPrimary,
  },
});
