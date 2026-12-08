// Settings kept on this phone only (AsyncStorage): saved workshops, sound,
// reminders and favourite skills. Small hook so any screen can read/update them.
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notifySettings, cancelAllReminders } from './registerPush';

const KEY = 'prefs_v1';
const DEFAULTS = { saved: [], sound: true, reminders: true, interests: [] };

const PrefsContext = createContext(null);

export function PrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => { if (v) setPrefs({ ...DEFAULTS, ...JSON.parse(v) }); })
      .catch(() => {});
  }, []);

  // keep the notification handler in step with the Sound switch
  useEffect(() => { notifySettings.sound = prefs.sound; }, [prefs.sound]);

  const update = useCallback((patch) => {
    setPrefs((p) => {
      const next = { ...p, ...(typeof patch === 'function' ? patch(p) : patch) };
      if (p.reminders && !next.reminders) cancelAllReminders(); // reminders switched off
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const toggleSaved = useCallback((id) => {
    update((p) => ({ saved: p.saved.includes(id) ? p.saved.filter((x) => x !== id) : [...p.saved, id] }));
  }, [update]);

  const clear = useCallback(() => {
    setPrefs(DEFAULTS);
    AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);

  return <PrefsContext.Provider value={{ prefs, update, toggleSaved, clear }}>{children}</PrefsContext.Provider>;
}

export const usePrefs = () => useContext(PrefsContext);
