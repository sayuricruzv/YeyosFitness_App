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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';

const ScheduleManagement = () => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    schedule_date: '',
    schedule_time: '',
    duration_minutes: '60',
    max_capacity: '20',
  });

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .order('schedule_date', { ascending: true });

      if (error) throw error;
      setClasses(data || []);
    } catch (error) {
      console.error('Error cargando clases:', error);
      Alert.alert('Error', 'No se pudieron cargar las clases');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.title || !formData.schedule_date || !formData.schedule_time) {
      Alert.alert('Error', 'Completa los campos obligatorios');
      return;
    }

    try {
      if (editingClass) {
        // Actualizar clase existente
        const { error } = await supabase
          .from('classes')
          .update({
            title: formData.title,
            description: formData.description,
            schedule_date: formData.schedule_date,
            schedule_time: formData.schedule_time,
            duration_minutes: parseInt(formData.duration_minutes),
            max_capacity: parseInt(formData.max_capacity),
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingClass.id);

        if (error) throw error;
        Alert.alert('Éxito', 'Clase actualizada correctamente');
      } else {
        // Crear nueva clase
        const { error } = await supabase
          .from('classes')
          .insert({
            title: formData.title,
            description: formData.description,
            schedule_date: formData.schedule_date,
            schedule_time: formData.schedule_time,
            duration_minutes: parseInt(formData.duration_minutes),
            max_capacity: parseInt(formData.max_capacity),
            current_bookings: 0,
            status: 'active',
          });

        if (error) throw error;
        Alert.alert('Éxito', 'Clase creada correctamente');
      }

      setModalVisible(false);
      resetForm();
      loadClasses();
    } catch (error) {
      console.error('Error guardando clase:', error);
      Alert.alert('Error', 'No se pudo guardar la clase');
    }
  };

  const handleDelete = async (classItem) => {
    Alert.alert(
      'Eliminar clase',
      `¿Seguro que quieres eliminar "${classItem.title}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('classes')
                .delete()
                .eq('id', classItem.id);

              if (error) throw error;
              Alert.alert('Éxito', 'Clase eliminada');
              loadClasses();
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar la clase');
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      schedule_date: '',
      schedule_time: '',
      duration_minutes: '60',
      max_capacity: '20',
    });
    setEditingClass(null);
  };

  const openEditModal = (classItem) => {
    setEditingClass(classItem);
    setFormData({
      title: classItem.title,
      description: classItem.description || '',
      schedule_date: classItem.schedule_date,
      schedule_time: classItem.schedule_time,
      duration_minutes: classItem.duration_minutes.toString(),
      max_capacity: classItem.max_capacity.toString(),
    });
    setModalVisible(true);
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando horarios...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Gestión de Horarios</Text>
        <TouchableOpacity onPress={() => {
          resetForm();
          setModalVisible(true);
        }}>
          <Ionicons name="add-circle" size={28} color={colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>Clases Programadas</Text>
        
        {classes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={60} color={colors.lightGray} />
            <Text style={styles.emptyText}>No hay clases programadas</Text>
            <Text style={styles.emptySubtext}>Presiona + para crear una nueva clase</Text>
          </View>
        ) : (
          classes.map(classItem => (
            <View key={classItem.id} style={styles.classCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.classTitle}>{classItem.title}</Text>
                <View style={styles.cardActions}>
                  <TouchableOpacity onPress={() => openEditModal(classItem)}>
                    <Ionicons name="pencil" size={20} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(classItem)}>
                    <Ionicons name="trash" size={20} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
              
              <Text style={styles.classDescription}>{classItem.description || 'Sin descripción'}</Text>
              
              <View style={styles.classDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="calendar" size={16} color={colors.darkGray} />
                  <Text style={styles.detailText}>
                    {new Date(classItem.schedule_date).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="time" size={16} color={colors.darkGray} />
                  <Text style={styles.detailText}>{classItem.schedule_time}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="hourglass" size={16} color={colors.darkGray} />
                  <Text style={styles.detailText}>{classItem.duration_minutes} min</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="people" size={16} color={colors.darkGray} />
                  <Text style={styles.detailText}>
                    Cupos: {classItem.current_bookings}/{classItem.max_capacity}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal para crear/editar clase */}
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
                {editingClass ? 'Editar Clase' : 'Nueva Clase'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.darkGray} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Text style={styles.inputLabel}>Título *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: Yoga Matutino"
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
              />

              <Text style={styles.inputLabel}>Descripción</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Descripción de la clase"
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
                numberOfLines={3}
              />

              <Text style={styles.inputLabel}>Fecha * (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 2024-12-25"
                value={formData.schedule_date}
                onChangeText={(text) => setFormData({ ...formData, schedule_date: text })}
              />

              <Text style={styles.inputLabel}>Hora * (HH:MM:SS)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 09:00:00"
                value={formData.schedule_time}
                onChangeText={(text) => setFormData({ ...formData, schedule_time: text })}
              />

              <Text style={styles.inputLabel}>Duración (minutos)</Text>
              <TextInput
                style={styles.input}
                placeholder="60"
                value={formData.duration_minutes}
                onChangeText={(text) => setFormData({ ...formData, duration_minutes: text })}
                keyboardType="numeric"
              />

              <Text style={styles.inputLabel}>Capacidad máxima</Text>
              <TextInput
                style={styles.input}
                placeholder="20"
                value={formData.max_capacity}
                onChangeText={(text) => setFormData({ ...formData, max_capacity: text })}
                keyboardType="numeric"
              />

              <CustomButton
                title={editingClass ? "Actualizar" : "Crear Clase"}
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
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primaryDark, marginBottom: 15 },
  emptyContainer: { alignItems: 'center', padding: 50 },
  emptyText: { fontSize: 16, color: colors.darkGray, marginTop: 10 },
  emptySubtext: { fontSize: 14, color: colors.lightGray, marginTop: 5, textAlign: 'center' },
  classCard: { backgroundColor: colors.white, borderRadius: 12, padding: 15, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  classTitle: { fontSize: 18, fontWeight: 'bold', color: colors.dark },
  cardActions: { flexDirection: 'row', gap: 15 },
  classDescription: { fontSize: 14, color: colors.darkGray, marginBottom: 12 },
  classDetails: { marginTop: 8 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  detailText: { fontSize: 13, color: colors.darkGray, marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: colors.white, borderRadius: 20, padding: 20, width: '90%', maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primaryDark },
  inputLabel: { fontSize: 14, fontWeight: '500', color: colors.dark, marginBottom: 5, marginTop: 15 },
  input: { borderWidth: 1, borderColor: colors.lightGray, borderRadius: 10, padding: 12, fontSize: 16 },
  textArea: { height: 80, textAlignVertical: 'top' },
  saveButton: { marginTop: 25, marginBottom: 20 },
});

export default ScheduleManagement;