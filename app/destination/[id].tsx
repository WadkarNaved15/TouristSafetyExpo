import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import type { Destination, Package } from '../../types';
import { api } from '../../lib/api';
import { router, useLocalSearchParams } from 'expo-router';

const { width } = Dimensions.get('window');

const DestinationDetail = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { id } = useLocalSearchParams();

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [isFavorite, setIsFavorite] = useState(false);
  const [destination, setDestination] = useState<Destination | null>(null);
  const [relatedPackages, setRelatedPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/destinations/${id}`);
      const data = await response.data;
      setDestination(data.destination);
      setRelatedPackages(data.packages || []);
    } catch (err) {
      console.error('Error fetching destination:', err);
    } finally {
      setLoading(false);
    }
  };

  const nextImage = () => {
    if (!destination?.gallery) return;
    setCurrentImageIndex((prev) =>
      prev === destination.gallery.length - 1 ? 0 : prev + 1
    );
  };

  const prevImage = () => {
    if (!destination?.gallery) return;
    setCurrentImageIndex((prev) =>
      prev === 0 ? destination.gallery.length - 1 : prev - 1
    );
  };

  const getSafetyColor = (level) => {
    switch (level) {
      case 'safe':
        return { bg: '#ecfdf5', text: '#059669' };
      case 'moderate':
        return { bg: '#fef3c7', text: '#d97706' };
      case 'caution':
        return { bg: '#fee2e2', text: '#dc2626' };
      default:
        return { bg: '#f3f4f6', text: '#6b7280' };
    }
  };

  const getSafetyIcon = (level) => {
    switch (level) {
      case 'safe':
        return 'checkmark-circle';
      case 'moderate':
        return 'information-circle';
      case 'caution':
        return 'warning';
      default:
        return 'shield-checkmark';
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading destination...</Text>
      </View>
    );
  }

  if (!destination) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>Destination not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} />
          <Text>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderOverview = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>About {destination.name}</Text>
      <Text style={styles.description}>{destination.description}</Text>

      {destination.highlights?.length > 0 && (
        <View style={styles.highlightsSection}>
          <Text style={styles.sectionTitle}>Highlights</Text>
          {destination.highlights.map((highlight, index) => (
            <View key={index} style={styles.highlightItem}>
              <Ionicons name="checkmark-circle" size={20} color="#10b981" />
              <Text style={styles.highlightText}>{highlight}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.infoCardsContainer}>
        <View style={[styles.infoCard, { backgroundColor: '#dbeafe' }]}>
          <View style={styles.infoCardHeader}>
            <Ionicons name="calendar" size={20} color="#2563eb" />
            <Text style={styles.infoCardTitle}>Best Time</Text>
          </View>
          <Text style={styles.infoCardText}>{destination.bestTime}</Text>
        </View>

        <View style={[styles.infoCard, { backgroundColor: '#d1fae5' }]}>
          <View style={styles.infoCardHeader}>
            <Ionicons name="thermometer" size={20} color="#059669" />
            <Text style={styles.infoCardTitle}>Weather</Text>
          </View>
          <Text style={styles.infoCardText}>{destination.weather?.temperature}</Text>
          <Text style={styles.infoCardSubtext}>{destination.weather?.condition}</Text>
        </View>

        <View style={[styles.infoCard, { backgroundColor: '#e9d5ff' }]}>
          <View style={styles.infoCardHeader}>
            <Ionicons name="globe" size={20} color="#7c3aed" />
            <Text style={styles.infoCardTitle}>Theme</Text>
          </View>
          <Text style={styles.infoCardText}>{destination.theme}</Text>
        </View>
      </View>
    </View>
  );

  const renderActivities = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Popular Activities</Text>
      {destination.activities?.map((activity, index) => (
        <View key={index} style={styles.activityItem}>
          <Ionicons name="camera" size={20} color="#3b82f6" />
          <Text style={styles.activityText}>{activity}</Text>
        </View>
      ))}
    </View>
  );

  const renderTips = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Local Tips</Text>
      {destination.localTips?.map((tip, index) => (
        <View key={index} style={styles.tipItem}>
          <Ionicons name="bulb" size={20} color="#f59e0b" />
          <Text style={styles.tipText}>{tip}</Text>
        </View>
      ))}
    </View>
  );

  const renderSafety = () => {
    const safetyColors = getSafetyColor(destination.safety?.level || '');
    return (
      <View style={styles.tabContent}>
        <Text style={styles.sectionTitle}>Safety Information</Text>
        
        <View style={[styles.safetyCard, { backgroundColor: safetyColors.bg }]}>
          <Ionicons
            name={getSafetyIcon(destination.safety?.level || '')}
            size={24}
            color={safetyColors.text}
          />
          <View style={styles.safetyContent}>
            <Text style={[styles.safetyLevel, { color: safetyColors.text }]}>
              {destination.safety?.level?.toUpperCase()} Level
            </Text>
            <Text style={styles.safetySubtext}>Current safety assessment</Text>
          </View>
        </View>

        {destination.safety?.alerts?.length > 0 && (
          <View style={styles.alertsSection}>
            <Text style={styles.alertsTitle}>Current Alerts</Text>
            {destination.safety.alerts.map((alert, index) => (
              <View key={index} style={styles.alertItem}>
                <Ionicons name="warning" size={20} color="#f59e0b" />
                <Text style={styles.alertText}>{alert}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#4b5563" />
          <Text style={styles.backText}>Back</Text>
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

      <ScrollView>
        {/* Hero Section */}
        <View style={styles.heroContainer}>
          <Image
            source={{ uri: destination.gallery?.[currentImageIndex] }}
            style={styles.heroImage}
          />
          
          {/* Image Navigation */}
          {destination.gallery && destination.gallery.length > 1 && (
            <>
              <TouchableOpacity style={styles.navButtonLeft} onPress={prevImage}>
                <Ionicons name="chevron-back" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.navButtonRight} onPress={nextImage}>
                <Ionicons name="chevron-forward" size={24} color="#fff" />
              </TouchableOpacity>
            </>
          )}

          {/* Image Indicators */}
          {destination.gallery && (
            <View style={styles.imageIndicators}>
              {destination.gallery.map((_, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => setCurrentImageIndex(index)}
                  style={[
                    styles.indicator,
                    index === currentImageIndex && styles.activeIndicator,
                  ]}
                />
              ))}
            </View>
          )}

          <View style={styles.heroOverlay}>
            <Text style={styles.heroTitle}>{destination.name}</Text>
            <View style={styles.heroLocation}>
              <Ionicons name="location" size={20} color="#fff" />
              <Text style={styles.heroLocationText}>
                {destination.country}, {destination.region}
              </Text>
            </View>
            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <Ionicons name="star" size={20} color="#fbbf24" />
                <Text style={styles.heroStatText}>
                  {destination.rating} ({destination.reviews})
                </Text>
              </View>
              <View style={styles.heroStat}>
                <Ionicons name="time" size={20} color="#fff" />
                <Text style={styles.heroStatText}>{destination.duration}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {['overview', 'activities', 'tips', 'safety'].map((tab) => (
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
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'activities' && renderActivities()}
        {activeTab === 'tips' && renderTips()}
        {activeTab === 'safety' && renderSafety()}

        {/* Related Packages */}
        {relatedPackages.length > 0 && (
          <View style={styles.packagesSection}>
            <Text style={styles.packagesTitle}>
              Travel Packages for {destination.name}
            </Text>
            {relatedPackages.map((pkg) => (
              <TouchableOpacity
                key={pkg._id}
                style={styles.packageCard}
                onPress={() => router.push(`/package/${pkg._id}`)}
              >
                <View style={styles.packageHeader}>
                  <View style={styles.packageInfo}>
                    <Text style={styles.packageTitle}>{pkg.title}</Text>
                    <View style={styles.packageMeta}>
                      <Ionicons name="calendar" size={16} color="#6b7280" />
                      <Text style={styles.packageDuration}>{pkg.duration}</Text>
                    </View>
                  </View>
                  <View style={styles.packagePrice}>
                    <Text style={styles.priceAmount}>${pkg.price}</Text>
                    <View style={styles.packageRating}>
                      <Ionicons name="star" size={16} color="#fbbf24" />
                      <Text style={styles.ratingText}>{pkg.rating}</Text>
                    </View>
                  </View>
                </View>

                {pkg.highlights?.length > 0 && (
                  <View style={styles.packageHighlights}>
                    {pkg.highlights.slice(0, 2).map((highlight, index) => (
                      <View key={index} style={styles.packageBadge}>
                        <Text style={styles.badgeText}>{highlight}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.packageButton}>
                  <Text style={styles.packageButtonText}>View Package Details</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Quick Info Sidebar */}
        <View style={styles.quickInfoSection}>
          <Text style={styles.quickInfoTitle}>Quick Info</Text>
          
          <View style={styles.quickInfoItem}>
            <Text style={styles.quickInfoLabel}>Region</Text>
            <Text style={styles.quickInfoValue}>{destination.region}</Text>
          </View>
          <View style={styles.quickInfoItem}>
            <Text style={styles.quickInfoLabel}>Theme</Text>
            <Text style={styles.quickInfoValue}>{destination.theme}</Text>
          </View>
          <View style={styles.quickInfoItem}>
            <Text style={styles.quickInfoLabel}>Best Season</Text>
            <Text style={styles.quickInfoValue}>{destination.season}</Text>
          </View>
          <View style={styles.quickInfoItem}>
            <Text style={styles.quickInfoLabel}>Duration</Text>
            <Text style={styles.quickInfoValue}>{destination.duration}</Text>
          </View>

          <View style={styles.supportSection}>
            <Text style={styles.supportTitle}>Need Help?</Text>
            <Text style={styles.supportText}>📞 24/7 Support: +1 (555) 123-4567</Text>
            <Text style={styles.supportText}>✉️ Email: support@wanderlust.com</Text>
            <Text style={styles.supportText}>💬 Live Chat Available</Text>
          </View>
        </View>
      </ScrollView>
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
    height: 400,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  navButtonLeft: {
    position: 'absolute',
    left: 16,
    top: '50%',
    backgroundColor: 'rgba(255,255,255,0.3)',
    padding: 8,
    borderRadius: 20,
  },
  navButtonRight: {
    position: 'absolute',
    right: 16,
    top: '50%',
    backgroundColor: 'rgba(255,255,255,0.3)',
    padding: 8,
    borderRadius: 20,
  },
  imageIndicators: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  activeIndicator: {
    backgroundColor: '#fff',
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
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
    borderBottomColor: '#3b82f6',
  },
  tabText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  activeTabText: {
    color: '#3b82f6',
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
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#6b7280',
    lineHeight: 24,
    marginBottom: 16,
  },
  highlightsSection: {
    marginTop: 16,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  highlightText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  infoCardsContainer: {
    gap: 12,
    marginTop: 16,
  },
  infoCard: {
    padding: 16,
    borderRadius: 8,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoCardTitle: {
    marginLeft: 8,
    fontWeight: '500',
    fontSize: 14,
  },
  infoCardText: {
    fontSize: 16,
    fontWeight: '500',
  },
  infoCardSubtext: {
    fontSize: 14,
    marginTop: 4,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    marginBottom: 8,
  },
  activityText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    marginBottom: 8,
  },
  tipText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  safetyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  safetyContent: {
    marginLeft: 12,
    flex: 1,
  },
  safetyLevel: {
    fontSize: 16,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  safetySubtext: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  alertsSection: {
    marginTop: 16,
  },
  alertsTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    marginBottom: 8,
  },
  alertText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#92400e',
    flex: 1,
  },
  packagesSection: {
    backgroundColor: '#fff',
    padding: 16,
    marginTop: 8,
  },
  packagesTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  packageCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  packageInfo: {
    flex: 1,
  },
  packageTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  packageMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  packageDuration: {
    marginLeft: 4,
    fontSize: 14,
    color: '#6b7280',
  },
  packagePrice: {
    alignItems: 'flex-end',
  },
  priceAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: 4,
  },
  packageRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    marginLeft: 4,
    fontSize: 14,
  },
  packageHighlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  packageBadge: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#065f46',
    fontSize: 12,
  },
  packageButton: {
    backgroundColor: '#10b981',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  packageButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  quickInfoSection: {
    backgroundColor: '#fff',
    padding: 16,
    marginTop: 8,
    marginBottom: 20,
  },
  quickInfoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  quickInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  quickInfoLabel: {
    color: '#6b7280',
  },
  quickInfoValue: {
    fontWeight: '500',
    color: '#111827',
  },
  supportSection: {
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  supportTitle: {
    fontWeight: '500',
    color: '#111827',
    marginBottom: 12,
  },
  supportText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
});

export default DestinationDetail;