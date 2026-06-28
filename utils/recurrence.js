// Each task is stored ONCE in the database (with a start date + a repeat rule).
// This file takes that single stored task and "expands" it into every actual
// calendar date it should appear on, within a given visible range.
//
// Why this approach: it avoids duplicating rows for every future occurrence,
// keeps edits simple (edit the rule once, every future date updates), and
// is the standard way recurring events are modeled.

import { addDays, addMonths, format, isAfter, isBefore, parseISO } from 'date-fns';

const DATE_FMT = 'yyyy-MM-dd';

export function toDateKey(date) {
  return format(date, DATE_FMT);
}

// Returns true if `task` occurs on `dateKey` ('yyyy-MM-dd').
export function taskOccursOn(task, dateKey) {
  const start = parseISO(task.date);
  const target = parseISO(dateKey);

  if (isBefore(target, start)) return false; // never occurs before its start date

  switch (task.repeat) {
    case 'none':
      return task.date === dateKey;

    case 'daily':
      return true; // every day from start date onward

    case 'weekly':
      return start.getDay() === target.getDay();

    case 'monthly':
      return start.getDate() === target.getDate();

    case 'weekdays': {
      // repeatDays is an array like [1,2,3,4,5] for Mon-Fri (0 = Sunday)
      const days = task.repeatDays ?? [];
      return days.includes(target.getDay());
    }

    default:
      return false;
  }
}

// Given a full task list and a specific date, return only the tasks
// that actually occur on that date — sorted by time.
export function getTasksForDate(allTasks, dateKey) {
  return allTasks
    .filter((t) => taskOccursOn(t, dateKey))
    .sort((a, b) => a.time.localeCompare(b.time));
}

// Given a full task list and a visible month, return a map of
// { 'yyyy-MM-dd': taskCount } so the calendar grid can show dots/badges
// without re-scanning the whole list per cell.
export function getTaskCountsForMonth(allTasks, monthDate) {
  const counts = {};
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    const key = toDateKey(d);
    const count = allTasks.filter((t) => taskOccursOn(t, key)).length;
    if (count > 0) counts[key] = count;
  }

  return counts;
}

// Human-readable label for a repeat rule, used in the task form / list.
export function repeatLabel(task) {
  switch (task.repeat) {
    case 'daily':
      return 'Every day';
    case 'weekly':
      return 'Every week';
    case 'monthly':
      return 'Every month';
    case 'weekdays': {
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const days = (task.repeatDays ?? []).sort().map((d) => names[d]);
      return days.join(', ');
    }
    default:
      return 'Does not repeat';
  }
}
