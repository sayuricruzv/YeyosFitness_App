import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';

const RewardsManagement = () => {
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingReward, setEditingReward] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    cost: '',
    stock: '',
    category: 'product',
    image_url: '',
  });

  useEffect(() => {
    loadRewards();
  }, []);

  const loadRewards = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rewards')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRewards(data || []);
    } catch (error) {
      console.error('Error cargando recompensas:', error);
      Alert.alert('Error', 'No se pudieron cargar las recompensas');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name || !formData.cost) {
      Alert.alert('Error', 'Nombre y costo son obligatorios');
      return;
    }

    try {
      if (editingReward) {
        const { error } = await supabase
          .from('rewards')
          .update({
            name: formData.name,
            description: formData.description,
            cost: parseInt(formData.cost),
            stock: parseInt(formData.stock) || 0,
            category: formData.category,
            image_url: formData.image_url,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingReward.id);

        if (error) throw error;
        Alert.alert('Éxito', 'Recompensa actualizada');
      } else {
        const { error } = await supabase
          .from('rewards')
          .insert({
            name: formData.name,
            description: formData.description,
            cost: parseInt(formData.cost),
            stock: parseInt(formData.stock) || 0,
            category: formData.category,
            image_url: formData.image_url,
          });

        if (error) throw error;
        Alert.alert('Éxito', 'Recompensa creada');
      }

      setModalVisible(false);
      resetForm();
      loadRewards();
    } catch (error) {
      console.error('Error guardando:', error);
      Alert.alert('Error', 'No se pudo guardar');
    }
  };

  const handleDelete = async (reward) => {
    Alert.alert(
      'Eliminar recompensa',
      `¿Seguro que quieres eliminar "${reward.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('rewards')
                .delete()
                .eq('id', reward.id);

              if (error) throw error;
              Alert.alert('Éxito', 'Recompensa eliminada');
              loadRewards();
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar');
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      cost: '',
      stock: '',
      category: 'product',
      image_url: '',
    });
    setEditingReward(null);
  };

  const openEditModal = (reward) => {
    setEditingReward(reward);
    setFormData({
      name: reward.name,
      description: reward.description || '',
      cost: reward.cost.toString(),
      stock: reward.stock?.toString() || '0',
      category: reward.category || 'product',
      image_url: reward.image_url || '',
    });
    setModalVisible(true);
  };

  const getCategoryName = (category) => {
    switch (category) {
      case 'product': return 'Producto';
      case 'drink': return 'Bebida';
      case 'experience': return 'Experiencia';
      default: return 'Otro';
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando recompensas...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Gestión de Recompensas</Text>
        <TouchableOpacity onPress={() => {
          resetForm();
          setModalVisible(true);
        }}>
          <Ionicons name="add-circle" size={28} color={colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>Catálogo de Recompensas</Text>
        <Text style={styles.sectionSubtitle}>
          Los clientes canjean sus monedas por estas recompensas
        </Text>

        {rewards.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="gift-outline" size={60} color={colors.lightGray} />
            <Text style={styles.emptyText}>No hay recompensas</Text>
            <Text style={styles.emptySubtext}>Presiona + para agregar tu primera recompensa</Text>
          </View>
        ) : (
          rewards.map(reward => (
            <View key={reward.id} style={styles.rewardCard}>
              <View style={styles.cardHeader}>
                <View style={styles.rewardInfo}>
                  <View style={styles.rewardIcon}>
                    <Ionicons name="gift" size={24} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={styles.rewardName}>{reward.name}</Text>
                    <Text style={styles.rewardCategory}>{getCategoryName(reward.category)}</Text>
                  </View>
                </View>
                <View style={styles.cardActions}>
                  <TouchableOpacity onPress={() => openEditModal(reward)}>
                    <Ionicons name="pencil" size={20} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(reward)}>
                    <Ionicons name="trash" size={20} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.rewardDescription}>{reward.description || 'Sin descripción'}</Text>

              <View style={styles.rewardDetails}>
                <View style={styles.detailBadge}>
                  <Ionicons name="cash" size={16} color={colors.warning} />
                  <Text style={styles.detailText}>{reward.cost} monedas</Text>
                </View>
                <View style={styles.detailBadge}>
                  <Ionicons name="cube" size={16} color={colors.info} />
                  <Text style={styles.detailText}>Stock: {reward.stock ?? 'Ilimitado'}</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal para crear/editar recompensa */}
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
                {editingReward ? 'Editar Recompensa' : 'Nueva Recompensa'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.darkGray} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Text style={styles.inputLabel}>Nombre *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Proteína de vainilla"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
              />

              <Text style={styles.inputLabel}>Descripción</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Descripción de la recompensa"
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
                numberOfLines={3}
              />

              <Text style={styles.inputLabel}>Costo (monedas) *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 100"
                value={formData.cost}
                onChangeText={(text) => setFormData({ ...formData, cost: text })}
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Stock (dejar vacío para ilimitado)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 10"
                value={formData.stock}
                onChangeText={(text) => setFormData({ ...formData, stock: text })}
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Categoría</Text>
              <View style={styles.categoryOptions}>
                <TouchableOpacity
                  style={[
                    styles.categoryOption,
                    formData.category === 'product' && styles.categoryOptionSelected,
                  ]}
                  onPress={() => setFormData({ ...formData, category: 'product' })}
                >
                  <Text style={[
                    styles.categoryOptionText,
                    formData.category === 'product' && styles.categoryOptionTextSelected,
                  ]}>Producto</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.categoryOption,
                    formData.category === 'drink' && styles.categoryOptionSelected,
                  ]}
                  onPress={() => setFormData({ ...formData, category: 'drink' })}
                >
                  <Text style={[
                    styles.categoryOptionText,
                    formData.category === 'drink' && styles.categoryOptionTextSelected,
                  ]}>Bebida</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.categoryOption,
                    formData.category === 'experience' && styles.categoryOptionSelected,
                  ]}
                  onPress={() => setFormData({ ...formData, category: 'experience' })}
                >
                  <Text style={[
                    styles.categoryOptionText,
                    formData.category === 'experience' && styles.categoryOptionTextSelected,
                  ]}>Experiencia</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>URL de imagen (opcional)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                value={formData.image_url}
                onChangeText={(text) => setFormData({ ...formData, image_url: text })}
              />

              <CustomButton
                title={editingReward ? "Actualizar" : "Crear Recompensa"}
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
  header: { backgroundColor: colors.primary, padding: 20, paddingTop: 50, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.white },
  content: { flex: 1, padding: 15 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primaryDark, marginBottom: 5 },
  sectionSubtitle: { fontSize: 14, color: colors.darkGray, marginBottom: 15 },
  emptyContainer: { alignItems: 'center', padding: 50 },
  emptyText: { fontSize: 16, color: colors.darkGray, marginTop: 10 },
  emptySubtext: { fontSize: 14, color: colors.lightGray, marginTop: 5, textAlign: 'center' },
  rewardCard: { backgroundColor: colors.white, borderRadius: 12, padding: 15, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  rewardInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rewardIcon: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: colors.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  rewardName: { fontSize: 16, fontWeight: 'bold', color: colors.dark },
  rewardCategory: { fontSize: 12, color: colors.darkGray, marginTop: 2 },
  cardActions: { flexDirection: 'row', gap: 15 },
  rewardDescription: { fontSize: 14, color: colors.darkGray, marginBottom: 12 },
  rewardDetails: { flexDirection: 'row', gap: 15 },
  detailBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 15 },
  detailText: { fontSize: 12, color: colors.darkGray, marginLeft: 5 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: colors.white, borderRadius: 20, padding: 20, width: '90%', maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primaryDark },
  inputLabel: { fontSize: 14, fontWeight: '500', color: colors.dark, marginBottom: 5, marginTop: 15 },
  input: { borderWidth: 1, borderColor: colors.lightGray, borderRadius: 10, padding: 12, fontSize: 16 },
  textArea: { height: 80, textAlignVertical: 'top' },
  categoryOptions: { flexDirection: 'row', gap: 10, marginTop: 5 },
  categoryOption: { flex: 1, borderWidth: 1, borderColor: colors.lightGray, borderRadius: 10, padding: 10, alignItems: 'center' },
  categoryOptionSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  categoryOptionText: { fontSize: 14, color: colors.dark },
  categoryOptionTextSelected: { color: colors.white },
  saveButton: { marginTop: 25, marginBottom: 20 },
});

export default RewardsManagement;