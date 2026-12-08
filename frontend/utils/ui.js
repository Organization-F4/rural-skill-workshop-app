// Small cross-platform helpers.
// Alert.alert with buttons does nothing on web (react-native-web), so use the browser dialogs there.
import { Alert, Platform } from 'react-native';

export const showMessage = (title, message = '') => {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
};

// Resolves true when the user confirms
export const confirmAction = (title, message, confirmText = 'OK') =>
  new Promise((resolve) => {
    if (Platform.OS === 'web') {
      resolve(window.confirm(`${title}\n\n${message}`));
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });

export const errorMessage = (err, fallback) =>
  err?.response?.data?.message || (err?.request && !err?.response ? 'Server se connect nahi ho paya' : fallback);

export const SKILLS = ['tailoring', 'carpentry', 'digital literacy', 'farming', 'other'];

export const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// YYYY-MM-DD for date inputs
export const toInputDate = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Returns an error message or null
export const validateDateInput = (text) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return 'Date YYYY-MM-DD format mein daalo (jaise 2026-12-25).';
  const d = new Date(`${text}T00:00:00`);
  if (Number.isNaN(d.getTime()) || toInputDate(d) !== text) return 'Yeh date sahi nahi hai.';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (d < today) return 'Date past mein nahi ho sakti.';
  return null;
};

export const isPast = (date) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(date) < today;
};
