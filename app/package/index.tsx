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
import { Search, MapPin, Clock, Filter, X, Star, Users, DollarSign } from 'lucide-react-native';
import { api } from '../../lib/api';
import { Package } from '../../types';
import { router } from 'expo-router';

const { width: screenWidth } = Dimensions.get('window');

export default function PackagesScreen() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [filteredPackages, setFilteredPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter states
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [selectedDuration, setSelectedDuration] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');

  // Filter options
  const categories = ['Adventure', 'Cultural', 'Luxury', 'Family', 'Romantic', 'Eco-Tourism', 'Budget'];
  const difficulties = ['Easy', 'Moderate', 'Challenging', 'Extreme'];
  const durations = ['1-3 Days', '4-7 Days', '8-14 Days', '15+ Days'];

  useEffect(() => {
    fetchPackages();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, selectedCategory, selectedDifficulty, selectedDuration, minPrice, maxPrice, minRating, packages]);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const response = await api.get('/packages');
      setPackages(response.data);
      setFilteredPackages(response.data);
    } catch (error) {
      console.error('Error fetching packages:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...packages];

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(pkg =>
        pkg.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.destination.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Category filter
    if (selectedCategory) {
      filtered = filtered.filter(pkg => 
        pkg.category?.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Difficulty filter
    if (selectedDifficulty) {
      filtered = filtered.filter(pkg => 
        pkg.difficulty?.toLowerCase() === selectedDifficulty.toLowerCase()
      );
    }

    // Duration filter
    if (selectedDuration) {
      filtered = filtered.filter(pkg => {
        const duration = pkg.duration;
        if (selectedDuration === '1-3 Days') {
          return duration.includes('1') || duration.includes('2') || duration.includes('3');
        } else if (selectedDuration === '4-7 Days') {
          return duration.includes('4') || duration.includes('5') || duration.includes('6') || duration.includes('7');
        } else if (selectedDuration === '8-14 Days') {
          const match = duration.match(/\d+/);
          if (match) {
            const days = parseInt(match[0]);
            return days >= 8 && days <= 14;
          }
        } else if (selectedDuration === '15+ Days') {
          const match = duration.match(/\d+/);
          if (match) {
            const days = parseInt(match[0]);
            return days >= 15;
          }
        }
        return true;
      });
    }

    // Price filter
    if (minPrice) {
      filtered = filtered.filter(pkg => pkg.price >= Number(minPrice));
    }
    if (maxPrice) {
      filtered = filtered.filter(pkg => pkg.price <= Number(maxPrice));
    }

    // Rating filter
    if (minRating) {
      filtered = filtered.filter(pkg => pkg.rating >= Number(minRating));
    }

    setFilteredPackages(filtered);
  };

  const clearFilters = () => {
    setSelectedCategory('');
    setSelectedDifficulty('');
    setSelectedDuration('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setSearchQuery('');
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (selectedCategory) count++;
    if (selectedDifficulty) count++;
    if (selectedDuration) count++;
    if (minPrice) count++;
    if (maxPrice) count++;
    if (minRating) count++;
    return count;
  };

  const handlePackagePress = (packageId: string) => {
    router.push(`/package/${packageId}`);
  };

  const renderPackage = ({ item }: { item: Package }) => (
    <TouchableOpacity
      style={styles.packageCard}
      onPress={() => handlePackagePress(item._id)}
    >
      <Image source={{ uri: item.image }} style={styles.packageImage} />
      {item.originalPrice && (
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>
            Save ${item.originalPrice - item.price}
          </Text>
        </View>
      )}
      <View style={styles.packageContent}>
        <Text style={styles.packageTitle}>{item.title}</Text>
        
        <View style={styles.packageDetails}>
          <MapPin size={14} color="#6B7280" />
          <Text style={styles.packageLocation}>{item.destination}</Text>
        </View>

        <View style={styles.packageMeta}>
          <View style={styles.metaItem}>
            <Clock size={14} color="#6B7280" />
            <Text style={styles.metaText}>{item.duration}</Text>
          </View>
          <View style={styles.metaItem}>
            <Users size={14} color="#6B7280" />
            <Text style={styles.metaText}>{item.groupSize}</Text>
          </View>
          <View style={styles.metaItem}>
            <Star size={14} color="#FCD34D" fill="#FCD34D" />
            <Text style={styles.metaText}>{item.rating}</Text>
            <Text style={styles.reviewsText}>({item.reviews})</Text>
          </View>
        </View>

        <View style={styles.badgesRow}>
          {item.category && (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          )}
          {item.difficulty && (
            <View style={[
              styles.difficultyBadge,
              item.difficulty === 'Easy' && styles.difficultyEasy,
              item.difficulty === 'Moderate' && styles.difficultyModerate,
              item.difficulty === 'Challenging' && styles.difficultyChallenging,
            ]}>
              <Text style={styles.difficultyText}>{item.difficulty}</Text>
            </View>
          )}
        </View>

        <View style={styles.priceContainer}>
          <View style={styles.priceRow}>
            <Text style={styles.price}>${item.price}</Text>
            {item.originalPrice && (
              <Text style={styles.originalPrice}>${item.originalPrice}</Text>
            )}
          </View>
          <Text style={styles.priceLabel}>per person</Text>
        </View>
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
            {/* Category Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Category</Text>
              <View style={styles.filterOptions}>
                {categories.map(category => (
                  <TouchableOpacity
                    key={category}
                    style={[
                      styles.filterChip,
                      selectedCategory === category && styles.filterChipActive
                    ]}
                    onPress={() => setSelectedCategory(selectedCategory === category ? '' : category)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedCategory === category && styles.filterChipTextActive
                    ]}>
                      {category}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Difficulty Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Difficulty</Text>
              <View style={styles.filterOptions}>
                {difficulties.map(difficulty => (
                  <TouchableOpacity
                    key={difficulty}
                    style={[
                      styles.filterChip,
                      selectedDifficulty === difficulty && styles.filterChipActive
                    ]}
                    onPress={() => setSelectedDifficulty(selectedDifficulty === difficulty ? '' : difficulty)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedDifficulty === difficulty && styles.filterChipTextActive
                    ]}>
                      {difficulty}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Duration Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Duration</Text>
              <View style={styles.filterOptions}>
                {durations.map(duration => (
                  <TouchableOpacity
                    key={duration}
                    style={[
                      styles.filterChip,
                      selectedDuration === duration && styles.filterChipActive
                    ]}
                    onPress={() => setSelectedDuration(selectedDuration === duration ? '' : duration)}
                  >
                    <Text style={[
                      styles.filterChipText,
                      selectedDuration === duration && styles.filterChipTextActive
                    ]}>
                      {duration}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Price Range Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Price Range</Text>
              <View style={styles.priceInputs}>
                <View style={styles.priceInputContainer}>
                  <DollarSign size={16} color="#6B7280" />
                  <TextInput
                    style={styles.priceInput}
                    placeholder="Min"
                    value={minPrice}
                    onChangeText={setMinPrice}
                    keyboardType="numeric"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <Text style={styles.priceSeparator}>to</Text>
                <View style={styles.priceInputContainer}>
                  <DollarSign size={16} color="#6B7280" />
                  <TextInput
                    style={styles.priceInput}
                    placeholder="Max"
                    value={maxPrice}
                    onChangeText={setMaxPrice}
                    keyboardType="numeric"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>
            </View>

            {/* Rating Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Minimum Rating</Text>
              <View style={styles.ratingOptions}>
                {[5, 4, 3].map(rating => (
                  <TouchableOpacity
                    key={rating}
                    style={[
                      styles.ratingChip,
                      minRating === rating.toString() && styles.ratingChipActive
                    ]}
                    onPress={() => setMinRating(minRating === rating.toString() ? '' : rating.toString())}
                  >
                    <Star size={14} color="#FCD34D" fill="#FCD34D" />
                    <Text style={[
                      styles.ratingChipText,
                      minRating === rating.toString() && styles.ratingChipTextActive
                    ]}>
                      {rating}+ Stars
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
        <Text style={styles.headerTitle}>Travel Packages</Text>
        <Text style={styles.headerSubtitle}>
          {filteredPackages.length} packages available
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color="#6B7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search packages..."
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
          {selectedCategory && (
            <View style={styles.activeFilterChip}>
              <Text style={styles.activeFilterText}>{selectedCategory}</Text>
              <TouchableOpacity onPress={() => setSelectedCategory('')}>
                <X size={14} color="#0EA5E9" />
              </TouchableOpacity>
            </View>
          )}
          {selectedDifficulty && (
            <View style={styles.activeFilterChip}>
              <Text style={styles.activeFilterText}>{selectedDifficulty}</Text>
              <TouchableOpacity onPress={() => setSelectedDifficulty('')}>
                <X size={14} color="#0EA5E9" />
              </TouchableOpacity>
            </View>
          )}
          {selectedDuration && (
            <View style={styles.activeFilterChip}>
              <Text style={styles.activeFilterText}>{selectedDuration}</Text>
              <TouchableOpacity onPress={() => setSelectedDuration('')}>
                <X size={14} color="#0EA5E9" />
              </TouchableOpacity>
            </View>
          )}
          {(minPrice || maxPrice) && (
            <View style={styles.activeFilterChip}>
              <Text style={styles.activeFilterText}>
                ${minPrice || '0'} - ${maxPrice || '∞'}
              </Text>
              <TouchableOpacity onPress={() => { setMinPrice(''); setMaxPrice(''); }}>
                <X size={14} color="#0EA5E9" />
              </TouchableOpacity>
            </View>
          )}
          {minRating && (
            <View style={styles.activeFilterChip}>
              <Text style={styles.activeFilterText}>{minRating}+ Stars</Text>
              <TouchableOpacity onPress={() => setMinRating('')}>
                <X size={14} color="#0EA5E9" />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}

      {/* Packages List */}
      <FlatList
        data={filteredPackages}
        renderItem={renderPackage}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No packages found</Text>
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
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    gap: 6,
  },
  activeFilterText: {
    color: '#0EA5E9',
    fontSize: 12,
    fontWeight: '500',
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
  packageCard: {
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
    marginBottom: 8,
    gap: 4,
  },
  packageLocation: {
    fontSize: 14,
    color: '#6B7280',
  },
  packageMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 13,
    color: '#6B7280',
  },
  reviewsText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  categoryBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 11,
    color: '#1E40AF',
    fontWeight: '500',
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  difficultyEasy: {
    backgroundColor: '#D1FAE5',
  },
  difficultyModerate: {
    backgroundColor: '#FEF3C7',
  },
  difficultyChallenging: {
    backgroundColor: '#FEE2E2',
  },
  difficultyText: {
    fontSize: 11,
    fontWeight: '500',
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  price: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0EA5E9',
  },
  originalPrice: {
    fontSize: 16,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  priceLabel: {
    fontSize: 12,
    color: '#6B7280',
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
  priceInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  priceInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    paddingVertical: 12,
  },
  priceSeparator: {
    fontSize: 14,
    color: '#6B7280',
  },
  ratingOptions: {
    flexDirection: 'row',
    gap: 10,
  },
  ratingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 4,
  },
  ratingChipActive: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  ratingChipText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  ratingChipTextActive: {
    color: '#92400E',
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