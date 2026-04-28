import React, { useState } from 'react';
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
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../constants/colors';

const AdminProfile = ({ navigation }) => {
  const { user, profile, signOut } = useAuth();
  const [loading, setLoading] = useState(false);

  const getUserName = () => {
    if (profile?.full_name) return profile.full_name;
    if (user?.user_metadata?.first_name) return user.user_metadata.first_name;
    return user?.email?.split('@')[0] || 'Administrador';
  };

  const handleSignOut = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro de que quieres cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Cerrar sesión', 
          onPress: async () => {
            setLoading(true);
            try {
              console.log('Admin: Cerrando sesión...');
              await signOut();
              console.log('Admin: Sesión cerrada');
              // Redirigir manualmente por si acaso
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } catch (error) {
              console.error('Error al cerrar sesión:', error);
              Alert.alert('Error', 'No se pudo cerrar sesión');
            } finally {
              setLoading(false);
            }
          }, 
          style: 'destructive' 
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cerrando sesión...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.header}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getUserName().charAt(0).toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.name}>{getUserName()}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Ionicons name="shield-checkmark" size={16} color={colors.white} />
          <Text style={styles.roleText}>Administrador</Text>
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Información Personal</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Nombre:</Text>
          <Text style={styles.value}>{getUserName()}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Email:</Text>
          <Text style={styles.value}>{user?.email}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Teléfono:</Text>
          <Text style={styles.value}>{profile?.phone || 'No registrado'}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notificaciones Administrativas</Text>
        <View style={styles.notificationItem}>
          <Ionicons name="cash-outline" size={20} color={colors.warning} />
          <Text style={styles.notificationText}>Alertas de pagos vencidos</Text>
          <View style={styles.toggleBadge}>
            <Text style={styles.toggleText}>Activado</Text>
          </View>
        </View>
        <View style={styles.notificationItem}>
          <Ionicons name="calendar-outline" size={20} color={colors.info} />
          <Text style={styles.notificationText}>Clases llenas/vacías</Text>
          <View style={styles.toggleBadge}>
            <Text style={styles.toggleText}>Activado</Text>
          </View>
        </View>
        <View style={styles.notificationItem}>
          <Ionicons name="person-remove-outline" size={20} color={colors.error} />
          <Text style={styles.notificationText}>Clientes inactivos</Text>
          <View style={styles.toggleBadge}>
            <Text style={styles.toggleText}>Activado</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Información de Auditoría</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Acciones este mes:</Text>
          <Text style={styles.value}>15</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Clientes gestionados:</Text>
          <Text style={styles.value}>0</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Último acceso:</Text>
          <Text style={styles.value}>{new Date().toLocaleDateString()}</Text>
        </View>
      </View>

      <TouchableOpacity 
  style={styles.logoutButton} 
  onPress={() => {
    console.log("BOTÓN PRESIONADO");
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Sí, cerrar', 
          onPress: async () => {
            console.log("Confirmado, llamando a signOut...");
            setLoading(true);
            try {
              await signOut();
              console.log("signOut completado");
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } catch (error) {
              console.error('Error:', error);
            } finally {
              setLoading(false);
            }
          } 
        },
      ]
    );
  }}
  disabled={loading}
>
  {loading ? (
    <ActivityIndicator size="small" color={colors.error} />
  ) : (
    <>
      <Ionicons name="log-out-outline" size={22} color={colors.error} />
      <Text style={styles.logoutText}>Cerrar Sesión</Text>
    </>
  )}
</TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Yeyos Fitness Admin v1.0</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: colors.darkGray },
  header: { padding: 30, alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  avatarContainer: { marginBottom: 15 },
  avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.white, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: colors.white },
  avatarText: { fontSize: 40, fontWeight: 'bold', color: colors.primary },
  name: { fontSize: 24, fontWeight: 'bold', color: colors.white, marginTop: 10 },
  email: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 5 },
  roleBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 20, marginTop: 10 },
  roleText: { color: colors.white, fontSize: 12, fontWeight: 'bold', marginLeft: 5 },
  section: { backgroundColor: colors.white, borderRadius: 15, padding: 20, margin: 15, marginVertical: 10, elevation: 2 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primaryDark, marginBottom: 15 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.lightGray },
  label: { fontSize: 14, color: colors.darkGray },
  value: { fontSize: 14, color: colors.dark, fontWeight: '500' },
  notificationItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lightGray },
  notificationText: { flex: 1, marginLeft: 12, fontSize: 14, color: colors.dark },
  toggleBadge: { backgroundColor: colors.success + '20', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  toggleText: { fontSize: 11, color: colors.success, fontWeight: 'bold' },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.error + '10', margin: 15, padding: 18, borderRadius: 12, borderWidth: 1, borderColor: colors.error + '20' },
  logoutText: { color: colors.error, fontSize: 16, fontWeight: '600', marginLeft: 10 },
  footer: { alignItems: 'center', padding: 20, paddingBottom: 40 },
  footerText: { fontSize: 12, color: colors.darkGray },
});

export default AdminProfile;