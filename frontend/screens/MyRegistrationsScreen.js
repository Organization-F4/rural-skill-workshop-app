// Participant: workshops I registered for, split into upcoming / done, with cancel.
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import axios from 'axios';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useData } from '../context/DataContext';
import { useTheme } from '../theme/ThemeContext';
import { Screen, T, FadeUp, Loading, EmptyState, Segmented, Pill } from '../components/kit';
import AppHeader from '../components/AppHeader';
import WorkshopCard from '../components/WorkshopCard';
import { API_URL } from '../config';
import { cancelReminder } from '../utils/registerPush';
import { showMessage, confirmAction, errorMessage, isPast } from '../utils/ui';

export default function MyRegistrationsScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { registrations, loading, refresh } = useData();
  const [tab, setTab] = useState('upcoming');
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const list = useMemo(() => registrations
    .filter((r) => (tab === 'upcoming' ? !isPast(r.workshop.date) : isPast(r.workshop.date)))
    .sort((a, b) => (tab === 'upcoming' ? 1 : -1) * (new Date(a.workshop.date) - new Date(b.workshop.date))), [registrations, tab]);

  const cancel = async (reg) => {
    const ok = await confirmAction('Registration cancel', `"${reg.workshop.title}" ki registration cancel karni hai?`, 'Cancel karo');
    if (!ok) return;
    try {
      await axios.delete(`${API_URL}/workshops/registrations/${reg._id}`);
      cancelReminder(reg.workshop._id);
      refresh();
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Cancel nahi hua'));
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <Screen tabBarSpace={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}>
      <AppHeader title="Meri registrations" />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'upcoming', label: 'Aane wale' }, { value: 'past', label: 'Ho chuke' }]} />
      <View style={{ height: 16 }} />
      {loading && !registrations.length ? (
        <Loading />
      ) : list.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title={tab === 'upcoming' ? 'Koi aane wala workshop nahi' : 'Abhi tak koi workshop nahi hua'}
          text="Workshops tab me jaake register karo."
          action="Workshops dekho"
          onAction={() => navigation.navigate('Main', { screen: 'Workshops' })}
        />
      ) : (
        list.map((r, i) => {
          const attended = r.status === 'attended';
          const past = isPast(r.workshop.date);
          return (
            <FadeUp key={r._id} delay={Math.min(i, 8) * 50}>
              <WorkshopCard
                workshop={r.workshop}
                meta={attended ? 'ATTENDED' : past ? 'MISS HUA' : 'REGISTERED'}
                onPress={() => navigation.navigate('WorkshopDetails', { workshopId: r.workshop._id, workshop: r.workshop })}
                right={!past && !attended ? (
                  <Pressable onPress={() => cancel(r)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`${r.workshop.title} cancel`}>
                    <Pill label="Cancel" color={colors.danger} />
                  </Pressable>
                ) : attended ? <Pill label="✓" color={colors.leaf} /> : null}
              />
            </FadeUp>
          );
        })
      )}
    </Screen>
  );
}
