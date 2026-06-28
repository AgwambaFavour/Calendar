# Calendar

A minimal, offline-first calendar app with task reminders (notifications or
full ringing alarms, your choice per task) and support for recurring tasks.

Built with Expo (React Native) — works on Android and iOS from one codebase.

## What's inside

- `app/index.js` — main screen: monthly calendar grid + task list for the
  selected day
- `app/task/new.js` — add a new task
- `app/task/[id].js` — view, edit, or delete an existing task
- `app/_layout.js` — app startup: sets up the database and notification
  permissions once when the app launches
- `components/CalendarGrid.js` — the calendar grid itself
- `components/TaskRow.js` — a single task row in the list, with swipe-to-delete
  and a past-due indicator
- `components/TaskForm.js` — shared form used by both the "new task" and
  "edit task" screens
- `utils/database.js` — local SQLite storage (fully offline, no server)
- `utils/recurrence.js` — figures out which dates a recurring task falls on
- `utils/notifications.js` — schedules the actual notification/alarm
- `constants/theme.js` — every color/spacing value in the app lives here

## How to run it

You should already have Node.js installed and a project folder created with
`npx create-expo-app`. To use these files:

1. Copy every file from this project into your `task-reminder-app` folder
   (or whatever you named it), overwriting what's there.
2. Open a terminal in that folder and install the dependencies:

   ```
   npm install
   ```

3. Start the app:

   ```
   npx expo start
   ```

4. Scan the QR code with the **Expo Go** app on your phone.

## Important: testing the alarm feature

A few things only show up correctly on a **real phone**, not in any
simulator:

- **Notification permission prompt** — the app will ask for permission the
  first time it opens. Allow it, or reminders won't fire at all.
- **"Alarms & reminders" Android setting** — for the alarm-style reminder to
  truly bypass silent mode, Android may ask you to separately enable this in
  system settings (Settings → Apps → Calendar → Alarms & reminders). If this
  is denied, the alarm reminder still fires, just as a loud notification
  instead of a true ringing alarm.
- **Expo Go limitation** — Expo Go (the app you scan the QR code with) can
  schedule and show notifications, but for the *most* reliable alarm-style
  behavior in a real shipped app, you'd eventually want to create a
  "development build" (a custom version of Expo Go made just for your app).
  This isn't needed yet — for now, regular Expo Go is enough to build and
  test everything.

## Next steps once this is working

- Test creating a task with a notification reminder a couple minutes in
  the future, confirm it fires.
- Test creating a task with an alarm reminder, put your phone on silent,
  confirm it still rings.
- Once you're happy with it, we can package it into a real installable
  `.apk` file using `eas build`.
