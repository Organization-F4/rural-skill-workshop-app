// Profile tab: user card with rolling stats, account settings,
// preferences (favourite skills, appearance Auto/Light/Dark), privacy and sign out.
import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { usePrefs } from '../utils/prefs';
import { useTheme, SKILL_STYLE } from '../theme/ThemeContext';
import { Screen, Glass, T, Avatar, IconButton, FadeUp, Switch, Segmented, Chip, Button } from '../components/kit';
import RollingNumber from '../components/RollingNumber';
import ActionRow from '../components/ActionRow';
import BottomSheet from '../components/BottomSheet';
import { SKILLS, isPast, confirmAction } from '../utils/ui';
import { pct, rateLabel } from '../utils/stats';

function Tile({ label, value, unit, delay }) {
  const { colors } = useTheme();
  return (
    <Glass strong style={{ flex: 1, padding: 12, borderRadius: 18 }}>
      <T size={12} color={colors.subtext}>{label}</T>
      <RollingNumber value={value} size={24} suffix={unit} delay={delay} />
    </Glass>
  );
}

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const { colors, mode, setMode } = useTheme();
  const { registrations, myWorkshops, summaries, unread, refresh } = useData();
  const { prefs, update, clear } = usePrefs();
  const [sheet, setSheet] = useState(null); // 'info' | 'interests' | 'privacy'
  const isOrg = user?.role === 'organizer';

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  let tiles;
  let rate;
  if (isOrg) {
    const regs = myWorkshops.reduce((s, w) => s + (w.registeredCount || 0), 0);
    const sums = Object.values(summaries);
    rate = pct(sums.reduce((s, x) => s + x.attended, 0), sums.reduce((s, x) => s + x.total, 0));
    tiles = [
      { label: 'Workshops', value: myWorkshops.length },
      { label: 'Log jude', value: regs },
      { label: 'Aane wale', value: myWorkshops.filter((w) => !isPast(w.date)).length },
    ];
  } else {
    const attended = registrations.filter((r) => r.status === 'attended').length;
    rate = pct(attended, registrations.filter((r) => isPast(r.workshop.date)).length);
    tiles = [
      { label: 'Registered', value: registrations.length },
      { label: 'Attended', value: attended },
      { label: 'Skills', value: new Set(registrations.map((r) => r.workshop.skillType)).size, unit: '/5' },
    ];
  }

  const signOut = async () => {
    const ok = await confirmAction('Sign out', 'Kya aap sign out karna chahte hain?', 'Sign out');
    if (ok) await logout();
  };

  const forget = async () => {
    const ok = await confirmAction('Phone ka data mitao', 'Saved workshops, pasand ki skills aur settings is phone se hat jayengi. Aapka account aur registrations server pe rahenge.', 'Mitao');
    if (ok) { clear(); setSheet(null); }
  };

  const toggleInterest = (s) => update((p) => ({ interests: p.interests.includes(s) ? p.interests.filter((x) => x !== s) : [...p.interests, s] }));

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ width: 42 }} />
        <T weight="semibold" size={18}>Profile</T>
        <IconButton icon="create-outline" onPress={() => setSheet('info')} accessibilityLabel="Personal information" />
      </View>

      <FadeUp delay={60}>
        <Glass style={{ padding: 16, marginTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar name={user?.name} size={60} />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <T weight="bold" size={20} numberOfLines={1}>{user?.name}</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                <Ionicons name="location-outline" size={13} color={colors.subtext} />
                <T size={13} color={colors.subtext} style={{ marginLeft: 3 }} numberOfLines={1}>{user?.location}</T>
              </View>
            </View>
            <View style={{ backgroundColor: colors.ink, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
              <T size={11} weight="semibold" color={colors.onInk}>{isOrg ? 'Organizer' : 'Participant'}</T>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            {tiles.map((t, i) => <Tile key={t.label} {...t} delay={120 + i * 80} />)}
          </View>
          <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 12 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T size={13} color={colors.subtext}>Attendance rate</T>
            <T size={13} weight="semibold">{rate}% · {rateLabel(rate)}</T>
          </View>
        </Glass>
      </FadeUp>

      <T weight="semibold" size={17} style={{ marginTop: 22, marginBottom: 12 }}>Account settings</T>
      <FadeUp delay={120}>
        <ActionRow plainIcon icon="person-outline" title="Personal information" onPress={() => setSheet('info')} />
        <ActionRow plainIcon icon="notifications-outline" title="Notifications" value={unread ? `${unread} naye` : 'Sab padhe'} onPress={() => navigation.navigate('Notifications')} />
        {!isOrg ? <ActionRow plainIcon icon="list-outline" title="Meri registrations" value={`${registrations.length}`} onPress={() => navigation.navigate('MyRegistrations')} /> : null}
        <ActionRow plainIcon icon="alarm-outline" title="Workshop reminders" right={<Switch value={prefs.reminders} onChange={(v) => update({ reminders: v })} accessibilityLabel="Workshop reminders" />} />
        <ActionRow plainIcon icon="volume-medium-outline" title="Sound" right={<Switch value={prefs.sound} onChange={(v) => update({ sound: v })} accessibilityLabel="Sound" />} />
      </FadeUp>

      <T weight="semibold" size={17} style={{ marginTop: 22, marginBottom: 12 }}>Preferences</T>
      <FadeUp delay={160}>
        {!isOrg ? (
          <ActionRow plainIcon icon="heart-outline" title="Pasand ki skills" value={prefs.interests.length ? `${prefs.interests.length} chuni` : 'Koi nahi'} onPress={() => setSheet('interests')} />
        ) : null}
        <Glass strong style={{ padding: 14, borderRadius: 20, marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="phone-portrait-outline" size={20} color={colors.text} style={{ width: 34, textAlign: 'center', marginRight: 8 }} />
            <T weight="semibold" size={15}>Appearance</T>
          </View>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[{ value: 'auto', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]}
          />
        </Glass>
        <ActionRow plainIcon icon="shield-checkmark-outline" title="Privacy & data" value="Is phone pe" onPress={() => setSheet('privacy')} />
        <ActionRow plainIcon danger icon="log-out-outline" title="Sign out" onPress={signOut} right={null} />
      </FadeUp>

      <T size={12} color={colors.faint} style={{ textAlign: 'center', marginTop: 10 }}>
        Rural Skill Workshop {Constants.expoConfig?.version || '1.0.0'}
      </T>

      {/* Personal information */}
      <BottomSheet visible={sheet === 'info'} onClose={() => setSheet(null)} title="Personal information" subtitle="Aapke account ki jaankari">
        <ActionRow icon="person" iconColor={colors.turmeric} title={user?.name} subtitle="Naam" />
        <ActionRow icon="mail" iconColor={colors.sky} title={user?.email} subtitle="Email" />
        <ActionRow icon="call" iconColor={colors.leaf} title={user?.phone || 'Nahi diya'} subtitle="Mobile (SMS alerts ke liye)" />
        <ActionRow icon="location" iconColor={colors.terracotta} title={user?.location} subtitle="Jagah" />
      </BottomSheet>

      {/* Favourite skills */}
      <BottomSheet visible={sheet === 'interests'} onClose={() => setSheet(null)} title="Pasand ki skills" subtitle="Inke workshops list me sabse upar aayenge">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 }}>
          {SKILLS.map((s) => (
            <Chip key={s} label={SKILL_STYLE[s].label} icon={SKILL_STYLE[s].icon} active={prefs.interests.includes(s)} onPress={() => toggleInterest(s)} />
          ))}
        </View>
      </BottomSheet>

      {/* Privacy */}
      <BottomSheet visible={sheet === 'privacy'} onClose={() => setSheet(null)} title="Privacy & data" subtitle="Kya kahan rakha jata hai">
        <T size={14} color={colors.subtext} style={{ lineHeight: 21 }}>
          Aapka account, workshops aur registrations server pe save hote hain. Saved workshops, pasand ki skills, sound,
          reminders aur appearance sirf is phone pe rehte hain.
        </T>
        <Button title="Is phone ka data mitao" variant="danger" icon="trash-outline" onPress={forget} style={{ marginTop: 16 }} />
      </BottomSheet>
    </Screen>
  );
}
