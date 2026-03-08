import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Alert } from 'react-native';
import { api } from './src/api/client';
import { startAutoSync, stopAutoSync } from './src/utils/sync-service';
import AuthScreen from './src/screens/AuthScreen';
import ProfileSetupScreen from './src/screens/ProfileSetupScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import SessionScreen from './src/screens/SessionScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import EntriesScreen from './src/screens/EntriesScreen';
import ExportScreen from './src/screens/ExportScreen';

export type RootStackParamList = {
  Auth: undefined;
  ProfileSetup: undefined;
  Dashboard: undefined;
  Session: { weekId: number };
  Settings: undefined;
  Entries: undefined;
  Export: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    initializeApp();
    startAutoSync((result) => {
      if (result.synced > 0) {
        Alert.alert('Sync Complete', `${result.synced} recording${result.synced > 1 ? 's' : ''} synced successfully.`);
      }
    });
    return () => stopAutoSync();
  }, []);

  const initializeApp = async () => {
    await api.initialize();
    
    if (api.isAuthenticated()) {
      setIsAuthenticated(true);
      const profileResult = await api.getProfile();
      if (profileResult.data?.firstName) {
        setHasProfile(true);
      }
    }
    
    setIsLoading(false);
  };

  const handleAuthSuccess = async () => {
    setIsAuthenticated(true);
    const profileResult = await api.getProfile();
    if (profileResult.data?.firstName) {
      setHasProfile(true);
    }
  };

  const handleProfileComplete = () => {
    setHasProfile(true);
  };

  const handleLogout = async () => {
    await api.logout();
    setIsAuthenticated(false);
    setHasProfile(false);
  };

  if (isLoading) {
    return null;
  }

  const getInitialRoute = (): keyof RootStackParamList => {
    if (!isAuthenticated) return 'Auth';
    if (!hasProfile) return 'ProfileSetup';
    return 'Dashboard';
  };

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName={getInitialRoute()}
          screenOptions={{
            headerStyle: {
              backgroundColor: '#FAF8F5',
            },
            headerTintColor: '#8B4513',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}
        >
          <Stack.Screen
            name="Auth"
            options={{ headerShown: false }}
          >
            {(props) => <AuthScreen {...props} onAuthSuccess={handleAuthSuccess} />}
          </Stack.Screen>
          
          <Stack.Screen
            name="ProfileSetup"
            options={{ 
              title: 'Create Your Profile',
              headerBackVisible: false,
            }}
          >
            {(props) => <ProfileSetupScreen {...props} onComplete={handleProfileComplete} />}
          </Stack.Screen>
          
          <Stack.Screen
            name="Dashboard"
            options={{ 
              title: 'Your Journey',
              headerBackVisible: false,
            }}
          >
            {(props) => <DashboardScreen {...props} onLogout={handleLogout} />}
          </Stack.Screen>
          
          <Stack.Screen
            name="Session"
            component={SessionScreen}
            options={{ title: 'Recording Session' }}
          />
          
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ title: 'Settings' }}
          />
          
          <Stack.Screen
            name="Entries"
            component={EntriesScreen}
            options={{ title: 'My Entries' }}
          />
          
          <Stack.Screen
            name="Export"
            component={ExportScreen}
            options={{ title: 'Export & Backup' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
