import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import CustomInput from '../../components/CustomInput';
import CustomButton from '../../components/CustomButton';
import { supabase } from '../../config/supabase';
import { colors } from '../../constants/colors';

const ForgotPasswordScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = () => {
    if (!email.trim()) {
      setError('El email es requerido');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Email inválido');
      return false;
    }
    return true;
  };

  const handleSendResetEmail = async () => {
  if (!validateEmail()) return;
  
  setLoading(true);
  setError('');
  
  try {
    console.log('Enviando email de recuperación a:', email);
    
    // Usar redirectTo con la URL correcta de Supabase
    const { error } = await supabase.auth.resetPasswordForEmail(email.toLowerCase(), {
      redirectTo: 'https://vzzngysyzhqaefvkjpme.supabase.co/auth/v1/verify',
    });
    
    if (error) throw error;
    
    Alert.alert(
      'Revisa tu correo',
      `Hemos enviado un enlace a ${email}. Abre el enlace y cambia tu contraseña directamente en la página de Supabase.`,
      [{ text: 'Entendido' }]
    );
    
  } catch (error) {
    setError(error.message);
  } finally {
    setLoading(false);
  }
};

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#511D43" />
      
      <LinearGradient colors={['#511D43', '#e4336eff']} style={styles.gradient}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color={colors.white} />
            </TouchableOpacity>
            <Text style={styles.title}>Recuperar contraseña</Text>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.description}>
              Ingresa tu email y te enviaremos un enlace para restablecer tu contraseña.
            </Text>

            <CustomInput
              label="Email registrado"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setError('');
              }}
              placeholder="ejemplo@correo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              icon="mail-outline"
              error={error}
            />

            <CustomButton
              title="Enviar enlace"
              onPress={handleSendResetEmail}
              loading={loading}
              style={styles.button}
            />

            {/* INSTRUCCIONES CLARAS */}
            <View style={styles.instructions}>
              <Text style={styles.instructionsTitle}>Pasos a seguir:</Text>
              
              <View style={styles.step}>
                <Text style={styles.stepNumber}>1</Text>
                <Text style={styles.stepText}>Haz clic en "Enviar enlace"</Text>
              </View>
              
              <View style={styles.step}>
                <Text style={styles.stepNumber}>2</Text>
                <Text style={styles.stepText}>Revisa tu correo electrónico</Text>
              </View>
              
              <View style={styles.step}>
                <Text style={styles.stepNumber}>3</Text>
                <Text style={styles.stepText}>Abre el enlace en un NAVEGADOR (Chrome/Safari)</Text>
              </View>
              
              <View style={styles.step}>
                <Text style={styles.stepNumber}>4</Text>
                <Text style={styles.stepText}>Cambia tu contraseña en la página de Supabase</Text>
              </View>
              
              <View style={styles.step}>
                <Text style={styles.stepNumber}>5</Text>
                <Text style={styles.stepText}>Regresa a la app e inicia sesión</Text>
              </View>
            </View>

            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={18} color={colors.primary} />
              <Text style={styles.infoText}>
                El enlace es válido por 24 horas. Revisa tu carpeta de spam si no lo ves.
              </Text>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  gradient: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 30 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  title: { fontSize: 22, fontWeight: 'bold', color: colors.white },
  formContainer: { backgroundColor: colors.white, marginHorizontal: 20, borderRadius: 20, padding: 25, marginTop: 20 },
  description: { fontSize: 15, color: colors.darkGray, textAlign: 'center', marginBottom: 25 },
  button: { marginTop: 10, borderRadius: 12, height: 50 },
  instructions: { backgroundColor: colors.primary + '08', borderRadius: 12, padding: 15, marginTop: 20 },
  instructionsTitle: { fontSize: 15, fontWeight: 'bold', color: colors.primary, marginBottom: 12 },
  step: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  stepNumber: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, color: colors.white, textAlign: 'center', fontWeight: 'bold', marginRight: 12, overflow: 'hidden' },
  stepText: { fontSize: 14, color: colors.dark, flex: 1 },
  infoBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.info + '08', borderRadius: 10, padding: 15, marginTop: 20 },
  infoText: { fontSize: 13, color: colors.darkGray, marginLeft: 10, flex: 1 },
});

export default ForgotPasswordScreen;