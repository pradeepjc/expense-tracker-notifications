/**
 * Local notifications for the Expense Tracker app.
 *
 * All notification logic lives in this module so screens only call simple
 * helpers. Everything here is a *local* notification: it is created and
 * scheduled on the device itself (no server / push token needed), which is
 * why it works inside Expo Go.
 *
 * Features:
 *  1. Permission + Android channel setup when the app starts.
 *  2. A repeating daily reminder (8:00 PM) to log the day's expenses.
 *  3. An instant confirmation when an expense is added, updated or deleted.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Android 8+ requires every notification to belong to a channel. Users can
// manage this channel ("Expense notifications") in the system settings.
const CHANNEL_ID = 'expenses';

// Fixed id for the daily reminder so it can be replaced rather than duplicated.
const DAILY_REMINDER_ID = 'daily-expense-reminder';
const DAILY_REMINDER_HOUR = 20; // 8:00 PM, device local time
const DAILY_REMINDER_MINUTE = 0;

// Titles for each kind of expense change, keyed by the `action` argument
// passed to notifyExpenseChangeAsync().
const EXPENSE_TITLES = {
  added: 'Expense added ✅',
  updated: 'Expense updated ✏️',
  deleted: 'Expense deleted 🗑️',
};

// By default, notifications are NOT shown while the app is open. This handler
// tells Expo to display them as a banner (and in the notification list) even
// when the app is in the foreground, so the user sees the confirmation
// immediately after saving an expense.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, // heads-up banner at the top of the screen
    shouldShowList: true, // keep it in the notification shade
    shouldPlaySound: true,
    shouldSetBadge: false, // the app doesn't use an icon badge count
  }),
});

/**
 * Prepares the device to receive notifications. Call once when the app starts.
 *
 * - Android: creates (or updates) the notification channel.
 * - Checks the current permission and only shows the system permission
 *   prompt if it hasn't been granted yet.
 *
 * @returns {Promise<boolean>} true if notifications are allowed.
 */
export async function setupNotificationsAsync() {
  // Local notifications aren't supported in the web build.
  if (Platform.OS === 'web') {
    return false;
  }

  // The channel must exist before any notification is shown on Android.
  // Calling this again is safe: it just updates the existing channel.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Expense notifications',
      importance: Notifications.AndroidImportance.HIGH, // allows heads-up banners
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  // Don't prompt again if the user already granted permission.
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') {
    return true;
  }

  // Shows the OS dialog ("Allow ... to send you notifications?").
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Schedules a reminder that repeats every day at 8:00 PM, asking the user to
 * log the day's expenses.
 *
 * Scheduling with the same `identifier` replaces any existing reminder, so
 * calling this on every app launch never creates duplicates.
 */
export async function scheduleDailyReminderAsync() {
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_REMINDER_ID,
    content: {
      title: 'Did you spend anything today? 💸',
      body: "Take a moment to log today's expenses.",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: DAILY_REMINDER_HOUR,
      minute: DAILY_REMINDER_MINUTE,
      channelId: CHANNEL_ID, // Android: deliver on our expenses channel
    },
  });
}

/**
 * Immediately shows a notification confirming an expense change,
 * e.g. "Expense added ✅ — Lunch — $12.50".
 *
 * Errors are caught and logged instead of thrown, so a notification problem
 * (such as permission being denied) can never stop an expense from saving.
 *
 * @param {'added' | 'updated' | 'deleted'} action What happened to the expense.
 * @param {{ description: string, amount: number }} expense The expense data.
 */
export async function notifyExpenseChangeAsync(action, expense) {
  if (Platform.OS === 'web' || !expense) {
    return;
  }

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: EXPENSE_TITLES[action],
        body: `${expense.description} — $${expense.amount.toFixed(2)}`,
      },
      // No time-based trigger means "show it now". On Android we still pass
      // the channel id so the notification uses our high-importance channel.
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL_ID } : null,
    });
  } catch (error) {
    console.warn('Could not show expense notification:', error);
  }
}
