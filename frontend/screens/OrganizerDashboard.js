// PRJ-A65E-0037: Design dashboard layout
// PRJ-A65E-0038: Fetch organizer workshops
// PRJ-A65E-0039: Display summary stats
// PRJ-A65E-0011: Edit/Delete buttons
import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import axios from 'axios';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AppHeader from '../components/AppHeader';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config';
import { showMessage, confirmAction, errorMessage, formatDate, isPast } from '../utils/ui';

export default function OrganizerDashboard() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchWorkshops = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/workshops/my`);
      setWorkshops(res.data.data);
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Workshops load nahi ho sake.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchWorkshops(); }, [fetchWorkshops]));

  const handleDelete = async (workshop) => {
    const ok = await confirmAction(
      'Delete Workshop',
      `"${workshop.title}" delete karna hai? ${workshop.registeredCount || 0} registered logon ko notification jayega.`,
      'Delete'
    );
    if (!ok) return;
    try {
      await axios.delete(`${API_URL}/workshops/${workshop._id}`);
      fetchWorkshops();
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Delete nahi hua'));
    }
  };

  const totalWorkshops = workshops.length;
  const upcomingWorkshops = workshops.filter((w) => !isPast(w.date)).length;
  const totalRegistrations = workshops.reduce((sum, w) => sum + (w.registeredCount || 0), 0);

  const header = (
    <>
      <Text style={styles.welcome}>Welcome, {user?.name}! 👋</Text>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{totalWorkshops}</Text>
          <Text style={styles.statLabel}>Total Workshops</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{upcomingWorkshops}</Text>
          <Text style={styles.statLabel}>Upcoming</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{totalRegistrations}</Text>
          <Text style={styles.statLabel}>Registrations</Text>
        </View>
      </View>
      <Text style={styles.sectionTitle}>Aapke Workshops</Text>
    </>
  );

  const renderItem = ({ item }) => {
    const past = isPast(item.date);
    return (
      <View style={[styles.card, past && styles.cardPast]}>
        <TouchableOpacity onPress={() => navigation.navigate('RegisteredUsers', { workshop: item })}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            {past && <Text style={styles.pastBadge}>Ho gaya</Text>}
          </View>
          <Text style={styles.cardDetail}>🛠 {item.skillType}</Text>
          <Text style={styles.cardDetail}>📍 {item.location}</Text>
          <Text style={styles.cardDetail}>📅 {formatDate(item.date)}</Text>
          <Text style={styles.cardDetail}>👥 {item.registeredCount || 0} / {item.maxParticipants} registered</Text>
          <Text style={styles.tapHint}>Registrations & attendance →</Text>
        </TouchableOpacity>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.editBtn} onPress={() => navigation.navigate('EditWorkshop', { workshop: item })}>
            <Text style={styles.actionText}>✏️ Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
            <Text style={styles.actionText}>🗑 Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader title="Organizer Dashboard" />

      <TouchableOpacity style={styles.createBtn} onPress={() => navigation.navigate('CreateWorkshop')}>
        <Text style={styles.createBtnText}>➕ Create New Workshop</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator size="large" color="#2E7D32" style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={workshops}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          ListHeaderComponent={header}
          ListEmptyComponent={<Text style={styles.empty}>Abhi koi workshop nahi hai. Upar button se banao.</Text>}
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); fetchWorkshops(); }}
          contentContainerStyle={styles.content}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  createBtn: { backgroundColor: '#2E7D32', margin: 16, marginBottom: 0, padding: 14, borderRadius: 8, alignItems: 'center' },
  createBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  content: { padding: 16 },
  welcome: { fontSize: 16, color: '#555', marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: '#fff', padding: 14, borderRadius: 10, alignItems: 'center', elevation: 2 },
  statNum: { fontSize: 26, fontWeight: 'bold', color: '#2E7D32' },
  statLabel: { fontSize: 12, color: '#888', marginTop: 4, textAlign: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  empty: { textAlign: 'center', color: '#888', marginTop: 30, fontSize: 15 },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#2E7D32', elevation: 1 },
  cardPast: { borderLeftColor: '#9E9E9E', opacity: 0.85 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 6, flex: 1 },
  pastBadge: { fontSize: 11, color: '#777', backgroundColor: '#eee', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden', alignSelf: 'flex-start' },
  cardDetail: { fontSize: 13, color: '#666', marginTop: 2 },
  tapHint: { fontSize: 12, color: '#2E7D32', marginTop: 8, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 10 },
  editBtn: { flex: 1, backgroundColor: '#1565C0', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  deleteBtn: { flex: 1, backgroundColor: '#c62828', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  actionText: { color: '#fff', fontWeight: '600', fontSize: 13 },
});
