// PRJ-A65E-0008: Registered users list
// PRJ-A65E-0009: Attendance toggle
// PRJ-A65E-0010: Save attendance
// PRJ-A65E-0034/0035: Attendance summary
import React, { useState, useEffect, useCallback } from 'react';
import { View } from 'react-native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { useData } from '../context/DataContext';
import { Screen, Glass, T, FadeUp, Loading, EmptyState, Avatar, PressScale, Spinner, IconButton } from '../components/kit';
import AppHeader from '../components/AppHeader';
import RollingNumber from '../components/RollingNumber';
import ProgressRing from '../components/ProgressRing';
import { API_URL } from '../config';
import { showMessage, errorMessage, formatDate } from '../utils/ui';

export default function RegisteredUsersScreen({ route }) {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { refresh } = useData();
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
      refresh();
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Update nahi hua'));
    } finally {
      setUpdatingId(null);
    }
  };

  const stat = (label, value, suffix, delay) => (
    <Glass strong style={{ flex: 1, padding: 12, borderRadius: 18 }}>
      <T size={11} color={colors.subtext}>{label}</T>
      <RollingNumber value={value} size={22} suffix={suffix} delay={delay} />
    </Glass>
  );

  return (
    <Screen tabBarSpace={false}>
      <AppHeader title="Attendance" right={<IconButton icon="create-outline" onPress={() => navigation.navigate('EditWorkshop', { workshop })} accessibilityLabel="Edit workshop" />} />

      <FadeUp>
        <Glass style={{ padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <T weight="bold" size={20}>{workshop?.title}</T>
              {workshop?.date ? <T size={12} color={colors.subtext} style={{ marginTop: 3 }}>{formatDate(workshop.date)} · {workshop.location}</T> : null}
            </View>
            <ProgressRing progress={(summary?.attendanceRate || 0) / 100} size={64} stroke={7} icon="checkmark-done" color={colors.leaf} />
          </View>
          {summary ? (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              {stat('Kul', summary.total, `/${summary.maxParticipants}`, 0)}
              {stat('Present', summary.attended, undefined, 80)}
              {stat('Absent', summary.notAttended, undefined, 160)}
              {stat('Rate', summary.attendanceRate, '%', 240)}
            </View>
          ) : null}
        </Glass>
      </FadeUp>

      <T weight="semibold" size={16} style={{ marginTop: 20, marginBottom: 12 }}>Participants · tap karke present lagao</T>

      {loading ? (
        <Loading />
      ) : users.length === 0 ? (
        <EmptyState icon="people-outline" title="Koi registration nahi hai" text="Jaise hi log register karenge, yahan dikhenge." />
      ) : (
        users.map((item, i) => {
          const present = item.status === 'attended';
          return (
            <FadeUp key={item._id} delay={Math.min(i, 10) * 40}>
              <PressScale onPress={() => toggleAttendance(item._id, item.status)} disabled={updatingId === item._id} scaleTo={0.98} accessibilityLabel={`${item.user?.name}, ${present ? 'present' : 'absent'}`}>
                <Glass strong style={{ padding: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', borderRadius: 20 }}>
                  <Avatar name={item.user?.name} size={44} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <T weight="semibold" size={15}>{item.user?.name}</T>
                    <T size={12} color={colors.subtext} numberOfLines={1}>{item.user?.location}{item.user?.phone ? ` · ${item.user.phone}` : ''}</T>
                    <T size={11} color={colors.faint} numberOfLines={1}>{item.user?.email}</T>
                  </View>
                  <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: present ? colors.leaf : colors.track }}>
                    {updatingId === item._id ? <Spinner color={present ? '#fff' : colors.text} /> : <Ionicons name={present ? 'checkmark' : 'ellipse-outline'} size={22} color={present ? '#fff' : colors.subtext} />}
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
