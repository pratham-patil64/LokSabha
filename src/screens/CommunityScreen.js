import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MapView, { Marker } from 'react-native-maps';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthContext } from '../context/AuthContext';
import { Plus, MessageSquare, MapPin, Clock, Heart, Share2, Users, TrendingUp, Award, Eye } from 'lucide-react-native';

const { width } = Dimensions.get('window');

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
      <View style={styles.pollHeader}>
        <Text style={styles.pollTitle}>Community Poll</Text>
        <Text style={styles.pollTotalVotes}>{totalVotes} votes</Text>
      </View>
      {Object.entries(item.poll.options).map(([option, votes], index) => {
        const percentage = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(0) : 0;
        return (
          <TouchableOpacity
            key={index}
            style={[styles.pollOption, hasVoted && styles.pollOptionVoted]}
            onPress={() => handleVote(option)}
            disabled={hasVoted}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={hasVoted ? ['#E8F5E8', '#F0FDF4'] : ['transparent', 'transparent']}
              style={[styles.pollPercentageBar, { width: hasVoted ? `${percentage}%` : '0%' }]}
            />
            <View style={styles.pollOptionContent}>
              <Text style={styles.pollOptionText}>{option}</Text>
              {hasVoted && (
                <View style={styles.pollStats}>
                  <Text style={styles.pollPercentageText}>{percentage}%</Text>
                  <Text style={styles.pollVoteCount}>{votes}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const PostCard = ({ item, user, navigation, onJoinComplaint }) => {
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
  
  const hasLiked = Array.isArray(item.likes) && item.likes.includes(user?.uid);
  const hasJoined = Array.isArray(item.complaintSupporters) && item.complaintSupporters.includes(user?.uid);
  const isOwnPost = item.userId === user?.uid;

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
              {item.linkedComplaintId && (
                <>
                  <View style={styles.metaDot} />
                  <Award size={12} color="#F59E0B" />
                  <Text style={styles.complaintBadge}>Complaint</Text>
                </>
              )}
            </View>
          </View>
        </View>
        {isOwnPost && (
          <View style={styles.ownerBadge}>
            <Text style={styles.ownerBadgeText}>You</Text>
          </View>
        )}
      </View>

      {/* Post Content */}
      {item.text && (
        <View style={styles.contentSection}>
          <Text style={styles.postText}>{item.text}</Text>
        </View>
      )}

      {/* Post Image */}
      {item.imageUrl && (
        <View style={styles.imageSection}>
          <Image source={{ uri: item.imageUrl }} style={styles.postImage} />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.1)']}
            style={styles.imageOverlay}
          />
        </View>
      )}

      {/* Poll Component */}
      {item.poll && <PollComponent item={item} user={user} />}

      {/* Linked Complaint Section */}
      {item.linkedComplaintData && (
        <View style={styles.linkedComplaint}>
          <View style={styles.complaintHeader}>
            <Award size={16} color="#D97706" />
            <Text style={styles.complaintCategory}>
              {item.linkedComplaintData.category.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.complaintDescription}>
            {item.linkedComplaintData.description}
          </Text>
          {item.linkedComplaintData.imageUrl && (
            <Image 
              source={{ uri: item.linkedComplaintData.imageUrl }} 
              style={styles.complaintImage} 
            />
          )}
          {item.linkedComplaintData.location && (
            <View style={styles.mapContainer}>
              <MapView
                style={styles.complaintMap}
                initialRegion={{
                  latitude: item.linkedComplaintData.location.latitude,
                  longitude: item.linkedComplaintData.location.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                scrollEnabled={false}
                zoomEnabled={false}
              >
                <Marker coordinate={item.linkedComplaintData.location} />
              </MapView>
            </View>
          )}
        </View>
      )}

      {/* Location Section */}
      {item.locationName && (
        <View style={styles.locationSection}>
          <LinearGradient
            colors={['#FEF2F2', '#FECACA']}
            style={styles.locationBadge}
          >
            <MapPin size={12} color="#DC2626" />
            <Text style={styles.locationText}>{item.locationName}</Text>
          </LinearGradient>
        </View>
      )}

      {/* Action Bar */}
      <View style={styles.actionBar}>
        <View style={styles.leftActions}>
          <TouchableOpacity 
            style={[styles.actionButton, hasLiked && styles.activeAction]} 
            onPress={handleLike}
          >
            <Heart 
              size={20} 
              color={hasLiked ? "#EF4444" : "#6B7280"} 
              fill={hasLiked ? "#EF4444" : "none"} 
            />
            <Text style={[styles.actionText, hasLiked && styles.activeActionText]}>
              {item.likes?.length || 0}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
          >
            <MessageSquare size={20} color="#6B7280" />
            <Text style={styles.actionText}>{item.commentCount || 0}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton}>
            <Eye size={20} color="#6B7280" />
            <Text style={styles.actionText}>{Math.floor(Math.random() * 50) + 10}</Text>
          </TouchableOpacity>
        </View>
        
        {item.linkedComplaintId && !isOwnPost && (
          <LinearGradient
            colors={hasJoined ? ['#E5E7EB', '#F3F4F6'] : ['#10B981', '#059669']}
            style={[styles.joinButton, hasJoined && styles.joinedButton]}
          >
            <TouchableOpacity 
              style={styles.joinButtonContent}
              onPress={() => onJoinComplaint(item.id, item.linkedComplaintId)}
              disabled={hasJoined}
            >
              <Users size={18} color={hasJoined ? "#6B7280" : "#fff"} />
              <Text style={[styles.joinButtonText, hasJoined && styles.joinedButtonText]}>
                {hasJoined ? 'Joined' : 'Join Cause'}
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        )}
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
  
  const handleJoinComplaint = async (postId, complaintId) => {
    if (!user) {
        Alert.alert("Authentication Required", "Please log in to join this cause.");
        return;
    }
    
    const postRef = doc(db, 'community_posts', postId);
    const complaintRef = doc(db, 'complaints', complaintId);

    try {
        await Promise.all([
            updateDoc(postRef, {
                complaintSupporters: arrayUnion(user.uid)
            }),
            updateDoc(complaintRef, {
                supporters: arrayUnion(user.uid),
                priorityScore: increment(1) 
            })
        ]);
    } catch (error) {
        console.error("Error joining complaint: ", error);
        Alert.alert("Error", "Unable to join the cause. Please try again.");
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={['#F8FAFC', '#FFFFFF']}
          style={styles.loadingGradient}
        >
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading community feed...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#10B981', '#059669', '#047857']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Community Hub</Text>
            <Text style={styles.headerSubtitle}>Connect, share, and make a difference</Text>
          </View>
          <View style={styles.headerStats}>
            <View style={styles.statItem}>
              <TrendingUp size={20} color="rgba(255,255,255,0.9)" />
              <Text style={styles.statText}>{posts.length}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Posts List */}
      <FlatList
        data={posts}
        renderItem={({ item }) => (
          <PostCard 
            item={item} 
            user={user} 
            navigation={navigation} 
            onJoinComplaint={handleJoinComplaint}
          />
        )}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.postsContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <LinearGradient
              colors={['#F8FAFC', '#FFFFFF']}
              style={styles.emptyCard}
            >
              <MessageSquare size={48} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No posts yet</Text>
              <Text style={styles.emptySubtitle}>
                Be the first to share something with your community!
              </Text>
            </LinearGradient>
          </View>
        }
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreatePost')}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={['#10B981', '#059669']}
          style={styles.fabGradient}
        >
          <Plus size={28} color="white" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingContainer: {
    flex: 1,
  },
  loadingGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  headerStats: {
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    gap: 6,
  },
  statText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 14,
  },
  postsContainer: {
    padding: 16,
    paddingBottom: 100,
  },
  postCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    marginBottom: 20,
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
    width: 52,
    height: 52,
    borderRadius: 26,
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
    flexWrap: 'wrap',
  },
  timestamp: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#CBD5E1',
  },
  complaintBadge: {
    fontSize: 12,
    color: '#D97706',
    fontWeight: '600',
  },
  ownerBadge: {
    backgroundColor: '#EBF8FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  ownerBadgeText: {
    color: '#3B82F6',
    fontSize: 12,
    fontWeight: '600',
  },
  contentSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  postText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#374151',
    fontWeight: '400',
  },
  imageSection: {
    marginBottom: 16,
    position: 'relative',
  },
  postImage: {
    width: width - 32,
    height: 240,
    borderRadius: 16,
    marginHorizontal: 16,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 16,
    right: 16,
    height: 60,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  pollContainer: {
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: '#FAFBFC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  pollHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  pollTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  pollTotalVotes: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  pollOption: {
    borderRadius: 12,
    marginBottom: 10,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  pollOptionVoted: {
    borderColor: '#10B981',
  },
  pollPercentageBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 10,
  },
  pollOptionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    zIndex: 1,
  },
  pollOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  pollStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pollPercentageText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#059669',
  },
  pollVoteCount: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  linkedComplaint: {
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: 'transparent',
    padding: 16,
  },
  complaintHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  complaintCategory: {
    fontSize: 12,
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.5,
  },
  complaintDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: '#374151',
    marginBottom: 12,
    fontWeight: '500',
  },
  complaintImage: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    marginBottom: 12,
  },
  mapContainer: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  complaintMap: {
    width: '100%',
    height: 120,
  },
  locationSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 6,
  },
  locationText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FAFBFC',
    flexWrap: 'wrap',
    rowGap: 16,
  },
  leftActions: {
    flexDirection: 'row',
    gap: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  activeAction: {
    backgroundColor: '#FEF2F2',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeActionText: {
    color: '#EF4444',
  },
  joinButton: {
    borderRadius: 20,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  joinedButton: {
    shadowOpacity: 0,
    elevation: 0,
  },
  joinButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  joinButtonText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 14,
  },
  joinedButtonText: {
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 40,
    borderRadius: 20,
    marginHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 64,
    height: 64,
    borderRadius: 32,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabGradient: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});