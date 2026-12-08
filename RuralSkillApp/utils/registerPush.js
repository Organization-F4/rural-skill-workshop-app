// PRJ-A65E-0014: Notifications for the React Native CLI app.
// expo-notifications is not available in a bare CLI app, so these are safe no-ops:
// the app still gets in-app notifications (NotificationScreen) from the backend.
// To add real push later: install @react-native-firebase/messaging, get the FCM token
// here and POST it to `${API_URL}/notifications/token`.

export async function registerForPushNotifications() {
  return null;
}

export async function showLocalNotification() {
  // The screen already shows a success message after registering.
}
