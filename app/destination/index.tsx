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
  ActivityIndicator,
  SafeAreaView,
  Modal,
} from 'react-native';
import { Search, MapPin, Star, Filter, X, ChevronDown } from 'lucide-react-native';
import { api } from '../../lib/api';
import { Destination } from '../../types';
import { router } from 'expo-router';

const { width: screenWidth } = Dimensions.get('window');

export default function DestinationsScreen() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [filteredDestinations, setFilteredDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter states
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedTheme, setSelectedTheme] = useState('');
  const [selectedSeason, setSelectedSeason] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');

  // Filter options
  const regions = ['Asia', 'Europe', 'North America', 'South America', 'Africa', 'Oceania'];
  const themes = ['Adventure', 'Culture', 'Beach', 'Mountain', 'Historical', 'Wildlife', 'Urban'];
  const seasons = ['Summer', 'Winter', 'Spring', 'Fall', 'Year-round'];

  useEffect(() => {
    fetchDestinations();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, selectedRegion, selectedTheme, selectedSeason, selectedCountry, destinations]);

  const fetchDestinations = async () => {
    try {
      setLoading(true);
      const params: any = {};
      
      const response = await api.get('/destinations', { params });
      setDestinations(response.data);
      setFilteredDestinations(response.data);
    } catch (error) {
      console.error('Error fetching destinations:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...destinations];

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(dest =>
        dest.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dest.country.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Region filter
    if (selectedRegion) {
      filtered = filtered.filter(dest => 
        dest.region?.toLowerCase() === selectedRegion.toLowerCase()
      );
    }

    // Theme filter
    if (selectedTheme) {
      filtered = filtered.filter(dest => 
        dest.theme?.toLowerCase() === selectedTheme.toLowerCase()
      );
    }

    // Season filter
    if (selectedSeason) {
      filtered = filtered.filter(dest => 
        dest.season?.toLowerCase() === selectedSeason.toLowerCase()
      );
    }

    // Country filter
    if (selectedCountry) {
      filtered = filtered.filter(dest => 
        dest.country?.toLowerCase() === selectedCountry.toLowerCase()
      );
    }

    setFilteredDestinations(filtered);
  };

  const clearFilters = () => {
    setSelectedRegion('');
    setSelectedTheme('');
    setSelectedSeason('');
    setSelectedCountry('');
    setSearchQuery('');
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (selectedRegion) count++;
    if (selectedTheme) count++;
    if (selectedSeason) count++;
    if (selectedCountry) count++;
    return count;
  };

  const handleDestinationPress = (destinationId: string) => {
    router.push(`/destination/${destinationId}`);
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
        <Text style={styles.destinationName}>{item.name}</Text>
        <View style={styles.locationContainer}>
          <MapPin size={14} color="#6B7280" />
          <Text style={styles.locationText}>{item.country}</Text>
          {item.region && (
            <Text style={styles.regionBadge}>{item.region}</Text>
          )}
        </View>
        <View style={styles.detailsRow}>
          <View style={styles.ratingContainer}>
            <Star size={14} color="#FCD34D" fill="#FCD34D" />
            <Text style={styles.ratingText}>{item.rating}</Text>
            <Text style={styles.reviewsText}>({item.reviews})</Text>
          </View>
          {item.price && (
            <Text style={styles.priceText}>From ${item.price}</Text>
          )}
        </View>
        {item.theme && (
          <View style={styles.themeBadge}>
            <Text style={styles.themeText}>{item.theme}</Text>
          </View>
        )}
        <Text style={styles.destinationDescription} numberOfLines={2}>
          {item.description}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const FilterModal = () => (
    <Modal
      visible={showFilters}
      transparent
      animationType="fade"
      onRequestClose={() => setShowFilters(false)}
        statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <View style={styles.filterModal}>
          <View style={styles.filterHeader}>
            <Text style={styles.filterTitle}>Filters</Text>
            <TouchableOpacity onPress={() => setShowFilters(false)}>
              <X size={24} color="#1F2937" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.filterContent}>
            {/* Region Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Region</Text>
              <View style={styles.filterOptions}>
                {regions.map(region => (
                  <TouchableOpacity
                    key={region}
                    style={[
                      styles.filterChip,
                      selectedRegion === region && styles.filterChipActive
                    ]}
                    onPress={() => setSelectedRegion(selectedRegion === region ? '' : region)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedRegion === region && styles.filterChipTextActive
                    ]}>
                      {region}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Theme Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Theme</Text>
              <View style={styles.filterOptions}>
                {themes.map(theme => (
                  <TouchableOpacity
                    key={theme}
                    style={[
                      styles.filterChip,
                      selectedTheme === theme && styles.filterChipActive
                    ]}
                    onPress={() => setSelectedTheme(selectedTheme === theme ? '' : theme)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedTheme === theme && styles.filterChipTextActive
                    ]}>
                      {theme}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Season Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Best Season</Text>
              <View style={styles.filterOptions}>
                {seasons.map(season => (
                  <TouchableOpacity
                    key={season}
                    style={[
                      styles.filterChip,
                      selectedSeason === season && styles.filterChipActive
                    ]}
                    onPress={() => setSelectedSeason(selectedSeason === season ? '' : season)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedSeason === season && styles.filterChipTextActive
                    ]}>
                      {season}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.filterActions}>
            <TouchableOpacity
              style={styles.clearButton}
              onPress={clearFilters}
            >
              <Text style={styles.clearButtonText}>Clear All</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => setShowFilters(false)}
            >
              <Text style={styles.applyButtonText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0EA5E9" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Explore Destinations</Text>
        <Text style={styles.headerSubtitle}>
          {filteredDestinations.length} destinations found
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color="#6B7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search destinations..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#9CA3AF"
          />
        </View>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(true)}
        >
          <Filter size={20} color="#FFFFFF" />
          {getActiveFilterCount() > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{getActiveFilterCount()}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Active Filters Display */}
      {getActiveFilterCount() > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.activeFiltersContainer}
        >
          {selectedRegion && (
            <View style={styles.activeFilterChip}>
              <Text style={styles.activeFilterText}>Region: {selectedRegion}</Text>
              <TouchableOpacity onPress={() => setSelectedRegion('')}>
                <X size={14} color="#0EA5E9" />
              </TouchableOpacity>
            </View>
          )}
          {selectedTheme && (
            <View style={styles.activeFilterChip}>
              <Text style={styles.activeFilterText}>Theme: {selectedTheme}</Text>
              <TouchableOpacity onPress={() => setSelectedTheme('')}>
                <X size={14} color="#0EA5E9" />
              </TouchableOpacity>
            </View>
          )}
          {selectedSeason && (
            <View style={styles.activeFilterChip}>
              <Text style={styles.activeFilterText}>Season: {selectedSeason}</Text>
              <TouchableOpacity onPress={() => setSelectedSeason('')}>
                <X size={14} color="#0EA5E9" />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}

      {/* Destinations List */}
      <FlatList
        data={filteredDestinations}
        renderItem={renderDestination}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No destinations found</Text>
            <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
          </View>
        }
      />

      <FilterModal />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 15,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    paddingVertical: 12,
  },
  filterButton: {
    backgroundColor: '#0EA5E9',
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#EF4444',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },

 activeFiltersContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    minHeight: 56,
    maxHeight: 56,
    width: '100%',
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
    minHeight: 36,
    height: 36,
  },
  activeFilterText: {
    color: '#0EA5E9',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 16,
  },
  listContainer: {
    padding: 20,
  },
  destinationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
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
  destinationName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 4,
  },
  locationText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  regionBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    fontSize: 11,
    color: '#0369A1',
    fontWeight: '500',
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  reviewsText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  priceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0EA5E9',
  },
  themeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  themeText: {
    fontSize: 11,
    color: '#92400E',
    fontWeight: '500',
  },
  destinationDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  filterContent: {
    padding: 20,
  },
  filterSection: {
    marginBottom: 25,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  filterChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterChipActive: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
  },
  filterChipText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  filterActions: {
    flexDirection: 'row',
    padding: 20,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  clearButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});