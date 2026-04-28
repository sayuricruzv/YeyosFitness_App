import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';

const Attendance = () => {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('status', 'active')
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

  const loadClassBookings = async (classId) => {
    try {
      setLoading(true);
      // Obtener reservas de la clase
      const { data: bookings, error: bookingsError } = await supabase
        .from('class_bookings')
        .select('user_id, status')
        .eq('class_id', classId)
        .eq('status', 'confirmed');

      if (bookingsError) throw bookingsError;

      if (!bookings || bookings.length === 0) {
        setStudents([]);
        return;
      }

      const userIds = bookings.map(b => b.user_id);

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      const { data: attendance, error: attendanceError } = await supabase
        .from('attendance')
        .select('user_id, attended')
        .eq('class_id', classId);

      if (attendanceError) throw attendanceError;

      const attendanceMap = {};
      (attendance || []).forEach(a => {
        attendanceMap[a.user_id] = a.attended;
      });

      const studentsWithAttendance = (profiles || []).map(student => ({
        ...student,
        attended: attendanceMap[student.id] || false,
      }));

      setStudents(studentsWithAttendance);
    } catch (error) {
      console.error('Error cargando alumnos:', error);
      Alert.alert('Error', 'No se pudieron cargar los alumnos');
    } finally {
      setLoading(false);
    }
  };

  const toggleAttendance = (userId) => {
    setStudents(prev => prev.map(student =>
      student.id === userId
        ? { ...student, attended: !student.attended }
        : student
    ));
  };

  const markAllAsPresent = () => {
    setStudents(prev => prev.map(student => ({ ...student, attended: true })));
  };

  const saveAttendance = async () => {
    if (!selectedClass) return;

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const userId = user?.id;

      const attendanceRecords = students.map(student => ({
        class_id: selectedClass.id,
        user_id: student.id,
        attended: student.attended,
        marked_by: userId,
        marked_at: new Date().toISOString(),
      }));

      await supabase
        .from('attendance')
        .delete()
        .eq('class_id', selectedClass.id);

      const toInsert = attendanceRecords.filter(r => r.attended);
      if (toInsert.length > 0) {
        const { error } = await supabase
          .from('attendance')
          .insert(toInsert);

        if (error) throw error;
      }

      Alert.alert('Éxito', 'Asistencia guardada correctamente');
    } catch (error) {
      console.error('Error guardando asistencia:', error);
      Alert.alert('Error', 'No se pudo guardar la asistencia');
    } finally {
      setSaving(false);
    }
  };

  const selectClass = (classItem) => {
    setSelectedClass(classItem);
    loadClassBookings(classItem.id);
  };

  const filteredStudents = students.filter(student =>
    student.full_name?.toLowerCase().includes(searchText.toLowerCase()) ||
    student.email?.toLowerCase().includes(searchText.toLowerCase())
  );

  if (loading && classes.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando clases...</Text>
      </View>
    );
  }

  if (selectedClass) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedClass(null)}>
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Marcar Asistencia</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.classInfo}>
          <Text style={styles.classTitle}>{selectedClass.title}</Text>
          <Text style={styles.classTime}>
            {new Date(selectedClass.schedule_date).toLocaleDateString()} - {selectedClass.schedule_time}
          </Text>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.darkGray} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar alumno..."
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.markAllButton} onPress={markAllAsPresent}>
            <Ionicons name="checkbox" size={20} color={colors.white} />
            <Text style={styles.markAllText}>Marcar todos</Text>
          </TouchableOpacity>
          <Text style={styles.studentCount}>
            {filteredStudents.length} alumnos
          </Text>
        </View>

        <ScrollView style={styles.studentList}>
          {filteredStudents.map(student => (
            <TouchableOpacity
              key={student.id}
              style={styles.studentCard}
              onPress={() => toggleAttendance(student.id)}
            >
              <View style={styles.studentAvatar}>
                <Text style={styles.avatarText}>
                  {student.full_name?.charAt(0) || '?'}
                </Text>
              </View>
              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{student.full_name || 'Sin nombre'}</Text>
                <Text style={styles.studentEmail}>{student.email}</Text>
              </View>
              <View style={[
                styles.checkbox,
                student.attended && styles.checkboxChecked
              ]}>
                {student.attended && (
                  <Ionicons name="checkmark" size={16} color={colors.white} />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <CustomButton
          title={saving ? "Guardando..." : "Guardar Asistencia"}
          onPress={saveAttendance}
          loading={saving}
          style={styles.saveButton}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Registro de Asistencia</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.classList}>
        <Text style={styles.sectionTitle}>Clases Activas</Text>
        {classes.map(classItem => (
          <TouchableOpacity
            key={classItem.id}
            style={styles.classCard}
            onPress={() => selectClass(classItem)}
          >
            <View style={styles.classCardHeader}>
              <Text style={styles.classCardTitle}>{classItem.title}</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.primary} />
            </View>
            <Text style={styles.classCardTime}>
              📅 {new Date(classItem.schedule_date).toLocaleDateString()} - 🕐 {classItem.schedule_time}
            </Text>
            <Text style={styles.classCardBookings}>
              Reservas: {classItem.current_bookings}/{classItem.max_capacity}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: colors.darkGray },
  header: { backgroundColor: colors.primary, padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.white },
  classInfo: { backgroundColor: colors.white, padding: 20, margin: 15, borderRadius: 15, elevation: 2 },
  classTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primaryDark, marginBottom: 5 },
  classTime: { fontSize: 14, color: colors.darkGray, marginBottom: 5 },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, margin: 15, marginTop: 0, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.lightGray },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 16 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, marginBottom: 10 },
  markAllButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.success, paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20 },
  markAllText: { color: colors.white, marginLeft: 5, fontWeight: '500' },
  studentCount: { fontSize: 14, color: colors.darkGray },
  studentList: { flex: 1, paddingHorizontal: 15 },
  studentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 12, padding: 15, marginBottom: 10, elevation: 1 },
  studentAvatar: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 18, fontWeight: 'bold', color: colors.white },
  studentInfo: { flex: 1, marginLeft: 12 },
  studentName: { fontSize: 16, fontWeight: '600', color: colors.dark },
  studentEmail: { fontSize: 12, color: colors.darkGray, marginTop: 2 },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.lightGray, justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: colors.success, borderColor: colors.success },
  saveButton: { margin: 15, marginTop: 10 },
  classList: { flex: 1, padding: 15 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primaryDark, marginBottom: 15 },
  classCard: { backgroundColor: colors.white, borderRadius: 12, padding: 15, marginBottom: 12, elevation: 2 },
  classCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  classCardTitle: { fontSize: 16, fontWeight: 'bold', color: colors.dark },
  classCardTime: { fontSize: 13, color: colors.darkGray, marginBottom: 5 },
  classCardBookings: { fontSize: 12, color: colors.primary },
});

export default Attendance;