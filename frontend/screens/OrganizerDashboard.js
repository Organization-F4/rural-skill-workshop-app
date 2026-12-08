// Organizer "Workshops" tab: next-7-days strip, filters, search and
// workshop cards with a fill bar. The ⋯ button opens attendance / edit / delete.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useData } from '../context/DataContext';
import { useTheme, SKILL_STYLE } from '../theme/ThemeContext';
import { Screen, T, IconButton, Chip, FadeUp, Field, Loading, EmptyState } from '../components/kit';
import WeekStrip from '../components/WeekStrip';
import WorkshopCard from '../components/WorkshopCard';
import BottomSheet from '../components/BottomSheet';
import ActionRow from '../components/ActionRow';
import { API_URL } from '../config';
import { SKILLS, isPast, confirmAction, showMessage, errorMessage } from '../utils/ui';
import { sameDay } from '../utils/stats';

export default function OrganizerDashboard() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors } = useTheme();
  const { myWorkshops, loading, error, refresh } = useData();
  const [filter, setFilter] = useState('upcoming');
  const [day, setDay] = useState(null);
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [menu, setMenu] = useState(null); // workshop whose ⋯ sheet is open
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  useEffect(() => {
    if (route.params?.search !== undefined) {
      setSearch(route.params.search);
      setShowSearch(!!route.params.search);
      if (route.params.search) setFilter('all');
      navigation.setParams({ search: undefined });
    }
  }, [route.params?.search, navigation]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myWorkshops
      .filter((w) => filter === 'all' || (filter === 'upcoming' ? !isPast(w.date) : filter === 'past' ? isPast(w.date) : w.skillType === filter))
      .filter((w) => !day || sameDay(w.date, day))
      .filter((w) => !q || [w.title, w.skillType, w.location].some((x) => (x || '').toLowerCase().includes(q)))
      .sort((a, b) => (filter === 'past' ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date)));
  }, [myWorkshops, filter, day, search]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const remove = async (w) => {
    setMenu(null);
    const ok = await confirmAction('Workshop delete', `"${w.title}" delete karna hai? ${w.registeredCount || 0} registered logon ko notification jayega.`, 'Delete');
    if (!ok) return;
    try {
      await axios.delete(`${API_URL}/workshops/${w._id}`);
      refresh();
    } catch (err) {
      showMessage('Error', errorMessage(err, 'Delete nahi hua'));
    }
  };

  const go = (name, params) => {
    setMenu(null);
    setTimeout(() => navigation.navigate(name, params), 180);
  };

  const filters = [
    { key: 'upcoming', label: 'Aane wale' },
    { key: 'all', label: 'All' },
    { key: 'past', label: 'Ho chuke', icon: 'checkmark-done-outline' },
    ...SKILLS.map((s) => ({ key: s, label: SKILL_STYLE[s].label, icon: SKILL_STYLE[s].icon })),
  ];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T weight="bold" size={28}>Mere workshops</T>
          <T size={13} color={colors.subtext}>Banao, badlo aur attendance lagao</T>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <IconButton icon={showSearch ? 'close' : 'search'} active={showSearch} onPress={() => { if (showSearch) setSearch(''); setShowSearch(!showSearch); }} accessibilityLabel="Search" />
          <IconButton icon="add" onPress={() => navigation.navigate('CreateWorkshop')} accessibilityLabel="Naya workshop" />
        </View>
      </View>

      {showSearch ? (
        <FadeUp>
          <Field icon="search" placeholder="Title, skill ya jagah…" value={search} onChangeText={setSearch} autoFocus style={{ marginTop: 14 }} />
        </FadeUp>
      ) : null}

      <FadeUp delay={60} style={{ marginTop: 16 }}>
        <WeekStrip dates={myWorkshops.map((w) => w.date)} selected={day} onSelect={(d) => { setDay(d); if (d) setFilter('all'); }} />
      </FadeUp>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18, marginTop: 14 }} contentContainerStyle={{ paddingHorizontal: 18 }}>
        {filters.map((f) => <Chip key={f.key} label={f.label} icon={f.icon} active={filter === f.key} onPress={() => setFilter(f.key)} />)}
      </ScrollView>

      <T weight="semibold" size={15} style={{ marginTop: 18, marginBottom: 12 }}>
        {list.length} {list.length === 1 ? 'workshop' : 'workshops'}
      </T>

      {loading && !myWorkshops.length ? (
        <Loading />
      ) : list.length === 0 ? (
        <EmptyState
          icon={error ? 'cloud-offline-outline' : 'add-circle-outline'}
          title={error ? 'Load nahi hua' : myWorkshops.length ? 'Is filter me kuch nahi' : 'Abhi koi workshop nahi'}
          text={error || (myWorkshops.length ? 'Filter ya din badal ke dekho.' : '+ dabao aur pehla workshop banao.')}
          action={error ? 'Dobara try karo' : myWorkshops.length ? 'Sab dikhao' : 'Workshop banao'}
          onAction={error ? refresh : myWorkshops.length ? () => { setFilter('all'); setDay(null); setSearch(''); } : () => navigation.navigate('CreateWorkshop')}
        />
      ) : (
        list.map((w, i) => (
          <FadeUp key={w._id} delay={Math.min(i, 8) * 50}>
            <WorkshopCard
              workshop={w}
              faded={isPast(w.date)}
              meta={`${w.registeredCount || 0}/${w.maxParticipants} REGISTERED`}
              progress={(w.registeredCount || 0) / (w.maxParticipants || 1)}
              onPress={() => navigation.navigate('RegisteredUsers', { workshop: w })}
              right={(
                <Pressable onPress={() => setMenu(w)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${w.title} options`}>
                  <View style={{ width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.border }}>
                    <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
                  </View>
                </Pressable>
              )}
            />
          </FadeUp>
        ))
      )}

      <BottomSheet visible={!!menu} onClose={() => setMenu(null)} title={menu?.title} subtitle={menu ? `${menu.registeredCount || 0} registered · ${menu.location}` : ''}>
        {menu ? (
          <>
            <ActionRow icon="people-outline" iconColor={colors.leaf} title="Registrations & attendance" subtitle="Kaun aaya, kaun nahi" onPress={() => go('RegisteredUsers', { workshop: menu })} />
            <ActionRow icon="create-outline" iconColor={colors.sky} title="Edit karo" subtitle="Date, jagah, seats badlo" onPress={() => go('EditWorkshop', { workshop: menu })} />
            <ActionRow icon="trash-outline" iconColor={colors.danger} title="Delete karo" subtitle="Registered logon ko notification jayega" onPress={() => remove(menu)} />
          </>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}
