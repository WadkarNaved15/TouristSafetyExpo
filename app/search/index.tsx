// src/screens/SearchScreen.tsx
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
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRoute, useNavigation } from '@react-navigation/native';
import {
  Search,
  MapPin,
  Star,
  Clock,
  Filter,
  X,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react-native';
import { api } from '../../lib/api';
import { Destination, Package, SearchFilters } from '../../types';
import { router } from 'expo-router';

const { width: screenWidth } = Dimensions.get('window');

export default function SearchScreen() {
  const route = useRoute();

  
  const [searchQuery, setSearchQuery] = useState((route.params?.query as string) || '');
  const [activeTab, setActiveTab] = useState<'destinations' | 'packages'>('destinations');
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Results
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  
  // Filters
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    region: '',
    theme: '',
    season: '',
    priceRange: [0, 10000],
    rating: 0,
    duration: '',
    category: '',
  });

  // Filter options
  const regions = ['All', 'Asia', 'Europe', 'Americas', 'Africa', 'Oceania'];
  const themes = ['All', 'Adventure', 'Beach', 'Cultural', 'Wildlife', 'Luxury', 'Budget'];
  const seasons = ['All', 'Summer', 'Winter', 'Spring', 'Autumn', 'Year-round'];
  const durations = ['All', '1-3 days', '4-7 days', '8-14 days', '15+ days'];
  const categories = ['All', 'Adventure', 'Luxury', 'Cultural', 'Beach', 'Safari', 'Cruise'];
  const ratings = [0, 3, 4, 4.5];

  useEffect(() => {
    if (route.params?.query) {
      setSearchQuery(route.params.query as string);
      handleSearch(route.params.query as string);
    }
  }, [route.params?.query]);

  const handleSearch = async (query?: string) => {
    const searchTerm = query || searchQuery;
    setLoading(true);
    
    try {
      const params: any = {};
      
      if (searchTerm.trim()) {
        params.q = searchTerm.trim();
      }
      
      if (filters.region && filters.region !== 'All') {
        params.region = filters.region;
      }
      
      if (filters.theme && filters.theme !== 'All') {
        params.theme = filters.theme;
      }
      
      if (filters.season && filters.season !== 'All') {
        params.season = filters.season;
      }
      
      if (filters.rating > 0) {
        params.rating = filters.rating;
      }

      if (activeTab === 'destinations') {
        const response = await api.get('/destinations', { params });
        setDestinations(response.data);
      } else {
        if (filters.category && filters.category !== 'All') {
          params.category = filters.category;
        }
        
        if (filters.duration && filters.duration !== 'All') {
          params.duration = filters.duration;
        }
        
        if (filters.priceRange[0] > 0) {
          params.minPrice = filters.priceRange[0];
        }
        
        if (filters.priceRange[1] < 10000) {
          params.maxPrice = filters.priceRange[1];
        }
        
        const response = await api.get('/packages', { params });
        setPackages(response.data);
      }
    } catch (error) {
      console.error('Error searching:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters({
      query: '',
      region: '',
      theme: '',
      season: '',
      priceRange: [0, 10000],
      rating: 0,
      duration: '',
      category: '',
    });
  };

  const applyFilters = () => {
    setShowFilters(false);
    handleSearch();
  };

  const renderDestinationCard = (item: Destination) => (
    <TouchableOpacity
      key={item._id}
      style={styles.resultCard}
      onPress={() => router.push(`/destination/${item._id}`)}
    >
      <Image source={{ uri: item.image }} style={styles.resultImage} />
      <View style={styles.safetyBadge}>
        <Text style={styles.safetyText}>
          {item.safety.level === 'safe' ? '🛡️ Safe' : 
           item.safety.level === 'moderate' ? '⚠️ Moderate' : '🚨 Caution'}
        </Text>
      </View>
      <View style={styles.resultContent}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultTitle}>{item.name}</Text>
          <View style={styles.ratingContainer}>
            <Star size={16} color="#FCD34D" fill="#FCD34D" />
            <Text style={styles.ratingText}>{item.rating}</Text>
          </View>
        </View>
        <View style={styles.locationContainer}>
          <MapPin size={14} color="#6B7280" />
          <Text style={styles.locationText}>{item.country}</Text>
        </View>
        <Text style={styles.resultDescription} numberOfLines={2}>
          {item.description}
        </Text>
        <View style={styles.priceContainer}>
          <Text style={styles.price}>From ${item.price}</Text>
          <Text style={styles.priceLabel}>per person</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderPackageCard = (item: Package) => (
    <TouchableOpacity
      key={item._id}
      style={styles.resultCard}
      onPress={() => router.push(`/package/${item._id}`)}
    >
      <Image source={{ uri: item.image }} style={styles.resultImage} />
      {item.originalPrice && (
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>Save ${item.originalPrice - item.price}</Text>
        </View>
      )}
      <View style={styles.resultContent}>
        <Text style={styles.resultTitle}>{item.title}</Text>
        <View style={styles.packageDetails}>
          <MapPin size={14} color="#6B7280" />
          <Text style={styles.packageLocation}>{item.destination}</Text>
          <Clock size={14} color="#6B7280" style={styles.ml2} />
          <Text style={styles.packageDuration}>{item.duration}</Text>
        </View>
        <View style={styles.ratingContainer}>
          <Star size={16} color="#FCD34D" fill="#FCD34D" />
          <Text style={styles.ratingText}>{item.rating}</Text>
          <Text style={styles.reviewsText}>({item.reviews} reviews)</Text>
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

  const renderFilterSection = () => (
    <View style={styles.filterContainer}>
      <View style={styles.filterHeader}>
        <Text style={styles.filterTitle}>Filters</Text>
        <TouchableOpacity onPress={() => setShowFilters(false)}>
          <X size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Region Filter */}
        {activeTab === 'destinations' && (
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Region</Text>
            <View style={styles.chipContainer}>
              {regions.map((region) => (
                <TouchableOpacity
                  key={region}
                  style={[
                    styles.chip,
                    filters.region === region && styles.chipActive,
                  ]}
                  onPress={() => setFilters({ ...filters, region })}
                >
                  <Text
                    style={[
                      styles.chipText,
                      filters.region === region && styles.chipTextActive,
                    ]}
                  >
                    {region}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Theme Filter */}
        {activeTab === 'destinations' && (
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Theme</Text>
            <View style={styles.chipContainer}>
              {themes.map((theme) => (
                <TouchableOpacity
                  key={theme}
                  style={[
                    styles.chip,
                    filters.theme === theme && styles.chipActive,
                  ]}
                  onPress={() => setFilters({ ...filters, theme })}
                >
                  <Text
                    style={[
                      styles.chipText,
                      filters.theme === theme && styles.chipTextActive,
                    ]}
                  >
                    {theme}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Season Filter */}
        {activeTab === 'destinations' && (
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Season</Text>
            <View style={styles.chipContainer}>
              {seasons.map((season) => (
                <TouchableOpacity
                  key={season}
                  style={[
                    styles.chip,
                    filters.season === season && styles.chipActive,
                  ]}
                  onPress={() => setFilters({ ...filters, season })}
                >
                  <Text
                    style={[
                      styles.chipText,
                      filters.season === season && styles.chipTextActive,
                    ]}
                  >
                    {season}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Category Filter */}
        {activeTab === 'packages' && (
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Category</Text>
            <View style={styles.chipContainer}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.chip,
                    filters.category === category && styles.chipActive,
                  ]}
                  onPress={() => setFilters({ ...filters, category })}
                >
                  <Text
                    style={[
                      styles.chipText,
                      filters.category === category && styles.chipTextActive,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Duration Filter */}
        {activeTab === 'packages' && (
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Duration</Text>
            <View style={styles.chipContainer}>
              {durations.map((duration) => (
                <TouchableOpacity
                  key={duration}
                  style={[
                    styles.chip,
                    filters.duration === duration && styles.chipActive,
                  ]}
                  onPress={() => setFilters({ ...filters, duration })}
                >
                  <Text
                    style={[
                      styles.chipText,
                      filters.duration === duration && styles.chipTextActive,
                    ]}
                  >
                    {duration}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Rating Filter */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Minimum Rating</Text>
          <View style={styles.chipContainer}>
            {ratings.map((rating) => (
              <TouchableOpacity
                key={rating}
                style={[
                  styles.chip,
                  filters.rating === rating && styles.chipActive,
                ]}
                onPress={() => setFilters({ ...filters, rating })}
              >
                <Star
                  size={14}
                  color={filters.rating === rating ? '#FFFFFF' : '#FCD34D'}
                  fill={filters.rating === rating ? '#FFFFFF' : '#FCD34D'}
                />
                <Text
                  style={[
                    styles.chipText,
                    filters.rating === rating && styles.chipTextActive,
                  ]}
                >
                  {rating > 0 ? `${rating}+` : 'All'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Price Range for Packages */}
        {activeTab === 'packages' && (
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>
              Price Range: ${filters.priceRange[0]} - ${filters.priceRange[1]}
            </Text>
            <View style={styles.priceRangeContainer}>
              <TextInput
                style={styles.priceInput}
                placeholder="Min"
                keyboardType="numeric"
                value={filters.priceRange[0].toString()}
                onChangeText={(text) => {
                  const value = parseInt(text) || 0;
                  setFilters({ ...filters, priceRange: [value, filters.priceRange[1]] });
                }}
              />
              <Text style={styles.priceRangeSeparator}>-</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="Max"
                keyboardType="numeric"
                value={filters.priceRange[1].toString()}
                onChangeText={(text) => {
                  const value = parseInt(text) || 10000;
                  setFilters({ ...filters, priceRange: [filters.priceRange[0], value] });
                }}
              />
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.filterActions}>
        <TouchableOpacity style={styles.clearButton} onPress={clearFilters}>
          <Text style={styles.clearButtonText}>Clear All</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyButton} onPress={applyFilters}>
          <Text style={styles.applyButtonText}>Apply Filters</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const activeFiltersCount = Object.values(filters).filter(
    (value) => value && value !== '' && value !== 'All' && !(Array.isArray(value) && value[0] === 0 && value[1] === 10000) && value !== 0
  ).length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#0C4A6E', '#1E40AF']} style={styles.header}>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Search size={20} color="#6B7280" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search destinations or packages..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9CA3AF"
              onSubmitEditing={() => handleSearch()}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={20} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={styles.searchButton} onPress={() => handleSearch()}>
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'destinations' && styles.tabActive]}
            onPress={() => {
              setActiveTab('destinations');
              handleSearch();
            }}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'destinations' && styles.tabTextActive,
              ]}
            >
              Destinations
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'packages' && styles.tabActive]}
            onPress={() => {
              setActiveTab('packages');
              handleSearch();
            }}
          >
            <Text
              style={[styles.tabText, activeTab === 'packages' && styles.tabTextActive]}
            >
              Packages
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Filter Button */}
      <View style={styles.filterButtonContainer}>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(true)}
        >
          <SlidersHorizontal size={20} color="#0EA5E9" />
          <Text style={styles.filterButtonText}>Filters</Text>
          {activeFiltersCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Results */}
      <ScrollView style={styles.resultsContainer} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0EA5E9" />
            <Text style={styles.loadingText}>Searching...</Text>
          </View>
        ) : (
          <>
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsCount}>
                {activeTab === 'destinations'
                  ? `${destinations.length} destinations found`
                  : `${packages.length} packages found`}
              </Text>
            </View>

            {activeTab === 'destinations' ? (
              destinations.length > 0 ? (
                destinations.map(renderDestinationCard)
              ) : (
                <View style={styles.emptyContainer}>
                  <Search size={64} color="#D1D5DB" />
                  <Text style={styles.emptyTitle}>No destinations found</Text>
                  <Text style={styles.emptyText}>
                    Try adjusting your search or filters
                  </Text>
                </View>
              )
            ) : packages.length > 0 ? (
              packages.map(renderPackageCard)
            ) : (
              <View style={styles.emptyContainer}>
                <Search size={64} color="#D1D5DB" />
                <Text style={styles.emptyTitle}>No packages found</Text>
                <Text style={styles.emptyText}>
                  Try adjusting your search or filters
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Filter Modal */}
      {showFilters && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>{renderFilterSection()}</View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  searchContainer: {
    marginBottom: 15,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 12,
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
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
  },
  tabText: {
    color: '#E5E7EB',
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#0C4A6E',
  },
  filterButtonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  filterButtonText: {
    color: '#0EA5E9',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  filterBadge: {
    backgroundColor: '#EF4444',
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  resultsContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  resultsHeader: {
    paddingVertical: 16,
  },
  resultsCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4B5563',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  resultImage: {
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
  resultContent: {
    padding: 15,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
    marginRight: 10,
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
  reviewsText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#6B7280',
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
  resultDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  packageDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0EA5E9',
  },
  originalPrice: {
    fontSize: 16,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
    marginLeft: 8,
  },
  priceLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  filterContainer: {
    padding: 20,
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  filterTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  filterGroup: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: {
    backgroundColor: '#0EA5E9',
  },
  chipText: {
    fontSize: 14,
    color: '#4B5563',
    marginLeft: 4,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  priceRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceInput: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    color: '#1F2937',
  },
  priceRangeSeparator: {
    marginHorizontal: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  filterActions: {
    flexDirection: 'row',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  clearButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  clearButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    backgroundColor: '#0EA5E9',
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
    marginLeft: 8,
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  ml2: {
    marginLeft: 8,
  },
});