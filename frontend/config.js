// Backend URL.
// Default: the backend deployed on Render (used by the installed APK).
// Local testing on the same Wi-Fi: EXPO_PUBLIC_API_URL=http://<computer-ip>:5000/api npx expo start
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://rural-skill-workshop-app.onrender.com/api';
