// Participant: list of workshops I registered for, with cancel option
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import axios from 'axios';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import AppHeader from '../components/AppHeader';
import { API_URL } from '../config';
import { showMessage, confirmAction, errorMessage, formatDate, isPast } from '../utils/ui';

export default function MyRegistrationsScreen() {
  const navigation = useNavigation();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRegistrations = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/workshops/my-registrations`);
      setRegistrations(res.data.data);
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Registrations load nahi hui'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchRegistrations(); }, [fetchRegistrations]));

  const cancel = async (reg) => {
    const ok = await confirmAction('Registration cancel', `"${reg.workshop.title}" ki registration cancel karni hai?`, 'Cancel karo');
    if (!ok) return;
    try {
      await axios.delete(`${API_URL}/workshops/registrations/${reg._id}`);
      fetchRegistrations();
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Cancel nahi hua'));
    }
  };

  const renderItem = ({ item }) => {
    const w = item.workshop;
    const past = isPast(w.date);
    const attended = item.status === 'attended';
    return (
      <View style={styles.card}>
        <TouchableOpacity onPress={() => navigation.navigate('WorkshopDetails', { workshopId: w._id, workshop: w })}>
          <View style={styles.row}>
            <Text style={styles.title}>{w.title}</Text>
            <Text style={[styles.badge, attended ? styles.badgeAttended : past ? styles.badgePast : styles.badgeUpcoming]}>
              {attended ? 'Attended' : past ? 'Ho gaya' : 'Upcoming'}
            </Text>
          </View>
          <Text style={styles.detail}>🛠 {w.skillType}</Text>
          <Text style={styles.detail}>📍 {w.location}</Text>
          <Text style={styles.detail}>📅 {formatDate(w.date)}</Text>
        </TouchableOpacity>
        {!past && !attended && (
          <TouchableOpacity style={styles.cancelBtn} onPress={() => cancel(item)}>
            <Text style={styles.cancelText}>Cancel registration</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader title="📋 Meri Registrations" />
      {loading ? (
        <ActivityIndicator size="large" color="#2E7D32" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={registrations}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); fetchRegistrations(); }}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>📭</Text>
              <Text style={styles.emptyText}>Aapne abhi kisi workshop mein register nahi kiya.</Text>
              <TouchableOpacity style={styles.browseBtn} onPress={() => navigation.navigate('WorkshopList')}>
                <Text style={styles.browseText}>Workshops dekho</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#2E7D32', elevation: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { fontSize: 16, fontWeight: 'bold', color: '#333', flex: 1, marginBottom: 6 },
  badge: { fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  badgeUpcoming: { backgroundColor: '#E8F5E9', color: '#2E7D32' },
  badgeAttended: { backgroundColor: '#E3F2FD', color: '#1565C0' },
  badgePast: { backgroundColor: '#eee', color: '#777' },
  detail: { fontSize: 13, color: '#666', marginTop: 2 },
  cancelBtn: { marginTop: 12, paddingVertical: 8, borderRadius: 6, alignItems: 'center', borderWidth: 1, borderColor: '#c62828' },
  cancelText: { color: '#c62828', fontWeight: '600', fontSize: 13 },
  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: 20 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, color: '#777', textAlign: 'center' },
  browseBtn: { marginTop: 16, backgroundColor: '#2E7D32', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  browseText: { color: '#fff', fontWeight: '600' },
});
