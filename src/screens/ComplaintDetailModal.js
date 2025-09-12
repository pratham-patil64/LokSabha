import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from 'react-native';
import MapView, { Marker } from 'react-native-maps'; 
import { X } from 'lucide-react-native';

export default function ComplaintDetailModal({ route, navigation }) {
  const { complaint } = route.params;

  const hasLocation = complaint.location && complaint.location.latitude && complaint.location.longitude;

  return (
    <View style={styles.container}>
      {/* Close button to dismiss the modal */}
      <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
        <X size={28} color="#1F2937" />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Complaint Image */}
        {complaint.imageUrl && (
          <Image source={{ uri: complaint.imageUrl }} style={styles.image} />
        )}

        {/* Complaint Title/Description */}
        <View style={styles.content}>
          <Text style={styles.title}>Complaint Details</Text>
          <Text style={styles.description}>{complaint.description}</Text>
        </View>

        {/* Map View Section */}
        <View style={styles.mapSection}>
          <Text style={styles.title}>Location</Text>
          
          {hasLocation ? (
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: complaint.location.latitude,
                longitude: complaint.location.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
            >
              <Marker
                coordinate={{
                  latitude: complaint.location.latitude,
                  longitude: complaint.location.longitude,
                }}
                title="Complaint Location"
              />
            </MapView>
          ) : (
            <Text style={styles.errorText}>Location data is not available.</Text>
          )}

        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  scrollContainer: {
    paddingBottom: 40,
  },
  image: {
    width: '100%',
    height: 300,
    backgroundColor: '#E5E7EB',
  },
  content: {
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  mapSection: {
    paddingHorizontal: 24,
  },
  map: {
    width: '100%',
    height: 250,
    borderRadius: 16,
    marginTop: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 20,
    height: 250,
    lineHeight: 250, // Vertically center text in the space
  },
});