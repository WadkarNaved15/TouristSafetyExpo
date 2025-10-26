import React from "react";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { LanguageProvider } from "../context/LanguageContext";
import { Text, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import LanguageSelector from "../components/LanguageSelector";

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Custom header title component
function SafarNamaTitle() {
  return (
    <Text
      style={{
        fontSize: 28,
        fontWeight: "bold",
        fontStyle: "italic",
        textAlign: "center",
        marginHorizontal: "auto",
        color: "#22d3ee",
        textShadowColor: "#F3F4F6",
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 8,
        letterSpacing: 2,
      }}
    >
      SafarNama
    </Text>
  );
}

function AppStack() {
  const router = useRouter();
  const { isAuthenticated, logout } = useAuth();

  // Header for authenticated users (buttons + language selector)
  const authenticatedHeaderOptions = {
    headerTitle: "", // no title
    headerLeft: () => null, // remove SafarNama when logged in
    headerRight: () => (
      <View style={{ flexDirection: "row", gap: 10, marginRight: 15 }}>
        {/* Language Selector */}
        <LanguageSelector />

        {/* Translator button */}
        <Pressable
          onPress={() => router.push("/translate")}
          style={{ borderRadius: 8, overflow: "hidden" }}
        >
          <LinearGradient
            colors={["#0ea5e9", "#2563eb"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              paddingVertical: 6,
              paddingHorizontal: 12,
              borderRadius: 8,
            }}
          >
            <Text style={{ color: "white", fontWeight: "600" }}>
              Translator
            </Text>
          </LinearGradient>
        </Pressable>

        {/* Logout button */}
        <Pressable
          onPress={logout}
          style={{ borderRadius: 8, overflow: "hidden" }}
        >
          <LinearGradient
            colors={["#ef4444", "#b91c1c"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              padding: 8,
              borderRadius: 8,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Feather name="log-out" size={16} color="white" />
          </LinearGradient>
        </Pressable>
      </View>
    ),
  };

  // Header for non-authenticated users (SafarNama title + language selector)
  const unauthenticatedHeaderOptions = {
    headerTitle: () => <SafarNamaTitle />,
    headerLeft: () => null,
    headerRight: () => (
      <View style={{ marginRight: 15 }}>
        <LanguageSelector />
      </View>
    ),
  };

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#fff" },
      }}
    >
      <Stack.Screen
        name="index"
        options={
          isAuthenticated
            ? authenticatedHeaderOptions
            : unauthenticatedHeaderOptions
        }
      />
      <Stack.Screen
        name="auth/index"
        options={unauthenticatedHeaderOptions}
      />
      <Stack.Screen
        name="tourist"
        options={isAuthenticated ? authenticatedHeaderOptions : { headerShown: false }}
      />
      <Stack.Screen
        name="authority"
        options={isAuthenticated ? authenticatedHeaderOptions : { headerShown: false }}
      />
      <Stack.Screen
        name="package/index"
        options={
          { headerShown: false }
        }
      />
      <Stack.Screen
        name="package/[id]"
        options={
          { headerShown: false }
        }
      />
      <Stack.Screen
        name="destination/index"
        options={
          { headerShown: false }
        }
      />
      <Stack.Screen
        name="destination/[id]"
        options={
            { headerShown: false }
        }
      />
      <Stack.Screen
        name="translate/index"
        options={
          isAuthenticated
            ? authenticatedHeaderOptions
            : unauthenticatedHeaderOptions
        }
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <StatusBar style="auto" />
        <AppStack />
      </AuthProvider>
    </LanguageProvider>
  );
}