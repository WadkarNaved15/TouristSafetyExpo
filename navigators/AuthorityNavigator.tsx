import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BarChart3, AlertTriangle, Users, Radio } from 'lucide-react-native';

import DashboardScreen from '../app/authority/dashboard';
import IncidentsScreen from '../app/authority/incidents';
import TouristsScreen from '../app/authority/tourists';
import AlertsScreen from '../app/authority/alerts';

const Tab = createBottomTabNavigator();

interface AuthorityNavigatorProps {
  user: any;
  onLogout: () => void;
}

export default function AuthorityNavigator({ user, onLogout }: AuthorityNavigatorProps) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let IconComponent;

          if (route.name === 'Dashboard') {
            IconComponent = BarChart3;
          } else if (route.name === 'Incidents') {
            IconComponent = AlertTriangle;
          } else if (route.name === 'Tourists') {
            IconComponent = Users;
          } else if (route.name === 'Alerts') {
            IconComponent = Radio;
          }

          return IconComponent ? <IconComponent size={size} color={color} /> : null;
        },
        tabBarActiveTintColor: '#DC2626',
        tabBarInactiveTintColor: 'gray',
        headerStyle: {
          backgroundColor: '#DC2626',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        children={() => <DashboardScreen user={user} onLogout={onLogout} />}
        options={{ title: 'Authority Dashboard' }}
      />
      <Tab.Screen 
        name="Incidents" 
        children={() => <IncidentsScreen user={user} />}
        options={{ title: 'Incident Management' }}
      />
      <Tab.Screen 
        name="Tourists" 
        children={() => <TouristsScreen user={user} />}
        options={{ title: 'Tourist Verification' }}
      />
      <Tab.Screen 
        name="Alerts" 
        children={() => <AlertsScreen user={user} />}
        options={{ title: 'Emergency Alerts' }}
      />
    </Tab.Navigator>
  );
}