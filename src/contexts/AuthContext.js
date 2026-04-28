import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { 
  registerClient, 
  registerAdmin, 
  loginUser, 
  logoutUser, 
  getCurrentUser,
  verifyAdminCode,
  forgotPassword,
  updatePassword,
  verifyResetToken,
  checkAndRefreshSession,
  verifySessionSecurity,
  supabase 
} from '../config/supabase';
import { loginRateLimiter } from '../utils/security';
import { useAuthSync } from '../hooks/useAuthSync';
import { AppState, Platform } from 'react-native';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState);

  const refreshUserSession = useCallback(async () => {
    try {
      console.log('[refreshUserSession] Iniciando...');
      const newSession = await checkAndRefreshSession();
      if (newSession) {
        const currentUser = await getCurrentUser();
        if (currentUser) {
          setUser(currentUser);
          setProfile(currentUser);
          setUserRole(currentUser.role || 'client');
          console.log('[refreshUserSession] Sesión refrescada para:', currentUser.email);
        }
      }
      return newSession;
    } catch (error) {
      console.error('[refreshUserSession] Error:', error);
      return null;
    }
  }, []);

  const checkSessionSecurity = useCallback(async () => {
    if (!user) return true;
    try {
      const securityCheck = await verifySessionSecurity();
      if (!securityCheck.isValid) {
        console.warn('[checkSessionSecurity] Sesión insegura detectada, cerrando...');
        await signOutWithNotification();
        return false;
      }
      return true;
    } catch (error) {
      console.error('[checkSessionSecurity] Error:', error);
      return true;
    }
  }, [user]);

  const signOut = useCallback(async () => {
    try {
      console.log('[signOut] Cerrando sesión...');
      const result = await logoutUser();
      setUser(null);
      setProfile(null);
      setUserRole(null);
      setIsDemoMode(false);
      console.log('[signOut] Sesión cerrada exitosamente');
      return result;
    } catch (error) {
      console.error('[signOut] Error:', error);
      throw error;
    }
  }, []);

  const { notifyLogout, notifyTokenRefresh } = useAuthSync(
    () => signOut(),
    () => refreshUserSession()
  );

  const signOutWithNotification = useCallback(async () => {
    try {
      console.log('[signOutWithNotification] Cerrando sesión...');
      notifyLogout();
      
      // Limpiar localStorage manualmente (web)
      if (Platform.OS === 'web') {
        const keysToRemove = [
          'sb-vzzngysyzhqaefvkjpme-auth-token',
          'sb-vzzngysyzhqaefvkjpme-auth-token-code-verifier',
          'device_fingerprint'
        ];
        keysToRemove.forEach(key => {
          if (localStorage.getItem(key)) {
            localStorage.removeItem(key);
            console.log(`localStorage.removeItem: ${key}`);
          }
        });
      }
      
      // Cerrar sesión en Supabase
      const { error } = await supabase.auth.signOut();
      if (error) console.error('Error en signOut:', error);
      
      setUser(null);
      setProfile(null);
      setUserRole(null);
      setIsDemoMode(false);
      
      console.log('[signOutWithNotification] Sesión cerrada exitosamente');
      
      if (Platform.OS === 'web') {
        window.location.href = '/';
      }
      
      return { success: true };
    } catch (error) {
      console.error('[signOutWithNotification] Error:', error);
      throw error;
    }
  }, [notifyLogout]);

  const requestPasswordReset = useCallback(async (email) => {
    try {
      console.log('[requestPasswordReset] Solicitando recuperación para:', email);
      const result = await forgotPassword(email);
      return result;
    } catch (error) {
      console.error('[requestPasswordReset] Error:', error);
      throw error;
    }
  }, []);

  const changePassword = useCallback(async (newPassword, accessToken = null) => {
    try {
      console.log('[changePassword] Actualizando contraseña...');
      const result = await updatePassword(newPassword, accessToken);
      if (result.success) {
        await signOutWithNotification();
      }
      return result;
    } catch (error) {
      console.error('[changePassword] Error:', error);
      throw error;
    }
  }, [signOutWithNotification]);

  const checkResetToken = useCallback(async () => {
    try {
      const result = await verifyResetToken();
      return result;
    } catch (error) {
      console.error('[checkResetToken] Error:', error);
      return { isValid: false, message: 'Error verificando token' };
    }
  }, []);

  const checkUser = useCallback(async () => {
    console.log('[checkUser] Iniciando verificación...');
    setLoading(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.user) {
        console.log('📭 [checkUser] No hay sesión activa');
        setUser(null);
        setProfile(null);
        setUserRole(null);
        setLoading(false);
        setSessionChecked(true);
        return;
      }
      
      console.log('Usuario encontrado en checkUser:', session.user.email);
      setUser(session.user);
      setProfile(session.user);
      setUserRole('client');
      
      // Obtener perfil en segundo plano
      supabase
        .from('profiles')
        .select('role, full_name, phone')
        .eq('id', session.user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            console.log('Perfil obtenido, rol:', data.role);
            setUser(prev => ({ ...prev, ...data }));
            setProfile(prev => ({ ...prev, ...data }));
            setUserRole(data.role || 'client');
          }
        })
        .catch(err => console.warn('Error obteniendo perfil:', err));
        
    } catch (error) {
      console.error('[checkUser] Error:', error);
      setUser(null);
      setProfile(null);
      setUserRole(null);
    } finally {
      setLoading(false);
      setSessionChecked(true);
      console.log('[checkUser] FINALIZADO - loading:', false);
    }
  }, []);

  const signUpClient = useCallback(async (userData) => {
    try {
      console.log('[signUpClient] Registrando cliente...', userData.email);
      const result = await registerClient(userData);
      if (result.success) {
        console.log('[signUpClient] Cliente registrado exitosamente');
        return result;
      }
    } catch (error) {
      console.error('[signUpClient] Error:', error.message);
      let errorMessage = error.message;
      if (error.message.includes('already registered')) {
        errorMessage = 'Este email ya está registrado. Por favor inicia sesión o usa otro email.';
      } else if (error.message.includes('Password should be at least')) {
        errorMessage = 'La contraseña debe tener al menos 6 caracteres';
      } else if (error.message.includes('Invalid email')) {
        errorMessage = 'Email inválido';
      } else if (error.message.includes('23505')) {
        errorMessage = 'Este usuario ya existe. Por favor inicia sesión.';
      }
      throw new Error(errorMessage);
    }
  }, []);

  const signUpAdmin = useCallback(async (userData, adminCode) => {
    try {
      console.log('[signUpAdmin] Registrando administrador...', userData.email);
      const codeValidation = await verifyAdminCode(adminCode);
      if (!codeValidation.isValid) {
        throw new Error(codeValidation.message);
      }
      const result = await registerAdmin(userData, adminCode);
      if (result.success) {
        console.log('[signUpAdmin] Administrador registrado exitosamente');
        try {
          await logoutUser();
        } catch (logoutError) {
          console.log('[signUpAdmin] No había sesión activa');
        }
        return result;
      }
    } catch (error) {
      console.error('[signUpAdmin] Error:', error.message);
      let errorMessage = error.message;
      if (error.message.includes('already registered')) {
        errorMessage = 'Este email ya está registrado. Por favor inicia sesión.';
      } else if (error.message.includes('cliente')) {
        errorMessage = 'Este email ya está registrado como cliente. Por favor usa otro email.';
      }
      throw new Error(errorMessage);
    }
  }, []);

  const signIn = useCallback(async (email, password) => {
    try {
      console.log('[signIn] Intentando iniciar sesión con:', email);
      const rateLimitCheck = loginRateLimiter.check(email.toLowerCase(), 5, 15);
      if (!rateLimitCheck.allowed) {
        throw new Error(`Demasiados intentos fallidos. Espera ${rateLimitCheck.remainingTime} minutos.`);
      }
      const result = await loginUser(email, password);
      if (result.success) {
        loginRateLimiter.reset(email.toLowerCase());
        console.log('[signIn] Login exitoso. Rol:', result.user.role);
      }
      return result;
    } catch (error) {
      console.error('[signIn] Error:', error.message);
      if (email) {
        loginRateLimiter.record(email.toLowerCase());
      }
      let errorMessage = error.message;
      if (error.message.includes('Invalid login credentials')) {
        errorMessage = 'Email o contraseña incorrectos';
      } else if (error.message.includes('Email not confirmed')) {
        errorMessage = 'Por favor confirma tu email antes de iniciar sesión.';
      }
      throw new Error(errorMessage);
    }
  }, []);

  useEffect(() => {
    console.log('[useEffect] Mount - llamando a checkUser');
    setTimeout(() => {
      checkUser();
    }, 100);
  }, [checkUser]);

  useEffect(() => {
    console.log('[useEffect] Configurando onAuthStateChange');
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('[onAuthStateChange] Evento:', event);
        
        if (event === 'SIGNED_IN' && session?.user) {
          console.log('[onAuthStateChange] Usuario autenticado:', session.user.email);
          setUser(session.user);
          setProfile(session.user);
          setUserRole('client');
          setLoading(false);
          
          supabase
            .from('profiles')
            .select('role, full_name, phone')
            .eq('id', session.user.id)
            .maybeSingle()
            .then(({ data }) => {
              if (data) {
                console.log('Perfil obtenido en segundo plano, rol:', data.role);
                setUser(prev => ({ ...prev, ...data }));
                setProfile(prev => ({ ...prev, ...data }));
                setUserRole(data.role || 'client');
              }
            })
            .catch(err => console.warn('Error obteniendo perfil:', err));
            
        } else if (event === 'SIGNED_OUT') {
          console.log('📭 [onAuthStateChange] Sesión cerrada');
          setUser(null);
          setProfile(null);
          setUserRole(null);
          setLoading(false);
        } else if (event === 'TOKEN_REFRESHED') {
          console.log('[onAuthStateChange] Token refrescado');
          await refreshUserSession();
        } else {
          setLoading(false);
        }
      }
    );

    return () => {
      console.log('[useEffect] Limpiando subscription');
      subscription.unsubscribe();
    };
  }, [refreshUserSession]);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(async () => {
      await checkSessionSecurity();
    }, 60000);
    return () => clearInterval(interval);
  }, [user, checkSessionSecurity]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      if (appState.match(/inactive|background/) && nextAppState === 'active') {
        console.log('App volvió a primer plano, verificando sesión...');
        await refreshUserSession();
        await checkSessionSecurity();
      }
      setAppState(nextAppState);
    });
    return () => subscription.remove();
  }, [appState, refreshUserSession, checkSessionSecurity]);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(async () => {
      await refreshUserSession();
    }, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [user, refreshUserSession]);

  const value = {
    user,
    profile,
    userRole,
    isDemoMode,
    loading,
    sessionChecked,
    signUpClient,
    signUpAdmin,
    signIn,
    signOut: signOutWithNotification,
    checkUser,
    requestPasswordReset,
    changePassword,
    checkResetToken,
    refreshUserSession,
    checkSessionSecurity,
  };

  console.log('[AuthProvider] Renderizando, loading:', loading, 'user:', user?.email || 'null');

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;