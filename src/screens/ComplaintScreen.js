import React, { useState, useContext, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  TextInput, 
  StyleSheet, 
  Alert,
  Image,
  ActivityIndicator,
  Platform,
  StatusBar
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import * as ImagePicker from 'expo-image-picker';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { ArrowLeft, Camera, Send, MapPin } from 'lucide-react-native';

import { AuthContext } from '../context/AuthContext';
import { db, storage } from '../../firebase';

export default function ComplaintScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [complaint, setComplaint] = useState('');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('medium');
  const [imageUri, setImageUri] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // New state for map region and loading status
  const [mapRegion, setMapRegion] = useState(null);
  const [isLocationLoading, setIsLocationLoading] = useState(true);

  // Default region (Mumbai) if location access is denied
  const defaultRegion = {
    latitude: 19.0760,
    longitude: 72.8777,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  };

  // Effect hook to get user's current location on component mount
  useEffect(() => {
    const getUserLocation = async () => {
      setIsLocationLoading(true);
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied', 
          'Location access is required to automatically set your current position. You can still select a location manually.'
        );
        setMapRegion(defaultRegion); // Fallback to default region
        setIsLocationLoading(false);
        return;
      }

      try {
        let location = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = location.coords;
        const region = {
          latitude,
          longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };
        setMapRegion(region);
        setSelectedLocation({ latitude, longitude }); // Set current location as the selected one
      } catch (error) {
        console.error("Error fetching location: ", error);
        Alert.alert("Could not fetch location", "Please select a location manually on the map.");
        setMapRegion(defaultRegion);
      } finally {
        setIsLocationLoading(false);
      }
    };

    getUserLocation();
  }, []);


  const categories = [
    { id: 'street', label: 'Street Maintenance', icon: '🛣️' },
    { id: 'sanitation', label: 'Sanitation', icon: '🗑️' },
    { id: 'lighting', label: 'Street Lighting', icon: '💡' },
    { id: 'water', label: 'Water Supply', icon: '💧' },
    { id: 'other', label: 'Other', icon: '📋' }
  ];

  const severityLevels = [
    { id: 'low', label: 'Low', color: '#10B981', bgColor: '#ECFDF5', borderColor: '#A7F3D0' },
    { id: 'medium', label: 'Medium', color: '#F59E0B', bgColor: '#FFFBEB', borderColor: '#FDE68A' },
    { id: 'high', label: 'High', color: '#EF4444', bgColor: '#FEF2F2', borderColor: '#FECACA' }
  ];

  const selectImage = () => {
    Alert.alert(
      "Add a Photo",
      "Choose an option",
      [
        { text: "Take Photo", onPress: takePhoto },
        { text: "Choose from Library", onPress: pickImageFromLibrary },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "You need to allow access to your camera to take a photo.");
      return;
    }

    const pickerResult = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!pickerResult.canceled) {
      setImageUri(pickerResult.assets[0].uri);
    }
  };
  
  const pickImageFromLibrary = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "You need to allow access to your photos to upload an image.");
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!pickerResult.canceled) {
      setImageUri(pickerResult.assets[0].uri);
    }
  };

  const uploadImageAsync = async (uri) => {
    const response = await fetch(uri);
    const blob = await response.blob();
    
    const fileName = `complaints/${uuidv4()}.jpg`;
    const storageRef = ref(storage, fileName);

    await uploadBytes(storageRef, blob);
    
    return await getDownloadURL(storageRef);
  };

  const handleSubmit = async () => {
    // Updated validation to make image and location mandatory
    if (!category || !complaint.trim() || !imageUri || !selectedLocation) {
      Alert.alert('Missing Information', 'Please fill all required fields: category, description, location, and photo.');
      return;
    }

    if (!user) {
      Alert.alert('Not Logged In', 'You must be logged in to submit a complaint.');
      return;
    }
    
    setIsSubmitting(true);

    try {
      // Image upload is no longer conditional
      const imageUrl = await uploadImageAsync(imageUri);

      const complaintData = {
        userId: user.uid,
        userName: user.name || user.displayName || user.email,
        category,
        severity,
        description: complaint,
        location: selectedLocation,
        imageUrl: imageUrl,
        status: 'pending',
        createdAt: serverTimestamp(),
        joinCount: 1,
        joinedUsers: [user.uid],
      };

      await addDoc(collection(db, 'complaints'), complaintData);
      
      Alert.alert('Success', 'Complaint submitted successfully!');
      navigation.goBack();

    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
      console.error("Error submitting complaint: ", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getLocationStatusText = () => {
    if (isLocationLoading) return 'Fetching your location...';
    if (selectedLocation) return 'Location selected';
    return 'Tap on map to select location';
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#DC2626" />
      
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Report Issue</Text>
            <Text style={styles.headerSubtitle}>Help improve your community</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Issue Category</Text>
            <Text style={styles.requiredIndicator}>*</Text>
          </View>
          <View style={styles.categoriesGrid}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setCategory(cat.id)}
                style={[
                  styles.categoryCard,
                  category === cat.id && styles.categoryCardSelected
                ]}
              >
                <View style={[
                  styles.categoryIconContainer,
                  category === cat.id && styles.categoryIconContainerSelected
                ]}>
                  <Text style={styles.categoryIcon}>{cat.icon}</Text>
                </View>
                <Text style={[
                  styles.categoryLabel,
                  category === cat.id && styles.categoryLabelSelected
                ]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Priority Level</Text>
          <View style={styles.severityContainer}>
            {severityLevels.map((level) => (
              <TouchableOpacity
                key={level.id}
                onPress={() => setSeverity(level.id)}
                style={[
                  styles.severityButton,
                  { 
                    backgroundColor: severity === level.id ? level.color : level.bgColor,
                    borderColor: severity === level.id ? level.color : level.borderColor,
                  }
                ]}
              >
                <View style={styles.severityContent}>
                  <View style={[
                    styles.severityDot,
                    { backgroundColor: severity === level.id ? 'white' : level.color }
                  ]} />
                  <Text style={[
                    styles.severityText,
                    { color: severity === level.id ? 'white' : level.color }
                  ]}>
                    {level.label}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.requiredIndicator}>*</Text>
          </View>
          <View style={styles.textAreaContainer}>
            <TextInput
              value={complaint}
              onChangeText={setComplaint}
              placeholder="Describe the issue in detail. Include any relevant information that would help resolve this problem..."
              multiline
              numberOfLines={5}
              style={styles.textArea}
              textAlignVertical="top"
              placeholderTextColor="#9CA3AF"
            />
            <Text style={styles.characterCount}>{complaint.length}/500</Text>
          </View>
        </View>

        {/* Location now marked as required */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Location</Text>
            <Text style={styles.requiredIndicator}>*</Text>
          </View>
          <View style={styles.mapContainer}>
            {mapRegion ? (
              <MapView
                style={styles.map}
                region={mapRegion} // Use region to allow map to move to user's location
                onRegionChangeComplete={setMapRegion} // Update region on user interaction
                onPress={(e) => setSelectedLocation(e.nativeEvent.coordinate)}
              >
                {selectedLocation && (
                  <Marker coordinate={selectedLocation} />
                )}
              </MapView>
            ) : (
              <View style={styles.mapLoadingContainer}>
                 <ActivityIndicator size="large" color="#DC2626" />
                 <Text style={styles.mapLoadingText}>Fetching Map...</Text>
              </View>
            )}
            
            {isLocationLoading && (
              <View style={styles.mapOverlay}>
                 <ActivityIndicator size="large" color="#DC2626" />
              </View>
            )}

            <View style={styles.locationOverlay}>
              <View style={styles.locationIndicator}>
                <MapPin size={16} color="#DC2626" />
                <Text style={styles.locationText}>
                  {getLocationStatusText()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Photo Upload now marked as required */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Add Photo</Text>
            <Text style={styles.requiredIndicator}>*</Text>
          </View>
          <TouchableOpacity style={styles.photoUpload} onPress={selectImage}>
            {imageUri ? (
              <View style={styles.imagePreviewContainer}>
                <Image source={{ uri: imageUri }} style={styles.previewImage} />
                <View style={styles.imageOverlay}>
                  <Text style={styles.changePhotoText}>Tap to change photo</Text>
                </View>
              </View>
            ) : (
              <View style={styles.uploadPrompt}>
                <View style={styles.cameraIconContainer}>
                  <Camera size={32} color="#DC2626" />
                </View>
                <Text style={styles.photoUploadText}>Add a photo</Text>
                <Text style={styles.photoUploadSubtext}>
                  Visual evidence helps resolve issues faster
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          onPress={handleSubmit}
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          disabled={isSubmitting}
        >
          <View style={styles.submitButtonContent}>
            {isSubmitting ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Send size={20} color="white" />
            )}
            <Text style={styles.submitButtonText}>
              {isSubmitting ? 'Submitting...' : 'Submit Report'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFBFC',
  },
  headerContainer: {
    backgroundColor: '#DC2626',
    paddingTop: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight + 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '400',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  requiredIndicator: {
    fontSize: 18,
    color: '#DC2626',
    marginLeft: 4,
    fontWeight: '600',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  categoryCardSelected: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
    transform: [{ scale: 1.02 }],
  },
  categoryIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  categoryIconContainerSelected: {
    backgroundColor: '#DC2626',
  },
  categoryIcon: {
    fontSize: 28,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  categoryLabelSelected: {
    color: '#DC2626',
    fontWeight: '700',
  },
  severityContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  severityButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  severityContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  severityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  severityText: {
    fontSize: 16,
    fontWeight: '600',
  },
  textAreaContainer: {
    position: 'relative',
  },
  textArea: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    fontSize: 16,
    borderWidth: 2,
    borderColor: '#F1F5F9',
    minHeight: 140,
    textAlignVertical: 'top',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    lineHeight: 24,
  },
  characterCount: {
    position: 'absolute',
    bottom: 12,
    right: 16,
    fontSize: 12,
    color: '#9CA3AF',
    backgroundColor: 'white',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  mapContainer: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  map: {
    height: 220,
  },
  locationOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
  },
  locationIndicator: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  locationText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
    flex: 1,
  },
  photoUpload: {
    backgroundColor: 'white',
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    minHeight: 180,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  uploadPrompt: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  photoUploadText: {
    fontSize: 18,
    color: '#374151',
    fontWeight: '600',
    marginBottom: 8,
  },
  photoUploadSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  imagePreviewContainer: {
    position: 'relative',
    width: '100%',
    height: 180,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhotoText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomSpacer: {
    height: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  submitButton: {
    backgroundColor: '#DC2626',
    borderRadius: 16,
    paddingVertical: 18,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  submitButtonDisabled: {
    opacity: 0.6,
    shadowOpacity: 0.1,
    elevation: 2,
  },
  submitButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});