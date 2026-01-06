// app/(modals)/speed-test.tsx - BOLD SECURITY THEME
import {
  SpeedTestProgress,
  SpeedTestResult,
  speedTestService
} from '@/services/SpeedTestService';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

type TestStage = 'initializing' | 'testing' | 'results' | 'error';

export default function SpeedTestScreen() {
  const router = useRouter();
  const [stage, setStage] = useState<TestStage>('initializing');
  const [progress, setProgress] = useState<SpeedTestProgress | null>(null);
  const [result, setResult] = useState<SpeedTestResult | null>(null);
  const [networkName, setNetworkName] = useState<string>('Network');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const pulseAnimationRef = useRef<Animated.CompositeAnimation | null>(null);
  const initTimeoutRef = useRef<number | null>(null);

   useEffect(() => {
     initializeTest();
     startPulseAnimation();
    return () => {
      pulseAnimationRef.current?.stop();
      if (initTimeoutRef.current) {
        clearTimeout(initTimeoutRef.current);
      }
    };
   }, []);

  useEffect(() => {
    if (stage === 'results') {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, [stage]);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const initializeTest = async () => {
    try {
      const networkInfo = await speedTestService.getNetworkInfo();
      
      if (!networkInfo.isConnected) {
        setErrorMessage('No internet connection detected. Please check your network settings.');
        setStage('error');
        return;
      }

      setNetworkName(networkInfo.ssid || networkInfo.type || 'Network');
      
      initTimeoutRef.current = setTimeout(() => {
        handleStartTest();
      }, 1000);
    } catch (error) {
      console.error('[INIT_ERROR]', error);
      setErrorMessage('Failed to initialize speed test. Please try again.');
      setStage('error');
    }
  };

  const handleStartTest = async () => {
    try {
      setStage('testing');
      setResult(null);
      setProgress({ phase: 'initializing', progress: 0 });
      setErrorMessage('');

      const testResult = await speedTestService.runSpeedTest((p) => {
        setProgress(p);
      });

      setResult(testResult);
      setStage('results');
    } catch (error: any) {
      console.error('[SPEED_TEST_ERROR]', error);
      
      if (error.message === 'Test cancelled by user') {
        router.back();
      } else {
        setErrorMessage(error.message || 'Speed test failed. Please check your connection and try again.');
        setStage('error');
      }
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Speed Test',
      'Are you sure you want to cancel the test?',
      [
        { text: 'Continue Testing', style: 'cancel' },
        {
          text: 'Cancel Test',
          style: 'destructive',
          onPress: () => {
            speedTestService.cancelSpeedTest();
            router.back();
          },
        },
      ]
    );
  };

  const handleRetry = () => {
    setStage('initializing');
    setErrorMessage('');
    initializeTest();
  };

  const getPhaseTitle = (phase: SpeedTestProgress['phase']): string => {
    switch (phase) {
      case 'initializing':
        return 'Preparing test...';
      case 'ping':
        return 'Testing latency';
      case 'download':
        return 'Testing download';
      case 'upload':
        return 'Testing upload';
      case 'complete':
        return 'Test complete';
      default:
        return 'Running test';
    }
  };

  const getPhaseSubtitle = (phase: SpeedTestProgress['phase']): string => {
    switch (phase) {
      case 'initializing':
        return 'Setting up connection...';
      case 'ping':
        return 'Measuring response time and jitter';
      case 'download':
        return `Checking download speed on ${networkName}`;
      case 'upload':
        return `Checking upload speed on ${networkName}`;
      case 'complete':
        return 'Analyzing results...';
      default:
        return '';
    }
  };

  const formatSpeed = (speed: number | undefined): { value: string; unit: string } => {
    if (!speed) return { value: '--', unit: '' };
    if (speed >= 1000) return { value: (speed / 1000).toFixed(1), unit: 'Gbps' };
    if (speed < 1) return { value: (speed * 1000).toFixed(0), unit: 'Kbps' };
    return { value: speed.toFixed(1), unit: 'Mbps' };
  };

  return (
   <SafeAreaProvider>
    <SafeAreaView style={styles.container}> 
    <View style={styles.innerContainer}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} disabled={stage === 'testing'} style={styles.backButton}>
          <View style={[styles.backButtonCircle, stage === 'testing' && { backgroundColor: 'rgba(204, 214, 211, 0.2)' }]}>
            <Text style={styles.backArrow}>←</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Speed Test</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {stage === 'initializing' && (
          <View style={styles.centerContainer}>
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <View style={styles.illustrationContainer}>
                <SpeedTestIllustration animated />
              </View>
            </Animated.View>

            <Text style={styles.title}>Initializing Speed Test</Text>
            <Text style={styles.subtitle}>Preparing to test your connection...</Text>

            <View style={styles.loadingDots}>
              <View style={styles.loadingDot} />
              <View style={[styles.loadingDot, styles.loadingDotDelay1]} />
              <View style={[styles.loadingDot, styles.loadingDotDelay2]} />
            </View>
          </View>
        )}

        {stage === 'testing' && progress && (
          <View style={styles.testingContainer}>
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <View style={styles.illustrationContainer}>
                <SpeedTestIllustration animated={progress.phase !== 'complete'} />
              </View>
            </Animated.View>

            <Text style={styles.title}>{getPhaseTitle(progress.phase)}</Text>
            <Text style={styles.subtitle}>{getPhaseSubtitle(progress.phase)}</Text>

            <View style={styles.progressBarContainer}>
              <View style={styles.progressBar}>
                <Animated.View style={[styles.progressFill, { width: `${progress.progress}%` }]} />
              </View>
              <Text style={styles.progressText}>{Math.round(progress.progress)}%</Text>
            </View>

            <View style={styles.speedCard}>
              <Text style={styles.speedCardTitle}>{networkName}</Text>

              <View style={styles.speedRow}>
                <View style={styles.speedColumn}>
                  <Text style={styles.speedLabel}>Download</Text>
                  <View style={styles.speedIconContainer}>
                    <Text style={styles.speedIcon}>↓</Text>
                  </View>
                  
                  <View style={styles.speedBar}>
                    {Array.from({ length: 12 }).map((_, i) => {
                      const isActive = progress.phase === 'download' 
                        ? i < (progress.currentSpeed || 0) / 8
                        : progress.downloadSpeed 
                          ? i < (progress.downloadSpeed || 0) / 8
                          : false;
                      
                      return (
                        <View key={i} style={[styles.speedBarSegment, isActive && styles.speedBarSegmentActive]} />
                      );
                    })}
                  </View>
                  
                  <Text style={styles.speedValue}>
                    {formatSpeed(progress.phase === 'download' ? progress.currentSpeed : progress.downloadSpeed).value}
                  </Text>
                  <Text style={styles.speedUnit}>{formatSpeed(progress.phase === 'download' ? progress.currentSpeed : progress.downloadSpeed).unit}</Text>
                </View>

                <View style={styles.speedColumn}>
                  <Text style={styles.speedLabel}>Upload</Text>
                  <View style={styles.speedIconContainer}>
                    <Text style={styles.speedIcon}>↑</Text>
                  </View>
                  
                  <View style={styles.speedBar}>
                    {Array.from({ length: 12 }).map((_, i) => {
                      const isActive = progress.phase === 'upload' 
                        ? i < (progress.currentSpeed || 0) / 8
                        : progress.uploadSpeed 
                          ? i < (progress.uploadSpeed || 0) / 8
                          : false;
                      
                      return (
                        <View key={i} style={[styles.speedBarSegment, isActive && styles.speedBarSegmentActiveUpload]} />
                      );
                    })}
                  </View>
                  
                  <Text style={styles.speedValue}>
                    {formatSpeed(progress.phase === 'upload' ? progress.currentSpeed : progress.uploadSpeed).value}
                  </Text>
                  <Text style={styles.speedUnit}>{formatSpeed(progress.phase === 'upload' ? progress.currentSpeed : progress.uploadSpeed).unit}</Text>
                </View>
              </View>

              {progress.ping && (
                <View style={styles.pingDisplay}>
                  <Text style={styles.pingLabel}>Ping</Text>
                  <Text style={styles.pingValue}>{progress.ping} ms</Text>
                </View>
              )}
            </View>

            <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
              <Text style={styles.cancelButtonText}>Cancel Test</Text>
            </TouchableOpacity>
          </View>
        )}

        {stage === 'results' && result && (
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={styles.resultsContainer}>
              <View style={styles.qualityBadge}>
                <Text style={styles.qualityIcon}>{result.qualityIcon}</Text>
              </View>

              <Text style={styles.resultTitle}>Your connection is {result.quality}</Text>

              <View style={styles.speedCard}>
                <Text style={styles.speedCardTitle}>{result.networkName}</Text>

                <View style={styles.speedRow}>
                  <View style={styles.speedColumn}>
                    <Text style={styles.speedLabel}>Download</Text>
                    <View style={styles.speedIconContainer}>
                      <Text style={styles.speedIcon}>↓</Text>
                    </View>
                    
                    <View style={styles.speedBar}>
                      {Array.from({ length: 12 }).map((_, i) => (
                        <View key={i} style={[styles.speedBarSegment, i < result.downloadSpeed / 8 && styles.speedBarSegmentActive]} />
                      ))}
                    </View>
                    
                    <Text style={styles.speedValue}>{formatSpeed(result.downloadSpeed).value}</Text>
                    <Text style={styles.speedUnit}>{formatSpeed(result.downloadSpeed).unit}</Text>
                  </View>

                  <View style={styles.speedColumn}>
                    <Text style={styles.speedLabel}>Upload</Text>
                    <View style={styles.speedIconContainer}>
                      <Text style={styles.speedIcon}>↑</Text>
                    </View>
                    
                    <View style={styles.speedBar}>
                      {Array.from({ length: 12 }).map((_, i) => (
                        <View key={i} style={[styles.speedBarSegment, i < result.uploadSpeed / 8 && styles.speedBarSegmentActiveUpload]} />
                      ))}
                    </View>
                    
                    <Text style={styles.speedValue}>{formatSpeed(result.uploadSpeed).value}</Text>
                    <Text style={styles.speedUnit}>{formatSpeed(result.uploadSpeed).unit}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Ping</Text>
                  <Text style={styles.statValue}>{result.ping} ms</Text>
                  <Text style={styles.statDescription}>Response time</Text>
                </View>
                
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Jitter</Text>
                  <Text style={styles.statValue}>{result.jitter} ms</Text>
                  <Text style={styles.statDescription}>Stability</Text>
                </View>
              </View>

              <View style={styles.qualityCard}>
                <Text style={styles.qualityMessage}>{result.qualityMessage}</Text>
              </View>

              <TouchableOpacity style={styles.retestButton} onPress={handleStartTest}>
                <LinearGradient colors={['#10b981', '#059669']} style={styles.retestButtonGradient}>
                  <Text style={styles.retestButtonText}>Test Again</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        {stage === 'error' && (
          <View style={styles.centerContainer}>
            <View style={styles.errorIcon}>
              <Text style={styles.errorIconText}>⚠️</Text>
            </View>

            <Text style={styles.title}>Test Failed</Text>
            <Text style={styles.errorText}>{errorMessage}</Text>

            <View style={styles.errorActions}>
              <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
                <LinearGradient colors={['#10b981', '#059669']} style={styles.retryButtonGradient}>
                  <Text style={styles.retryButtonText}>Try Again</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={styles.backToHomeButton} onPress={() => router.back()}>
                <Text style={styles.backToHomeButtonText}>Go Back</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
    </SafeAreaView>
   </SafeAreaProvider>
  );
}

interface SpeedTestIllustrationProps {
  animated?: boolean;
}

function SpeedTestIllustration({ animated = false }: SpeedTestIllustrationProps) {
  return (
    <Svg width="200" height="150" viewBox="0 0 200 150">
      <Path d="M50 90 L50 40 L150 40 L150 90 L160 100 L40 100 Z" stroke="#10b981" strokeWidth="2" fill="none" />
      <Path d="M55 45 L145 45 L145 85 L55 85 Z" fill="#10b981" opacity="0.1" />
      {animated && (
        <>
          <Circle cx="100" cy="62" r="15" stroke="#10b981" strokeWidth="1" fill="none" opacity="0.3" />
          <Circle cx="100" cy="62" r="25" stroke="#10b981" strokeWidth="1" fill="none" opacity="0.2" />
          <Circle cx="100" cy="62" r="35" stroke="#10b981" strokeWidth="1" fill="none" opacity="0.1" />
        </>
      )}
      <Path d="M85 65 L100 60 L115 65" stroke="#10b981" strokeWidth="2" fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative',paddingTop: 20 },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  backButton: { width: 44, height: 44 , marginLeft: 10 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 40 },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  testingContainer: { alignItems: 'center', paddingVertical: 20 },
  resultsContainer: { alignItems: 'center', paddingVertical: 20 },
  illustrationContainer: { marginBottom: 20 },
  title: { fontSize: 20, fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 15, color: '#94a3b8', textAlign: 'center', marginBottom: 32, paddingHorizontal: 20 },
  loadingDots: { flexDirection: 'row', gap: 8, marginTop: 10 },
  loadingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10b981' },
  loadingDotDelay1: { opacity: 0.7 },
  loadingDotDelay2: { opacity: 0.4 },
  progressBarContainer: { width: '100%', marginBottom: 10 },
  progressBar: { width: '100%', height: 6, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 3, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 3 },
  progressText: { fontSize: 14, fontWeight: '700', color: '#10b981', textAlign: 'center' },
  speedCard: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 16, padding: 24, width: '100%', marginBottom: 14, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  speedCardTitle: { fontSize: 16, fontWeight: '700', color: '#cbd5e1', textAlign: 'center', marginBottom: 14 },
  speedRow: { flexDirection: 'row', justifyContent: 'space-around', gap: 16 },
  speedColumn: { alignItems: 'center', flex: 1 },
  speedLabel: { fontSize: 12, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '800' },
  speedIconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(15, 23, 42, 0.8)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  speedIcon: { fontSize: 20, color: '#cbd5e1' },
  speedBar: { flexDirection: 'row', gap: 2, marginBottom: 12, height: 48, alignItems: 'flex-end' },
  speedBarSegment: { width: 4, height: '20%', backgroundColor: '#334155', borderRadius: 2 },
  speedBarSegmentActive: { backgroundColor: '#10b981', height: '100%' },
  speedBarSegmentActiveUpload: { backgroundColor: '#3b82f6', height: '100%' },
  speedValue: { fontSize: 28, fontWeight: '800', color: '#fff' },
  speedUnit: { fontSize: 12, fontWeight: '600', color: '#64748b', marginTop: 2 },
  pingDisplay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: 'rgba(71, 85, 105, 0.3)', gap: 12 },
  pingLabel: { fontSize: 14, color: '#64748b', fontWeight: '700' },
  pingValue: { fontSize: 18, fontWeight: '800', color: '#fff' },
  qualityBadge: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(30, 41, 59, 0.8)', alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  qualityIcon: { fontSize: 30 },
  resultTitle: { fontSize: 20, fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: 32 },
  statsContainer: { flexDirection: 'row', width: '100%', gap: 12, marginBottom: 14 },
  statCard: { flex: 1, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  statLabel: { fontSize: 12, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '800' },
  statValue: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4 },
  statDescription: { fontSize: 11, color: '#475569' },
  qualityCard: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 20, width: '100%', marginBottom: 14, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  qualityMessage: { fontSize: 14, color: '#cbd5e1', textAlign: 'center', lineHeight: 20 },
  cancelButton: { marginTop: 16, paddingVertical: 12, paddingHorizontal: 24 },
  cancelButtonText: { color: '#ef4444', fontSize: 15, fontWeight: '700' },
  retestButton: { width: '100%', borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  retestButtonGradient: { paddingVertical: 16, alignItems: 'center' },
  retestButtonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  errorIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(30, 41, 59, 0.8)', alignItems: 'center', justifyContent: 'center', marginBottom: 14, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  errorIconText: { fontSize: 30 },
  errorText: { fontSize: 15, color: '#94a3b8', textAlign: 'center', marginBottom: 32, paddingHorizontal: 32, lineHeight: 22 },
  errorActions: { width: '100%', gap: 12 },
  retryButton: { width: '100%', borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  retryButtonGradient: { paddingVertical: 16, alignItems: 'center' },
  retryButtonText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  backToHomeButton: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  backToHomeButtonText: { color: '#cbd5e1', fontSize: 16, fontWeight: '700' },
});