import React, { useState, useContext } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  TextInput, 
  StyleSheet, 
  Alert,
  Image,
  ActivityIndicator,
  ScrollView,
  Modal,
  SafeAreaView
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import * as ImagePicker from 'expo-image-picker';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { 
  ArrowLeft, 
  Image as ImageIcon,
  MapPin,
  X,
  BarChart3
} from 'lucide-react-native';

import { AuthContext } from '../context/AuthContext';
import { db, storage } from '../../firebase';

export default function CreatePostScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [postText, setPostText] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [isPosting, setIsPosting] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [locationName, setLocationName] = useState('');
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);

  const selectImage = () => {
    Alert.alert( "Add Media", "Choose an option",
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
      Alert.alert("Permission Required", "Camera access is needed.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setShowPoll(false);
    }
  };

  const pickImageFromLibrary = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "Photo library access is needed.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaType.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setShowPoll(false);
    }
  };

  const uploadImageAsync = async (uri) => {
    const response = await fetch(uri);
    const blob = await response.blob();
    const fileName = `posts/${uuidv4()}.jpg`;
    const storageRef = ref(storage, fileName);
    await uploadBytes(storageRef, blob);
    return await getDownloadURL(storageRef);
  };

  const addPollOption = () => {
    if (pollOptions.length < 4) setPollOptions([...pollOptions, '']);
  };
  const removePollOption = (index) => {
    if (pollOptions.length > 2) setPollOptions(pollOptions.filter((_, i) => i !== index));
  };
  const updatePollOption = (index, text) => {
    const newOptions = [...pollOptions];
    newOptions[index] = text;
    setPollOptions(newOptions);
  };

  const handlePost = async () => {
    if (!postText.trim() && !imageUri && !showPoll) {
      Alert.alert('Empty Post', 'Please write something, add an image, or create a poll.');
      return;
    }
    if (!user) {
      Alert.alert('Not Logged In', 'You must be logged in to post.');
      return;
    }
    
    setIsPosting(true);
    try {
      let imageUrl = '';
      if (imageUri) {
        imageUrl = await uploadImageAsync(imageUri);
      }

      const postData = {
        userId: user.uid,
        userName: user.name || user.displayName || user.email,
        text: postText,
        imageUrl: imageUrl,
        locationCoords: selectedLocation, 
        locationName: locationName,
        createdAt: serverTimestamp(),
        likes: [],
        commentCount: 0,
        poll: showPoll && pollOptions.filter(opt => opt.trim()).length >= 2 
          ? {
              options: pollOptions.filter(opt => opt.trim()).reduce((acc, option) => ({ ...acc, [option.trim()]: 0 }), {}),
              voters: []
            }
          : null,
      };

      await addDoc(collection(db, 'community_posts'), postData);
      navigation.goBack();
    } catch (error) {
       console.error("Error posting: ", error);
       Alert.alert("Error", "Could not submit post.");
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Post</Text>
        <TouchableOpacity 
          onPress={handlePost}
          style={[styles.postButton, (isPosting || (!postText.trim() && !imageUri && !showPoll)) && styles.postButtonDisabled]}
          disabled={isPosting || (!postText.trim() && !imageUri && !showPoll)}
        >
          {isPosting ? <ActivityIndicator size="small" color="white"/> : <Text style={styles.postButtonText}>Post</Text>}
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.content}>
        <View style={styles.inputContainer}>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() || 'U'}</Text>
            </View>
            <TextInput
                style={styles.textInput}
                placeholder="What's on your mind?"
                placeholderTextColor="#9CA3AF"
                value={postText}
                onChangeText={setPostText}
                multiline
            />
        </View>
        {imageUri && (
          <View style={styles.imageContainer}>
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
            <TouchableOpacity 
              style={styles.removeImageButton}
              onPress={() => setImageUri(null)}
            >
              <X size={18} color="white" />
            </TouchableOpacity>
          </View>
        )}
        {locationName && (
          <View style={styles.locationTag}>
            <MapPin size={14} color="#EF4444" />
            <Text style={styles.locationText}>{locationName}</Text>
            <TouchableOpacity onPress={() => { setSelectedLocation(null); setLocationName(''); }}>
              <X size={16} color="#6B7280" />
            </TouchableOpacity>
          </View>
        )}
        {showPoll && (
          <View style={styles.pollContainer}>
            <View style={styles.pollHeader}>
              <Text style={styles.pollTitle}>Create a Poll</Text>
              <TouchableOpacity onPress={() => setShowPoll(false)}>
                <X size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {pollOptions.map((option, index) => (
              <View key={index} style={styles.pollOptionRow}>
                <TextInput
                  style={styles.pollInput}
                  placeholder={`Choice ${index + 1}`}
                  value={option}
                  onChangeText={text => updatePollOption(index, text)}
                />
                {pollOptions.length > 2 && (
                  <TouchableOpacity onPress={() => removePollOption(index)}>
                    <X size={18} color="#EF4444" />
                  </TouchableOpacity>
                )}
              </View>
            ))}
            {pollOptions.length < 4 && (
              <TouchableOpacity onPress={addPollOption} style={styles.addChoiceButton}>
                <Text style={styles.addChoiceText}>+ Add choice</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
      <View style={styles.toolbar}>
        <TouchableOpacity style={styles.toolButton} onPress={selectImage}>
          <ImageIcon size={24} color="#10B981" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.toolButton} onPress={() => setShowLocationPicker(true)}>
          <MapPin size={24} color="#EF4444" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.toolButton} onPress={() => { setShowPoll(!showPoll); setImageUri(null); }}>
          <BarChart3 size={24} color="#3B82F6" />
        </TouchableOpacity>
      </View>
      <Modal visible={showLocationPicker} animationType="slide" onRequestClose={() => setShowLocationPicker(false)}>
        <SafeAreaView style={{flex: 1}}>
          <View style={styles.locationHeader}>
            <TouchableOpacity onPress={() => setShowLocationPicker(false)}>
              <ArrowLeft size={24} color="#1F2937" />
            </TouchableOpacity>
            <Text style={styles.locationHeaderTitle}>Add Location</Text>
            <TouchableOpacity onPress={() => { setLocationName(selectedLocation ? 'Location Added' : ''); setShowLocationPicker(false); }}>
              <Text style={styles.locationHeaderDone}>Done</Text>
            </TouchableOpacity>
          </View>
          <MapView style={{flex: 1}} initialRegion={{ latitude: 19.0760, longitude: 72.8777, latitudeDelta: 0.1, longitudeDelta: 0.1 }} onPress={(e) => setSelectedLocation(e.nativeEvent.coordinate)}>
            {selectedLocation && <Marker coordinate={selectedLocation} />}
          </MapView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  postButton: { backgroundColor: '#10B981', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20 },
  postButtonDisabled: { backgroundColor: '#A7F3D0' },
  postButtonText: { color: 'white', fontWeight: '600' },
  content: { flex: 1, padding: 16 },
  inputContainer: { flexDirection: 'row' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  textInput: { flex: 1, fontSize: 18, minHeight: 100, textAlignVertical: 'top' },
  imageContainer: { marginTop: 16, position: 'relative' },
  imagePreview: { width: '100%', height: 200, borderRadius: 12 },
  removeImageButton: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 15, padding: 4 },
  locationTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, alignSelf: 'flex-start', marginTop: 16, gap: 6 },
  locationText: { color: '#DC2626', fontWeight: '500' },
  toolbar: { flexDirection: 'row', padding: 16, borderTopWidth: 1, borderTopColor: '#F3F4F6', gap: 24, backgroundColor: 'white' },
  toolButton: {},
  locationHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', backgroundColor: 'white' },
  locationHeaderTitle: { fontSize: 18, fontWeight: '600' },
  locationHeaderDone: { fontSize: 16, color: '#10B981', fontWeight: '600' },
  pollContainer: { marginTop: 16, padding: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12 },
  pollHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  pollTitle: { fontWeight: '600', color: '#1F2937' },
  pollOptionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  pollInput: { flex: 1, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8 },
  addChoiceButton: { alignSelf: 'flex-start', marginTop: 4 },
  addChoiceText: { color: '#10B981', fontWeight: '500' },
});