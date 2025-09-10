import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthContext } from '../context/AuthContext';
import { Plus, MessageSquare, MapPin, Clock, Heart, Share2 } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const PollComponent = ({ item, user }) => {
  const totalVotes = Object.values(item.poll.options).reduce((sum, count) => sum + count, 0);
  // SAFE: Optional chaining ?.uid prevents crash if user is null
  const hasVoted = item.poll.voters?.includes(user?.uid);

  const handleVote = async (option) => {
    // SAFE: Guard clause prevents function from running if user is null
    if (hasVoted || !user) return;

    const postRef = doc(db, 'community_posts', item.id);
    try {
      await updateDoc(postRef, {
        [`poll.options.${option}`]: increment(1),
        'poll.voters': arrayUnion(user.uid)
      });
    } catch (error) {
      console.error("Error voting on poll: ", error);
    }
  };

  return (
    <View style={styles.pollContainer}>
      {Object.entries(item.poll.options).map(([option, votes], index) => {
        const percentage = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(0) : 0;
        return (
          <TouchableOpacity
            key={index}
            style={[
              styles.pollOption,
              hasVoted && styles.pollOptionVoted
            ]}
            onPress={() => handleVote(option)}
            disabled={hasVoted}
            activeOpacity={0.7}
          >
            {hasVoted && (
              <View 
                style={[
                  styles.pollPercentageBar, 
                  { width: `${percentage}%` }
                ]} 
              />
            )}
            <View style={styles.pollOptionTextContainer}>
              <Text style={styles.pollOptionText}>{option}</Text>
              {hasVoted && <Text style={styles.pollPercentageText}>{percentage}%</Text>}
            </View>
          </TouchableOpacity>
        );
      })}
      <Text style={styles.totalVotesText}>{totalVotes} votes</Text>
    </View>
  );
};

const PostCard = ({ item, user, navigation }) => {
  const getTimeAgo = (timestamp) => {
    if (!timestamp) return 'Just now';
    const now = new Date();
    const postDate = timestamp.toDate();
    const diffInSeconds = Math.floor((now - postDate) / 1000);
    if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    return `${diffInHours}h ago`;
  };
  
  // SAFE: Optional chaining ?.uid prevents crash if user is null
  const hasLiked = Array.isArray(item.likes) && item.likes.includes(user?.uid);

  const handleLike = async () => {
    // SAFE: Guard clause prevents function from running if user is null
    if (!user) return;
    const postRef = doc(db, 'community_posts', item.id);
    try {
      await updateDoc(postRef, {
        likes: hasLiked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
    } catch (error) {
      console.error("Error updating likes: ", error);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {item.userName?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.userDetails}>
            <Text style={styles.userName}>{item.userName || 'Anonymous'}</Text>
            <View style={styles.metaContainer}>
              <Clock size={12} color="#8B9AA7" />
              <Text style={styles.timestamp}>{getTimeAgo(item.createdAt)}</Text>
            </View>
          </View>
        </View>
      </View>

      {item.text && (
        <View style={styles.contentSection}>
          <Text style={styles.postText}>{item.text}</Text>
        </View>
      )}

      {item.imageUrl && (
        <View style={styles.imageSection}>
          <Image source={{ uri: item.imageUrl }} style={styles.postImage} />
        </View>
      )}

      {item.poll && <PollComponent item={item} user={user} />}

      {item.locationName && (
        <View style={styles.locationSection}>
          <View style={styles.locationTag}>
            <MapPin size={12} color="#EF4444" />
            <Text style={styles.locationText}>{item.locationName}</Text>
          </View>
        </View>
      )}

      <View style={styles.actionBar}>
        <TouchableOpacity 
          style={[styles.actionButton, hasLiked && styles.actionButtonActive]} 
          onPress={handleLike}
          activeOpacity={0.7}
        >
          <Heart 
            size={18} 
            color={hasLiked ? "#EF4444" : "#8B9AA7"} 
            fill={hasLiked ? "#EF4444" : "none"} 
          />
          <Text style={[
            styles.actionText,
            hasLiked && styles.actionTextActive
          ]}>
            {(Array.isArray(item.likes) ? item.likes.length : 0).toString()}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
          activeOpacity={0.7}
        >
          <MessageSquare size={18} color="#8B9AA7" />
          <Text style={styles.actionText}>
            {(item.commentCount || 0).toString()}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
          <Share2 size={18} color="#8B9AA7" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default function CommunityScreen({ navigation }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    const q = query(collection(db, 'community_posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const postsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPosts(postsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching community posts: ", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={styles.loadingText}>Loading community posts...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Community Feed</Text>
            <Text style={styles.headerSubtitle}>See what's happening in your area</Text>
          </View>
          <View style={styles.headerIcon}>
            <MessageSquare size={24} color="white" />
          </View>
        </View>
      </View>

      <FlatList
        data={posts}
        renderItem={({ item }) => (
          <PostCard item={item} user={user} navigation={navigation} />
        )}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No posts yet</Text>
            <Text style={styles.emptySubtitle}>Be the first to share something!</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreatePost')}
        activeOpacity={0.8}
      >
        <Plus size={28} color="white" />
      </TouchableOpacity>
    </View>
  );
}

// STYLES (remain unchanged)
const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' },
  loadingText: { marginTop: 12, fontSize: 16, color: '#64748B' },
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { backgroundColor: '#10B981', paddingTop: 50, paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, shadowColor: '#10B981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 8 },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: 'white' },
  headerSubtitle: { fontSize: 16, color: 'rgba(255, 255, 255, 0.85)', marginTop: 4 },
  headerIcon: { backgroundColor: 'rgba(255, 255, 255, 0.2)', padding: 12, borderRadius: 16 },
  listContainer: { padding: 16, paddingBottom: 100 },
  card: { backgroundColor: 'white', borderRadius: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 4, overflow: 'hidden' },
  cardHeader: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
  userInfo: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center', marginRight: 12, shadowColor: '#10B981', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 2 },
  avatarText: { color: 'white', fontSize: 18, fontWeight: '700' },
  userDetails: { flex: 1 },
  userName: { fontWeight: '600', fontSize: 16, color: '#1F2937', marginBottom: 2 },
  metaContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timestamp: { fontSize: 12, color: '#8B9AA7' },
  contentSection: { paddingHorizontal: 20, paddingBottom: 16 },
  postText: { fontSize: 16, lineHeight: 24, color: '#374151' },
  imageSection: { paddingHorizontal: 20, paddingBottom: 16 },
  postImage: { width: '100%', height: 220, borderRadius: 16, backgroundColor: '#F3F4F6' },
  locationSection: { paddingHorizontal: 20, paddingBottom: 16 },
  locationTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, alignSelf: 'flex-start', gap: 6 },
  locationText: { color: '#DC2626', fontSize: 12, fontWeight: '600' },
  emptyContainer: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: '#374151', marginBottom: 8 },
  emptySubtitle: { fontSize: 16, color: '#8B9AA7', textAlign: 'center' },
  fab: { position: 'absolute', bottom: 30, right: 30, width: 64, height: 64, borderRadius: 32, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center', shadowColor: '#10B981', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  actionBar: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9', backgroundColor: '#FAFBFC' },
  actionButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginRight: 24, gap: 8 },
  actionButtonActive: { backgroundColor: '#FEF2F2' },
  actionText: { color: '#8B9AA7', fontSize: 14, fontWeight: '600' },
  actionTextActive: { color: '#EF4444' },
  pollContainer: { paddingHorizontal: 20, paddingBottom: 16 },
  pollOption: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 16, marginBottom: 8, position: 'relative', overflow: 'hidden', backgroundColor: 'white' },
  pollOptionVoted: { borderColor: '#10B981' },
  pollPercentageBar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#D1FAE5', borderRadius: 11 },
  pollOptionTextContainer: { flexDirection: 'row', justifyContent: 'space-between', zIndex: 1 },
  pollOptionText: { fontWeight: '600', color: '#1F2937', fontSize: 15 },
  pollPercentageText: { fontWeight: '700', color: '#065F46', fontSize: 15 },
  totalVotesText: { fontSize: 12, color: '#8B9AA7', marginTop: 8, textAlign: 'center', fontWeight: '500' },
});