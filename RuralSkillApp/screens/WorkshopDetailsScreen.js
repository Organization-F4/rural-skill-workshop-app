// PRJ-A65E-0004: Workshop details screen
// PRJ-A65E-0006: Location map link
// PRJ-A65E-0007 + 0054: Registration button
// PRJ-A65E-0055: Handle registration action
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Linking } from 'react-native';
import axios from 'axios';
import { useFocusEffect } from '@react-navigation/native';
import AppHeader from '../components/AppHeader';
import { API_URL } from '../config';
import { showLocalNotification } from '../utils/registerPush';
import { showMessage, confirmAction, errorMessage, formatDate, isPast } from '../utils/ui';

export default function WorkshopDetailsScreen({ route }) {
  const workshopId = route.params?.workshopId || route.params?.workshop?._id;
  const [workshop, setWorkshop] = useState(route.params?.workshop || null);
  const [myRegistration, setMyRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Fresh data: seats left + whether I am already registered
  const loadWorkshop = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/workshops/${workshopId}`);
      setWorkshop(res.data.data);
      setMyRegistration(res.data.data.myRegistration);
    } catch (err) {
      if (err.response?.status === 404) setWorkshop(null);
    } finally {
      setLoading(false);
    }
  }, [workshopId]);

  useFocusEffect(useCallback(() => { loadWorkshop(); }, [loadWorkshop]));

  // PRJ-A65E-0006: Open location in Google Maps (no API key needed)
  const openMap = () => {
    const query = encodeURIComponent(workshop.location);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`)
      .catch(() => showMessage('Error', 'Map nahi khul paya'));
  };

  // PRJ-A65E-0055: Handle registration
  const handleRegister = async () => {
    setBusy(true);
    try {
      await axios.post(`${API_URL}/workshops/${workshop._id}/register`);
      // PRJ-A65E-0015 + 0016: show a notification right away
      await showLocalNotification('Registration Confirmed! 🎉', `Aap "${workshop.title}" ke liye register ho gaye hain.`);
      showMessage('Success', 'Aap register ho gaye! 🎉');
    } catch (err) {
      showMessage('Info', errorMessage(err, 'Registration nahi hua'));
    } finally {
      await loadWorkshop();
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    const ok = await confirmAction('Registration cancel', `"${workshop.title}" ki registration cancel karni hai?`, 'Cancel karo');
    if (!ok) return;
    setBusy(true);
    try {
      await axios.delete(`${API_URL}/workshops/registrations/${myRegistration._id}`);
      showMessage('Done', 'Registration cancel ho gayi.');
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Cancel nahi hua'));
    } finally {
      await loadWorkshop();
      setBusy(false);
    }
  };

  if (!workshop) {
    return (
      <View style={styles.container}>
        <AppHeader title="Workshop Details" />
        <View style={styles.center}>
          {loading ? <ActivityIndicator size="large" color="#2E7D32" /> : <Text style={styles.gone}>Yeh workshop ab available nahi hai.</Text>}
        </View>
      </View>
    );
  }

  const past = isPast(workshop.date);
  const full = workshop.seatsLeft !== undefined && workshop.seatsLeft <= 0;
  const attended = myRegistration?.status === 'attended';

  let action;
  if (myRegistration) {
    action = (
      <>
        <View style={[styles.statusBox, attended && styles.statusAttended]}>
          <Text style={styles.statusText}>{attended ? '✓ Aapne attend kiya' : '✓ Aap registered hain'}</Text>
        </View>
        {!past && !attended && (
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} disabled={busy}>
            {busy ? <ActivityIndicator color="#c62828" /> : <Text style={styles.cancelText}>Registration cancel karo</Text>}
          </TouchableOpacity>
        )}
      </>
    );
  } else {
    const disabled = busy || loading || past || full;
    action = (
      <TouchableOpacity style={[styles.button, disabled && styles.disabledBtn]} onPress={handleRegister} disabled={disabled}>
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            {past ? 'Workshop ho chuka hai' : full ? 'Seats full hain' : 'Register for Workshop'}
          </Text>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <AppHeader title="Workshop Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{workshop.title}</Text>

        <View style={styles.infoCard}>
          <Text style={styles.info}>🛠  {workshop.skillType}</Text>
          <Text style={styles.info}>📍  {workshop.location}</Text>
          <Text style={styles.info}>📅  {formatDate(workshop.date)}</Text>
          <Text style={styles.info}>
            👥  {workshop.registeredCount ?? '-'} / {workshop.maxParticipants} registered
            {workshop.seatsLeft !== undefined ? `  (${workshop.seatsLeft} ${workshop.seatsLeft === 1 ? 'seat' : 'seats'} left)` : ''}
          </Text>
          {workshop.organizer?.name && (
            <Text style={styles.info}>👤  By: {workshop.organizer.name}</Text>
          )}
        </View>

        {/* PRJ-A65E-0006: View on Map */}
        <TouchableOpacity style={styles.mapBtn} onPress={openMap}>
          <Text style={styles.mapBtnText}>🗺️  View "{workshop.location}" on Map</Text>
        </TouchableOpacity>

        {workshop.description ? (
          <>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.description}>{workshop.description}</Text>
          </>
        ) : null}

        {action}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  gone: { fontSize: 16, color: '#888', textAlign: 'center' },
  content: { padding: 16 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#2E7D32', marginBottom: 16 },
  infoCard: { backgroundColor: '#fff', padding: 16, borderRadius: 10, marginBottom: 12 },
  info: { fontSize: 15, color: '#444', marginBottom: 8, textTransform: 'none' },
  mapBtn: { backgroundColor: '#E8F5E9', padding: 14, borderRadius: 8, alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: '#2E7D32' },
  mapBtnText: { color: '#2E7D32', fontWeight: '600', fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  description: { fontSize: 14, color: '#666', lineHeight: 22, marginBottom: 20 },
  button: { backgroundColor: '#2E7D32', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  disabledBtn: { backgroundColor: '#9E9E9E' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  statusBox: { backgroundColor: '#E8F5E9', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  statusAttended: { backgroundColor: '#E3F2FD' },
  statusText: { color: '#2E7D32', fontWeight: 'bold', fontSize: 15 },
  cancelBtn: { padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10, borderWidth: 1, borderColor: '#c62828' },
  cancelText: { color: '#c62828', fontWeight: '600', fontSize: 15 },
});
