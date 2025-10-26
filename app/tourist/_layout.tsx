import React from "react";
import { Tabs } from "expo-router";
import { Map, User, FileText, AlertTriangle,Home } from "lucide-react-native";

export default function TouristLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#3B82F6",
        tabBarInactiveTintColor: "gray",
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: "Safety Map",
          tabBarIcon: ({ color, size }) => <Map size={size} color={color} />,
        }}
      />
         {/* <Tabs.Screen
        name="emergency"
        options={{
          title: "Emergency SOS",
          // Hide tab bar when on this screen
          tabBarStyle: { display: "none" },
          tabBarIcon: ({ color, size }) => (
            <AlertTriangle size={size} color={color} />
          ),
        }}
      /> */}
      <Tabs.Screen
        name="translate"
        options={{
          title: "Translate",
          tabBarIcon: ({ color, size }) => <FileText size={size} color={color} />,
        }}
      /> 
      <Tabs.Screen
        name="profile"
        options={{
          title: "My Profile",
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
      {/* <Tabs.Screen
        name="reports"
        options={{
          title: "Incident Reports",
          tabBarIcon: ({ color, size }) => <FileText size={size} color={color} />,
        }}
      /> */}
      
   
    </Tabs>
  );
}
