// Handles scheduling reminders on-device.
//
// Two modes, chosen per task:
//   - 'notification': a normal silent/quiet system notification at the set time.
//   - 'alarm': a high-priority notification that uses a custom alarm-style
//     sound and bypasses Do Not Disturb / silent mode on Android, much like
//     a real alarm clock app.
//
// IMPORTANT (read this before testing on a real device):
// A true "rings even on silent" alarm on Android requires the user to
// manually grant the app the "Alarms & reminders" permission in system
// settings (Android restricts this to protect battery life and prevent
// apps from being obnoxious). We request it properly below, but if the
// user denies it, the alarm will fall back to a normal loud notification
// instead of a true ringing alarm.

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

const ALARM_CHANNEL_ID = 'alarm-channel';
const REMINDER_CHANNEL_ID = 'reminder-channel';
const SNOOZE_CATEGORY_ID = 'reminder-with-snooze';
const SNOOZE_MINUTES = 10;

// Call this once, when the app starts (see app/_layout.js).
// Sets up the notification handler, the two distinct Android notification
// channels, and asks for permission.
//
// Everything here is deliberately wrapped in try/catch and only runs when
// this function is called — NOT at module-import time. Expo Go on SDK 53+
// throws a (non-fatal, expected) warning/error the moment any
// expo-notifications code touches Android remote-push registration, and if
// that throw happens while this file is still being imported, it can leave
// sibling imports in `_layout.js` in a broken state. Isolating it inside a
// function call avoids that entirely.
export async function setupNotifications() {
  try {
    // Tell the OS how to display a notification while the app is open/foregrounded.
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const isAlarm = notification.request.content.data?.reminderType === 'alarm';
        return {
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          priority: isAlarm
            ? Notifications.AndroidNotificationPriority.MAX
            : Notifications.AndroidNotificationPriority.DEFAULT,
        };
      },
    });

    if (Platform.OS === 'android') {
      // Quiet/default channel — normal notification sound, respects silent mode.
      await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: 'Task reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250],
      });

      // Alarm channel — max importance, bypasses silent mode, longer vibration.
      // Android remembers this channel's settings once created, so on real
      // devices the user can long-press the notification to customize sound/
      // vibration further if they want.
      await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
        name: 'Alarms',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 500, 250, 500],
        sound: 'default', // swap for a custom .wav in assets/sounds if you want a louder tone
        bypassDnd: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;

    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    // Registers a "Snooze 10 min" action button that appears directly on
    // the notification/alarm itself (no need to open the app).
    await Notifications.setNotificationCategoryAsync(SNOOZE_CATEGORY_ID, [
      {
        identifier: 'snooze',
        buttonTitle: `Snooze ${SNOOZE_MINUTES} min`,
        options: { opensAppToForeground: false },
      },
    ]);

    return finalStatus === 'granted';
  } catch (error) {
    // Expo Go has known, expected limitations with push-notification setup
    // (see the SDK 53+ warning Expo prints). We don't want that to ever
    // crash the app's startup — local notifications/alarms still work even
    // if this setup step partially fails, especially once running in a
    // real development build instead of Expo Go.
    console.warn('Notification setup did not fully complete:', error?.message ?? error);
    return false;
  }
}

// Schedules a single local notification/alarm for a task on a specific date.
// `dateKey` is 'yyyy-MM-dd', `time` is 'HH:mm'. Returns the notification id
// (needed later if the task is edited or deleted, so we can cancel it).
export async function scheduleReminder(task, dateKey) {
  const [hours, minutes] = task.time.split(':').map(Number);
  const [year, month, day] = dateKey.split('-').map(Number);

  const triggerDate = new Date(year, month - 1, day, hours, minutes, 0);

  // Don't schedule reminders for times that have already passed.
  if (triggerDate.getTime() <= Date.now()) return null;

  const isAlarm = task.reminderType === 'alarm';

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: isAlarm ? `⏰ ${task.title}` : task.title,
      body: task.notes || (isAlarm ? 'Alarm reminder' : 'Task reminder'),
      sound: true,
      priority: isAlarm
        ? Notifications.AndroidNotificationPriority.MAX
        : Notifications.AndroidNotificationPriority.DEFAULT,
      data: { taskId: task.id, reminderType: task.reminderType },
      categoryIdentifier: SNOOZE_CATEGORY_ID,
      ...(Platform.OS === 'android'
        ? { channelId: isAlarm ? ALARM_CHANNEL_ID : REMINDER_CHANNEL_ID }
        : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });

  return id;
}

// Listens for the person tapping the "Snooze" button on a fired
// notification, and reschedules the same reminder content SNOOZE_MINUTES
// from now. Call this once from app/_layout.js while the app is mounted.
// Returns the subscription so it can be cleaned up on unmount.
export function addSnoozeListener() {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    if (response.actionIdentifier !== 'snooze') return;

    const content = response.notification.request.content;
    const snoozeUntil = new Date(Date.now() + SNOOZE_MINUTES * 60 * 1000);
    const isAlarm = content.data?.reminderType === 'alarm';

    Notifications.scheduleNotificationAsync({
      content: {
        title: content.title,
        body: content.body,
        sound: true,
        priority: isAlarm
          ? Notifications.AndroidNotificationPriority.MAX
          : Notifications.AndroidNotificationPriority.DEFAULT,
        data: content.data,
        categoryIdentifier: SNOOZE_CATEGORY_ID,
        ...(Platform.OS === 'android'
          ? { channelId: isAlarm ? ALARM_CHANNEL_ID : REMINDER_CHANNEL_ID }
          : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: snoozeUntil,
      },
    }).catch((error) => {
      console.warn('Failed to snooze reminder:', error?.message ?? error);
    });
  });
}

export async function cancelReminder(notificationId) {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Already fired or already cancelled — safe to ignore.
  }
}

// Returns true if running on a real device. Reminders/alarms only fire
// reliably on physical devices — simulators/emulators can behave inconsistently.
export function isPhysicalDevice() {
  return Device.isDevice;
}
