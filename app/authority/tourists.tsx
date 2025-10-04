import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { api } from '../../lib/api';
import QRScanner from '../../components/QRScanner';
import {
  QrCode,
  User,
  Shield,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CheckCircle,
  AlertCircle,
  X,
  Eye,
  Globe,
  FileText,
  CreditCard,
  IdCard,
  Clock,
  Lock,
  AlertTriangle,
  Scan
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

interface TouristData {
  did: string;
  name?: string;
  email?: string;
  phone?: string;
  country?: string;
  dob?: string;
  passportNo?: string;
  aadhaarNo?: string;
  nationalId?: string;
  issuedAt: number;
  status: 'active' | 'revoked';
  accessedAt?: number;
  version?: string;
  userId?: string;
  salt?: string;
  idTypesUsed?: {
    aadhaar?: string;
    nationalId?: string;
    passport?: string;
    phone?: string;
  };
}

interface QRInfo {
  selective: boolean;
  fields?: string[];
  version?: string;
  expiresAt?: number;
}

export default function TouristsScreen() {
  const [showScanner, setShowScanner] = useState(false);
  const [verifiedTourist, setVerifiedTourist] = useState<TouristData | null>(null);
  const [qrInfo, setQrInfo] = useState<QRInfo | null>(null);
  const [showTouristDetails, setShowTouristDetails] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scanStats, setScanStats] = useState({
    totalScans: 0,
    selectiveScans: 0,
    fullScans: 0
  });

  const { user } = useAuth();

  const handleQRScan = async (data: string) => {
    setShowScanner(false);
    setLoading(true);
    
    try {
      // Parse QR payload to understand structure
      const parsedData = JSON.parse(data);
      console.log('Authority scanning QR:', parsedData);

      let qrPayload, decryptedData;
      
      if (parsedData.type === 'tourist_id_ref' && parsedData.ref) {
        // New reference-based format
        console.log('Processing reference-based QR');
        
        // Get the encrypted data using the reference
        const dataResponse = await api.get(`/qr-data/${parsedData.ref}`);
        const encryptedPayload = dataResponse.data;
        
        // Decrypt the data
        const decryptResponse = await api.post('/decrypt-tourist-data', {
          did: encryptedPayload.did,
          encryptedData: encryptedPayload.encryptedData,
          iv: encryptedPayload.iv,
          authTag: encryptedPayload.authTag,
          encryptedKey: encryptedPayload.encryptedKey
        });

        decryptedData = decryptResponse.data;

        console.log('Decrypted Tourist Data:', decryptedData);
        
        // Store QR info for display
        setQrInfo({
          selective: parsedData.selective || false,
          fields: parsedData.fields || [],
          version: parsedData.v || '1.0',
          expiresAt: parsedData.exp
        });
        
      } else if (parsedData.did && parsedData.encryptedData) {
        // Legacy direct format
        console.log('Processing legacy direct QR');
        
        const decryptResponse = await api.post('/decrypt-tourist-data', {
          did: parsedData.did,
          encryptedData: parsedData.encryptedData,
          iv: parsedData.iv,
          authTag: parsedData.authTag,
          encryptedKey: parsedData.encryptedKey
        });

        decryptedData = decryptResponse.data;

        console.log('Decrypted Tourist Data 2:', decryptedData);
        
        setQrInfo({
          selective: false,
          version: '1.0'
        });
      } else {
        throw new Error('Invalid QR code format');
      }

      // Update scan statistics
      setScanStats(prev => ({
        totalScans: prev.totalScans + 1,
        selectiveScans: prev.selectiveScans + (qrInfo?.selective ? 1 : 0),
        fullScans: prev.fullScans + (qrInfo?.selective ? 0 : 1)
      }));

      setVerifiedTourist({
        ...decryptedData,
        status: 'active', // You might want to check this from the blockchain
        accessedAt: Date.now()
      });
      

      setShowTouristDetails(true);
      
    } catch (error: any) {
      console.error('Error verifying tourist:', error);
      let errorMessage = 'Failed to verify tourist identity';
      
      if (error.response?.status === 404) {
        errorMessage = 'Tourist ID not found or has expired';
      } else if (error.response?.status === 410) {
        errorMessage = 'QR code has expired. Ask tourist to generate a new one';
      } else if (error.response?.status === 400) {
        errorMessage = 'Invalid or revoked tourist ID';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Verification Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const revokeTouristDID = async () => {
    if (!verifiedTourist) return;

    Alert.alert(
      'Revoke Digital Identity',
      'This will permanently revoke the tourist\'s digital identity. This action cannot be undone. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await api.post('/revoke', {
                did: verifiedTourist.did,
                reason: 'Revoked by authority'
              }, {
                headers: { 'x-authority-key': process.env.AUTHORITY_API_KEY }
              });

              Alert.alert('Success', 'Tourist digital identity has been revoked');
              setShowTouristDetails(false);
              setVerifiedTourist(null);
              setQrInfo(null);
            } catch (error) {
              console.error('Error revoking DID:', error);
              Alert.alert('Error', 'Failed to revoke tourist identity');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const getFieldIcon = (fieldKey: string) => {
    switch (fieldKey) {
      case 'name': return User;
      case 'email': return Mail;
      case 'phone': return Phone;
      case 'dob': return Calendar;
      case 'country': return Globe;
      case 'passportNo': 
      case 'passport': return FileText;
      case 'aadhaarNo':
      case 'aadhaar': return CreditCard;
      case 'nationalId': return IdCard;
      case 'userId': return User;
      default: return FileText;
    }
  };

  const getFieldLabel = (fieldKey: string): string => {
    const labels: { [key: string]: string } = {
      name: 'Full Name',
      email: 'Email Address',
      phone: 'Phone Number',
      dob: 'Date of Birth',
      country: 'Country',
      passportNo: 'Passport Number',
      passport: 'Passport Number',
      aadhaarNo: 'Aadhaar Number',
      aadhaar: 'Aadhaar Number',
      nationalId: 'National ID',
      userId: 'User ID'
    };
    return labels[fieldKey] || fieldKey.charAt(0).toUpperCase() + fieldKey.slice(1);
  };

  const formatDate = (timestamp: number | string): string => {
    try {
      const date = new Date(typeof timestamp === 'string' ? parseInt(timestamp) : timestamp);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const formatDateOnly = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  // Updated function to render all tourist data fields
  const renderTouristData = () => {
    if (!verifiedTourist) return null;

    const fieldsToShow = [];
    
    // Direct fields from tourist data
    const directFields = ['name', 'email', 'userId'];
    directFields.forEach(field => {
      if (verifiedTourist[field] && verifiedTourist[field] !== '') {
        fieldsToShow.push({
          key: field,
          value: verifiedTourist[field],
          type: 'direct'
        });
      }
    });

    // ID Types from nested object
    if (verifiedTourist.idTypesUsed) {
      Object.entries(verifiedTourist.idTypesUsed).forEach(([key, value]) => {
        if (value && value !== '') {
          fieldsToShow.push({
            key: key,
            value: value,
            type: 'id'
          });
        }
      });
    }

    // Date of birth if exists
    if (verifiedTourist.dob) {
      fieldsToShow.push({
        key: 'dob',
        value: verifiedTourist.dob,
        type: 'date'
      });
    }

    // Country if exists
    if (verifiedTourist.country) {
      fieldsToShow.push({
        key: 'country',
        value: verifiedTourist.country,
        type: 'direct'
      });
    }

    return fieldsToShow.map(({ key, value, type }) => {
      const IconComponent = getFieldIcon(key);
      let displayValue = value?.toString() || '';
      
      if (type === 'date' && value) {
        displayValue = formatDateOnly(value);
      }

      return (
        <View key={`${type}-${key}`} style={styles.dataField}>
          <View style={styles.fieldIcon}>
            <IconComponent size={18} color="#6B7280" />
          </View>
          <View style={styles.fieldContent}>
            <Text style={styles.fieldLabel}>{getFieldLabel(key)}</Text>
            <Text style={styles.fieldValue}>{displayValue}</Text>
          </View>
        </View>
      );
    });
  };

  const renderTouristDetailsModal = () => (
    <Modal
      visible={showTouristDetails}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowTouristDetails(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <View style={styles.modalTitleContainer}>
            <View style={styles.verificationBadge}>
              <CheckCircle size={20} color="#10B981" />
              <Text style={styles.verifiedText}>
                {qrInfo?.selective ? 'Selective Data' : 'Full Identity'} Verified
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setShowTouristDetails(false)}
            style={styles.closeButton}
          >
            <X size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
          {qrInfo?.selective && (
            <View style={styles.selectiveNotice}>
              <Eye size={16} color="#3B82F6" />
              <Text style={styles.selectiveNoticeText}>
                Selective data sharing active. Tourist chose to share only specific information.
              </Text>
            </View>
          )}

          {/* Tourist Information */}
          {verifiedTourist && (
            <View style={styles.infoSection}>
              <View style={styles.sectionHeader}>
                <User size={20} color="#3B82F6" />
                <Text style={styles.sectionTitle}>Tourist Information</Text>
              </View>
              
              <View style={styles.fieldsContainer}>
                {renderTouristData()}
              </View>
            </View>
          )}

          {/* System Information */}
          <View style={styles.infoSection}>
            <View style={styles.sectionHeader}>
              <Shield size={20} color="#3B82F6" />
              <Text style={styles.sectionTitle}>Verification Details</Text>
            </View>
            
            {verifiedTourist?.did && (
              <View style={styles.systemField}>
                <Text style={styles.systemLabel}>Digital ID:</Text>
                <Text style={[styles.systemValue, styles.didValue]} numberOfLines={2}>
                  {verifiedTourist.did}
                </Text>
              </View>
            )}
            
            {verifiedTourist?.issuedAt && (
              <View style={styles.systemField}>
                <Text style={styles.systemLabel}>Issued:</Text>
                <Text style={styles.systemValue}>{formatDate(verifiedTourist.issuedAt)}</Text>
              </View>
            )}

            {verifiedTourist?.accessedAt && (
              <View style={styles.systemField}>
                <Text style={styles.systemLabel}>Verified:</Text>
                <Text style={styles.systemValue}>{formatDate(verifiedTourist.accessedAt)}</Text>
              </View>
            )}

            {qrInfo?.version && (
              <View style={styles.systemField}>
                <Text style={styles.systemLabel}>QR Version:</Text>
                <Text style={styles.systemValue}>v{qrInfo.version}</Text>
              </View>
            )}

            {verifiedTourist?.version && (
              <View style={styles.systemField}>
                <Text style={styles.systemLabel}>Data Version:</Text>
                <Text style={styles.systemValue}>v{verifiedTourist.version}</Text>
              </View>
            )}
          </View>

          {/* Actions */}
          {verifiedTourist?.status === 'active' && (
            <View style={styles.actionsSection}>
              <TouchableOpacity
                onPress={revokeTouristDID}
                style={styles.revokeButton}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <>
                    <AlertTriangle size={20} color="white" />
                    <Text style={styles.revokeButtonText}>Revoke Digital Identity</Text>
                  </>
                )}
              </TouchableOpacity>
              
              <Text style={styles.revokeWarning}>
                This action will permanently invalidate the tourist's digital identity
              </Text>
            </View>
          )}

          {/* Security Notice */}
          <View style={styles.securityNotice}>
            <Lock size={16} color="#6B7280" />
            <Text style={styles.securityText}>
              This verification was performed using encrypted data transmission. Access has been logged for security purposes.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Professional Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerIcon}>
              <Shield size={32} color="#3B82F6" />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.title}>Tourist Verification</Text>
              <Text style={styles.subtitle}>
                Secure identity verification for tourism authorities
              </Text>
            </View>
          </View>
        </View>

        {/* Scan Statistics */}
        <View style={styles.statsContainer}>
          <Text style={styles.statsTitle}>Verification Statistics</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{scanStats.totalScans}</Text>
              <Text style={styles.statLabel}>Total Scans</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{scanStats.selectiveScans}</Text>
              <Text style={styles.statLabel}>Selective</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{scanStats.fullScans}</Text>
              <Text style={styles.statLabel}>Full Data</Text>
            </View>
          </View>
        </View>

        {/* Primary Action */}
        <View style={styles.actionSection}>
          <TouchableOpacity
            onPress={() => setShowScanner(true)}
            style={styles.scanButton}
          >
            <View style={styles.scanButtonIcon}>
              <QrCode size={32} color="white" />
            </View>
            <View style={styles.scanButtonContent}>
              <Text style={styles.scanButtonTitle}>Scan Tourist QR Code</Text>
              <Text style={styles.scanButtonSubtitle}>
                Verify identity with encrypted QR authentication
              </Text>
            </View>
            <Scan size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Instructions */}
        <View style={styles.instructionsSection}>
          <Text style={styles.instructionsTitle}>Verification Process</Text>
          
          <View style={styles.instructionsList}>
            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <User size={20} color="#3B82F6" />
              </View>
              <View style={styles.instructionContent}>
                <Text style={styles.instructionTitle}>Request QR Code</Text>
                <Text style={styles.instructionText}>
                  Ask the tourist to display their digital ID QR code from their mobile app
                </Text>
              </View>
            </View>

            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <Scan size={20} color="#3B82F6" />
              </View>
              <View style={styles.instructionContent}>
                <Text style={styles.instructionTitle}>Scan & Verify</Text>
                <Text style={styles.instructionText}>
                  Use the scanner to capture the QR code and decrypt tourist information
                </Text>
              </View>
            </View>

            <View style={styles.instructionItem}>
              <View style={styles.instructionIcon}>
                <CheckCircle size={20} color="#3B82F6" />
              </View>
              <View style={styles.instructionContent}>
                <Text style={styles.instructionTitle}>Review Data</Text>
                <Text style={styles.instructionText}>
                  Access verified tourist information based on their privacy settings
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Feature Highlights */}
        <View style={styles.featuresSection}>
          <Text style={styles.featuresTitle}>Security Features</Text>
          
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <Lock size={18} color="#10B981" />
              <Text style={styles.featureText}>End-to-end encrypted data transmission</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Eye size={18} color="#10B981" />
              <Text style={styles.featureText}>Selective data sharing by tourists</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Clock size={18} color="#10B981" />
              <Text style={styles.featureText}>Time-limited QR codes for security</Text>
            </View>
            
            <View style={styles.featureItem}>
              <Shield size={18} color="#10B981" />
              <Text style={styles.featureText}>Blockchain-verified identities</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* QR Scanner Modal */}
      <Modal 
        visible={showScanner} 
        animationType="slide" 
        presentationStyle="fullScreen"
        onRequestClose={() => setShowScanner(false)}
      >
        <QRScanner
          onScan={handleQRScan}
          onClose={() => setShowScanner(false)}
        />
      </Modal>

      {/* Loading Modal */}
      <Modal visible={loading} transparent animationType="fade">
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#3B82F6" />
            <Text style={styles.loadingTitle}>Verifying Tourist Identity</Text>
            <Text style={styles.loadingSubtitle}>Decrypting and validating secure data...</Text>
          </View>
        </View>
      </Modal>

      {/* Tourist Details Modal */}
      {renderTouristDetailsModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
    padding: 24,
  },
  
  // Header
  header: {
    marginBottom: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
  },

  // Statistics
  statsContainer: {
    marginBottom: 24,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    width: (width - 72) / 3,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3B82F6',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },

  // Action Section
  actionSection: {
    marginBottom: 32,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  scanButtonIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  scanButtonContent: {
    flex: 1,
  },
  scanButtonTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  scanButtonSubtitle: {
    fontSize: 14,
    color: '#BFDBFE',
    lineHeight: 20,
  },

  // Instructions
  instructionsSection: {
    marginBottom: 32,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  instructionsList: {
    gap: 16,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  instructionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  instructionContent: {
    flex: 1,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },

  // Features
  featuresSection: {
    marginBottom: 24,
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  featuresList: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 12,
  },

  // Loading
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  loadingCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 300,
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  loadingSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitleContainer: {
    flex: 1,
  },
  verificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  verifiedText: {
    color: '#10B981',
    fontWeight: '600',
    marginLeft: 6,
    fontSize: 14,
  },
  closeButton: {
    padding: 4,
  },
  modalScrollView: {
    flex: 1,
    paddingHorizontal: 24,
  },

  // Selective Notice
  selectiveNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 16,
    borderRadius: 12,
    marginVertical: 20,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  selectiveNoticeText: {
    color: '#1D4ED8',
    marginLeft: 8,
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },

  // Info Section
  infoSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 8,
  },
  fieldsContainer: {
    gap: 12,
  },
  dataField: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  fieldIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fieldContent: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 4,
  },
  fieldValue: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },

  // System Fields
  systemField: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingVertical: 4,
  },
  systemLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    width: 100,
    flexShrink: 0,
  },
  systemValue: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  didValue: {
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 16,
  },

  // Actions
  actionsSection: {
    marginBottom: 24,
  },
  revokeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  revokeButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  revokeWarning: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
  },

  // Security Notice
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0F2FE',
    marginBottom: 20,
  },
  securityText: {
    fontSize: 13,
    color: '#0369A1',
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
  },
});