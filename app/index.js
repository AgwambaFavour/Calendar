import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { format, addMonths, subMonths } from 'date-fns';

import CalendarGrid from '../components/CalendarGrid';
import TaskRow from '../components/TaskRow';
import { colors, spacing, radius, typography } from '../constants/theme';
import { getAllTasks, toggleTaskDone, deleteTask } from '../utils/database';
import { cancelReminder } from '../utils/notifications';
import {
  getTasksForDate,
  getTaskCountsForMonth,
  toDateKey,
} from '../utils/recurrence';

export default function CalendarScreen() {
  const [monthDate, setMonthDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(toDateKey(new Date()));
  const [allTasks, setAllTasks] = useState([]);
  const [searchActive, setSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadTasks = useCallback(async () => {
    const tasks = await getAllTasks();
    setAllTasks(tasks);
  }, []);

  // Reload every time the screen comes back into focus (e.g. after adding
  // or editing a task), not just on first mount.
  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks])
  );

  const taskCounts = useMemo(
    () => getTaskCountsForMonth(allTasks, monthDate),
    [allTasks, monthDate]
  );

  const tasksForSelectedDay = useMemo(
    () => getTasksForDate(allTasks, selectedDate),
    [allTasks, selectedDate]
  );

  // While searching, results come from ALL tasks (any date) matching the
  // query — not just the selected day. This lets you find a task even if
  // you don't remember which day you put it on.
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.trim().toLowerCase();
    return allTasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.notes ?? '').toLowerCase().includes(q)
      )
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }, [allTasks, searchQuery]);

  const isShowingSearch = searchActive && searchQuery.trim().length > 0;
  const isOnCurrentMonth =
    monthDate.getMonth() === new Date().getMonth() &&
    monthDate.getFullYear() === new Date().getFullYear();

  async function handleToggleDone(task) {
    await toggleTaskDone(task.id, !task.isDone);
    loadTasks();
  }

  async function handleDelete(task) {
    await cancelReminder(task.notificationId);
    await deleteTask(task.id);
    loadTasks();
  }

  function goToPrevMonth() {
    setMonthDate((d) => subMonths(d, 1));
  }

  function goToNextMonth() {
    setMonthDate((d) => addMonths(d, 1));
  }

  function goToToday() {
    const now = new Date();
    setMonthDate(now);
    setSelectedDate(toDateKey(now));
  }

  function closeSearch() {
    setSearchActive(false);
    setSearchQuery('');
  }

  return (
    <SafeAreaView style={styles.container}>
      {searchActive ? (
        <View style={styles.searchRow}>
          <TextInput
            autoFocus
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tasks..."
            placeholderTextColor={colors.textTertiary}
          />
          <Pressable onPress={closeSearch} hitSlop={12} style={styles.searchCancel}>
            <Text style={styles.searchCancelText}>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.monthHeader}>
          <View style={styles.monthNavGroup}>
            <Pressable onPress={goToPrevMonth} hitSlop={12} style={styles.navButton}>
              <Text style={styles.navArrow}>‹</Text>
            </Pressable>
            <Text style={styles.monthLabel}>{format(monthDate, 'MMMM yyyy')}</Text>
            <Pressable onPress={goToNextMonth} hitSlop={12} style={styles.navButton}>
              <Text style={styles.navArrow}>›</Text>
            </Pressable>
          </View>
          <View style={styles.headerActions}>
            {!isOnCurrentMonth && (
              <Pressable onPress={goToToday} style={styles.todayButton}>
                <Text style={styles.todayButtonText}>Today</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => setSearchActive(true)}
              hitSlop={12}
              style={styles.navButton}
            >
              <Text style={styles.searchIcon}>⌕</Text>
            </Pressable>
          </View>
        </View>
      )}

      {isShowingSearch ? (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TaskRow
              task={item}
              onToggleDone={handleToggleDone}
              onDelete={handleDelete}
              showDate
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No matching tasks</Text>
            </View>
          }
        />
      ) : (
        <>
          <CalendarGrid
            monthDate={monthDate}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            taskCounts={taskCounts}
            onSwipeLeft={goToNextMonth}
            onSwipeRight={goToPrevMonth}
          />

          <View style={styles.divider} />

          <View style={styles.listHeader}>
            <Text style={styles.listHeaderText}>
              {format(new Date(selectedDate + 'T00:00:00'), 'EEEE, MMM d')}
            </Text>
          </View>

          <FlatList
            data={tasksForSelectedDay}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TaskRow
                task={item}
                onToggleDone={handleToggleDone}
                onDelete={handleDelete}
              />
            )}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No tasks for this day</Text>
              </View>
            }
          />

          <Pressable
            style={styles.fab}
            onPress={() => router.push(`/task/new?date=${selectedDate}`)}
          >
            <Text style={styles.fabIcon}>+</Text>
          </Pressable>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  monthNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  todayButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  todayButtonText: {
    color: colors.textSecondary,
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
  },
  searchIcon: {
    color: colors.textPrimary,
    fontSize: 20,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: typography.body.fontSize,
  },
  searchCancel: {
    paddingHorizontal: spacing.xs,
  },
  searchCancelText: {
    color: colors.textSecondary,
    fontSize: typography.body.fontSize,
  },
  navButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navArrow: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '300',
  },
  monthLabel: {
    color: colors.textPrimary,
    fontSize: typography.heading.fontSize,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  listHeader: {
    marginBottom: spacing.sm,
  },
  listHeaderText: {
    color: colors.textSecondary,
    fontSize: typography.label.fontSize,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listContent: {
    paddingBottom: 100,
  },
  emptyState: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textTertiary,
    fontSize: typography.body.fontSize,
  },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabIcon: {
    color: colors.accentText,
    fontSize: 28,
    fontWeight: '400',
    lineHeight: 30,
  },
});
