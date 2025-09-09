import React, { useState, useEffect, useContext } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { 
  Search, 
  Bell, 
  Plus, 
  MapPin, 
  CheckCircle2, 
  AlertTriangle, 
  Users, 
  Clock 
} from 'lucide-react-native';
import { db } from '../../firebase';
import { AuthContext } from '../context/AuthContext';

export default function HomeScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState({ resolved: 0, active: 0, members: 0 });
  const [recentUpdates, setRecentUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch stats
    const complaintsRef = collection(db, 'complaints');
    const unsubscribeStats = onSnapshot(complaintsRef, (snapshot) => {
      let resolved = 0;
      let active = 0;
      snapshot.forEach(doc => {
        if (doc.data().status === 'resolved') resolved++;
        else active++;
      });
      setStats(prev => ({ ...prev, resolved, active }));
    });

    // Fetch user count
    const usersRef = collection(db, 'users');
    const unsubscribeUsers = onSnapshot(usersRef, (snapshot) => {
        setStats(prev => ({...prev, members: snapshot.size}));
    });

    // Fetch recent updates
    const updatesQuery = query(collection(db, 'community_posts'), orderBy('createdAt', 'desc'), limit(3));
    const unsubscribeUpdates = onSnapshot(updatesQuery, (snapshot) => {
      const updates = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecentUpdates(updates);
      setLoading(false);
    });

    return () => {
      unsubscribeStats();
      unsubscribeUsers();
      unsubscribeUpdates();
    };
  }, []);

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
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Welcome, {user?.name}!</Text>
            <Text style={styles.subtitle}>Let's keep our city clean</Text>
          </View>
          <View style={styles.headerIcons}>
            <TouchableOpacity style={styles.iconButton}>
              <Search size={20} color="white" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton}>
              <Bell size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <CheckCircle2 size={24} color="white" />
              <Text style={styles.statValue}>{stats.resolved}</Text>
              <Text style={styles.statLabel}>Resolved</Text>
            </View>
            <View style={styles.statCard}>
              <AlertTriangle size={24} color="white" />
              <Text style={styles.statValue}>{stats.active}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statCard}>
              <Users size={24} color="white" />
              <Text style={styles.statValue}>{stats.members}</Text>
              <Text style={styles.statLabel}>Members</Text>
            </View>
        </View>
      </View>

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
            <View key={item.id} style={styles.updateCard}>
              <View style={styles.updateContent}>
                <Text style={styles.updateTitle} numberOfLines={1}>{item.text}</Text>
                <View style={styles.updateMeta}>
                  <Clock size={14} color="#6B7280" />
                  <Text style={styles.updateTime}>{getTimeAgo(item.createdAt)} by {item.userName}</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#10B981',
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  headerIcons: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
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
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  actionCard: {
    flex: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  reportCard: {
    backgroundColor: '#EF4444',
  },
  toiletCard: {
    backgroundColor: '#3B82F6',
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginTop: 8,
  },
  actionSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  updatesContainer: {
    gap: 12,
  },
  updateCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  updateContent: {
    flex: 1,
  },
  updateTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  updateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  updateTime: {
    fontSize: 12,
    color: '#6B7280',
  },
});
