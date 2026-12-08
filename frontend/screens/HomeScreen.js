// Home tab: greeting, search, today's stats (rolling numbers + rings),
// next workshop hero card and a registrations trend you can drag across.
import React, { useCallback, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme, skillStyle } from '../theme/ThemeContext';
import { Screen, Glass, T, IconButton, Avatar, SectionHead, Pill, PressScale, FadeUp, Field, Loading, EmptyState } from '../components/kit';
import RollingNumber from '../components/RollingNumber';
import ProgressRing from '../components/ProgressRing';
import SkillArt from '../components/SkillArt';
import { ScrubLine } from '../components/Charts';
import { isPast } from '../utils/ui';
import { todayLong, shortDate, whenLabel, cumulative, pct, rateLabel } from '../utils/stats';

function StatCard({ title, value, suffix, progress, icon, color, status, decimals, delay }) {
  const { colors } = useTheme();
  return (
    <FadeUp delay={delay}>
      <Glass style={{ width: 158, padding: 14, marginRight: 12, minHeight: 150, justifyContent: 'space-between' }}>
        <View>
          <T size={12} color={colors.subtext}>{title}</T>
          <RollingNumber value={value} size={24} decimals={decimals} delay={delay} />
          <T size={10} weight="medium" color={colors.faint} style={{ letterSpacing: 0.6 }}>{suffix}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 8 }}>
          <Pill label={status} />
          <ProgressRing progress={progress} icon={icon} color={color} delay={delay + 150} />
        </View>
      </Glass>
    </FadeUp>
  );
}

export default function HomeScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { colors } = useTheme();
  const data = useData();
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const isOrg = user?.role === 'organizer';

  useFocusEffect(useCallback(() => { data.refresh(); }, [data.refresh]));

  const onRefresh = async () => {
    setRefreshing(true);
    await data.refresh();
    setRefreshing(false);
  };

  const model = useMemo(() => {
    if (isOrg) {
      const list = data.myWorkshops;
      const upcoming = list.filter((w) => !isPast(w.date));
      const regs = list.reduce((s, w) => s + (w.registeredCount || 0), 0);
      const seats = list.reduce((s, w) => s + (w.maxParticipants || 0), 0);
      const sums = Object.values(data.summaries);
      const att = sums.reduce((s, x) => s + x.attended, 0);
      const tot = sums.reduce((s, x) => s + x.total, 0);
      const rate = pct(att, tot);
      return {
        stats: [
          { title: 'Aane wale', value: upcoming.length, suffix: 'WORKSHOPS', progress: list.length ? upcoming.length / list.length : 0, icon: 'calendar', color: colors.turmeric, status: `${list.length} total` },
          { title: 'Registrations', value: regs, suffix: `OF ${seats} SEATS`, progress: seats ? regs / seats : 0, icon: 'people', color: colors.terracotta, status: `${pct(regs, seats)}% bhare` },
          { title: 'Attendance', value: rate, suffix: 'PERCENT', progress: rate / 100, icon: 'checkmark-done', color: colors.sky, status: rateLabel(rate) },
          { title: 'Khali seats', value: Math.max(seats - regs, 0), suffix: 'SEATS LEFT', progress: seats ? (seats - regs) / seats : 0, icon: 'grid', color: colors.leaf, status: 'Available' },
        ],
        hero: upcoming[0],
        heroTo: (w) => navigation.navigate('RegisteredUsers', { workshop: w }),
        trend: cumulative(list.map((w) => w.createdAt).filter(Boolean)),
        trendTitle: 'Workshops banaye',
        trendValue: list.length,
        trendUnit: 'workshops',
      };
    }
    const regs = data.registrations;
    const upcomingRegs = regs.filter((r) => !isPast(r.workshop.date)).sort((a, b) => new Date(a.workshop.date) - new Date(b.workshop.date));
    const attended = regs.filter((r) => r.status === 'attended').length;
    const pastRegs = regs.filter((r) => isPast(r.workshop.date)).length;
    const skills = new Set(regs.map((r) => r.workshop.skillType)).size;
    const rate = pct(attended, pastRegs);
    return {
      stats: [
        { title: 'Registered', value: upcomingRegs.length, suffix: 'AANE WALE', progress: regs.length ? upcomingRegs.length / regs.length : 0, icon: 'bookmark', color: colors.turmeric, status: `${regs.length} total` },
        { title: 'Attend kiye', value: attended, suffix: `OF ${pastRegs} HO CHUKE`, progress: pastRegs ? attended / pastRegs : 0, icon: 'checkmark-done', color: colors.terracotta, status: rateLabel(rate) },
        { title: 'Skills', value: skills, suffix: 'OF 5 SKILLS', progress: skills / 5, icon: 'ribbon', color: colors.sky, status: 'Seekho' },
        { title: 'Khule workshops', value: data.workshops.length, suffix: 'AAS PAAS', progress: data.workshops.length ? data.workshops.filter((w) => w.seatsLeft > 0).length / data.workshops.length : 0, icon: 'compass', color: colors.leaf, status: 'Dekho' },
      ],
      hero: upcomingRegs[0]?.workshop || data.workshops.find((w) => w.seatsLeft > 0),
      heroRegistered: !!upcomingRegs[0],
      heroTo: (w) => navigation.navigate('WorkshopDetails', { workshopId: w._id, workshop: w }),
      trend: cumulative(regs.map((r) => r.createdAt).filter(Boolean)),
      trendTitle: 'Meri registrations',
      trendValue: regs.length,
      trendUnit: 'total',
    };
  }, [isOrg, data.myWorkshops, data.summaries, data.registrations, data.workshops, colors, navigation]);

  const firstName = (user?.name || '').split(' ')[0];
  const hero = model.hero;

  const submitSearch = () => {
    navigation.navigate('Workshops', { search: query.trim() });
    setQuery('');
  };

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.text} />}>
      {/* top row */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="leaf" size={20} color={colors.onInk} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <IconButton icon="notifications-outline" dot={data.unread > 0} onPress={() => navigation.navigate('Notifications')} accessibilityLabel={`Notifications, ${data.unread} unread`} />
          <Avatar name={user?.name} onPress={() => navigation.navigate('Profile')} />
        </View>
      </View>

      <FadeUp delay={60}>
        <T size={28} style={{ marginTop: 18, lineHeight: 36 }}>
          Namaste, <T size={28} weight="bold">{firstName}!</T> {isOrg ? 'aapke workshops ka ' : 'aapki seekhne ki '}
          <T size={28} weight="bold">aaj ki jhalak</T>
        </T>
        <T size={13} color={colors.subtext} style={{ marginTop: 6 }}>Aaj {todayLong()} hai</T>
      </FadeUp>

      <FadeUp delay={120}>
        <Field
          icon="search"
          placeholder={isOrg ? 'Apne workshops dhoondo…' : 'Workshop, skill ya gaon dhoondo…'}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={submitSearch}
          returnKeyType="search"
          style={{ marginTop: 18 }}
        />
      </FadeUp>

      <SectionHead title="Aaj ke stats" action="Aur dekho" onAction={() => navigation.navigate('Statistic')} />
      {data.loading && !data.myWorkshops.length && !data.registrations.length && !data.workshops.length ? (
        <Loading />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18 }}>
          {model.stats.map((s, i) => <StatCard key={s.title} {...s} delay={150 + i * 90} />)}
        </ScrollView>
      )}

      <SectionHead title={isOrg ? 'Agla workshop' : model.heroRegistered ? 'Aapka agla workshop' : 'Aapke liye'} action="Sab dekho" onAction={() => navigation.navigate('Workshops')} />
      {hero ? (
        <FadeUp delay={260}>
          <PressScale onPress={() => model.heroTo(hero)} scaleTo={0.98} accessibilityLabel={hero.title}>
            <Glass style={{ padding: 6 }}>
              <SkillArt skill={hero.skillType} style={{ height: 210 }} iconSize={150}>
                <View style={{ flex: 1, padding: 18, justifyContent: 'space-between' }}>
                  <View>
                    <T weight="bold" size={24} color="#fff" numberOfLines={2} style={{ maxWidth: '75%' }}>{hero.title}</T>
                    <T size={13} color="rgba(255,255,255,0.9)" style={{ marginTop: 4 }}>
                      {skillStyle(hero.skillType).label} · {hero.location}
                    </T>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                      <Pill light icon="calendar-outline" label={`${shortDate(hero.date)} · ${whenLabel(hero.date)}`} />
                      <Pill light icon={!isOrg && model.heroRegistered ? 'checkmark-circle-outline' : 'people-outline'} label={isOrg ? `${hero.registeredCount}/${hero.maxParticipants}` : model.heroRegistered ? 'Registered' : `${hero.seatsLeft} seats`} />
                    </View>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={isOrg ? 'people' : 'play'} size={20} color="#1C2B33" style={{ marginLeft: isOrg ? 0 : 3 }} />
                    </View>
                  </View>
                </View>
              </SkillArt>
            </Glass>
          </PressScale>
        </FadeUp>
      ) : (
        <EmptyState
          icon={isOrg ? 'add-circle-outline' : 'search-outline'}
          title={isOrg ? 'Koi aane wala workshop nahi' : 'Abhi koi workshop khula nahi'}
          text={isOrg ? 'Naya workshop banao, participants yahan dikhenge.' : 'Jald hi naye workshops aayenge.'}
          action={isOrg ? 'Workshop banao' : undefined}
          onAction={() => navigation.navigate('CreateWorkshop')}
        />
      )}

      <FadeUp delay={340}>
        <Glass style={{ padding: 16, marginTop: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.terracotta, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
              <Ionicons name="pulse" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <T size={13} color={colors.subtext}>{model.trendTitle}</T>
              <RollingNumber value={model.trendValue} size={20} suffix={model.trendUnit} />
            </View>
            <T size={12} color={colors.subtext}>Pichhle 14 din</T>
          </View>
          <ScrubLine values={model.trend.values} labels={model.trend.labels} height={90} format={(v) => `${v}`} />
        </Glass>
      </FadeUp>
    </Screen>
  );
}
