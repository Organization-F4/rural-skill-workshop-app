import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, TextInput, FlatList, StyleSheet,
  ActivityIndicator, TouchableOpacity, ScrollView,
} from 'react-native';
import axios from 'axios';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AppHeader from '../components/AppHeader';
import { API_URL } from '../config';
import { SKILLS, formatDate, errorMessage } from '../utils/ui';

export default function WorkshopListScreen() {
  const navigation = useNavigation();
  const [workshops, setWorkshops] = useState([]);
  const [search, setSearch] = useState('');
  const [skill, setSkill] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const fetchWorkshops = useCallback(async ({ silent = false } = {}) => {
    const id = ++requestId.current; // ignore answers of older, slower requests
    if (!silent) setLoading(true);
    try {
      const params = { upcoming: 'true' };
      if (search.trim()) params.search = search.trim();
      if (skill) params.skillType = skill;
      const res = await axios.get(`${API_URL}/workshops`, { params });
      if (id === requestId.current) {
        setWorkshops(res.data.data);
        setError('');
      }
    } catch (err) {
      if (id === requestId.current) {
        setWorkshops([]);
        setError(errorMessage(err, 'Workshops load nahi ho sake.'));
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [search, skill]);

  // Debounced search / filter
  useEffect(() => {
    const timer = setTimeout(() => fetchWorkshops(), 400);
    return () => clearTimeout(timer);
  }, [fetchWorkshops]);

  // Seats change after registering: refresh quietly when coming back to this screen
  const latestFetch = useRef(fetchWorkshops);
  latestFetch.current = fetchWorkshops;
  const firstFocus = useRef(true);
  useFocusEffect(useCallback(() => {
    if (firstFocus.current) {
      firstFocus.current = false; // first load is done by the effect above
      return;
    }
    latestFetch.current({ silent: true });
  }, []));

  const renderWorkshop = ({ item }) => {
    const full = item.seatsLeft <= 0;
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('WorkshopDetails', { workshopId: item._id, workshop: item })}
      >
        <View style={styles.cardTop}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={[styles.seats, full && styles.seatsFull]}>
            {full ? 'Full' : `${item.seatsLeft} ${item.seatsLeft === 1 ? 'seat' : 'seats'}`}
          </Text>
        </View>
        <Text style={styles.cardDetail}>🛠 {item.skillType}</Text>
        <Text style={styles.cardDetail}>📍 {item.location}</Text>
        <Text style={styles.cardDetail}>📅 {formatDate(item.date)}</Text>
        {item.organizer?.name && (
          <Text style={styles.cardOrganizer}>By: {item.organizer.name}</Text>
        )}
        <Text style={styles.tapHint}>Tap for details →</Text>
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;
    const filtered = search.trim() || skill;
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>{error ? '⚠️' : '🔍'}</Text>
        <Text style={styles.emptyTitle}>
          {error ? 'Load nahi hua' : filtered ? 'Koi workshop nahi mila' : 'Abhi koi workshop nahi hai'}
        </Text>
        <Text style={styles.emptyText}>
          {error || (filtered ? 'Search ya filter badal ke try karo.' : 'Jald hi naye workshops add honge.')}
        </Text>
        {error ? (
          <TouchableOpacity style={styles.clearBtn} onPress={() => fetchWorkshops()}>
            <Text style={styles.clearBtnText}>Dobara try karo</Text>
          </TouchableOpacity>
        ) : filtered ? (
          <TouchableOpacity style={styles.clearBtn} onPress={() => { setSearch(''); setSkill(''); }}>
            <Text style={styles.clearBtnText}>Filter clear karo</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader title="🌾 Workshops" />

      <TouchableOpacity style={styles.myRegBtn} onPress={() => navigation.navigate('MyRegistrations')}>
        <Text style={styles.myRegText}>📋 Meri Registrations</Text>
      </TouchableOpacity>

      <View style={styles.searchWrapper}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Title, skill ya location se search karo..."
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearIcon}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {['', ...SKILLS].map((s) => (
            <TouchableOpacity
              key={s || 'all'}
              style={[styles.chip, skill === s && styles.chipActive]}
              onPress={() => setSkill(s)}
            >
              <Text style={[styles.chipText, skill === s && styles.chipTextActive]}>{s || 'All'}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2E7D32" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={workshops}
          keyExtractor={(item) => item._id}
          renderItem={renderWorkshop}
          ListEmptyComponent={renderEmpty}
          refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); fetchWorkshops({ silent: true }); }}
          contentContainerStyle={workshops.length === 0 ? { flexGrow: 1 } : { padding: 16, paddingTop: 8 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  myRegBtn: {
    marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: 8,
    backgroundColor: '#E8F5E9', borderWidth: 1, borderColor: '#2E7D32', alignItems: 'center',
  },
  myRegText: { color: '#2E7D32', fontWeight: 'bold', fontSize: 14 },
  searchWrapper: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    marginHorizontal: 16, marginTop: 12, paddingHorizontal: 12, borderRadius: 10,
    borderWidth: 1, borderColor: '#e0e0e0',
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15 },
  clearIcon: { fontSize: 16, color: '#999', paddingHorizontal: 6 },
  chips: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: { borderWidth: 1, borderColor: '#2E7D32', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#2E7D32' },
  chipText: { color: '#2E7D32', fontSize: 13, textTransform: 'capitalize' },
  chipTextActive: { color: '#fff' },
  card: {
    backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 12,
    borderLeftWidth: 4, borderLeftColor: '#2E7D32', elevation: 1,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 6, flex: 1 },
  seats: { fontSize: 12, color: '#2E7D32', backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  seatsFull: { color: '#c62828', backgroundColor: '#FFEBEE' },
  cardDetail: { fontSize: 13, color: '#666', marginTop: 2 },
  cardOrganizer: { fontSize: 12, color: '#999', marginTop: 6, fontStyle: 'italic' },
  tapHint: { fontSize: 12, color: '#2E7D32', marginTop: 8, fontWeight: '600' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#555', marginBottom: 8, textAlign: 'center' },
  emptyText: { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 20 },
  clearBtn: {
    marginTop: 16, backgroundColor: '#2E7D32', paddingHorizontal: 20,
    paddingVertical: 10, borderRadius: 8,
  },
  clearBtnText: { color: '#fff', fontWeight: '600' },
});
