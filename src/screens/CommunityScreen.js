import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator
} from 'react-native';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthContext } from '../context/AuthContext';
import { Plus, MessageSquare, MapPin, Clock, Heart, Share2 } from 'lucide-react-native';

const PollComponent = ({ item, user }) => {
  const totalVotes = Object.values(item.poll.options).reduce((sum, count) => sum + count, 0);
  const hasVoted = item.poll.voters?.includes(user?.uid);

  const handleVote = async (option) => {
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
            style={styles.pollOption}
            onPress={() => handleVote(option)}
            disabled={hasVoted}
          >
            {hasVoted && <View style={[styles.pollPercentageBar, { width: `${percentage}%` }]} />}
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
  
  const hasLiked = Array.isArray(item.likes) && item.likes.includes(user?.uid);

  const handleLike = async () => {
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
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.userName?.charAt(0).toUpperCase() || 'U'}</Text>
        </View>
        
        {/* FIX: Added flex: 1 to this View to resolve the bug */}
        <View style={{ flex: 1 }}> 
          <Text style={styles.userName}>{item.userName || 'Anonymous'}</Text>
          <View style={styles.metaContainer}>
              <Clock size={14} color="#6B7280" />
              <Text style={styles.timestamp}>{getTimeAgo(item.createdAt)}</Text>
          </View>
        </View>
      </View>
      {item.text && <Text style={styles.postText}>{item.text}</Text>}
      {item.imageUrl && <Image source={{ uri: item.imageUrl }} style={styles.postImage} />}
      {item.poll && <PollComponent item={item} user={user} />}
      {item.locationName && (
        <View style={styles.locationTag}>
          <MapPin size={14} color="#EF4444" />
          <Text style={styles.locationText}>{item.locationName}</Text>
        </View>
      )}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
          <Heart size={20} color={hasLiked ? "#EF4444" : "#6B7280"} fill={hasLiked ? "#EF4444" : "none"} />
          <Text style={styles.actionText}>
            {(Array.isArray(item.likes) ? item.likes.length : 0).toString()}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
        >
          <MessageSquare size={20} color="#6B7280" />
          <Text style={styles.actionText}>{(item.commentCount || 0).toString()}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Share2 size={20} color="#6B7280" />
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
    return ( <View style={styles.loadingContainer}> <ActivityIndicator size="large" color="#10B981" /> </View> );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Community Feed</Text>
            <Text style={styles.headerSubtitle}>See what's happening in your area</Text>
          </View>
          <MessageSquare size={24} color="white" />
      </View>
      <FlatList
        data={posts}
        renderItem={({ item }) => <PostCard item={item} user={user} navigation={navigation} />}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={<Text style={styles.emptyText}>No posts yet. Be the first to share!</Text>}
      />
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreatePost')}
      >
        <Plus size={28} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#10B981', paddingHorizontal: 24, paddingVertical: 32, paddingTop: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', marginTop: 4 },
  listContainer: { padding: 16 },
  card: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  userName: { fontWeight: '600', color: '#1F2937' },
  metaContainer: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timestamp: { fontSize: 12, color: '#6B7280' },
  postText: { fontSize: 15, lineHeight: 22, color: '#374151', marginBottom: 12 },
  postImage: { width: '100%', height: 200, borderRadius: 8, marginTop: 4, marginBottom: 12 },
  locationTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF2F2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, alignSelf: 'flex-start', marginTop: 4, gap: 4 },
  locationText: { color: '#DC2626', fontSize: 12, fontWeight: '500' },
  emptyText: { textAlign: 'center', marginTop: 50, color: '#6B7280' },
  fab: { position: 'absolute', bottom: 30, right: 30, width: 60, height: 60, borderRadius: 30, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center', elevation: 8 },
  actionBar: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { color: '#6B7280', fontSize: 14, fontWeight: '500' },
  pollContainer: { marginTop: 12, marginBottom: 12, gap: 8 },
  pollOption: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, padding: 12, position: 'relative', overflow: 'hidden' },
  pollPercentageBar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#D1FAE5' },
  pollOptionTextContainer: { flexDirection: 'row', justifyContent: 'space-between', zIndex: 1 },
  pollOptionText: { fontWeight: '500', color: '#1F2937' },
  pollPercentageText: { fontWeight: 'bold', color: '#065F46' },
  totalVotesText: { fontSize: 12, color: '#6B7280', marginTop: 8 }
});