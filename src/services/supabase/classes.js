import { supabase } from '../../config/supabase';

export const fetchAvailableClasses = async () => {
  try {
    const { data, error } = await supabase
      .from('classes')
      .select('*')
      .eq('status', 'active')
      .gte('schedule_date', new Date().toISOString().split('T')[0])
      .order('schedule_date', { ascending: true });

    if (error) throw error;

    return (data || []).map(cls => ({
      id: cls.id,
      name: cls.title,
      description: cls.description,
      start_time: `${cls.schedule_date}T${cls.schedule_time}`,
      end_time: `${cls.schedule_date}T${cls.schedule_time}`,
      capacity: cls.max_capacity,
      attending: cls.current_bookings,
      available: cls.current_bookings < cls.max_capacity,
      coach: cls.created_by || 'Coach',
    }));
  } catch (error) {
    console.error('Error fetching classes:', error);
    return [];
  }
};

export const reserveClass = async (classId) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Verificar si ya tiene reserva
    const { data: existing } = await supabase
      .from('class_bookings')
      .select('id')
      .eq('class_id', classId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing) {
      return { success: false, message: 'Ya tienes reserva para esta clase' };
    }

    // Obtener información de la clase
    const { data: classData } = await supabase
      .from('classes')
      .select('current_bookings, max_capacity')
      .eq('id', classId)
      .single();

    if (classData.current_bookings >= classData.max_capacity) {
      return { success: false, message: 'No hay cupos disponibles' };
    }

    // Crear reserva
    const { error: bookingError } = await supabase
      .from('class_bookings')
      .insert({
        class_id: classId,
        user_id: user.id,
        status: 'confirmed',
      });

    if (bookingError) throw bookingError;

    // Actualizar cupos
    await supabase
      .from('classes')
      .update({ current_bookings: classData.current_bookings + 1 })
      .eq('id', classId);

    return { success: true, message: 'Clase reservada exitosamente' };
  } catch (error) {
    console.error('Error reservando clase:', error);
    return { success: false, message: 'Error al reservar' };
  }
};