import React from 'react';
import { View, StyleSheet } from 'react-native';
import axios from 'axios';
import AppHeader from '../components/AppHeader';
import WorkshopForm from '../components/WorkshopForm';
import { API_URL } from '../config';
import { showMessage, errorMessage } from '../utils/ui';

export default function CreateWorkshopScreen({ navigation }) {
  const handleCreate = async (data) => {
    try {
      await axios.post(`${API_URL}/workshops`, data);
      showMessage('Success', 'Workshop ban gaya! 🎉');
      navigation.goBack(); // Dashboard refreshes on focus
    } catch (err) {
      showMessage('Failed', errorMessage(err, 'Workshop nahi bana'));
    }
  };

  return (
    <View style={styles.container}>
      <AppHeader title="➕ Create Workshop" />
      <WorkshopForm submitLabel="Create Workshop" onSubmit={handleCreate} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
});
