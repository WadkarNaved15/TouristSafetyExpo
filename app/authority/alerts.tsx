import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  FlatList,
  Modal,
  StyleSheet
} from 'react-native';
import { api } from '../../lib/api';
import {
  Radio,
  AlertTriangle,
  Send,
  Clock,
  Users,
  MapPin,
  Plus,
  Bell
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';

interface EmergencyAlert {
  id: string;
  type: 'emergency' | 'broadcast' | 'warning';
  message: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  location?: {
    latitude: number;
    longitude: number;
  };
  reporter?: {
    name: string;
    phone: string;
  };
  sentAt: string;
  status: 'active' | 'resolved';
  recipientCount?: number;
}

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateAlert, setShowCreateAlert] = useState(false);
  const [sending, setSending] = useState(false);
  const { user } = useAuth();

  const [alertForm, setAlertForm] = useState({
    message: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'critical',
    type: 'broadcast' as 'broadcast' | 'warning'
  });

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    try {
      const response = await api.get('/api/alerts/all', {
        headers: { 'x-authority-key': user.authorityKey }
      });
      setAlerts(response.data);
    } catch (error) {
      console.error('Error fetching alerts:', error);
      Alert.alert('Error', 'Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  const sendBroadcastAlert = async () => {
    if (!alertForm.message.trim()) {
      Alert.alert('Error', 'Please enter an alert message');
      return;
    }

    setSending(true);
    try {
      await api.post('/api/alerts/send', {
        type: alertForm.type,
        message: alertForm.message,
        priority: alertForm.priority,
        authorityId: user.id
      }, {
        headers: { 'x-authority-key': user.authorityKey }
      });

      Alert.alert('Success', 'Alert sent to all tourists');
      setShowCreateAlert(false);
      setAlertForm({ message: '', priority: 'medium', type: 'broadcast' });
      await fetchAlerts();
    } catch (error) {
      console.error('Error sending alert:', error);
      Alert.alert('Error', 'Failed to send alert');
    } finally {
      setSending(false);
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      await api.post(`/api/alerts/${alertId}/resolve`, {}, {
        headers: { 'x-authority-key': user.authorityKey }
      });

      await fetchAlerts();
      Alert.alert('Success', 'Alert marked as resolved');
    } catch (error) {
      console.error('Error resolving alert:', error);
      Alert.alert('Error', 'Failed to resolve alert');
    }
  };

  const getPriorityStyles = (priority: string) => {
    switch (priority) {
      case 'critical':
        return [styles.priorityBadge, styles.priorityCritical];
      case 'high':
        return [styles.priorityBadge, styles.priorityHigh];
      case 'medium':
        return [styles.priorityBadge, styles.priorityMedium];
      default:
        return [styles.priorityBadge, styles.priorityLow];
    }
  };

  const getPriorityTextStyles = (priority: string) => {
    switch (priority) {
      case 'critical':
        return styles.priorityTextCritical;
      case 'high':
        return styles.priorityTextHigh;
      case 'medium':
        return styles.priorityTextMedium;
      default:
        return styles.priorityTextLow;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'emergency':
        return <AlertTriangle size={20} color="#EF4444" />;
      case 'warning':
        return <AlertTriangle size={20} color="#F97316" />;
      default:
        return <Radio size={20} color="#3B82F6" />;
    }
  };

  const renderAlert = ({ item }: { item: EmergencyAlert }) => (
    <View style={styles.alertCard}>
      <View style={styles.alertHeader}>
        <View style={styles.alertTitleContainer}>
          {getTypeIcon(item.type)}
          <Text style={styles.alertTitle} numberOfLines={1}>
            {item.type.toUpperCase()} ALERT
          </Text>
        </View>
        
        <View style={getPriorityStyles(item.priority)}>
          <Text style={[styles.priorityText, getPriorityTextStyles(item.priority)]}>
            {item.priority.toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={styles.alertMessage}>{item.message}</Text>

      <View style={styles.alertInfo}>
        <View style={styles.infoRow}>
          <Clock size={16} color="#6B7280" />
          <Text style={styles.infoText}>
            {new Date(item.sentAt).toLocaleString()}
          </Text>
        </View>

        {item.recipientCount && (
          <View style={styles.infoRow}>
            <Users size={16} color="#6B7280" />
            <Text style={styles.infoText}>
              {item.recipientCount} recipients
            </Text>
          </View>
        )}
      </View>

      {item.location && (
        <View style={styles.locationContainer}>
          <MapPin size={16} color="#6B7280" />
          <Text style={styles.infoText}>
            {item.location.latitude.toFixed(4)}, {item.location.longitude.toFixed(4)}
          </Text>
        </View>
      )}

      {item.reporter && (
        <View style={styles.reporterContainer}>
          <Text style={styles.reporterName}>Reporter: {item.reporter.name}</Text>
          <Text style={styles.reporterPhone}>Phone: {item.reporter.phone}</Text>
        </View>
      )}

      <View style={styles.alertFooter}>
        <View style={[
          styles.statusBadge,
          item.status === 'resolved' ? styles.statusResolved : styles.statusActive
        ]}>
          <Text style={[
            styles.statusText,
            item.status === 'resolved' ? styles.statusTextResolved : styles.statusTextActive
          ]}>
            {item.status.toUpperCase()}
          </Text>
        </View>

        {item.status === 'active' && item.type === 'emergency' && (
          <TouchableOpacity
            onPress={() => resolveAlert(item.id)}
            style={styles.resolveButton}
          >
            <Text style={styles.resolveButtonText}>Resolve</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Emergency Alerts</Text>
            <Text style={styles.headerSubtitle}>Monitor and send emergency notifications</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowCreateAlert(true)}
            style={styles.addButton}
          >
            <Plus size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Alerts List */}
      <View style={styles.alertsContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading alerts...</Text>
          </View>
        ) : alerts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Bell size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No alerts</Text>
            <Text style={styles.emptySubtitle}>
              Emergency alerts and broadcasts will appear here
            </Text>
          </View>
        ) : (
          <FlatList
            data={alerts}
            renderItem={renderAlert}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            refreshing={loading}
            onRefresh={fetchAlerts}
          />
        )}
      </View>

      {/* Create Alert Modal */}
      <Modal visible={showCreateAlert} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Send Broadcast Alert</Text>
            <TouchableOpacity onPress={() => setShowCreateAlert(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.sectionTitle}>Alert Type</Text>
            <View style={styles.typeContainer}>
              <TouchableOpacity
                onPress={() => setAlertForm({ ...alertForm, type: 'broadcast' })}
                style={[
                  styles.typeButton,
                  alertForm.type === 'broadcast' ? styles.typeButtonSelected : styles.typeButtonDefault
                ]}
              >
                <Radio size={24} color={alertForm.type === 'broadcast' ? '#3B82F6' : '#6B7280'} />
                <Text style={[
                  styles.typeButtonTitle,
                  alertForm.type === 'broadcast' ? styles.typeButtonTitleSelected : styles.typeButtonTitleDefault
                ]}>
                  Broadcast
                </Text>
                <Text style={styles.typeButtonSubtitle}>General announcement</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setAlertForm({ ...alertForm, type: 'warning' })}
                style={[
                  styles.typeButton,
                  alertForm.type === 'warning' ? styles.typeButtonWarningSelected : styles.typeButtonDefault
                ]}
              >
                <AlertTriangle size={24} color={alertForm.type === 'warning' ? '#F97316' : '#6B7280'} />
                <Text style={[
                  styles.typeButtonTitle,
                  alertForm.type === 'warning' ? styles.typeButtonTitleWarning : styles.typeButtonTitleDefault
                ]}>
                  Warning
                </Text>
                <Text style={styles.typeButtonSubtitle}>Safety warning</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Priority Level</Text>
            <View style={styles.priorityContainer}>
              {['low', 'medium', 'high', 'critical'].map((priority) => (
                <TouchableOpacity
                  key={priority}
                  onPress={() => setAlertForm({ ...alertForm, priority: priority as any })}
                  style={[
                    styles.priorityButton,
                    alertForm.priority === priority ? styles.priorityButtonSelected : styles.priorityButtonDefault
                  ]}
                >
                  <Text style={[
                    styles.priorityButtonText,
                    alertForm.priority === priority ? styles.priorityButtonTextSelected : styles.priorityButtonTextDefault
                  ]}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Alert Message</Text>
            <TextInput
              value={alertForm.message}
              onChangeText={(text) => setAlertForm({ ...alertForm, message: text })}
              placeholder="Enter your alert message..."
              multiline
              numberOfLines={4}
              style={styles.messageInput}
              textAlignVertical="top"
            />

            <TouchableOpacity
              onPress={sendBroadcastAlert}
              disabled={sending}
              style={[styles.sendButton, sending && styles.sendButtonDisabled]}
            >
              <View style={styles.sendButtonContent}>
                <Send size={20} color="white" />
                <Text style={styles.sendButtonText}>
                  {sending ? 'Sending Alert...' : 'Send Alert'}
                </Text>
              </View>
            </TouchableOpacity>

            <Text style={styles.disclaimerText}>
              This alert will be sent to all active tourists via push notification
            </Text>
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
    paddingTop: 10,
  },
  header: {
    backgroundColor: '#DC2626',
    paddingTop: 16,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#FCA5A5',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#B91C1C',
    padding: 12,
    borderRadius: 50,
  },
  alertsContainer: {
    flex: 1,
    padding: 16,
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
  alertCard: {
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
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  alertTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginLeft: 8,
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 50,
    borderWidth: 1,
  },
  priorityCritical: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  priorityHigh: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  priorityMedium: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  priorityLow: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  priorityText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  priorityTextCritical: {
    color: '#991B1B',
  },
  priorityTextHigh: {
    color: '#C2410C',
  },
  priorityTextMedium: {
    color: '#A16207',
  },
  priorityTextLow: {
    color: '#166534',
  },
  alertMessage: {
    color: '#374151',
    marginBottom: 16,
  },
  alertInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  reporterContainer: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  reporterName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  reporterPhone: {
    fontSize: 14,
    color: '#4B5563',
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 50,
  },
  statusResolved: {
    backgroundColor: '#F0FDF4',
  },
  statusActive: {
    backgroundColor: '#FEF2F2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusTextResolved: {
    color: '#166534',
  },
  statusTextActive: {
    color: '#991B1B',
  },
  resolveButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  resolveButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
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
  modalCancel: {
    color: '#6B7280',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  typeButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
  },
  typeButtonSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  typeButtonWarningSelected: {
    borderColor: '#F97316',
    backgroundColor: '#FFF7ED',
  },
  typeButtonDefault: {
    borderColor: '#E5E7EB',
    backgroundColor: 'white',
  },
  typeButtonTitle: {
    fontWeight: '600',
    marginTop: 8,
  },
  typeButtonTitleSelected: {
    color: '#2563EB',
  },
  typeButtonTitleWarning: {
    color: '#EA580C',
  },
  typeButtonTitleDefault: {
    color: '#4B5563',
  },
  typeButtonSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  priorityContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  priorityButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 50,
    borderWidth: 1,
  },
  priorityButtonSelected: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  priorityButtonDefault: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },
  priorityButtonText: {
    fontWeight: '600',
  },
  priorityButtonTextSelected: {
    color: 'white',
  },
  priorityButtonTextDefault: {
    color: '#374151',
  },
  messageInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    height: 120,
  },
  sendButton: {
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
    marginLeft: 8,
  },
  disclaimerText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});