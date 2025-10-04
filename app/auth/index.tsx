// src/screens/AuthScreen.tsx
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Modal,
  ActivityIndicator,
  SafeAreaView,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import { Shield, Mail, Phone, Lock, User, Building, MapPin, Badge } from "lucide-react-native";
import axios from "axios";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL; // Replace with your actual server URL

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [isTourist, setIsTourist] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showAuthorityRequest, setShowAuthorityRequest] = useState(false);
  const { login } = useAuth();
  
  
  const [formData, setFormData] = useState({
    email: "",
    phone: "",
    password: "",
    name: "",
  });

  const [authorityRequestData, setAuthorityRequestData] = useState({
    name: "",
    email: "",
    department: "",
    badgeNumber: "",
    jurisdiction: "",
    officialEmail: "",
    phoneNumber: "",
  });

  const resetForms = () => {
    setFormData({
      email: "",
      phone: "",
      password: "",
      name: "",
    });
    setAuthorityRequestData({
      name: "",
      email: "",
      department: "",
      badgeNumber: "",
      jurisdiction: "",
      officialEmail: "",
      phoneNumber: "",
    });
  };

  const validateEmail = (email: string) => {
    return /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email);
  };

  const validatePhone = (phone: string) => {
    return /^\+?[\d\s\-\(\)]{10,15}$/.test(phone);
  };

 const apiCall = async (endpoint: string, method: string, data?: any) => {
  console.log(`API Call: ${method} ${API_BASE_URL}/api${endpoint}`, data);
  try {
   const response = await axios({
      method,
      url: `${API_BASE_URL}/api${endpoint}`,
      data,
      headers: { 'Content-Type': 'application/json' },
    });
    console.log('API response:', response.data);
      const result = await response.data;
      
      if (!response.data) {
        throw new Error(result.error || `HTTP error! status: ${response.status}`);
      }
      
      return result;
    } catch (error) {
      console.error('API call failed:', error);
      // For development, use mock authentication
      // if (endpoint === '/auth/login') {
      //   return {
      //     user: {
      //       id: 'user_' + Date.now(),
      //       name: formData.name || 'Test User',
      //       email: formData.email,
      //       role: isTourist ? 'tourist' : 'authority',
      //       phone: formData.phone,
      //     },
      //     token: 'mock_token_' + Date.now(),
      //   };
      // }
      throw error;
    }
  };

  const handleTouristAuth = async () => {
    if (isLogin) {
      // Tourist Login
      if (!formData.email || !formData.password) {
        Alert.alert("Error", "Please fill in all required fields");
        return;
      }

      if (!validateEmail(formData.email)) {
        Alert.alert("Error", "Please enter a valid email address");
        return;
      }

      try {
        const response = await apiCall('/auth/login', 'POST', {
          email: formData.email,
          password: formData.password,
        });
        console.log("Login response:", response);

        await login(response.user, response.token);
      } catch (error: any) {
        Alert.alert("Login Failed", error.message);
      }
    } else {
      // Tourist Registration
      if (!formData.name || !formData.email || !formData.phone || !formData.password) {
        Alert.alert("Error", "Please fill in all required fields");
        return;
      }

      if (!validateEmail(formData.email)) {
        Alert.alert("Error", "Please enter a valid email address");
        return;
      }

      if (!validatePhone(formData.phone)) {
        Alert.alert("Error", "Please enter a valid phone number");
        return;
      }

      if (formData.password.length < 6) {
        Alert.alert("Error", "Password must be at least 6 characters long");
        return;
      }

      try {
        const response = await apiCall('/auth/register', 'POST', {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
        });

        await login(response.user, response.token);
        Alert.alert("Success", "Registration successful!");
      } catch (error: any) {
        Alert.alert("Registration Failed", error.message);
      }
    }
  };

  const handleAuthorityLogin = async () => {
    if (!formData.email || !formData.password) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    if (!validateEmail(formData.email)) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    try {
      const response = await apiCall('/auth/login', 'POST', {
        email: formData.email,
        password: formData.password,
      });

      if (response.user.role !== 'authority') {
        Alert.alert("Error", "This email is not registered as an authority account");
        return;
      }

      await login(response.user, response.token);
    } catch (error: any) {
      Alert.alert("Login Failed", error.message);
    }
  };

  const handleAuthorityRequest = async () => {
    const { name, email, department, badgeNumber, jurisdiction, officialEmail, phoneNumber } = authorityRequestData;
    
    if (!name || !email || !department || !badgeNumber || !jurisdiction || !officialEmail || !phoneNumber) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    if (!validateEmail(email) || !validateEmail(officialEmail)) {
      Alert.alert("Error", "Please enter valid email addresses");
      return;
    }

    if (!validatePhone(phoneNumber)) {
      Alert.alert("Error", "Please enter a valid phone number");
      return;
    }

    setLoading(true);
    try {
      await apiCall('/auth/request-authority', 'POST', authorityRequestData);
      
      Alert.alert(
        "Request Submitted", 
        "Your authority access request has been submitted successfully. You will receive an email with login credentials once your request is approved.",
        [
          {
            text: "OK",
            onPress: () => {
              setShowAuthorityRequest(false);
              resetForms();
            }
          }
        ]
      );
    } catch (error: any) {
      Alert.alert("Request Failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async () => {
    setLoading(true);
    try {
      if (isTourist) {
        await handleTouristAuth();
      } else {
        await handleAuthorityLogin();
      }
    } finally {
      setLoading(false);
    }
  };

  const switchRole = (newRole: boolean) => {
    setIsTourist(newRole);
    setIsLogin(true); // Reset to login when switching roles
    resetForms();
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#0EA5E9', '#1E40AF']} style={styles.gradient}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.mainContent}>
              <View style={styles.header}>
                <Shield size={80} color="white" />
                <Text style={styles.title}>SafarNama</Text>
                <Text style={styles.subtitle}>Premium Travel Experiences</Text>
              </View>

              <View style={styles.formContainer}>
                {/* Role Toggle */}
                <View style={styles.roleToggle}>
                  <TouchableOpacity
                    onPress={() => switchRole(true)}
                    style={[styles.toggleButton, isTourist && styles.toggleButtonActive]}
                  >
                    <Text style={[styles.toggleButtonText, isTourist && styles.toggleButtonTextActive]}>
                      Tourist
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => switchRole(false)}
                    style={[styles.toggleButton, !isTourist && styles.toggleButtonActive]}
                  >
                    <Text style={[styles.toggleButtonText, !isTourist && styles.toggleButtonTextActive]}>
                      Authority
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Auth Toggle - Only for tourists */}
                {isTourist && (
                  <View style={styles.authToggle}>
                    <TouchableOpacity
                      onPress={() => setIsLogin(true)}
                      style={[styles.authButton, isLogin && styles.authButtonActive]}
                    >
                      <Text style={[styles.authButtonText, isLogin && styles.authButtonTextActive]}>Login</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setIsLogin(false)}
                      style={[styles.authButton, !isLogin && styles.authButtonActive]}
                    >
                      <Text style={[styles.authButtonText, !isLogin && styles.authButtonTextActive]}>Sign Up</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Form Fields */}
                {!isLogin && isTourist && (
                  <View style={styles.inputContainer}>
                    <User size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Full Name"
                      value={formData.name}
                      onChangeText={(text) => setFormData({ ...formData, name: text })}
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                )}

                <View style={styles.inputContainer}>
                  <Mail size={20} color="#6B7280" />
                  <TextInput
                    placeholder="Email"
                    value={formData.email}
                    onChangeText={(text) => setFormData({ ...formData, email: text })}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.textInput}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                {!isLogin && isTourist && (
                  <View style={styles.inputContainer}>
                    <Phone size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Phone Number"
                      value={formData.phone}
                      onChangeText={(text) => setFormData({ ...formData, phone: text })}
                      keyboardType="phone-pad"
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                )}

                <View style={styles.inputContainer}>
                  <Lock size={20} color="#6B7280" />
                  <TextInput
                    placeholder="Password"
                    value={formData.password}
                    onChangeText={(text) => setFormData({ ...formData, password: text })}
                    secureTextEntry
                    style={styles.textInput}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                {/* Authority Request Button */}
                {!isTourist && (
                  <TouchableOpacity
                    onPress={() => setShowAuthorityRequest(true)}
                    style={styles.authorityRequestButton}
                  >
                    <Text style={styles.authorityRequestButtonText}>
                      Don't have an account? Request Authority Access
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={handleAuth}
                  disabled={loading}
                  style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                >
                  {loading ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Text style={styles.submitButtonText}>
                      {isLogin ? "Login" : "Sign Up"}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Authority Request Modal */}
        <Modal
          visible={showAuthorityRequest}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <SafeAreaView style={styles.modalContainer}>
            <LinearGradient colors={['#0EA5E9', '#1E40AF']} style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Authority Access Request</Text>
              <Text style={styles.modalSubtitle}>
                Please provide your official details for verification
              </Text>
            </LinearGradient>

            <KeyboardAvoidingView
              behavior={Platform.OS === "ios" ? "padding" : "height"}
              style={styles.modalKeyboardView}
            >
              <ScrollView style={styles.modalScrollView}>
                <View style={styles.modalContent}>
                  <View style={styles.inputContainer}>
                    <User size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Full Name"
                      value={authorityRequestData.name}
                      onChangeText={(text) => 
                        setAuthorityRequestData({ ...authorityRequestData, name: text })
                      }
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Mail size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Personal Email"
                      value={authorityRequestData.email}
                      onChangeText={(text) => 
                        setAuthorityRequestData({ ...authorityRequestData, email: text })
                      }
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Building size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Department/Agency"
                      value={authorityRequestData.department}
                      onChangeText={(text) => 
                        setAuthorityRequestData({ ...authorityRequestData, department: text })
                      }
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Badge size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Badge/ID Number"
                      value={authorityRequestData.badgeNumber}
                      onChangeText={(text) => 
                        setAuthorityRequestData({ ...authorityRequestData, badgeNumber: text })
                      }
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <MapPin size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Jurisdiction/Area"
                      value={authorityRequestData.jurisdiction}
                      onChangeText={(text) => 
                        setAuthorityRequestData({ ...authorityRequestData, jurisdiction: text })
                      }
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Mail size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Official Email Address"
                      value={authorityRequestData.officialEmail}
                      onChangeText={(text) => 
                        setAuthorityRequestData({ ...authorityRequestData, officialEmail: text })
                      }
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Phone size={20} color="#6B7280" />
                    <TextInput
                      placeholder="Official Phone Number"
                      value={authorityRequestData.phoneNumber}
                      onChangeText={(text) => 
                        setAuthorityRequestData({ ...authorityRequestData, phoneNumber: text })
                      }
                      keyboardType="phone-pad"
                      style={styles.textInput}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.modalButtons}>
                    <TouchableOpacity
                      onPress={() => {
                        setShowAuthorityRequest(false);
                        resetForms();
                      }}
                      style={styles.cancelButton}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={handleAuthorityRequest}
                      disabled={loading}
                      style={[styles.submitButton, { flex: 1 }, loading && styles.submitButtonDisabled]}
                    >
                      {loading ? (
                        <ActivityIndicator color="white" />
                      ) : (
                        <Text style={styles.submitButtonText}>Submit Request</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </Modal>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 18,
    color: '#BFDBFE',
    marginTop: 8,
  },
  formContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  roleToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
    marginBottom: 24,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#0EA5E9',
  },
  toggleButtonText: {
    fontWeight: '600',
    color: '#4B5563',
  },
  toggleButtonTextActive: {
    color: 'white',
  },
  authToggle: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 24,
  },
  authButton: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 4,
    backgroundColor: '#E5E7EB',
  },
  authButtonActive: {
    backgroundColor: '#0EA5E9',
  },
  authButtonText: {
    fontWeight: '600',
    color: '#4B5563',
  },
  authButtonTextActive: {
    color: 'white',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 16,
  },
  textInput: {
    flex: 1,
    marginLeft: 12,
    color: '#1F2937',
    fontSize: 16,
  },
  authorityRequestButton: {
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 8,
  },
  authorityRequestButtonText: {
    color: '#0EA5E9',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  submitButton: {
    backgroundColor: '#0EA5E9',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#BFDBFE',
    textAlign: 'center',
  },
  modalKeyboardView: {
    flex: 1,
  },
  modalScrollView: {
    flex: 1,
  },
  modalContent: {
    padding: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#4B5563',
    fontWeight: '600',
    fontSize: 16,
  },
});