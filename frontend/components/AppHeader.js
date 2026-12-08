// PRJ-A65E-0048: Logout button
// Back button (when there is a screen to go back to) + bell button for Notifications
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { confirmAction } from '../utils/ui';

export default function AppHeader({ title, showBell = true }) {
  const { user, logout } = useAuth();
  const navigation = useNavigation();
  const canGoBack = navigation.canGoBack();

  const handleLogout = async () => {
    const ok = await confirmAction('Logout', 'Kya aap logout karna chahte hain?', 'Logout');
    if (ok) await logout();
  };

  return (
    <View style={styles.header}>
      {canGoBack && (
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Text style={styles.back}>‹</Text>
        </TouchableOpacity>
      )}
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      <View style={styles.right}>
        {user && (
          <>
            {showBell && (
              <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={styles.bellBtn} accessibilityLabel="Notifications">
                <Text style={styles.bell}>🔔</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingTop: Platform.OS === 'web' ? 16 : 50, paddingBottom: 12,
    backgroundColor: '#2E7D32',
  },
  backBtn: { paddingRight: 12, paddingVertical: 2 },
  back: { fontSize: 30, color: '#fff', lineHeight: 30 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#fff', flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bellBtn: { padding: 4 },
  bell: { fontSize: 20 },
  logoutBtn: { backgroundColor: '#c62828', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  logoutText: { color: '#fff', fontSize: 13, fontWeight: '600' },
});
