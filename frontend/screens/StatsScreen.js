// Statistic tab: metric chips, a big rolling number, a period picker,
// an animated bar chart (tap a bar) and a "recent workshop" line you can drag across.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme, SKILL_STYLE } from '../theme/ThemeContext';
import { Screen, Glass, T, Chip, IconButton, SectionHead, FadeUp, PressScale, EmptyState } from '../components/kit';
import RollingNumber from '../components/RollingNumber';
import { BarChart, ScrubLine } from '../components/Charts';
import BottomSheet from '../components/BottomSheet';
import ActionRow from '../components/ActionRow';
import { API_URL } from '../config';
import { SKILLS, isPast } from '../utils/ui';
import { lastMonths, monthKey, pct, cumulative, shortDate, daysUntil } from '../utils/stats';

const PERIODS = [
  { key: 'workshop', label: 'Workshop-wise', icon: 'list-outline' },
  { key: 'skill', label: 'Skill-wise', icon: 'color-palette-outline' },
  { key: 'month', label: 'Month-wise', icon: 'calendar-outline' },
];

function MiniCard({ icon, color, title, value, unit, delay }) {
  const { colors } = useTheme();
  return (
    <FadeUp delay={delay} style={{ flex: 1 }}>
      <Glass style={{ padding: 14, flex: 1 }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: color, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
          <Ionicons name={icon} size={16} color="#fff" />
        </View>
        <T size={13} color={colors.subtext}>{title}</T>
        <RollingNumber value={value} size={22} suffix={unit} delay={delay} />
      </Glass>
    </FadeUp>
  );
}

export default function StatsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { colors } = useTheme();
  const { myWorkshops, summaries, registrations, refresh } = useData();
  const isOrg = user?.role === 'organizer';
  const [metric, setMetric] = useState(isOrg ? 'registrations' : 'registered');
  const [period, setPeriod] = useState(isOrg ? 'workshop' : 'month');
  const [periodOpen, setPeriodOpen] = useState(false);
  const [recentRegs, setRecentRegs] = useState([]);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const metrics = isOrg
    ? [
      { key: 'registrations', label: 'Registrations', icon: 'people-outline' },
      { key: 'fill', label: 'Bhare %', icon: 'pie-chart-outline' },
      { key: 'attendance', label: 'Attendance', icon: 'checkmark-done-outline' },
      { key: 'seats', label: 'Seats', icon: 'grid-outline' },
    ]
    : [
      { key: 'registered', label: 'Registrations', icon: 'bookmark-outline' },
      { key: 'attended', label: 'Attended', icon: 'checkmark-done-outline' },
    ];
  const periods = isOrg ? PERIODS : PERIODS.filter((p) => p.key !== 'workshop');

  // ---- rows: one per workshop (organizer) or per registration (participant) ----
  const rows = useMemo(() => {
    if (isOrg) {
      return myWorkshops.map((w) => {
        const s = summaries[w._id];
        return { label: w.title, skill: w.skillType, date: w.date, registrations: w.registeredCount || 0, seats: w.maxParticipants || 0, attended: s?.attended || 0 };
      });
    }
    return registrations.map((r) => ({ label: r.workshop.title, skill: r.workshop.skillType, date: r.workshop.date, registered: 1, attended: r.status === 'attended' ? 1 : 0 }));
  }, [isOrg, myWorkshops, summaries, registrations]);

  // value of a group of rows for the chosen metric
  const valueOf = useCallback((group) => {
    const sum = (k) => group.reduce((s, r) => s + (r[k] || 0), 0);
    switch (metric) {
      case 'registrations': return sum('registrations');
      case 'fill': return pct(sum('registrations'), sum('seats'));
      case 'attendance': return pct(sum('attended'), sum('registrations'));
      case 'seats': return sum('seats');
      case 'attended': return sum('attended');
      default: return sum('registered');
    }
  }, [metric]);
  const isPercent = metric === 'fill' || metric === 'attendance';

  const bars = useMemo(() => {
    if (period === 'skill') {
      return SKILLS.map((s) => ({ label: SKILL_STYLE[s].label, value: valueOf(rows.filter((r) => r.skill === s)) }));
    }
    if (period === 'month') {
      return lastMonths(6).map((m) => ({ label: m.label, value: valueOf(rows.filter((r) => monthKey(r.date) === m.key)) }));
    }
    // workshop-wise: 7 workshops around today
    const sorted = [...rows].sort((a, b) => new Date(a.date) - new Date(b.date));
    const firstUpcoming = sorted.findIndex((r) => !isPast(r.date));
    const end = firstUpcoming === -1 ? sorted.length : Math.min(sorted.length, firstUpcoming + 4);
    return sorted.slice(Math.max(0, end - 7), end).map((r) => ({ label: r.label.split(' ')[0].slice(0, 8), value: valueOf([r]) }));
  }, [period, rows, valueOf]);

  const headline = isPercent ? valueOf(rows) : valueOf(rows);
  const headlineLabel = {
    registrations: 'kul registrations', fill: 'seats bhari (average)', attendance: 'attendance rate', seats: 'kul seats',
    registered: 'kul registrations', attended: 'workshops attend kiye',
  }[metric];

  // ---- recent workshop (organizer: registrations over time of the latest one) ----
  const recent = useMemo(() => {
    if (isOrg) {
      const withRegs = myWorkshops.filter((w) => w.registeredCount > 0);
      const past = withRegs.filter((w) => isPast(w.date));
      return past[past.length - 1] || withRegs[0] || myWorkshops[0];
    }
    const sorted = [...registrations].sort((a, b) => new Date(b.workshop.date) - new Date(a.workshop.date));
    return sorted[0]?.workshop;
  }, [isOrg, myWorkshops, registrations]);

  useEffect(() => {
    if (!isOrg || !recent) { setRecentRegs([]); return; }
    axios.get(`${API_URL}/workshops/${recent._id}/registrations`)
      .then((r) => setRecentRegs(r.data.data))
      .catch(() => setRecentRegs([]));
  }, [isOrg, recent]);

  const trend = useMemo(() => {
    if (isOrg) return cumulative(recentRegs.map((r) => r.createdAt), 14);
    return cumulative(registrations.map((r) => r.createdAt), 30);
  }, [isOrg, recentRegs, registrations]);

  const recentSummary = isOrg && recent ? summaries[recent._id] : null;
  const attendedCount = registrations.filter((r) => r.status === 'attended').length;
  const pastCount = registrations.filter((r) => isPast(r.workshop.date)).length;
  const nextReg = registrations.filter((r) => !isPast(r.workshop.date)).sort((a, b) => new Date(a.workshop.date) - new Date(b.workshop.date))[0];
  const periodLabel = periods.find((p) => p.key === period)?.label;
  const empty = rows.length === 0;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ width: 42 }} />
        <T weight="semibold" size={18}>Statistic</T>
        <IconButton icon="time-outline" onPress={() => navigation.navigate(isOrg ? 'Workshops' : 'MyRegistrations')} accessibilityLabel="History" />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18, marginTop: 16 }} contentContainerStyle={{ paddingHorizontal: 18 }}>
        {metrics.map((m) => <Chip key={m.key} label={m.label} icon={m.icon} active={metric === m.key} onPress={() => setMetric(m.key)} />)}
      </ScrollView>

      {empty ? (
        <View style={{ marginTop: 18 }}>
          <EmptyState
            icon="stats-chart-outline"
            title="Abhi data nahi hai"
            text={isOrg ? 'Workshop banao aur registrations aane do, yahan chart dikhenge.' : 'Kisi workshop me register karo, yahan aapki progress dikhegi.'}
            action={isOrg ? 'Workshop banao' : 'Workshops dekho'}
            onAction={() => navigation.navigate(isOrg ? 'CreateWorkshop' : 'Workshops')}
          />
        </View>
      ) : (
        <>
          <FadeUp delay={60}>
            <Glass style={{ padding: 16, marginTop: 14 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <View>
                  <RollingNumber key={metric} value={headline} size={30} suffix={isPercent ? '%' : undefined} />
                  <T size={12} color={colors.subtext}>{headlineLabel}</T>
                </View>
                <PressScale onPress={() => setPeriodOpen(true)} scaleTo={0.94} accessibilityLabel="Period badlo">
                  <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.glassStrong, borderColor: colors.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 }}>
                    <T size={12} weight="medium">{periodLabel}</T>
                    <Ionicons name="chevron-down" size={14} color={colors.text} style={{ marginLeft: 4 }} />
                  </View>
                </PressScale>
              </View>
              <Glass style={{ padding: 10, paddingTop: 6, borderRadius: 20 }}>
                <BarChart data={bars} animKey={`${metric}-${period}`} format={(v) => (isPercent ? `${v}%` : String(v))} />
              </Glass>
            </Glass>
          </FadeUp>

          <SectionHead title={isOrg ? 'Recent workshop' : 'Meri progress'} action="Sab dekho" onAction={() => navigation.navigate(isOrg ? 'Workshops' : 'MyRegistrations')} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <FadeUp delay={120} style={{ flex: 1.15 }}>
              <Glass style={{ padding: 14, flex: 1 }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.terracotta, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                  <Ionicons name="pulse" size={16} color="#fff" />
                </View>
                <ScrubLine values={trend.values} labels={trend.labels} height={110} format={(v) => `${v}`} />
                <T size={13} color={colors.subtext} style={{ marginTop: 4 }}>{isOrg ? 'Registrations' : 'Registrations (30 din)'}</T>
                <RollingNumber value={trend.values[trend.values.length - 1] || 0} size={22} suffix="total" />
              </Glass>
            </FadeUp>
            <View style={{ flex: 1, gap: 12 }}>
              {isOrg ? (
                <>
                  <MiniCard icon="checkmark-done" color={colors.leaf} title="Attendance" value={recentSummary?.attendanceRate || 0} unit="%" delay={180} />
                  <MiniCard icon="grid" color={colors.sky} title="Seats bhari" value={recent ? pct(recent.registeredCount, recent.maxParticipants) : 0} unit="%" delay={240} />
                </>
              ) : (
                <>
                  <MiniCard icon="checkmark-done" color={colors.leaf} title="Attendance" value={pct(attendedCount, pastCount)} unit="%" delay={180} />
                  <MiniCard icon="hourglass" color={colors.sky} title="Agla workshop" value={nextReg ? Math.max(0, daysUntil(nextReg.workshop.date)) : 0} unit="din" delay={240} />
                </>
              )}
            </View>
          </View>
          <T size={12} color={colors.subtext} style={{ marginTop: 10 }}>
            {recent ? `${recent.title} (${shortDate(recent.date)}). ` : ''}Line pe ungli ghuma ke value padho.
          </T>
        </>
      )}

      <BottomSheet visible={periodOpen} onClose={() => setPeriodOpen(false)} title="Chart kaise dikhe?" subtitle="Bars kis hisaab se bane">
        {periods.map((p) => (
          <ActionRow
            key={p.key}
            icon={p.icon}
            iconColor={period === p.key ? colors.turmeric : colors.ink}
            title={p.label}
            right={period === p.key ? <Ionicons name="checkmark-circle" size={22} color={colors.turmeric} /> : null}
            onPress={() => { setPeriod(p.key); setPeriodOpen(false); }}
          />
        ))}
      </BottomSheet>
    </Screen>
  );
}
