// PRJ-A65E-0014: Push notification setup (Expo)
// - asks permission + creates the Android channel
// - gets the Expo push token and saves it on the backend, so the server can push
//   (registration confirmed, workshop updated/cancelled)
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import axios from 'axios';
import { API_URL } from '../config';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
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
      content: { title, body, sound: 'default' },
      trigger: null, // null = show immediately
    });
  } catch (error) {
    console.log('Notification show error:', error.message);
  }
}
