// app/scancentre/index.tsx

import { useScanHistory } from '@/hooks/scancentre/useScanHistory';
import { useSubscription } from '@/hooks/useSubscription';
import { formatRelativeTime } from '@/utils/time';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function ScanCentreHome() {
  const { history } = useScanHistory();
  const [lastScan, setLastScan] = useState<any>(null);
  const { subscription } = useSubscription();
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    if (history.length > 0) {
      setLastScan(history[0]);
    }
  }, [history]);

  useEffect(() => {
    const animation = Animated.loop(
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
    animation.start();
    return () => animation.stop();
  }, []);
  const handleSmartScan = () => {
    router.push('/scancentre/Smartscan');
  };

  const handleDeepScan = () => {
    router.push('/scancentre/Deepscan');
  };

  const handleFileScan = () => {
    router.push('/scancentre/Filescan');
  };

  const handleNetworkInspector = () => {
    
    router.push('/scancentre/Networkinspector');
  };

  const handleViewHistory = () => {
    router.push('/scancentre/History');
  };

  const isPremium = subscription?.tier === 'premium';

  return (
    <SafeAreaProvider>
          <SafeAreaView style={styles.container}>      
        <View style={styles.innerContainer}>
      <LinearGradient
        colors={['#1e293b', '#0f172a']}
        style={styles.backgroundGradient}
      />
      
      <View style={styles.patternOverlay} />

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        testID="scan-centre-home"
      >
        {/* Header Status */}
        <View style={styles.headerStatus}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                              <View style={styles.backButtonCircle}>
                                <Text style={styles.backArrow}>←</Text>
                              </View>
                            </TouchableOpacity>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>SCAN CENTRE</Text>
          </View>
          <View style={{ width: 44 }} />
        </View>

        {/* Smart Scan Hero */}
        <TouchableOpacity
          style={styles.heroScanButton}
          onPress={handleSmartScan}
          accessibilityLabel="Run Smart Scan"
          testID="smart-scan-button"
          activeOpacity={0.85}
        >
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <LinearGradient
              colors={['#10b981', '#059669', '#047857']}
              style={styles.heroGradient}
            >
              <Text style={styles.heroIcon}>⚡</Text>
              <Text style={styles.heroTitle}>SMART SCAN</Text>
              <Text style={styles.heroSubtitle}>Quick security check • 30 seconds</Text>
            </LinearGradient>
          </Animated.View>
        </TouchableOpacity>

        {/* Last Scan Summary */}
        {lastScan && (
          <View style={styles.lastScanCard}>
            <View style={styles.lastScanHeader}>
              <View style={styles.lastScanTitleRow}>
                <View style={styles.checkCircle}>
                  <Text style={styles.checkmark}>✓</Text>
                </View>
                <Text style={styles.lastScanTitle}>Last Scan</Text>
              </View>
              <Text style={styles.lastScanTime}>
                {formatRelativeTime(lastScan.timestamp)}
              </Text>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{lastScan.totalScanned}</Text>
                <Text style={styles.statLabel}>Scanned</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, styles.threatValue]}>
                  {lastScan.threatsFound}
                </Text>
                <Text style={styles.statLabel}>Threats</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, styles.warningValue]}>
                  {lastScan.suspiciousFound}
                </Text>
                <Text style={styles.statLabel}>Suspicious</Text>
              </View>
            </View>
          </View>
        )}

        {/* Scan Tools Grid */}
        <View style={styles.toolsSection}>
          <Text style={styles.toolsTitle}>SCAN TOOLS</Text>
          
          <TouchableOpacity
            style={styles.toolCard}
            onPress={handleDeepScan}
            accessibilityLabel="Deep Scan"
            testID="deep-scan-option"
            activeOpacity={0.8}
          >
            <View style={styles.toolCardContent}>
              <LinearGradient
                colors={['#3b82f620', '#3b82f610']}
                style={styles.toolIconCircle}
              >
                <Text style={styles.toolIcon}>🔍</Text>
              </LinearGradient>
              <View style={styles.toolInfo}>
                <Text style={styles.toolTitle}>Deep Scan</Text>
                <Text style={styles.toolDescription}>
                  Comprehensive file analysis
                </Text>
              </View>
              <Text style={styles.toolArrow}>→</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toolCard}
            onPress={handleFileScan}
            accessibilityLabel="File Scan"
            testID="file-scan-option"
            activeOpacity={0.8}
          >
            <View style={styles.toolCardContent}>
              <LinearGradient
                colors={['#8b5cf620', '#8b5cf610']}
                style={styles.toolIconCircle}
              >
                <Text style={styles.toolIcon}>📁</Text>
              </LinearGradient>
              <View style={styles.toolInfo}>
                <Text style={styles.toolTitle}>File Scan</Text>
                <Text style={styles.toolDescription}>
                  Select folders to analyze
                </Text>
              </View>
              <Text style={styles.toolArrow}>→</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toolCard}
            onPress={handleNetworkInspector}
            accessibilityLabel="Network Inspector"
            testID="network-inspector-option"
            activeOpacity={0.8}
          >
            <View style={styles.toolCardContent}>
              <LinearGradient
                colors={['#06b6d420', '#06b6d410']}
                style={styles.toolIconCircle}
              >
                <Text style={styles.toolIcon}>🌐</Text>
              </LinearGradient>
              <View style={styles.toolInfo}>
                <Text style={styles.toolTitle}>Network Inspector</Text>
                <Text style={styles.toolDescription}>
                  Scan network threats
                </Text>
              </View>
              <View style={styles.toolRight}>
                
                <Text style={styles.toolArrow}>→</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* History Button */}
        <TouchableOpacity
          style={styles.historyButton}
          onPress={handleViewHistory}
          accessibilityLabel="View Scan History"
          testID="history-button"
          activeOpacity={0.8}
        >
          <View style={styles.historyButtonContent}>
            <Text style={styles.historyIcon}>📊</Text>
            <Text style={styles.historyButtonText}>View Scan History</Text>
          </View>
        </TouchableOpacity>

        {/* Footer Info */}
        <View style={styles.footer}>
          <View style={styles.footerShield}>
            <Text style={styles.footerShieldIcon}>🛡️</Text>
          </View>
          <Text style={styles.footerText}>
            Regular scans keep your device protected
          </Text>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1},
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20 },  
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 0,
  },
  headerStatus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal:10, paddingBottom: 20 },
  backButton: { width: 44, height: 44 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  statusText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  timeText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  heroScanButton: {
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 20,
    overflow: 'hidden',
  },
  heroGradient: {
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#10b981',
    shadowOpacity: 0.6,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 15,
  },
  heroIcon: {
    fontSize: 56,
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 2,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },
  lastScanCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    padding: 20,
  },
  lastScanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  lastScanTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkmark: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '800',
  },
  lastScanTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  lastScanTime: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#10b981',
    marginBottom: 4,
  },
  threatValue: {
    color: '#ef4444',
  },
  warningValue: {
    color: '#f59e0b',
  },
  statLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
  },
  toolsSection: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  toolsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  toolCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    marginBottom: 12,
  },
  toolCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  toolIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    position: 'relative',
  },
  toolIcon: {
    fontSize: 28,
  },
  lockOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockIcon: {
    fontSize: 20,
  },
  toolInfo: {
    flex: 1,
  },
  toolTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  toolDescription: {
    fontSize: 13,
    color: '#94a3b8',
  },
  toolRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  proBadge: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  proBadgeText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '800',
  },
  toolArrow: {
    fontSize: 24,
    color: '#475569',
    fontWeight: '600',
  },
  historyButton: {
    marginHorizontal: 20,
    marginBottom: 24,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  historyButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  historyIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  historyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10b981',
  },
  footer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 0,
  },
  footerShield: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  footerShieldIcon: {
    fontSize: 24,
  },
  footerText: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
  },
});