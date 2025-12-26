// app/(auth)/login.tsx - BOLD SECURITY THEME
import { autoLogin } from '@/services/auth/anonymousAuth';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState<'initializing' | 'ready' | 'error'>('initializing');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [pulseAnim] = useState(new Animated.Value(1));
  const mountedRef = useRef(true);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  useEffect(() => {
    const skipAutoLogin = params.skip === 'true';
    
    if (skipAutoLogin) {
      setStatus('ready');
    } else {
      performAutoLogin();
    }

    // Start pulse animation
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();

    return () => {
      animation.stop();
      mountedRef.current = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [params]);

  const performAutoLogin = async () => {
    try {
      if (mountedRef.current) setStatus('initializing');
      console.log('[Login] Starting automatic authentication...');
      
      const result = await autoLogin();
      
      if (__DEV__) {
        console.log('[Login] Authentication successful:', {
          userId: result.userId,
          isAnonymous: result.isAnonymous
        });
      }

      // Delayed navigation with cancellation
      timeoutRef.current = setTimeout(() => {
        if (mountedRef.current) {
          router.replace('/(tabs)');
        }
      }, 500);      
    } catch (error) {
      console.error('[Login] Auto-login failed:', error);
      if (mountedRef.current) {
        setErrorMessage(error instanceof Error ? error.message : 'Failed to initialize app');
        setStatus('error');
      }
    }
  };

  // Ready state - manual login options
  if (status === 'ready') {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#1e293b', '#0f172a']}
          style={styles.backgroundGradient}
        />
        
        <View style={styles.manualContainer}>
          <Animated.View style={[styles.logoContainer, { transform: [{ scale: pulseAnim }] }]}>
            <LinearGradient
              colors={['#3b82f6', '#2563eb']}
              style={styles.logoGradient}
            >
              <Text style={styles.logoText}>JS</Text>
            </LinearGradient>
          </Animated.View>
          
          <Text style={styles.title}>JustSecurity</Text>
          <Text style={styles.subtitle}>Complete Device Protection</Text>
          
          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push('/(auth)/register' as any)}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#10b981', '#059669']}
                style={styles.buttonGradient}
              >
                <Text style={styles.primaryButtonText}>Create Account</Text>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.push('/(auth)/register?mode=login' as any)}
              activeOpacity={0.85}
            >
              <Text style={styles.secondaryButtonText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // Error state
  if (status === 'error') {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#1e293b', '#0f172a']}
          style={styles.backgroundGradient}
        />
        
        <View style={styles.errorContainer}>
          <View style={styles.errorIconBox}>
            <Text style={styles.errorIcon}>⚠</Text>
          </View>
          
          <Text style={styles.title}>Connection Error</Text>
          
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
          
          <TouchableOpacity
            style={styles.retryButton}
            onPress={performAutoLogin}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={['#10b981', '#059669']}
              style={styles.buttonGradient}
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </LinearGradient>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.manualButton}
            onPress={() => setStatus('ready')}
            activeOpacity={0.85}
          >
            <Text style={styles.manualButtonText}>Sign In Manually</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Loading state
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1e293b', '#0f172a']}
        style={styles.backgroundGradient}
      />
      
      <View style={styles.loadingContainer}>
        <Animated.View style={[styles.loadingShield, { transform: [{ scale: pulseAnim }] }]}>
          <LinearGradient
            colors={['#10b981', '#059669']}
            style={styles.shieldGradient}
          >
            <Text style={styles.shieldEmoji}>🛡️</Text>
          </LinearGradient>
        </Animated.View>
        
        <Text style={styles.loadingTitle}>JustSecurity</Text>
        <Text style={styles.loadingSubtitle}>Initializing Protection</Text>
        
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#10b981" />
        </View>
        
        <View style={styles.statusRow}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Setting up secure environment...</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  backgroundGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingShield: {
    marginBottom: 32,
  },
  shieldGradient: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10b981',
    shadowOpacity: 0.6,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 10 },
  },
  shieldEmoji: {
    fontSize: 60,
  },
  loadingTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  loadingSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 40,
  },
  loaderContainer: {
    marginBottom: 24,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 10,
  },
  statusText: {
    fontSize: 13,
    color: '#64748b',
  },
  manualContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 32,
  },
  logoGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 40,
    fontWeight: '800',
    color: '#fff',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 48,
    textAlign: 'center',
  },
  buttonsContainer: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#10b981',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  buttonGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  secondaryButton: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorIconBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#ef4444',
  },
  errorIcon: {
    fontSize: 40,
    color: '#ef4444',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 12,
    padding: 20,
    marginVertical: 32,
    width: '100%',
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#10b981',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  manualButton: {
    paddingVertical: 12,
  },
  manualButtonText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: '700',
  },
});