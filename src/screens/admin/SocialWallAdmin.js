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
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Video } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import { getPosts, createPost, updatePost, deletePost, uploadMedia } from '../../services/supabase/social';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';

const SocialWallAdmin = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    content: '',
    media_type: 'text',
    media_url: '',
  });

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    try {
      setLoading(true);
      const result = await getPosts();
      if (result.success) {
        setPosts(result.data);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      Alert.alert('Error', 'No se pudieron cargar las publicaciones');
    } finally {
      setLoading(false);
    }
  };

  const pickMedia = async () => {
    Alert.alert(
      'Seleccionar medio',
      '¿Qué quieres subir?',
      [
        { text: 'Imagen', onPress: () => pickImage() },
        { text: 'Video', onPress: () => pickVideo() },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      await uploadToStorage(result.assets[0].uri, 'image');
    }
  };

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      await uploadToStorage(result.assets[0].uri, 'video');
    }
  };

  const uploadToStorage = async (uri, type) => {
    setUploading(true);
    const result = await uploadMedia(uri, type);
    if (result.success) {
      setFormData(prev => ({ ...prev, media_url: result.url, media_type: type }));
      Alert.alert('Éxito', 'Archivo subido correctamente');
    } else {
      Alert.alert('Error', 'No se pudo subir el archivo');
    }
    setUploading(false);
  };

  const handleSave = async () => {
    if (!formData.content && !formData.media_url) {
      Alert.alert('Error', 'Agrega contenido o un archivo multimedia');
      return;
    }

    if (editingPost) {
      const result = await updatePost(editingPost.id, {
        content: formData.content,
        media_url: formData.media_url,
        media_type: formData.media_type,
      });
      if (result.success) {
        Alert.alert('Éxito', 'Publicación actualizada');
      } else {
        Alert.alert('Error', 'No se pudo actualizar');
      }
    } else {
      const result = await createPost({
        user_id: user.id,
        content: formData.content,
        media_url: formData.media_url,
        media_type: formData.media_type,
      });
      if (result.success) {
        Alert.alert('Éxito', 'Publicación creada');
      } else {
        Alert.alert('Error', 'No se pudo crear');
      }
    }

    setModalVisible(false);
    resetForm();
    loadPosts();
  };

  const handleDelete = (post) => {
    Alert.alert(
      'Eliminar publicación',
      `¿Seguro que quieres eliminar esta publicación?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const result = await deletePost(post.id);
            if (result.success) {
              Alert.alert('Éxito', 'Publicación eliminada');
              loadPosts();
            } else {
              Alert.alert('Error', 'No se pudo eliminar');
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      content: '',
      media_type: 'text',
      media_url: '',
    });
    setEditingPost(null);
  };

  const openEditModal = (post) => {
    setEditingPost(post);
    setFormData({
      content: post.content || '',
      media_type: post.media_type || 'text',
      media_url: post.media_url || '',
    });
    setModalVisible(true);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando publicaciones...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.header}>
        <Text style={styles.headerTitle}>Muro Social</Text>
        <Text style={styles.headerSubtitle}>Administra el contenido de la comunidad</Text>
      </LinearGradient>

      {/* Botón crear publicación */}
      <TouchableOpacity style={styles.createButton} onPress={() => {
        resetForm();
        setModalVisible(true);
      }}>
        <LinearGradient colors={['#FF6B35', '#FF8E53']} style={styles.createGradient}>
          <Ionicons name="add-circle" size={24} color={colors.white} />
          <Text style={styles.createButtonText}>Nueva Publicación</Text>
        </LinearGradient>
      </TouchableOpacity>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadPosts(); setRefreshing(false); }} />
        }
      >
        {posts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="images-outline" size={60} color={colors.lightGray} />
            <Text style={styles.emptyText}>No hay publicaciones</Text>
            <Text style={styles.emptySubtext}>Presiona "Nueva Publicación" para crear tu primera publicación</Text>
          </View>
        ) : (
          posts.map(post => (
            <View key={post.id} style={styles.postCard}>
              <View style={styles.cardHeader}>
                <View style={styles.postInfo}>
                  <View style={styles.postIcon}>
                    {post.media_type === 'video' ? (
                      <Ionicons name="videocam" size={20} color={colors.primary} />
                    ) : post.media_type === 'image' ? (
                      <Ionicons name="image" size={20} color={colors.primary} />
                    ) : (
                      <Ionicons name="text" size={20} color={colors.primary} />
                    )}
                  </View>
                  <View>
                    <Text style={styles.postDate}>{formatDate(post.created_at)}</Text>
                  </View>
                </View>
                <View style={styles.cardActions}>
                  <TouchableOpacity onPress={() => openEditModal(post)}>
                    <Ionicons name="pencil" size={20} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(post)}>
                    <Ionicons name="trash" size={20} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>

              {post.content ? <Text style={styles.postContent}>{post.content}</Text> : null}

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

              <View style={styles.postStats}>
                <View style={styles.statItem}>
                  <Ionicons name="heart" size={16} color={colors.error} />
                  <Text style={styles.statText}>{post.likes_count || 0} likes</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="chatbubble" size={16} color={colors.darkGray} />
                  <Text style={styles.statText}>{post.comments_count || 0} comentarios</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal para crear/editar publicación */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingPost ? 'Editar Publicación' : 'Nueva Publicación'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.darkGray} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Text style={styles.inputLabel}>Contenido</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Escribe algo motivador..."
                value={formData.content}
                onChangeText={(text) => setFormData({ ...formData, content: text })}
                multiline
                numberOfLines={4}
              />

              <Text style={styles.inputLabel}>Multimedia (opcional)</Text>
              <TouchableOpacity style={styles.mediaButton} onPress={pickMedia} disabled={uploading}>
                <Ionicons name="cloud-upload" size={24} color={colors.primary} />
                <Text style={styles.mediaButtonText}>
                  {uploading ? 'Subiendo...' : formData.media_url ? 'Cambiar archivo' : 'Seleccionar imagen/video'}
                </Text>
              </TouchableOpacity>

              {formData.media_url && formData.media_type === 'image' && (
                <Image source={{ uri: formData.media_url }} style={styles.previewImage} />
              )}

              {formData.media_url && formData.media_type === 'video' && (
                <Video
                  source={{ uri: formData.media_url }}
                  style={styles.previewVideo}
                  useNativeControls
                  resizeMode="cover"
                />
              )}

              <CustomButton
                title={editingPost ? "Actualizar" : "Publicar"}
                onPress={handleSave}
                style={styles.saveButton}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  createButton: { margin: 15 },
  createGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 25, gap: 10 },
  createButtonText: { fontSize: 16, fontWeight: 'bold', color: colors.white },
  content: { flex: 1, paddingHorizontal: 15 },
  emptyContainer: { alignItems: 'center', padding: 50 },
  emptyText: { fontSize: 16, color: colors.darkGray, marginTop: 10 },
  emptySubtext: { fontSize: 14, color: colors.lightGray, marginTop: 5, textAlign: 'center' },
  postCard: { backgroundColor: colors.white, borderRadius: 12, padding: 15, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  postInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  postIcon: { width: 35, height: 35, borderRadius: 17.5, backgroundColor: colors.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  postDate: { fontSize: 11, color: colors.darkGray },
  cardActions: { flexDirection: 'row', gap: 15 },
  postContent: { fontSize: 14, color: colors.darkGray, marginBottom: 10, lineHeight: 20 },
  mediaImage: { width: '100%', height: 200, borderRadius: 10, marginBottom: 10 },
  mediaVideo: { width: '100%', height: 200, borderRadius: 10, marginBottom: 10 },
  postStats: { flexDirection: 'row', gap: 20, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.lightGray },
  statItem: { flexDirection: 'row', alignItems: 'center' },
  statText: { fontSize: 12, color: colors.darkGray, marginLeft: 5 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: colors.white, borderRadius: 20, padding: 20, width: '90%', maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primaryDark },
  inputLabel: { fontSize: 14, fontWeight: '500', color: colors.dark, marginBottom: 5, marginTop: 15 },
  input: { borderWidth: 1, borderColor: colors.lightGray, borderRadius: 10, padding: 12, fontSize: 16 },
  textArea: { height: 100, textAlignVertical: 'top' },
  mediaButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 10, padding: 12, marginTop: 5, borderStyle: 'dashed' },
  mediaButtonText: { fontSize: 14, color: colors.primary, marginLeft: 8 },
  previewImage: { width: '100%', height: 150, borderRadius: 10, marginTop: 10 },
  previewVideo: { width: '100%', height: 150, borderRadius: 10, marginTop: 10 },
  saveButton: { marginTop: 25, marginBottom: 20 },
});

export default SocialWallAdmin;