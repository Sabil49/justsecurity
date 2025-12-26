// app/scancentre/Smartscan.tsx

import { ProgressBar } from '@/components/scancentre/ProgressBar';
import { useScan } from '@/hooks/scancentre/useScan';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { getThreatColor, getThreatLabel } from './Finding';

export default function SmartScanScreen() {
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

  useEffect(() => {
    startScan({ type: 'smart' });
    
    return () => {
      cancelScan();
    };
  }, []);

  const handleBack = () => {
    if (isScanning || isPaused) {
      cancelScan();
      router.back();
    }
    router.back();
  };
  const handleCancel = () => {
    cancelScan();
    router.back();
  };
  const threatCount = findings.filter(f => f.threatLevel === 'threat').length;
  const suspiciousCount = findings.filter(f => f.threatLevel === 'suspicious').length;
  const scanComplete = !isScanning && !isPaused && progress === 100;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>        
    <View style={styles.innerContainer}>
      <LinearGradient
        colors={['#1e293b', '#0f172a']}
        style={styles.backgroundGradient}
      />
      
      <View style={styles.patternOverlay} />

      <ScrollView style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.shieldAnimation}>
            <LinearGradient
              colors={
                scanComplete
                  ? threatCount > 0
                    ? ['#f59e0b', '#d97706']
                    : ['#10b981', '#059669']
                  : ['#3b82f6', '#2563eb']
              }
              style={styles.shieldGradient}
            >
              <Text style={styles.shieldIcon}>
                {scanComplete
                  ? threatCount > 0
                    ? '⚠️'
                    : '✅'
                  : '🛡️'}
              </Text>
            </LinearGradient>
          </View>
          <Text style={styles.title}>
            {scanComplete
              ? threatCount > 0
                ? 'Threats Detected'
                : 'Device Secure'
              : 'Running Smart Scan'}
          </Text>
          <Text style={styles.subtitle}>
            {scanComplete
              ? threatCount > 0
                ? `Found ${threatCount} threat${threatCount !== 1 ? 's' : ''} on your device`
                : 'No threats detected on your device'
              : 'Analyzing your device for threats'}
          </Text>
        </View>

        {/* Progress Section */}
        {(isScanning || isPaused) && (
          <View style={styles.progressSection}>
            <ProgressBar
              progress={progress}
              scanned={scanned}
              total={total}
              currentPath={currentPath}
              elapsedMs={elapsedMs}
              etaMs={etaMs}
            />
            {isPaused && (
              <View style={styles.pausedBanner}>
                <Text style={styles.pausedText}>⏸ Scan Paused</Text>
              </View>
            )}
          </View>
        )}

        {/* Results Summary */}
        {scanComplete && (
          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>{scanned}</Text>
                <Text style={styles.summaryLabel}>Scanned</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, styles.threatValue]}>
                  {threatCount}
                </Text>
                <Text style={styles.summaryLabel}>Threats</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, styles.warningValue]}>
                  {suspiciousCount}
                </Text>
                <Text style={styles.summaryLabel}>Suspicious</Text>
              </View>
            </View>
          </View>
        )}

        {/* Findings List */}
        {findings.length > 0 && scanComplete && (
          <View style={styles.findingsSection}>
            <Text style={styles.findingsTitle}>DETECTED ISSUES ({findings.length})</Text>
            {findings.map((finding) => (
              <View key={finding.id} style={styles.findingCard}>
                <View
                  style={[
                    styles.findingIndicator,
                    { backgroundColor: getThreatColor(finding.threatLevel) },
                  ]}
                />
                <View style={styles.findingContent}>
                  <View style={styles.findingHeader}>
                    <Text style={styles.findingName}>{finding.name}</Text>
                    <View
                      style={[
                        styles.findingBadge,
                        { backgroundColor: getThreatColor(finding.threatLevel) },
                      ]}
                    >
                      <Text style={styles.findingBadgeText}>
                        {getThreatLabel(finding.threatLevel)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.findingReason}>{finding.reason}</Text>
                  <Text style={styles.findingPath} numberOfLines={1}>
                    {finding.path}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Error Display */}
        {error && (
          <View style={styles.errorCard}>
            <View style={styles.errorIconCircle}>
              <Text style={styles.errorIcon}>⚠️</Text>
            </View>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </ScrollView>

      {/* Control Buttons */}
      <View style={styles.controls}>
        {isScanning && !isPaused && (
          <TouchableOpacity
            style={styles.controlButton}
            onPress={pauseScan}
            testID="pause-button"
          >
            <View style={styles.controlButtonContent}>
              <Text style={styles.controlButtonText}>⏸ Pause</Text>
            </View>
          </TouchableOpacity>
        )}
        {isPaused && (
          <TouchableOpacity
            style={styles.controlButton}
            onPress={resumeScan}
            testID="resume-button"
          >
            <LinearGradient
              colors={['#10b981', '#059669']}
              style={styles.controlButtonGradient}
            >
              <Text style={styles.controlButtonText}>▶ Resume</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
        {(isScanning || isPaused) && (
          <TouchableOpacity
            style={[styles.controlButton, styles.cancelButton]}
            onPress={handleCancel}
            testID="cancel-button"
          >
            <View style={styles.cancelButtonContent}>
              <Text style={styles.cancelButtonText}>✕ Cancel</Text>
            </View>
          </TouchableOpacity>
        )}
        {scanComplete && (
          <TouchableOpacity
            style={styles.doneButton}
            onPress={handleBack}
            testID="done-button"
          >
            <LinearGradient
              colors={['#10b981', '#059669']}
              style={styles.doneButtonGradient}
            >
              <Text style={styles.doneButtonText}>Done</Text>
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
  backgroundGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  patternOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  content: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingBottom: 10,
    paddingHorizontal: 20,
  },
  shieldAnimation: {
    marginBottom: 10,
    borderRadius: 60,
    overflow: 'hidden',
  },
  shieldGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 15,
  },
  shieldIcon: {
    fontSize: 60,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  progressSection: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    margin: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  pausedBanner: {
    marginTop: 16,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  pausedText: {
    fontSize: 14,
    color: '#f59e0b',
    fontWeight: '700',
  },
  summary: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#10b981',
    marginBottom: 6,
  },
  threatValue: {
    color: '#ef4444',
  },
  warningValue: {
    color: '#f59e0b',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
  },
  findingsSection: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  findingsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 16,
    letterSpacing: 1.5,
  },
  findingCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  findingIndicator: {
    width: 4,
  },
  findingContent: {
    flex: 1,
    padding: 16,
  },
  findingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  findingName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    flex: 1,
    marginRight: 12,
  },
  findingReason: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 6,
    lineHeight: 18,
  },
  findingPath: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'monospace',
  },
  findingBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  findingBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
  errorCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    margin: 20,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.5)',
    alignItems: 'center',
  },
  errorIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  errorIcon: {
    fontSize: 30,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  controls: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(71, 85, 105, 0.3)',
  },
  controlButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  controlButtonContent: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.5)',
    borderRadius: 12,
  },
  controlButtonGradient: {
    padding: 16,
    alignItems: 'center',
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelButton: {
    flex: 1,
  },
  cancelButtonContent: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.5)',
    borderRadius: 12,
  },
  cancelButtonText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: '700',
  },
  doneButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  doneButtonGradient: {
    padding: 16,
    alignItems: 'center',
  },
  doneButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
