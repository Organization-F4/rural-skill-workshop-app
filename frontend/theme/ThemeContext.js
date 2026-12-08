// App-wide colours, fonts and the Auto / Light / Dark appearance setting.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const FONTS = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
  bold: 'Outfit_700Bold',
};

const shared = {
  turmeric: '#E9A23B', // main accent (+ button, highlights)
  terracotta: '#D9653B',
  leaf: '#4E9F6A',
  sky: '#3E8FC4',
  plum: '#8A5CB8',
  danger: '#D64545',
};

const light = {
  ...shared,
  dark: false,
  bgTop: '#F7F1E5',
  bgBottom: '#DCE8DF',
  text: '#1C2B33',
  subtext: '#5E6B70',
  faint: '#8E989B',
  ink: '#203B45', // dark buttons, active tab, pills
  onInk: '#FFFFFF',
  glass: 'rgba(255,255,255,0.62)',
  glassStrong: 'rgba(255,255,255,0.88)',
  border: 'rgba(255,255,255,0.9)',
  line: 'rgba(28,43,51,0.08)',
  track: 'rgba(28,43,51,0.08)',
  shadow: '#5A6B5F',
  input: 'rgba(255,255,255,0.8)',
};

const dark = {
  ...shared,
  dark: true,
  bgTop: '#141B20',
  bgBottom: '#1B2A27',
  text: '#EEF2F0',
  subtext: '#A7B3B0',
  faint: '#76837F',
  ink: '#E9A23B',
  onInk: '#1C2B33',
  glass: 'rgba(255,255,255,0.07)',
  glassStrong: 'rgba(255,255,255,0.12)',
  border: 'rgba(255,255,255,0.1)',
  line: 'rgba(255,255,255,0.08)',
  track: 'rgba(255,255,255,0.1)',
  shadow: '#000000',
  input: 'rgba(255,255,255,0.08)',
};

const ThemeContext = createContext(null);
const KEY = 'appearance';

export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState('auto'); // 'auto' | 'light' | 'dark'

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v) setModeState(v); }).catch(() => {});
  }, []);

  const setMode = (m) => {
    setModeState(m);
    AsyncStorage.setItem(KEY, m).catch(() => {});
  };

  const value = useMemo(() => {
    const isDark = mode === 'dark' || (mode === 'auto' && system === 'dark');
    return { colors: isDark ? dark : light, mode, setMode, isDark };
  }, [mode, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// Each skill gets its own colour + icon, used for art banners and chips
export const SKILL_STYLE = {
  tailoring: { color: '#C8577A', icon: 'cut-outline', label: 'Tailoring' },
  carpentry: { color: '#B9783F', icon: 'hammer-outline', label: 'Carpentry' },
  'digital literacy': { color: '#3E8FC4', icon: 'phone-portrait-outline', label: 'Digital' },
  farming: { color: '#4E9F6A', icon: 'leaf-outline', label: 'Farming' },
  other: { color: '#8A5CB8', icon: 'sparkles-outline', label: 'Other' },
};
export const skillStyle = (s) => SKILL_STYLE[s] || SKILL_STYLE.other;
