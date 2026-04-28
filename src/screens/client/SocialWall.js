import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Video } from 'expo-av';
import { getPosts, toggleLike, addComment, getComments, getUserLike } from '../../services/supabase/social';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../constants/colors';

const SocialWall = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentingPostId, setCommentingPostId] = useState(null);
  const [commentsMap, setCommentsMap] = useState({});
  const [showCommentsMap, setShowCommentsMap] = useState({});

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    try {
      setLoading(true);
      const result = await getPosts();
      
      if (result.success) {
        // Obtener likes del usuario para cada post
        const postsWithUserLike = await Promise.all(
          result.data.map(async (post) => {
            const likeResult = await getUserLike(post.id, user.id);
            return { ...post, userLiked: likeResult.liked };
          })
        );
        setPosts(postsWithUserLike);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      Alert.alert('Error', 'No se pudieron cargar las publicaciones');
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async (postId) => {
    if (commentsMap[postId]) return;
    
    const result = await getComments(postId);
    if (result.success) {
      setCommentsMap(prev => ({ ...prev, [postId]: result.data }));
    }
  };

  const handleLike = async (post) => {
    const result = await toggleLike(post.id, user.id);
    if (result.success) {
      setPosts(prev => prev.map(p =>
        p.id === post.id
          ? { ...p, likes_count: result.liked ? (p.likes_count || 0) + 1 : (p.likes_count || 1) - 1, userLiked: result.liked }
          : p
      ));
    }
  };

  const handleAddComment = async (postId) => {
    if (!commentText.trim()) return;
    
    const result = await addComment(postId, user.id, commentText);
    if (result.success) {
      setCommentText('');
      setCommentingPostId(null);
      // Recargar comentarios
      const commentsResult = await getComments(postId);
      if (commentsResult.success) {
        setCommentsMap(prev => ({ ...prev, [postId]: commentsResult.data }));
        setPosts(prev => prev.map(p =>
          p.id === postId ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p
        ));
      }
    }
  };

  const toggleComments = (postId) => {
    if (showCommentsMap[postId]) {
      setShowCommentsMap(prev => ({ ...prev, [postId]: false }));
    } else {
      setShowCommentsMap(prev => ({ ...prev, [postId]: true }));
      loadComments(postId);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPosts();
    setRefreshing(false);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Ahora mismo';
    if (minutes < 60) return `Hace ${minutes} min`;
    if (hours < 24) return `Hace ${hours} h`;
    if (days < 7) return `Hace ${days} días`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando comunidad...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.header}>
        <Text style={styles.headerTitle}>Comunidad Yeyos</Text>
        <Text style={styles.headerSubtitle}>¡Conéctate con la comunidad!</Text>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {posts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="images-outline" size={60} color={colors.lightGray} />
            <Text style={styles.emptyText}>No hay publicaciones aún</Text>
            <Text style={styles.emptySubtext}>¡Vuelve más tarde!</Text>
          </View>
        ) : (
          posts.map(post => (
            <View key={post.id} style={styles.postCard}>
              {/* Header del post */}
              <View style={styles.postHeader}>
                <View style={styles.authorAvatar}>
                  <Text style={styles.avatarText}>
                    {post.profiles?.full_name?.charAt(0)?.toUpperCase() || 'Y'}
                  </Text>
                </View>
                <View style={styles.postHeaderInfo}>
                  <Text style={styles.authorName}>
                    {post.profiles?.full_name || 'Yeyos Fitness'}
                  </Text>
                  <Text style={styles.postTime}>{formatDate(post.created_at)}</Text>
                </View>
              </View>

              {/* Contenido */}
              {post.content && (
                <Text style={styles.postContent}>{post.content}</Text>
              )}

              {/* Multimedia */}
              {post.media_url && post.media_type === 'image' && (
                <Image source={{ uri: post.media_url }} style={styles.mediaImage} resizeMode="cover" />
              )}

              {post.media_url && post.media_type === 'video' && (
                <Video
                  source={{ uri: post.media_url }}
                  style={styles.mediaVideo}
                  useNativeControls
                  resizeMode="cover"
                />
              )}

              {/* Stats */}
              <View style={styles.postStats}>
                <TouchableOpacity style={styles.statButton} onPress={() => handleLike(post)}>
                  <Ionicons
                    name={post.userLiked ? 'heart' : 'heart-outline'}
                    size={20}
                    color={post.userLiked ? colors.error : colors.darkGray}
                  />
                  <Text style={styles.statText}>{post.likes_count || 0}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.statButton} onPress={() => toggleComments(post.id)}>
                  <Ionicons name="chatbubble-outline" size={20} color={colors.darkGray} />
                  <Text style={styles.statText}>{post.comments_count || 0}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.statButton}>
                  <Ionicons name="share-social-outline" size={20} color={colors.darkGray} />
                  <Text style={styles.statText}>Compartir</Text>
                </TouchableOpacity>
              </View>

              {/* Comentarios */}
              {showCommentsMap[post.id] && (
                <View style={styles.commentsSection}>
                  {commentsMap[post.id]?.length === 0 ? (
                    <Text style={styles.noCommentsText}>No hay comentarios aún. ¡Sé el primero!</Text>
                  ) : (
                    commentsMap[post.id]?.map(comment => (
                      <View key={comment.id} style={styles.commentItem}>
                        <View style={styles.commentAvatar}>
                          <Text style={styles.commentAvatarText}>
                            {comment.profiles?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                          </Text>
                        </View>
                        <View style={styles.commentContent}>
                          <Text style={styles.commentAuthor}>
                            {comment.profiles?.full_name || 'Usuario'}
                          </Text>
                          <Text style={styles.commentText}>{comment.comment}</Text>
                          <Text style={styles.commentTime}>{formatDate(comment.created_at)}</Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              )}

              {/* Input para comentar */}
              {commentingPostId === post.id && (
                <View style={styles.commentInputContainer}>
                  <TextInput
                    style={styles.commentInput}
                    placeholder="Escribe un comentario..."
                    value={commentText}
                    onChangeText={setCommentText}
                    multiline
                  />
                  <TouchableOpacity onPress={() => handleAddComment(post.id)}>
                    <Ionicons name="send" size={24} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              )}

              {commentingPostId !== post.id && (
                <TouchableOpacity
                  style={styles.addCommentButton}
                  onPress={() => setCommentingPostId(post.id)}
                >
                  <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                  <Text style={styles.addCommentText}>Agregar comentario</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}

        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: colors.darkGray },
  header: { padding: 20, paddingTop: 50, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: colors.white },
  headerSubtitle: { fontSize: 14, color: colors.white, opacity: 0.9, marginTop: 5 },
  content: { flex: 1, padding: 15 },
  emptyContainer: { alignItems: 'center', padding: 50 },
  emptyText: { fontSize: 18, fontWeight: 'bold', color: colors.darkGray, marginTop: 20 },
  emptySubtext: { fontSize: 14, color: colors.darkGray, marginTop: 8 },
  postCard: { backgroundColor: colors.white, borderRadius: 15, marginBottom: 15, overflow: 'hidden', elevation: 2 },
  postHeader: { flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: colors.lightGray },
  authorAvatar: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 18, fontWeight: 'bold', color: colors.white },
  postHeaderInfo: { marginLeft: 12, flex: 1 },
  authorName: { fontSize: 16, fontWeight: 'bold', color: colors.dark },
  postTime: { fontSize: 12, color: colors.darkGray, marginTop: 2 },
  postContent: { fontSize: 14, color: colors.darkGray, paddingHorizontal: 15, paddingTop: 8, lineHeight: 20 },
  mediaImage: { width: '100%', height: 200, marginTop: 10 },
  mediaVideo: { width: '100%', height: 200, marginTop: 10 },
  postStats: { flexDirection: 'row', paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.lightGray },
  statButton: { flexDirection: 'row', alignItems: 'center', marginRight: 20 },
  statText: { marginLeft: 5, fontSize: 14, color: colors.darkGray },
  commentsSection: { paddingHorizontal: 15, paddingBottom: 10, backgroundColor: colors.background },
  commentItem: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-start' },
  commentAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.secondary, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  commentAvatarText: { fontSize: 12, fontWeight: 'bold', color: colors.white },
  commentContent: { flex: 1, backgroundColor: colors.white, borderRadius: 12, padding: 10 },
  commentAuthor: { fontSize: 12, fontWeight: 'bold', color: colors.dark, marginBottom: 2 },
  commentText: { fontSize: 13, color: colors.darkGray },
  commentTime: { fontSize: 10, color: colors.lightGray, marginTop: 4 },
  noCommentsText: { textAlign: 'center', color: colors.darkGray, padding: 20 },
  commentInputContainer: { flexDirection: 'row', alignItems: 'center', padding: 12, borderTopWidth: 1, borderTopColor: colors.lightGray, gap: 10 },
  commentInput: { flex: 1, backgroundColor: colors.background, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 8, fontSize: 14 },
  addCommentButton: { flexDirection: 'row', alignItems: 'center', padding: 12, borderTopWidth: 1, borderTopColor: colors.lightGray },
  addCommentText: { marginLeft: 8, fontSize: 14, color: colors.primary },
});

export default SocialWall;