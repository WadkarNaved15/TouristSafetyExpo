import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "tourist" | "authority";
  token: string;
  did?: string;
  cid?: string;
  salt?: string;
  authorityKey?: string;
}

export default function Index() {
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Ensure navigation happens after mounting
  useFocusEffect(
    React.useCallback(() => {
      checkAuthAndNavigate();
    }, [])
  );

  useEffect(() => {
    const cleanup = setupNotifications();
    return cleanup;
  }, []);

  const setupNotifications = () => {
    const notificationListener =
      Notifications.addNotificationReceivedListener((n) => {
        console.log("Notification received:", n);
      });

    const responseListener =
      Notifications.addNotificationResponseReceivedListener((r) => {
        console.log("Notification tapped:", r);
      });

    registerForPushNotificationsAsync();

    return () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  };

  const checkAuthAndNavigate = async () => {
    try {
      const userString = await AsyncStorage.getItem("user");
      if (userString) {
        const parsedUser: User = JSON.parse(userString);
        if (parsedUser.role === "tourist") {
          router.replace("/tourist/map");
        } else if (parsedUser.role === "authority") {
          router.replace("/authority/dashboard");
        } else {
          router.replace("/auth");
        }
      } else {
        router.replace("/auth");
      }
    } catch (err) {
      console.error("Auth check error:", err);
      router.replace("/auth");
    } finally {
      setIsLoading(false);
    }
  };

  const registerForPushNotificationsAsync = async () => {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        console.log("Push notification permission denied");
        return;
      }

      const token = (
        await Notifications.getExpoPushTokenAsync({ projectId: "your-project-id" })
      ).data;

      console.log("Expo Push Token:", token);
    } catch (err) {
      console.error("Push token error:", err);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <View style={styles.loaderGraphicOuter}>
          <View style={styles.loaderGraphicMiddle}>
            <View style={styles.loaderGraphicInner} />
          </View>
        </View>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  loaderGraphicOuter: {
    marginTop: 16,
    justifyContent: "center",
    alignItems: "center",
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#3B82F6",
  },
  loaderGraphicMiddle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  loaderGraphicInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#3B82F6",
  },
});
