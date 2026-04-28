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

const Memberships = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [membershipType, setMembershipType] = useState('month');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, membership_type, membership_expires_at, role')
        .eq('role', 'client')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error cargando usuarios:', error);
      Alert.alert('Error', 'No se pudieron cargar los clientes');
    } finally {
      setLoading(false);
    }
  };

  const calculateExpirationDate = (type) => {
    const date = new Date();
    switch (type) {
      case 'day':
        date.setDate(date.getDate() + 1);
        break;
      case 'week':
        date.setDate(date.getDate() + 7);
        break;
      case 'month':
        date.setMonth(date.getMonth() + 1);
        break;
      default:
        date.setMonth(date.getMonth() + 1);
    }
    return date.toISOString();
  };

  const getMembershipName = (type) => {
    switch (type) {
      case 'day': return 'Día';
      case 'week': return 'Semana';
      case 'month': return 'Mes';
      default: return 'No asignada';
    }
  };

  const assignMembership = async () => {
    if (!selectedUser) return;

    setSaving(true);
    try {
      const expiresAt = calculateExpirationDate(membershipType);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          membership_type: membershipType,
          membership_expires_at: expiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedUser.id);

      if (error) throw error;

      Alert.alert('Éxito', `Membresía ${getMembershipName(membershipType)} asignada a ${selectedUser.full_name}`);
      setModalVisible(false);
      setSelectedUser(null);
      loadUsers();
    } catch (error) {
      console.error('Error asignando membresía:', error);
      Alert.alert('Error', 'No se pudo asignar la membresía');
    } finally {
      setSaving(false);
    }
  };

  const cancelMembership = async (user) => {
    Alert.alert(
      'Cancelar membresía',
      `¿Seguro que quieres cancelar la membresía de ${user.full_name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cancelar membresía',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('profiles')
                .update({
                  membership_type: null,
                  membership_expires_at: null,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', user.id);

              if (error) throw error;
              Alert.alert('Éxito', 'Membresía cancelada');
              loadUsers();
            } catch (error) {
              Alert.alert('Error', 'No se pudo cancelar la membresía');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No asignada';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES');
  };

  const isExpired = (expiresAt) => {
    if (!expiresAt) return true;
    return new Date(expiresAt) < new Date();
  };

  const getStatusBadge = (user) => {
    if (!user.membership_type) {
      return { text: 'Sin membresía', color: colors.error };
    }
    if (isExpired(user.membership_expires_at)) {
      return { text: 'Expirada', color: colors.warning };
    }
    return { text: 'Activa', color: colors.success };
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando clientes...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Gestión de Membresías</Text>
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>Clientes</Text>
        <Text style={styles.sectionSubtitle}>
          Asigna, renueva o cancela membresías
        </Text>

        {users.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={60} color={colors.lightGray} />
            <Text style={styles.emptyText}>No hay clientes registrados</Text>
          </View>
        ) : (
          users.map(user => {
            const status = getStatusBadge(user);
            return (
              <View key={user.id} style={styles.userCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.userInfo}>
                    <View style={styles.userAvatar}>
                      <Text style={styles.avatarText}>
                        {user.full_name?.charAt(0)?.toUpperCase() || '?'}
                      </Text>
                    </View>
                    <View>
                      <Text style={styles.userName}>{user.full_name || 'Sin nombre'}</Text>
                      <Text style={styles.userEmail}>{user.email}</Text>
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: status.color + '20' }]}>
                    <Text style={[styles.statusText, { color: status.color }]}>
                      {status.text}
                    </Text>
                  </View>
                </View>

                <View style={styles.membershipInfo}>
                  <View style={styles.infoRow}>
                    <Ionicons name="card" size={16} color={colors.darkGray} />
                    <Text style={styles.infoLabel}>Membresía:</Text>
                    <Text style={styles.infoValue}>
                      {getMembershipName(user.membership_type) || 'No asignada'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="calendar" size={16} color={colors.darkGray} />
                    <Text style={styles.infoLabel}>Vence:</Text>
                    <Text style={styles.infoValue}>
                      {formatDate(user.membership_expires_at)}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.assignButton]}
                    onPress={() => {
                      setSelectedUser(user);
                      setMembershipType(user.membership_type || 'month');
                      setModalVisible(true);
                    }}
                  >
                    <Ionicons name="create" size={18} color={colors.white} />
                    <Text style={styles.actionButtonText}>Asignar</Text>
                  </TouchableOpacity>
                  
                  {user.membership_type && (
                    <TouchableOpacity
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={() => cancelMembership(user)}
                    >
                      <Ionicons name="close" size={18} color={colors.white} />
                      <Text style={styles.actionButtonText}>Cancelar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Modal para asignar membresía */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Asignar Membresía</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.darkGray} />
              </TouchableOpacity>
            </View>

            {selectedUser && (
              <>
                <Text style={styles.modalUser}>{selectedUser.full_name}</Text>
                <Text style={styles.modalEmail}>{selectedUser.email}</Text>

                <Text style={styles.inputLabel}>Tipo de membresía</Text>
                <View style={styles.membershipOptions}>
                  <TouchableOpacity
                    style={[
                      styles.membershipOption,
                      membershipType === 'day' && styles.membershipOptionSelected,
                    ]}
                    onPress={() => setMembershipType('day')}
                  >
                    <Text style={[
                      styles.membershipOptionText,
                      membershipType === 'day' && styles.membershipOptionTextSelected,
                    ]}>Día (24h)</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.membershipOption,
                      membershipType === 'week' && styles.membershipOptionSelected,
                    ]}
                    onPress={() => setMembershipType('week')}
                  >
                    <Text style={[
                      styles.membershipOptionText,
                      membershipType === 'week' && styles.membershipOptionTextSelected,
                    ]}>Semana (7 días)</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.membershipOption,
                      membershipType === 'month' && styles.membershipOptionSelected,
                    ]}
                    onPress={() => setMembershipType('month')}
                  >
                    <Text style={[
                      styles.membershipOptionText,
                      membershipType === 'month' && styles.membershipOptionTextSelected,
                    ]}>Mes (30 días)</Text>
                  </TouchableOpacity>
                </View>

                <CustomButton
                  title={saving ? "Asignando..." : "Asignar Membresía"}
                  onPress={assignMembership}
                  loading={saving}
                  style={styles.saveButton}
                />
              </>
            )}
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
  header: { backgroundColor: colors.primary, padding: 20, paddingTop: 50, alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.white },
  content: { flex: 1, padding: 15 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primaryDark, marginBottom: 5 },
  sectionSubtitle: { fontSize: 14, color: colors.darkGray, marginBottom: 15 },
  emptyContainer: { alignItems: 'center', padding: 50 },
  emptyText: { fontSize: 16, color: colors.darkGray, marginTop: 10 },
  userCard: { backgroundColor: colors.white, borderRadius: 12, padding: 15, marginBottom: 12, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  userInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  userAvatar: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText: { fontSize: 18, fontWeight: 'bold', color: colors.white },
  userName: { fontSize: 16, fontWeight: '600', color: colors.dark },
  userEmail: { fontSize: 12, color: colors.darkGray, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '600' },
  membershipInfo: { marginBottom: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.lightGray },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  infoLabel: { fontSize: 13, color: colors.darkGray, marginLeft: 8, width: 70 },
  infoValue: { fontSize: 13, color: colors.dark, fontWeight: '500', flex: 1 },
  cardActions: { flexDirection: 'row', gap: 10 },
  actionButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 8, flex: 1 },
  assignButton: { backgroundColor: colors.primary },
  cancelButton: { backgroundColor: colors.error },
  actionButtonText: { color: colors.white, fontSize: 14, fontWeight: '600', marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: colors.white, borderRadius: 20, padding: 20, width: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primaryDark },
  modalUser: { fontSize: 18, fontWeight: 'bold', color: colors.dark, textAlign: 'center' },
  modalEmail: { fontSize: 14, color: colors.darkGray, textAlign: 'center', marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: '500', color: colors.dark, marginBottom: 10, marginTop: 10 },
  membershipOptions: { gap: 10 },
  membershipOption: { borderWidth: 1, borderColor: colors.lightGray, borderRadius: 10, padding: 12, alignItems: 'center' },
  membershipOptionSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  membershipOptionText: { fontSize: 16, color: colors.dark },
  membershipOptionTextSelected: { color: colors.white },
  saveButton: { marginTop: 25 },
});

export default Memberships;