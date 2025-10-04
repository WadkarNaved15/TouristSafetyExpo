import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
  Image,
  Modal,
  FlatList,
  StyleSheet
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../../lib/api';
import { useLocation } from '../../hooks/useLocation';
import {
  Plus,
  Camera,
  MapPin,
  FileText,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';

interface Incident {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'resolved' | 'investigating';
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  imageUrl?: string;
  createdAt: string;
  resolvedAt?: string;
}

export default function ReportsScreen() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const { location } = useLocation();
  const { user } = useAuth();

  const [reportForm, setReportForm] = useState({
    title: '',
    description: '',
    image: null as string | null
  });

  useEffect(() => {
    fetchIncidents();
  }, []);

  const fetchIncidents = async () => {
    try {
      const response = await api.get('/api/incidents/my-reports');
      setIncidents(response.data);
    } catch (error) {
      console.error('Error fetching incidents:', error);
    } finally {
      setLoadingIncidents(false);
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setReportForm({ ...reportForm, image: result.assets[0].uri });
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Camera permission is required to take photos');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setReportForm({ ...reportForm, image: result.assets[0].uri });
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const submitReport = async () => {
    if (!reportForm.title.trim() || !reportForm.description.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (!location) {
      Alert.alert('Error', 'Location is required for incident reports');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', reportForm.title);
      formData.append('description', reportForm.description);
      formData.append('latitude', location.coords.latitude.toString());
      formData.append('longitude', location.coords.longitude.toString());

      if (reportForm.image) {
        formData.append('image', {
          uri: reportForm.image,
          type: 'image/jpeg',
          name: 'incident.jpg',
        } as any);
      }

      await api.post('/api/incidents/report', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      Alert.alert('Success', 'Incident reported successfully');
      setShowReportModal(false);
      setReportForm({ title: '', description: '', image: null });
      await fetchIncidents();
    } catch (error) {
      console.error('Error submitting report:', error);
      Alert.alert('Error', 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved':
        return <CheckCircle size={20} color="#22C55E" />;
      case 'investigating':
        return <AlertTriangle size={20} color="#F59E0B" />;
      default:
        return <Clock size={20} color="#6B7280" />;
    }
  };

  const getStatusTextStyle = (status: string) => {
    switch (status) {
      case 'resolved':
        return styles.statusResolved;
      case 'investigating':
        return styles.statusInvestigating;
      default:
        return styles.statusPending;
    }
  };

  const renderIncident = ({ item }: { item: Incident }) => (
    <View style={styles.incidentCard}>
      <View style={styles.incidentHeader}>
        <Text style={styles.incidentTitle}>{item.title}</Text>
        <View style={styles.statusContainer}>
          {getStatusIcon(item.status)}
          <Text style={[styles.statusText, getStatusTextStyle(item.status)]}>
            {item.status}
          </Text>
        </View>
      </View>

      <Text style={styles.incidentDescription}>{item.description}</Text>

      {item.imageUrl && (
        <Image source={{ uri: item.imageUrl }} style={styles.incidentImage} />
      )}

      <View style={styles.locationContainer}>
        <MapPin size={16} color="#6B7280" />
        <Text style={styles.locationText}>
          {item.location.address || `${item.location.latitude.toFixed(4)}, ${item.location.longitude.toFixed(4)}`}
        </Text>
      </View>

      <View style={styles.dateContainer}>
        <Calendar size={16} color="#6B7280" />
        <Text style={styles.dateText}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
        {item.resolvedAt && (
          <Text style={styles.resolvedDateText}>
            Resolved: {new Date(item.resolvedAt).toLocaleDateString()}
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Reports</Text>
          <TouchableOpacity
            onPress={() => setShowReportModal(true)}
            style={styles.addButton}
          >
            <Plus size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Incidents List */}
        {loadingIncidents ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading reports...</Text>
          </View>
        ) : incidents.length === 0 ? (
          <View style={styles.emptyContainer}>
            <FileText size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No reports yet</Text>
            <Text style={styles.emptySubtitle}>
              Report incidents to help keep the community safe
            </Text>
            <TouchableOpacity
              onPress={() => setShowReportModal(true)}
              style={styles.firstReportButton}
            >
              <Text style={styles.firstReportButtonText}>Create First Report</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={incidents}
            renderItem={renderIncident}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
          />
        )}
      </ScrollView>

      {/* Report Modal */}
      <Modal visible={showReportModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Report Incident</Text>
            <TouchableOpacity onPress={() => setShowReportModal(false)}>
              <Text style={styles.cancelButton}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.inputLabel}>Title *</Text>
            <TextInput
              value={reportForm.title}
              onChangeText={(text) => setReportForm({ ...reportForm, title: text })}
              placeholder="Brief description of the incident"
              style={styles.textInput}
            />

            <Text style={styles.inputLabel}>Description *</Text>
            <TextInput
              value={reportForm.description}
              onChangeText={(text) => setReportForm({ ...reportForm, description: text })}
              placeholder="Detailed description of what happened"
              multiline
              numberOfLines={4}
              style={[styles.textInput, styles.multilineInput]}
              textAlignVertical="top"
            />

            <Text style={styles.inputLabel}>Photo (Optional)</Text>
            <View style={styles.photoButtonsContainer}>
              <TouchableOpacity
                onPress={takePhoto}
                style={styles.takePhotoButton}
              >
                <View style={styles.buttonContent}>
                  <Camera size={24} color="white" />
                  <Text style={styles.buttonText}>Take Photo</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={pickImage}
                style={styles.chooseImageButton}
              >
                <View style={styles.buttonContent}>
                  <FileText size={24} color="white" />
                  <Text style={styles.buttonText}>Choose Image</Text>
                </View>
              </TouchableOpacity>
            </View>

            {reportForm.image && (
              <View style={styles.imageContainer}>
                <Image source={{ uri: reportForm.image }} style={styles.selectedImage} />
                <TouchableOpacity
                  onPress={() => setReportForm({ ...reportForm, image: null })}
                  style={styles.removeImageButton}
                >
                  <Text style={styles.removeImageText}>Remove</Text>
                </TouchableOpacity>
              </View>
            )}

            {location && (
              <View style={styles.locationInfo}>
                <View style={styles.locationHeader}>
                  <MapPin size={20} color="#3B82F6" />
                  <Text style={styles.locationHeaderText}>Current Location</Text>
                </View>
                <Text style={styles.locationCoords}>
                  {location.coords.latitude.toFixed(6)}, {location.coords.longitude.toFixed(6)}
                </Text>
              </View>
            )}

            <TouchableOpacity
              onPress={submitReport}
              disabled={loading}
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            >
              <Text style={styles.submitButtonText}>
                {loading ? 'Submitting...' : 'Submit Report'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  addButton: {
    backgroundColor: '#3B82F6',
    padding: 12,
    borderRadius: 50,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    color: '#6B7280',
    marginTop: 16,
  },
  emptySubtitle: {
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
  firstReportButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 50,
    marginTop: 16,
  },
  firstReportButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  incidentCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    marginBottom: 16,
  },
  incidentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  incidentTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    marginLeft: 8,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  statusResolved: {
    color: '#059669',
  },
  statusInvestigating: {
    color: '#D97706',
  },
  statusPending: {
    color: '#6B7280',
  },
  incidentDescription: {
    color: '#6B7280',
    marginBottom: 12,
  },
  incidentImage: {
    width: '100%',
    height: 160,
    borderRadius: 8,
    marginBottom: 12,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  resolvedDateText: {
    fontSize: 14,
    color: '#059669',
    marginLeft: 16,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  cancelButton: {
    color: '#6B7280',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  inputLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  multilineInput: {
    height: 100,
  },
  photoButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  takePhotoButton: {
    flex: 1,
    backgroundColor: '#3B82F6',
    padding: 16,
    borderRadius: 8,
  },
  chooseImageButton: {
    flex: 1,
    backgroundColor: '#4B5563',
    padding: 16,
    borderRadius: 8,
  },
  buttonContent: {
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    marginTop: 8,
  },
  imageContainer: {
    marginBottom: 24,
    position: 'relative',
  },
  selectedImage: {
    width: '100%',
    height: 192,
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
    padding: 8,
    borderRadius: 50,
  },
  removeImageText: {
    color: 'white',
    fontSize: 12,
  },
  locationInfo: {
    backgroundColor: '#F3F4F6',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationHeaderText: {
    color: '#374151',
    marginLeft: 8,
    fontWeight: '600',
  },
  locationCoords: {
    color: '#6B7280',
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 18,
  },
});