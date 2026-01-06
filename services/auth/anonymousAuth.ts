// services/auth/anonymousAuth.ts
import { apiPost } from '@/services/api';
import { AnonymousAuthResult, DeviceInfo } from '@/types';
import { storage } from '@/utils/storage';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

/**
 * Get comprehensive device information
 */
async function getDeviceInfo(): Promise<DeviceInfo> {
  const deviceId = await storage.getDeviceId();
  
  return {
    deviceId,
    deviceName: Device.deviceName || 'Unknown Device',
    platform: Platform.OS as 'ios' | 'android',
    osVersion: Platform.Version.toString(),
    appVersion: Constants.expoConfig?.version || '1.0.0',
    model: Device.modelName || undefined,
    brand: Device.brand || undefined,
  };
}

/**
 * Register an anonymous user automatically
 */
export async function registerAnonymousUser(): Promise<AnonymousAuthResult> {
  try {
    const deviceInfo = await getDeviceInfo();
    
    console.log('[Anonymous Auth] Registering anonymous user...');
    
    const result = await apiPost('/auth/anonymous-register', {
      deviceInfo,
    });

    if (result.data.success) {
      const { token, refreshToken, userId } = result.data.data;
      console.log('[Anonymous Auth] Login successful');      console.log('[Anonymous Auth] Registration successful');      
      // Store tokens securely
      await storage.setAuthTokens(token, refreshToken);
      
      // Mark as anonymous user
      await storage.setItem('isAnonymous', 'true');
      await storage.setItem('anonymousUserId', userId);
      
      // Store registration timestamp
      await storage.setItem('anonymousCreatedAt', Date.now().toString());

      return {
        success: true,
        token,
        refreshToken,
        userId,
        isAnonymous: true,
      };
    }

    throw new Error('Anonymous registration failed');
  } catch (error) {
    console.error('[Anonymous Auth] Registration error:', error);
    throw error;
  }
}

/**
 * Login an existing anonymous user
 */
export async function loginAnonymousUser(): Promise<AnonymousAuthResult> {
  try {
    const deviceInfo = await getDeviceInfo();
    
    console.log('[Anonymous Auth] Logging in anonymous user...');    
    const result = await apiPost('/auth/anonymous-login', {
      deviceInfo,
    });

    if (result.data.success) {
      const { token, refreshToken, userId } = result.data.data;
      
      console.log('[Anonymous Auth] Login successful:', userId);
      
      // Store tokens securely
      await storage.setAuthTokens(token, refreshToken);
      
      // Mark as anonymous user
      await storage.setItem('isAnonymous', 'true');
      await storage.setItem('anonymousUserId', userId);
      
      // Store timestamp if not already present
      const existingTimestamp = await storage.getItem('anonymousCreatedAt');
      if (!existingTimestamp) {
        await storage.setItem('anonymousCreatedAt', Date.now().toString());
      }
      return {
        success: true,
        token,
        refreshToken,
        userId,
        isAnonymous: true,
      };
    }

    throw new Error('Anonymous login failed');
  } catch (error) {
    console.error('[Anonymous Auth] Login error:', error);
    throw error;
  }
}

/**
 * Check if user is anonymous
 */
export async function isAnonymousUser(): Promise<boolean> {
  const isAnonymous = await storage.getItem('isAnonymous');
  return isAnonymous === 'true';
}

/**
 * Get anonymous user ID
 */
export async function getAnonymousUserId(): Promise<string | null> {
  return storage.getItem('anonymousUserId');
}

/**
 * Get anonymous account creation date
 */
export async function getAnonymousCreatedAt(): Promise<Date | null> {
  const timestamp = await storage.getItem('anonymousCreatedAt');
  return timestamp ? new Date(parseInt(timestamp)) : null;
}

/**
 * Convert anonymous user to registered user
 */
export async function convertAnonymousToRegistered(
  email: string,
  password: string,
  name: string
): Promise<AnonymousAuthResult> {
  try {
    const anonymousUserId = await getAnonymousUserId();
    
    if (!anonymousUserId) {
      throw new Error('No anonymous user found');
    }

    console.log('[Anonymous Auth] Converting anonymous user to registered user');

    const result = await apiPost('/auth/convert-anonymous', {
      anonymousUserId,
      email,
      password,
      name,
    });

    if (result.data.success) {
      const { token, refreshToken, userId } = result.data.data;
      
      console.log('[Anonymous Auth] Conversion complete');
      
      // Update tokens
      await storage.setAuthTokens(token, refreshToken);
      
      // Remove anonymous flags
      await storage.removeItem('isAnonymous');
      await storage.removeItem('anonymousUserId');
      await storage.removeItem('anonymousCreatedAt');

      return {
        success: true,
        token,
        refreshToken,
        userId,
        isAnonymous: false,
      };
    }

    throw new Error('Conversion failed');
  } catch (error) {
    console.error('[Anonymous Auth] Conversion error:', error);
    throw error;
  }
}

/**
 * Automatic authentication - ALWAYS succeeds with guest account
 */
export async function autoLogin(): Promise<AnonymousAuthResult> {
  try {
    console.log('[Anonymous Auth] Starting auto-login...');
    
    // Check if we have existing tokens
    const { accessToken, refreshToken } = await storage.getAuthTokens();
    
    if (accessToken && refreshToken) {
      console.log('[Anonymous Auth] Found existing tokens, verifying...');
      
      // Verify token is still valid
      try {
        const result = await apiPost('/auth/verify-token', {
          token: accessToken,
        });
        
        if (result.data.success) {
          const isAnonymous = await isAnonymousUser();
          const userId = isAnonymous 
            ? await getAnonymousUserId() 
            : result.data.data.userId;
          
          console.log('[Anonymous Auth] Token valid, user authenticated:', { userId, isAnonymous });
          
          return {
            success: true,
            token: accessToken,
            refreshToken,
            userId: userId || '',
            isAnonymous,
          };
        }
      } catch (err) {
        console.error('[Anonymous Auth] Token verification failed:', err);
        console.log('[Anonymous Auth] Token verification failed, creating new session');
        // Token invalid, continue to create new anonymous user
      }
    }

    // Check if we had an anonymous session
    const wasAnonymous = await isAnonymousUser();
    const anonymousUserId = await getAnonymousUserId();
    
    if (wasAnonymous && anonymousUserId) {
      console.log('[Anonymous Auth] Previous guest session found, attempting login...');
      
      // Try to login with existing device ID
      try {
        const result = await loginAnonymousUser();
        console.log('[Anonymous Auth] Guest login successful');
        return result;
      } catch (err) {
        console.error('[Anonymous Auth] Guest login failed:', err);
        console.log('[Anonymous Auth] Guest login failed, creating new account');
        // If login fails, create new anonymous user
      }
    }

    // No existing session or session invalid - create new anonymous user
    console.log('[Anonymous Auth] Creating new guest account...');
    const result = await registerAnonymousUser();
    console.log('[Anonymous Auth] Guest account created successfully');
    return result;
    
  } catch (error) {
    console.error('[Anonymous Auth] Auto-login error:', error);
    
    // FALLBACK: Even if API fails, create a local guest session
    console.log('[Anonymous Auth] Creating offline guest session...');
    
    const deviceId = await storage.getDeviceId();
    
    // Generate secure random tokens
    const accessBytes = await Crypto.getRandomBytesAsync(32);
    const accessToken = btoa(String.fromCharCode(...accessBytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    
    const refreshBytes = await Crypto.getRandomBytesAsync(32);
    const refreshToken = btoa(String.fromCharCode(...refreshBytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    
    const offlineUserId = `guest_${deviceId}`;
    
    // Store offline tokens
    await storage.setAuthTokens(accessToken, refreshToken);
    await storage.setItem('isAnonymous', 'true');
    await storage.setItem('anonymousUserId', offlineUserId);
    await storage.setItem('anonymousCreatedAt', Date.now().toString());
    
    return {
      success: false,
      isOffline: true,
      token: accessToken,
      refreshToken: refreshToken,
      userId: offlineUserId,
      isAnonymous: true,
    };
  }
}

/**
 * Save anonymous user data
 */
export async function saveAnonymousData(key: string, data: any): Promise<void> {
  try {
    const userId = await getAnonymousUserId();
    if (!userId) {
      throw new Error('No anonymous user found');
    }
    
    // Prefix with user ID to keep data isolated
    const storageKey = `anon_${userId}_${key}`;
    await storage.setItem(storageKey as any, JSON.stringify(data));
    
    console.log('[Anonymous Auth] Data saved:', storageKey);
  } catch (error) {
    console.log('[Anonymous Auth] Data saved');    throw error;
  }
}

/**
 * Get anonymous user data
 */
export async function getAnonymousData<T>(key: string): Promise<T | null> {
  try {
    const userId = await getAnonymousUserId();
    if (!userId) {
      return null;
    }
    
    const storageKey = `anon_${userId}_${key}`;
    const data = await storage.getItem(storageKey as any);
    
    if (!data) {
      return null;
    }
    
    return JSON.parse(data) as T;
  } catch (error) {
    console.error('[Anonymous Auth] Get data error:', error);
    return null;
  }
}

/**
 * Clear all anonymous user data
 */
export async function clearAnonymousData(): Promise<void> {
  try {
    const userId = await getAnonymousUserId();
    if (!userId) {
      return;
    }
    
    // Get all keys and remove anonymous data
    const allKeys = await storage.getAllKeys();
    const prefix = `anon_${userId}_`;
    
    for (const key of allKeys) {
      if (key.startsWith(prefix)) {
        await storage.removeItem(key as any);
      }
    }
    
    console.log('[Anonymous Auth] All data cleared for user:', userId);
  } catch (error) {
    console.log('[Anonymous Auth] All data cleared');  }
}

/**
 * Logout and clear all auth data
 */
export async function logout(clearData: boolean = false): Promise<void> {
  try {
    console.log('[Anonymous Auth] Logging out...');
    
    if (clearData) {
      await clearAnonymousData();
    }
    
    await storage.clearAuthTokens();
    await storage.removeItem('isAnonymous');
    await storage.removeItem('anonymousUserId');
    await storage.removeItem('anonymousCreatedAt');
    
    console.log('[Anonymous Auth] Logout complete');
  } catch (error) {
    console.error('[Anonymous Auth] Logout error:', error);
  }
}

/**
 * Get auth status
 */
export async function getAuthStatus(): Promise<{
  isAuthenticated: boolean;
  isAnonymous: boolean;
  userId: string | null;
  hasToken: boolean;
}> {
  const { accessToken } = await storage.getAuthTokens();
  const isAnonymous = await isAnonymousUser();
  const userId = isAnonymous 
    ? await getAnonymousUserId() 
    : await storage.getItem('userId' as any); // Requires storing userId on regular login

  return {
    isAuthenticated: !!accessToken,
    isAnonymous,
    userId,
    hasToken: !!accessToken,
  };
}