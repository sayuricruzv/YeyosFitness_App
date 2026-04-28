import { createClient } from '@supabase/supabase-js';
import { secureStorageAdapter } from '../hooks/useSecureStorage';
import { 
  getDeviceFingerprint, 
  validatePasswordStrength,
  loginRateLimiter,
  resetRateLimiter,
  validateEmail,
  sanitizeInput
} from '../utils/security';

// ============================================
// CONFIGURACIÓN
// ============================================

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('ERROR: Faltan variables de entorno de Supabase');
  console.error('EXPO_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'Presente' : 'Ausente');
  console.error('EXPO_PUBLIC_SUPABASE_ANON_KEY:', supabaseAnonKey ? 'Presente' : 'Ausente');
}

// Crear cliente con almacenamiento SEGURO
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: secureStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ============================================
// REGISTRO DE CLIENTE 
// ============================================

export const registerClient = async (userData) => {
  try {
    console.log('Registrando cliente...', userData.email);

    // Validaciones previas
    if (!validateEmail(userData.email)) {
      throw new Error('Por favor ingresa un correo electrónico válido');
    }

    const passwordValidation = validatePasswordStrength(userData.password);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.message);
    }

    // 1. Registrar usuario en auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: userData.email.toLowerCase().trim(),
      password: userData.password,
      options: {
        data: {
          first_name: userData.firstName,
          last_name: userData.lastName,
          phone: userData.phone,
        }
      }
    });

    if (authError) {
      console.error('Error en auth:', authError);
      
      if (authError.message.includes('already registered')) {
        throw new Error('Este email ya está registrado. Por favor inicia sesión o usa otro email.');
      }
      
      throw authError;
    }

    console.log('Usuario Auth creado:', authData.user?.id);

    // NOTA: El perfil se creará automáticamente mediante el TRIGGER en Supabase
    // No es necesario insertar manualmente en profiles
    
    console.log('Registro completado. El perfil se creará automáticamente.');
    
    // Cerrar sesión para que el usuario verifique su email
    await supabase.auth.signOut();
    
    return {
      success: true,
      user: authData.user,
      message: '¡Registro exitoso! Por favor verifica tu email e inicia sesión.'
    };

  } catch (error) {
    console.error('Error completo en registro cliente:', error);
    throw error;
  }
};

// ============================================
// REGISTRO DE ADMINISTRADOR
// ============================================

export const registerAdmin = async (userData, adminCode) => {
  try {
    console.log('Registrando administrador...', userData.email, 'con código:', adminCode);

    // Validaciones previas
    if (!validateEmail(userData.email)) {
      throw new Error('Por favor ingresa un correo electrónico válido');
    }

    const passwordValidation = validatePasswordStrength(userData.password);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.message);
    }

    // 1. Validar código de administrador
    const { data: codeData, error: codeError } = await supabase
      .from('admin_codes')
      .select('*')
      .eq('code', adminCode.toUpperCase().trim())
      .eq('is_active', true)
      .single();

    if (codeError || !codeData) {
      throw new Error('Código de administrador inválido o inactivo');
    }

    if (codeData.expires_at && new Date(codeData.expires_at) < new Date()) {
      throw new Error('El código de administrador ha expirado');
    }

    if (codeData.current_uses >= codeData.max_uses) {
      throw new Error('Este código ya ha sido utilizado el máximo de veces permitido');
    }

    // 2. Verificar si el email ya existe
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, email, role')
      .eq('email', userData.email.toLowerCase().trim())
      .maybeSingle();

    if (existingProfile) {
      console.log('Email ya registrado:', existingProfile.email, 'Rol:', existingProfile.role);
      
      if (existingProfile.role === 'admin') {
        throw new Error('Ya eres administrador. Por favor inicia sesión.');
      } else {
        throw new Error('Este email ya está registrado como cliente. Contacta al soporte.');
      }
    }

    // 3. Registrar usuario en auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: userData.email.toLowerCase().trim(),
      password: userData.password,
      options: {
        data: {
          first_name: userData.firstName,
          last_name: userData.lastName,
          phone: userData.phone || null,
          role: 'admin',  // Para el trigger
        },
        emailRedirectTo: `${supabaseUrl}/auth/v1/verify`
      }
    });

    if (authError) {
      console.error('Error en auth admin:', authError);
      
      if (authError.message.includes('already registered')) {
        throw new Error('Este email ya está registrado. Por favor inicia sesión.');
      }
      
      throw authError;
    }

    console.log('Usuario Auth creado para admin:', authData.user?.id);

    // 4. Actualizar el código de administrador
    const { error: updateCodeError } = await supabase
      .from('admin_codes')
      .update({
        used_by: authData.user.id,
        current_uses: codeData.current_uses + 1,
        updated_at: new Date().toISOString()
      })
      .eq('id', codeData.id);

    if (updateCodeError) {
      console.error('Error actualizando código admin:', updateCodeError);
    }

    console.log('Administrador registrado exitosamente');
    
    // Cerrar sesión para forzar verificación de email
    await supabase.auth.signOut();
    
    return {
      success: true,
      user: authData.user,
      message: '¡Administrador registrado exitosamente! Por favor verifica tu email e inicia sesión.'
    };

  } catch (error) {
    console.error('Error en registro admin:', error);
    
    try {
      await supabase.auth.signOut();
    } catch (signOutError) {
      console.error('Error cerrando sesión:', signOutError);
    }
    
    throw error;
  }
};

// ============================================
// VERIFICAR CÓDIGO DE ADMINISTRADOR
// ============================================

export const verifyAdminCode = async (code) => {
  try {
    const { data, error } = await supabase
      .from('admin_codes')
      .select('*')
      .eq('code', code.toUpperCase().trim())
      .eq('is_active', true)
      .single();

    if (error || !data) {
      return { isValid: false, message: 'Código inválido o inactivo' };
    }

    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      return { isValid: false, message: 'El código ha expirado' };
    }

    if (data.current_uses >= data.max_uses) {
      return { isValid: false, message: 'Código ya utilizado el máximo de veces' };
    }

    return { 
      isValid: true, 
      message: 'Código válido',
      data 
    };

  } catch (error) {
    console.error('Error verificando código:', error);
    return { isValid: false, message: 'Error validando código' };
  }
};

// ============================================
// INICIAR SESIÓN (CON RATE LIMITING)
// ============================================

export const loginUser = async (email, password) => {
  try {
    console.log('Intentando iniciar sesión:', email);
    
    // Rate limiting para prevenir fuerza bruta
    const rateLimitCheck = loginRateLimiter.check(
      email.toLowerCase(),
      5,
      15
    );
    
    if (!rateLimitCheck.allowed) {
      throw new Error(rateLimitCheck.message);
    }
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.toLowerCase().trim(),
      password,
    });

    if (error) {
      loginRateLimiter.record(email.toLowerCase());
      console.error('Error en login:', error);
      
      if (error.message.includes('Invalid login credentials')) {
        throw new Error('Email o contraseña incorrectos');
      }
      throw error;
    }

    // Resetear rate limiting en login exitoso
    loginRateLimiter.reset(email.toLowerCase());

    // Obtener perfil del usuario
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError) {
      console.error('Error obteniendo perfil:', profileError);
      // Si no hay perfil, intentar crearlo
      if (profileError.code === 'PGRST116') {
        console.log('Perfil no encontrado, intentando crear...');
        
        const { data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: data.user.id,
            email: data.user.email,
            role: 'client',
            is_active: true,
            created_at: new Date().toISOString(),
          })
          .select()
          .single();
          
        if (!insertError && newProfile) {
          console.log('Perfil creado automáticamente');
          profile = newProfile;
        }
      }
      
      if (!profile) {
        throw profileError;
      }
    }

    // Guardar fingerprint para verificación de sesión
    const fingerprint = await getDeviceFingerprint();
    await secureStorageAdapter.setItem('device_fingerprint', fingerprint);

    // Actualizar último login
    await supabase
      .from('profiles')
      .update({ last_login: new Date().toISOString() })
      .eq('id', data.user.id);

    console.log('Login exitoso. Rol:', profile.role);

    return {
      success: true,
      user: {
        ...data.user,
        ...profile
      }
    };

  } catch (error) {
    console.error('Error completo en login:', error);
    throw error;
  }
};

// ============================================
// CERRAR SESIÓN
// ============================================

export const logoutUser = async () => {
  try {
    console.log('[logoutUser] Iniciando cierre de sesión...');
    
    // 1. Cerrar sesión en Supabase
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Error en signOut de Supabase:', error);
    }
    
    // 2. Limpiar localStorage manualmente (web)
    if (typeof window !== 'undefined') {
      const keysToRemove = [
        'sb-vzzngysyzhqaefvkjpme-auth-token',
        'sb-vzzngysyzhqaefvkjpme-auth-token-code-verifier',
        'device_fingerprint',
        'supabase.auth.token'
      ];
      
      keysToRemove.forEach(key => {
        if (localStorage.getItem(key)) {
          localStorage.removeItem(key);
          console.log(`localStorage.removeItem: ${key}`);
        }
      });
      
      // Limpiar cualquier clave que contenga 'supabase' o 'sb-'
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.includes('supabase') || key.includes('sb-'))) {
          localStorage.removeItem(key);
          console.log(`localStorage.removeItem adicional: ${key}`);
        }
      }
    }
    
    console.log('[logoutUser] Sesión cerrada exitosamente');
    return { success: true };
  } catch (error) {
    console.error('[logoutUser] Error:', error);
    return { success: false };
  }
};
// ============================================
// OBTENER USUARIO ACTUAL
// ============================================

export const getCurrentUser = async () => {
  try {
    console.log('[getCurrentUser] INICIO - usando getUser()');
    
    // Usar getUser() en lugar de getSession() - es más rápido y confiable
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      console.error('Error en getUser:', userError);
      return null;
    }
    
    if (!user) {
      console.log('No hay usuario autenticado');
      return null;
    }
    
    console.log('Usuario encontrado:', user.email);
    
    // Intentar obtener perfil
    let profile = null;
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('role, full_name, phone, membership_type, membership_expires_at, first_name, last_name')
        .eq('id', user.id)
        .maybeSingle();
      
      if (profileData) {
        profile = profileData;
        console.log('Perfil obtenido, rol:', profile.role);
      } else {
        console.log('Perfil no encontrado');
      }
    } catch (err) {
      console.warn('Error obteniendo perfil:', err);
    }
    
    // Retornar usuario combinado
    return {
      ...user,
      role: profile?.role || 'client',
      full_name: profile?.full_name,
      first_name: profile?.first_name || user.user_metadata?.first_name,
      last_name: profile?.last_name || user.user_metadata?.last_name,
      phone: profile?.phone || user.user_metadata?.phone,
      membership_type: profile?.membership_type,
      membership_expires_at: profile?.membership_expires_at,
    };
    
  } catch (error) {
    console.error('Error fatal en getCurrentUser:', error);
    return null;
  }
};
// ============================================
// OBTENER TODOS LOS USUARIOS (SOLO ADMIN)
// ============================================

export const getAllUsers = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('Usuario no autenticado');
    }

    const { data: currentUserProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!currentUserProfile || currentUserProfile.role !== 'admin') {
      throw new Error('No tienes permisos de administrador');
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(`
        id,
        email,
        full_name,
        first_name,
        last_name,
        phone,
        role,
        is_active,
        membership_type,
        created_at,
        last_login,
        accepted_terms
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    console.log('Usuarios obtenidos:', data.length);
    return { success: true, users: data };
    
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    throw error;
  }
};

// ============================================
// ACTUALIZAR PERFIL
// ============================================

export const updateProfile = async (userId, updates) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;

    return { success: true, profile: data };
  } catch (error) {
    console.error('Error actualizando perfil:', error);
    throw error;
  }
};

// ============================================
// RECUPERACIÓN DE CONTRASEÑA
// ============================================

export const forgotPassword = async (email) => {
  try {
    console.log('Enviando email a:', email);
    
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    
    if (error) throw error;
    
    console.log('Email enviado');
    return { success: true };
    
  } catch (error) {
    console.error('Error:', error);
    return { success: false, message: error.message };
  }
};

export const updatePassword = async (newPassword) => {
  try {
    console.log('Actualizando contraseña...');
    
    // Validar fortaleza
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.message);
    }
    
    // Actualizar contraseña
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    
    if (error) {
      console.error('Error:', error);
      throw new Error(error.message);
    }
    
    console.log('Contraseña actualizada');
    
    // Cerrar sesión
    await supabase.auth.signOut();
    
    return { success: true };
    
  } catch (error) {
    console.error('Error en updatePassword:', error);
    return { success: false, message: error.message };
  }
};


export const verifyResetToken = async () => {
  try {
    console.log('Verificando token...');
    
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.log('Error:', error.message);
      return { isValid: false, message: 'Session error' };
    }
    
    if (!session) {
      console.log('No hay sesión');
      return { isValid: false, message: 'No session' };
    }
    
    console.log('Sesión válida');
    return { isValid: true, message: 'Valid' };
    
  } catch (error) {
    console.error('Error:', error);
    return { isValid: false, message: error.message };
  }
};

// ============================================
// VERIFICACIÓN DE SESIÓN CON FINGERPRINT
// ============================================

export const verifySessionSecurity = async () => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return { isValid: false, message: 'No hay sesión activa' };
    }
    
    const currentFingerprint = await getDeviceFingerprint();
    const savedFingerprint = await secureStorageAdapter.getItem('device_fingerprint');
    
    if (savedFingerprint && savedFingerprint !== currentFingerprint) {
      console.warn('Posible session hijacking detectado!');
      await supabase.auth.signOut();
      return { isValid: false, message: 'Sesión inválida. Por favor inicia sesión nuevamente.' };
    }
    
    return { isValid: true, message: 'Sesión segura' };
    
  } catch (error) {
    console.error('Error verificando seguridad de sesión:', error);
    return { isValid: false, message: 'Error de verificación' };
  }
};

export const refreshSession = async () => {
  try {
    const { data, error } = await supabase.auth.refreshSession();
    
    if (error) {
      console.error('Error refrescando sesión:', error);
      return null;
    }
    
    console.log('Sesión refrescada exitosamente');
    return data.session;
    
  } catch (error) {
    console.error('Error en refreshSession:', error);
    return null;
  }
};

export const checkAndRefreshSession = async () => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) return null;
    
    const expiresAt = new Date(session.expires_at * 1000);
    const now = new Date();
    const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60000);
    
    if (expiresAt < fiveMinutesFromNow) {
      console.log('Token próximo a expirar, refrescando...');
      return await refreshSession();
    }
    
    return session;
    
  } catch (error) {
    console.error('Error en checkAndRefreshSession:', error);
    return null;
  }
};