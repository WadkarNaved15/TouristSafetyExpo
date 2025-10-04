import React, { useEffect, useState } from "react";
import { View, Text, Alert, StyleSheet } from "react-native";
import MapView, { Polygon, Marker } from "react-native-maps";
import { useLocation } from "../../hooks/useLocation";
import { api } from "../../lib/api";
import { MapPin, Navigation } from "lucide-react-native";
import { useAuth } from "../../context/AuthContext";

interface Zone {
  id: string;
  name: string;
  type: "safe" | "risk";
  coordinates: Array<{ latitude: number; longitude: number }>;
}

export default function MapScreen() {
  const { location, errorMsg, loading } = useLocation();
  const [zones, setZones] = useState<Zone[]>([]);
  const [loadingZones, setLoadingZones] = useState(true);
  const { user } = useAuth();

  const fetchSafetyZones = async () => {
    setLoadingZones(true);
    try {
      const response = await api.get("/api/zones");
      setZones(response.data);
    } catch (error) {
      console.error("Error fetching safety zones:", error);
      Alert.alert("Error", "Failed to load safety zones", [
        { text: "Retry", onPress: fetchSafetyZones },
        { text: "Cancel", style: "cancel" },
      ]);
    } finally {
      setLoadingZones(false);
    }
  };

  if (loading || loadingZones) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading map...</Text>
      </View>
    );
  }

  if (errorMsg || !location) {
    return (
      <View style={styles.errorContainer}>
        <MapPin size={48} color="#EF4444" />
        <Text style={styles.errorTitle}>
          {errorMsg || "Unable to get your location"}
        </Text>
        <Text style={styles.errorSubtitle}>
          Please enable location services to view the safety map
        </Text>
      </View>
    );
  }

  const region = {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFillObject}
        region={region}
        showsUserLocation
        showsMyLocationButton
      >
        <Marker
          coordinate={{
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          }}
          title={user?.name || "Your Location"}
          description={user?.email || "You are here"}
        />

        {zones.map((zone) => (
          <Polygon
            key={zone.id}
            coordinates={zone.coordinates}
            fillColor={
              zone.type === "safe"
                ? "rgba(34, 197, 94, 0.3)"
                : "rgba(239, 68, 68, 0.3)"
            }
            strokeColor={zone.type === "safe" ? "#22C55E" : "#EF4444"}
            strokeWidth={2}
            tappable
            onPress={() =>
              Alert.alert(zone.name, `This is a ${zone.type} zone`)
            }
          />
        ))}
      </MapView>

      {/* Zone Legend */}
      <View style={styles.legendContainer}>
        <Text style={styles.legendTitle}>Safety Zones</Text>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColorBox, { backgroundColor: "#22C55E" }]} />
            <Text style={styles.legendLabel}>Safe Areas</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColorBox, { backgroundColor: "#EF4444" }]} />
            <Text style={styles.legendLabel}>Risk Areas</Text>
          </View>
        </View>
      </View>

      {/* Current Status */}
      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          <Navigation size={20} color="#3B82F6" />
          <Text style={styles.statusText}>
            Location tracking active - Stay safe!
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6", // gray-100
  },
  loadingText: {
    fontSize: 18,
    color: "#4B5563", // gray-600
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    padding: 24,
  },
  errorTitle: {
    fontSize: 18,
    color: "#DC2626", // red-600
    textAlign: "center",
    marginTop: 16,
  },
  errorSubtitle: {
    fontSize: 14,
    color: "#4B5563", // gray-600
    textAlign: "center",
    marginTop: 8,
  },
  legendContainer: {
    position: "absolute",
    bottom: 80,
    left: 16,
    right: 16,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 4,
  },
  legendTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937", // gray-800
    marginBottom: 12,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  legendColorBox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    marginRight: 8,
  },
  legendLabel: {
    fontSize: 14,
    color: "#4B5563", // gray-700
  },
  statusContainer: {
    position: "absolute",
    top: 64,
    left: 16,
    right: 16,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 4,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusText: {
    flex: 1,
    marginLeft: 8,
    color: "#1F2937", // gray-800
  },
});
