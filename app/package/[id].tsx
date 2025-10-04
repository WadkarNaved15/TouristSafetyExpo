import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  Dimensions,
  Alert
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../lib/api';
import type { Package, Agent } from '../../types';

const { width } = Dimensions.get('window');

const PackageDetail = () => {
  const route = useRoute();
  const navigation = useNavigation();
 const { id } = useLocalSearchParams();

  const [packageData, setPackageData] = useState<Package | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedDate, setSelectedDate] = useState('');
  const [guests, setGuests] = useState(2);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [expandedDay, setExpandedDay] = useState(null);
  const [activeTab, setActiveTab] = useState('itinerary');
  const [isFavorite, setIsFavorite] = useState(false);

  // Form fields for booking
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  useEffect(() => {
    fetchPackage();
  }, [id]);

  const fetchPackage = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await api.get(`/packages/by-id/${id}`);
      console.log("Package data received:", res.data);
      setPackageData(res.data);

      
      if (res.data.agentId) {
        const agentRes = await api.get(`/agents/${res.data.agentId}`);
        setAgent(agentRes.data);
      }
    } catch (err) {
      console.error('Error fetching package:', err);
      setError('Package not found');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Loading package details...</Text>
      </View>
    );
  }

  if (error || !packageData) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>{error || 'Package not found'}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.linkText}>Return to home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const totalPrice = packageData.price * guests;
  const savings = packageData.originalPrice
    ? (packageData.originalPrice - packageData.price) * guests
    : 0;

  const handleBooking = () => {
    if (!selectedDate) {
      Alert.alert('Error', 'Please select a date');
      return;
    }
    if (!fullName || !email || !phone) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    if (!agreeTerms) {
      Alert.alert('Error', 'Please agree to terms and conditions');
      return;
    }
    
    Alert.alert('Success', 'Booking confirmed!');
    setShowBookingModal(false);
  };

  const renderItinerary = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Day-by-Day Itinerary</Text>
      {packageData.itinerary.map((day) => (
  <View key={day.day} style={styles.dayCard}>
    <TouchableOpacity
      style={styles.dayHeader}
      onPress={() => setExpandedDay(expandedDay === day.day ? null : day.day)}
    >
      <View style={styles.dayHeaderContent}>
        <Text style={styles.dayTitle}>Day {day.day}: {day.title}</Text>
        {day.description && (
          <Text style={styles.dayDescription}>{day.description}</Text>
        )}
      </View>
      <Ionicons
        name={expandedDay === day.day ? 'chevron-up' : 'chevron-down'}
        size={20}
        color="#9ca3af"
      />
    </TouchableOpacity>

    {expandedDay === day.day && (
      <View style={styles.dayExpanded}>
        {/* Activities - always present */}
        {day.activities && day.activities.length > 0 && (
          <View style={styles.daySection}>
            <Text style={styles.daySectionTitle}>Activities</Text>
            {day.activities.map((activity, index) => (
              <View key={index} style={styles.listItem}>
                <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                <Text style={styles.listItemText}>{activity}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Meals - optional */}
        {day.meals && day.meals.length > 0 && (
          <View style={styles.daySection}>
            <Text style={styles.daySectionTitle}>Meals Included</Text>
            {day.meals.map((meal, index) => (
              <View key={index} style={styles.listItem}>
                <Ionicons name="checkmark-circle" size={16} color="#3b82f6" />
                <Text style={styles.listItemText}>{meal}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Accommodation - optional */}
        {day.accommodation && (
          <View style={styles.daySection}>
            <Text style={styles.daySectionTitle}>Accommodation</Text>
            <Text style={styles.accommodationText}>{day.accommodation}</Text>
          </View>
        )}
      </View>
    )}
  </View>
))}
    </View>
  );

  const renderInclusions = () => (
    <View style={styles.tabContent}>
      <View style={styles.inclusionsSection}>
        <Text style={styles.inclusionsTitle}>✓ What's Included</Text>
        {packageData.inclusions.map((item, index) => (
          <View key={index} style={styles.listItem}>
            <Ionicons name="checkmark-circle" size={20} color="#10b981" />
            <Text style={styles.listItemText}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.inclusionsSection, styles.mt16]}>
        <Text style={styles.exclusionsTitle}>✗ What's Not Included</Text>
        {packageData.exclusions.map((item, index) => (
          <View key={index} style={styles.listItem}>
            <Ionicons name="close-circle" size={20} color="#ef4444" />
            <Text style={styles.listItemText}>{item}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderGallery = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Photo Gallery</Text>
      <View style={styles.galleryGrid}>
        {packageData.gallery.map((image, index) => (
          <Image
            key={index}
            source={{ uri: image }}
            style={styles.galleryImage}
            resizeMode="cover"
          />
        ))}
      </View>
    </View>
  );

  const renderAgent = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Your Travel Agent</Text>
      {agent && (
        <View style={styles.agentCard}>
          <View style={styles.agentHeader}>
            <Image source={{ uri: agent.avatar }} style={styles.agentAvatar} />
            <View style={styles.agentInfo}>
              <View style={styles.agentNameRow}>
                <Text style={styles.agentName}>{agent.name}</Text>
                {agent.verified && (
                  <Ionicons name="shield-checkmark" size={20} color="#3b82f6" />
                )}
              </View>
              <Text style={styles.agentCompany}>{agent.company}</Text>
              <View style={styles.agentStats}>
                <View style={styles.ratingContainer}>
                  <Ionicons name="star" size={16} color="#fbbf24" />
                  <Text style={styles.ratingText}>{agent.rating}</Text>
                  <Text style={styles.reviewsText}>({agent.reviews} reviews)</Text>
                </View>
                <Text style={styles.experienceText}>{agent.experience} years experience</Text>
              </View>
            </View>
          </View>

          <View style={styles.specialtiesSection}>
            <Text style={styles.specialtiesTitle}>Specialties</Text>
            <View style={styles.specialtiesContainer}>
              {agent.specialties.map((specialty, index) => (
                <View key={index} style={styles.specialtyBadge}>
                  <Text style={styles.specialtyText}>{specialty}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.contactInfo}>
            <View style={styles.contactItem}>
              <Ionicons name="call" size={16} color="#6b7280" />
              <Text style={styles.contactText}>{agent.phone}</Text>
            </View>
            <View style={styles.contactItem}>
              <Ionicons name="mail" size={16} color="#6b7280" />
              <Text style={styles.contactText}>{agent.email}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} />
            <Text>Back</Text>
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setIsFavorite(!isFavorite)}
              style={[styles.iconButton, isFavorite && styles.favoriteActive]}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={24}
                color={isFavorite ? '#ef4444' : '#9ca3af'}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton}>
              <Ionicons name="share-outline" size={24} color="#9ca3af" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero Image */}
        <View style={styles.heroContainer}>
          <Image source={{ uri: packageData.image }} style={styles.heroImage} />
          <View style={styles.heroOverlay}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{packageData.category}</Text>
            </View>
            <Text style={styles.heroTitle}>{packageData.title}</Text>
            <View style={styles.heroLocation}>
              <Ionicons name="location" size={20} color="#fff" />
              <Text style={styles.heroLocationText}>{packageData.destination}</Text>
            </View>
            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <Ionicons name="star" size={20} color="#fbbf24" />
                <Text style={styles.heroStatText}>{packageData.rating} ({packageData.reviews})</Text>
              </View>
              <View style={styles.heroStat}>
                <Ionicons name="time" size={20} color="#fff" />
                <Text style={styles.heroStatText}>{packageData.duration}</Text>
              </View>
              <View style={styles.heroStat}>
                <Ionicons name="people" size={20} color="#fff" />
                <Text style={styles.heroStatText}>{packageData.groupSize}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['itinerary', 'inclusions', 'gallery', 'agent'].map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tab, activeTab === tab && styles.activeTab]}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Tab Content */}
        {activeTab === 'itinerary' && renderItinerary()}
        {activeTab === 'inclusions' && renderInclusions()}
        {activeTab === 'gallery' && renderGallery()}
        {activeTab === 'agent' && renderAgent()}

        {/* Booking Section */}
        <View style={styles.bookingSection}>
          <View style={styles.priceContainer}>
            <Text style={styles.price}>${packageData.price}</Text>
            {packageData.originalPrice && (
              <Text style={styles.originalPrice}>${packageData.originalPrice}</Text>
            )}
            <Text style={styles.priceLabel}>per person</Text>
          </View>

          <View style={styles.bookingInputs}>
            <Text style={styles.inputLabel}>Guests</Text>
            <View style={styles.guestsSelector}>
              <TouchableOpacity
                onPress={() => setGuests(Math.max(1, guests - 1))}
                style={styles.guestButton}
              >
                <Ionicons name="remove" size={20} color="#4b5563" />
              </TouchableOpacity>
              <Text style={styles.guestsText}>{guests}</Text>
              <TouchableOpacity
                onPress={() => setGuests(Math.min(8, guests + 1))}
                style={styles.guestButton}
              >
                <Ionicons name="add" size={20} color="#4b5563" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Total ({guests} guests)</Text>
            <Text style={styles.totalAmount}>${totalPrice.toLocaleString()}</Text>
          </View>

          <TouchableOpacity
            style={styles.bookButton}
            onPress={() => setShowBookingModal(true)}
          >
            <Text style={styles.bookButtonText}>Book Now - ${totalPrice.toLocaleString()}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Booking Modal */}
      <Modal
        visible={showBookingModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBookingModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Book Your Trip</Text>
              <TouchableOpacity onPress={() => setShowBookingModal(false)}>
                <Ionicons name="close" size={24} color="#4b5563" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                value={fullName}
                onChangeText={setFullName}
              />
              <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
              />
              <TextInput
                style={styles.input}
                placeholder="Phone"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />

              <View style={styles.summaryBox}>
                <Text style={styles.summaryTitle}>Booking Summary</Text>
                <View style={styles.summaryRow}>
                  <Text>Package Price ({guests} guests)</Text>
                  <Text>${totalPrice.toLocaleString()}</Text>
                </View>
                {savings > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.savingsText}>You Save</Text>
                    <Text style={styles.savingsText}>-${savings.toLocaleString()}</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                style={styles.checkboxContainer}
                onPress={() => setAgreeTerms(!agreeTerms)}
              >
                <Ionicons
                  name={agreeTerms ? 'checkbox' : 'square-outline'}
                  size={24}
                  color="#10b981"
                />
                <Text style={styles.checkboxText}>I agree to terms and conditions</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmButton, !agreeTerms && styles.confirmButtonDisabled]}
                onPress={handleBooking}
                disabled={!agreeTerms}
              >
                <Text style={styles.confirmButtonText}>
                  Confirm Booking - ${totalPrice.toLocaleString()}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  linkText: {
    color: '#3b82f6',
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    marginLeft: 8,
    color: '#4b5563',
    fontSize: 16,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  favoriteActive: {
    backgroundColor: '#fee2e2',
  },
  heroContainer: {
    height: 300,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  categoryText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  heroLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  heroLocationText: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 8,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 16,
  },
  heroStat: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroStatText: {
    color: '#fff',
    marginLeft: 4,
    fontSize: 14,
  },
  tabs: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#10b981',
  },
  tabText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  activeTabText: {
    color: '#10b981',
  },
  tabContent: {
    backgroundColor: '#fff',
    padding: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  dayCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    marginBottom: 12,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  dayHeaderContent: {
    flex: 1,
  },
  dayTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  dayDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  dayExpanded: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  daySection: {
    marginBottom: 16,
  },
  daySectionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 8,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  listItemText: {
    marginLeft: 8,
    color: '#4b5563',
    fontSize: 14,
    flex: 1,
  },
  accommodationText: {
    color: '#6b7280',
    fontSize: 14,
  },
  inclusionsSection: {
    marginBottom: 16,
  },
  inclusionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#10b981',
    marginBottom: 16,
  },
  exclusionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ef4444',
    marginBottom: 16,
  },
  mt16: {
    marginTop: 16,
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  galleryImage: {
    width: (width - 48) / 2,
    height: 150,
    borderRadius: 8,
  },
  agentCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    padding: 16,
  },
  agentHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  agentAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 12,
  },
  agentInfo: {
    flex: 1,
  },
  agentNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  agentName: {
    fontSize: 18,
    fontWeight: '500',
    color: '#111827',
    marginRight: 8,
  },
  agentCompany: {
    color: '#6b7280',
    marginBottom: 8,
  },
  agentStats: {
    flexDirection: 'row',
    gap: 16,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    marginLeft: 4,
    fontWeight: '500',
  },
  reviewsText: {
    marginLeft: 4,
    color: '#6b7280',
    fontSize: 12,
  },
  experienceText: {
    color: '#6b7280',
    fontSize: 14,
  },
  specialtiesSection: {
    marginBottom: 16,
  },
  specialtiesTitle: {
    fontWeight: '500',
    color: '#111827',
    marginBottom: 8,
  },
  specialtiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specialtyBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  specialtyText: {
    color: '#1e40af',
    fontSize: 12,
  },
  contactInfo: {
    gap: 8,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactText: {
    marginLeft: 8,
    color: '#6b7280',
    fontSize: 14,
  },
  bookingSection: {
    backgroundColor: '#fff',
    padding: 16,
    marginTop: 8,
  },
  priceContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  price: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#10b981',
  },
  originalPrice: {
    fontSize: 18,
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  priceLabel: {
    color: '#6b7280',
    marginTop: 4,
  },
  bookingInputs: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  guestsSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  guestButton: {
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 8,
  },
  guestsText: {
    fontSize: 24,
    fontWeight: '600',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  totalLabel: {
    color: '#6b7280',
    fontSize: 16,
  },
  totalAmount: {
    fontWeight: '600',
    fontSize: 16,
  },
  bookButton: {
    backgroundColor: '#10b981',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  modalScroll: {
    padding: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  summaryBox: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  summaryTitle: {
    fontWeight: '500',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  savingsText: {
    color: '#10b981',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  checkboxText: {
    marginLeft: 8,
    color: '#6b7280',
    fontSize: 14,
  },
  confirmButton: {
    backgroundColor: '#10b981',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  confirmButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PackageDetail;