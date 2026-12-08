// Participant "Workshops" tab: next-7-days strip, filter chips (All / Saved / skills),
// search, and workshop cards with a save (bookmark) button.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useData } from '../context/DataContext';
import { usePrefs } from '../utils/prefs';
import { useTheme, SKILL_STYLE } from '../theme/ThemeContext';
import { Screen, T, IconButton, Chip, FadeUp, Field, Loading, EmptyState } from '../components/kit';
import WeekStrip from '../components/WeekStrip';
import WorkshopCard, { SaveButton } from '../components/WorkshopCard';
import { SKILLS } from '../utils/ui';
import { sameDay } from '../utils/stats';

export default function WorkshopListScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors } = useTheme();
  const { workshops, registrations, loading, error, refresh } = useData();
  const { prefs, toggleSaved } = usePrefs();
  const [filter, setFilter] = useState('all');
  const [day, setDay] = useState(null);
  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  // Search typed on the Home screen arrives as a route param
  useEffect(() => {
    if (route.params?.search !== undefined) {
      setSearch(route.params.search);
      setShowSearch(!!route.params.search);
      navigation.setParams({ search: undefined });
    }
  }, [route.params?.search, navigation]);

  const registeredIds = useMemo(() => new Set(registrations.map((r) => r.workshop._id)), [registrations]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    // interests chosen in Profile come first
    const rank = (w) => (prefs.interests.includes(w.skillType) ? 0 : 1);
    return workshops
      .filter((w) => filter === 'all' || (filter === 'saved' ? prefs.saved.includes(w._id) : w.skillType === filter))
      .filter((w) => !day || sameDay(w.date, day))
      .filter((w) => !q || [w.title, w.skillType, w.location, w.organizer?.name].some((x) => (x || '').toLowerCase().includes(q)))
      .sort((a, b) => rank(a) - rank(b) || new Date(a.date) - new Date(b.date));
  }, [workshops, filter, day, search, prefs.saved, prefs.interests]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'saved', label: 'Saved', icon: 'bookmark-outline' },
    ...SKILLS.map((s) => ({ key: s, label: SKILL_STYLE[s].label, icon: SKILL_STYLE[s].icon })),
  ];

  const clearAll = () => { setFilter('all'); setDay(null); setSearch(''); };

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T weight="bold" size={28}>Workshops</T>
          <T size={13} color={colors.subtext}>
            {prefs.interests.length ? 'Aapki pasand ki skills pehle' : 'Aapke aas paas seekhne ke mauke'}
          </T>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <IconButton icon="time-outline" onPress={() => navigation.navigate('MyRegistrations')} accessibilityLabel="Meri registrations" />
          <IconButton icon={showSearch ? 'close' : 'search'} active={showSearch} onPress={() => { if (showSearch) setSearch(''); setShowSearch(!showSearch); }} accessibilityLabel="Search" />
        </View>
      </View>

      {showSearch ? (
        <FadeUp>
          <Field icon="search" placeholder="Title, skill, gaon ya organizer…" value={search} onChangeText={setSearch} autoFocus style={{ marginTop: 14 }} />
        </FadeUp>
      ) : null}

      <FadeUp delay={60} style={{ marginTop: 16 }}>
        <WeekStrip dates={workshops.map((w) => w.date)} selected={day} onSelect={setDay} />
      </FadeUp>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18, marginTop: 14 }} contentContainerStyle={{ paddingHorizontal: 18 }}>
        {filters.map((f) => <Chip key={f.key} label={f.label} icon={f.icon} active={filter === f.key} onPress={() => setFilter(f.key)} />)}
      </ScrollView>

      <T weight="semibold" size={15} style={{ marginTop: 18, marginBottom: 12 }}>
        {list.length} {list.length === 1 ? 'workshop' : 'workshops'}{day ? ` · ${day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}
      </T>

      {loading && !workshops.length ? (
        <Loading />
      ) : list.length === 0 ? (
        <EmptyState
          icon={error ? 'cloud-offline-outline' : filter === 'saved' ? 'bookmark-outline' : 'search-outline'}
          title={error ? 'Load nahi hua' : filter === 'saved' ? 'Abhi kuch save nahi kiya' : 'Koi workshop nahi mila'}
          text={error || (filter === 'saved' ? 'Card pe bookmark dabao, workshop yahan aa jayega.' : 'Filter ya din badal ke dekho.')}
          action={error ? 'Dobara try karo' : 'Filter hatao'}
          onAction={error ? refresh : clearAll}
        />
      ) : (
        list.map((w, i) => (
          <FadeUp key={w._id} delay={Math.min(i, 8) * 50}>
            <WorkshopCard
              workshop={w}
              meta={registeredIds.has(w._id) ? 'REGISTERED' : w.seatsLeft <= 0 ? 'FULL' : `${w.seatsLeft} SEATS`}
              onPress={() => navigation.navigate('WorkshopDetails', { workshopId: w._id, workshop: w })}
              right={<SaveButton saved={prefs.saved.includes(w._id)} onToggle={() => toggleSaved(w._id)} />}
            />
          </FadeUp>
        ))
      )}
    </Screen>
  );
}
