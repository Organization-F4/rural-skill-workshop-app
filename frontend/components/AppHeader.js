// Header for inner screens: glass back button, title, and a bell with an unread dot.
import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { useData } from '../context/DataContext';
import { TopBar, IconButton } from './kit';

export default function AppHeader({ title, showBell = true, right }) {
  const navigation = useNavigation();
  const data = useData();
  const bell = showBell ? (
    <IconButton icon="notifications-outline" dot={data?.unread > 0} onPress={() => navigation.navigate('Notifications')} accessibilityLabel="Notifications" />
  ) : undefined;
  return <TopBar title={title} onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined} right={right || bell} />;
}
