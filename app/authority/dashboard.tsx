import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  RefreshControl,
  Dimensions,
  SafeAreaView,
  ActivityIndicator
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../lib/api';
import {
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  LogOut,
  Shield,
  MapPin,
  Activity,
  TrendingUp,
  TrendingDown,
  Bell,
  RefreshCw,
  Eye,
  QrCode,
  Lock,
  Globe,
  Calendar,
  BarChart3,
  Settings,
  FileText
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';

const { width, height } = Dimensions.get('window');

interface Tourist {
  id: string;
  name: string;
  email: string;
  phone?: string;
  lastLocation?: {
    latitude: number;
    longitude: number;
    address?: string;
    timestamp?: string;
  };
  status: 'active' | 'inactive' | 'verified';
  lastSeen: string;
  did?: string;
  verificationCount?: number;
  lastVerified?: string;
}

interface DashboardStats {
  totalTourists: number;
  activeTourists: number;
  verifiedToday: number;
  selectiveScans: number;
  fullScans: number;
  pendingIncidents: number;
  resolvedIncidents: number;
  emergencyAlerts: number;
  weeklyTrend: number;
  systemHealth: 'healthy' | 'warning' | 'critical';
}

interface RecentActivity {
  id: string;
  type: 'verification' | 'selective_scan' | 'full_scan' | 'incident' | 'emergency' | 'system';
  title: string;
  description: string;
  timestamp: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  touristName?: string;
  fieldsShared?: string[];
}

interface SystemMetrics {
  qrScansToday: number;
  selectiveSharePercentage: number;
  averageResponseTime: number;
  uptime: number;
  encryptionStatus: 'operational' | 'degraded';
}

export default function DashboardScreen() {
  const [tourists, setTourists] = useState<Tourist[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalTourists: 0,
    activeTourists: 0,
    verifiedToday: 0,
    selectiveScans: 0,
    fullScans: 0,
    pendingIncidents: 0,
    resolvedIncidents: 0,
    emergencyAlerts: 0,
    weeklyTrend: 0,
    systemHealth: 'healthy'
  });
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics>({
    qrScansToday: 0,
    selectiveSharePercentage: 0,
    averageResponseTime: 0,
    uptime: 99.9,
    encryptionStatus: 'operational'
  });
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const { user, logout } = useAuth();

  useEffect(() => {
    fetchDashboardData();
    
    // Set up auto-refresh every 30 seconds for real-time updates
    const interval = setInterval(() => {
      fetchDashboardData(true);
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    
    try {
      const headers = { 
        'x-authority-key': process.env.AUTHORITY_API_KEY || 'default-key',
        'Authorization': `Bearer ${user?.token}`
      };

      // Simulate API calls with mock data for demonstration
      // In production, these would be real API endpoints
      const mockStats: DashboardStats = {
        totalTourists: 1247,
        activeTourists: 89,
        verifiedToday: 156,
        selectiveScans: 98,
        fullScans: 58,
        pendingIncidents: 3,
        resolvedIncidents: 12,
        emergencyAlerts: 1,
        weeklyTrend: 5.2,
        systemHealth: 'healthy'
      };

      const mockSystemMetrics: SystemMetrics = {
        qrScansToday: 156,
        selectiveSharePercentage: 63,
        averageResponseTime: 1.2,
        uptime: 99.94,
        encryptionStatus: 'operational'
      };

      const mockTourists: Tourist[] = [
        {
          id: '1',
          name: 'John Smith',
          email: 'john.smith@email.com',
          phone: '+1234567890',
          status: 'active',
          lastSeen: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          did: '0x1234...5678',
          verificationCount: 3,
          lastVerified: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          lastLocation: {
            latitude: 28.6139,
            longitude: 77.2090,
            address: 'New Delhi, India',
            timestamp: new Date().toISOString()
          }
        },
        {
          id: '2',
          name: 'Maria Garcia',
          email: 'maria.garcia@email.com',
          status: 'verified',
          lastSeen: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
          did: '0xabcd...efgh',
          verificationCount: 1,
          lastVerified: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          lastLocation: {
            latitude: 19.0760,
            longitude: 72.8777,
            address: 'Mumbai, India'
          }
        }
      ];

      const mockActivity: RecentActivity[] = [
        {
          id: '1',
          type: 'selective_scan',
          title: 'Selective Data Verification',
          description: 'Tourist shared name, phone, and country only',
          timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
          priority: 'low',
          touristName: 'John Smith',
          fieldsShared: ['name', 'phone', 'country']
        },
        {
          id: '2',
          type: 'verification',
          title: 'Identity Verified',
          description: 'Tourist identity successfully verified at checkpoint',
          timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
          priority: 'medium',
          touristName: 'Maria Garcia'
        },
        {
          id: '3',
          type: 'incident',
          title: 'Document Verification Issue',
          description: 'Passport number mismatch reported',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          priority: 'high'
        }
      ];

      // In production, use actual API calls:
      /*
      const [statsResponse, metricsResponse, touristsResponse, activityResponse] = await Promise.all([
        api.get('/api/dashboard/stats', { headers }),
        api.get('/api/dashboard/metrics', { headers }),
        api.get('/api/tourists/active', { headers }),
        api.get('/api/dashboard/recent-activity', { headers })
      ]);
      */

      setStats(mockStats);
      setSystemMetrics(mockSystemMetrics);
      setTourists(mockTourists);
      setRecentActivity(mockActivity);
      setLastUpdated(new Date());

    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      
      if (!silent) {
        Alert.alert(
          'Connection Error', 
          'Failed to load dashboard data. Please check your connection and try again.'
        );
      }
      
      if (error.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
  };

  const handleLogout = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of the authority dashboard?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove(['user', 'authority_token']);
              logout();
            } catch (error) {
              console.error('Error during logout:', error);
              logout();
            }
          }
        }
      ]
    );
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'selective_scan':
        return <Eye size={16} color="#3B82F6" />;
      case 'full_scan':
        return <QrCode size={16} color="#059669" />;
      case 'verification':
        return <CheckCircle size={16} color="#22C55E" />;
      case 'incident':
        return <AlertTriangle size={16} color="#F59E0B" />;
      case 'emergency':
        return <Shield size={16} color="#EF4444" />;
      case 'system':
        return <Settings size={16} color="#6B7280" />;
      default:
        return <Activity size={16} color="#6B7280" />;
    }
  };

  const getSystemHealthColor = (health: string) => {
    switch (health) {
      case 'healthy': return '#22C55E';
      case 'warning': return '#F59E0B';
      case 'critical': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getMapRegion = () => {
    if (tourists.length === 0 || !tourists.some(t => t.lastLocation)) {
      return {
        latitude: 20.5937,
        longitude: 78.9629,
        latitudeDelta: 15,
        longitudeDelta: 15,
      };
    }

    const locations = tourists
      .filter(tourist => tourist.lastLocation)
      .map(tourist => tourist.lastLocation!);

    if (locations.length === 1) {
      return {
        latitude: locations[0].latitude,
        longitude: locations[0].longitude,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };
    }

    const latitudes = locations.map(loc => loc.latitude);
    const longitudes = locations.map(loc => loc.longitude);

    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const minLng = Math.min(...longitudes);
    const maxLng = Math.max(...longitudes);

    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    const deltaLat = Math.max((maxLat - minLat) * 1.3, 0.1);
    const deltaLng = Math.max((maxLng - minLng) * 1.3, 0.1);

    return {
      latitude: centerLat,
      longitude: centerLng,
      latitudeDelta: deltaLat,
      longitudeDelta: deltaLng,
    };
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.loadingTitle}>Loading Dashboard</Text>
          <Text style={styles.loadingSubtitle}>Fetching latest authority data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor="#3B82F6"
            colors={['#3B82F6']}
          />
        }
      >
        {/* Professional Header */}
        <View style={styles.header}>
          <View style={styles.headerBackground} />
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <View style={styles.headerInfo}>
                <View style={styles.authorityBadge}>
                  <Shield size={20} color="#3B82F6" />
                  <Text style={styles.authorityText}>AUTHORITY</Text>
                </View>
                <Text style={styles.headerTitle}>Control Center</Text>
                <Text style={styles.headerSubtitle}>
                  Welcome back, {user?.name || 'Officer'}
                </Text>
              </View>
              <View style={styles.headerActions}>
                <TouchableOpacity
                  onPress={() => fetchDashboardData()}
                  style={styles.headerButton}
                  disabled={refreshing}
                >
                  <RefreshCw size={20} color="white" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleLogout}
                  style={styles.headerButton}
                >
                  <LogOut size={20} color="white" />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.statusBar}>
              <View style={styles.statusItem}>
                <View style={[styles.statusDot, { backgroundColor: getSystemHealthColor(stats.systemHealth) }]} />
                <Text style={styles.statusText}>System {stats.systemHealth.charAt(0).toUpperCase() + stats.systemHealth.slice(1)}</Text>
              </View>
              <Text style={styles.lastUpdatedText}>
                Updated {lastUpdated.toLocaleTimeString()}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          {/* Key Metrics Grid */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Overview</Text>
            <View style={styles.metricsGrid}>
              <View style={styles.metricCard}>
                <View style={styles.metricHeader}>
                  <View style={[styles.metricIcon, styles.blueBackground]}>
                    <Users size={24} color="#3B82F6" />
                  </View>
                  <Text style={styles.metricValue}>{stats.activeTourists}</Text>
                </View>
                <Text style={styles.metricLabel}>Active Tourists</Text>
                <Text style={styles.metricSubtext}>of {stats.totalTourists} total</Text>
              </View>

              <View style={styles.metricCard}>
                <View style={styles.metricHeader}>
                  <View style={[styles.metricIcon, styles.greenBackground]}>
                    <CheckCircle size={24} color="#22C55E" />
                  </View>
                  <Text style={styles.metricValue}>{stats.verifiedToday}</Text>
                </View>
                <Text style={styles.metricLabel}>Verified Today</Text>
                <Text style={styles.metricSubtext}>+{stats.weeklyTrend.toFixed(1)}% this week</Text>
              </View>

              <View style={styles.metricCard}>
                <View style={styles.metricHeader}>
                  <View style={[styles.metricIcon, styles.purpleBackground]}>
                    <Eye size={24} color="#8B5CF6" />
                  </View>
                  <Text style={styles.metricValue}>{stats.selectiveScans}</Text>
                </View>
                <Text style={styles.metricLabel}>Selective Scans</Text>
                <Text style={styles.metricSubtext}>
                  {Math.round((stats.selectiveScans / (stats.selectiveScans + stats.fullScans)) * 100)}% of total
                </Text>
              </View>

              <View style={styles.metricCard}>
                <View style={styles.metricHeader}>
                  <View style={[styles.metricIcon, styles.redBackground]}>
                    <AlertTriangle size={24} color="#EF4444" />
                  </View>
                  <Text style={styles.metricValue}>{stats.pendingIncidents}</Text>
                </View>
                <Text style={styles.metricLabel}>Pending Issues</Text>
                <Text style={styles.metricSubtext}>{stats.resolvedIncidents} resolved</Text>
              </View>
            </View>
          </View>

          {/* System Performance */}
          <View style={styles.performanceSection}>
            <View style={styles.performanceHeader}>
              <Text style={styles.sectionTitle}>System Performance</Text>
              <View style={styles.performanceIndicator}>
                <View style={[styles.performanceDot, { backgroundColor: getSystemHealthColor(stats.systemHealth) }]} />
                <Text style={styles.performanceStatus}>
                  {systemMetrics.encryptionStatus === 'operational' ? 'All Systems Operational' : 'Some Issues Detected'}
                </Text>
              </View>
            </View>
            
            <View style={styles.performanceGrid}>
              <View style={styles.performanceCard}>
                <Text style={styles.performanceValue}>{systemMetrics.uptime}%</Text>
                <Text style={styles.performanceLabel}>Uptime</Text>
              </View>
              <View style={styles.performanceCard}>
                <Text style={styles.performanceValue}>{systemMetrics.averageResponseTime}s</Text>
                <Text style={styles.performanceLabel}>Avg Response</Text>
              </View>
              <View style={styles.performanceCard}>
                <Text style={styles.performanceValue}>{systemMetrics.selectiveSharePercentage}%</Text>
                <Text style={styles.performanceLabel}>Selective Share</Text>
              </View>
              <View style={styles.performanceCard}>
                <Text style={styles.performanceValue}>{systemMetrics.qrScansToday}</Text>
                <Text style={styles.performanceLabel}>QR Scans Today</Text>
              </View>
            </View>
          </View>

          {/* Tourist Activity Map */}
          <View style={styles.mapSection}>
            <View style={styles.mapHeader}>
              <Text style={styles.sectionTitle}>Tourist Locations</Text>
              <View style={styles.mapStats}>
                <MapPin size={16} color="#6B7280" />
                <Text style={styles.mapStatsText}>
                  {tourists.filter(t => t.lastLocation).length} locations tracked
                </Text>
              </View>
            </View>
            
            <View style={styles.mapContainer}>
              <MapView
                provider={PROVIDER_GOOGLE}
                style={StyleSheet.absoluteFillObject}
                region={getMapRegion()}
                showsUserLocation={false}
                showsMyLocationButton={false}
                showsCompass={true}
                showsScale={true}
                rotateEnabled={true}
                scrollEnabled={true}
                zoomEnabled={true}
              >
                {tourists
                  .filter(tourist => tourist.lastLocation)
                  .map((tourist) => (
                    <Marker
                      key={tourist.id}
                      coordinate={{
                        latitude: tourist.lastLocation!.latitude,
                        longitude: tourist.lastLocation!.longitude,
                      }}
                      title={tourist.name}
                      description={`${tourist.status.toUpperCase()} • Last seen: ${new Date(tourist.lastSeen).toLocaleTimeString()}`}
                      pinColor={
                        tourist.status === 'active' ? '#22C55E' :
                        tourist.status === 'verified' ? '#3B82F6' : '#6B7280'
                      }
                    />
                  ))}
              </MapView>
              
              {tourists.filter(t => t.lastLocation).length === 0 && (
                <View style={styles.mapEmptyState}>
                  <Globe size={48} color="#D1D5DB" />
                  <Text style={styles.mapEmptyTitle}>No Location Data</Text>
                  <Text style={styles.mapEmptySubtitle}>Tourist locations will appear here when available</Text>
                </View>
              )}
            </View>
          </View>

          {/* Recent Activity Feed */}
          <View style={styles.activitySection}>
            <View style={styles.activityHeader}>
              <Text style={styles.sectionTitle}>Recent Activity</Text>
              <TouchableOpacity style={styles.activityViewAll}>
                <Text style={styles.activityViewAllText}>View All</Text>
                <Bell size={16} color="#3B82F6" />
              </TouchableOpacity>
            </View>
            
            {recentActivity.length === 0 ? (
              <View style={styles.activityEmpty}>
                <Activity size={48} color="#D1D5DB" />
                <Text style={styles.activityEmptyTitle}>No Recent Activity</Text>
                <Text style={styles.activityEmptySubtitle}>Activity will appear here as tourists use the system</Text>
              </View>
            ) : (
              <View style={styles.activityList}>
                {recentActivity.slice(0, 6).map((activity) => (
                  <View key={activity.id} style={styles.activityItem}>
                    <View style={styles.activityItemIcon}>
                      {getActivityIcon(activity.type)}
                    </View>
                    
                    <View style={styles.activityItemContent}>
                      <View style={styles.activityItemHeader}>
                        <Text style={styles.activityItemTitle}>{activity.title}</Text>
                        {activity.priority && activity.priority !== 'low' && (
                          <View style={[
                            styles.priorityBadge,
                            activity.priority === 'critical' ? styles.priorityCritical :
                            activity.priority === 'high' ? styles.priorityHigh : styles.priorityMedium
                          ]}>
                            <Text style={[
                              styles.priorityText,
                              activity.priority === 'critical' ? styles.priorityCriticalText :
                              activity.priority === 'high' ? styles.priorityHighText : styles.priorityMediumText
                            ]}>
                              {activity.priority.toUpperCase()}
                            </Text>
                          </View>
                        )}
                      </View>
                      
                      <Text style={styles.activityItemDescription}>{activity.description}</Text>
                      
                      {activity.fieldsShared && activity.fieldsShared.length > 0 && (
                        <View style={styles.fieldsSharedContainer}>
                          <Eye size={12} color="#3B82F6" />
                          <Text style={styles.fieldsSharedText}>
                            Fields: {activity.fieldsShared.join(', ')}
                          </Text>
                        </View>
                      )}
                      
                      <Text style={styles.activityItemTimestamp}>
                        {new Date(activity.timestamp).toLocaleString()}
                        {activity.touristName && ` • ${activity.touristName}`}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Active Tourists Summary */}
          <View style={styles.touristsSection}>
            <View style={styles.touristsHeader}>
              <Text style={styles.sectionTitle}>Active Tourists</Text>
              <TouchableOpacity style={styles.touristsViewAll}>
                <FileText size={16} color="#3B82F6" />
                <Text style={styles.touristsViewAllText}>Export Report</Text>
              </TouchableOpacity>
            </View>
            
            {tourists.length === 0 ? (
              <View style={styles.touristsEmpty}>
                <Users size={48} color="#D1D5DB" />
                <Text style={styles.touristsEmptyTitle}>No Active Tourists</Text>
                <Text style={styles.touristsEmptySubtitle}>
                  Active tourists will appear here when they log into the system
                </Text>
              </View>
            ) : (
              <View style={styles.touristsList}>
                {tourists.slice(0, 8).map((tourist, index) => (
                  <View key={tourist.id} style={[
                    styles.touristItem,
                    index < Math.min(tourists.length, 8) - 1 && styles.touristItemBorder
                  ]}>
                    <View style={styles.touristItemLeft}>
                      <View style={[
                        styles.touristStatusDot,
                        tourist.status === 'active' ? styles.statusActive :
                        tourist.status === 'verified' ? styles.statusVerified : styles.statusInactive
                      ]} />
                      
                      <View style={styles.touristInfo}>
                        <Text style={styles.touristName}>{tourist.name}</Text>
                        <Text style={styles.touristEmail}>{tourist.email}</Text>
                        {tourist.lastLocation && (
                          <Text style={styles.touristLocation}>
                            {tourist.lastLocation.address || 
                             `${tourist.lastLocation.latitude.toFixed(3)}, ${tourist.lastLocation.longitude.toFixed(3)}`}
                          </Text>
                        )}
                      </View>
                    </View>

                    <View style={styles.touristItemRight}>
                      <Text style={[
                        styles.touristStatusText,
                        tourist.status === 'active' ? styles.touristStatusActiveText :
                        tourist.status === 'verified' ? styles.touristStatusVerifiedText : styles.touristStatusInactiveText
                      ]}>
                        {tourist.status.toUpperCase()}
                      </Text>
                      
                      {tourist.verificationCount !== undefined && (
                        <Text style={styles.touristVerifications}>
                          {tourist.verificationCount} verifications
                        </Text>
                      )}
                      
                      <Text style={styles.touristLastSeen}>
                        {new Date(tourist.lastSeen).toLocaleTimeString()}
                      </Text>
                    </View>
                  </View>
                ))}
                
                {tourists.length > 8 && (
                  <TouchableOpacity style={styles.viewMoreTourists}>
                    <Text style={styles.viewMoreText}>
                      View all {tourists.length} tourists
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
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
    backgroundColor: '#F8FAFC',
  },
  loadingContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  loadingTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  loadingSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },

  // Header
  header: {
    position: 'relative',
    paddingBottom: 24,
  },
  headerBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 160,
    backgroundColor: '#3B82F6',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    paddingTop: 20,
    paddingHorizontal: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  headerInfo: {
    flex: 1,
  },
  authorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  authorityText: {
    color: '#3B82F6',
    fontWeight: '700',
    fontSize: 12,
    marginLeft: 6,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: 'white',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#BFDBFE',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  lastUpdatedText: {
    color: '#BFDBFE',
    fontSize: 14,
  },

  // Content
  content: {
    padding: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },

  // Metrics Grid
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  metricCard: {
    width: '50%',
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  metricIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  blueBackground: {
    backgroundColor: '#EFF6FF',
  },
  greenBackground: {
    backgroundColor: '#F0FDF4',
  },
  purpleBackground: {
    backgroundColor: '#F5F3FF',
  },
  redBackground: {
    backgroundColor: '#FEF2F2',
  },
  metricValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1F2937',
  },
  metricLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
  },
  metricSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },

  // Performance Section
  performanceSection: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  performanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  performanceIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  performanceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  performanceStatus: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  performanceGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  performanceCard: {
    alignItems: 'center',
    flex: 1,
  },
  performanceValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  performanceLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },

  // Map Section
  mapSection: {
    marginBottom: 32,
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  mapStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mapStatsText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
  },
  mapContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    height: 280,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  mapEmptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  mapEmptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
    marginBottom: 4,
  },
  mapEmptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 20,
  },

  // Activity Section
  activitySection: {
    marginBottom: 32,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  activityViewAll: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityViewAllText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '500',
    marginRight: 6,
  },
  activityEmpty: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  activityEmptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
    marginBottom: 4,
  },
  activityEmptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  activityList: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  activityItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityItemContent: {
    flex: 1,
  },
  activityItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  activityItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  priorityCritical: {
    backgroundColor: '#FEF2F2',
  },
  priorityHigh: {
    backgroundColor: '#FEF3C7',
  },
  priorityMedium: {
    backgroundColor: '#EFF6FF',
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
  },
  priorityCriticalText: {
    color: '#991B1B',
  },
  priorityHighText: {
    color: '#92400E',
  },
  priorityMediumText: {
    color: '#1E40AF',
  },
  activityItemDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 8,
  },
  fieldsSharedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  fieldsSharedText: {
    fontSize: 12,
    color: '#1E40AF',
    marginLeft: 4,
    fontWeight: '500',
  },
  activityItemTimestamp: {
    fontSize: 12,
    color: '#9CA3AF',
  },

  // Tourists Section
  touristsSection: {
    marginBottom: 24,
  },
  touristsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  touristsViewAll: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  touristsViewAllText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  touristsEmpty: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  touristsEmptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
    marginBottom: 4,
  },
  touristsEmptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  touristsList: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  touristItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  touristItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  touristItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  touristStatusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  statusActive: {
    backgroundColor: '#22C55E',
  },
  statusVerified: {
    backgroundColor: '#3B82F6',
  },
  statusInactive: {
    backgroundColor: '#9CA3AF',
  },
  touristInfo: {
    flex: 1,
  },
  touristName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  touristEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  touristLocation: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  touristItemRight: {
    alignItems: 'flex-end',
  },
  touristStatusText: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  touristStatusActiveText: {
    color: '#059669',
  },
  touristStatusVerifiedText: {
    color: '#2563EB',
  },
  touristStatusInactiveText: {
    color: '#6B7280',
  },
  touristVerifications: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  touristLastSeen: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  viewMoreTourists: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  viewMoreText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '500',
  },
});