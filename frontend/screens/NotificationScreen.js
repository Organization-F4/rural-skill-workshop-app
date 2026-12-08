// PRJ-A65E-0043: Notification Center UI
// PRJ-A65E-0044: Fetch notifications
// PRJ-A65E-0045: Mark as read
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import axios from 'axios';
import { useFocusEffect } from '@react-navigation/native';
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

export default function NotificationScreen() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/notifications`);
      setNotifications(res.data.data);
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Notifications load nahi hui'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchNotifications(); }, [fetchNotifications]));

  const markAsRead = async (id) => {
    // Optimistic update: feels instant on slow rural networks
    setNotifications((list) => list.map((n) => (n._id === id ? { ...n, read: true } : n)));
    try {
      await axios.patch(`${API_URL}/notifications/${id}/read`);
    } catch {
      fetchNotifications();
    }
  };

  const markAllRead = async () => {
    setNotifications((list) => list.map((n) => ({ ...n, read: true })));
    try {
      await axios.patch(`${API_URL}/notifications/read-all`);
    } catch {
      fetchNotifications();
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <View style={styles.container}>
      <AppHeader title="🔔 Notifications" showBell={false} />
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#2E7D32" /></View>
      ) : (
        <View style={styles.body}>
          <View style={styles.topRow}>
            <Text style={styles.count}>{unreadCount} unread</Text>
            {unreadCount > 0 && (
              <TouchableOpacity onPress={markAllRead}>
                <Text style={styles.readAll}>Sab read karo</Text>
              </TouchableOpacity>
            )}
          </View>
          <FlatList
            data={notifications}
            keyExtractor={(item) => item._id}
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchNotifications(); }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.card, item.read ? styles.readCard : styles.unreadCard]}
                onPress={() => !item.read && markAsRead(item._id)}
              >
                <View style={styles.row}>
                  <Text style={styles.notifTitle}>{item.title}</Text>
                  {!item.read && <View style={styles.dot} />}
                </View>
                <Text style={styles.message}>{item.message}</Text>
                <Text style={styles.time}>{timeAgo(item.createdAt)}{!item.read ? '  ·  Tap to mark as read' : ''}</Text>
              </TouchableOpacity>
            )}
            ListEmptyComponent={<Text style={styles.empty}>Koi notification nahi hai</Text>}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  body: { flex: 1, padding: 20 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  count: { fontSize: 14, color: '#FF9800', fontWeight: 'bold' },
  readAll: { fontSize: 14, color: '#2E7D32', fontWeight: '600' },
  card: { padding: 15, borderRadius: 10, marginBottom: 12 },
  unreadCard: { backgroundColor: '#E8F5E9', borderLeftWidth: 4, borderLeftColor: '#2E7D32' },
  readCard: { backgroundColor: '#f5f5f5', borderLeftWidth: 4, borderLeftColor: '#ccc' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  notifTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2E7D32' },
  message: { fontSize: 14, color: '#666', marginTop: 5 },
  time: { fontSize: 11, color: '#888', marginTop: 6, fontStyle: 'italic' },
  empty: { textAlign: 'center', color: '#999', marginTop: 40 }
});
