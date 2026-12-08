// PRJ-A65E-0004: Workshop details screen
// PRJ-A65E-0006: Location map link
// PRJ-A65E-0007 + 0054: Registration button
// PRJ-A65E-0055: Handle registration action
import React, { useState, useCallback } from 'react';
import { View, Linking } from 'react-native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useTheme, skillStyle } from '../theme/ThemeContext';
import { usePrefs } from '../utils/prefs';
import { useData } from '../context/DataContext';
import { Screen, Glass, T, IconButton, Pill, Button, FadeUp, Loading, EmptyState } from '../components/kit';
import SkillArt from '../components/SkillArt';
import ProgressRing from '../components/ProgressRing';
import RollingNumber from '../components/RollingNumber';
import ActionRow from '../components/ActionRow';
import { SaveButton } from '../components/WorkshopCard';
import { API_URL } from '../config';
import { showLocalNotification, scheduleReminder, cancelReminder } from '../utils/registerPush';
import { showMessage, confirmAction, errorMessage, formatDate, isPast } from '../utils/ui';
import { whenLabel } from '../utils/stats';

export default function WorkshopDetailsScreen({ route }) {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { prefs, toggleSaved } = usePrefs();
  const { refresh } = useData();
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

  const handleRegister = async () => {
    setBusy(true);
    try {
      await axios.post(`${API_URL}/workshops/${workshop._id}/register`);
      await showLocalNotification('Registration Confirmed! 🎉', `Aap "${workshop.title}" ke liye register ho gaye hain.`);
      if (prefs.reminders) scheduleReminder(workshop);
      showMessage('Success', 'Aap register ho gaye! 🎉');
    } catch (err) {
      showMessage('Info', errorMessage(err, 'Registration nahi hua'));
    } finally {
      await loadWorkshop();
      refresh();
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    const ok = await confirmAction('Registration cancel', `"${workshop.title}" ki registration cancel karni hai?`, 'Cancel karo');
    if (!ok) return;
    setBusy(true);
    try {
      await axios.delete(`${API_URL}/workshops/registrations/${myRegistration._id}`);
      cancelReminder(workshop._id);
      showMessage('Done', 'Registration cancel ho gayi.');
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Cancel nahi hua'));
    } finally {
      await loadWorkshop();
      refresh();
      setBusy(false);
    }
  };

  if (!workshop) {
    return (
      <Screen tabBarSpace={false}>
        <View style={{ flexDirection: 'row' }}>
          <IconButton icon="chevron-back" onPress={() => navigation.goBack()} accessibilityLabel="Back" />
        </View>
        {loading ? <Loading /> : <View style={{ marginTop: 20 }}><EmptyState icon="alert-circle-outline" title="Yeh workshop ab available nahi hai" /></View>}
      </Screen>
    );
  }

  const s = skillStyle(workshop.skillType);
  const past = isPast(workshop.date);
  const full = workshop.seatsLeft !== undefined && workshop.seatsLeft <= 0;
  const attended = myRegistration?.status === 'attended';
  const filled = (workshop.registeredCount || 0) / (workshop.maxParticipants || 1);

  let action;
  if (myRegistration) {
    action = (
      <>
        <Glass strong style={{ padding: 14, flexDirection: 'row', alignItems: 'center', borderRadius: 20 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: attended ? colors.sky : colors.leaf, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
            <Ionicons name={attended ? 'ribbon' : 'checkmark'} size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <T weight="semibold" size={15}>{attended ? 'Aapne attend kiya' : 'Aap registered hain'}</T>
            <T size={12} color={colors.subtext}>{attended ? 'Shabaash! Agla workshop bhi dekho.' : prefs.reminders ? 'Workshop se pehle reminder aayega' : 'Workshop wale din pahunch jaana'}</T>
          </View>
        </Glass>
        {!past && !attended && (
          <Button title="Registration cancel karo" variant="danger" onPress={handleCancel} loading={busy} style={{ marginTop: 10 }} />
        )}
      </>
    );
  } else {
    action = (
      <Button
        title={past ? 'Workshop ho chuka hai' : full ? 'Seats full hain' : 'Register karo'}
        icon={past || full ? undefined : 'arrow-forward'}
        variant="accent"
        onPress={handleRegister}
        loading={busy}
        disabled={loading || past || full}
      />
    );
  }

  return (
    <Screen tabBarSpace={false}>
      <FadeUp>
        <SkillArt skill={workshop.skillType} style={{ height: 270 }} iconSize={190} radius={30}>
          <View style={{ flex: 1, padding: 14, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <IconButton icon="chevron-back" onPress={() => navigation.goBack()} accessibilityLabel="Back" />
              <SaveButton saved={prefs.saved.includes(workshop._id)} onToggle={() => toggleSaved(workshop._id)} />
            </View>
            <View style={{ padding: 6 }}>
              <Pill light icon={s.icon} label={s.label} />
              <T weight="bold" size={28} color="#fff" style={{ marginTop: 8 }}>{workshop.title}</T>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                <Pill light icon="calendar-outline" label={`${formatDate(workshop.date)} · ${whenLabel(workshop.date)}`} />
                {workshop.organizer?.name ? <Pill light icon="person-outline" label={workshop.organizer.name} /> : null}
              </View>
            </View>
          </View>
        </SkillArt>
      </FadeUp>

      <FadeUp delay={100}>
        <Glass style={{ padding: 16, marginTop: 14, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <T size={12} color={colors.subtext}>Seats bachi</T>
            <RollingNumber value={workshop.seatsLeft ?? 0} size={30} suffix={`of ${workshop.maxParticipants}`} />
            <T size={12} color={colors.subtext} style={{ marginTop: 2 }}>{workshop.registeredCount ?? 0} log register kar chuke</T>
          </View>
          <ProgressRing progress={filled} size={70} stroke={8} icon="people" color={full ? colors.danger : s.color} />
        </Glass>
      </FadeUp>

      <FadeUp delay={160}>
        <View style={{ marginTop: 14 }}>
          <ActionRow icon="location" iconColor={colors.terracotta} title={workshop.location} subtitle="Map me dekho" onPress={openMap} />
        </View>
      </FadeUp>

      {workshop.description ? (
        <FadeUp delay={200}>
          <Glass style={{ padding: 16, marginBottom: 14 }}>
            <T weight="semibold" size={16} style={{ marginBottom: 6 }}>Is workshop me</T>
            <T size={14} color={colors.subtext} style={{ lineHeight: 21 }}>{workshop.description}</T>
          </Glass>
        </FadeUp>
      ) : null}

      <FadeUp delay={240}>{action}</FadeUp>
    </Screen>
  );
}
