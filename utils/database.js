// Local, offline-only storage using expo-sqlite.
// No server, no internet required — everything lives on the device.

import * as SQLite from 'expo-sqlite';

let db;

// Opens (or creates) the database file and makes sure our table exists.
// Call this once when the app starts.
export async function initDatabase() {
  db = await SQLite.openDatabaseAsync('calendar.db');

  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      notes TEXT,
      date TEXT NOT NULL,            -- 'YYYY-MM-DD' for the FIRST occurrence
      time TEXT NOT NULL,            -- 'HH:mm' 24-hour
      repeat TEXT NOT NULL DEFAULT 'none',  -- none | daily | weekly | monthly | weekdays
      repeatDays TEXT,               -- JSON array of weekday numbers [0-6] when repeat = 'weekdays'
      reminderType TEXT NOT NULL DEFAULT 'notification', -- notification | alarm
      notificationId TEXT,           -- id returned by expo-notifications, so we can cancel it
      isDone INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );
  `);

  return db;
}

export function getDb() {
  if (!db) throw new Error('Database not initialized — call initDatabase() first.');
  return db;
}

// --- CRUD helpers -----------------------------------------------------

export async function insertTask(task) {
  await db.runAsync(
    `INSERT INTO tasks
      (id, title, notes, date, time, repeat, repeatDays, reminderType, notificationId, isDone, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      task.id,
      task.title,
      task.notes ?? '',
      task.date,
      task.time,
      task.repeat ?? 'none',
      task.repeatDays ? JSON.stringify(task.repeatDays) : null,
      task.reminderType ?? 'notification',
      task.notificationId ?? null,
      task.isDone ? 1 : 0,
      new Date().toISOString(),
    ]
  );
}

export async function updateTask(task) {
  await db.runAsync(
    `UPDATE tasks SET
      title = ?, notes = ?, date = ?, time = ?, repeat = ?, repeatDays = ?,
      reminderType = ?, notificationId = ?, isDone = ?
     WHERE id = ?`,
    [
      task.title,
      task.notes ?? '',
      task.date,
      task.time,
      task.repeat ?? 'none',
      task.repeatDays ? JSON.stringify(task.repeatDays) : null,
      task.reminderType ?? 'notification',
      task.notificationId ?? null,
      task.isDone ? 1 : 0,
      task.id,
    ]
  );
}

export async function deleteTask(id) {
  await db.runAsync(`DELETE FROM tasks WHERE id = ?`, [id]);
}

export async function toggleTaskDone(id, isDone) {
  await db.runAsync(`UPDATE tasks SET isDone = ? WHERE id = ?`, [isDone ? 1 : 0, id]);
}

// Returns ALL tasks (we expand recurrence on the client side in utils/recurrence.js)
export async function getAllTasks() {
  const rows = await db.getAllAsync(`SELECT * FROM tasks ORDER BY time ASC`);
  return rows.map(parseTaskRow);
}

export async function getTaskById(id) {
  const row = await db.getFirstAsync(`SELECT * FROM tasks WHERE id = ?`, [id]);
  return row ? parseTaskRow(row) : null;
}

function parseTaskRow(row) {
  return {
    ...row,
    isDone: !!row.isDone,
    repeatDays: row.repeatDays ? JSON.parse(row.repeatDays) : null,
  };
}
