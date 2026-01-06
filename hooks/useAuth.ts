// hooks/useAuth.ts
import {
  logout as anonymousLogout,
  autoLogin,
  getAuthStatus,
  isAnonymousUser
} from '@/services/auth/anonymousAuth';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '../services/api';
import { storage } from '../utils/storage';

interface User {
  id: string;
  email: string;
  name?: string;
  isAnonymous?: boolean;
}


export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Helper to set guest user
  const setGuestUser = (userId: string) => {
    setUser({
      id: userId,
      email: '',
      name: 'Guest User',
      isAnonymous: true,
    });
  };

  useEffect(() => {
    initializeAuth();
  }, []);

  /**
   * Initialize authentication - handles both guest and registered users
   */
  const initializeAuth = async () => {
    try {
      console.log('[useAuth] Initializing authentication...');
      
      // First, try automatic guest login (creates account if needed)
      const guestResult = await autoLogin();
      console.log('[useAuth] Guest auth initialized:', { success: !!guestResult.userId });      
      // Check if user has full account
      const tokens = await storage.getAuthTokens();
      if (!tokens.accessToken) {
        // No tokens, set guest user
        setUser({
          id: guestResult.userId,
          email: '',
          name: `Guest User`,
          isAnonymous: true,
        });
        setLoading(false);
        return;
      }

      // Check if it's a registered user account
      try {
        const response = await apiGet('/auth/check', {
          headers: {
            Authorization: `Bearer ${tokens.accessToken}`,
          },
        });

        if (response.data.valid) {
          // Registered user
          const isAnon = await isAnonymousUser();
          setUser({
            ...response.data.user,
            isAnonymous: isAnon,
          });
        } else {
          // Token invalid, use guest account
          const status = await getAuthStatus();
          setGuestUser(status.userId || guestResult.userId);
        }
      } catch {
        // API check failed, but we have guest auth
        console.log('[useAuth] API check failed, using guest account');
        const status = await getAuthStatus();
        setGuestUser(status.userId || guestResult.userId);
      }
    } catch (error) {
      console.error('[useAuth] Init failed:', error);
      setError(error instanceof Error ? error.message : 'Authentication failed');
      
      // Even on error, try to set guest user
      try {
        const status = await getAuthStatus();
        if (status.isAuthenticated && status.userId) {
          setGuestUser(status.userId);
        }
      } catch {
        setUser(null);
      }    } finally {
      setLoading(false);
    }
  };

  /**
   * Check authentication status (for refresh)
   */
  const checkAuth = async () => {
    const tokens = await storage.getAuthTokens();
    if (!tokens.accessToken) {
      // Try guest auth
      const status = await getAuthStatus();
      if (status.isAuthenticated) {
        setUser({
          id: status.userId || '',
          email: '',
          name: 'Guest User',
          isAnonymous: true,
        });
      } else {
        setUser(null);
      }
      return;
    }

    try {
      const response = await apiGet('/auth/check', {
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      });

      if (response.data.valid) {
        const isAnon = await isAnonymousUser();
        setUser({
          ...response.data.user,
          isAnonymous: isAnon,
        });
      } else {
        await storage.clearAuthTokens();
        
        // Fall back to guest
        const status = await getAuthStatus();
        if (status.isAuthenticated) {
          setUser({
            id: status.userId || '',
            email: '',
            name: 'Guest User',
            isAnonymous: true,
          });
        } else {
          setUser(null);
        }
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unknown error');
      
      // Try guest fallback
      const status = await getAuthStatus();
      if (status.isAuthenticated) {
        setUser({
          id: status.userId || '',
          email: '',
          name: 'Guest User',
          isAnonymous: true,
        });
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * Logout - handles both registered and guest users
   */
  const logout = async () => {
    try {
      const deviceId = await storage.getDeviceId();

      // If registered user, call backend logout
      if (user && !user.isAnonymous) {
        try {
          await apiPost('/auth/logout', { deviceId });
        } catch (error) {
          console.error('[LOGOUT_API_ERROR]', error);
          // Continue with local logout even if API fails
        }
      }

      // Clear all auth data
      await storage.clearAuthTokens();
      
      // Clear anonymous user data
      await anonymousLogout(true);
      
      setUser(null);

      // Navigate to login (will auto-create new guest account)
      router.replace("/(auth)/login");
    } catch (error) {
      console.error("[LOGOUT_ERROR]", error);
      setError(error instanceof Error ? error.message : 'Logout failed');
    }
  };

  return {
    user, 
    loading, 
    error, 
    checkAuth, 
    logout, 
    isAuthenticated: !!user,
    isAnonymous: user?.isAnonymous ?? false,
  };
}
