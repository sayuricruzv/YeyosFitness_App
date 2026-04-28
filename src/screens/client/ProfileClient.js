import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import CustomButton from '../../components/CustomButton';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { colors } from '../../constants/colors';

const ProfileClient = ({ navigation }) => {
  const { user, userRole, signOut, isDemoMode } = useAuth();
  
  const [medicalData, setMedicalData] = useState(null);
  const [loadingMedical, setLoadingMedical] = useState(true);
  const [loadingLogout, setLoadingLogout] = useState(false);

  const getUserName = () => {
    if (!user) return 'Usuario';
    if (user.user_metadata?.first_name) return user.user_metadata.first_name;
    return user.email?.split('@')[0] || 'Usuario';
  };

  const getUserInitial = () => {
    const name = getUserName();
    return name.charAt(0).toUpperCase();
  };

  useEffect(() => {
    const loadMedicalData = async () => {
      if (!user?.id) return;
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('questionnaire_data, has_completed_questionnaire')
          .eq('id', user.id)
          .single();
        
        if (error) throw error;
        if (data?.questionnaire_data) {
          setMedicalData(data.questionnaire_data);
        }
      } catch (error) {
        console.error('Error cargando datos médicos:', error);
      } finally {
        setLoadingMedical(false);
      }
    };
    loadMedicalData();
  }, [user]);

  const getObjectiveLabel = (value) => {
    const objectives = {
      weight_loss: 'Perder peso',
      muscle_gain: 'Ganar músculo',
      endurance: 'Mejorar resistencia',
      general_health: 'Salud general',
    };
    return objectives[value] || value;
  };

  const getExperienceLabel = (value) => {
    const levels = {
      beginner: 'Principiante',
      intermediate: 'Intermedio',
      advanced: 'Avanzado',
    };
    return levels[value] || value;
  };

  const getDietLabel = (value) => {
    const diets = {
      keto: 'Keto',
      vegan: 'Vegana',
      high_protein: 'Alta en proteína',
      none: 'Ninguna',
    };
    return diets[value] || value;
  };

  if (loadingMedical) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando perfil...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.header}>
        <TouchableOpacity
          style={styles.editPhotoButton}
          onPress={() => Alert.alert('Info', 'Función para cambiar foto próxima')}
        >
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{getUserInitial()}</Text>
          </View>
          {isDemoMode && (
            <View style={styles.demoBadge}>
              <Text style={styles.demoBadgeText}>DEMO</Text>
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.name}>{getUserName()}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <Text style={styles.membership}>
          Rol: {userRole} {isDemoMode && '(Demo)'}
        </Text>
      </LinearGradient>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="person-circle" size={24} color={colors.primary} />
          <Text style={styles.sectionTitle}>Información Personal</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Nombre:</Text>
          <Text style={styles.infoValue}>{getUserName()}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Email:</Text>
          <Text style={styles.infoValue}>{user?.email}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Rol:</Text>
          <Text style={styles.infoValue}>{userRole} {isDemoMode && '(Demo)'}</Text>
        </View>
      </View>

      {medicalData && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="medical" size={24} color={colors.primary} />
            <Text style={styles.sectionTitle}>Mis Datos Médicos</Text>
          </View>

          <View style={styles.medicalGrid}>
            <View style={styles.medicalItem}>
              <Text style={styles.medicalLabel}>Objetivo:</Text>
              <Text style={styles.medicalValue}>{getObjectiveLabel(medicalData.objective)}</Text>
            </View>
            <View style={styles.medicalItem}>
              <Text style={styles.medicalLabel}>Experiencia:</Text>
              <Text style={styles.medicalValue}>{getExperienceLabel(medicalData.experienceLevel)}</Text>
            </View>
            <View style={styles.medicalItem}>
              <Text style={styles.medicalLabel}>Peso/Estatura:</Text>
              <Text style={styles.medicalValue}>{medicalData.weight} kg / {medicalData.height} cm</Text>
            </View>
            {medicalData.sleepHours && (
              <View style={styles.medicalItem}>
                <Text style={styles.medicalLabel}>Horas sueño:</Text>
                <Text style={styles.medicalValue}>{medicalData.sleepHours} h</Text>
              </View>
            )}
            {medicalData.dietType && (
              <View style={styles.medicalItem}>
                <Text style={styles.medicalLabel}>Dieta:</Text>
                <Text style={styles.medicalValue}>{getDietLabel(medicalData.dietType) || medicalData.dietType}</Text>
              </View>
            )}
            
            {medicalData.hasMedicalCondition && medicalData.medicalCondition && (
              <View style={styles.medicalItem}>
                <Text style={styles.medicalLabel}>Condiciones médicas:</Text>
                <Text style={styles.medicalValue}>{medicalData.medicalCondition}</Text>
              </View>
            )}
            
            {medicalData.hasJointProblem && medicalData.jointProblem && (
              <View style={styles.medicalItem}>
                <Text style={styles.medicalLabel}>Problemas articulares:</Text>
                <Text style={styles.medicalValue}>{medicalData.jointProblem}</Text>
              </View>
            )}
            
            {medicalData.hasMedication && medicalData.medication && (
              <View style={styles.medicalItem}>
                <Text style={styles.medicalLabel}>Medicamentos:</Text>
                <Text style={styles.medicalValue}>{medicalData.medication}</Text>
              </View>
            )}
            
            {medicalData.allergies && (
              <View style={styles.medicalItem}>
                <Text style={styles.medicalLabel}>Alergias:</Text>
                <Text style={styles.medicalValue}>{medicalData.allergies}</Text>
              </View>
            )}
            
            {medicalData.emergencyContact && (
              <View style={styles.medicalItem}>
                <Text style={styles.medicalLabel}>Contacto emergencia:</Text>
                <Text style={styles.medicalValue}>
                  {medicalData.emergencyContact.name} - {medicalData.emergencyContact.phone}
                </Text>
              </View>
            )}
          </View>
          
          <TouchableOpacity 
            style={styles.editMedicalButton}
            onPress={() => Alert.alert('Info', 'Puedes editar tus datos médicos en cualquier momento')}
          >
            <Ionicons name="create-outline" size={18} color={colors.primary} />
            <Text style={styles.editMedicalText}>Editar datos médicos</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="stats-chart" size={24} color={colors.success} />
          <Text style={styles.sectionTitle}>Mi Progreso</Text>
          <TouchableOpacity onPress={() => navigation.navigate('MyProgress')}>
            <Ionicons name="arrow-forward" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Clases asistidas</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Puntos</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Retos completados</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Días activo</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="card" size={24} color={colors.warning} />
          <Text style={styles.sectionTitle}>Membresía</Text>
        </View>
        
        <View style={styles.membershipCard}>
          <Ionicons name="trophy" size={30} color={colors.gold} />
          <View style={styles.membershipInfo}>
            <Text style={styles.membershipType}>Membresía {isDemoMode ? 'Demo' : 'Activa'}</Text>
            <Text style={styles.membershipStatus}>
              {isDemoMode ? 'Modo demostración' : 'Estado: Activa'}
            </Text>
          </View>
          <TouchableOpacity style={styles.upgradeButton}>
            <Text style={styles.upgradeText}>Ver planes</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.actionsSection}>
        <CustomButton
          title="Ver notificaciones"
          onPress={() => navigation.navigate('Notifications')}
          variant="outline"
          icon="notifications"
          style={styles.actionButton}
        />
        <CustomButton
          title="Configuración"
          onPress={() => navigation.navigate('Settings')}
          variant="outline"
          icon="settings"
          style={styles.actionButton}
        />
        
        {/* Botón de cerrar sesión */}
        <TouchableOpacity 
  style={styles.logoutButton} 
  onPress={async () => {
    console.log("CERRANDO SESIÓN");
    setLoadingLogout(true);
    try {
      await signOut();
      console.log("signOut completado");
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'No se pudo cerrar sesión');
    } finally {
      setLoadingLogout(false);
    }
  }}
  disabled={loadingLogout}
>
  {loadingLogout ? (
    <ActivityIndicator size="small" color={colors.error} />
  ) : (
    <>
      <Ionicons name="log-out-outline" size={22} color={colors.error} />
      <Text style={styles.logoutText}>Cerrar Sesión</Text>
    </>
  )}
</TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          App Version: 1.0.0 • {new Date().toLocaleDateString()}
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: colors.darkGray },
  header: { padding: 30, paddingTop: 50, alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  editPhotoButton: { position: 'relative', marginBottom: 15 },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.white, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: colors.white },
  avatarText: { fontSize: 36, fontWeight: 'bold', color: colors.primary },
  demoBadge: { position: 'absolute', top: -5, right: -5, backgroundColor: '#FF9800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 2, borderColor: colors.white },
  demoBadgeText: { color: colors.white, fontSize: 10, fontWeight: 'bold' },
  name: { fontSize: 24, fontWeight: 'bold', color: colors.white, marginTop: 10 },
  email: { fontSize: 16, color: colors.white, opacity: 0.9, marginTop: 5 },
  membership: { fontSize: 14, color: colors.white, backgroundColor: 'rgba(0,0,0,0.2)', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15, marginTop: 10 },
  section: { backgroundColor: colors.white, borderRadius: 15, padding: 20, margin: 15, marginVertical: 10, elevation: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.dark, marginLeft: 10, flex: 1 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.lightGray },
  infoLabel: { fontSize: 16, color: colors.darkGray, fontWeight: '500' },
  infoValue: { fontSize: 16, color: colors.dark, textAlign: 'right' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statItem: { width: '48%', backgroundColor: colors.background, borderRadius: 10, padding: 15, alignItems: 'center', marginBottom: 10 },
  statValue: { fontSize: 24, fontWeight: 'bold', color: colors.primary },
  statLabel: { fontSize: 12, color: colors.darkGray, marginTop: 5 },
  membershipCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary + '10', borderRadius: 10, padding: 15 },
  membershipInfo: { flex: 1, marginLeft: 15 },
  membershipType: { fontSize: 16, fontWeight: 'bold', color: colors.dark, marginBottom: 2 },
  membershipStatus: { fontSize: 14, color: colors.darkGray },
  upgradeButton: { backgroundColor: colors.primary, paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8 },
  upgradeText: { color: colors.white, fontSize: 14, fontWeight: '600' },
  actionsSection: { padding: 15, marginTop: 10 },
  actionButton: { marginBottom: 10 },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.error + '10', padding: 15, borderRadius: 12, borderWidth: 1, borderColor: colors.error + '20', marginBottom: 10 },
  logoutText: { color: colors.error, fontSize: 16, fontWeight: '600', marginLeft: 10 },
  footer: { alignItems: 'center', padding: 20, paddingBottom: 40 },
  footerText: { fontSize: 12, color: colors.darkGray },
  medicalGrid: { marginTop: 5 },
  medicalItem: { marginBottom: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.lightGray },
  medicalLabel: { fontSize: 13, color: colors.darkGray, fontWeight: '500', marginBottom: 3 },
  medicalValue: { fontSize: 15, color: colors.dark, fontWeight: '500' },
  editMedicalButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 15, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.lightGray },
  editMedicalText: { fontSize: 14, color: colors.primary, marginLeft: 8, fontWeight: '500' },
});

export default ProfileClient;