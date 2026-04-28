import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';

const AdminCodes = ({ navigation }) => {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [maxUses, setMaxUses] = useState('5');
  const [expiresIn, setExpiresIn] = useState('30');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadCodes();
  }, []);

  const loadCodes = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('admin_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCodes(data || []);
    } catch (error) {
      console.error('Error cargando códigos:', error);
      Alert.alert('Error', 'No se pudieron cargar los códigos');
    } finally {
      setLoading(false);
    }
  };

  const generateCode = async () => {
    if (!newCode.trim()) {
      Alert.alert('Error', 'Ingresa un código');
      return;
    }

    setGenerating(true);
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(expiresIn));

      const { error } = await supabase
        .from('admin_codes')
        .insert({
          code: newCode.toUpperCase().trim(),
          max_uses: parseInt(maxUses),
          expires_at: expiresAt.toISOString(),
          is_active: true,
        });

      if (error) throw error;

      Alert.alert('Éxito', `Código ${newCode} generado correctamente`);
      setNewCode('');
      setModalVisible(false);
      loadCodes();
    } catch (error) {
      console.error('Error generando código:', error);
      Alert.alert('Error', 'No se pudo generar el código');
    } finally {
      setGenerating(false);
    }
  };

  const toggleCodeStatus = async (codeId, currentStatus) => {
    try {
      const { error } = await supabase
        .from('admin_codes')
        .update({ is_active: !currentStatus })
        .eq('id', codeId);

      if (error) throw error;
      loadCodes();
      Alert.alert('Éxito', `Código ${!currentStatus ? 'activado' : 'desactivado'}`);
    } catch (error) {
      console.error('Error cambiando estado:', error);
      Alert.alert('Error', 'No se pudo cambiar el estado');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Sin expiración';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES');
  };

  const isExpired = (expiresAt) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
        <Text style={styles.title}>Códigos de Administrador</Text>
        <TouchableOpacity onPress={() => setModalVisible(true)}>
          <Ionicons name="add-circle" size={28} color={colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>Códigos Generados</Text>
        <Text style={styles.sectionSubtitle}>
          Los administradores usan estos códigos para registrarse
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
        ) : codes.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="key-outline" size={60} color={colors.lightGray} />
            <Text style={styles.emptyText}>No hay códigos generados</Text>
            <Text style={styles.emptySubtext}>
              Presiona el botón + para crear tu primer código
            </Text>
          </View>
        ) : (
          codes.map((code) => {
            const expired = isExpired(code.expires_at);
            const usedPercentage = (code.current_uses / code.max_uses) * 100;

            return (
              <View key={code.id} style={[styles.codeCard, expired && styles.expiredCard]}>
                <View style={styles.codeHeader}>
                  <View style={styles.codeInfo}>
                    <Text style={styles.codeText}>{code.code}</Text>
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: code.is_active && !expired ? colors.success : colors.error }
                    ]}>
                      <Text style={styles.statusText}>
                        {!code.is_active ? 'INACTIVO' : expired ? 'EXPIRADO' : 'ACTIVO'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => toggleCodeStatus(code.id, code.is_active)}
                    disabled={expired}
                  >
                    <Ionicons
                      name={code.is_active ? 'toggle' : 'toggle-outline'}
                      size={28}
                      color={code.is_active && !expired ? colors.success : colors.darkGray}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.codeDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="people" size={16} color={colors.darkGray} />
                    <Text style={styles.detailText}>
                      Usos: {code.current_uses} / {code.max_uses}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="calendar" size={16} color={colors.darkGray} />
                    <Text style={styles.detailText}>
                      Expira: {formatDate(code.expires_at)}
                    </Text>
                  </View>
                </View>

                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${usedPercentage}%` }]} />
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 50 }} />
      </ScrollView>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Generar Nuevo Código</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.darkGray} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Código (máx 10 caracteres)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: ADMIN2024"
              value={newCode}
              onChangeText={setNewCode}
              maxLength={10}
              autoCapitalize="characters"
            />

            <Text style={styles.inputLabel}>Usos máximos</Text>
            <TextInput
              style={styles.input}
              placeholder="Número de usos"
              value={maxUses}
              onChangeText={setMaxUses}
              keyboardType="numeric"
            />

            <Text style={styles.inputLabel}>Días de validez</Text>
            <TextInput
              style={styles.input}
              placeholder="Días hasta expiración"
              value={expiresIn}
              onChangeText={setExpiresIn}
              keyboardType="numeric"
            />

            <CustomButton
              title={generating ? "Generando..." : "Generar Código"}
              onPress={generateCode}
              loading={generating}
              disabled={generating}
              style={styles.generateButton}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 20, fontWeight: 'bold', color: colors.white },
  content: { flex: 1, padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primaryDark, marginBottom: 5 },
  sectionSubtitle: { fontSize: 14, color: colors.darkGray, marginBottom: 20 },
  loader: { marginTop: 50 },
  emptyContainer: { alignItems: 'center', padding: 50 },
  emptyText: { fontSize: 16, color: colors.darkGray, marginTop: 20 },
  emptySubtext: { fontSize: 14, color: colors.lightGray, marginTop: 10, textAlign: 'center' },
  codeCard: { backgroundColor: colors.white, borderRadius: 15, padding: 15, marginBottom: 15, elevation: 2 },
  expiredCard: { backgroundColor: colors.lightGray, opacity: 0.7 },
  codeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  codeInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  codeText: { fontSize: 18, fontWeight: 'bold', color: colors.primary, fontFamily: 'monospace' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  statusText: { fontSize: 10, fontWeight: 'bold', color: colors.white },
  codeDetails: { marginBottom: 10 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  detailText: { fontSize: 13, color: colors.darkGray, marginLeft: 8 },
  progressBar: { height: 4, backgroundColor: colors.lightGray, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.success },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: colors.white, borderRadius: 20, padding: 20, width: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primaryDark },
  inputLabel: { fontSize: 14, fontWeight: '500', color: colors.dark, marginBottom: 5, marginTop: 15 },
  input: { borderWidth: 1, borderColor: colors.lightGray, borderRadius: 10, padding: 12, fontSize: 16 },
  generateButton: { marginTop: 25 },
});

export default AdminCodes;