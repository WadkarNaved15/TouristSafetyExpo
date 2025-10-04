import React, { useState, useEffect } from 'react';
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
  TextInput,
  Switch,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import QRCode from 'react-native-qrcode-svg';
import { api } from '../../lib/api';
import QRScanner from '../../components/QRScanner';
import {
  User,
  QrCode,
  Shield,
  LogOut,
  Scan,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  X,
  Plus,
  FileText,
  Settings,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Calendar,
  Globe,
  CreditCard,
  IdCard,
  Lock,
  Share2,
  ChevronRight,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

export default function ProfileScreen() {
  const [qrData, setQrData] = useState<string>('');
  const [showQR, setShowQR] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showDIDForm, setShowDIDForm] = useState(false);
  const [showSelectiveShare, setShowSelectiveShare] = useState(false);
  const [didStatus, setDidStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [hasDID, setHasDID] = useState<boolean | null>(null);
  const [checkingDID, setCheckingDID] = useState(true);
  const [availableFields, setAvailableFields] = useState<any>(null);
  const [selectedFields, setSelectedFields] = useState<{ [key: string]: boolean }>({});
  const [generatingQR, setGeneratingQR] = useState(false);
  const [qrPreviewData, setQrPreviewData] = useState<any>(null);
  const { user, logout } = useAuth();

  // DID Form state
  const [didFormData, setDidFormData] = useState({
    passportNo: '',
    aadhaarNo: '',
    nationalId: '',
    phone: user?.phone || '',
    country: '',
    dob: '',
  });

  useEffect(() => {
    if (user) {
      checkUserDID();
      setDidFormData(prev => ({ ...prev, phone: user.phone || '' }));
    }
  }, [user]);

  const checkUserDID = async () => {
    try {
      setCheckingDID(true);
      const didData = await AsyncStorage.getItem('did_data');
      
      if (didData) {
        const parsedDID = JSON.parse(didData);
        setHasDID(true);
        await checkDIDStatus(parsedDID.did);
        await loadAvailableFields(parsedDID.did);
      } else {
        setHasDID(false);
      }
    } catch (error) {
      console.error('Error checking user DID:', error);
      setHasDID(false);
    } finally {
      setCheckingDID(false);
    }
  };

  const loadAvailableFields = async (did?: string) => {
    try {
      let didValue = did;
      if (!didValue) {
        const didData = await AsyncStorage.getItem('did_data');
        if (!didData) return;
        didValue = JSON.parse(didData).did;
      }

      const response = await api.get(`/available-fields/${didValue}`);
      setAvailableFields(response.data.availableFields);
      
      // Initialize selected fields with all false
      const initialSelection: { [key: string]: boolean } = {};
      Object.values(response.data.availableFields).flat().forEach((field: any) => {
        initialSelection[field.key] = false;
      });
      setSelectedFields(initialSelection);
    } catch (error) {
      console.error('Error loading available fields:', error);
    }
  };

  const generateSelectiveQR = async () => {
    try {
      const didData = await AsyncStorage.getItem('did_data');
      if (!didData) {
        Alert.alert('Error', 'No DID found. Please create your digital ID first.');
        return;
      }

      const hasSelectedFields = Object.values(selectedFields).some(selected => selected);
      if (!hasSelectedFields) {
        Alert.alert('No Fields Selected', 'Please select at least one field to share.');
        return;
      }

      setGeneratingQR(true);
      const { did } = JSON.parse(didData);

      console.log('Generating selective QR for DID:', did);
      console.log('Selected fields:', selectedFields);

      const response = await api.post('/generate-selective-qr', {
        did,
        selectiveFields: selectedFields
      });

      const { qrReferenceId, expiresAt, selectedFields: selected, previewData } = response.data;
      
      console.log('Selective QR reference created:', qrReferenceId);

      const qrPayload = JSON.stringify({
        type: 'tourist_id_ref',
        ref: qrReferenceId,
        did: response.data.did,
        exp: expiresAt,
        selective: true,
        fields: selected,
        v: '2.0'
      });
      
      setQrData(qrPayload);
      setQrPreviewData(previewData);
      setShowSelectiveShare(false);
      setShowQR(true);
    } catch (error) {
      console.error('Error generating selective QR code:', error);
      Alert.alert('Error', 'Failed to generate QR code. Please try again.');
    } finally {
      setGeneratingQR(false);
    }
  };

  const generateFullQR = async () => {
    try {
      const didData = await AsyncStorage.getItem('did_data');
      if (!didData) {
        Alert.alert('Error', 'No DID found. Please create your digital ID first.');
        return;
      }
      
      const { did } = JSON.parse(didData);
      console.log('Generating full QR reference for DID:', did);
      
      const response = await api.get(`/encrypt-tourist-data/${did}`);
      const { qrReferenceId, expiresAt, did: responseDid } = response.data;
      
      console.log('Full QR reference created:', qrReferenceId);

      const qrPayload = JSON.stringify({
        type: 'tourist_id_ref',
        ref: qrReferenceId,
        did: responseDid,
        exp: expiresAt,
        selective: false,
        v: '2.0'
      });
      
      setQrData(qrPayload);
      setQrPreviewData(null);
      setShowQR(true);
    } catch (error) {
      console.error('Error generating QR code:', error);
      Alert.alert('Error', 'Failed to generate QR code. Please try again.');
    }
  };

  const checkDIDStatus = async (did?: string) => {
    try {
      let didValue = did;
      if (!didValue) {
        const didData = await AsyncStorage.getItem('did_data');
        if (!didData) return;
        didValue = JSON.parse(didData).did;
      }

      const response = await api.get(`/resolve/${didValue}`);
      setDidStatus(response.data);
    } catch (error) {
      console.error('Error checking DID status:', error);
      setDidStatus(null);
    }
  };

  const validateDIDForm = () => {
    const { passportNo, aadhaarNo, nationalId, phone, country, dob } = didFormData;
    
    const hasIdentifier = passportNo || aadhaarNo || nationalId || phone;
    
    if (!hasIdentifier) {
      Alert.alert('Validation Error', 'Please provide at least one form of identification.');
      return false;
    }
    
    if (!country) {
      Alert.alert('Validation Error', 'Please enter your country.');
      return false;
    }
    
    if (!dob) {
      Alert.alert('Validation Error', 'Please enter your date of birth.');
      return false;
    }
    
    return true;
  };

  const issueDID = async () => {
    if (!validateDIDForm()) return;
    
    setLoading(true);
    try {
      const response = await api.post('/issue', {
        userId: user.id,
        userData: {
          name: user.name,
          email: user.email,
          phone: user.phone,
        },
        passportNo: didFormData.passportNo || undefined,
        aadhaarNo: didFormData.aadhaarNo || undefined,
        nationalId: didFormData.nationalId || undefined,
        phone: didFormData.phone || undefined,
        country: didFormData.country,
        dob: didFormData.dob,
      });

      await AsyncStorage.setItem(
        'did_data',
        JSON.stringify({
          did: response.data.did,
          cid: response.data.cid,
          salt: response.data.salt,
          issuedAt: response.data.issuedAt,
        })
      );

      setHasDID(true);
      setShowDIDForm(false);
      
      Alert.alert('Success', 'Digital ID created successfully!');
      
      await checkDIDStatus(response.data.did);
      await loadAvailableFields(response.data.did);
    } catch (error) {
      console.error('Error issuing DID:', error);
      Alert.alert('Error', 'Failed to create digital ID. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const regenerateDID = async () => {
    Alert.alert(
      'Regenerate Digital ID',
      'This will create a new digital ID. Your old ID will become invalid. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Continue', 
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('did_data');
            setHasDID(false);
            setDidStatus(null);
            setQrData('');
            setAvailableFields(null);
            setSelectedFields({});
            setShowDIDForm(true);
          }
        }
      ]
    );
  };

  const handleQRScan = (data: string) => {
    setShowScanner(false);
    Alert.alert('QR Scanned', `Data: ${data}`);
  };

  const getFieldIcon = (iconName: string) => {
    switch (iconName) {
      case 'user': return User;
      case 'mail': return Mail;
      case 'phone': return Phone;
      case 'calendar': return Calendar;
      case 'globe': return Globe;
      case 'file-text': return FileText;
      case 'credit-card': return CreditCard;
      case 'id-card': return IdCard;
      default: return FileText;
    }
  };

  const renderDIDStatus = () => {
    if (!didStatus) return null;
    const isValid = didStatus.isValid;
    const Icon = isValid ? CheckCircle : AlertCircle;
    const iconColor = isValid ? '#10B981' : '#EF4444';
    const statusText = isValid ? 'Active' : 'Inactive';

    return (
      <View style={styles.statusBadge}>
        <Icon size={16} color={iconColor} />
        <Text style={[styles.statusText, { color: iconColor }]}>{statusText}</Text>
      </View>
    );
  };

  const renderSelectiveShareModal = () => (
    <Modal
      visible={showSelectiveShare}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowSelectiveShare(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.selectiveModalContent}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleContainer}>
              <Share2 size={24} color="#3B82F6" />
              <Text style={styles.modalTitle}>Select Data to Share</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowSelectiveShare(false)}
              style={styles.closeButton}
            >
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.fieldsContainer} showsVerticalScrollIndicator={false}>
            <Text style={styles.shareDescription}>
              Choose which information you want to share. Only selected data will be visible when scanned.
            </Text>

            {availableFields && Object.entries(availableFields).map(([category, fields]: [string, any]) => (
              <View key={category} style={styles.fieldCategory}>
                <Text style={styles.categoryTitle}>
                  {category === 'personalInfo' ? 'Personal Information' : 'Identification Documents'}
                </Text>
                
                {fields.map((field: any) => {
                  const IconComponent = getFieldIcon(field.icon);
                  return (
                    <View key={field.key} style={styles.fieldItem}>
                      <View style={styles.fieldInfo}>
                        <View style={styles.fieldIconContainer}>
                          <IconComponent size={20} color="#6B7280" />
                        </View>
                        <Text style={styles.fieldLabel}>{field.label}</Text>
                      </View>
                      <Switch
                        value={selectedFields[field.key] || false}
                        onValueChange={(value) => 
                          setSelectedFields(prev => ({ ...prev, [field.key]: value }))
                        }
                        trackColor={{ false: '#E5E7EB', true: '#DBEAFE' }}
                        thumbColor={selectedFields[field.key] ? '#3B82F6' : '#9CA3AF'}
                      />
                    </View>
                  );
                })}
              </View>
            ))}

            <View style={styles.privacyNote}>
              <Lock size={16} color="#6B7280" />
              <Text style={styles.privacyText}>
                Your data is encrypted and only shared with verified authorities. QR codes expire automatically for security.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowSelectiveShare(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.generateButton, generatingQR && styles.generateButtonDisabled]}
              onPress={generateSelectiveQR}
              disabled={generatingQR}
            >
              {generatingQR ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <>
                  <QrCode size={20} color="white" />
                  <Text style={styles.generateButtonText}>Generate QR</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderQRModal = () => (
    <Modal
      visible={showQR}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowQR(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.qrModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Your Secure QR Code</Text>
            <TouchableOpacity
              onPress={() => setShowQR(false)}
              style={styles.closeButton}
            >
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.qrSection}>
            {qrData ? (
              <View style={styles.qrContainer}>
                <QRCode value={qrData} size={220} backgroundColor="white" />
              </View>
            ) : (
              <View style={styles.qrPlaceholder}>
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text style={styles.qrPlaceholderText}>Generating QR Code...</Text>
              </View>
            )}
          </View>

          {qrPreviewData && (
            <View style={styles.previewSection}>
              <Text style={styles.previewTitle}>Shared Information:</Text>
              <View style={styles.previewItems}>
                {Object.entries(qrPreviewData).map(([key, value]: [string, any]) => {
                  if (['userId', 'issuedAt', 'salt', 'version', 'idTypesUsed'].includes(key)) return null;
                  return (
                    <View key={key} style={styles.previewItem}>
                      <Text style={styles.previewKey}>{key}:</Text>
                      <Text style={styles.previewValue} numberOfLines={1}>{value?.toString()}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <Text style={styles.qrInstructions}>
            Show this QR code to authorities for identity verification. This code will expire in 10 minutes.
          </Text>
        </View>
      </View>
    </Modal>
  );

  const renderDIDForm = () => (
    <Modal
      visible={showDIDForm}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowDIDForm(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.formModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create Digital ID</Text>
            <TouchableOpacity
              onPress={() => setShowDIDForm(false)}
              style={styles.closeButton}
            >
              <X size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
            <Text style={styles.formDescription}>
              Please provide at least one form of identification to create your secure digital identity.
            </Text>

            <View style={styles.formSection}>
              <Text style={styles.sectionTitle}>Optional Documents</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Passport Number</Text>
                <TextInput
                  style={styles.textInput}
                  value={didFormData.passportNo}
                  onChangeText={(text) => setDidFormData(prev => ({ ...prev, passportNo: text }))}
                  placeholder="Enter passport number"
                  autoCapitalize="characters"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Aadhaar Number</Text>
                <TextInput
                  style={styles.textInput}
                  value={didFormData.aadhaarNo}
                  onChangeText={(text) => setDidFormData(prev => ({ ...prev, aadhaarNo: text }))}
                  placeholder="Enter Aadhaar number"
                  keyboardType="numeric"
                  maxLength={12}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>National ID</Text>
                <TextInput
                  style={styles.textInput}
                  value={didFormData.nationalId}
                  onChangeText={(text) => setDidFormData(prev => ({ ...prev, nationalId: text }))}
                  placeholder="Enter national ID"
                  autoCapitalize="characters"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>

            <View style={styles.formSection}>
              <Text style={styles.sectionTitle}>Required Information</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number *</Text>
                <TextInput
                  style={styles.textInput}
                  value={didFormData.phone}
                  onChangeText={(text) => setDidFormData(prev => ({ ...prev, phone: text }))}
                  placeholder="Enter phone number"
                  keyboardType="phone-pad"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Country *</Text>
                <TextInput
                  style={styles.textInput}
                  value={didFormData.country}
                  onChangeText={(text) => setDidFormData(prev => ({ ...prev, country: text }))}
                  placeholder="Enter country"
                  autoCapitalize="words"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Date of Birth (YYYY-MM-DD) *</Text>
                <TextInput
                  style={styles.textInput}
                  value={didFormData.dob}
                  onChangeText={(text) => setDidFormData(prev => ({ ...prev, dob: text }))}
                  placeholder="1990-01-01"
                  keyboardType="numeric"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={issueDID}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <>
                  <Plus size={20} color="white" />
                  <Text style={styles.submitButtonText}>Create Digital ID</Text>
                </>
              )}
            </TouchableOpacity>
            
            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const renderNoDIDState = () => (
    <View style={styles.noDIDContainer}>
      <View style={styles.noDIDIconContainer}>
        <Shield size={80} color="#E5E7EB" />
      </View>
      <Text style={styles.noDIDTitle}>Create Your Digital Identity</Text>
      <Text style={styles.noDIDDescription}>
        Secure your tourism experience with a verified digital identity. Control what you share and verify instantly with authorities.
      </Text>
      <TouchableOpacity
        style={styles.createDIDButton}
        onPress={() => setShowDIDForm(true)}
      >
        <Plus size={20} color="white" />
        <Text style={styles.createDIDButtonText}>Create Digital ID</Text>
      </TouchableOpacity>
    </View>
  );

  if (checkingDID) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.loadingText}>Authenticating...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Professional Header */}
        <View style={styles.header}>
          <View style={styles.headerBackground} />
          <View style={styles.headerContent}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <User size={40} color="white" />
              </View>
              {renderDIDStatus()}
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              <View style={styles.roleContainer}>
                <Shield size={14} color="#3B82F6" />
                <Text style={styles.roleText}>{user.role.toUpperCase()}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          {!hasDID ? (
            renderNoDIDState()
          ) : (
            <>
              {/* DID Status Card */}
              {didStatus && (
                <View style={styles.statusCard}>
                  <View style={styles.statusCardHeader}>
                    <View style={styles.statusCardTitle}>
                      <Shield size={20} color="#3B82F6" />
                      <Text style={styles.statusCardTitleText}>Digital Identity</Text>
                    </View>
                    <TouchableOpacity onPress={() => checkDIDStatus()}>
                      <RefreshCw size={16} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                  
                  <View style={styles.didDetails}>
                    <View style={styles.didRow}>
                      <Text style={styles.didLabel}>Status:</Text>
                      <View style={styles.statusIndicator}>
                        {didStatus.isValid ? (
                          <CheckCircle size={16} color="#10B981" />
                        ) : (
                          <AlertCircle size={16} color="#EF4444" />
                        )}
                        <Text style={[styles.didValue, didStatus.isValid ? styles.validText : styles.invalidText]}>
                          {didStatus.isValid ? 'Active & Valid' : 'Inactive'}
                        </Text>
                      </View>
                    </View>
                    
                    <View style={styles.didRow}>
                      <Text style={styles.didLabel}>Issued:</Text>
                      <Text style={styles.didValue}>
                        {new Date(parseInt(didStatus.issuedAt)).toLocaleDateString()}
                      </Text>
                    </View>
                    
                    <View style={styles.didRow}>
                      <Text style={styles.didLabel}>ID:</Text>
                      <Text style={[styles.didValue, styles.didHash]} numberOfLines={1} ellipsizeMode="middle">
                        {didStatus.did}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Quick Actions */}
              <View style={styles.quickActions}>
                <Text style={styles.sectionTitle}>Quick Actions</Text>
                
                <TouchableOpacity
                  style={styles.primaryAction}
                  onPress={() => setShowSelectiveShare(true)}
                  disabled={!availableFields}
                >
                  <View style={styles.actionIcon}>
                    <Share2 size={24} color="white" />
                  </View>
                  <View style={styles.actionContent}>
                    <Text style={styles.actionTitle}>Share Selected Data</Text>
                    <Text style={styles.actionSubtitle}>Choose what to share • Generate secure QR</Text>
                  </View>
                  <ChevronRight size={20} color="white" />
                </TouchableOpacity>

                <View style={styles.secondaryActions}>
                  <TouchableOpacity
                    style={styles.secondaryAction}
                    onPress={generateFullQR}
                    disabled={!availableFields}
                  >
                    <View style={styles.secondaryActionIcon}>
                      <QrCode size={24} color="#3B82F6" />
                    </View>
                    <Text style={styles.secondaryActionText}>Full QR</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.secondaryAction}
                    onPress={() => setShowScanner(true)}
                  >
                    <View style={styles.secondaryActionIcon}>
                      <Scan size={24} color="#3B82F6" />
                    </View>
                    <Text style={styles.secondaryActionText}>Scan QR</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.secondaryAction}
                    onPress={regenerateDID}
                    disabled={loading}
                  >
                    <View style={styles.secondaryActionIcon}>
                      {loading ? (
                        <ActivityIndicator size="small" color="#3B82F6" />
                      ) : (
                        <RefreshCw size={24} color="#3B82F6" />
                      )}
                    </View>
                    <Text style={styles.secondaryActionText}>Regenerate</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Settings Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.sectionTitle}>Account</Text>
                
                <TouchableOpacity style={styles.settingItem}>
                  <View style={styles.settingIcon}>
                    <Settings size={20} color="#6B7280" />
                  </View>
                  <View style={styles.settingContent}>
                    <Text style={styles.settingTitle}>Privacy Settings</Text>
                    <Text style={styles.settingSubtitle}>Manage data sharing preferences</Text>
                  </View>
                  <ChevronRight size={16} color="#9CA3AF" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.settingItem}>
                  <View style={styles.settingIcon}>
                    <Lock size={20} color="#6B7280" />
                  </View>
                  <View style={styles.settingContent}>
                    <Text style={styles.settingTitle}>Security</Text>
                    <Text style={styles.settingSubtitle}>Access logs and security settings</Text>
                  </View>
                  <ChevronRight size={16} color="#9CA3AF" />
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.settingItem, styles.logoutItem]}
                  onPress={logout}
                >
                  <View style={[styles.settingIcon, styles.logoutIcon]}>
                    <LogOut size={20} color="#EF4444" />
                  </View>
                  <View style={styles.settingContent}>
                    <Text style={[styles.settingTitle, styles.logoutText]}>Sign Out</Text>
                    <Text style={styles.settingSubtitle}>Sign out of your account</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* QR Scanner Modal */}
      <Modal
        visible={showScanner}
        transparent={false}
        animationType="slide"
        onRequestClose={() => setShowScanner(false)}
      >
        <SafeAreaView style={styles.scannerContainer}>
          <View style={styles.scannerHeader}>
            <TouchableOpacity
              onPress={() => setShowScanner(false)}
              style={styles.scannerCloseButton}
            >
              <X size={24} color="white" />
            </TouchableOpacity>
            <Text style={styles.scannerTitle}>Scan QR Code</Text>
          </View>
          <QRScanner
            onScan={handleQRScan}
            onClose={() => setShowScanner(false)}
          />
        </SafeAreaView>
      </Modal>

      {/* Modals */}
      {renderSelectiveShareModal()}
      {renderQRModal()}
      {renderDIDForm()}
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
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 16,
  },
  // Header styles
  header: {
    position: 'relative',
    paddingBottom: 24,
  },
  headerBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 180,
    backgroundColor: '#3B82F6',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    paddingTop: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  statusBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  userInfo: {
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#BFDBFE',
    marginBottom: 12,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  roleText: {
    color: '#3B82F6',
    fontWeight: '600',
    marginLeft: 6,
    fontSize: 12,
  },

  // Content styles
  content: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  
  // No DID state
  noDIDContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  noDIDIconContainer: {
    marginBottom: 20,
  },
  noDIDTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  noDIDDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  createDIDButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  createDIDButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },

  // Status Card
  statusCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  statusCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusCardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusCardTitleText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  didDetails: {
    gap: 12,
  },
  didRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  didLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    flex: 1,
  },
  didValue: {
    fontSize: 14,
    color: '#1F2937',
    flex: 2,
    textAlign: 'right',
  },
  didHash: {
    fontFamily: 'monospace',
    fontSize: 12,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 2,
    justifyContent: 'flex-end',
  },
  validText: {
    color: '#10B981',
    fontWeight: '600',
    marginLeft: 6,
  },
  invalidText: {
    color: '#EF4444',
    fontWeight: '600',
    marginLeft: 6,
  },

  // Quick Actions
  quickActions: {
    marginBottom: 24,
  },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 14,
    color: '#BFDBFE',
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  secondaryAction: {
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: (width - 72) / 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  secondaryActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  secondaryActionText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },

  // Settings Section
  settingsSection: {
    marginBottom: 24,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  logoutItem: {
    marginTop: 8,
  },
  logoutIcon: {
    backgroundColor: '#FEF2F2',
  },
  logoutText: {
    color: '#EF4444',
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },

  // Selective Share Modal
  selectiveModalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    paddingHorizontal: 24,
    maxHeight: '90%',
    minHeight: '60%',
  },
  fieldsContainer: {
    flex: 1,
    marginBottom: 20,
  },
  shareDescription: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    marginBottom: 24,
  },
  fieldCategory: {
    marginBottom: 24,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  fieldItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  fieldInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  fieldIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0F2FE',
    marginTop: 8,
  },
  privacyText: {
    fontSize: 14,
    color: '#0369A1',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  generateButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    borderRadius: 12,
  },
  generateButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  generateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },

  // QR Modal
  qrModalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  qrSection: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  qrContainer: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  qrPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 260,
  },
  qrPlaceholderText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  previewSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  previewItems: {
    gap: 8,
  },
  previewItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewKey: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    width: 100,
    textTransform: 'capitalize',
  },
  previewValue: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  qrInstructions: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Form Modal
  formModalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    paddingHorizontal: 24,
    height: '90%',
  },
  formContainer: {
    flex: 1,
  },
  formDescription: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    marginBottom: 24,
  },
  formSection: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 16,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },

  // Scanner
  scannerContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  scannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  scannerCloseButton: {
    padding: 8,
    marginRight: 12,
  },
  scannerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});