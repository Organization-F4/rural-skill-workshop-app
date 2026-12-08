import React from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { ThemeProvider } from './theme/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { PrefsProvider } from './utils/prefs';
import AppNavigator from './navigation/AppNavigator';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold });

  // Wait for the fonts (or fall back to system fonts if they fail to load)
  if (!fontsLoaded && !fontError) return <View style={{ flex: 1, backgroundColor: '#F7F1E5' }} />;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <PrefsProvider>
            <DataProvider>
              <AppNavigator />
            </DataProvider>
          </PrefsProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
