// src/screens/HomeScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  FlatList,
  Alert,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import {
  Search,
  MapPin,
  Star,
  Users,
  Clock,
  Shield,
  Phone,
  Mail,
  Globe,
  Crown,
  Sparkles,
  Award,
  CheckCircle,
} from 'lucide-react-native';
import axios from 'axios';
import { api } from '../../lib/api';
import { Destination , Package, Testimonial } from '../../types';
import { router } from 'expo-router';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');


export default function HomeScreen() {
  const navigation = useNavigation();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [travelPackages, setTravelPackages] = useState<Package[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [destRes, packRes, testRes] = await Promise.all([
          api.get('/destinations', { params: { limit: 6 } }),
          api.get('/packages', { params: { limit: 6 } }),
          api.get('/testimonials', { params: { limit: 6 } }),
        ]);

      setDestinations(destRes.data);
      setTravelPackages(packRes.data);
      setTestimonials(testRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      // Set mock data for development
      // setMockData();
    }
  };


  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigation.navigate('Search', { query: searchQuery });
    }
  };

  const handleDestinationPress = (destinationId: string) => {
    router.push(`/destination/${destinationId}`);
  };

  const handlePackagePress = (packageId: string) => {
    router.push(`/package/${packageId}`);
  };

  const renderDestination = ({ item }: { item: Destination }) => (
    <TouchableOpacity
      style={styles.destinationCard}
      onPress={() => handleDestinationPress(item._id)}
    >
      <Image source={{ uri: item.image }} style={styles.destinationImage} />
      <View style={styles.safetyBadge}>
        <Text style={styles.safetyText}>
          {item.safety.level === 'safe' ? '🛡️ Safe' : 
           item.safety.level === 'moderate' ? '⚠️ Moderate' : '🚨 Caution'}
        </Text>
      </View>
      <View style={styles.destinationContent}>
        <View style={styles.destinationHeader}>
          <Text style={styles.destinationName}>{item.name}</Text>
          <View style={styles.ratingContainer}>
            <Star size={16} color="#FCD34D" fill="#FCD34D" />
            <Text style={styles.ratingText}>{item.rating}</Text>
          </View>
        </View>
        <View style={styles.locationContainer}>
          <MapPin size={14} color="#6B7280" />
          <Text style={styles.locationText}>{item.country}</Text>
        </View>
        <Text style={styles.destinationDescription} numberOfLines={2}>
          {item.description}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderPackage = ({ item }: { item: Package }) => (
    <TouchableOpacity
      style={styles.packageCard}
      onPress={() => handlePackagePress(item._id)}
    >
      <Image source={{ uri: item.image }} style={styles.packageImage} />
      {item.originalPrice && (
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>Save ${item.originalPrice - item.price}</Text>
        </View>
      )}
      <View style={styles.packageContent}>
        <Text style={styles.packageTitle}>{item.title}</Text>
        <View style={styles.packageDetails}>
          <MapPin size={14} color="#6B7280" />
          <Text style={styles.packageLocation}>{item.destination}</Text>
          <Clock size={14} color="#6B7280" style={styles.ml2} />
          <Text style={styles.packageDuration}>{item.duration}</Text>
        </View>
        <View style={styles.priceContainer}>
          <Text style={styles.price}>${item.price}</Text>
          {item.originalPrice && (
            <Text style={styles.originalPrice}>${item.originalPrice}</Text>
          )}
          <Text style={styles.priceLabel}>per person</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderTestimonial = ({ item }: { item: Testimonial }) => (
    <View style={styles.testimonialCard}>
      <View style={styles.testimonialHeader}>
        <Image source={{ uri: item.image }} style={styles.testimonialAvatar} />
        <View style={styles.testimonialInfo}>
          <Text style={styles.testimonialName}>{item.name}</Text>
          <Text style={styles.testimonialLocation}>{item.location}</Text>
          <View style={styles.testimonialRating}>
            {[...Array(item.rating)].map((_, i) => (
              <Star key={i} size={12} color="#FCD34D" fill="#FCD34D" />
            ))}
          </View>
        </View>
      </View>
      <Text style={styles.testimonialText}>"{item.text}"</Text>
      <View style={styles.testimonialTrip}>
        <Text style={styles.testimonialTripText}>Trip: {item.trip}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <LinearGradient
          colors={['#0C4A6E', '#1E40AF']}
          style={styles.heroSection}
        >
          <Image
            source={{
              uri: 'https://images.pexels.com/photos/346885/pexels-photo-346885.jpeg',
            }}
            style={styles.heroBackground}
          />
          <LinearGradient
            colors={['rgba(12, 74, 110, 0.9)', 'rgba(30, 64, 175, 0.9)']}
            style={styles.heroOverlay}
          />
          <View style={styles.heroContent}>
            <View style={styles.heroIcons}>
              <Crown size={32} color="#FCD34D" />
              <Sparkles size={24} color="#FEF3C7" style={styles.ml2} />
            </View>
            <Text style={styles.heroTitle}>Discover Your Next</Text>
            <Text style={styles.heroSubtitle}>Dream Destination</Text>
            <Text style={styles.heroDescription}>
              Experience the world's most breathtaking destinations with our expertly curated travel packages.
            </Text>
            
            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <View style={styles.searchInputContainer}>
                <Search size={20} color="#6B7280" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Where do you want to go?"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
                <Text style={styles.searchButtonText}>Search</Text>
              </TouchableOpacity>
            </View>

            {/* Stats */}
            <View style={styles.statsContainer}>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>50K+</Text>
                <Text style={styles.statLabel}>Happy Travelers</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>98%</Text>
                <Text style={styles.statLabel}>Satisfaction</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>150+</Text>
                <Text style={styles.statLabel}>Destinations</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>24/7</Text>
                <Text style={styles.statLabel}>Support</Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* Destinations Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Amazing <Text style={styles.sectionTitleHighlight}>Destinations</Text>
            </Text>
            <Text style={styles.sectionSubtitle}>
              Discover handpicked destinations that offer unique experiences
            </Text>
          </View>
          <FlatList
            data={destinations}
            renderItem={renderDestination}
            keyExtractor={(item) => item._id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          />
          <TouchableOpacity 
            style={styles.viewAllButton}
            onPress={() => router.push('/destination')}
          >
            <Text style={styles.viewAllText}>View All Destinations</Text>
          </TouchableOpacity>
        </View>

        {/* Travel Packages Section */}
        <View style={[styles.section, styles.packageSection]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Curated <Text style={styles.sectionTitleHighlight}>Travel Packages</Text>
            </Text>
            <Text style={styles.sectionSubtitle}>
              Expertly designed packages for unforgettable experiences
            </Text>
          </View>
          <FlatList
            data={travelPackages}
            renderItem={renderPackage}
            keyExtractor={(item) => item._id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          />
          <TouchableOpacity 
            style={styles.viewAllButton}
            onPress={() => router.push('/package')}
          >
            <Text style={styles.viewAllText}>View All Packages</Text>
          </TouchableOpacity>
        </View>

        {/* Safety Section */}
        <LinearGradient
          colors={['#F8FAFC', '#E0F2FE']}
          style={styles.safetySection}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Your <Text style={styles.sectionTitleHighlight}>Safety</Text> is Our Priority
            </Text>
            <Text style={styles.sectionSubtitle}>
              24/7 support and real-time alerts for secure travels
            </Text>
          </View>
          
          <View style={styles.safetyFeatures}>
            <View style={styles.safetyCard}>
              <View style={styles.safetyIconContainer}>
                <Shield size={32} color="#059669" />
              </View>
              <Text style={styles.safetyTitle}>24/7 Emergency Support</Text>
              <View style={styles.safetyDetail}>
                <Phone size={16} color="#059669" />
                <Text style={styles.safetyDetailText}>+1-800-TRAVEL-911</Text>
              </View>
            </View>
            
            <View style={styles.safetyCard}>
              <View style={styles.safetyIconContainer}>
                <Globe size={32} color="#2563EB" />
              </View>
              <Text style={styles.safetyTitle}>Real-Time Alerts</Text>
              <Text style={styles.safetyDescription}>
                Stay informed about your destination
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Testimonials Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              What Our <Text style={styles.sectionTitleHighlight}>Travelers</Text> Say
            </Text>
            <Text style={styles.sectionSubtitle}>
              Real experiences from our satisfied customers
            </Text>
          </View>
          <FlatList
            data={testimonials}
            renderItem={renderTestimonial}
            keyExtractor={(item) => item.id.toString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          />
        </View>

        {/* About Section */}
        <View style={styles.aboutSection}>
          <Text style={styles.aboutTitle}>
            About <Text style={styles.sectionTitleHighlight}>SafarNama</Text>
          </Text>
          <Text style={styles.aboutText}>
            For over 15 years, SafarNama has been crafting extraordinary travel experiences. 
            We believe travel is about creating memories that last a lifetime.
          </Text>
          <View style={styles.aboutStats}>
            <View style={styles.aboutStat}>
              <Text style={styles.aboutStatNumber}>15+</Text>
              <Text style={styles.aboutStatLabel}>Years Experience</Text>
            </View>
            <View style={styles.aboutStat}>
              <Text style={styles.aboutStatNumber}>50K+</Text>
              <Text style={styles.aboutStatLabel}>Happy Travelers</Text>
            </View>
          </View>
          <View style={styles.badges}>
            <View style={styles.badge}>
              <Award size={16} color="#EAB308" />
              <Text style={styles.badgeText}>Award Winning</Text>
            </View>
            <View style={styles.badge}>
              <Shield size={16} color="#059669" />
              <Text style={styles.badgeText}>IATA Certified</Text>
            </View>
            <View style={styles.badge}>
              <CheckCircle size={16} color="#2563EB" />
              <Text style={styles.badgeText}>SSL Secured</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  // Hero Section Styles
  heroSection: {
    height: screenHeight * 0.7,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  heroContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 1,
  },
  heroIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 5,
  },
  heroSubtitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FCD34D',
    textAlign: 'center',
    marginBottom: 15,
  },
  heroDescription: {
    fontSize: 16,
    color: '#E5E7EB',
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  searchContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 20,
    width: screenWidth - 40,
    marginBottom: 30,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
  },
  searchButton: {
    backgroundColor: '#0EA5E9',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 20,
  },
  stat: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FCD34D',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#E5E7EB',
  },
  // Common Section Styles
  section: {
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  packageSection: {
    backgroundColor: '#F9FAFB',
  },
  sectionHeader: {
    marginBottom: 20,
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 10,
  },
  sectionTitleHighlight: {
    color: '#0EA5E9',
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  horizontalList: {
    padding: 10,
  },
  viewAllButton: {
    backgroundColor: '#0EA5E9',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignSelf: 'center',
    marginTop: 20,
  },
  viewAllText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Destination Card Styles
  destinationCard: {
    width: screenWidth * 0.8,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginRight: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
  },
  destinationImage: {
    width: '100%',
    height: 200,
  },
  safetyBadge: {
    position: 'absolute',
    top: 15,
    left: 15,
    backgroundColor: 'rgba(34, 197, 94, 0.9)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  safetyText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  destinationContent: {
    padding: 15,
  },
  destinationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  destinationName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#6B7280',
  },
  destinationDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  // Package Card Styles
  packageCard: {
    width: screenWidth * 0.85,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginRight: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
  },
  packageImage: {
    width: '100%',
    height: 200,
  },
  discountBadge: {
    position: 'absolute',
    top: 15,
    left: 15,
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  discountText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  packageContent: {
    padding: 15,
  },
  packageTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  packageDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  packageLocation: {
    marginLeft: 4,
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  packageDuration: {
    marginLeft: 4,
    fontSize: 14,
    color: '#6B7280',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0EA5E9',
  },
  originalPrice: {
    fontSize: 18,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginLeft: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  // Safety Section Styles
  safetySection: {
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  safetyFeatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  safetyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    flex: 0.48,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  safetyIconContainer: {
    backgroundColor: '#F0FDF4',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
  },
  safetyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  safetyDetail: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  safetyDetailText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  safetyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  // Testimonial Card Styles
  testimonialCard: {
    width: screenWidth * 0.85,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginRight: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  testimonialHeader: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  testimonialAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  testimonialInfo: {
    flex: 1,
  },
  testimonialName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  testimonialLocation: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  testimonialRating: {
    flexDirection: 'row',
  },
  testimonialText: {
    fontSize: 14,
    color: '#4B5563',
    fontStyle: 'italic',
    marginBottom: 12,
    lineHeight: 20,
  },
  testimonialTrip: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  testimonialTripText: {
    fontSize: 12,
    color: '#0369A1',
    fontWeight: '500',
  },
  // About Section Styles
  aboutSection: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  aboutTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 15,
  },
  aboutText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 25,
  },
  aboutStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 25,
  },
  aboutStat: {
    alignItems: 'center',
  },
  aboutStatNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0EA5E9',
    marginBottom: 4,
  },
  aboutStatLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  badges: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  badgeText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
  },
  // Utility styles
  ml2: {
    marginLeft: 8,
  },
})