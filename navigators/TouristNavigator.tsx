import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Map, User, FileText, AlertTriangle } from 'lucide-react-native';

import MapScreen from '../app/tourist/map';
import ProfileScreen from '../app/tourist/profile';
import ReportsScreen from '../app/demo/reports';
import EmergencyScreen from '../app/tourist/emergency';

const Tab = createBottomTabNavigator();

interface TouristNavigatorProps {
  user: any;
  onLogout: () => void;
}

export default function TouristNavigator({ user, onLogout }: TouristNavigatorProps) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let IconComponent;

          if (route.name === 'Map') {
            IconComponent = Map;
          } else if (route.name === 'Profile') {
            IconComponent = User;
          } else if (route.name === 'Reports') {
            IconComponent = FileText;
          } else if (route.name === 'Emergency') {
            IconComponent = AlertTriangle;
          }

          return IconComponent ? <IconComponent size={size} color={color} /> : null;
        },
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: 'gray',
        headerStyle: {
          backgroundColor: '#3B82F6',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen 
        name="Map" 
        children={() => <MapScreen user={user} />}
        options={{ title: 'Safety Map' }}
      />
      <Tab.Screen 
        name="Profile" 
        children={() => <ProfileScreen user={user} onLogout={onLogout} />}
        options={{ title: 'My Profile' }}
      />
      <Tab.Screen 
        name="Reports" 
        children={() => <ReportsScreen user={user} />}
        options={{ title: 'Incident Reports' }}
      />
      <Tab.Screen 
        name="Emergency" 
        children={() => <EmergencyScreen user={user} />}
        options={{ 
          title: 'Emergency SOS',
          tabBarStyle: { display: 'none' }
        }}
      />
    </Tab.Navigator>
  );
}