// Shared form for Create + Edit workshop: live preview banner, skill chips,
// quick date picker (next 30 days) and number stepper for seats.
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, SKILL_STYLE } from '../theme/ThemeContext';
import { Glass, T, Field, Button, Chip, PressScale, FadeUp } from './kit';
import SkillArt from './SkillArt';
import { SKILLS, validateDateInput, toInputDate } from '../utils/ui';

const DAY = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function WorkshopForm({ initial, submitLabel, onSubmit, submitIcon = 'checkmark' }) {
  const { colors } = useTheme();
  const [form, setForm] = useState({
    title: '', skillType: 'tailoring', location: '', date: '', maxParticipants: '30', description: '',
    ...initial,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Title bharo.';
    if (!form.location.trim()) e.location = 'Location bharo.';
    const dateError = validateDateInput(form.date.trim());
    if (dateError) e.date = dateError;
    const max = Number(form.maxParticipants);
    if (!Number.isInteger(max) || max < 1 || max > 1000) e.maxParticipants = '1 se 1000 ke beech number daalo.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        skillType: form.skillType,
        location: form.location.trim(),
        date: form.date.trim(),
        maxParticipants: Number(form.maxParticipants),
        description: form.description.trim(),
      });
    } finally {
      setLoading(false);
    }
  };

  const stepSeats = (d) => {
    const n = Math.min(1000, Math.max(1, (Number(form.maxParticipants) || 0) + d));
    set('maxParticipants')(String(n));
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 30 }, (_, i) => new Date(today.getTime() + i * 86400000));

  const label = (text) => <T weight="semibold" size={14} style={{ marginTop: 16, marginBottom: 8 }}>{text}</T>;
  const err = (key) => (errors[key] ? <T size={12} color={colors.danger} style={{ marginTop: 4 }}>{errors[key]}</T> : null);

  return (
    <>
      {/* live preview */}
      <FadeUp>
        <SkillArt skill={form.skillType} style={{ height: 130 }} iconSize={110}>
          <View style={{ flex: 1, padding: 16, justifyContent: 'flex-end' }}>
            <T weight="bold" size={20} color="#fff" numberOfLines={2}>{form.title || 'Workshop ka naam'}</T>
            <T size={12} color="rgba(255,255,255,0.9)" style={{ marginTop: 2 }}>
              {SKILL_STYLE[form.skillType].label} · {form.location || 'Jagah'} · {form.date || 'Date'}
            </T>
          </View>
        </SkillArt>
      </FadeUp>

      <Glass style={{ padding: 16, marginTop: 14 }}>
        {label('Workshop title')}
        <Field icon="create-outline" placeholder="jaise: Silai ki shuruaat" value={form.title} onChangeText={set('title')} />
        {err('title')}

        {label('Skill')}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
          {SKILLS.map((s) => (
            <Chip key={s} label={SKILL_STYLE[s].label} icon={SKILL_STYLE[s].icon} active={form.skillType === s} onPress={() => set('skillType')(s)} />
          ))}
        </View>

        {label('Jagah')}
        <Field icon="location-outline" placeholder="jaise: Panchayat Bhawan, Patna" value={form.location} onChangeText={set('location')} />
        {err('location')}

        {label('Date')}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {days.map((d) => {
            const v = toInputDate(d);
            const on = form.date === v;
            return (
              <PressScale key={v} onPress={() => set('date')(v)} scaleTo={0.9} accessibilityLabel={d.toDateString()}>
                <View style={{ width: 52, paddingVertical: 8, borderRadius: 16, alignItems: 'center', backgroundColor: on ? colors.ink : colors.glassStrong, borderWidth: 1, borderColor: colors.border }}>
                  <T size={11} color={on ? colors.onInk : colors.subtext}>{DAY[d.getDay()]}</T>
                  <T weight="semibold" size={16} color={on ? colors.onInk : colors.text}>{d.getDate()}</T>
                  <T size={10} color={on ? colors.onInk : colors.subtext}>{d.toLocaleDateString('en-IN', { month: 'short' })}</T>
                </View>
              </PressScale>
            );
          })}
        </ScrollView>
        <Field icon="calendar-outline" placeholder="ya likho: YYYY-MM-DD" value={form.date} onChangeText={set('date')} autoCapitalize="none" style={{ marginTop: 10 }} />
        {err('date')}

        {label('Kitni seats')}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <PressScale onPress={() => stepSeats(-5)} scaleTo={0.88} accessibilityLabel="5 kam">
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.glassStrong, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="remove" size={20} color={colors.text} />
            </View>
          </PressScale>
          <Field placeholder="30" value={String(form.maxParticipants)} onChangeText={set('maxParticipants')} keyboardType="number-pad" style={{ flex: 1 }} />
          <PressScale onPress={() => stepSeats(5)} scaleTo={0.88} accessibilityLabel="5 zyada">
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="add" size={20} color={colors.onInk} />
            </View>
          </PressScale>
        </View>
        {err('maxParticipants')}

        {label('Description')}
        <Field placeholder="Workshop me kya sikhaya jayega…" value={form.description} onChangeText={set('description')} multiline />

        <Button title={submitLabel} icon={submitIcon} onPress={handleSubmit} loading={loading} style={{ marginTop: 20 }} />
      </Glass>
    </>
  );
}
