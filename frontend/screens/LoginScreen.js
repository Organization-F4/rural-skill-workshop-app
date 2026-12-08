import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { Screen, Glass, T, Field, Button, FadeUp, PressScale } from '../components/kit';
import { showMessage, errorMessage } from '../utils/ui';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hide, setHide] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      showMessage('Error', 'Email aur password daalo');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (error) {
      showMessage('Login Failed', errorMessage(error, 'Login nahi ho paya'));
      setLoading(false);
    }
  };

  return (
    <Screen tabBarSpace={false} contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <FadeUp>
        <View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="leaf" size={32} color={colors.onInk} />
        </View>
        <T size={32} style={{ marginTop: 22, lineHeight: 40 }}>
          Gaon me hi <T size={32} weight="bold">naya hunar</T> seekho.
        </T>
        <T size={14} color={colors.subtext} style={{ marginTop: 8 }}>Rural Skill Workshop me login karo</T>
      </FadeUp>

      <FadeUp delay={120}>
        <Glass style={{ padding: 16, marginTop: 26, gap: 12 }}>
          <Field icon="mail-outline" placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          <View>
            <Field icon="lock-closed-outline" placeholder="Password" secureTextEntry={hide} value={password} onChangeText={setPassword} onSubmitEditing={handleLogin} style={{ paddingRight: 48 }} />
            <PressScale onPress={() => setHide(!hide)} style={{ position: 'absolute', right: 14, top: 14 }} accessibilityLabel={hide ? 'Password dikhao' : 'Password chhupao'}>
              <Ionicons name={hide ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.subtext} />
            </PressScale>
          </View>
          <Button title="Login" icon="arrow-forward" onPress={handleLogin} loading={loading} />
        </Glass>
      </FadeUp>

      <FadeUp delay={200}>
        <PressScale onPress={() => navigation.navigate('Register')} style={{ marginTop: 18, alignSelf: 'center' }} accessibilityLabel="Register">
          <T size={14} color={colors.subtext}>Account nahi hai? <T size={14} weight="semibold">Register karo</T></T>
        </PressScale>
      </FadeUp>
    </Screen>
  );
}
