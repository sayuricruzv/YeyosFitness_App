import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// ============================================
// FINGERPRINT DE DISPOSITIVO (Anti Session Hijacking)
// ============================================

export const getDeviceFingerprint = async () => {
  try {
    // Crear un identificador único del dispositivo
    const deviceInfo = {
      deviceName: Device.deviceName || 'Unknown',
      brand: Device.brand || 'Unknown',
      modelName: Device.modelName || 'Unknown',
      osVersion: Device.osVersion || 'Unknown',
      osBuildId: Device.osBuildId || 'Unknown',
      platform: Platform.OS,
      platformVersion: Platform.Version,
    };
    
    // Generar hash SHA-256 del fingerprint
    const fingerprintString = JSON.stringify(deviceInfo);
    const fingerprint = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      fingerprintString
    );
    
    return fingerprint;
  } catch (error) {
    console.error('Error generando fingerprint:', error);
    return 'unknown-device';
  }
}

// ============================================
// VALIDACIÓN DE CONTRASEÑA (OWASP)
// ============================================

export const validatePasswordStrength = (password) => {
  const checks = {
    minLength: password.length >= 8,
    hasUpperCase: /[A-Z]/.test(password),
    hasLowerCase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  };
  
  const passedChecks = Object.values(checks).filter(Boolean).length;
  
  if (password.length === 0) {
    return { isValid: false, message: 'La contraseña es requerida' };
  }
  if (!checks.minLength) {
    return { isValid: false, message: 'La contraseña debe tener al menos 8 caracteres' };
  }
  if (!checks.hasUpperCase) {
    return { isValid: false, message: 'La contraseña debe tener al menos una mayúscula' };
  }
  if (!checks.hasLowerCase) {
    return { isValid: false, message: 'La contraseña debe tener al menos una minúscula' };
  }
  if (!checks.hasNumber) {
    return { isValid: false, message: 'La contraseña debe tener al menos un número' };
  }
  if (!checks.hasSpecialChar) {
    return { isValid: false, message: 'La contraseña debe tener al menos un carácter especial (!@#$%^&*)' };
  }
  
  // Calcular fortaleza
  let strength = 'weak';
  if (passedChecks >= 6 && password.length >= 12) strength = 'strong';
  else if (passedChecks >= 5) strength = 'medium';
  
  return { 
    isValid: true, 
    message: '',
    strength,
    checks 
  };
};

// ============================================
// RATE LIMITING (Prevención fuerza bruta)
// ============================================

class RateLimiter {
  constructor() {
    this.attempts = new Map();
  }
  
  check(key, maxAttempts, windowMinutes) {
    const now = Date.now();
    const records = this.attempts.get(key) || [];
    
    // Limpiar intentos viejos
    const recentAttempts = records.filter(
      timestamp => now - timestamp < windowMinutes * 60 * 1000
    );
    
    if (recentAttempts.length >= maxAttempts) {
      const oldestAttempt = recentAttempts[0];
      const timeLeft = Math.ceil((windowMinutes * 60 * 1000 - (now - oldestAttempt)) / 1000 / 60);
      return { 
        allowed: false, 
        remainingTime: timeLeft,
        message: `Demasiados intentos. Espera ${timeLeft} minutos.`
      };
    }
    
    return { allowed: true };
  }
  
  record(key) {
    const records = this.attempts.get(key) || [];
    records.push(Date.now());
    this.attempts.set(key, records);
  }
  
  reset(key) {
    this.attempts.delete(key);
  }
}

export const loginRateLimiter = new RateLimiter();
export const resetRateLimiter = new RateLimiter();

// ============================================
// VALIDACIÓN DE EMAIL
// ============================================

export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@([^\s@.,]+\.)+[^\s@.,]{2,}$/;
  return emailRegex.test(email);
};

// ============================================
// SANITIZACIÓN DE INPUTS
// ============================================

export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input.trim().replace(/[<>]/g, ''); // Prevenir XSS básico
};

// ============================================
// GENERACIÓN DE TOKEN SEGURO
// ============================================

export const generateSecureToken = async () => {
  const randomBytes = await Crypto.getRandomBytesAsync(32);
  const token = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    randomBytes.toString()
  );
  return token;
};