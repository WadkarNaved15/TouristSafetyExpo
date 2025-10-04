import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Modal, ScrollView, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { 
  X, User, Calendar, Globe, Phone, FileText, Shield, CheckCircle, 
  Eye, Lock, Clock, AlertTriangle, CreditCard, IdCard, Mail 
} from 'lucide-react-native';
import { api } from '../lib/api';

interface QRScannerProps {
  onScan: (data: string) => void;
  onClose: () => void;
}

interface DecryptedData {
  name?: string;
  email?: string;
  phone?: string;
  passportNo?: string;
  aadhaarNo?: string;
  nationalId?: string;
  country?: string;
  dob?: string;
  issuedAt?: number;
  did?: string;
  version?: string;
  userId?: string;
  idTypesUsed?: {
    aadhaar?: string;
    nationalId?: string;
    passport?: string;
    phone?: string;
  };
}

interface QRPayload {
  type: string;
  ref?: string;
  did?: string;
  exp?: number;
  selective?: boolean;
  fields?: string[];
  v?: string;
  // Legacy fields
  encryptedData?: string;
  iv?: string;
  authTag?: string;
  encryptedKey?: string;
}

export default function QRScanner({ onScan, onClose }: QRScannerProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [showDecryptedData, setShowDecryptedData] = useState(false);
  const [decryptedData, setDecryptedData] = useState<DecryptedData | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [qrInfo, setQrInfo] = useState<QRPayload | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  const parseQRPayload = (qrData: string): QRPayload | null => {
    try {
      console.log('Attempting to parse QR data:', qrData);
      const parsed = JSON.parse(qrData);
      
      // Check for new reference format (v2.0 with selective reveal)
      if (parsed.type === 'tourist_id_ref' && parsed.ref) {
        console.log('Found reference format QR', parsed.selective ? '(selective)' : '(full)');
        return {
          type: parsed.type,
          ref: parsed.ref,
          did: parsed.did,
          exp: parsed.exp,
          selective: parsed.selective || false,
          fields: parsed.fields || [],
          v: parsed.v || '1.0'
        };
      }
      
      // Check for old direct format (backwards compatibility)
      if (parsed.did && parsed.encryptedData && parsed.iv && parsed.authTag && parsed.encryptedKey) {
        console.log('Found legacy direct format QR');
        return {
          type: 'tourist_id_direct',
          did: parsed.did,
          encryptedData: parsed.encryptedData,
          iv: parsed.iv,
          authTag: parsed.authTag,
          encryptedKey: parsed.encryptedKey,
          v: '1.0'
        };
      }
      
      console.log('QR data does not match expected format');
      return null;
    } catch (error) {
      console.error('Failed to parse QR payload:', error);
      return null;
    }
  };

  const fetchAndDecryptTouristData = async (qrPayload: QRPayload): Promise<DecryptedData> => {
    try {
      if (qrPayload.ref) {
        console.log('Fetching data for reference:', qrPayload.ref);
        
        // First get the encrypted data using the reference
        const dataResponse = await api.get(`/qr-data/${qrPayload.ref}`);
        const encryptedPayload = dataResponse.data;
        
        // Then decrypt it
        const decryptResponse = await api.post('/decrypt-tourist-data', {
          did: encryptedPayload.did,
          encryptedData: encryptedPayload.encryptedData,
          iv: encryptedPayload.iv,
          authTag: encryptedPayload.authTag,
          encryptedKey: encryptedPayload.encryptedKey
        });

        return decryptResponse.data;
      } else {
        console.log('Using direct decryption for DID:', qrPayload.did);
        
        const response = await api.post('/decrypt-tourist-data', {
          did: qrPayload.did,
          encryptedData: qrPayload.encryptedData,
          iv: qrPayload.iv,
          authTag: qrPayload.authTag,
          encryptedKey: qrPayload.encryptedKey
        });

        return response.data;
      }
    } catch (error) {
      console.error('Fetch and decrypt failed:', error);
      throw error;
    }
  };

  const handleBarcodeScanned = async ({ type, data }: { type: string; data: string }) => {
    if (scanned) return;
    
    console.log('=== QR CODE SCANNED ===');
    console.log('Type:', type);
    console.log('Data length:', data.length);
    console.log('Raw data:', data.substring(0, 200) + (data.length > 200 ? '...' : ''));
    console.log('=======================');
    
    setScanned(true);
    setIsDecrypting(true);
    setScanError(null);

    try {
      const qrPayload = parseQRPayload(data);
      
      if (!qrPayload) {
        setScanError('This QR code is not a valid tourist ID. Please scan a tourist identification QR code.');
        setIsDecrypting(false);
        // Still call onScan for parent component to handle
        onScan(data);
        return;
      }

      console.log('Parsed QR payload:', qrPayload);
      setQrInfo(qrPayload);
      
      // Check if reference has expired
      if (qrPayload.exp && Date.now() > qrPayload.exp) {
        throw new Error('QR code has expired. Please generate a new one.');
      }

      const decrypted = await fetchAndDecryptTouristData(qrPayload);
      
      // IMPORTANT: Call onScan with the original data for parent processing
      // This allows the authority app to handle the verification properly
      onScan(data);
      
      setDecryptedData({
        ...decrypted,
        did: qrPayload.did
      });
      setShowDecryptedData(true);

    } catch (error) {
      console.error('QR processing error:', error);
      
      let errorMessage = 'Failed to process QR code. Please try again.';
      
      if (error.response?.status === 404) {
        errorMessage = 'Tourist ID not found or has expired.';
      } else if (error.response?.status === 410) {
        errorMessage = 'QR code has expired. Please ask the tourist to generate a new one.';
      } else if (error.response?.status === 400) {
        errorMessage = 'Invalid or revoked tourist ID.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setScanError(errorMessage);
      
      // Still call onScan even on error so parent can handle appropriately
      onScan(data);
    } finally {
      setIsDecrypting(false);
    }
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

  const closeModal = () => {
    setShowDecryptedData(false);
    setDecryptedData(null);
    setQrInfo(null);
    setScanError(null);
    setScanned(false);
    setIsDecrypting(false);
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

  // Updated function to render only the data that should be visible
  const renderTouristData = () => {
    if (!decryptedData) return null;

    const fieldsToShow = [];
    
    // Direct fields from tourist data
    const directFields = ['name', 'email', 'userId'];
    directFields.forEach(field => {
      if (decryptedData[field] && decryptedData[field] !== '') {
        fieldsToShow.push({
          key: field,
          value: decryptedData[field],
          type: 'direct'
        });
      }
    });

    // ID Types from nested object
    if (decryptedData.idTypesUsed) {
      Object.entries(decryptedData.idTypesUsed).forEach(([key, value]) => {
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
    if (decryptedData.dob) {
      fieldsToShow.push({
        key: 'dob',
        value: decryptedData.dob,
        type: 'date'
      });
    }

    // Country if exists
    if (decryptedData.country) {
      fieldsToShow.push({
        key: 'country',
        value: decryptedData.country,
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

  const renderDecryptedDataModal = () => (
    <Modal
      visible={showDecryptedData}
      transparent={true}
      animationType="slide"
      onRequestClose={closeModal}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <View style={styles.verificationBadge}>
              <CheckCircle size={20} color="#10B981" />
              <Text style={styles.verifiedText}>
                {qrInfo?.selective ? 'Selective Data' : 'Full Identity'} Verified
              </Text>
            </View>
            <TouchableOpacity onPress={closeModal} style={styles.closeButton}>
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.dataContainer} showsVerticalScrollIndicator={false}>
            {qrInfo?.selective && (
              <View style={styles.selectiveNotice}>
                <Eye size={16} color="#3B82F6" />
                <Text style={styles.selectiveNoticeText}>
                  This tourist has shared selective information. Only the chosen fields are visible.
                </Text>
              </View>
            )}

            <View style={styles.fieldsContainer}>
              {renderTouristData()}
            </View>

            {/* System Information */}
            <View style={styles.systemSection}>
              <View style={styles.sectionHeader}>
                <Shield size={18} color="#6B7280" />
                <Text style={styles.sectionTitle}>Verification Details</Text>
              </View>
              
              {decryptedData?.did && (
                <View style={styles.systemField}>
                  <Text style={styles.systemLabel}>Digital ID:</Text>
                  <Text style={[styles.systemValue, styles.didValue]} numberOfLines={2}>
                    {decryptedData.did}
                  </Text>
                </View>
              )}
              
              {decryptedData?.issuedAt && (
                <View style={styles.systemField}>
                  <Text style={styles.systemLabel}>Issued:</Text>
                  <Text style={styles.systemValue}>{formatDate(decryptedData.issuedAt)}</Text>
                </View>
              )}

              {qrInfo?.v && (
                <View style={styles.systemField}>
                  <Text style={styles.systemLabel}>Version:</Text>
                  <Text style={styles.systemValue}>v{qrInfo.v}</Text>
                </View>
              )}
            </View>

            {/* Security Notice */}
            <View style={styles.securityNotice}>
              <Lock size={16} color="#6B7280" />
              <Text style={styles.securityText}>
                This information was encrypted and securely transmitted. Data access is logged for security purposes.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.scanAnotherButton} onPress={closeModal}>
              <Text style={styles.scanAnotherButtonText}>Scan Another QR Code</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderErrorState = () => (
    <View style={styles.errorContainer}>
      <AlertTriangle size={48} color="#EF4444" />
      <Text style={styles.errorTitle}>Scan Error</Text>
      <Text style={styles.errorMessage}>{scanError}</Text>
      <TouchableOpacity 
        style={styles.retryButton} 
        onPress={() => {
          setScanError(null);
          setScanned(false);
        }}
      >
        <Text style={styles.retryButtonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );

  if (!permission) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>Loading camera...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>Camera permission is required to scan QR codes</Text>
        <TouchableOpacity onPress={requestPermission} style={styles.permissionButton}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      />

      <View style={styles.closeButtonContainer}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <X size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Scan overlay */}
      <View style={styles.scanOverlay}>
        <View style={styles.scanBox}>
          <View style={styles.corner} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
        </View>
      </View>

      <View style={styles.scanInfoContainer}>
        <View style={styles.scanInfoBox}>
          <Text style={styles.scanTitle}>Scan Tourist ID QR Code</Text>
          <Text style={styles.scanSubtitle}>
            Position the QR code within the frame to verify identity
          </Text>
        </View>
      </View>

      {isDecrypting && (
        <View style={styles.processingContainer}>
          <View style={styles.processingBox}>
            <ActivityIndicator size="large" color="#3B82F6" />
            <Text style={styles.processingText}>Verifying Identity...</Text>
            <Text style={styles.processingSubtext}>Decrypting secure data</Text>
          </View>
        </View>
      )}

      {scanError && renderErrorState()}

      {renderDecryptedDataModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'black',
    padding: 20,
  },
  permissionText: {
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
    fontSize: 16,
    lineHeight: 24,
  },
  permissionButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButtonContainer: {
    position: 'absolute',
    top: 48,
    right: 16,
    zIndex: 1,
  },
  closeButton: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBox: {
    width: 280,
    height: 280,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderColor: '#3B82F6',
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    left: 'auto',
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderLeftWidth: 0,
  },
  cornerBottomLeft: {
    bottom: 0,
    top: 'auto',
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderTopWidth: 0,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    top: 'auto',
    left: 'auto',
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  scanInfoContainer: {
    position: 'absolute',
    bottom: 140,
    left: 16,
    right: 16,
  },
  scanInfoBox: {
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  scanTitle: {
    color: 'white',
    textAlign: 'center',
    fontSize: 18,
    marginBottom: 8,
    fontWeight: '700',
  },
  scanSubtitle: {
    color: '#D1D5DB',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
  processingContainer: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
  },
  processingBox: {
    backgroundColor: 'rgba(0,0,0,0.9)',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  processingText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
  },
  processingSubtext: {
    color: '#9CA3AF',
    textAlign: 'center',
    fontSize: 14,
    marginTop: 4,
  },
  errorContainer: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.9)',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  errorTitle: {
    color: '#EF4444',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  errorMessage: {
    color: 'white',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    paddingTop: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  verificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  verifiedText: {
    color: '#10B981',
    fontWeight: '600',
    marginLeft: 6,
    fontSize: 14,
  },
  dataContainer: {
    flex: 1,
    paddingHorizontal: 24,
  },
  selectiveNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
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
  fieldsContainer: {
    marginBottom: 24,
  },
  dataField: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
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
  systemSection: {
    marginBottom: 20,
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
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginLeft: 8,
  },
  systemField: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    paddingVertical: 4,
  },
  systemLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    width: 80,
    flexShrink: 0,
  },
  systemValue: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
    flexWrap: 'wrap',
  },
  didValue: {
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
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
  modalActions: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  scanAnotherButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  scanAnotherButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});