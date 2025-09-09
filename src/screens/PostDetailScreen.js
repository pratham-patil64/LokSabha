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
  SafeAreaView
} from 'react-native';
import { doc, getDoc, collection, query, where, onSnapshot, addDoc, serverTimestamp, updateDoc, increment, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthContext } from '../context/AuthContext';
import { ArrowLeft, Send } from 'lucide-react-native';

export default function PostDetailScreen({ route, navigation }) {
  const { postId } = route.params;
  const { user } = useContext(AuthContext);

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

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
    const q = query(collection(db, 'comments'), where('postId', '==', postId), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const commentsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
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
      }
  };

  const renderComment = ({ item }) => (
    <View style={styles.commentContainer}>
      <Text style={styles.commentUser}>{item.userName}</Text>
      <Text style={styles.commentText}>{item.text}</Text>
    </View>
  );

  // FIX: Wrapped post.userName and post.text in <Text> components
  const PostHeader = () => (
  post ? (
    <View style={styles.postHeaderContainer}>
      <Text style={styles.postUser}>{post.userName}</Text>
      <Text style={styles.postText}>{post.text}</Text>
    </View>
  ) : null
);

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.container}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 25}
      >
          <View style={styles.header}>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                  <ArrowLeft size={24} color="#1F2937" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Post</Text>
          </View>

          {loading ? (
              <ActivityIndicator style={{marginTop: 20}} size="large" color="#10B981" />
          ) : (
              <FlatList
                  data={comments}
                  keyExtractor={item => item.id}
                  ListHeaderComponent={<PostHeader />}
                  renderItem={renderComment}
                  ListEmptyComponent={<Text style={styles.emptyText}>No comments yet. Be the first to reply!</Text>}
                  contentContainerStyle={{ flexGrow: 1 }}
              />
          )}
          
          <View style={styles.inputContainer}>
              <TextInput
                  style={styles.textInput}
                  placeholder="Write a comment..."
                  value={newComment}
                  onChangeText={setNewComment}
                  multiline
              />
              <TouchableOpacity style={styles.sendButton} onPress={handleAddComment}>
                  <Send size={20} color="white" />
              </TouchableOpacity>
          </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: 'white' },
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', backgroundColor: 'white' },
    headerTitle: { fontSize: 18, fontWeight: '600', marginLeft: 16 },
    postHeaderContainer: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
    postUser: { fontWeight: 'bold', fontSize: 16, color: '#1F2937', marginBottom: 8 },
    postText: { fontSize: 18, lineHeight: 26, color: '#374151' },
    commentContainer: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    commentUser: { fontWeight: '600', marginBottom: 4, color: '#1F2937' },
    commentText: { color: '#374151' },
    emptyText: { textAlign: 'center', marginTop: 30, color: '#6B7280' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', padding: 8, borderTopWidth: 1, borderTopColor: '#E5E7EB', backgroundColor: 'white' },
    textInput: { flex: 1, backgroundColor: '#F3F4F6', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, maxHeight: 100 },
    sendButton: { backgroundColor: '#10B981', padding: 10, borderRadius: 25, marginLeft: 8 }
});