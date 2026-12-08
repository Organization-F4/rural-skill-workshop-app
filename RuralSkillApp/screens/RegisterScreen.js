import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, ScrollView
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { showMessage, errorMessage } from '../utils/ui';

const FIELDS = [
  { key: 'name', placeholder: 'Name' },
  { key: 'email', placeholder: 'Email', keyboardType: 'email-address', autoCapitalize: 'none' },
  { key: 'location', placeholder: 'Location (gaon / shehar)' },
  { key: 'phone', placeholder: 'Mobile number (optional, SMS ke liye)', keyboardType: 'phone-pad', autoCapitalize: 'none' },
];

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'participant', location: '', phone: '', organizerCode: '',
  });
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const { name, email, password, location, phone } = form;
    if (!name.trim() || !email.trim() || !password || !location.trim()) {
      showMessage('Error', 'Name, email, password aur location bharo.');
      return;
    }
    if (password.length < 6) {
      showMessage('Error', 'Password kam se kam 6 characters ka ho.');
      return;
    }
    if (phone && !/^\+?[0-9]{10,13}$/.test(phone.replace(/[\s-]/g, ''))) {
      showMessage('Error', 'Mobile number sahi daalo (10 digits).');
      return;
    }
    setLoading(true);
    try {
      await register({ ...form, email: email.trim(), phone: phone.trim() || undefined });
      // Navigation automatically handled by AppNavigator (PRJ-A65E-0003)
    } catch (err) {
      showMessage('Registration Failed', errorMessage(err, 'Kuch galat hua.'));
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>🌾 Register</Text>

      {FIELDS.map((f) => (
        <TextInput
          key={f.key}
          style={styles.input}
          placeholder={f.placeholder}
          value={form[f.key]}
          onChangeText={(val) => setForm({ ...form, [f.key]: val })}
          autoCapitalize={f.autoCapitalize || 'words'}
          keyboardType={f.keyboardType || 'default'}
        />
      ))}

      <TextInput
        style={styles.input}
        placeholder="Password (min 6)"
        secureTextEntry
        value={form.password}
        onChangeText={(val) => setForm({ ...form, password: val })}
      />

      <Text style={styles.label}>Aap kaun hain?</Text>
      <View style={styles.roleRow}>
        {['participant', 'organizer'].map((r) => (
          <TouchableOpacity
            key={r}
            style={[styles.roleBtn, form.role === r && styles.roleBtnActive]}
            onPress={() => setForm({ ...form, role: r })}
          >
            <Text style={[styles.roleText, form.role === r && styles.roleTextActive]}>
              {r === 'participant' ? 'Participant (seekhna hai)' : 'Organizer (sikhana hai)'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {form.role === 'organizer' && (
        <TextInput
          style={styles.input}
          placeholder="Organizer code (agar admin ne diya hai)"
          value={form.organizerCode}
          onChangeText={(val) => setForm({ ...form, organizerCode: val })}
          autoCapitalize="none"
        />
      )}

      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.buttonText}>Register</Text>
        }
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>Already have an account? Login</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', color: '#2E7D32', marginBottom: 24 },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 12, borderRadius: 8, marginBottom: 15, fontSize: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#555', marginBottom: 8 },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  roleBtn: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#2E7D32', alignItems: 'center' },
  roleBtnActive: { backgroundColor: '#2E7D32' },
  roleText: { color: '#2E7D32', fontWeight: '600', fontSize: 13, textAlign: 'center' },
  roleTextActive: { color: '#fff' },
  button: { backgroundColor: '#2E7D32', padding: 15, borderRadius: 8, alignItems: 'center', minHeight: 50, justifyContent: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  link: { textAlign: 'center', marginTop: 15, color: '#2E7D32' }
});
