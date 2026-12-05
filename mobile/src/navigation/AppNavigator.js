import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';

import AuthScreen from '../screens/AuthScreen';
import OnboardingMimoScreen from '../screens/OnboardingMimoScreen';
import OnboardingHabitsScreen from '../screens/OnboardingHabitsScreen';
import HomeScreen from '../screens/HomeScreen';
import HabitsScreen from '../screens/HabitsScreen';
import StatsScreen from '../screens/StatsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import CheckInModal from '../screens/CheckInModal';
import BreathingScreen from '../screens/BreathingScreen';
import StoreScreen from '../screens/StoreScreen';
import ClosetScreen from '../screens/ClosetScreen';
import HabitDetailScreen from '../screens/HabitDetailScreen';
import SummaryScreen from '../screens/SummaryScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const { theme } = useApp();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.primaryDark,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarStyle: {
          backgroundColor: theme.tabBg,
          borderTopColor: theme.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'home-outline';
          if (route.name === 'Inicio') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Hábitos') iconName = focused ? 'checkbox' : 'checkbox-outline';
          else if (route.name === 'Estadísticas') iconName = focused ? 'bar-chart' : 'bar-chart-outline';
          else if (route.name === 'Configuración') iconName = focused ? 'settings' : 'settings-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Inicio" component={HomeScreen} />
      <Tab.Screen name="Hábitos" component={HabitsScreen} />
      <Tab.Screen name="Estadísticas" component={StatsScreen} />
      <Tab.Screen name="Configuración" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Auth" component={AuthScreen} />
        <Stack.Screen name="OnboardingMimo" component={OnboardingMimoScreen} />
        <Stack.Screen name="OnboardingHabits" component={OnboardingHabitsScreen} />
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="HabitDetail" component={HabitDetailScreen} />
        <Stack.Screen name="CheckIn" component={CheckInModal} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Breathing" component={BreathingScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Store" component={StoreScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Closet" component={ClosetScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Summary" component={SummaryScreen} options={{ presentation: 'modal' }} /> 
      </Stack.Navigator>
    </NavigationContainer>
  );
}