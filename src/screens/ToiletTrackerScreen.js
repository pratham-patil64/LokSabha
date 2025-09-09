import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Alert, // 1. IMPORT ALERT
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import { 
  ArrowLeft, 
  MapPin, 
  Navigation, 
  Star, 
  Clock,
  Users,
  Droplets
} from "lucide-react-native";

// Haversine formula to calculate distance in km
const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
};

export default function ToiletTrackerScreen({ navigation }) {
  const [toilets, setToilets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'map'

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Location permission is required to find nearby facilities.");
        setLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      setUserLocation({ latitude, longitude });

      // 2. INCREASED SEARCH AREA
      const searchRadius = 0.05; // Increased from 0.01 to 0.05
      const query = `
        [out:json];
        node
          ["amenity"="toilets"]
          (${latitude - searchRadius},${longitude - searchRadius},${latitude + searchRadius},${longitude + searchRadius});
        out;
      `;

      try {
        const response = await fetch(
          "https://overpass-api.de/api/interpreter",
          { method: "POST", body: query }
        );
        const data = await response.json();
        let osmToilets = data.elements.map((el, index) => {
          const dist = getDistance(
            latitude,
            longitude,
            el.lat,
            el.lon
          );
          return {
            id: el.id || index,
            name: el.tags?.name || "Public Toilet",
            coords: { latitude: el.lat, longitude: el.lon },
            type: el.tags?.fee === 'yes' ? "Paid" : "Free",
            cleanliness: Math.random() > 0.5 ? "Good" : "Fair",
            rating: (3.5 + Math.random() * 1.5).toFixed(1),
            openNow: Math.random() > 0.3,
            distance: dist,
          };
        });
        // Sort by distance (nearest first)
        osmToilets.sort((a, b) => a.distance - b.distance);
        setToilets(osmToilets);
      } catch (err) {
        console.error("Error fetching toilets:", err);
        // 3. ADDED USER-FACING ERROR ALERT
        Alert.alert("Error", "Could not fetch nearby facilities. Please check your internet connection and try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const openInGoogleMaps = (toilet) => {
    const { latitude, longitude } = toilet.coords;
    // Using a more universal URL format
    const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    Linking.openURL(url).catch((err) =>
      Alert.alert("Error", "Could not open map application.")
    );
  };

  const getCleanlinessColor = (cleanliness) => {
    switch (cleanliness) {
      case 'Good': return '#10B981';
      case 'Fair': return '#F59E0B';
      default: return '#EF4444';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={styles.loadingText}>Finding nearby facilities...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.iconButton}
          >
            <ArrowLeft size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Toilet Tracker</Text>
            <Text style={styles.headerSubtitle}>
              Find clean facilities nearby
            </Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <MapPin size={20} color="white" />
            <Text style={styles.statValue}>{toilets.length}</Text>
            <Text style={styles.statLabel}>Found</Text>
          </View>
          <View style={styles.statCard}>
            <Droplets size={20} color="white" />
            <Text style={styles.statValue}>{toilets.filter(t => t.cleanliness === 'Good').length}</Text>
            <Text style={styles.statLabel}>Clean</Text>
          </View>
          <View style={styles.statCard}>
            <Users size={20} color="white" />
            <Text style={styles.statValue}>{toilets.filter(t => t.type === 'Free').length}</Text>
            <Text style={styles.statLabel}>Free</Text>
          </View>
        </View>

        {/* View Toggle */}
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[styles.toggleButton, viewMode === 'list' && styles.toggleActive]}
            onPress={() => setViewMode('list')}
          >
            <Text style={[styles.toggleText, viewMode === 'list' && styles.toggleTextActive]}>
              List View
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, viewMode === 'map' && styles.toggleActive]}
            onPress={() => setViewMode('map')}
          >
            <Text style={[styles.toggleText, viewMode === 'map' && styles.toggleTextActive]}>
              Map View
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      {viewMode === 'map' ? (
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            initialRegion={{
              latitude: userLocation?.latitude || 19.0760, // Fallback to Mumbai
              longitude: userLocation?.longitude || 72.8777, // Fallback to Mumbai
              latitudeDelta: 0.1, // Adjusted delta for wider view
              longitudeDelta: 0.1,
            }}
            showsUserLocation={true}
          >
            {toilets.map((toilet) => (
              <Marker
                key={toilet.id}
                coordinate={toilet.coords}
                title={toilet.name}
                description={`${toilet.type} • ${toilet.cleanliness} • ${toilet.distance.toFixed(2)}km`}
              />
            ))}
          </MapView>
        </View>
      ) : (
        <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Nearby Facilities</Text>
            {/* 4. ADDED EMPTY STATE MESSAGE */}
            {toilets.length === 0 ? (
              <Text style={styles.emptyListText}>No nearby toilets were found. Try moving to a different area.</Text>
            ) : (
              <View style={styles.toiletsGrid}>
                {toilets.map((toilet) => (
                  <View key={toilet.id} style={styles.toiletCard}>
                    <View style={styles.toiletCardHeader}>
                      <View style={styles.toiletInfo}>
                        <Text style={styles.toiletName} numberOfLines={1}>
                          {toilet.name}
                        </Text>
                        <View style={styles.toiletMeta}>
                          <View style={styles.ratingContainer}>
                            <Star size={12} color="#F59E0B" fill="#F59E0B" />
                            <Text style={styles.rating}>{toilet.rating}</Text>
                          </View>
                          <Text style={styles.distance}>
                            {toilet.distance.toFixed(2)} km
                          </Text>
                        </View>
                      </View>
                      <View style={styles.statusIndicators}>
                        <View 
                          style={[
                            styles.statusBadge, 
                            { backgroundColor: getCleanlinessColor(toilet.cleanliness) }
                          ]}
                        >
                          <Text style={styles.statusText}>{toilet.cleanliness}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.toiletDetails}>
                      <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>Type</Text>
                        <Text style={[
                          styles.detailValue,
                          toilet.type === 'Free' ? styles.freeType : styles.paidType
                        ]}>
                          {toilet.type}
                        </Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Clock size={12} color="#6B7280" />
                        <Text style={[
                          styles.detailValue,
                          toilet.openNow ? styles.openNow : styles.closed
                        ]}>
                          {toilet.openNow ? 'Open' : 'Closed'}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.navigateButton}
                      onPress={() => openInGoogleMaps(toilet)}
                    >
                      <Navigation size={16} color="white" />
                      <Text style={styles.navigateButtonText}>Get Directions</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </View>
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
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    backgroundColor: '#10B981',
    paddingHorizontal: 24,
    paddingVertical: 32,
    paddingTop: 48,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  iconButton: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  toggleActive: {
    backgroundColor: 'white',
  },
  toggleText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  toggleTextActive: {
    color: '#10B981',
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  listContainer: {
    flex: 1,
  },
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  emptyListText: {
    textAlign: 'center',
    color: '#6B7280',
    marginTop: 16,
    fontSize: 16,
  },
  toiletsGrid: {
    gap: 16,
  },
  toiletCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  toiletCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  toiletInfo: {
    flex: 1,
  },
  toiletName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  toiletMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rating: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  distance: {
    fontSize: 12,
    color: '#6B7280',
  },
  statusIndicators: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
  toiletDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  freeType: {
    color: '#10B981',
  },
  paidType: {
    color: '#F59E0B',
  },
  openNow: {
    color: '#10B981',
  },
  closed: {
    color: '#EF4444',
  },
  navigateButton: {
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  navigateButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});
