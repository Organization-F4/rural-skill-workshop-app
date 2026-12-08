// PRJ-A65E-0012: Edit workshop flow
import React from 'react';
import axios from 'axios';
import AppHeader from '../components/AppHeader';
import WorkshopForm from '../components/WorkshopForm';
import { Screen } from '../components/kit';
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
    <Screen tabBarSpace={false}>
      <AppHeader title="Workshop badlo" showBell={false} />
      <WorkshopForm
        initial={{
          title: workshop.title || '',
          skillType: workshop.skillType || 'tailoring',
          location: workshop.location || '',
          date: toInputDate(workshop.date),
          maxParticipants: String(workshop.maxParticipants ?? 30),
          description: workshop.description || '',
        }}
        submitLabel="Save karo"
        submitIcon="save-outline"
        onSubmit={handleUpdate}
      />
    </Screen>
  );
}
