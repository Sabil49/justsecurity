// app/scancentre/Deepscan.tsx - FIXED VERSION
import { getThreatColor, getThreatLabel } from '@/app/scancentre/Finding';
import { ProgressBar } from '@/components/scancentre/ProgressBar';
import { useScan } from '@/hooks/scancentre/useScan';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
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

export default function DeepScanScreen() {
  const {
    isScanning,
    isPaused,
    progress,
    scanned,
    total,
    currentPath,
    elapsedMs,
    etaMs,
    findings,
    error,
    startScan,
    pauseScan,
    resumeScan,
    cancelScan,
  } = useScan();

  const [hasStarted, setHasStarted] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;
  const pulseAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const glowAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (!hasStarted) {
      setHasStarted(true);
      startScan({ type: 'deep' });
    }

    pulseAnimRef.current = Animated.loop(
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
    pulseAnimRef.current.start();

    glowAnimRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.5,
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
    glowAnimRef.current.start();

    return () => {
      pulseAnimRef.current?.stop();
      glowAnimRef.current?.stop();
    };
  }, []);

  const handleCancel = () => {
    Alert.alert(
      'Cancel Deep Scan?',
      'Are you sure you want to cancel this scan? Progress will be lost.',
      [
        { text: 'Continue Scanning', style: 'cancel' },
        {
          text: 'Cancel Scan',
          style: 'destructive',
          onPress: () => {
            cancelScan();
            router.back();
          },
        },
      ]
    );
  };

 const handleBack = () => {
    if (isScanning || isPaused) {
      cancelScan();
      router.back();
    }
    router.back();
  };

  const threatCount = findings.filter(f => f.threatLevel === 'threat').length;
  const suspiciousCount = findings.filter(f => f.threatLevel === 'suspicious').length;
  const scanComplete = !isScanning && !isPaused && progress === 100;

  return (
    <SafeAreaProvider>
          <SafeAreaView style={styles.container}> 
    <View style={styles.innerContainer}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Animated.View style={[styles.iconContainer, { transform: [{ scale: isScanning ? pulseAnim : 1 }] }]}>
            {isScanning && <Animated.View style={[styles.iconGlow, { opacity: glowAnim }]} />}
            <View style={styles.iconInner}>
              {scanComplete ? (
                <LinearGradient 
                  colors={threatCount > 0 ? ['#ef4444', '#dc2626'] : ['#10b981', '#059669']} 
                  style={styles.iconGradient}
                >
                  <Text style={styles.icon}>{threatCount > 0 ? '⚠️' : '✅'}</Text>
                </LinearGradient>
              ) : isPaused ? (
                <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.iconGradient}>
                  <Text style={styles.icon}>⏸️</Text>
                </LinearGradient>
              ) : (
                <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.iconGradient}>
                  <Text style={styles.icon}>🔍</Text>
                </LinearGradient>
              )}
            </View>
          </Animated.View>
          
          <Text style={styles.title}>
            {scanComplete
              ? 'Deep Scan Complete'
              : isPaused
              ? 'Deep Scan Paused'
              : 'Running Deep Scan'}
          </Text>
          <Text style={styles.subtitle}>
            {scanComplete
              ? `Scanned ${scanned.toLocaleString()} items`
              : isPaused
              ? 'Tap Resume to continue'
              : 'Comprehensive security check in progress'}
          </Text>
        </View>

        {(isScanning || isPaused) && (
          <View style={styles.progressCard}>
            <ProgressBar
              progress={progress}
              scanned={scanned}
              total={total}
              currentPath={currentPath}
              elapsedMs={elapsedMs}
              etaMs={etaMs}
            />
          </View>
        )}

        {findings.length > 0 && (isScanning || isPaused) && (
          <View style={styles.liveFindings}>
            <LinearGradient colors={['rgba(239, 68, 68, 0.2)', 'rgba(220, 38, 38, 0.1)']} style={styles.liveFindingsGradient}>
              <Text style={styles.liveFindingsTitle}>
                Issues Found: {findings.length}
              </Text>
              <View style={styles.liveStats}>
                <View style={styles.liveStat}>
                  <Text style={[styles.liveStatValue, { color: '#ef4444' }]}>
                    {threatCount}
                  </Text>
                  <Text style={styles.liveStatLabel}>THREATS</Text>
                </View>
                <View style={styles.liveStatDivider} />
                <View style={styles.liveStat}>
                  <Text style={[styles.liveStatValue, { color: '#f59e0b' }]}>
                    {suspiciousCount}
                  </Text>
                  <Text style={styles.liveStatLabel}>SUSPICIOUS</Text>
                </View>
              </View>
            </LinearGradient>
          </View>
        )}

        {scanComplete && (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>SCAN RESULTS</Text>
              <View style={styles.summaryGrid}>
                <View style={styles.summaryItem}>
                  <LinearGradient colors={['rgba(59, 130, 246, 0.2)', 'rgba(37, 99, 235, 0.1)']} style={styles.summaryItemGradient}>
                    <Text style={styles.summaryValue}>{scanned}</Text>
                    <Text style={styles.summaryLabel}>Items Scanned</Text>
                  </LinearGradient>
                </View>
                <View style={styles.summaryItem}>
                  <LinearGradient colors={['rgba(239, 68, 68, 0.2)', 'rgba(220, 38, 38, 0.1)']} style={styles.summaryItemGradient}>
                    <Text style={[styles.summaryValue, { color: '#ef4444' }]}>
                      {threatCount}
                    </Text>
                    <Text style={styles.summaryLabel}>Threats</Text>
                  </LinearGradient>
                </View>
                <View style={styles.summaryItem}>
                  <LinearGradient colors={['rgba(245, 158, 11, 0.2)', 'rgba(217, 119, 6, 0.1)']} style={styles.summaryItemGradient}>
                    <Text style={[styles.summaryValue, { color: '#f59e0b' }]}>
                      {suspiciousCount}
                    </Text>
                    <Text style={styles.summaryLabel}>Suspicious</Text>
                  </LinearGradient>
                </View>
                <View style={styles.summaryItem}>
                  <LinearGradient colors={['rgba(16, 185, 129, 0.2)', 'rgba(5, 150, 105, 0.1)']} style={styles.summaryItemGradient}>
                    <Text style={[styles.summaryValue, { color: '#10b981' }]}>
                      {scanned - findings.length}
                    </Text>
                    <Text style={styles.summaryLabel}>Clean</Text>
                  </LinearGradient>
                </View>
              </View>
            </View>

            {findings.length > 0 && (
              <View style={styles.findingsSection}>
                <Text style={styles.findingsTitle}>DETECTED ISSUES</Text>
                {findings.slice(0, 10).map((finding) => (
                  <View key={finding.id} style={styles.findingCard}>
                    <View
                      style={[
                        styles.findingIndicator,
                        { backgroundColor: getThreatColor(finding.threatLevel) },
                      ]}
                    />
                    <View style={styles.findingContent}>
                      <Text style={styles.findingName}>{finding.name}</Text>
                      <Text style={styles.findingReason}>{finding.reason}</Text>
                    </View>
                    <View style={styles.findingBadge}>
                      <Text
                        style={[
                          styles.findingBadgeText,
                          { color: getThreatColor(finding.threatLevel) },
                        ]}
                      >
                        {getThreatLabel(finding.threatLevel)}
                      </Text>
                    </View>
                  </View>
                ))}
                {findings.length > 10 && (
                  <Text style={styles.moreFindings}>
                    +{findings.length - 10} more issues found
                  </Text>
                )}
              </View>
            )}
          </>
        )}

        {error && (
          <View style={styles.errorCard}>
            <LinearGradient colors={['rgba(239, 68, 68, 0.2)', 'rgba(220, 38, 38, 0.1)']} style={styles.errorGradient}>
              <Text style={styles.errorIcon}>⚠️</Text>
              <Text style={styles.errorText}>{error}</Text>
            </LinearGradient>
          </View>
        )}
      </ScrollView>

      <View style={styles.controls}>
        {isScanning && (
          <>
            <TouchableOpacity
              style={styles.pauseButton}
              onPress={pauseScan}
              accessibilityLabel="Pause scan"
              testID="pause-button"
            >
              <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.buttonGradient}>
                <Text style={styles.pauseButtonText}>PAUSE</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
              accessibilityLabel="Cancel scan"
              testID="cancel-button"
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </>
        )}
        {isPaused && (
          <>
            <TouchableOpacity
              style={styles.resumeButton}
              onPress={resumeScan}
              accessibilityLabel="Resume scan"
              testID="resume-button"
            >
              <LinearGradient colors={['#10b981', '#059669']} style={styles.buttonGradient}>
                <Text style={styles.resumeButtonText}>RESUME</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
              accessibilityLabel="Cancel scan"
              testID="cancel-button"
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </>
        )}
        {scanComplete && (
          <TouchableOpacity
            style={styles.doneButton}
            onPress={handleBack}
            accessibilityLabel="Done"
            testID="done-button"
          >
            <LinearGradient colors={['#10b981', '#059669']} style={styles.buttonGradient}>
              <Text style={styles.doneButtonText}>DONE</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
    </View>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative',paddingTop: 20 },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  content: { flex: 1 },
  header: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 20 },
  iconContainer: { width: 80, height: 80, borderRadius: 40, marginBottom: 12, position: 'relative' },
  iconGlow: { position: 'absolute', width: 100, height: 100, borderRadius: 50, backgroundColor: '#3b82f6', top: -10, left: -10 },
  iconInner: { width: '100%', height: '100%', borderRadius: 40, overflow: 'hidden', shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 10 },
  iconGradient: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  icon: { fontSize: 60 },
  title: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center' },
  progressCard: { backgroundColor: 'rgba(30, 41, 59, 0.8)', margin: 20, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  liveFindings: { marginHorizontal: 20, marginBottom: 20, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)' },
  liveFindingsGradient: { padding: 20 },
  liveFindingsTitle: { fontSize: 16, fontWeight: '800', color: '#ef4444', marginBottom: 16, letterSpacing: 0.5 },
  liveStats: { flexDirection: 'row', justifyContent: 'space-around' },
  liveStat: { alignItems: 'center' },
  liveStatValue: { fontSize: 32, fontWeight: '800', marginBottom: 4 },
  liveStatLabel: { fontSize: 11, color: '#94a3b8', fontWeight: '800', letterSpacing: 1 },
  liveStatDivider: { width: 1, backgroundColor: 'rgba(71, 85, 105, 0.3)' },
  summaryCard: { backgroundColor: 'rgba(30, 41, 59, 0.8)', marginHorizontal: 20, marginBottom: 20, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  summaryTitle: { fontSize: 14, fontWeight: '800', color: '#64748b', marginBottom: 20, letterSpacing: 1.5 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  summaryItem: { width: '48%', borderRadius: 12, overflow: 'hidden' },
  summaryItemGradient: { alignItems: 'center', paddingVertical: 20 },
  summaryValue: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 4 },
  summaryLabel: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  findingsSection: { paddingHorizontal: 20, paddingBottom: 20 },
  findingsTitle: { fontSize: 14, fontWeight: '800', color: '#64748b', marginBottom: 16, letterSpacing: 1.5 },
  findingCard: { flexDirection: 'row', backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  findingIndicator: { width: 4 },
  findingContent: { flex: 1, padding: 16 },
  findingName: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 4 },
  findingReason: { fontSize: 14, color: '#94a3b8' },
  findingBadge: { justifyContent: 'center', paddingHorizontal: 16 },
  findingBadgeText: { fontSize: 12, fontWeight: '800' },
  moreFindings: { fontSize: 14, color: '#64748b', textAlign: 'center', marginTop: 12 },
  errorCard: { marginHorizontal: 20, marginBottom: 20, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)' },
  errorGradient: { flexDirection: 'row', alignItems: 'center', padding: 20 },
  errorIcon: { fontSize: 24, marginRight: 12 },
  errorText: { color: '#ef4444', fontSize: 14, fontWeight: '600', flex: 1 },
  controls: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 20, gap: 12, backgroundColor: '#1e293b', borderTopWidth: 1, borderTopColor: 'rgba(71, 85, 105, 0.3)' },
  pauseButton: { flex: 1, borderRadius: 12, overflow: 'hidden', shadowColor: '#f59e0b', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  buttonGradient: { paddingVertical: 16, alignItems: 'center' },
  pauseButtonText: { color: '#fff', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  resumeButton: { flex: 1, borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  resumeButtonText: { color: '#fff', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  cancelButton: { flex: 1, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, alignItems: 'center', paddingVertical: 16, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  cancelButtonText: { color: '#ef4444', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  doneButton: { flex: 1, borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  doneButtonText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
});