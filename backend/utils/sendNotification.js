// PRJ-A65E-0014: Push Notification Service integration (Expo)
// Saves the notification in the DB (shown in NotificationScreen) and,
// if the user has an Expo push token, also sends a push to the phone.

const Notification = require('../models/Notification');

async function sendNotification(user, title, message) {
  if (!user) return;
  try {
    await Notification.create({ user: user._id, title, message });

    if (!user.pushToken || !String(user.pushToken).startsWith('ExponentPushToken')) return;

    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: user.pushToken, sound: 'default', title, body: message }),
    });
  } catch (error) {
    console.error('Notification bhejne mein error:', error.message);
  }
}

module.exports = sendNotification;
