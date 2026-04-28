import { Platform } from 'react-native';

// Detectar si estamos en web
const isWeb = Platform.OS === 'web';

// ============================================
// ADAPTADOR PARA SUPABASE (SOLO localStorage en web)
// ============================================

export const secureStorageAdapter = {
  getItem: async (key) => {
    try {
      if (isWeb) {
        const value = localStorage.getItem(key);
        console.log(`localStorage.getItem: ${key}`, value ? 'Encontrado' : 'No encontrado');
        return value;
      } else {
        // Para móvil, importar dinámicamente
        const SecureStore = require('expo-secure-store');
        const value = await SecureStore.getItemAsync(key);
        console.log(`SecureStore.getItem: ${key}`, value ? 'Encontrado' : 'No encontrado');
        return value;
      }
    } catch (error) {
      console.error(`Error getting ${key}:`, error);
      return null;
    }
  },
  
  setItem: async (key, value) => {
    try {
      if (isWeb) {
        localStorage.setItem(key, value);
        console.log(`localStorage.setItem: ${key} Guardado`);
      } else {
        const SecureStore = require('expo-secure-store');
        await SecureStore.setItemAsync(key, value, {
          keychainAccessible: SecureStore.WHEN_UNLOCKED,
        });
        console.log(`SecureStore.setItem: ${key} Guardado`);
      }
    } catch (error) {
      console.error(`Error setting ${key}:`, error);
    }
  },
  
  removeItem: async (key) => {
    try {
      if (isWeb) {
        localStorage.removeItem(key);
        console.log(`localStorage.removeItem: ${key} Eliminado`);
      } else {
        const SecureStore = require('expo-secure-store');
        await SecureStore.deleteItemAsync(key);
        console.log(`SecureStore.removeItem: ${key} Eliminado`);
      }
    } catch (error) {
      console.error(`Error removing ${key}:`, error);
    }
  },
};

// ============================================
// FUNCIONES ADICIONALES
// ============================================

export const saveSecureData = async (key, value) => {
  try {
    const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
    if (isWeb) {
      localStorage.setItem(key, stringValue);
    } else {
      const SecureStore = require('expo-secure-store');
      await SecureStore.setItemAsync(key, stringValue, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED,
      });
    }
    console.log(`saveSecureData: ${key} Guardado`);
    return true;
  } catch (error) {
    console.error(`Error saving ${key}:`, error);
    return false;
  }
};

export const getSecureData = async (key, parse = true) => {
  try {
    let value;
    if (isWeb) {
      value = localStorage.getItem(key);
    } else {
      const SecureStore = require('expo-secure-store');
      value = await SecureStore.getItemAsync(key);
    }
    if (value && parse) {
      return JSON.parse(value);
    }
    return value;
  } catch (error) {
    console.error(`Error getting ${key}:`, error);
    return null;
  }
};

export const removeSecureData = async (key) => {
  try {
    if (isWeb) {
      localStorage.removeItem(key);
    } else {
      const SecureStore = require('expo-secure-store');
      await SecureStore.deleteItemAsync(key);
    }
    console.log(`removeSecureData: ${key} Eliminado`);
    return true;
  } catch (error) {
    console.error(`Error removing ${key}:`, error);
    return false;
  }
};

export const hasSecureData = async (key) => {
  try {
    if (isWeb) {
      return localStorage.getItem(key) !== null;
    } else {
      const SecureStore = require('expo-secure-store');
      const value = await SecureStore.getItemAsync(key);
      return value !== null;
    }
  } catch (error) {
    console.error(`Error checking ${key}:`, error);
    return false;
  }
};