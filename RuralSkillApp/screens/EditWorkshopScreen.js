// PRJ-A65E-0012: Edit workshop flow
import React from 'react';
import { View, StyleSheet } from 'react-native';
import axios from 'axios';
import AppHeader from '../components/AppHeader';
import WorkshopForm from '../components/WorkshopForm';
import { API_URL } from '../config';
import { showMessage, errorMessage, toInputDate } from '../utils/ui';

export default function EditWorkshopScreen({ route, navigation }) {
  const { workshop } = route.params;

  const handleUpdate = async (data) => {
    try {
      await axios.put(`${API_URL}/workshops/${workshop._id}`, data);
      showMessage('Success', 'Workshop update ho gaya! Registered logon ko notification chala gaya.');
      navigation.goBack();
    } catch (err) {
      showMessage('Failed', errorMessage(err, 'Update nahi hua'));
    }
  };

  return (
    <View style={styles.container}>
      <AppHeader title="✏️ Edit Workshop" />
      <WorkshopForm
        initial={{
          title: workshop.title || '',
          skillType: workshop.skillType || 'tailoring',
          location: workshop.location || '',
          date: toInputDate(workshop.date),
          maxParticipants: String(workshop.maxParticipants ?? 30),
          description: workshop.description || '',
        }}
        submitLabel="Update Workshop"
        buttonColor="#1565C0"
        onSubmit={handleUpdate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
});
