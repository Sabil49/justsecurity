// app/_layout.tsx - FIXED
import { backgroundTaskService } from '@/services/BackgroundTaskService';
import * as BackgroundFetch from 'expo-background-fetch';
import { useFonts } from "expo-font";
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Keep splash visible
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  
  const [fontsLoaded, fontError] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  const [authReady, setAuthReady] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Force run background task immediately (for testing - dev only)
  async function testBackgroundTask() {
    if (!__DEV__) return;
    try {
      await BackgroundFetch.setMinimumIntervalAsync(60); // 1 minute for testing
      console.log('Background task will run in ~1 minute');
    } catch (error) {
      console.error('Test failed:', error);
    }
  }

  useEffect(() => {
    initializeAuth();
    // Initialize background tasks on app startup
    backgroundTaskService.registerBackgroundTasks()
      .catch(console.error);

    if (__DEV__) {
      testBackgroundTask();
    }
    return () => {
      // Cleanup if needed
      backgroundTaskService.unregisterBackgroundTasks();
    };
  }, []);

  // Handle navigation based on auth state
  useEffect(() => {
    if (!authReady || !fontsLoaded) return;

    const inAuthGroup = segments[0] === '(auth)';
    const isRegisterScreen = segments[1] === 'register';

    // FIXED: Allow anonymous users to access register screen
    if (isAuthenticated && !isAnonymous && inAuthGroup && !isRegisterScreen) {
      console.log('[APP] Registered user in auth screens (not register), redirecting to main app');
      router.replace('/(tabs)');
    } else if (!isAuthenticated && !inAuthGroup) {
      console.log('[APP] No authentication, redirecting to login');
      router.replace('/(auth)/login');
    }
    // Allow authenticated anonymous users to stay on register screen
    else if (isAuthenticated && isAnonymous && isRegisterScreen) {
      console.log('[APP] Anonymous user on register screen - allowing access');
      // Do nothing - let them stay on register
    }
  }, [isAuthenticated, isAnonymous, segments, authReady, fontsLoaded, router]);

  // Hide splash when everything is ready
  useEffect(() => {
    if ((fontsLoaded || fontError) && authReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, authReady]);

  const initializeAuth = async () => {
    try {
      console.log('[APP] Initializing authentication...');
      
      // Simulate auth check
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // FIXED: Set to anonymous initially so users can access register
      setIsAuthenticated(true);
      setIsAnonymous(true); // Changed to true for anonymous access
      
    } catch (error) {
      console.error('[APP] Authentication failed:', error);
      setIsAuthenticated(false);
      setIsAnonymous(true);
    } finally {
      setAuthReady(true);
    }
  };

  // Loading screen with bold security theme
  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={['#1e293b', '#0f172a']}
          style={styles.loadingGradient}
        >
          <View style={styles.loadingContent}>
            <View style={styles.shieldCircle}>
              <Text style={styles.shieldIcon}>🛡️</Text>
            </View>
            <ActivityIndicator size="large" color="#10b981" style={styles.spinner} />
            <Text style={styles.loadingText}>JUSTSECURITY</Text>
            <Text style={styles.loadingSubtext}>Loading Protection...</Text>
          </View>
        </LinearGradient>
      </View>
    );
  }

  if (!authReady) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={['#1e293b', '#0f172a']}
          style={styles.loadingGradient}
        >
          <View style={styles.loadingContent}>
            <View style={styles.shieldCircle}>
              <Text style={styles.shieldIcon}>🛡️</Text>
            </View>
            <ActivityIndicator size="large" color="#10b981" style={styles.spinner} />
            <Text style={styles.loadingText}>INITIALIZING</Text>
            <Text style={styles.loadingSubtext}>Securing your device...</Text>
          </View>
        </LinearGradient>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Stack>
        <Stack.Screen
          name="(auth)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="(modals)"
          options={{
            presentation: "modal",
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="webshield"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="scan"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="paywall"
          options={{
            presentation: "modal",
            headerShown: false,
          }}
        />
        
        <Stack.Screen
          name="+not-found"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
    </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  loadingGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContent: {
    alignItems: 'center',
  },
  shieldCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    borderWidth: 3,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  shieldIcon: {
    fontSize: 64,
  },
  spinner: {
    marginBottom: 24,
  },
  loadingText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 2,
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#64748b',
    letterSpacing: 0.5,
  },
});