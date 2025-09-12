import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  FlatList
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Calendar,
  PlusCircle,
  Users,
  MapPin,
  Clock,
  X,
  Star,
  Eye,
  TrendingUp,
} from 'lucide-react-native';
import { db } from '../../firebase';
import { AuthContext } from '../context/AuthContext';
import { collection, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function EventsScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // ... (State variables remain the same)
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [joinModalVisible, setJoinModalVisible] = useState(false);
  const [eventName, setEventName] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('Cleanup');
  const [capacity, setCapacity] = useState('');
  const [contact, setContact] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [venue, setVenue] = useState('');
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showPicker, setShowPicker] = useState(null);

  // ... (useEffect and helper functions like handleCreateEvent, handleJoinEvent remain the same)
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'events'), (snapshot) => {
      const eventsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setEvents(eventsData.sort((a, b) => b.createdAt - a.createdAt));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleCreateEvent = async () => {
    if (!user) {
      Alert.alert('Authentication Required', 'You need to be logged in to create an event.');
      return;
    }

    if (!eventName.trim() || !description.trim() || !capacity.trim() || !contact.trim() || !venue.trim()) {
      Alert.alert('Missing Fields', 'Please fill out all required fields.');
      return;
    }
    setIsSubmitting(true);
    try {
      const eventTimestamp = new Date(date);
      eventTimestamp.setHours(time.getHours());
      eventTimestamp.setMinutes(time.getMinutes());

      await addDoc(collection(db, 'events'), {
        name: eventName,
        description,
        genre,
        capacity: parseInt(capacity, 10),
        contact,
        venue,
        eventTimestamp,
        participants: [user.uid],
        creatorId: user.uid,
        createdAt: serverTimestamp(),
      });

      setCreateModalVisible(false);
      setEventName('');
      setDescription('');
      setGenre('Cleanup');
      setCapacity('');
      setContact('');
      setVenue('');
      setDate(new Date());
      setTime(new Date());

      Alert.alert('Success!', 'Your event has been created successfully.');
    } catch (error) {
      console.error("Error creating event: ", error);
      Alert.alert('Error', 'Could not create the event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinEvent = async (event) => {
    if (!user) {
      Alert.alert('Authentication Required', 'You need to be logged in to join an event.');
      return;
    }

    if (event.participants?.includes(user.uid)) {
      Alert.alert("Already Joined", "You are already a participant in this event.");
      return;
    }
    if ((event.participants?.length || 0) >= event.capacity) {
      Alert.alert("Event Full", "This event has reached its maximum capacity.");
      return;
    }

    try {
      const eventRef = doc(db, 'events', event.id);
      await updateDoc(eventRef, {
        participants: arrayUnion(user.uid)
      });
      Alert.alert("Success!", "You have successfully joined the event.");
    } catch (error) {
      console.error("Error joining event: ", error);
      Alert.alert("Error", "Could not join the event at this time.");
    }
  };
  const onPickerChange = (event, selectedValue) => {
    setShowPicker(null);
    if (selectedValue) {
      if (showPicker === 'date') {
        setDate(selectedValue);
      } else if (showPicker === 'time') {
        setTime(selectedValue);
      }
    }
  };

  const formatEventTimestamp = (timestamp) => {
    if (!timestamp?.toDate) return "Date not set";
    const jsDate = timestamp.toDate();
    const dateOptions = { month: 'long', day: 'numeric' };
    const timeOptions = { hour: 'numeric', minute: '2-digit', hour12: true };
    return `${jsDate.toLocaleDateString('en-US', dateOptions)} at ${jsDate.toLocaleTimeString('en-US', timeOptions)}`;
  };

  const getCategoryStyle = (category) => {
    switch (category?.toLowerCase()) {
      case 'cleanup': return { emoji: '🗑️' };
      case 'plantation': return { emoji: '🌳' };
      default: return { emoji: '🎉' };
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={styles.loadingText}>Loading community events...</Text>
      </View>
    );
  }

  const renderJoinEventItem = ({ item }) => {
    const participantCount = item.participants?.length || 0;
    const progress = (participantCount / item.capacity) * 100;
    const isFull = participantCount >= item.capacity;
    const hasJoined = item.participants?.includes(user?.uid);
    const categoryStyle = getCategoryStyle(item.genre);

    return (
      <View style={styles.browseEventCard}>
        <View style={styles.browseEventHeader}>
          <View style={styles.browseEventType}>
            <Text style={styles.browseEventEmoji}>{categoryStyle.emoji}</Text>
            <Text style={styles.browseEventCategory}>{item.genre}</Text>
          </View>
          <Text style={styles.browseEventProgress}>{participantCount}/{item.capacity}</Text>
        </View>
        <Text style={styles.browseEventTitle}>{item.name}</Text>
        <Text style={styles.browseEventDescription} numberOfLines={2}>{item.description}</Text>
        <View style={styles.browseEventFooter}>
          <View style={styles.browseProgressContainer}>
            <View style={[styles.browseProgressBar, { width: `${Math.min(progress, 100)}%` }]} />
          </View>
          <TouchableOpacity
            style={[styles.browseJoinButton, (isFull || hasJoined) && styles.browseJoinButtonDisabled]}
            onPress={() => handleJoinEvent(item)}
            disabled={isFull || hasJoined}
          >
            <LinearGradient
                colors={(isFull || hasJoined) ? ['#D1D5DB', '#9CA3AF'] : ['#10B981', '#059669']}
                style={styles.browseJoinButtonGradient}
            >
                <Text style={styles.browseJoinButtonText}>{hasJoined ? "Joined" : isFull ? "Full" : "Join"}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#10B981', '#059669', '#047857']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Events Hub</Text>
            <Text style={styles.headerSubtitle}>Connect, share, and make a difference</Text>
          </View>
          <View style={styles.headerStats}>
            <View style={styles.statItem}>
              <TrendingUp size={20} color="rgba(255,255,255,0.9)" />
              <Text style={styles.statText}>{events.length}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
            <Text style={styles.heroTitle}>Join the Movement</Text>
            <Text style={styles.heroSubtitle}>Create or participate in environmental initiatives in your community</Text>
            <View style={styles.actionButtonsContainer}>
              <TouchableOpacity style={styles.primaryButton} onPress={() => setCreateModalVisible(true)}>
                  <LinearGradient
                    colors={['#10B981', '#059669']}
                    style={styles.primaryButtonGradient}
                  >
                    <PlusCircle size={20} color="white" />
                    <Text style={styles.primaryButtonText}>Start Event</Text>
                  </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setJoinModalVisible(true)}>
                  <Eye size={20} color="#374151" />
                  <Text style={styles.secondaryButtonText}>Browse All</Text>
              </TouchableOpacity>
            </View>
        </View>
        <View style={styles.eventsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Community Events</Text>
            </View>
            {events.length === 0 ? (
              <View style={styles.emptyState}>
                <Calendar size={64} color="#D1D5DB" />
                <Text style={styles.emptyStateTitle}>No Events Yet</Text>
                <Text style={styles.emptyStateMessage}>Be the first to create an initiative for your community.</Text>
                <TouchableOpacity style={styles.emptyStateButton} onPress={() => setCreateModalVisible(true)}>
                  <Text style={styles.emptyStateButtonText}>Create First Event</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.eventsGrid}>
                {events.map((event) => {
                  const categoryStyle = getCategoryStyle(event.genre);
                  const participantCount = event.participants?.length || 0;
                  const progress = (participantCount / event.capacity) * 100;
                  const isUserJoined = event.participants?.includes(user?.uid);
                  const isCreator = event.creatorId === user?.uid;

                  return (
                    <View key={event.id} style={styles.eventCard}>
                      <View style={styles.eventCardHeader}>
                        <View style={styles.eventTypeContainer}>
                          <View style={styles.eventTypeIcon}>
                            <Text style={styles.eventEmoji}>{categoryStyle.emoji}</Text>
                          </View>
                          <Text style={styles.eventType}>{event.genre} Drive</Text>
                        </View>
                        {isCreator && (
                          <View style={styles.creatorBadge}>
                            <Star size={12} color="#F59E0B" />
                            <Text style={styles.creatorText}>Your Event</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.eventContent}>
                        <Text style={styles.eventTitle} numberOfLines={2}>{event.name}</Text>
                        <View style={styles.eventMetaContainer}>
                          <View style={styles.eventMetaItem}>
                            <Calendar size={14} color="#6B7280" />
                            <Text style={styles.eventMetaText}>{formatEventTimestamp(event.eventTimestamp)}</Text>
                          </View>
                          <View style={styles.eventMetaItem}>
                            <MapPin size={14} color="#6B7280" />
                            <Text style={styles.eventMetaText}>{event.venue}</Text>
                          </View>
                        </View>
                      </View>
                      <View style={styles.participantsSection}>
                        <View style={styles.participantsInfo}>
                          <View style={styles.participantsCount}>
                            <Users size={16} color="#6B7280" />
                            <Text style={styles.participantsText}>{participantCount} / {event.capacity} joined</Text>
                          </View>
                        </View>
                        <View style={styles.progressBarContainer}>
                          <View style={[styles.progressBar, { width: `${Math.min(progress, 100)}%` }]}/>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
      </ScrollView>

      {/* Create Event Modal */}
      <Modal visible={createModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Create New Event</Text>
                <Text style={styles.modalSubtitle}>Start an environmental initiative</Text>
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={() => setCreateModalVisible(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
               {/* Modal form inputs are unchanged */}
               <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Event Name *</Text>
                <TextInput style={styles.textInput} placeholder="Give your event a catchy name" value={eventName} onChangeText={setEventName} />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Description *</Text>
                <TextInput style={[styles.textInput, styles.textArea]} placeholder="Describe what your event aims to achieve..." value={description} onChangeText={setDescription} multiline />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Event Type *</Text>
                  <View style={styles.genreSelector}>
                  <TouchableOpacity style={[styles.genreOption, genre === 'Cleanup' && styles.genreOptionSelected]} onPress={() => setGenre('Cleanup')}>
                      <Text style={styles.genreEmoji}>🗑️</Text>
                      <View>
                        <Text style={[styles.genreLabel, genre === 'Cleanup' && styles.genreLabelSelected]}>Cleanup Drive</Text>
                        <Text style={styles.genreDescription}>Clean public spaces</Text>
                      </View>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.genreOption, genre === 'Plantation' && styles.genreOptionSelected]} onPress={() => setGenre('Plantation')}>
                      <Text style={styles.genreEmoji}>🌳</Text>
                      <View>
                        <Text style={[styles.genreLabel, genre === 'Plantation' && styles.genreLabelSelected]}>Tree Plantation</Text>
                        <Text style={styles.genreDescription}>Plant trees & greenery</Text>
                      </View>
                  </TouchableOpacity>
                  </View>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Date & Time *</Text>
                <View style={styles.inputRow}>
                  <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowPicker('date')}>
                    <Calendar size={16} color="#6B7280"/>
                    <Text style={styles.datePickerText}>{date.toLocaleDateString()}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowPicker('time')}>
                    <Clock size={16} color="#6B7280"/>
                    <Text style={styles.datePickerText}>{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Venue / Location *</Text>
                <TextInput style={styles.textInput} placeholder="e.g., Juhu Beach, Entrance 5" value={venue} onChangeText={setVenue} />
              </View>
              <View style={styles.inputRow}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.inputLabel}>Participants *</Text>
                  <TextInput style={styles.textInput} placeholder="Max" value={capacity} onChangeText={setCapacity} keyboardType="numeric" />
                </View>
                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.inputLabel}>Contact *</Text>
                  <TextInput style={styles.textInput} placeholder="Phone or email" value={contact} onChangeText={setContact} />
                </View>
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity onPress={handleCreateEvent} disabled={isSubmitting} style={styles.createEventButton}>
                <LinearGradient
                    colors={isSubmitting ? ['#9CA3AF', '#6B7280'] : ['#10B981', '#059669']}
                    style={styles.createEventButtonGradient}
                >
                    {isSubmitting ? <ActivityIndicator color="white" size="small" /> : <><PlusCircle size={18} color="white" /><Text style={styles.createEventButtonText}>Create Event</Text></>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {showPicker && (
        <DateTimePicker
            value={showPicker === 'date' ? date : time}
            mode={showPicker}
            is24Hour={false}
            display="default"
            onChange={onPickerChange}
        />
      )}

      {/* Join Event Modal is unchanged */}
       <Modal visible={joinModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Browse Events</Text>
                <Text style={styles.modalSubtitle}>Find an event to join</Text>
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={() => setJoinModalVisible(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <FlatList
                style={styles.modalContent}
                data={events}
                renderItem={renderJoinEventItem}
                keyExtractor={item => item.id}
                ListEmptyComponent={() => (
                    <View style={styles.modalEmptyState}>
                      <Calendar size={48} color="#D1D5DB" />
                      <Text style={styles.modalEmptyTitle}>No Events Available</Text>
                    </View>
                )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
    loadingText: { marginTop: 16, fontSize: 16, color: '#6B7280', fontWeight: '500' },
    header: { paddingTop: 50, paddingBottom: 24, paddingHorizontal: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, shadowColor: '#10B981', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 10 },
    headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    headerText: { flex: 1 },
    headerTitle: { fontSize: 28, fontWeight: 'bold', color: 'white', marginBottom: 4, letterSpacing: 1, textShadowColor: 'rgba(0, 0, 0, 0.2)', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 2 },
    headerSubtitle: { fontSize: 16, color: 'rgba(255, 255, 255, 0.9)', fontWeight: '500' },
    headerStats: { alignItems: 'center' },
    statItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.2)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, gap: 6 },
    statText: { color: 'white', fontWeight: '700', fontSize: 14 },
    scrollContainer: { flex: 1 },
    heroSection: { alignItems: 'center', backgroundColor: 'white', margin: 24, borderRadius: 20, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 },
    heroTitle: { fontSize: 24, fontWeight: 'bold', color: '#1F2937', marginBottom: 8, textAlign: 'center' },
    heroSubtitle: { fontSize: 16, color: '#6B7280', textAlign: 'center', lineHeight: 22, maxWidth: 280, marginBottom: 24 },
    actionButtonsContainer: { flexDirection: 'row', gap: 12, width: '100%' },
    primaryButton: { flex: 1, shadowColor: '#10B981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5, borderRadius: 12 },
    primaryButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, borderRadius: 12 },
    primaryButtonText: { color: 'white', fontSize: 16, fontWeight: '600' },
    secondaryButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, borderWidth: 2, borderColor: '#E5E7EB', backgroundColor: 'white' },
    secondaryButtonText: { color: '#374151', fontSize: 16, fontWeight: '600' },
    eventsSection: { paddingHorizontal: 24, paddingBottom: 24 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    sectionTitle: { fontSize: 22, fontWeight: 'bold', color: '#1F2937' },
    emptyState: { alignItems: 'center', paddingVertical: 40, backgroundColor: 'white', borderRadius: 16, marginTop: 8, paddingHorizontal: 20 },
    emptyStateTitle: { fontSize: 20, fontWeight: 'bold', color: '#374151', marginBottom: 8 },
    emptyStateMessage: { fontSize: 16, color: '#6B7280', textAlign: 'center', lineHeight: 22, maxWidth: 280, marginBottom: 24 },
    emptyStateButton: { backgroundColor: '#10B981', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
    emptyStateButtonText: { color: 'white', fontSize: 16, fontWeight: '600' },
    eventsGrid: { gap: 16 },
    eventCard: { backgroundColor: 'white', borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
    eventCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    eventTypeContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    eventTypeIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E0F2FE' },
    eventEmoji: { fontSize: 20 },
    eventType: { fontSize: 14, fontWeight: '600', color: '#374151' },
    creatorBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
    creatorText: { fontSize: 10, fontWeight: '600', color: '#D97706' },
    eventContent: { marginBottom: 16 },
    eventTitle: { fontSize: 18, fontWeight: 'bold', color: '#1F2937', marginBottom: 12, lineHeight: 24 },
    eventMetaContainer: { gap: 8 },
    eventMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    eventMetaText: { fontSize: 14, color: '#374151', fontWeight: '500', flex: 1 },
    participantsSection: { paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F3F4F6', marginTop: 16 },
    participantsInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    participantsCount: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    participantsText: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
    progressBarContainer: { height: 6, backgroundColor: '#F3F4F6', borderRadius: 3, overflow: 'hidden' },
    progressBar: { height: '100%', backgroundColor: '#10B981', borderRadius: 3 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContainer: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '90%', paddingBottom: 24 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 24, paddingBottom: 16 },
    modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1F2937', marginBottom: 4 },
    modalSubtitle: { fontSize: 14, color: '#6B7280' },
    closeButton: { padding: 4 },
    modalContent: { paddingHorizontal: 24 },
    inputGroup: { marginBottom: 20 },
    inputLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
    textInput: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 16, fontSize: 16, color: '#374151' },
    textArea: { height: 100, textAlignVertical: 'top' },
    inputRow: { flexDirection: 'row', justifyContent: 'space-between' },
    datePickerButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 16, marginHorizontal: 4 },
    datePickerText: { fontSize: 16, color: '#374151' },
    genreSelector: { gap: 12 },
    genreOption: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', padding: 16, borderRadius: 12, borderWidth: 2, borderColor: '#E5E7EB', gap: 12 },
    genreOptionSelected: { backgroundColor: '#F0FDF4', borderColor: '#10B981' },
    genreEmoji: { fontSize: 24 },
    genreLabel: { fontSize: 16, fontWeight: '600', color: '#374151' },
    genreLabelSelected: { color: '#10B981' },
    genreDescription: { fontSize: 12, color: '#9CA3AF' },
    modalFooter: { paddingHorizontal: 24, paddingTop: 16 },
    createEventButton: { borderRadius: 12, shadowColor: '#10B981', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3 },
    createEventButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, gap: 8 },
    createEventButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
    modalEmptyState: { alignItems: 'center', paddingVertical: 40 },
    modalEmptyTitle: { marginTop: 16, fontSize: 18, fontWeight: '600', color: '#374151' },
    browseEventCard: { backgroundColor: '#F9FAFB', borderRadius: 16, borderWidth: 1, borderColor: '#F3F4F6', padding: 16, marginBottom: 12 },
    browseEventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    browseEventType: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
    browseEventEmoji: { fontSize: 16 },
    browseEventCategory: { fontSize: 12, fontWeight: '600', color: '#065F46' },
    browseEventProgress: { fontSize: 12, fontWeight: '500', color: '#6B7280' },
    browseEventTitle: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', marginBottom: 4 },
    browseEventDescription: { fontSize: 14, color: '#6B7280', lineHeight: 20, marginBottom: 16 },
    browseEventFooter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    browseProgressContainer: { flex: 1, height: 8, backgroundColor: '#E5E7EB', borderRadius: 4, overflow: 'hidden' },
    browseProgressBar: { height: '100%', backgroundColor: '#10B981', borderRadius: 4 },
    browseJoinButton: { borderRadius: 8, shadowColor: '#10B981', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 3 },
    browseJoinButtonDisabled: { shadowOpacity: 0, elevation: 0 },
    browseJoinButtonGradient: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
    browseJoinButtonText: { color: 'white', fontWeight: 'bold' },
});