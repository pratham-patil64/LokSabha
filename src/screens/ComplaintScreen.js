import React, { useState, useContext } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  TextInput, 
  StyleSheet, 
  Alert,
  Image,
  ActivityIndicator
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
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

  const categories = [
    { id: 'street', label: 'Street Maintenance', icon: '🛣️' },
    { id: 'sanitation', label: 'Sanitation', icon: '🗑️' },
    { id: 'lighting', label: 'Street Lighting', icon: '💡' },
    { id: 'water', label: 'Water Supply', icon: '💧' },
    { id: 'other', label: 'Other', icon: '📝' }
  ];

  const severityLevels = [
    { id: 'low', label: 'Low', color: '#10B981', bgColor: '#D1FAE5' },
    { id: 'medium', label: 'Medium', color: '#F59E0B', bgColor: '#FEF3C7' },
    { id: 'high', label: 'High', color: '#EF4444', bgColor: '#FEE2E2' }
  ];

  // ** NEW FUNCTION: Show alert to choose between camera and library **
  const selectImage = () => {
    Alert.alert(
      "Add a Photo",
      "Choose an option",
      [
        { text: "Take Photo...", onPress: takePhoto },
        { text: "Choose from Library...", onPress: pickImageFromLibrary },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  // ** NEW FUNCTION: For taking a photo with the camera **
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
  
  // ** UPDATED FUNCTION: For picking an image from the library **
  const pickImageFromLibrary = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "You need to allow access to your photos to upload an image.");
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      // ** DEPRECATION FIX: Use MediaType instead of MediaTypeOptions **
      mediaTypes: ImagePicker.MediaType.Images,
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
    if (!category || !complaint.trim()) {
      Alert.alert('Missing Information', 'Please select a category and add a description.');
      return;
    }

    if (!user) {
      Alert.alert('Not Logged In', 'You must be logged in to submit a complaint.');
      return;
    }
    
    setIsSubmitting(true);

    try {
      let imageUrl = '';
      if (imageUri) {
        imageUrl = await uploadImageAsync(imageUri);
      }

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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Report an Issue</Text>
            <Text style={styles.headerSubtitle}>Help us keep the city clean</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Category Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Issue Category *</Text>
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
                <Text style={styles.categoryIcon}>{cat.icon}</Text>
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

        {/* Severity Level */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Severity Level</Text>
          <View style={styles.severityContainer}>
            {severityLevels.map((level) => (
              <TouchableOpacity
                key={level.id}
                onPress={() => setSeverity(level.id)}
                style={[
                  styles.severityButton,
                  { 
                    backgroundColor: severity === level.id ? level.color : level.bgColor,
                  }
                ]}
              >
                <Text style={[
                  styles.severityText,
                  { color: severity === level.id ? 'white' : level.color }
                ]}>
                  {level.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description *</Text>
          <TextInput
            value={complaint}
            onChangeText={setComplaint}
            placeholder="Describe the issue in detail..."
            multiline
            numberOfLines={4}
            style={styles.textArea}
            textAlignVertical="top"
          />
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          <View style={styles.mapContainer}>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: 19.0760, // Mumbai Latitude
                longitude: 72.8777, // Mumbai Longitude
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              onPress={(e) => setSelectedLocation(e.nativeEvent.coordinate)}
            >
              {selectedLocation && (
                <Marker coordinate={selectedLocation} />
              )}
            </MapView>
            <View style={styles.locationOverlay}>
              <MapPin size={16} color="#6B7280" />
              <Text style={styles.locationText}>
                {selectedLocation ? 'Location selected' : 'Tap to select location'}
              </Text>
            </View>
          </View>
        </View>

        {/* Photo Upload */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Add a Photo</Text>
          {/* ** UPDATE: Call the new selectImage function on press ** */}
          <TouchableOpacity style={styles.photoUpload} onPress={selectImage}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            ) : (
              <>
                <Camera size={48} color="#9CA3AF" />
                <Text style={styles.photoUploadText}>Tap to add a photo</Text>
                <Text style={styles.photoUploadSubtext}>Choose from library or use camera</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          onPress={handleSubmit}
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Send size={20} color="white" />
          )}
          <Text style={styles.submitButtonText}>
            {isSubmitting ? 'Submitting...' : 'Submit Complaint'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 24,
    paddingVertical: 32,
    paddingTop: 48,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  categoryCardSelected: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  categoryIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
  categoryLabelSelected: {
    color: '#EF4444',
  },
  severityContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  severityButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  severityText: {
    fontSize: 16,
    fontWeight: '500',
  },
  textArea: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minHeight: 120,
    textAlignVertical: 'top'
  },
  mapContainer: {
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'white',
  },
  map: {
    height: 200,
  },
  locationOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  locationText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  photoUpload: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 150,
  },
  photoUploadText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
    marginTop: 8,
  },
  photoUploadSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: 10,
    resizeMode: 'cover',
  },
  footer: {
    padding: 24,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  submitButton: {
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});