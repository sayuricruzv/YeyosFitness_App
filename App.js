import React, { useEffect } from 'react';
import { Platform, Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { AuthProvider } from './src/contexts/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import { supabase } from './src/config/supabase';

export default function App() {
  useEffect(() => {
    // Manejar deep links cuando la app está abierta
    const handleDeepLink = async (event) => {
      console.log('🔗 Deep link recibido:', event.url);
      const { url } = event;
      
      if (url && (url.includes('reset-password') || url.includes('access_token'))) {
        console.log('🔐 Enlace de reset password detectado');
        
        // Extraer el token de la URL
        let accessToken = null;
        let refreshToken = null;
        
        // Buscar en el hash (#)
        const hashIndex = url.indexOf('#');
        if (hashIndex !== -1) {
          const hashParams = url.substring(hashIndex + 1);
          const params = new URLSearchParams(hashParams);
          accessToken = params.get('access_token');
          refreshToken = params.get('refresh_token');
        }
        
        // Si no está en el hash, buscar en query params
        if (!accessToken) {
          const queryIndex = url.indexOf('?');
          if (queryIndex !== -1) {
            const queryParams = url.substring(queryIndex + 1);
            const params = new URLSearchParams(queryParams);
            accessToken = params.get('access_token');
            refreshToken = params.get('refresh_token');
          }
        }
        
        if (accessToken) {
          console.log('✅ Token encontrado, estableciendo sesión...');
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || '',
          });
          
          if (error) {
            console.error('❌ Error estableciendo sesión:', error);
          } else {
            console.log('✅ Sesión establecida correctamente');
          }
        } else {
          console.log('⚠️ No se encontró token en la URL');
        }
      }
    };
    
    // Escuchar cuando la app se abre desde un enlace
    const subscription = Linking.addEventListener('url', handleDeepLink);
    
    // Verificar si la app se abrió con un enlace (cuando estaba cerrada)
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log('🔗 URL inicial:', url);
        handleDeepLink({ url });
      }
    });
    
    return () => {
      subscription.remove();
    };
  }, []);
  
  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}