import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

export const useAuthSync = (onLogout, onTokenRefresh) => {
  const channelRef = useRef(null);
  
  useEffect(() => {
    // Solo funciona en web, para React Native usamos AppState
    if (Platform.OS === 'web') {
      // BroadcastChannel para sincronización entre pestañas
      const channel = new BroadcastChannel('auth_sync');
      channelRef.current = channel;
      
      channel.onmessage = (event) => {
        console.log('Evento de sincronización recibido:', event.data.type);
        
        switch (event.data.type) {
          case 'LOGOUT':
            onLogout?.();
            break;
          case 'TOKEN_REFRESH':
            onTokenRefresh?.();
            break;
          case 'SESSION_CHANGE':
            console.log('Sesión cambiada en otro dispositivo');
            break;
        }
      };
      
      return () => {
        channel.close();
      };
    } else {
      // Para React Native, usar AppState para detectar cambios
      const handleAppStateChange = (nextAppState) => {
        if (nextAppState === 'active') {
          console.log('📱 App volvió a primer plano, verificando sesión...');
          onTokenRefresh?.();
        }
      };
      
      const subscription = AppState.addEventListener('change', handleAppStateChange);
      
      return () => {
        subscription.remove();
      };
    }
  }, [onLogout, onTokenRefresh]);
  
  // Función para notificar logout a otros dispositivos
  const notifyLogout = () => {
    if (Platform.OS === 'web' && channelRef.current) {
      channelRef.current.postMessage({
        type: 'LOGOUT',
        timestamp: Date.now(),
      });
    }
  };
  
  // Función para notificar refresh de token
  const notifyTokenRefresh = () => {
    if (Platform.OS === 'web' && channelRef.current) {
      channelRef.current.postMessage({
        type: 'TOKEN_REFRESH',
        timestamp: Date.now(),
      });
    }
  };
  
  return { notifyLogout, notifyTokenRefresh };
};