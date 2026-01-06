// app/scancentre/NetworkInspector.tsx

import { getThreatColor, getThreatLabel } from '@/app/scancentre/Finding';
import { ProgressBar } from '@/components/scancentre/ProgressBar';
import { useScan } from '@/hooks/scancentre/useScan';
import { networkScanner } from '@/services/scancentre/NetworkScanner';
import { NetworkFinding } from '@/types/scancentretypes';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const isExpoGo = Constants.executionEnvironment === 'storeClient';

interface ScanProgress {
  current: number;
  total: number;
  percentage: number;
}

export default function NetworkInspectorScreen() {
  const {
    isScanning,
    progress,
    scanned,
    total,
    currentPath,
    elapsedMs,
    findings,
    startScan: startSimulatedScan,
    cancelScan,
  } = useScan();

  const [realScanFindings, setRealScanFindings] = useState<NetworkFinding[]>([]);
  const [scanProgress, setScanProgress] = useState<ScanProgress>({ 
    current: 0, 
    total: 120,
    percentage: 0 
  });
  const [isRealScanning, setIsRealScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [hasScanStarted, setHasScanStarted] = useState(false);
  const [localIpAddress, setLocalIpAddress] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const scanInitialized = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      networkScanner.cancel();
    };
  }, []);

  const performRealNetworkScan = useCallback(async () => {
    try {
      setHasScanStarted(true);
      setIsRealScanning(true);
      setScanError(null);

      const localIp = await networkScanner.getLocalIpAddress();
      if (!localIp) {
        throw new Error('Unable to retrieve local IP address. Please check your network connection.');
      }

      if (mountedRef.current) {
        setLocalIpAddress(localIp);
      }

      const devices = await networkScanner.scanNetwork((progress) => {
        if (mountedRef.current) {
          setScanProgress(progress);
        }
      });
      
      if (mountedRef.current) {
        setRealScanFindings(devices);
        setIsRealScanning(false);
      }
    } catch (error) {
      console.error('Network scan error:', error);
      if (mountedRef.current) {
        setScanError(error instanceof Error ? error.message : 'Network scan failed');
        setIsRealScanning(false);
      }
    }
  }, []);

  useEffect(() => {
    if (scanInitialized.current) return;
    scanInitialized.current = true;

    const initScan = async () => {
      setHasScanStarted(true);
      if (Platform.OS === 'web' || isExpoGo) {
        startSimulatedScan({ type: 'network' });
      } else {
        await performRealNetworkScan();
      }
    };

    initScan();

   }, [startSimulatedScan, performRealNetworkScan]);
   
  const handleRetry = useCallback(() => {
    setRealScanFindings([]);
    setScanError(null);
    setScanProgress({ current: 0, total: 120, percentage: 0 });
    setHasScanStarted(true);
    performRealNetworkScan();
  }, [performRealNetworkScan]);

  const handleCancel = useCallback(() => {
    networkScanner.cancel();
    setIsRealScanning(false);
    setHasScanStarted(false);
    if (isScanning) cancelScan();
  }, [isScanning, cancelScan]);

  const allFindings = (Platform.OS === 'web' || isExpoGo) 
    ? (findings as NetworkFinding[]) 
    : realScanFindings;

  const threatCount = allFindings.filter(f => f.threatLevel === 'threat').length;
  const suspiciousCount = allFindings.filter(f => f.threatLevel === 'suspicious').length;
  const safeCount = allFindings.filter(f => f.threatLevel === 'safe').length;
  
  const scanComplete = (Platform.OS === 'web' || isExpoGo) 
    ? (hasScanStarted && !isScanning && progress === 100)
    : (hasScanStarted && !isRealScanning && !scanError);

  const currentScanning = (Platform.OS === 'web' || isExpoGo) 
    ? isScanning 
    : isRealScanning;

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
          <View style={styles.iconContainer}>
            <LinearGradient
              colors={
                scanError 
                  ? ['#ef4444', '#dc2626']
                  : scanComplete
                    ? threatCount > 0 
                      ? ['#f59e0b', '#d97706']
                      : ['#10b981', '#059669']
                    : ['#06b6d4', '#0891b2']
              }
              style={styles.iconGradient}
            >
              <Text style={styles.icon}>
                {(() => {
                  if (scanError) return '❌';
                  if (scanComplete) {
                    if (threatCount > 0) return '⚠️';
                    if (suspiciousCount > 0) return '⚡';
                    return '✅';
                  }
                  return '🌐';
                })()}
              </Text>
            </LinearGradient>
          </View>
          <Text style={styles.title}>
            {(() => {
              if (scanError) return 'Network Scan Failed';
              if (scanComplete) return 'Network Scan Complete';
              return 'Scanning Network';
            })()}
          </Text>
          <Text style={styles.subtitle}>
            {(() => {
              if (scanError) return scanError;
              if (scanComplete) return `Found ${allFindings.length} device${allFindings.length !== 1 ? 's' : ''} on your network`;
              if (localIpAddress) return `Scanning subnet ${localIpAddress.split('.').slice(0, 3).join('.')}.0/24`;
              return 'Detecting devices and potential threats';
            })()}
          </Text>
        </View>

        {/* Progress */}
        {currentScanning && !scanError && (
          <View style={styles.progressCard}>
            {(Platform.OS === 'web' || isExpoGo) ? (
              <ProgressBar
                progress={progress}
                scanned={scanned}
                total={total}
                currentPath={currentPath}
                elapsedMs={elapsedMs}
              />
            ) : (
              <View>
                <View style={styles.realProgressBar}>
                  <LinearGradient
                    colors={['#10b981', '#059669']}
                    style={[styles.realProgressFill, { width: `${scanProgress.percentage}%` }]}
                  />
                </View>
                <View style={styles.realProgressStats}>
                  <Text style={styles.realProgressText}>
                    {scanProgress.percentage}%
                  </Text>
                  <Text style={styles.realProgressText}>
                    {scanProgress.current} / {scanProgress.total} hosts
                  </Text>
                </View>
                <Text style={styles.realProgressLabel}>
                  Quick scan in progress...
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Error State */}
        {scanError && (
          <View style={styles.errorCard}>
            <View style={styles.errorIconCircle}>
              <Text style={styles.errorIcon}>⚠️</Text>
            </View>
            <Text style={styles.errorTitle}>Scan Error</Text>
            <Text style={styles.errorText}>{scanError}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
              <LinearGradient
                colors={['#ef4444', '#dc2626']}
                style={styles.retryButtonGradient}
              >
                <Text style={styles.retryButtonText}>Retry Scan</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Results */}
        {scanComplete && !scanError && (
          <>
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{allFindings.length}</Text>
                  <Text style={styles.summaryLabel}>Devices</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: '#10b981' }]}>{safeCount}</Text>
                  <Text style={styles.summaryLabel}>Safe</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: '#f59e0b' }]}>{suspiciousCount}</Text>
                  <Text style={styles.summaryLabel}>Suspicious</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: '#ef4444' }]}>{threatCount}</Text>
                  <Text style={styles.summaryLabel}>Threats</Text>
                </View>
              </View>
            </View>

            {allFindings.length > 0 && (
              <View style={styles.devicesSection}>
                <Text style={styles.devicesTitle}>
                  NETWORK DEVICES ({allFindings.length})
                </Text>
                {allFindings.map((device) => (
                  <View key={device.id} style={styles.deviceCard}>
                    <View
                      style={[styles.deviceIndicator, { backgroundColor: getThreatColor(device.threatLevel) }]}
                    />
                    <View style={styles.deviceContent}>
                      <View style={styles.deviceHeader}>
                        <Text style={styles.deviceName}>{device.hostname || device.name}</Text>
                        <View
                          style={[styles.threatBadge, { backgroundColor: getThreatColor(device.threatLevel) }]}
                        >
                          <Text style={styles.threatBadgeText}>{getThreatLabel(device.threatLevel)}</Text>
                        </View>
                      </View>
                      <Text style={styles.deviceIp}>IP: {device.ip}</Text>
                      {Array.isArray(device.ports) && device.ports.length > 0 && (
                        <Text style={styles.devicePorts}>
                          Open Ports: {device.ports.join(', ')}
                        </Text>
                      )}
                      {device.latencyMs && device.latencyMs > 0 && (
                        <Text style={styles.deviceLatency}>Latency: {device.latencyMs}ms</Text>
                      )}
                      {device.reason && (
                        <Text style={[
                          styles.deviceReason,
                          { color: device.threatLevel === 'suspicious' ? '#f59e0b' : '#ef4444' }
                        ]}>
                          {device.reason}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {allFindings.length === 0 && (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <Text style={styles.emptyIcon}>🔍</Text>
                </View>
                <Text style={styles.emptyTitle}>No Devices Found</Text>
                <Text style={styles.emptyText}>
                  No active devices were detected on your network.
                </Text>
              </View>
            )}

            {(Platform.OS === 'web' || isExpoGo) && (
              <View style={styles.infoCard}>
                <View style={styles.infoIconCircle}>
                  <Text style={styles.infoIconText}>ℹ️</Text>
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Simulated Scan</Text>
              <Text style={styles.infoText}>
                This is a simulated network scan. For real device discovery with port scanning,
                use a development build with native modules.
              </Text>
            </View>
          </View>
        )}

        {localIpAddress && !(Platform.OS === 'web' || isExpoGo) && (
          <View style={styles.infoCard}>
            <View style={styles.infoIconCircle}>
              <Text style={styles.infoIconText}>ℹ️</Text>
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Network Information</Text>
              <Text style={styles.infoText}>
                {`Your IP: ${localIpAddress}\nScan Mode: Quick Scan (Common IP ranges)\nScanned: ${scanProgress.total} hosts in priority ranges`}
              </Text>
            </View>
          </View>
        )}
      </>
    )}
  </ScrollView>

  {/* Controls */}
  <View style={styles.controls}>
    {currentScanning ? (
      <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
        <LinearGradient
          colors={['#ef4444', '#dc2626']}
          style={styles.cancelButtonGradient}
        >
          <Text style={styles.cancelButtonText}>Cancel Scan</Text>
        </LinearGradient>
      </TouchableOpacity>
    ) : scanComplete || scanError ? (
      <TouchableOpacity style={styles.doneButton} onPress={() => router.back()}>
        <LinearGradient
          colors={['#10b981', '#059669']}
          style={styles.doneButtonGradient}
        >
          <Text style={styles.doneButtonText}>Done</Text>
        </LinearGradient>
      </TouchableOpacity>
    ) : null}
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
flex: 1
},
header: {
alignItems: 'center',
},
iconContainer: {
marginBottom: 20,
borderRadius: 60,
overflow: 'hidden',
},
iconGradient: {
width: 80,
height: 80,
borderRadius: 30,
justifyContent: 'center',
alignItems: 'center',
shadowColor: '#10b981',
shadowOpacity: 0.6,
shadowRadius: 20,
shadowOffset: { width: 0, height: 10 },
elevation: 15,
},
icon: {
fontSize: 60
},
title: {
fontSize: 24,
fontWeight: '800',
color: '#fff',
marginBottom: 4,
letterSpacing: 0.5,
},
subtitle: {
fontSize: 14,
color: '#94a3b8',
textAlign: 'center',
paddingHorizontal: 20,
lineHeight: 20,
},
progressCard: {
margin: 20,
padding: 20,
borderRadius: 16,
backgroundColor: 'rgba(30, 41, 59, 0.8)',
borderWidth: 1,
borderColor: 'rgba(71, 85, 105, 0.3)',
},
realProgressBar: {
height: 10,
backgroundColor: 'rgba(71, 85, 105, 0.3)',
borderRadius: 5,
overflow: 'hidden',
marginBottom: 16,
},
realProgressFill: {
height: '100%',
borderRadius: 5,
},
realProgressStats: {
flexDirection: 'row',
justifyContent: 'space-between',
marginBottom: 8,
},
realProgressText: {
fontSize: 16,
fontWeight: '700',
color: '#fff',
},
realProgressLabel: {
fontSize: 13,
color: '#94a3b8',
textAlign: 'center',
},
errorCard: {
margin: 20,
padding: 24,
backgroundColor: 'rgba(30, 41, 59, 0.8)',
borderRadius: 16,
borderWidth: 1,
borderColor: 'rgba(239, 68, 68, 0.5)',
alignItems: 'center',
},
errorIconCircle: {
width: 80,
height: 80,
borderRadius: 40,
backgroundColor: 'rgba(239, 68, 68, 0.2)',
alignItems: 'center',
justifyContent: 'center',
marginBottom: 16,
},
errorIcon: {
fontSize: 40,
},
errorTitle: {
fontSize: 18,
fontWeight: '700',
color: '#fff',
marginBottom: 8,
},
errorText: {
fontSize: 14,
color: '#94a3b8',
lineHeight: 20,
textAlign: 'center',
marginBottom: 20,
},
retryButton: {
borderRadius: 12,
overflow: 'hidden',
width: '100%',
},
retryButtonGradient: {
padding: 16,
alignItems: 'center',
},
retryButtonText: {
color: '#fff',
fontSize: 15,
fontWeight: '700',
},
summaryCard: {
margin: 20,
padding: 20,
backgroundColor: 'rgba(30, 41, 59, 0.8)',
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
fontSize: 28,
fontWeight: '800',
color: '#10b981',
marginBottom: 4,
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
devicesSection: {
paddingHorizontal: 20,
paddingBottom: 20
},
devicesTitle: {
fontSize: 13,
fontWeight: '800',
marginBottom: 16,
color: '#64748b',
letterSpacing: 1.5,
},
deviceCard: {
flexDirection: 'row',
backgroundColor: 'rgba(30, 41, 59, 0.8)',
borderRadius: 16,
marginBottom: 12,
overflow: 'hidden',
borderWidth: 1,
borderColor: 'rgba(71, 85, 105, 0.3)',
},
deviceIndicator: {
width: 4
},
deviceContent: {
flex: 1,
padding: 16
},
deviceHeader: {
flexDirection: 'row',
justifyContent: 'space-between',
alignItems: 'center',
marginBottom: 8
},
deviceName: {
fontSize: 16,
fontWeight: '700',
color: '#fff',
flex: 1
},
threatBadge: {
paddingHorizontal: 10,
paddingVertical: 4,
borderRadius: 8,
marginLeft: 8,
},
threatBadgeText: {
color: '#fff',
fontSize: 11,
fontWeight: '800',
letterSpacing: 0.5,
},
deviceIp: {
fontSize: 14,
color: '#94a3b8',
marginBottom: 4,
fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
fontWeight: '600',
},
devicePorts: {
fontSize: 13,
color: '#94a3b8',
marginBottom: 4
},
deviceLatency: {
fontSize: 13,
color: '#94a3b8',
marginBottom: 4
},
deviceReason: {
fontSize: 13,
marginTop: 4,
fontWeight: '600',
lineHeight: 18,
},
emptyCard: {
margin: 20,
padding: 40,
backgroundColor: 'rgba(30, 41, 59, 0.8)',
borderRadius: 16,
alignItems: 'center',
borderWidth: 1,
borderColor: 'rgba(71, 85, 105, 0.3)',
},
emptyIconCircle: {
width: 80,
height: 80,
borderRadius: 40,
backgroundColor: 'rgba(71, 85, 105, 0.3)',
alignItems: 'center',
justifyContent: 'center',
marginBottom: 16,
},
emptyIcon: {
fontSize: 40,
},
emptyTitle: {
fontSize: 18,
fontWeight: '700',
color: '#fff',
marginBottom: 8
},
emptyText: {
fontSize: 14,
color: '#94a3b8',
textAlign: 'center',
lineHeight: 20,
},
infoCard: {
backgroundColor: 'rgba(59, 130, 246, 0.15)',
marginHorizontal: 20,
marginBottom: 20,
padding: 16,
borderRadius: 16,
borderWidth: 1,
borderColor: 'rgba(59, 130, 246, 0.3)',
flexDirection: 'row',
},
infoIconCircle: {
width: 40,
height: 40,
borderRadius: 20,
backgroundColor: 'rgba(59, 130, 246, 0.2)',
alignItems: 'center',
justifyContent: 'center',
marginRight: 12,
},
infoIconText: {
fontSize: 20,
},
infoContent: {
flex: 1,
},
infoTitle: {
fontSize: 14,
fontWeight: '700',
marginBottom: 6,
color: '#60a5fa',
},
infoText: {
fontSize: 13,
color: '#94a3b8',
lineHeight: 18,
},
controls: {
padding: 20,
backgroundColor: 'rgba(15, 23, 42, 0.95)',
borderTopWidth: 1,
borderTopColor: 'rgba(71, 85, 105, 0.3)',
},
doneButton: {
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
fontWeight: '700'
},
cancelButton: {
borderRadius: 12,
overflow: 'hidden',
},
cancelButtonGradient: {
padding: 16,
alignItems: 'center',
},
cancelButtonText: {
color: '#fff',
fontSize: 16,
fontWeight: '700'
},
});