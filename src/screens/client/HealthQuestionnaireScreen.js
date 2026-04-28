import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';

const HealthQuestionnaireScreen = ({ navigation }) => {
  const { user, profile, signOut } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Datos del formulario
  const [formData, setFormData] = useState({
    // Información personal
    objective: '',
    experienceLevel: '',
    weight: '',
    height: '',
    sleepHours: '',
    dietType: '',
    dietOther: '',
    
    // Datos médicos
    hasMedicalCondition: false,
    medicalCondition: '',
    hasJointProblem: false,
    jointProblem: '',
    hasMedication: false,
    medication: '',
    allergies: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
  });

  // Opciones para selects
  const objectives = [
    { value: 'weight_loss', label: 'Perder peso' },
    { value: 'muscle_gain', label: 'Ganar músculo' },
    { value: 'endurance', label: 'Mejorar resistencia' },
    { value: 'general_health', label: 'Salud general' },
  ];

  const experienceLevels = [
    { value: 'beginner', label: 'Principiante (menos de 3 meses)' },
    { value: 'intermediate', label: 'Intermedio (3-12 meses)' },
    { value: 'advanced', label: 'Avanzado (más de 1 año)' },
  ];

  const dietTypes = [
    { value: 'keto', label: 'Keto' },
    { value: 'vegan', label: 'Vegana' },
    { value: 'high_protein', label: 'Alta en proteína' },
    { value: 'none', label: 'Ninguna en especial' },
    { value: 'other', label: 'Otra' },
  ];

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBooleanChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Limpiar texto si selecciona "No"
    if (!value) {
      if (field === 'hasMedicalCondition') handleChange('medicalCondition', '');
      if (field === 'hasJointProblem') handleChange('jointProblem', '');
      if (field === 'hasMedication') handleChange('medication', '');
    }
  };

  const validateForm = () => {
    if (!formData.objective) {
      Alert.alert('Error', 'Por favor selecciona tu objetivo principal');
      return false;
    }
    if (!formData.experienceLevel) {
      Alert.alert('Error', 'Por favor selecciona tu nivel de experiencia');
      return false;
    }
    if (!formData.weight) {
      Alert.alert('Error', 'Por favor ingresa tu peso');
      return false;
    }
    if (!formData.height) {
      Alert.alert('Error', 'Por favor ingresa tu estatura');
      return false;
    }
    if (!formData.emergencyContactName) {
      Alert.alert('Error', 'Por favor ingresa un contacto de emergencia');
      return false;
    }
    if (!formData.emergencyContactPhone) {
      Alert.alert('Error', 'Por favor ingresa un teléfono de emergencia');
      return false;
    }
    return true;
  };

  const saveQuestionnaire = async () => {
    if (!validateForm()) return;
    
    setSaving(true);
    try {
      // Construir objeto de datos médicos
      const medicalData = {
        objective: formData.objective,
        experienceLevel: formData.experienceLevel,
        weight: parseFloat(formData.weight),
        height: parseFloat(formData.height),
        sleepHours: formData.sleepHours ? parseFloat(formData.sleepHours) : null,
        dietType: formData.dietType === 'other' ? formData.dietOther : formData.dietType,
        hasMedicalCondition: formData.hasMedicalCondition,
        medicalCondition: formData.medicalCondition,
        hasJointProblem: formData.hasJointProblem,
        jointProblem: formData.jointProblem,
        hasMedication: formData.hasMedication,
        medication: formData.medication,
        allergies: formData.allergies,
        emergencyContact: {
          name: formData.emergencyContactName,
          phone: formData.emergencyContactPhone,
        },
        questionnaireCompleted: true,
        completedAt: new Date().toISOString(),
      };

      // Guardar en la tabla profiles
      const { error } = await supabase
        .from('profiles')
        .update({
          has_completed_questionnaire: true,
          questionnaire_data: medicalData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) throw error;

      Alert.alert(
        '¡Cuestionario completado!',
        'Gracias por completar tu perfil. Ahora serás redirigido al inicio.',
        [
          {
            text: 'Continuar',
            onPress: () => {
              // Navegar al home del cliente
              navigation.reset({
                index: 0,
                routes: [{ name: 'ClientTabs' }],
              });
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error guardando cuestionario:', error);
      Alert.alert('Error', 'No se pudo guardar el cuestionario. Intenta nuevamente.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.header}>
        <Text style={styles.headerTitle}>📋 Cuestionario de Salud</Text>
        <Text style={styles.headerSubtitle}>
          Completa este cuestionario para personalizar tu experiencia en Yeyos Fitness
        </Text>
      </LinearGradient>

      <View style={styles.formContainer}>
        {/* ============================================ */}
        {/* SECCIÓN 1: INFORMACIÓN PERSONAL */}
        {/* ============================================ */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="person" size={24} color={colors.primary} />
            <Text style={styles.sectionTitle}>Información Personal</Text>
          </View>

          {/* Objetivo principal */}
          <Text style={styles.label}>🎯 ¿Cuál es tu objetivo principal?</Text>
          <View style={styles.optionsGroup}>
            {objectives.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.optionButton,
                  formData.objective === opt.value && styles.optionButtonActive,
                ]}
                onPress={() => handleChange('objective', opt.value)}
              >
                <Text
                  style={[
                    styles.optionText,
                    formData.objective === opt.value && styles.optionTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Nivel de experiencia */}
          <Text style={styles.label}>📊 Nivel de experiencia en el gimnasio</Text>
          <View style={styles.optionsGroup}>
            {experienceLevels.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.optionButton,
                  formData.experienceLevel === opt.value && styles.optionButtonActive,
                ]}
                onPress={() => handleChange('experienceLevel', opt.value)}
              >
                <Text
                  style={[
                    styles.optionText,
                    formData.experienceLevel === opt.value && styles.optionTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Peso y estatura */}
          <View style={styles.row}>
            <View style={styles.halfInput}>
              <Text style={styles.label}>📏 Peso (kg)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 75"
                value={formData.weight}
                onChangeText={(text) => handleChange('weight', text)}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.halfInput}>
              <Text style={styles.label}>📏 Estatura (cm)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej: 175"
                value={formData.height}
                onChangeText={(text) => handleChange('height', text)}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Horas de sueño */}
          <Text style={styles.label}>😴 Horas de sueño promedio por noche</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: 7.5"
            value={formData.sleepHours}
            onChangeText={(text) => handleChange('sleepHours', text)}
            keyboardType="numeric"
          />

          {/* Tipo de dieta */}
          <Text style={styles.label}>🍽️ Tipo de dieta que sigues</Text>
          <View style={styles.optionsGroup}>
            {dietTypes.map(opt => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.optionButton,
                  formData.dietType === opt.value && styles.optionButtonActive,
                ]}
                onPress={() => handleChange('dietType', opt.value)}
              >
                <Text
                  style={[
                    styles.optionText,
                    formData.dietType === opt.value && styles.optionTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {formData.dietType === 'other' && (
            <TextInput
              style={styles.input}
              placeholder="Especifica tu tipo de dieta"
              value={formData.dietOther}
              onChangeText={(text) => handleChange('dietOther', text)}
            />
          )}
        </View>

        {/* ============================================ */}
        {/* SECCIÓN 2: DATOS MÉDICOS */}
        {/* ============================================ */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="medical" size={24} color={colors.primary} />
            <Text style={styles.sectionTitle}>Datos Médicos</Text>
          </View>

          {/* Condiciones médicas */}
          <Text style={styles.label}>¿Padeces alguna enfermedad crónica o condición médica?</Text>
          <View style={styles.booleanGroup}>
            <TouchableOpacity
              style={[
                styles.booleanButton,
                !formData.hasMedicalCondition && styles.booleanButtonActive,
              ]}
              onPress={() => handleBooleanChange('hasMedicalCondition', false)}
            >
              <Text style={!formData.hasMedicalCondition ? styles.booleanTextActive : styles.booleanText}>
                No
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.booleanButton,
                formData.hasMedicalCondition && styles.booleanButtonActive,
              ]}
              onPress={() => handleBooleanChange('hasMedicalCondition', true)}
            >
              <Text style={formData.hasMedicalCondition ? styles.booleanTextActive : styles.booleanText}>
                Sí
              </Text>
            </TouchableOpacity>
          </View>

          {formData.hasMedicalCondition && (
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ej: Diabetes, hipertensión, asma, etc."
              value={formData.medicalCondition}
              onChangeText={(text) => handleChange('medicalCondition', text)}
              multiline
              numberOfLines={3}
            />
          )}

          {/* Problemas óseos o articulares */}
          <Text style={styles.label}>¿Tienes algún problema óseo o articular?</Text>
          <View style={styles.booleanGroup}>
            <TouchableOpacity
              style={[
                styles.booleanButton,
                !formData.hasJointProblem && styles.booleanButtonActive,
              ]}
              onPress={() => handleBooleanChange('hasJointProblem', false)}
            >
              <Text style={!formData.hasJointProblem ? styles.booleanTextActive : styles.booleanText}>
                No
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.booleanButton,
                formData.hasJointProblem && styles.booleanButtonActive,
              ]}
              onPress={() => handleBooleanChange('hasJointProblem', true)}
            >
              <Text style={formData.hasJointProblem ? styles.booleanTextActive : styles.booleanText}>
                Sí
              </Text>
            </TouchableOpacity>
          </View>

          {formData.hasJointProblem && (
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ej: Problemas de espalda, rodilla, hombro, etc."
              value={formData.jointProblem}
              onChangeText={(text) => handleChange('jointProblem', text)}
              multiline
              numberOfLines={3}
            />
          )}

          {/* Medicamentos */}
          <Text style={styles.label}>¿Tomas algún medicamento regularmente?</Text>
          <View style={styles.booleanGroup}>
            <TouchableOpacity
              style={[
                styles.booleanButton,
                !formData.hasMedication && styles.booleanButtonActive,
              ]}
              onPress={() => handleBooleanChange('hasMedication', false)}
            >
              <Text style={!formData.hasMedication ? styles.booleanTextActive : styles.booleanText}>
                No
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.booleanButton,
                formData.hasMedication && styles.booleanButtonActive,
              ]}
              onPress={() => handleBooleanChange('hasMedication', true)}
            >
              <Text style={formData.hasMedication ? styles.booleanTextActive : styles.booleanText}>
                Sí
              </Text>
            </TouchableOpacity>
          </View>

          {formData.hasMedication && (
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Especificar medicamento y dosis"
              value={formData.medication}
              onChangeText={(text) => handleChange('medication', text)}
              multiline
              numberOfLines={3}
            />
          )}

          {/* Alergias */}
          <Text style={styles.label}>¿Tienes alguna alergia?</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Ej: Alergia al polen, mariscos, medicamentos, etc."
            value={formData.allergies}
            onChangeText={(text) => handleChange('allergies', text)}
            multiline
            numberOfLines={3}
          />

          {/* Contacto de emergencia (RF07) */}
          <Text style={styles.label}>Contacto de emergencia</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre completo"
            value={formData.emergencyContactName}
            onChangeText={(text) => handleChange('emergencyContactName', text)}
          />
          <TextInput
            style={styles.input}
            placeholder="Teléfono de contacto"
            value={formData.emergencyContactPhone}
            onChangeText={(text) => handleChange('emergencyContactPhone', text)}
            keyboardType="phone-pad"
          />
        </View>

        {/* Nota de privacidad */}
        <View style={styles.privacyNote}>
          <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
          <Text style={styles.privacyText}>
            Tus datos médicos son confidenciales y solo serán visibles para administradores
            en caso de emergencia, y para ti en tu perfil.
          </Text>
        </View>

        {/* Botón guardar */}
        <CustomButton
          title={saving ? "Guardando..." : "Guardar Cuestionario"}
          onPress={saveQuestionnaire}
          loading={saving}
          style={styles.saveButton}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: colors.darkGray,
  },
  header: {
    padding: 25,
    paddingTop: 50,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: colors.white,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.white,
    opacity: 0.9,
    textAlign: 'center',
    marginTop: 8,
  },
  formContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    backgroundColor: colors.white,
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primaryDark,
    marginLeft: 10,
  },
  label: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.dark,
    marginBottom: 12,
    marginTop: 15,
  },
  optionsGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: colors.lightGray,
    backgroundColor: colors.white,
    marginBottom: 8,
  },
  optionButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: {
    fontSize: 14,
    color: colors.dark,
  },
  optionTextActive: {
    color: colors.white,
  },
  row: {
    flexDirection: 'row',
    gap: 15,
  },
  halfInput: {
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.lightGray,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: colors.white,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  booleanGroup: {
    flexDirection: 'row',
    gap: 15,
  },
  booleanButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.lightGray,
    alignItems: 'center',
    backgroundColor: colors.white,
  },
  booleanButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  booleanText: {
    fontSize: 16,
    color: colors.dark,
  },
  booleanTextActive: {
    color: colors.white,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '10',
    borderRadius: 10,
    padding: 15,
    marginTop: 10,
    marginBottom: 20,
  },
  privacyText: {
    flex: 1,
    fontSize: 12,
    color: colors.darkGray,
    marginLeft: 10,
    lineHeight: 16,
  },
  saveButton: {
    marginTop: 10,
    borderRadius: 12,
    height: 50,
  },
});

export default HealthQuestionnaireScreen;