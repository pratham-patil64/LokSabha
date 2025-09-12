import React, { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  Bell, 
  Plus, 
  MapPin, 
  Clock 
} from 'lucide-react-native';
import { db } from '../../firebase';
import { AuthContext } from '../context/AuthContext';


const UpdateCard = ({ item }) => {
  const getTimeAgo = (timestamp) => {
    if (!timestamp) return 'Just now';
    const now = new Date();
    const postDate = timestamp.toDate();
    const diffInSeconds = Math.floor((now - postDate) / 1000);

    if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  return (
    <View style={styles.postCard}>
      {/* Post Header */}
      <View style={styles.postHeader}>
        <View style={styles.userSection}>
          <LinearGradient
            colors={['#10B981', '#059669']}
            style={styles.userAvatar}
          >
            <Text style={styles.avatarText}>
              {item.userName?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </LinearGradient>
          <View style={styles.userDetails}>
            <Text style={styles.userName}>{item.userName || 'Anonymous'}</Text>
            <View style={styles.postMeta}>
              <Clock size={12} color="#6B7280" />
              <Text style={styles.timestamp}>{getTimeAgo(item.createdAt)}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Post Content */}
      <View style={styles.contentSection}>
        <Text style={styles.postText} numberOfLines={2}>{item.text}</Text>
      </View>
    </View>
  );
};

export default function HomeScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [recentUpdates, setRecentUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const updatesQuery = query(collection(db, 'community_posts'), orderBy('createdAt', 'desc'), limit(3));
    const unsubscribeUpdates = onSnapshot(updatesQuery, (snapshot) => {
      const updates = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecentUpdates(updates);
      setLoading(false);
    });

    return () => {
      unsubscribeUpdates();
    };
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' }}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <LinearGradient
        colors={['#10B981', '#059669', '#047857']}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View style={styles.headerWelcome}>
            <Text style={styles.greeting} numberOfLines={1}>Welcome, {user?.name}!</Text>
            <Text style={styles.subtitle}>Let's keep our city clean</Text>
          </View>
          <View style={styles.headerIcons}>
            <TouchableOpacity style={styles.iconButton}>
              <Bell size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.actionCard, styles.reportCard]}
            onPress={() => navigation.navigate('Complaint')}
          >
            <Plus size={32} color="white" />
            <Text style={styles.actionTitle}>Report Issue</Text>
            <Text style={styles.actionSubtitle}>Post a complaint</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionCard, styles.toiletCard]}
            onPress={() => navigation.navigate('ToiletTracker')}
          >
            <MapPin size={32} color="white" />
            <Text style={styles.actionTitle}>Find Toilets</Text>
            <Text style={styles.actionSubtitle}>Nearby facilities</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Activity */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Updates</Text>
        <View style={styles.updatesContainer}>
          {recentUpdates.map((item) => (
            <UpdateCard key={item.id} item={item} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Main Container
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  // Header Styles
  header: {
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 40, // Increased padding to make header taller
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerWelcome: {
    flex: 1, // Ensures this view takes available space, pushing icon to the edge
    marginRight: 16, // Adds spacing between text and icon
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  headerIcons: {
    flexDirection: 'row',
  },
  iconButton: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Section Styles
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  // Quick Actions Styles
  actionsGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  actionCard: {
    flex: 1,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  reportCard: {
    backgroundColor: '#EF4444',
  },
  toiletCard: {
    backgroundColor: '#3B82F6',
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    marginTop: 12,
  },
  actionSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  // Recent Updates (Post Card) Styles
  updatesContainer: {
    gap: 16,
    paddingBottom: 24,
  },
  postCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  contentSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  postText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#374151',
  },
});