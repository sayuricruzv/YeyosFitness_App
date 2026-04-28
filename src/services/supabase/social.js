import { supabase } from '../../config/supabase';

// ============================================
// PUBLICACIONES
// ============================================

export const getPosts = async () => {
  try {
    const { data, error } = await supabase
      .from('social_posts')
      .select(`
        *,
        profiles:user_id (full_name, email)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error getting posts:', error);
    return { success: false, error: error.message };
  }
};

export const getUserLike = async (postId, userId) => {
  try {
    const { data, error } = await supabase
      .from('post_reactions')
      .select('id')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return { success: true, liked: !!data };
  } catch (error) {
    return { success: false, liked: false };
  }
};

export const toggleLike = async (postId, userId) => {
  try {
    // Verificar si ya existe like
    const { data: existing } = await supabase
      .from('post_reactions')
      .select('id')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      // Quitar like
      const { error } = await supabase
        .from('post_reactions')
        .delete()
        .eq('id', existing.id);

      if (error) throw error;

      // Disminuir contador
      const { data: post } = await supabase
        .from('social_posts')
        .select('likes_count')
        .eq('id', postId)
        .single();

      await supabase
        .from('social_posts')
        .update({ likes_count: (post?.likes_count || 1) - 1 })
        .eq('id', postId);

      return { success: true, liked: false };
    } else {
      // Agregar like
      const { error } = await supabase
        .from('post_reactions')
        .insert({ post_id: postId, user_id: userId });

      if (error) throw error;

      // Aumentar contador
      const { data: post } = await supabase
        .from('social_posts')
        .select('likes_count')
        .eq('id', postId)
        .single();

      await supabase
        .from('social_posts')
        .update({ likes_count: (post?.likes_count || 0) + 1 })
        .eq('id', postId);

      return { success: true, liked: true };
    }
  } catch (error) {
    console.error('Error toggling like:', error);
    return { success: false, error: error.message };
  }
};

export const getComments = async (postId) => {
  try {
    const { data, error } = await supabase
      .from('post_comments')
      .select(`
        *,
        profiles:user_id (full_name, email)
      `)
      .eq('post_id', postId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    return { success: false, data: [] };
  }
};

export const addComment = async (postId, userId, comment) => {
  try {
    const { error } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        user_id: userId,
        comment: comment.trim(),
      });

    if (error) throw error;

    // Aumentar contador de comentarios
    const { data: post } = await supabase
      .from('social_posts')
      .select('comments_count')
      .eq('id', postId)
      .single();

    await supabase
      .from('social_posts')
      .update({ comments_count: (post?.comments_count || 0) + 1 })
      .eq('id', postId);

    return { success: true };
  } catch (error) {
    console.error('Error adding comment:', error);
    return { success: false };
  }
};

// ============================================
// ADMIN FUNCTIONS
// ============================================

export const createPost = async (postData) => {
  try {
    const { data, error } = await supabase
      .from('social_posts')
      .insert({
        user_id: postData.user_id,
        content: postData.content,
        media_url: postData.media_url,
        media_type: postData.media_type,
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error creating post:', error);
    return { success: false };
  }
};

export const updatePost = async (id, updates) => {
  try {
    const { error } = await supabase
      .from('social_posts')
      .update({
        content: updates.content,
        media_url: updates.media_url,
        media_type: updates.media_type,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error updating post:', error);
    return { success: false };
  }
};

export const deletePost = async (id) => {
  try {
    const { error } = await supabase
      .from('social_posts')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error deleting post:', error);
    return { success: false };
  }
};

export const uploadMedia = async (uri, type) => {
  try {
    const fileName = `${Date.now()}_${type}.${type === 'image' ? 'jpg' : 'mp4'}`;
    
    const formData = new FormData();
    formData.append('file', {
      uri,
      name: fileName,
      type: type === 'image' ? 'image/jpeg' : 'video/mp4',
    });

    const { data, error } = await supabase.storage
      .from('social_media')
      .upload(fileName, formData);

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('social_media')
      .getPublicUrl(fileName);

    return { success: true, url: publicUrl };
  } catch (error) {
    console.error('Error uploading media:', error);
    return { success: false };
  }
};