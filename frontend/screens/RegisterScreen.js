import React, { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { Screen, Glass, T, Field, Button, FadeUp, PressScale, Segmented, TopBar } from '../components/kit';
import { showMessage, errorMessage } from '../utils/ui';

const FIELDS = [
  { key: 'name', placeholder: 'Naam', icon: 'person-outline' },
  { key: 'email', placeholder: 'Email', icon: 'mail-outline', keyboardType: 'email-address', autoCapitalize: 'none' },
  { key: 'location', placeholder: 'Gaon / shehar', icon: 'location-outline' },
  { key: 'phone', placeholder: 'Mobile (optional, SMS ke liye)', icon: 'call-outline', keyboardType: 'phone-pad', autoCapitalize: 'none' },
];

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const { colors } = useTheme();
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
      // AppNavigator switches to the app automatically
    } catch (err) {
      showMessage('Registration Failed', errorMessage(err, 'Kuch galat hua.'));
      setLoading(false);
    }
  };

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <Screen tabBarSpace={false}>
      <TopBar title="Naya account" onBack={() => navigation.goBack()} />
      <FadeUp>
        <T size={26} style={{ lineHeight: 34 }}>Chaliye <T size={26} weight="bold">shuru karte hain</T></T>
        <T size={13} color={colors.subtext} style={{ marginTop: 4 }}>Do minute me account banao</T>
      </FadeUp>

      <FadeUp delay={100}>
        <Glass style={{ padding: 16, marginTop: 20, gap: 12 }}>
          <T weight="semibold" size={14}>Aap kaun hain?</T>
          <Segmented
            value={form.role}
            onChange={set('role')}
            options={[{ value: 'participant', label: 'Seekhna hai' }, { value: 'organizer', label: 'Sikhana hai' }]}
          />
          {FIELDS.map((f) => (
            <Field
              key={f.key}
              icon={f.icon}
              placeholder={f.placeholder}
              value={form[f.key]}
              onChangeText={set(f.key)}
              autoCapitalize={f.autoCapitalize || 'words'}
              keyboardType={f.keyboardType || 'default'}
            />
          ))}
          <Field icon="lock-closed-outline" placeholder="Password (kam se kam 6)" secureTextEntry value={form.password} onChangeText={set('password')} />
          {form.role === 'organizer' ? (
            <FadeUp>
              <Field icon="key-outline" placeholder="Organizer code (agar admin ne diya hai)" value={form.organizerCode} onChangeText={set('organizerCode')} autoCapitalize="none" />
            </FadeUp>
          ) : null}
          <Button title="Account banao" icon="checkmark" onPress={handleRegister} loading={loading} />
        </Glass>
      </FadeUp>

      <View style={{ alignItems: 'center', marginTop: 18 }}>
        <PressScale onPress={() => navigation.navigate('Login')} accessibilityLabel="Login">
          <T size={14} color={colors.subtext}>Account hai? <T size={14} weight="semibold">Login karo</T></T>
        </PressScale>
      </View>
    </Screen>
  );
}
