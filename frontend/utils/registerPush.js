// PRJ-A65E-0014: Push notification setup (Expo)
// - asks permission + creates the Android channel
// - gets the Expo push token and saves it on the backend, so the server can push
//   (registration confirmed, workshop updated/cancelled)
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import axios from 'axios';
import { API_URL } from '../config';

// Changed from the Profile screen (Sound switch)
export const notifySettings = { sound: true };

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: notifySettings.sound,
      shouldSetBadge: false,
    }),
  });
}

/**
 * Call once after login. Never throws.
 * Returns the Expo push token, or null when push is not available
 * (web, simulator, Expo Go on Android, no EAS projectId, permission denied).
 */
export async function registerForPushNotifications() {
  if (Platform.OS === 'web') return null;
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.log('Notification permission nahi mili');
      return null;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    // Remote push needs an EAS projectId (run `npx eas init` once to add it to app.json)
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) {
      console.log('EAS projectId nahi hai: sirf local notifications chalengi');
      return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await axios.post(`${API_URL}/notifications/token`, { pushToken: token });
    console.log('Push token saved ✅');
    return token;
  } catch (error) {
    console.log('Push setup error:', error.message);
    return null;
  }
}

/** PRJ-A65E-0015 + 0016: show a local notification right now. */
export async function showLocalNotification(title, body) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: notifySettings.sound ? 'default' : undefined },
      trigger: null, // null = show immediately
    });
  } catch (error) {
    console.log('Notification show error:', error.message);
  }
}

// Reminder for a registered workshop: 9 AM the day before, or 7 AM on the day.
const reminderId = (workshopId) => `reminder-${workshopId}`;

export async function scheduleReminder(workshop) {
  if (Platform.OS === 'web') return;
  try {
    const day = new Date(workshop.date);
    const dayBefore = new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 9, 0, 0);
    const sameDay = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 7, 0, 0);
    const when = dayBefore > new Date() ? dayBefore : sameDay > new Date() ? sameDay : null;
    if (!when) return;
    await Notifications.scheduleNotificationAsync({
      identifier: reminderId(workshop._id),
      content: {
        title: when === dayBefore ? 'Kal aapka workshop hai 📅' : 'Aaj aapka workshop hai 📅',
        body: `${workshop.title} · ${workshop.location}`,
        sound: notifySettings.sound ? 'default' : undefined,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
    });
  } catch (error) {
    console.log('Reminder error:', error.message);
  }
}

export async function cancelReminder(workshopId) {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(reminderId(workshopId));
  } catch {
    // nothing scheduled
  }
}

export async function cancelAllReminders() {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignore
  }
}
