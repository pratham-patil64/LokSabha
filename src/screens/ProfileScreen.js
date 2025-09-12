import React, { useContext, useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  ActivityIndicator,
  Alert,
  Modal // Import Modal
} from 'react-native';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { AuthContext } from '../context/AuthContext';
import { db } from '../../firebase';
import i18n from '../../i18n';
import {
  LogOut,
  AlertTriangle,
  CheckCircle2,
  Star,
  Phone,
  MessageSquare,
  Clock,
  Globe // Import Globe icon
} from 'lucide-react-native';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useContext(AuthContext);

  const [myComplaints, setMyComplaints] = useState([]);
  const [myPosts, setMyPosts] = useState([]);
  const [stats, setStats] = useState({ filed: 0, resolved: 0, points: 0 });
  const [level, setLevel] = useState({ number: 1, title: 'Civic Starter' });
  const [loading, setLoading] = useState(true);
  const [currentLocale, setCurrentLocale] = useState(i18n.locale);
  
  // New state to control the language modal visibility
  const [languageModalVisible, setLanguageModalVisible] = useState(false);

  const changeLanguage = (locale) => {
    if (typeof locale === 'string' && locale) {
      i18n.locale = locale;
      setCurrentLocale(locale);
    } else {
      console.error('Failed to change language. The provided locale is not a string:', locale);
      Alert.alert('Error', 'Could not change the language.');
    }
  };

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const complaintsQuery = query(
      collection(db, 'complaints'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribeComplaints = onSnapshot(complaintsQuery, (querySnapshot) => {
      const complaintsData = [];
      let resolvedCount = 0;
      querySnapshot.forEach((doc) => {
        complaintsData.push({ id: doc.id, ...doc.data() });
        if (doc.data().status === 'resolved') resolvedCount++;
      });
      const filedCount = querySnapshot.size;
      const totalPoints = (filedCount * 5) + (resolvedCount * 10);
      setMyComplaints(complaintsData);
      setStats({ filed: filedCount, resolved: resolvedCount, points: totalPoints });
      setLevel(calculateLevel(totalPoints));
      setLoading(false);
    });
    const postsQuery = query(
      collection(db, 'community_posts'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribePosts = onSnapshot(postsQuery, (querySnapshot) => {
      setMyPosts(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => {
      unsubscribeComplaints();
      unsubscribePosts();
    };
  }, [user]);

  const calculateLevel = (points) => {
    if (points >= 100) return { number: 3, title: 'Civic Champion' };
    if (points >= 50) return { number: 2, title: 'Community Pillar' };
    return { number: 1, title: 'Civic Starter' };
  };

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

  const getStatusStyle = (status) => {
    switch (status) {
      case 'resolved': return { bg: '#D1FAE5', text: '#065F46' };
      case 'pending': return { bg: '#FEF3C7', text: '#92400E' };
      default: return { bg: '#F3F4F6', text: '#6B7280' };
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' }}>
        <ActivityIndicator size="large" color="#8B5CF6" />
      </View>
    );
  }

  const profileStats = [
    { label: i18n.t('complaintsFiled'), value: stats.filed, icon: AlertTriangle, color: '#EF4444' },
    { label: i18n.t('issuesResolved'), value: stats.resolved, icon: CheckCircle2, color: '#10B981' },
    { label: i18n.t('communityPoints'), value: stats.points, icon: Star, color: '#F59E0B' }
  ];

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिंदी' },
    { code: 'mr', name: 'मराठी' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>{i18n.t('profileTitle')}</Text>
            <Text style={styles.headerSubtitle}>{level.title} - Level {level.number}</Text>
          </View>
          {/* --- MODIFICATION: Header actions with Globe Icon --- */}
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => setLanguageModalVisible(true)} style={styles.headerButton}>
              <Globe size={20} color="white" />
            </TouchableOpacity>
            <TouchableOpacity onPress={logout} style={styles.headerButton}>
              <LogOut size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>
        <View style={styles.profileCard}>
          <View style={styles.profileInfo}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileAvatarText}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
            <View style={styles.profileDetails}>
              <Text style={styles.profileName}>{user?.name || user?.displayName || 'User'}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              {user?.mobile && (
                <View style={styles.profileMeta}>
                    <Phone size={14} color="rgba(255, 255, 255, 0.9)" />
                    <Text style={styles.profileMetaText}>{user.mobile}</Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{i18n.t('yourImpact')}</Text>
          <View style={styles.statsGrid}>
            {profileStats.map((stat, index) => (
              <View key={index} style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: `${stat.color}20` }]}>
                  <stat.icon size={24} color={stat.color} />
                </View>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* --- MODIFICATION: Language section removed from here --- */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{i18n.t('myComplaints')}</Text>
          <View style={styles.listContainer}>
            {myComplaints.length > 0 ? myComplaints.map((item) => {
              const statusStyle = getStatusStyle(item.status);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.listItemCard}
                  onPress={() => navigation.navigate('ComplaintDetailModal', { complaint: item })}
                >
                  {item.imageUrl && (
                    <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
                  )}
                  <View style={styles.listItemContent}>
                    <Text style={styles.itemTitle} numberOfLines={2}>{item.description}</Text>
                    <View style={styles.itemMeta}>
                      <View style={styles.itemMetaLeft}>
                        <Clock size={12} color="#6B7280" />
                        <Text style={styles.itemDate}>{getTimeAgo(item.createdAt)}</Text>
                      </View>
                      <View style={[styles.itemStatus, { backgroundColor: statusStyle.bg }]}>
                        <Text style={[styles.itemStatusText, { color: statusStyle.text }]}>
                          {item.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            }) : (
              <Text style={styles.emptyListText}>{i18n.t('noComplaints')}</Text>
            )}
          </View>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{i18n.t('myPosts')}</Text>
          <View style={styles.listContainer}>
            {myPosts.length > 0 ? myPosts.map((post) => (
              <View key={post.id} style={styles.listItemCard}>
                <View style={styles.listItemContent}>
                   <Text style={styles.itemTitle}>{post.text}</Text>
                   <View style={styles.itemMeta}>
                      <View style={styles.itemMetaLeft}>
                        <MessageSquare size={12} color="#6B7280" />
                        <Text style={styles.itemDate}>{getTimeAgo(post.createdAt)}</Text>
                      </View>
                   </View>
                </View>
              </View>
            )) : (
              <Text style={styles.emptyListText}>{i18n.t('noPosts')}</Text>
            )}
          </View>
        </View>
      </ScrollView>

      {/* --- NEW: Language Selection Modal --- */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={languageModalVisible}
        onRequestClose={() => setLanguageModalVisible(false)}
      >
        <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPressOut={() => setLanguageModalVisible(false)}
        >
            <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
                <Text style={styles.modalTitle}>{i18n.t('language')}</Text>
                {languages.map((lang) => (
                    <TouchableOpacity
                    key={lang.code}
                    style={styles.modalOption}
                    onPress={() => {
                        changeLanguage(lang.code);
                        setLanguageModalVisible(false);
                    }}
                    >
                    <Text style={[
                        styles.modalOptionText,
                        currentLocale.startsWith(lang.code) && styles.modalOptionTextActive
                    ]}>
                        {lang.name}
                    </Text>
                    </TouchableOpacity>
                ))}
                <TouchableOpacity
                    style={styles.modalCancelButton}
                    onPress={() => setLanguageModalVisible(false)}
                >
                    <Text style={styles.modalCancelButtonText}>Cancel</Text>
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    header: {
        backgroundColor: '#8B5CF6',
        paddingHorizontal: 24,
        paddingVertical: 32,
        paddingTop: 48,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    headerActions: {
        flexDirection: 'row',
        gap: 8,
    },
    headerButton: {
        width: 40,
        height: 40,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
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
    profileCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 16,
        padding: 20,
    },
    profileInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    profileAvatar: {
        width: 64,
        height: 64,
        backgroundColor: '#F59E0B',
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    profileAvatarText: {
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
    },
    profileDetails: {
        flex: 1,
    },
    profileName: {
        fontSize: 18,
        fontWeight: '600',
        color: 'white',
        textTransform: 'capitalize',
    },
    profileEmail: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.9)',
        marginTop: 4,
    },
    profileMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 8,
    },
    profileMetaText: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.9)',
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
        marginBottom: 16,
    },
    statsGrid: {
        flexDirection: 'row',
        gap: 16,
    },
    statCard: {
        flex: 1,
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    statIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1F2937',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 16,
    },
    listContainer: {
        gap: 12,
    },
    listItemCard: {
        backgroundColor: 'white',
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
        overflow: 'hidden',
    },
    itemImage: {
        width: '100%',
        height: 150,
        backgroundColor: '#F3F4F6',
    },
    listItemContent: {
        padding: 12,
    },
    itemTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1F2937',
        marginBottom: 8,
    },
    itemMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    itemMetaLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    itemDate: {
        fontSize: 12,
        color: '#6B7280',
    },
    itemStatus: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    itemStatusText: {
        fontSize: 10,
        fontWeight: '500',
        textTransform: 'capitalize',
    },
    emptyListText: {
        textAlign: 'center',
        color: '#6B7280',
        marginTop: 16,
    },
    // Styles for the new Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 16,
        padding: 16,
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#1F2937',
        marginBottom: 16,
        textAlign: 'center',
    },
    modalOption: {
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    modalOptionText: {
        fontSize: 16,
        color: '#4B5563',
        textAlign: 'center',
    },
    modalOptionTextActive: {
        color: '#8B5CF6',
        fontWeight: '700',
    },
    modalCancelButton: {
        paddingVertical: 16,
        marginTop: 8,
    },
    modalCancelButtonText: {
        fontSize: 16,
        color: '#EF4444',
        textAlign: 'center',
        fontWeight: '600',
    },
});