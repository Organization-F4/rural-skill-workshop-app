// PRJ-A65E-0003: Protect frontend navigation
// Logged out: Login / Register. Logged in: four tabs (Home, Workshops, Statistic, Profile)
// with the floating tab bar, plus inner screens on a stack above them.
import React from 'react';
import { View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { Background, Spinner } from '../components/kit';
import TabBar from '../components/TabBar';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import StatsScreen from '../screens/StatsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import OrganizerDashboard from '../screens/OrganizerDashboard';
import WorkshopListScreen from '../screens/WorkshopListScreen';
import WorkshopDetailsScreen from '../screens/WorkshopDetailsScreen';
import MyRegistrationsScreen from '../screens/MyRegistrationsScreen';
import CreateWorkshopScreen from '../screens/CreateWorkshopScreen';
import EditWorkshopScreen from '../screens/EditWorkshopScreen';
import RegisteredUsersScreen from '../screens/RegisteredUsersScreen';
import NotificationScreen from '../screens/NotificationScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const screenOptions = { headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: 'transparent' } };

function MainTabs({ organizer }) {
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: 'transparent' } }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Workshops" component={organizer ? OrganizerDashboard : WorkshopListScreen} />
      <Tab.Screen name="Statistic" component={StatsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const AuthStack = () => (
  <Stack.Navigator screenOptions={screenOptions}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

const ParticipantStack = () => (
  <Stack.Navigator screenOptions={screenOptions}>
    <Stack.Screen name="Main">{() => <MainTabs organizer={false} />}</Stack.Screen>
    <Stack.Screen name="WorkshopDetails" component={WorkshopDetailsScreen} />
    <Stack.Screen name="MyRegistrations" component={MyRegistrationsScreen} />
    <Stack.Screen name="Notifications" component={NotificationScreen} />
  </Stack.Navigator>
);

const OrganizerStack = () => (
  <Stack.Navigator screenOptions={screenOptions}>
    <Stack.Screen name="Main">{() => <MainTabs organizer />}</Stack.Screen>
    <Stack.Screen name="CreateWorkshop" component={CreateWorkshopScreen} options={{ animation: 'slide_from_bottom' }} />
    <Stack.Screen name="EditWorkshop" component={EditWorkshopScreen} options={{ animation: 'slide_from_bottom' }} />
    <Stack.Screen name="RegisteredUsers" component={RegisteredUsersScreen} />
    <Stack.Screen name="Notifications" component={NotificationScreen} />
  </Stack.Navigator>
);

export default function AppNavigator() {
  const { user, loading } = useAuth();
  const { colors, isDark } = useTheme();

  if (loading) {
    return (
      <Background>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Spinner size={34} />
        </View>
      </Background>
    );
  }

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = { ...base, colors: { ...base.colors, background: colors.bgBottom, card: colors.bgTop, text: colors.text, primary: colors.turmeric } };

  return (
    <NavigationContainer theme={navTheme}>
      {!user ? <AuthStack /> : user.role === 'organizer' ? <OrganizerStack /> : <ParticipantStack />}
    </NavigationContainer>
  );
}
