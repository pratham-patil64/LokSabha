import React, { useState, useEffect, useContext } from 'react';
import { 
  View, 
  Text, 
  StyleSheet,
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  ActivityIndicator,
  Alert,
  SafeAreaView,
  Dimensions,
  Image
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { doc, getDoc, collection, query, where, onSnapshot, addDoc, serverTimestamp, updateDoc, increment, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthContext } from '../context/AuthContext';
import { ArrowLeft, Send, MessageSquare, ClipboardList } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function PostDetailScreen({ route, navigation }) {
  const { postId } = route.params;
  const { user } = useContext(AuthContext);

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [isCommenting, setIsCommenting] = useState(false);

  // Fetch the main post's data
  useEffect(() => {
    const postRef = doc(db, 'community_posts', postId);
    const unsubscribe = onSnapshot(postRef, (docSnap) => {
      if (docSnap.exists()) {
        setPost({ id: docSnap.id, ...docSnap.data() });
      } else {
        console.log("Post not found!");
      }
    });
    return () => unsubscribe();
  }, [postId]);

  // Fetch all comments for this post
  useEffect(() => {
    const q = query(
      collection(db, 'comments'), 
      where('postId', '==', postId), 
      orderBy('createdAt', 'asc')
    );
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const commentsData = querySnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));
      setComments(commentsData);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [postId]);
  
  const handleAddComment = async () => {
    if (newComment.trim() === '' || !user) {
      Alert.alert("Cannot Comment", "Please write something before sending.");
      return;
    }

    setIsCommenting(true);
    try {
      await addDoc(collection(db, 'comments'), {
        postId: postId,
        userId: user.uid,
        userName: user.name || user.displayName || 'Anonymous',
        text: newComment,
        createdAt: serverTimestamp(),
      });

      const postRef = doc(db, 'community_posts', postId);
      await updateDoc(postRef, {
        commentCount: increment(1)
      });

      setNewComment('');
    } catch (error) {
      console.error("Error adding comment: ", error);
      Alert.alert("Error", "Could not post your comment. Please try again.");
    } finally {
      setIsCommenting(false);
    }
  };

  const getTimeAgo = (timestamp) => {
    if (!timestamp) return 'Just now';
    const now = new Date();
    const commentDate = timestamp.toDate();
    const diffInSeconds = Math.floor((now - commentDate) / 1000);
    if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  const renderComment = ({ item, index }) => (
    <View style={[
      styles.commentContainer,
      index === 0 && styles.firstComment
    ]}>
      <View style={styles.commentHeader}>
        <View style={styles.commentAvatar}>
          <Text style={styles.commentAvatarText}>
            {item.userName?.charAt(0).toUpperCase() || 'U'}
          </Text>
        </View>
        <View style={styles.commentContent}>
          <View style={styles.commentMeta}>
            <Text style={styles.commentUser}>{item.userName}</Text>
            <Text style={styles.commentTime}>{getTimeAgo(item.createdAt)}</Text>
          </View>
          <Text style={styles.commentText}>{item.text}</Text>
        </View>
      </View>
    </View>
  );

  const PostHeader = () => (
    post ? (
      <View style={styles.postHeaderContainer}>
        <View style={styles.postHeader}>
          <View style={styles.postAvatar}>
            <Text style={styles.postAvatarText}>
              {post.userName?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.postUserInfo}>
            <Text style={styles.postUser}>{post.userName}</Text>
            <Text style={styles.postTime}>
              {post.createdAt ? getTimeAgo(post.createdAt) : 'Just now'}
            </Text>
          </View>
        </View>
        <View style={styles.postContentContainer}>
          <Text style={styles.postText}>{post.text}</Text>
           {/* -- New Complaint Details Section -- */}
           {post.linkedComplaintData && (
            <View style={styles.complaintContainer}>
              <View style={styles.complaintHeaderTitle}>
                <ClipboardList size={16} color="#B45309" />
                <Text style={styles.complaintCategory}>{post.linkedComplaintData.category}</Text>
              </View>
              <Text style={styles.complaintDescription}>{post.linkedComplaintData.description}</Text>
              {post.linkedComplaintData.imageUrl && (
                <Image source={{ uri: post.linkedComplaintData.imageUrl }} style={styles.complaintImage} />
              )}
              {post.linkedComplaintData.location && (
                <MapView
                  style={styles.complaintMap}
                  initialRegion={{
                    latitude: post.linkedComplaintData.location.latitude,
                    longitude: post.linkedComplaintData.location.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  scrollEnabled={false}
                  zoomEnabled={false}
                >
                  <Marker coordinate={post.linkedComplaintData.location} />
                </MapView>
              )}
            </View>
          )}
        </View>
        <View style={styles.commentsHeader}>
          <MessageSquare size={18} color="#64748B" />
          <Text style={styles.commentsHeaderText}>
            {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
          </Text>
        </View>
      </View>
    ) : null
  );

  const EmptyComments = () => (
    <View style={styles.emptyContainer}>
      <MessageSquare size={48} color="#CBD5E1" />
      <Text style={styles.emptyTitle}>No comments yet</Text>
      <Text style={styles.emptySubtitle}>Be the first to reply!</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 25}
      >
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.headerButton}
            activeOpacity={0.7}
          >
            <ArrowLeft size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Post</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#10B981" />
            <Text style={styles.loadingText}>Loading comments...</Text>
          </View>
        ) : (
          <FlatList
            data={comments}
            keyExtractor={item => item.id}
            ListHeaderComponent={<PostHeader />}
            renderItem={renderComment}
            ListEmptyComponent={<EmptyComments />}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
        
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="Write a comment..."
              placeholderTextColor="#9CA3AF"
              value={newComment}
              onChangeText={setNewComment}
              multiline
              maxLength={500}
            />
            <TouchableOpacity 
              style={[
                styles.sendButton,
                (!newComment.trim() || isCommenting) && styles.sendButtonDisabled
              ]} 
              onPress={handleAddComment}
              disabled={!newComment.trim() || isCommenting}
              activeOpacity={0.7}
            >
              {isCommenting ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Send size={18} color="white" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'white',
  },
  container: {
    flex: 1,
    backgroundColor: '#FAFBFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: 'white',
  },
  headerButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  headerPlaceholder: {
    width: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  postHeaderContainer: {
    backgroundColor: 'white',
    marginBottom: 8,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  postAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  postAvatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  },
  postUserInfo: {
    flex: 1,
  },
  postUser: {
    fontWeight: '700',
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 2,
  },
  postTime: {
    fontSize: 12,
    color: '#8B9AA7',
  },
  postContentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  postText: {
    fontSize: 18,
    lineHeight: 28,
    color: '#374151',
  },
  // -- Styles for new complaint section --
  complaintContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
  },
  complaintHeaderTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  complaintCategory: {
    fontWeight: '700',
    color: '#B45309',
    fontSize: 14,
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  complaintDescription: {
    fontSize: 15,
    lineHeight: 22,
    color: '#374151',
    marginTop: 8,
    marginBottom: 12,
  },
  complaintImage: {
    width: '100%',
    height: 180,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    marginBottom: 12,
  },
  complaintMap: {
    width: '100%',
    height: 150,
    borderRadius: 8,
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FAFBFC',
    gap: 8,
    marginTop: 20
  },
  commentsHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748B',
  },
  commentContainer: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  firstComment: {
    marginTop: 0,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#64748B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  commentAvatarText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  commentContent: {
    flex: 1,
  },
  commentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  commentUser: {
    fontWeight: '600',
    fontSize: 14,
    color: '#1F2937',
  },
  commentTime: {
    fontSize: 12,
    color: '#8B9AA7',
  },
  commentText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#374151',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
    backgroundColor: 'white',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#8B9AA7',
    textAlign: 'center',
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: 'white',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 20,
    color: '#1F2937',
    maxHeight: 100,
    marginRight: 12,
  },
  sendButton: {
    backgroundColor: '#10B981',
    padding: 10,
    borderRadius: 20,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  sendButtonDisabled: {
    backgroundColor: '#D1FAE5',
    shadowOpacity: 0,
    elevation: 0,
  },
});