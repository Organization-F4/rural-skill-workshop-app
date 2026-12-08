// Shared form for Create + Edit workshop
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { SKILLS, validateDateInput } from '../utils/ui';

export default function WorkshopForm({ initial, submitLabel, buttonColor = '#2E7D32', onSubmit }) {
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

  const field = (key, label, props = {}) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, errors[key] && styles.inputError, props.multiline && styles.textarea]}
        value={String(form[key])}
        onChangeText={set(key)}
        {...props}
      />
      {errors[key] ? <Text style={styles.error}>{errors[key]}</Text> : null}
    </>
  );

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
      {field('title', 'Workshop Title', { placeholder: 'e.g. Tailoring Basics' })}

      <Text style={styles.label}>Skill Type</Text>
      <View style={styles.skillRow}>
        {SKILLS.map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.skillChip, form.skillType === s && styles.skillActive]}
            onPress={() => set('skillType')(s)}
          >
            <Text style={[styles.skillText, form.skillType === s && styles.skillTextActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {field('location', 'Location', { placeholder: 'e.g. Patna' })}
      {field('date', 'Date (YYYY-MM-DD)', { placeholder: 'e.g. 2026-12-25', autoCapitalize: 'none' })}
      {field('maxParticipants', 'Max Participants', { placeholder: '30', keyboardType: 'number-pad' })}
      {field('description', 'Description', { placeholder: 'Workshop ke baare mein...', multiline: true })}

      <TouchableOpacity style={[styles.button, { backgroundColor: buttonColor }]} onPress={handleSubmit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{submitLabel}</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: 16, paddingBottom: 40 },
  label: { fontSize: 14, fontWeight: '600', color: '#555', marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, fontSize: 15 },
  inputError: { borderColor: '#c62828' },
  error: { color: '#c62828', fontSize: 12, marginTop: 4 },
  textarea: { height: 80, textAlignVertical: 'top' },
  skillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { borderWidth: 1, borderColor: '#2E7D32', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  skillActive: { backgroundColor: '#2E7D32' },
  skillText: { color: '#2E7D32', fontSize: 13 },
  skillTextActive: { color: '#fff' },
  button: { padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 24 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
