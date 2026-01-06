// app/(auth)/register.tsx - FIXED WITH QUERY PARAMS
import { apiPost } from '@/services/api';
import { convertAnonymousToRegistered, isAnonymousUser } from '@/services/auth/anonymousAuth';
import { ErrorHandler } from '@/utils/errorHandler';
import { storage } from '@/utils/storage';
import * as AppleAuthentication from 'expo-apple-authentication';
import { makeRedirectUri } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';


WebBrowser.maybeCompleteAuthSession();

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  // Get mode and skip from query params
  const initialMode = (params.mode as 'login' | 'register') || 'register';
  const skipBackButton = params.skip === 'false';
  
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [appleAuthAvailable, setAppleAuthAvailable] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');


// Explicitly create redirect URI
  const redirectUri = makeRedirectUri({
    scheme: 'com.sabil.justsecurity',
    path: 'oauthredirect'
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: process.env.EXPO_PUBLIC_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    // Don't specify redirectUri - let it use the default
  });

  useEffect(() => {
    console.log('=== GOOGLE AUTH CONFIG ===');
    console.log('Execution Environment:', Constants.executionEnvironment);
    console.log('Android Client ID:', process.env.EXPO_PUBLIC_ANDROID_CLIENT_ID);
    console.log('Redirect URI:', redirectUri);
    console.log('Request Client ID:', request?.clientId);
    console.log('Request Redirect URI:', request?.redirectUri);
    console.log('========================');
  }, [request]);
// Debug

  useEffect(() => {
    checkGuestStatus();
    checkAppleAuth();
  }, []);

  const handleSocialAuth = useCallback(
    async (provider: "google" | "apple", idToken: string) => {
      try {
        if (!idToken) {
          throw new Error("Missing ID token");
        }

        setLoading(true);
        setError(null);

        const deviceId = await storage.getDeviceId();

        const result = await apiPost("/auth/verify", {
          idToken,
          provider,
          deviceInfo: {
            deviceId,
            deviceName: "Mobile Device",
            platform: Platform.OS as 'ios' | 'android',
            osVersion: String(Platform.Version),
            appVersion: "1.0.0",
          },
        });

        if (!result?.data?.success) {
          throw new Error("Authentication failed");
        }

        const { token, refreshToken } = result.data.data;

        if (!token || !refreshToken) {
          throw new Error("Invalid token response");
        }

        // Store tokens
        await storage.setAuthTokens(token, refreshToken);

        // Clean up guest session (ONLY if user was guest)
        if (isGuest) {
          await storage.removeItem("isAnonymous");
          await storage.removeItem("anonymousUserId");
        }

        Alert.alert(
          "Success",
          `Signed in with ${provider === "google" ? "Google" : "Apple"}!`,
          [{ text: "OK", onPress: () => router.replace("/(tabs)") }]
        );
      } catch (err) {
        const appError = ErrorHandler.handle(err);
        setError(appError.message);
      } finally {
        setLoading(false);
      }
    },
    [isGuest, router]
  );

  useEffect(() => {
  console.log('Google Response:', response);
  
  if (response?.type === "success") {
    console.log('Google Auth Success, params:', response.params);
    const { id_token } = response.params;
    
    if (!id_token) {
      console.error('No ID token in response');
      setError('Failed to get authentication token from Google');
      return;
    }
    
    handleSocialAuth("google", id_token);
  } else if (response?.type === "error") {
    console.error('Google Auth Error:', response.error);
    setError(response.error?.message || 'Google authentication failed');
  }
}, [response, handleSocialAuth]);

  const checkGuestStatus = async () => {
    const anonymous = await isAnonymousUser();
    setIsGuest(anonymous);
  };

  const checkAppleAuth = async () => {
    const available = await AppleAuthentication.isAvailableAsync();
    setAppleAuthAvailable(available);
  };

  const handleGoogleSignIn = async () => {
    try {
      setError(null);
      await promptAsync();
    } catch (err) {
      const appError = ErrorHandler.handle(err);
      setError(appError.message);
    }
  };

  const handleAppleSignIn = async () => {
    try {
      setError(null);
      setLoading(true);

      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      const { identityToken } = credential;

      if (identityToken) {
        await handleSocialAuth('apple', identityToken);
      } else {
        throw new Error('No identity token received from Apple');
      }
    } catch (err: any) {
      if (err.code === 'ERR_REQUEST_CANCELED') {
        console.log('[Apple Auth] User canceled');
      } else {
        const appError = ErrorHandler.handle(err);
        setError(appError.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      setError(null);

      if (!email || !password) {
        setError('Please fill in all fields');
        return;
      }

      if (mode === 'register') {
        if (!name) {
          setError('Please enter your name');
          return;
        }

        if (password !== confirmPassword) {
          setError('Passwords do not match');
          return;
        }

        if (password.length < 8) {
          setError('Password must be at least 8 characters');
          return;
        }
      }

      setLoading(true);

      if (mode === 'register') {
        if (isGuest) {
          const result = await convertAnonymousToRegistered(email, password, name);

          if (result.success) {
            Alert.alert(
              'Account Created Successfully',
              'Your account has been created successfully.',
              [{ text: 'OK', onPress: () => router.replace('/(tabs)') }]
            );
            return;
          } else {
            setError('Failed to convert account. Please try again.');
            return;
          }
        } else {
          const endpoint = '/auth/email-register';
          const result = await apiPost(endpoint, {
            email,
            password,
            name,
            deviceInfo: {
              deviceId: await storage.getDeviceId(),
              deviceName: 'Mobile Device',
              platform: Platform.OS.toLowerCase() as 'ios' | 'android',
              osVersion: Platform.Version.toString(),
              appVersion: '1.0.0',
            },
          });

          if (result?.data?.success) {
            Alert.alert(
              'Registration Successful',
              'Your account has been created. Please log in.',
              [{ text: 'OK', onPress: () => setMode('login') }]
            );
            return;
          }        }
      } else {
        const endpoint = '/auth/email-login';
        const result = await apiPost(endpoint, {
          email,
          password,
          deviceInfo: {
            deviceId: await storage.getDeviceId(),
            deviceName: 'Mobile Device',
            platform: Platform.OS as 'ios' | 'android',
            osVersion: String(Platform.Version),
            appVersion: '1.0.0',
          },
        });

        if (result.data.success) {
          await storage.setAuthTokens(
            result.data.data.token,
            result.data.data.refreshToken
          );

          await storage.removeItem('isAnonymous');
          await storage.removeItem('anonymousUserId');
          router.replace('/(tabs)');
        }
      }
    } catch (err) {
      const appError = ErrorHandler.handle(err);
      setError(appError.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
      router.replace('/(tabs)/account');
     
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.innerContainer}>
          <LinearGradient
            colors={['#1e293b', '#0f172a']}
            style={styles.backgroundGradient}
          />

          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <View style={styles.backButtonCircle}>
                <Text style={styles.backArrow}>←</Text>
              </View>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.contentContainer}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.subtitleContainer}>
              <Text style={styles.subtitle}>
                {mode === 'login'
                  ? 'Sign in to continue protecting your device'
                  : isGuest
                  ? 'Sign up to save your progress'
                  : 'Join JustSecurity for complete protection'}
              </Text>
            </View>

            {/* Error Message */}
            {error && (
              <View style={styles.errorContainer}>
                <View style={styles.errorIcon}>
                  <Text style={styles.errorIconText}>!</Text>
                </View>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Social Sign In Buttons
            <View style={styles.socialContainer}>
              <TouchableOpacity
                style={styles.googleButton}
                onPress={handleGoogleSignIn}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Image
                  source={require('@/assets/icons/google.png')}
                  style={styles.socialIcon}
                />
                <Text style={styles.googleButtonText}>
                  Continue with Google
                </Text>
              </TouchableOpacity>

              {appleAuthAvailable && (
                <AppleAuthentication.AppleAuthenticationButton
                  buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                  buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                  cornerRadius={12}
                  style={styles.appleAuthButton}
                  onPress={handleAppleSignIn}
                />
              )}
            </View>*/}

            {/* Divider */}
           {/* <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View> */}

            {/* Email/Password Form */}
            <View style={styles.formContainer}>
              {mode === 'register' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Full Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your name"
                    placeholderTextColor="#64748b"
                    value={name}
                    onChangeText={setName}
                    editable={!loading}
                  />
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="your@email.com"
                  placeholderTextColor="#64748b"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter password"
                  placeholderTextColor="#64748b"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  editable={!loading}
                />
              </View>

              {mode === 'register' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Re-enter password"
                    placeholderTextColor="#64748b"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    editable={!loading}
                  />
                </View>
              )}

              {mode === 'login' && (
                <TouchableOpacity
                  style={styles.forgotPasswordButton}
                  onPress={() => Alert.alert('Coming Soon', 'Password reset will be available soon.')}
                >
                  <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#10b981', '#059669']}
                style={styles.submitGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {mode === 'login' ? 'Sign In' : isGuest ? 'Sign Up' : 'Create Account'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Mode Toggle */}
            <View style={styles.toggleContainer}>
              <Text style={styles.toggleText}>
                {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError(null);
                  setEmail('');
                  setPassword('');
                  setConfirmPassword('');
                  setName('');
                }}
                disabled={loading}
              >
                <Text style={styles.toggleLink}>
                  {mode === 'login' ? 'Sign Up' : 'Sign In'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.bottomSpacer} />
          </ScrollView>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20 },
  backgroundGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingBottom: 10 
  },
  backButton: { width: 44, height: 44, marginLeft: 10 },
  backButtonCircle: { 
    width: 44, 
    lineHeight: 44, 
    borderRadius: 22, 
    backgroundColor: '#10b981', 
    height: 44, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  subtitleContainer: {
    marginBottom: 32,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    lineHeight: 20,
    textAlign: 'center',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
  },
  errorIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  errorIconText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  errorText: {
    flex: 1,
    color: '#fca5a5',
    fontSize: 14,
    lineHeight: 18,
  },
  socialContainer: {
    marginBottom: 32,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 12,
  },
  googleButtonText: {
    color: '#1e293b',
    fontSize: 16,
    fontWeight: '700',
  },
  socialIcon: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
    marginRight: 10,
  },
  appleAuthButton: {
    width: '100%',
    height: 48,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
  },
  dividerText: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600',
    marginHorizontal: 16,
  },
  formContainer: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#fff',
    fontSize: 16,
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  forgotPasswordText: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '600',
  },
  submitButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#10b981',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  submitGradient: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  toggleLink: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '700',
  },
  bottomSpacer: { height: 40 },
});