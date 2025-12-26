// app/scan/index.tsx - BOLD SECURITY THEME
import { useScan } from '@/hooks/scancentre/useScan';
import { ScanOptions } from '@/types/scancentretypes';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

type ScanStage = {
  id: string;
  title: string;
  icon: string;
  weight: number;
};

const SCAN_STAGES: ScanStage[] = [
  { id: 'apps', title: 'Checking installed apps', icon: '📱', weight: 25 },
  { id: 'files', title: 'Checking storage & files', icon: '📁', weight: 30 },
  { id: 'wifi', title: 'Checking Wi-Fi network', icon: '📶', weight: 15 },
  { id: 'threats', title: 'Checking hidden threats', icon: '🔍', weight: 15 },
  { id: 'performance', title: 'Checking performance issues', icon: '⚡', weight: 10 },
  { id: 'privacy', title: 'Checking privacy risks', icon: '🔐', weight: 5 },
];

export default function ScanningScreen() {
  const router = useRouter();
  const {
    isScanning,
    progress,
    scanned,
    elapsedMs,
    findings,
    error,
    startScan,
    cancelScan,
    reset,
  } = useScan();

  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);
  
  const hasStartedScanRef = useRef(false);
  const hasNavigatedRef = useRef(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (!hasStartedScanRef.current) {
      hasStartedScanRef.current = true;
      
      const options: ScanOptions = {
        type: 'smart',
      };
      
      startScan(options).catch(err => {
        console.error('Failed to start scan:', err);
        Alert.alert('Scan Error', 'Failed to start scan. Please try again.');
      });
    }

    // Start animations
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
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
    pulseAnimation.start();

    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.6,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.3,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );
    glowAnimation.start();

    return () => {
      pulseAnimation.stop();
      glowAnimation.stop();
      if (!hasNavigatedRef.current) {
        reset();
      }
    };
  }, [startScan, reset, pulseAnim, glowAnim]);
  useEffect(() => {
    let accumulatedWeight = 0;
    let currentStage = 0;
    let progressInCurrentStage = 0;
    
    for (let i = 0; i < SCAN_STAGES.length; i++) {
      const stageStartProgress = accumulatedWeight;
      const stageEndProgress = accumulatedWeight + SCAN_STAGES[i].weight;
      
      if (progress >= stageStartProgress && progress < stageEndProgress) {
        currentStage = i;
        const progressInStage = progress - stageStartProgress;
        progressInCurrentStage = (progressInStage / SCAN_STAGES[i].weight) * 100;
        break;
      } else if (progress >= stageEndProgress) {
        accumulatedWeight += SCAN_STAGES[i].weight;
      }
    }
    
    if (progress >= 100) {
      currentStage = SCAN_STAGES.length - 1;
      progressInCurrentStage = 100;
    }
    
    setCurrentStageIndex(currentStage);
    setStageProgress(Math.min(progressInCurrentStage, 100));
    
  }, [progress]);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    
    if (!isScanning && progress === 100 && !error && !hasNavigatedRef.current) {
      hasNavigatedRef.current = true;
      
      timeoutId = setTimeout(() => {
        router.push({
          pathname: '/scan/results',
          params: {
            threatsFound: findings.length.toString(),
            scanned: scanned.toString(),
            duration: Math.floor(elapsedMs / 1000).toString(),
          },
        });
      }, 500);
    }
    
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [isScanning, progress, error, router, findings, scanned, elapsedMs]);
  const handleCancel = () => {
    Alert.alert(
      'Cancel Scan',
      'Are you sure you want to cancel the scan?',
      [
        { text: 'Continue Scanning', style: 'cancel' },
        {
          text: 'Cancel',
          style: 'destructive',
          onPress: () => {
            cancelScan();
            router.back();
          },
        },
      ]
    );
  };

  const currentStage = SCAN_STAGES[currentStageIndex];

  if (error) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
        <ScrollView contentContainerStyle={styles.errorContainer}>
          <View style={styles.errorIcon}>
            <Text style={styles.errorIconText}>⚠️</Text>
          </View>
          <Text style={styles.errorTitle}>Scan Error</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity 
            style={styles.errorButton} 
            onPress={() => {
              reset();
              router.back();
            }}
          >
            <LinearGradient colors={['#ef4444', '#dc2626']} style={styles.errorButtonGradient}>
              <Text style={styles.errorButtonText}>Go Back</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Scanning Device</Text>
          <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.scanContainer}>
          <Animated.View style={[styles.scanCircle, { transform: [{ scale: pulseAnim }] }]}>
            <Animated.View style={[styles.scanGlow, { opacity: glowAnim }]} />
            <View style={styles.scanInner}>
              <Text style={styles.scanIcon}>🔍</Text>
              <Text style={styles.scanPercentage}>{Math.round(progress)}%</Text>
            </View>
          </Animated.View>

          <View style={styles.stageInfo}>
            <Text style={styles.stageIcon}>{currentStage.icon}</Text>
            <Text style={styles.stageTitle}>{currentStage.title}</Text>
            <Text style={styles.stageProgress}>
              {Math.round(stageProgress)}% of this stage
            </Text>
          </View>

          <View style={styles.progressBarContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressLabel}>{currentStage.title}</Text>
          </View>

          {findings.length > 0 && (
            <View style={styles.findingsAlert}>
              <Text style={styles.findingsIcon}>⚠️</Text>
              <View style={styles.findingsContent}>
                <Text style={styles.findingsCount}>{findings.length}</Text>
                <Text style={styles.findingsLabel}>
                  {findings.length === 1 ? 'Issue Found' : 'Issues Found'}
                </Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.stagesOverview}>
          <Text style={styles.overviewTitle}>Scan Progress</Text>
          {SCAN_STAGES.map((stage, index) => {
            const isComplete = index < currentStageIndex;
            const isActive = index === currentStageIndex;
            const isPending = index > currentStageIndex;

            return (
              <View key={stage.id} style={styles.stageRow}>
                <View style={styles.stageRowContent}>
                  <Text style={styles.stageRowIcon}>{stage.icon}</Text>
                  <Text style={[
                    styles.stageRowText,
                    isActive && styles.stageRowTextActive,
                    isComplete && styles.stageRowTextComplete,
                  ]}>
                    {stage.title}
                  </Text>
                </View>
                <View style={styles.stageStatus}>
                  {isComplete && <Text style={styles.statusComplete}>✓</Text>}
                  {isActive && <Text style={styles.statusActive}>⟳</Text>}
                  {isPending && <Text style={styles.statusPending}>⏳</Text>}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  content: { paddingBottom: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 0 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  cancelButton: { padding: 8 },
  cancelText: { color: '#ef4444', fontSize: 15, fontWeight: '700' },
  scanContainer: { alignItems: 'center', paddingVertical: 40 },
  scanCircle: { width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(30, 41, 59, 0.8)', alignItems: 'center', justifyContent: 'center', marginBottom: 40, borderWidth: 4, borderColor: '#10b981' },
  scanGlow: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: '#10b981' },
  scanInner: { alignItems: 'center', justifyContent: 'center' },
  scanIcon: { fontSize: 48, marginBottom: 8 },
  scanPercentage: { fontSize: 42, fontWeight: '800', color: '#10b981' },
  stageInfo: { alignItems: 'center', marginBottom: 32, paddingHorizontal: 40 },
  stageIcon: { fontSize: 32, marginBottom: 12 },
  stageTitle: { fontSize: 17, fontWeight: '700', color: '#fff', marginBottom: 8, textAlign: 'center' },
  stageProgress: { fontSize: 13, color: '#10b981', fontWeight: '600' },
  progressBarContainer: { width: '85%', marginBottom: 24 },
  progressBar: { width: '100%', height: 8, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 4 },
  progressLabel: { fontSize: 12, color: '#64748b', textAlign: 'center' },
  findingsAlert: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(239, 68, 68, 0.2)', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)' },
  findingsIcon: { fontSize: 24, marginRight: 12 },
  findingsContent: { alignItems: 'center' },
  findingsCount: { fontSize: 20, fontWeight: '800', color: '#ef4444' },
  findingsLabel: { fontSize: 11, color: '#ef4444', textTransform: 'uppercase', letterSpacing: 0.5 },
  stagesOverview: { backgroundColor: 'rgba(30, 41, 59, 0.8)', marginHorizontal: 20, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  overviewTitle: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 16 },
  stageRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(71, 85, 105, 0.3)' },
  stageRowContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  stageRowIcon: { fontSize: 20, marginRight: 12 },
  stageRowText: { fontSize: 14, color: '#64748b', flex: 1 },
  stageRowTextActive: { color: '#10b981', fontWeight: '700' },
  stageRowTextComplete: { color: '#94a3b8' },
  stageStatus: { width: 24, alignItems: 'center' },
  statusComplete: { fontSize: 18, color: '#10b981' },
  statusActive: { fontSize: 18, color: '#10b981' },
  statusPending: { fontSize: 18, color: '#475569' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, paddingTop: 100 },
  errorIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(30, 41, 59, 0.8)', alignItems: 'center', justifyContent: 'center', marginBottom: 24, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  errorIconText: { fontSize: 48 },
  errorTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 12 },
  errorMessage: { fontSize: 16, color: '#94a3b8', textAlign: 'center', marginBottom: 32 },
  errorButton: { borderRadius: 12, overflow: 'hidden' },
  errorButtonGradient: { paddingVertical: 16, paddingHorizontal: 32 },
  errorButtonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});