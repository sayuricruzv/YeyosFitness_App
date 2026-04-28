import * as SecureStore from 'expo-secure-store';

/**
 * Adaptador de SecureStore para Supabase
 * Implementa la misma interfaz que AsyncStorage pero con encriptación
 */
export const secureStorageAdapter = {
  /**
   * Obtener un valor del almacenamiento seguro
   * @param {string} key - Clave del valor
   */
  getItem: async (key) => {
    try {
      const value = await SecureStore.getItemAsync(key);
      console.log(`SecureStore.getItem: ${key}`, value ? 'Encontrado' : 'No encontrado');
      return value;
    } catch (error) {
      console.error(`Error getting ${key} from SecureStore:`, error);
      return null;
    }
  },
  
  /**
   * Guardar un valor en el almacenamiento seguro
   * @param {string} key - Clave del valor
   * @param {string} value - Valor a guardar
   */
  setItem: async (key, value) => {
    try {
      await SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED,
      });
      console.log(`SecureStore.setItem: ${key} Guardado`);
    } catch (error) {
      console.error(`Error setting ${key} in SecureStore:`, error);
    }
  },
  
  /**
   * Eliminar un valor del almacenamiento seguro
   * @param {string} key - Clave del valor
   */
  removeItem: async (key) => {
    try {
      await SecureStore.deleteItemAsync(key);
      console.log(`📦 SecureStore.removeItem: ${key} Eliminado`);
    } catch (error) {
      console.error(`Error removing ${key} from SecureStore:`, error);
    }
  },
};