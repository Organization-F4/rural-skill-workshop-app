import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../config';
import { registerForPushNotifications } from '../utils/registerPush';

const AuthContext = createContext(null);

// 60 s: the free Render server can take up to a minute to wake up
axios.defaults.timeout = 60000;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const startSession = async (newToken, newUser) => {
    await AsyncStorage.setItem('token', newToken);
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    setToken(newToken);
    setUser(newUser);
    registerForPushNotifications(); // PRJ-A65E-0014: never throws, runs in background
  };

  useEffect(() => {
    const loadUser = async () => {
      try {
        const savedToken = await AsyncStorage.getItem('token');
        if (savedToken) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
          const res = await axios.get(`${API_URL}/auth/me`);
          setUser(res.data.user);
          setToken(savedToken);
        }
      } catch (err) {
        // Only forget the token when the server says it is bad, not when offline
        if (err.response?.status === 401) {
          await AsyncStorage.removeItem('token');
          delete axios.defaults.headers.common['Authorization'];
        }
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  // Logged out automatically if any API call says the token expired
  useEffect(() => {
    const id = axios.interceptors.response.use(
      (res) => res,
      async (err) => {
        const url = err.config?.url || '';
        if (err.response?.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
          await AsyncStorage.removeItem('token');
          delete axios.defaults.headers.common['Authorization'];
          setToken(null);
          setUser(null);
        }
        return Promise.reject(err);
      }
    );
    return () => axios.interceptors.response.eject(id);
  }, []);

  const register = async ({ name, email, password, role, location, phone, organizerCode }) => {
    const res = await axios.post(`${API_URL}/auth/register`, { name, email, password, role, location, phone, organizerCode });
    await startSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const login = async (email, password) => {
    const res = await axios.post(`${API_URL}/auth/login`, { email, password });
    await startSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await axios.delete(`${API_URL}/notifications/token`); // stop pushes to this phone
    } catch {
      // ignore: logout must work offline too
    }
    await AsyncStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
