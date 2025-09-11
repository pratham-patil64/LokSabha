import React, { useState, useContext, useEffect } from 'react';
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
  SafeAreaView,
  FlatList,
  Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MapView, { Marker } from 'react-native-maps';
import { addDoc, collection, serverTimestamp, query, where, onSnapshot } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import * as ImagePicker from 'expo-image-picker';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { 
  ArrowLeft, 
  Image as ImageIcon,
  MapPin,
  X,
  BarChart3,
  ClipboardList,
  Plus,
  Check,
  Camera,
  FileImage,
  Zap
} from 'lucide-react-native';

import { AuthContext } from '../context/AuthContext';
import { db, storage } from '../../firebase';

const { width } = Dimensions.get('window');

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

  // New state for complaint linking
  const [userComplaints, setUserComplaints] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [complaintModalVisible, setComplaintModalVisible] = useState(false);

  // Fetch user's active complaints
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'complaints'),
      where('userId', '==', user.uid),
      where('status', '==', 'pending')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const complaints = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUserComplaints(complaints);
    });
    return () => unsubscribe();
  }, [user]);

  const selectImage = () => {
    Alert.alert( 
      "Add Media", 
      "Choose how you'd like to add an image",
      [
        { 
          text: "Take Photo", 
          onPress: takePhoto,
          style: "default"
        },
        { 
          text: "Choose from Library", 
          onPress: pickImageFromLibrary,
          style: "default"
        },
        { 
          text: "Cancel", 
          style: "cancel" 
        }
      ]
    );
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "Camera access is needed to take photos.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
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
      quality: 0.8,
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

  const handleSelectComplaint = (complaint) => {
    setSelectedComplaint(complaint);
    setPostText(complaint.description);
    setComplaintModalVisible(false);
  };

  const handlePost = async () => {
    if (!postText.trim() && !imageUri && !showPoll) {
      Alert.alert('Empty Post', 'Please write something, add an image, or create a poll.');
      return;
    }
    if (!user) {
      Alert.alert('Authentication Required', 'You must be logged in to create a post.');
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
        linkedComplaintId: selectedComplaint ? selectedComplaint.id : null,
        linkedComplaintData: selectedComplaint ? {
            category: selectedComplaint.category,
            description: selectedComplaint.description,
            imageUrl: selectedComplaint.imageUrl || null,
            location: selectedComplaint.location || null
        } : null,
        complaintSupporters: [],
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
       Alert.alert("Error", "Could not submit post. Please try again.");
    } finally {
      setIsPosting(false);
    }
  };

  const ComplaintModal = () => (
    <Modal visible={complaintModalVisible} animationType="slide" onRequestClose={() => setComplaintModalVisible(false)}>
      <SafeAreaView style={{flex: 1, backgroundColor: '#F8FAFC'}}>
        <LinearGradient
          colors={['#F59E0B', '#D97706']}
          style={styles.modalHeader}
        >
          <TouchableOpacity 
            onPress={() => setComplaintModalVisible(false)}
            style={styles.modalCloseButton}
          >
            <X size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.modalHeaderTitle}>Link a Complaint</Text>
          <View style={{width: 40}}/>
        </LinearGradient>
        <FlatList
          data={userComplaints}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.complaintsListContainer}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.complaintItem} 
              onPress={() => handleSelectComplaint(item)}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={['#FFFBEB', '#FEF3C7']}
                style={styles.complaintItemGradient}
              >
                <View style={styles.complaintItemHeader}>
                  <ClipboardList size={16} color="#D97706" />
                  <Text style={styles.complaintItemCategory}>
                    {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                  </Text>
                </View>
                <Text style={styles.complaintItemDesc} numberOfLines={2}>
                  {item.description}
                </Text>
                <View style={styles.complaintItemFooter}>
                  <Text style={styles.complaintItemStatus}>Active</Text>
                  <Zap size={12} color="#F59E0B" />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyComplaintsContainer}>
              <ClipboardList size={48} color="#CBD5E1" />
              <Text style={styles.emptyComplaintsTitle}>No Active Complaints</Text>
              <Text style={styles.emptyComplaintsText}>
                You don't have any pending complaints to link to your post.
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#10B981', '#059669']}
        style={styles.header}
      >
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.headerBackButton}
        >
          <ArrowLeft size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Post</Text>
        <TouchableOpacity 
          onPress={handlePost}
          style={[
            styles.postButton, 
            (isPosting || (!postText.trim() && !imageUri && !showPoll)) && styles.postButtonDisabled
          ]}
          disabled={isPosting || (!postText.trim() && !imageUri && !showPoll)}
        >
          <LinearGradient
            colors={
              isPosting || (!postText.trim() && !imageUri && !showPoll) 
                ? ['#A7F3D0', '#A7F3D0'] 
                : ['#ffffff', '#f0f9ff']
            }
            style={styles.postButtonGradient}
          >
            {isPosting ? (
              <ActivityIndicator size="small" color="#10B981"/>
            ) : (
              <Text style={[
                styles.postButtonText,
                (isPosting || (!postText.trim() && !imageUri && !showPoll)) && styles.postButtonTextDisabled
              ]}>
                Share
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Input Section */}
        <View style={styles.inputSection}>
          <View style={styles.userInputContainer}>
            <LinearGradient
              colors={['#10B981', '#059669']}
              style={styles.userAvatar}
            >
              <Text style={styles.avatarText}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </LinearGradient>
            <TextInput
              style={styles.textInput}
              placeholder="What's on your mind?"
              placeholderTextColor="#9CA3AF"
              value={postText}
              onChangeText={setPostText}
              multiline
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Image Preview */}
        {imageUri && (
          <View style={styles.imagePreviewSection}>
            <View style={styles.imageContainer}>
              <Image source={{ uri: imageUri }} style={styles.imagePreview} />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.3)']}
                style={styles.imageOverlay}
              />
              <TouchableOpacity 
                style={styles.removeImageButton}
                onPress={() => setImageUri(null)}
              >
                <LinearGradient
                  colors={['rgba(0,0,0,0.7)', 'rgba(0,0,0,0.5)']}
                  style={styles.removeButtonGradient}
                >
                  <X size={18} color="white" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        )}
        
        {/* Tags Section */}
        {(locationName || selectedComplaint) && (
          <View style={styles.tagsSection}>
            <Text style={styles.tagsSectionTitle}>Attached to your post:</Text>
            <View style={styles.tagsContainer}>
              {locationName && (
                <LinearGradient
                  colors={['#FEF2F2', '#FECACA']}
                  style={styles.locationTag}
                >
                  <MapPin size={14} color="#DC2626" />
                  <Text style={styles.locationText}>{locationName}</Text>
                  <TouchableOpacity 
                    onPress={() => { 
                      setSelectedLocation(null); 
                      setLocationName(''); 
                    }}
                    style={styles.tagRemoveButton}
                  >
                    <X size={14} color="#DC2626" />
                  </TouchableOpacity>
                </LinearGradient>
              )}
              {selectedComplaint && (
                <LinearGradient
                  colors={['#FFFBEB', '#FEF3C7']}
                  style={styles.complaintTag}
                >
                  <ClipboardList size={14} color="#D97706" />
                  <Text style={styles.complaintText}>Complaint Linked</Text>
                  <TouchableOpacity 
                    onPress={() => setSelectedComplaint(null)}
                    style={styles.tagRemoveButton}
                  >
                    <X size={14} color="#D97706" />
                  </TouchableOpacity>
                </LinearGradient>
              )}
            </View>
          </View>
        )}

        {/* Poll Section */}
        {showPoll && (
          <View style={styles.pollSection}>
            <LinearGradient
              colors={['#EBF8FF', '#DBEAFE']}
              style={styles.pollContainer}
            >
              <View style={styles.pollHeader}>
                <View style={styles.pollHeaderLeft}>
                  <BarChart3 size={20} color="#3B82F6" />
                  <Text style={styles.pollTitle}>Create a Poll</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowPoll(false)}
                  style={styles.pollCloseButton}
                >
                  <X size={18} color="#6B7280" />
                </TouchableOpacity>
              </View>
              {pollOptions.map((option, index) => (
                <View key={index} style={styles.pollOptionContainer}>
                  <TextInput
                    style={styles.pollInput}
                    placeholder={`Option ${index + 1}`}
                    placeholderTextColor="#9CA3AF"
                    value={option}
                    onChangeText={text => updatePollOption(index, text)}
                  />
                  {pollOptions.length > 2 && (
                    <TouchableOpacity 
                      onPress={() => removePollOption(index)}
                      style={styles.pollRemoveOption}
                    >
                      <X size={16} color="#EF4444" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
              {pollOptions.length < 4 && (
                <TouchableOpacity 
                  onPress={addPollOption} 
                  style={styles.addPollOptionButton}
                >
                  <Plus size={16} color="#3B82F6" />
                  <Text style={styles.addPollOptionText}>Add option</Text>
                </TouchableOpacity>
              )}
            </LinearGradient>
          </View>
        )}
      </ScrollView>

      {/* Toolbar */}
      <View style={styles.toolbar}>
        <TouchableOpacity 
          style={styles.toolButton} 
          onPress={selectImage}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={imageUri ? ['#D1FAE5', '#A7F3D0'] : ['#F0FDF4', '#DCFCE7']}
            style={styles.toolButtonGradient}
          >
            <ImageIcon size={24} color="#059669" />
          </LinearGradient>
          <Text style={styles.toolButtonLabel}>Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.toolButton} 
          onPress={() => setShowLocationPicker(true)}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={locationName ? ['#FED7D7', '#FEB2B2'] : ['#FEF2F2', '#FECACA']}
            style={styles.toolButtonGradient}
          >
            <MapPin size={24} color="#DC2626" />
          </LinearGradient>
          <Text style={styles.toolButtonLabel}>Location</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.toolButton} 
          onPress={() => { 
            setShowPoll(!showPoll); 
            if (!showPoll) setImageUri(null); 
          }}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={showPoll ? ['#DBEAFE', '#BFDBFE'] : ['#EBF8FF', '#DBEAFE']}
            style={styles.toolButtonGradient}
          >
            <BarChart3 size={24} color="#3B82F6" />
          </LinearGradient>
          <Text style={styles.toolButtonLabel}>Poll</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.toolButton} 
          onPress={() => setComplaintModalVisible(true)}
          activeOpacity={0.7}
        >
          <LinearGradient
            colors={selectedComplaint ? ['#FEF3C7', '#FDE68A'] : ['#FFFBEB', '#FEF3C7']}
            style={styles.toolButtonGradient}
          >
            <ClipboardList size={24} color="#D97706" />
          </LinearGradient>
          <Text style={styles.toolButtonLabel}>Complaint</Text>
        </TouchableOpacity>
      </View>

      {/* Complaint Modal */}
      <ComplaintModal />

      {/* Location Picker Modal */}
      <Modal 
        visible={showLocationPicker} 
        animationType="slide" 
        onRequestClose={() => setShowLocationPicker(false)}
      >
        <SafeAreaView style={{flex: 1}}>
          <LinearGradient
            colors={['#EF4444', '#DC2626']}
            style={styles.locationModalHeader}
          >
            <TouchableOpacity 
              onPress={() => setShowLocationPicker(false)}
              style={styles.locationBackButton}
            >
              <ArrowLeft size={24} color="white" />
            </TouchableOpacity>
            <Text style={styles.locationModalTitle}>Add Location</Text>
            <TouchableOpacity 
              onPress={() => { 
                setLocationName(selectedLocation ? 'Location Added' : ''); 
                setShowLocationPicker(false); 
              }}
              style={styles.locationDoneButton}
            >
              <Check size={20} color="white" />
              <Text style={styles.locationDoneText}>Done</Text>
            </TouchableOpacity>
          </LinearGradient>
          <MapView 
            style={{flex: 1}} 
            initialRegion={{ 
              latitude: 19.0760, 
              longitude: 72.8777, 
              latitudeDelta: 0.1, 
              longitudeDelta: 0.1 
            }} 
            onPress={(e) => setSelectedLocation(e.nativeEvent.coordinate)}
          >
            {selectedLocation && <Marker coordinate={selectedLocation} />}
          </MapView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F8FAFC' 
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20, 
    paddingVertical: 16,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  headerBackButton: {
    padding: 4,
  },
  headerTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: 'white',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  postButton: { 
    borderRadius: 20,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  postButtonDisabled: { 
    shadowOpacity: 0,
    elevation: 0,
  },
  postButtonGradient: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  postButtonText: { 
    color: '#10B981', 
    fontWeight: '700',
    fontSize: 16,
  },
  postButtonTextDisabled: {
    color: '#9CA3AF',
  },
  content: { 
    flex: 1,
  },
  inputSection: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 20,
    marginBottom: 8,
  },
  userInputContainer: { 
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  userAvatar: { 
    width: 48, 
    height: 48, 
    borderRadius: 24, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginRight: 12,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  avatarText: { 
    color: 'white', 
    fontSize: 16, 
    fontWeight: '700' 
  },
  textInput: { 
    flex: 1, 
    fontSize: 18, 
    minHeight: 120,
    maxHeight: 200,
    textAlignVertical: 'top',
    color: '#1F2937',
    lineHeight: 24,
  },
  imagePreviewSection: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingBottom: 20,
    marginBottom: 8,
  },
  imageContainer: { 
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
  },
  imagePreview: { 
    width: '100%', 
    height: 220,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 40,
  },
  removeImageButton: { 
    position: 'absolute', 
    top: 12, 
    right: 12,
    borderRadius: 16,
  },
  removeButtonGradient: {
    padding: 8,
    borderRadius: 16,
  },
  tagsSection: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 8,
  },
  tagsSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
  },
  tagsContainer: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 12,
  },
  locationTag: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 20, 
    gap: 6,
  },
  locationText: { 
    color: '#DC2626', 
    fontWeight: '600',
    fontSize: 12,
  },
  complaintTag: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 20, 
    gap: 6,
  },
  complaintText: { 
    color: '#D97706', 
    fontWeight: '600',
    fontSize: 12,
  },
  tagRemoveButton: {
    marginLeft: 4,
    padding: 2,
  },
  pollSection: {
    backgroundColor: 'white',
    marginBottom: 8,
  },
  pollContainer: { 
    margin: 20,
    padding: 20, 
    borderRadius: 16,
  },
  pollHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 16,
  },
  pollHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pollTitle: { 
    fontWeight: '700', 
    color: '#1F2937',
    fontSize: 16,
  },
  pollCloseButton: {
    padding: 4,
  },
  pollOptionContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 12,
    gap: 12,
  },
  pollInput: { 
    flex: 1, 
    borderWidth: 2, 
    borderColor: '#E5E7EB', 
    borderRadius: 12, 
    paddingHorizontal: 16, 
    paddingVertical: 12,
    backgroundColor: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  pollRemoveOption: {
    padding: 4,
  },
  addPollOptionButton: { 
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start', 
    marginTop: 8,
    gap: 6,
  },
  addPollOptionText: { 
    color: '#3B82F6', 
    fontWeight: '600',
    fontSize: 14,
  },
  toolbar: { 
    flexDirection: 'row', 
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 20, 
    borderTopWidth: 1, 
    borderTopColor: '#F1F5F9', 
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
  },
  toolButton: {
    alignItems: 'center',
    gap: 8,
  },
  toolButtonGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  toolButtonLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  modalCloseButton: {
    padding: 4,
  },
  modalHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  complaintsListContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  complaintItem: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  complaintItemGradient: {
    padding: 16,
  },
  complaintItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  complaintItemCategory: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: '#92400E',
  },
  complaintItemDesc: { 
    fontSize: 14, 
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  complaintItemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  complaintItemStatus: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59E0B',
  },
  emptyComplaintsContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyComplaintsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyComplaintsText: { 
    fontSize: 16, 
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 40,
  },
  locationModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  locationBackButton: {
    padding: 4,
  },
  locationModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
  },
  locationDoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  locationDoneText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
});