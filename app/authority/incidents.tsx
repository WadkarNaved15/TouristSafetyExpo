import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  FlatList,
  Modal,
  TextInput,
  StyleSheet
} from 'react-native';
import { api } from '../../lib/api';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  Calendar,
  User,
  MessageSquare,
  Filter
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';

interface Incident {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'investigating' | 'resolved';
  priority: 'low' | 'medium' | 'high';
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  reporter: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  notes?: string;
}

export default function IncidentsScreen() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'investigating' | 'resolved'>('all');
  const [resolveNotes, setResolveNotes] = useState('');

  const { user } = useUser();

  useEffect(() => {
    fetchIncidents();
  }, []);

  const fetchIncidents = async () => {
    try {
      const response = await api.get('/api/incidents/all', {
        headers: { 'x-authority-key': user.authorityKey }
      });
      setIncidents(response.data);
    } catch (error) {
      console.error('Error fetching incidents:', error);
      Alert.alert('Error', 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  };

  const updateIncidentStatus = async (incidentId: string, status: string, notes?: string) => {
    try {
      await api.post('/api/incidents/update-status', {
        incidentId,
        status,
        notes
      }, {
        headers: { 'x-authority-key': user.authorityKey }
      });

      await fetchIncidents();
      setShowDetails(false);
      Alert.alert('Success', `Incident marked as ${status}`);
    } catch (error) {
      console.error('Error updating incident:', error);
      Alert.alert('Error', 'Failed to update incident status');
    }
  };

  const resolveIncident = async () => {
    if (!selectedIncident) return;
    
    if (!resolveNotes.trim()) {
      Alert.alert('Error', 'Please provide resolution notes');
      return;
    }

    await updateIncidentStatus(selectedIncident.id, 'resolved', resolveNotes);
    setResolveNotes('');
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

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'high':
        return [styles.priorityBadge, styles.priorityHigh];
      case 'medium':
        return [styles.priorityBadge, styles.priorityMedium];
      default:
        return [styles.priorityBadge, styles.priorityLow];
    }
  };

  const getPriorityTextStyle = (priority: string) => {
    switch (priority) {
      case 'high':
        return styles.priorityHighText;
      case 'medium':
        return styles.priorityMediumText;
      default:
        return styles.priorityLowText;
    }
  };

  const filteredIncidents = incidents.filter(incident => 
    filter === 'all' || incident.status === filter
  );

  const renderIncident = ({ item }: { item: Incident }) => (
    <TouchableOpacity
      onPress={() => {
        setSelectedIncident(item);
        setShowDetails(true);
      }}
      style={styles.incidentCard}
    >
      <View style={styles.incidentHeader}>
        <Text style={styles.incidentTitle} numberOfLines={1}>{item.title}</Text>
        <View style={styles.statusContainer}>
          {getStatusIcon(item.status)}
          <Text style={[styles.statusText, getStatusTextStyle(item.status)]}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
      </View>

      <View style={styles.priorityContainer}>
        <View style={getPriorityStyle(item.priority)}>
          <Text style={[styles.priorityText, getPriorityTextStyle(item.priority)]}>
            {item.priority.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={styles.incidentDescription} numberOfLines={2}>{item.description}</Text>

      <View style={styles.incidentFooter}>
        <View style={styles.reporterInfo}>
          <User size={16} color="#6B7280" />
          <Text style={styles.reporterName}>{item.reporter.name}</Text>
        </View>
        
        <View style={styles.dateInfo}>
          <Calendar size={16} color="#6B7280" />
          <Text style={styles.dateText}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header with Filter */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>Incidents</Text>
          <View style={styles.filterIcon}>
            <Filter size={20} color="#6B7280" />
            <Text style={styles.filterText}>Filter</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
          {['all', 'pending', 'investigating', 'resolved'].map((filterOption) => (
            <TouchableOpacity
              key={filterOption}
              onPress={() => setFilter(filterOption as any)}
              style={[
                styles.filterButton,
                filter === filterOption ? styles.filterButtonActive : styles.filterButtonInactive
              ]}
            >
              <Text style={[
                styles.filterButtonText,
                filter === filterOption ? styles.filterButtonTextActive : styles.filterButtonTextInactive
              ]}>
                {filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Incidents List */}
      <View style={styles.listContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading incidents...</Text>
          </View>
        ) : filteredIncidents.length === 0 ? (
          <View style={styles.emptyContainer}>
            <AlertTriangle size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No incidents found</Text>
            <Text style={styles.emptySubtitle}>
              {filter === 'all' ? 'No incidents reported yet' : `No ${filter} incidents`}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredIncidents}
            renderItem={renderIncident}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            refreshing={loading}
            onRefresh={fetchIncidents}
            style={styles.list}
          />
        )}
      </View>

      {/* Incident Details Modal */}
      <Modal visible={showDetails} animationType="slide" presentationStyle="pageSheet">
        {selectedIncident && (
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Incident Details</Text>
              <TouchableOpacity onPress={() => setShowDetails(false)}>
                <Text style={styles.modalClose}>Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <Text style={styles.detailTitle}>
                {selectedIncident.title}
              </Text>

              <View style={styles.detailBadges}>
                <View style={getPriorityStyle(selectedIncident.priority)}>
                  <Text style={[styles.priorityDetailText, getPriorityTextStyle(selectedIncident.priority)]}>
                    {selectedIncident.priority.toUpperCase()} Priority
                  </Text>
                </View>
                <View style={styles.detailStatusContainer}>
                  {getStatusIcon(selectedIncident.status)}
                  <Text style={[styles.statusText, getStatusTextStyle(selectedIncident.status)]}>
                    {selectedIncident.status.charAt(0).toUpperCase() + selectedIncident.status.slice(1)}
                  </Text>
                </View>
              </View>

              <Text style={styles.detailDescription}>{selectedIncident.description}</Text>

              {selectedIncident.imageUrl && (
                <Image 
                  source={{ uri: selectedIncident.imageUrl }} 
                  style={styles.incidentImage}
                />
              )}

              <View style={styles.infoCard}>
                <Text style={styles.infoCardTitle}>Reporter Information</Text>
                <Text style={styles.infoText}>Name: {selectedIncident.reporter.name}</Text>
                <Text style={styles.infoText}>Email: {selectedIncident.reporter.email}</Text>
                <Text style={styles.infoText}>Phone: {selectedIncident.reporter.phone}</Text>
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.infoCardTitle}>Location</Text>
                <View style={styles.locationInfo}>
                  <MapPin size={16} color="#6B7280" />
                  <Text style={styles.locationText}>
                    {selectedIncident.location.address || 
                     `${selectedIncident.location.latitude.toFixed(4)}, ${selectedIncident.location.longitude.toFixed(4)}`}
                  </Text>
                </View>
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.infoCardTitle}>Timeline</Text>
                <Text style={styles.infoText}>
                  Reported: {new Date(selectedIncident.createdAt).toLocaleString()}
                </Text>
                <Text style={styles.infoText}>
                  Updated: {new Date(selectedIncident.updatedAt).toLocaleString()}
                </Text>
                {selectedIncident.resolvedAt && (
                  <Text style={styles.resolvedText}>
                    Resolved: {new Date(selectedIncident.resolvedAt).toLocaleString()}
                  </Text>
                )}
              </View>

              {selectedIncident.status !== 'resolved' && (
                <View style={styles.actionsContainer}>
                  {selectedIncident.status === 'pending' && (
                    <TouchableOpacity
                      onPress={() => updateIncidentStatus(selectedIncident.id, 'investigating')}
                      style={styles.investigateButton}
                    >
                      <Text style={styles.investigateButtonText}>
                        Start Investigation
                      </Text>
                    </TouchableOpacity>
                  )}

                  <View style={styles.resolveSection}>
                    <Text style={styles.resolveSectionTitle}>Resolution Notes</Text>
                    <TextInput
                      value={resolveNotes}
                      onChangeText={setResolveNotes}
                      placeholder="Describe how this incident was resolved..."
                      multiline
                      numberOfLines={3}
                      style={styles.resolveNotesInput}
                      textAlignVertical="top"
                    />
                    <TouchableOpacity
                      onPress={resolveIncident}
                      style={styles.resolveButton}
                    >
                      <Text style={styles.resolveButtonText}>
                        Mark as Resolved
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {selectedIncident.notes && (
                <View style={styles.notesCard}>
                  <View style={styles.notesHeader}>
                    <MessageSquare size={20} color="#22C55E" />
                    <Text style={styles.notesTitle}>Resolution Notes</Text>
                  </View>
                  <Text style={styles.notesText}>{selectedIncident.notes}</Text>
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  filterIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterText: {
    color: '#4B5563',
    marginLeft: 8,
  },
  filterScroll: {
    marginHorizontal: -8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 50,
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: '#EF4444',
  },
  filterButtonInactive: {
    backgroundColor: '#E5E7EB',
  },
  filterButtonText: {
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: 'white',
  },
  filterButtonTextInactive: {
    color: '#374151',
  },
  listContainer: {
    flex: 1,
    padding: 16,
  },
  list: {
    flex: 1,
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
  incidentCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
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
    marginRight: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    marginLeft: 8,
    fontWeight: '600',
  },
  statusResolved: {
    color: '#059669',
  },
  statusInvestigating: {
    color: '#D97706',
  },
  statusPending: {
    color: '#4B5563',
  },
  priorityContainer: {
    marginBottom: 8,
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 50,
  },
  priorityHigh: {
    backgroundColor: '#FEE2E2',
  },
  priorityMedium: {
    backgroundColor: '#FEF3C7',
  },
  priorityLow: {
    backgroundColor: '#DCFCE7',
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  priorityHighText: {
    color: '#991B1B',
  },
  priorityMediumText: {
    color: '#92400E',
  },
  priorityLowText: {
    color: '#166534',
  },
  incidentDescription: {
    color: '#4B5563',
    marginBottom: 12,
    lineHeight: 20,
  },
  incidentFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reporterInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reporterName: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  dateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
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
  modalClose: {
    color: '#6B7280',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  detailBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  priorityDetailText: {
    fontSize: 14,
    fontWeight: '600',
  },
  detailStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 16,
  },
  detailDescription: {
    color: '#374151',
    marginBottom: 24,
    lineHeight: 22,
  },
  incidentImage: {
    width: '100%',
    height: 192,
    borderRadius: 8,
    marginBottom: 24,
  },
  infoCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  infoCardTitle: {
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  infoText: {
    color: '#374151',
    marginBottom: 4,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    color: '#374151',
    marginLeft: 8,
    flex: 1,
  },
  resolvedText: {
    color: '#059669',
    marginBottom: 4,
  },
  actionsContainer: {
    gap: 12,
  },
  investigateButton: {
    backgroundColor: '#F59E0B',
    padding: 16,
    borderRadius: 8,
  },
  investigateButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  resolveSection: {
    gap: 8,
  },
  resolveSectionTitle: {
    fontWeight: 'bold',
    color: '#1F2937',
  },
  resolveNotesInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    height: 80,
  },
  resolveButton: {
    backgroundColor: '#22C55E',
    padding: 16,
    borderRadius: 8,
  },
  resolveButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  notesCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 16,
    marginTop: 24,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  notesTitle: {
    fontWeight: 'bold',
    color: '#166534',
    marginLeft: 8,
  },
  notesText: {
    color: '#15803D',
  },
});