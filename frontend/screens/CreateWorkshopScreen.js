import React from 'react';
import axios from 'axios';
import AppHeader from '../components/AppHeader';
import WorkshopForm from '../components/WorkshopForm';
import { Screen } from '../components/kit';
import { API_URL } from '../config';
import { showMessage, errorMessage } from '../utils/ui';

export default function CreateWorkshopScreen({ navigation }) {
  const handleCreate = async (data) => {
    try {
      await axios.post(`${API_URL}/workshops`, data);
      showMessage('Success', 'Workshop ban gaya! 🎉');
      navigation.goBack(); // lists refresh on focus
    } catch (err) {
      showMessage('Failed', errorMessage(err, 'Workshop nahi bana'));
    }
  };

  return (
    <Screen tabBarSpace={false}>
      <AppHeader title="Naya workshop" showBell={false} />
      <WorkshopForm submitLabel="Workshop banao" onSubmit={handleCreate} />
    </Screen>
  );
}
