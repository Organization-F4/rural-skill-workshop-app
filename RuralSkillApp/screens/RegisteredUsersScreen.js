// PRJ-A65E-0008: Registered users list
// PRJ-A65E-0009: Attendance toggle
// PRJ-A65E-0010: Save attendance
// PRJ-A65E-0034/0035: Attendance summary
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import axios from 'axios';
import AppHeader from '../components/AppHeader';
import { API_URL } from '../config';
import { showMessage, errorMessage, formatDate } from '../utils/ui';

export default function RegisteredUsersScreen({ route }) {
  const workshop = route.params?.workshop;
  const workshopId = workshop?._id;
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [regs, sum] = await Promise.all([
        axios.get(`${API_URL}/workshops/${workshopId}/registrations`),
        axios.get(`${API_URL}/workshops/${workshopId}/attendance-summary`),
      ]);
      setUsers(regs.data.data);
      setSummary(sum.data.data);
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Registrations load nahi hui'));
    } finally {
      setLoading(false);
    }
  }, [workshopId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const toggleAttendance = async (regId, currentStatus) => {
    const newStatus = currentStatus === 'attended' ? 'registered' : 'attended';
    setUpdatingId(regId);
    try {
      await axios.patch(`${API_URL}/workshops/registrations/${regId}/attendance`, { status: newStatus });
      await fetchData();
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Update nahi hua'));
    } finally {
      setUpdatingId(null);
    }
  };

  const header = (
    <>
      <Text style={styles.subtitle}>{workshop?.title}</Text>
      {workshop?.date && <Text style={styles.date}>📅 {formatDate(workshop.date)}  ·  📍 {workshop.location}</Text>}
      {summary && (
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{summary.total}/{summary.maxParticipants}</Text>
            <Text style={styles.summaryLabel}>Registered</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{summary.attended}</Text>
            <Text style={styles.summaryLabel}>Present</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{summary.notAttended}</Text>
            <Text style={styles.summaryLabel}>Absent</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{summary.attendanceRate}%</Text>
            <Text style={styles.summaryLabel}>Attendance</Text>
          </View>
        </View>
      )}
    </>
  );

  return (
    <View style={styles.container}>
      <AppHeader title="Registered Users" />
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#2E7D32" /></View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={header}
          contentContainerStyle={styles.body}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.name}>{item.user?.name}</Text>
              <Text style={styles.email}>{item.user?.email}</Text>
              <Text style={styles.location}>📍 {item.user?.location}{item.user?.phone ? `   📞 ${item.user.phone}` : ''}</Text>
              <TouchableOpacity
                style={[styles.toggleBtn, item.status === 'attended' ? styles.presentBtn : styles.absentBtn]}
                onPress={() => toggleAttendance(item._id, item.status)}
                disabled={updatingId === item._id}
              >
                {updatingId === item._id ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.toggleText}>
                    {item.status === 'attended' ? '✓ Present (tap to undo)' : 'Mark Present'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>Koi registration nahi hai</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  body: { padding: 20 },
  subtitle: { fontSize: 18, fontWeight: 'bold', color: '#2E7D32' },
  date: { fontSize: 13, color: '#666', marginTop: 4 },
  summaryRow: { flexDirection: 'row', gap: 8, marginVertical: 16 },
  summaryCard: { flex: 1, backgroundColor: '#E8F5E9', padding: 10, borderRadius: 8, alignItems: 'center' },
  summaryNum: { fontSize: 18, fontWeight: 'bold', color: '#2E7D32' },
  summaryLabel: { fontSize: 11, color: '#555', marginTop: 2 },
  card: { backgroundColor: '#f5f5f5', padding: 15, borderRadius: 10, marginBottom: 12, borderLeftWidth: 4, borderLeftColor: '#2E7D32' },
  name: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  email: { fontSize: 14, color: '#666', marginTop: 2 },
  location: { fontSize: 13, color: '#888', marginTop: 2 },
  toggleBtn: { marginTop: 10, paddingVertical: 8, borderRadius: 8, alignItems: 'center', minHeight: 36, justifyContent: 'center' },
  presentBtn: { backgroundColor: '#2E7D32' },
  absentBtn: { backgroundColor: '#FF9800' },
  toggleText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  empty: { textAlign: 'center', color: '#999', marginTop: 40 }
});
