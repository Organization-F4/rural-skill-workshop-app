// PRJ-A65E-0043: Notification Center UI
// PRJ-A65E-0044: Fetch notifications
// PRJ-A65E-0045: Mark as read
import React, { useState, useCallback } from 'react';
import { RefreshControl, View } from 'react-native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { useData } from '../context/DataContext';
import { Screen, Glass, T, FadeUp, Loading, EmptyState, PressScale, Chip } from '../components/kit';
import AppHeader from '../components/AppHeader';
import { API_URL } from '../config';
import { showMessage, errorMessage } from '../utils/ui';

const timeAgo = (date) => {
  const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 1) return 'abhi';
  if (mins < 60) return `${mins} min pehle`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ghante pehle`;
  return `${Math.floor(hrs / 24)} din pehle`;
};

// Pick an icon from the notification text
const iconFor = (title = '') => {
  const t = title.toLowerCase();
  if (t.includes('cancel') || t.includes('delete')) return ['close-circle', '#D64545'];
  if (t.includes('update') || t.includes('badl')) return ['create', '#3E8FC4'];
  if (t.includes('confirm') || t.includes('register')) return ['checkmark-circle', '#4E9F6A'];
  return ['notifications', '#E9A23B'];
};

export default function NotificationScreen() {
  const { colors } = useTheme();
  const { setUnread } = useData();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/notifications`);
      setNotifications(res.data.data);
      setUnread(res.data.unread || 0);
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Notifications load nahi hui'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUnread]);

  useFocusEffect(useCallback(() => { fetchNotifications(); }, [fetchNotifications]));

  const markAsRead = async (id) => {
    // Optimistic update: feels instant on slow rural networks
    setNotifications((list) => list.map((n) => (n._id === id ? { ...n, read: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
    try {
      await axios.patch(`${API_URL}/notifications/${id}/read`);
    } catch {
      fetchNotifications();
    }
  };

  const markAllRead = async () => {
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
    try {
      await axios.patch(`${API_URL}/notifications/read-all`);
    } catch {
      fetchNotifications();
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Screen tabBarSpace={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchNotifications(); }} tintColor={colors.text} />}>
      <AppHeader title="Notifications" showBell={false} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <T weight="semibold" size={15}>{unreadCount} unread</T>
        {unreadCount > 0 ? <Chip label="Sab read karo" icon="checkmark-done" onPress={markAllRead} /> : null}
      </View>
      {loading ? (
        <Loading />
      ) : notifications.length === 0 ? (
        <EmptyState icon="notifications-off-outline" title="Koi notification nahi hai" text="Registration, badlaav aur cancel ki khabar yahan aayegi." />
      ) : (
        notifications.map((n, i) => {
          const [icon, tint] = iconFor(n.title);
          return (
            <FadeUp key={n._id} delay={Math.min(i, 10) * 40}>
              <PressScale onPress={() => !n.read && markAsRead(n._id)} scaleTo={0.98} accessibilityLabel={n.title}>
                <Glass strong={!n.read} style={{ padding: 14, marginBottom: 10, flexDirection: 'row', borderRadius: 20, opacity: n.read ? 0.75 : 1 }}>
                  <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: tint, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <Ionicons name={icon} size={20} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <T weight="semibold" size={15} style={{ flex: 1 }}>{n.title}</T>
                      {!n.read ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.terracotta, marginLeft: 8 }} /> : null}
                    </View>
                    <T size={13} color={colors.subtext} style={{ marginTop: 3, lineHeight: 19 }}>{n.message}</T>
                    <T size={11} color={colors.faint} style={{ marginTop: 6 }}>{timeAgo(n.createdAt)}{!n.read ? ' · tap karke read karo' : ''}</T>
                  </View>
                </Glass>
              </PressScale>
            </FadeUp>
          );
        })
      )}
    </Screen>
  );
}
