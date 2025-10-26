import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../lib/api';
import { useLocation } from '../../hooks/useLocation';
import {
  AlertTriangle,
  Phone,
  MapPin,
  Clock,
  CheckCircle
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
export default function EmergencyScreen() {
  const [loading, setLoading] = useState(false);
  const [alertSent, setAlertSent] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const { location } = useLocation();
  const { user, logout } =useAuth();

  const sendEmergencyAlert = async () => {
    if (!location) {
      Alert.alert('Error', 'Location is required for emergency alerts');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/alerts/send', {
        type: 'emergency',
        userId: user.id,
        location: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude
        },
        message: 'Emergency SOS alert sent by tourist',
        urgent: true
      });

      setAlertSent(true);
      setShowConfirmation(true);
    } catch (error) {
      console.error('Error sending emergency alert:', error);
      Alert.alert('Error', 'Failed to send emergency alert. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const confirmEmergency = () => {
    Alert.alert(
      'Emergency SOS',
      'This will send an emergency alert to local authorities with your current location. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Alert',
          style: 'destructive',
          onPress: sendEmergencyAlert
        }
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            logout();
          }
        }
      ]
    );
  };

  const getEmergencyButtonStyle = () => {
    if (loading) return [styles.emergencyButton, styles.emergencyButtonLoading];
    if (alertSent) return [styles.emergencyButton, styles.emergencyButtonSent];
    return [styles.emergencyButton, styles.emergencyButtonDefault];
  };

  const getEmergencyButtonShadow = () => {
    if (loading) return styles.shadowLoading;
    if (alertSent) return styles.shadowSent;
    return styles.shadowDefault;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <AlertTriangle size={48} color="white" />
          <Text style={styles.headerTitle}>Emergency SOS</Text>
          <Text style={styles.headerSubtitle}>
            Only use in real emergencies
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        {/* Emergency Button */}
        <View style={styles.emergencyButtonContainer}>
          <TouchableOpacity
            onPress={confirmEmergency}
            disabled={loading || alertSent}
            style={[getEmergencyButtonStyle(), getEmergencyButtonShadow()]}
          >
            {loading ? (
              <ActivityIndicator size="large" color="white" />
            ) : alertSent ? (
              <CheckCircle size={80} color="white" />
            ) : (
              <AlertTriangle size={80} color="white" />
            )}
            
            <Text style={styles.emergencyButtonText}>
              {loading ? 'SENDING...' : alertSent ? 'ALERT SENT' : 'EMERGENCY'}
            </Text>
            {!loading && !alertSent && (
              <Text style={styles.emergencyButtonSubtext}>TAP TO SEND</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Status Information */}
        <View style={styles.statusCard}>
          <Text style={styles.cardTitle}>Status Information</Text>
          
          <View style={styles.statusList}>
            <View style={styles.statusItem}>
              <MapPin size={20} color={location ? "#22C55E" : "#EF4444"} />
              <Text style={[
                styles.statusText,
                location ? styles.statusAvailable : styles.statusUnavailable
              ]}>
                Location: {location ? 'Available' : 'Not Available'}
              </Text>
            </View>

            {location && (
              <Text style={styles.coordinatesText}>
                {location.coords.latitude.toFixed(6)}, {location.coords.longitude.toFixed(6)}
              </Text>
            )}

            <View style={styles.statusItem}>
              <Phone size={20} color="#3B82F6" />
              <Text style={styles.statusTextNormal}>
                Connected to Emergency Services
              </Text>
            </View>

            <View style={styles.statusItem}>
              <Clock size={20} color="#6B7280" />
              <Text style={styles.statusTextNormal}>
                {new Date().toLocaleTimeString()}
              </Text>
            </View>
          </View>
        </View>

        {/* Emergency Contacts */}
        <View style={styles.contactsCard}>
          <Text style={styles.cardTitle}>Emergency Contacts</Text>
          
          <View style={styles.contactsList}>
            <TouchableOpacity style={[styles.contactButton, styles.policeContact]}>
              <Phone size={20} color="#EF4444" />
              <Text style={styles.policeText}>Police: 100</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.contactButton, styles.fireContact]}>
              <Phone size={20} color="#F97316" />
              <Text style={styles.fireText}>Fire: 101</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.contactButton, styles.medicalContact]}>
              <Phone size={20} color="#3B82F6" />
              <Text style={styles.medicalText}>Medical: 108</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Confirmation Modal */}
      <Modal
        visible={showConfirmation}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowConfirmation(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <CheckCircle size={100} color="#22C55E" />
            <Text style={styles.modalTitle}>Alert Sent!</Text>
            <Text style={styles.modalDescription}>
              Your emergency alert has been sent to local authorities with your location.
            </Text>
            
            <View style={styles.instructionsCard}>
              <Text style={styles.instructionsTitle}>What happens next:</Text>
              <Text style={styles.instructionItem}>• Authorities have been notified</Text>
              <Text style={styles.instructionItem}>• Your location has been shared</Text>
              <Text style={styles.instructionItem}>• Help is on the way</Text>
              <Text style={styles.instructionItem}>• Stay calm and wait for assistance</Text>
            </View>

            <TouchableOpacity
              onPress={() => setShowConfirmation(false)}
              style={styles.okButton}
            >
              <Text style={styles.okButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FEF2F2',
  },
  header: {
    backgroundColor: '#DC2626',
    paddingTop: 48,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 12,
  },
  headerSubtitle: {
    color: '#FCA5A5',
    textAlign: 'center',
    marginTop: 8,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emergencyButtonContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  emergencyButton: {
    width: 256,
    height: 256,
    borderRadius: 128,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emergencyButtonDefault: {
    backgroundColor: '#EF4444',
  },
  emergencyButtonLoading: {
    backgroundColor: '#6B7280',
  },
  emergencyButtonSent: {
    backgroundColor: '#22C55E',
  },
  shadowDefault: {
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  shadowLoading: {
    shadowColor: '#6B7280',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  shadowSent: {
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  emergencyButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
  },
  emergencyButtonSubtext: {
    color: 'white',
    fontSize: 18,
  },
  statusCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  statusList: {
    gap: 12,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    marginLeft: 12,
  },
  statusAvailable: {
    color: '#059669',
  },
  statusUnavailable: {
    color: '#DC2626',
  },
  statusTextNormal: {
    color: '#374151',
    marginLeft: 12,
  },
  coordinatesText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 32,
  },
  contactsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  contactsList: {
    gap: 12,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  policeContact: {
    backgroundColor: '#FEF2F2',
  },
  fireContact: {
    backgroundColor: '#FFF7ED',
  },
  medicalContact: {
    backgroundColor: '#EFF6FF',
  },
  policeText: {
    color: '#DC2626',
    fontWeight: '600',
    marginLeft: 12,
  },
  fireText: {
    color: '#EA580C',
    fontWeight: '600',
    marginLeft: 12,
  },
  medicalText: {
    color: '#2563EB',
    fontWeight: '600',
    marginLeft: 12,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 24,
  },
  modalDescription: {
    fontSize: 18,
    color: '#4B5563',
    textAlign: 'center',
    marginTop: 16,
  },
  instructionsCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    padding: 24,
    marginTop: 32,
    width: '100%',
  },
  instructionsTitle: {
    color: '#166534',
    fontWeight: 'bold',
    fontSize: 18,
    marginBottom: 8,
  },
  instructionItem: {
    color: '#15803D',
    marginBottom: 2,
  },
  okButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 50,
    marginTop: 32,
  },
  okButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },
});