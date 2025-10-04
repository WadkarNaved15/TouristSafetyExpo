import React from "react";
import { Tabs } from "expo-router";
import { BarChart3, AlertTriangle, Users, Radio } from "lucide-react-native";

export default function AuthorityLayout() {
  return (
    <Tabs
      // screenOptions={{
      //   tabBarActiveTintColor: "#DC2626",
      //   tabBarInactiveTintColor: "gray",
      
      // }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#DC2626",
        tabBarInactiveTintColor: "gray",
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Authority Dashboard",
          tabBarIcon: ({ color, size }) => (
            <BarChart3 size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="incidents"
        options={{
          title: "Incident Management",
          tabBarIcon: ({ color, size }) => (
            <AlertTriangle size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="tourists"
        options={{
          title: "Tourist Verification",
          tabBarIcon: ({ color, size }) => (
            <Users size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "Emergency Alerts",
          tabBarIcon: ({ color, size }) => (
            <Radio size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
