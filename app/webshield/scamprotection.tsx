// app/webshield/scamprotection.tsx - COMPLETE FIXED VERSION
import { ProtectionToggle } from '@/components/webshield/ProtectionToggle';
import { ScanHistoryItem } from '@/components/webshield/ScanHistoryItem';
import { useWebShield } from '@/hooks/webshield/useWebShield';
import { ScanResult } from '@/types/webshieldtypes';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const SCAN_HISTORY_KEY = 'webshield_scan_history';

type FilterType = 'today' | '7days';

interface TimeSlotData {
  label: string;
  count: number;
  clean: number;
  suspicious: number;
  malicious: number;
}

export default function WebShieldHome() {
  const router = useRouter();
  const { settings, toggleProtection } = useWebShield();
  const [recentScans, setRecentScans] = useState<ScanResult[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    clean: 0,
    suspicious: 0,
    malicious: 0,
  });
  const [filterType, setFilterType] = useState<FilterType>('today');
  const [graphData, setGraphData] = useState<TimeSlotData[]>([]);

  useEffect(() => {
    loadScanHistory();
  }, []);

  useEffect(() => {
    processGraphData();
  }, [recentScans, filterType]);

  const loadScanHistory = async () => {
    try {
      const stored = await SecureStore.getItemAsync(SCAN_HISTORY_KEY);
      if (stored) {
        const scans: ScanResult[] = JSON.parse(stored);
        setRecentScans(scans);

        const stats = scans.reduce(
          (acc, scan) => {
            acc.total++;
            acc[scan.verdict]++;
            return acc;
          },
          { total: 0, clean: 0, suspicious: 0, malicious: 0 }
        );
        setStats(stats);
      }
    } catch (error) {
      console.error('Failed to load scan history:', error);
    }
  };

  const processGraphData = () => {
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;

    if (filterType === 'today') {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const startTime = startOfDay.getTime();

      const hourSlots: TimeSlotData[] = [];
      for (let i = 0; i < 24; i++) {
        hourSlots.push({
          label: `${i}:00`,
          count: 0,
          clean: 0,
          suspicious: 0,
          malicious: 0,
        });
      }

      recentScans.forEach(scan => {
        if (scan.timestamp >= startTime) {
          const hour = new Date(scan.timestamp).getHours();
          hourSlots[hour].count++;
          hourSlots[hour][scan.verdict]++;
        }
      });

      const currentHour = new Date().getHours();
      const relevantHours = hourSlots.filter((slot, index) => {
        return slot.count > 0 ||
          (index >= Math.max(0, currentHour - 3) && index <= Math.min(23, currentHour + 3));
      });

      setGraphData(relevantHours.length > 0 ? relevantHours : hourSlots.slice(Math.max(0, currentHour - 5), currentHour + 1));

    } else {
      const daySlots: TimeSlotData[] = [];
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

      for (let i = 6; i >= 0; i--) {
        const date = new Date(now - i * oneDayMs);
        daySlots.push({
          label: i === 0 ? 'Today' : days[date.getDay()],
          count: 0,
          clean: 0,
          suspicious: 0,
          malicious: 0,
        });
      }

      recentScans.forEach(scan => {
        const daysAgo = Math.floor((now - scan.timestamp) / oneDayMs);
        if (daysAgo < 7) {
          const index = 6 - daysAgo;
          if (index >= 0 && index < 7) {
            daySlots[index].count++;
            daySlots[index][scan.verdict]++;
          }
        }
      });

      setGraphData(daySlots);
    }
  };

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
          >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <View style={styles.backButtonCircle}>
                <Text style={styles.backArrow}>←</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.headerCenter}>
              <View style={styles.shieldIconBox}>
                <Text style={styles.shieldIcon}>🛡️</Text>
              </View>
              <View>
                <Text style={styles.headerTitle}>Web Shield</Text>
                <Text style={styles.headerSubtitle}>Total Protection</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.settingsButton}
              onPress={() => router.push('/webshield/settings')}
            >
              <LinearGradient
                colors={['#475569', '#334155']}
                style={styles.settingsGradient}
              >
                <Text style={styles.settingsIcon}>⚙️</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          
            <View style={styles.statusCard}>
              <LinearGradient
                colors={settings.enabled ? ['#10b981', '#059669'] : ['#64748b', '#475569']}
                style={styles.statusGradient}
              >
                <View style={styles.statusRow}>
                  <View style={styles.statusLeft}>
                    <View style={[styles.statusDot, { backgroundColor: settings.enabled ? '#fff' : 'rgba(255,255,255,0.5)' }]} />
                    <Text style={styles.statusText}>
                      {settings.enabled ? 'PROTECTED' : 'DISABLED'}
                    </Text>
                  </View>
                  <Text style={styles.statusTime}>
                    {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              </LinearGradient>
            </View>

            <ProtectionToggle
              enabled={settings.enabled}
              onToggle={toggleProtection}
              style={styles.toggle}
            />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>SECURITY TOOLS</Text>

              <TouchableOpacity
                style={styles.featureCard}
                onPress={() => router.push('/webshield/browser')}
              >
                <LinearGradient
                  colors={['rgba(59, 130, 246, 0.2)', 'rgba(37, 99, 235, 0.1)']}
                  style={styles.featureGradient}
                >
                  <View style={styles.featureIconBox}>
                    <Text style={styles.featureEmoji}>🌐</Text>
                  </View>
                  <View style={styles.featureContent}>
                    <Text style={styles.featureTitle}>Protected Browser</Text>
                    <Text style={styles.featureDesc}>Browse safely with real-time threat detection</Text>
                  </View>
                  <Text style={styles.arrow}>→</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {recentScans.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>RECENT ACTIVITY</Text>
                <View style={styles.historyList}>
                  {recentScans.slice(0, 5).map((scan, index) => (
                    <ScanHistoryItem key={`scan-${index}`} scan={scan} />
                  ))}
                </View>
              </View>
            )}

            <View style={styles.graphSection}>
              <Text style={styles.sectionTitle}>SCAN ACTIVITY</Text>

              <View style={styles.filterContainer}>
                <TouchableOpacity
                  style={[styles.filterButton, filterType === 'today' && styles.filterButtonActive]}
                  onPress={() => setFilterType('today')}
                >
                  <LinearGradient
                    colors={filterType === 'today' ? ['#10b981', '#059669'] : ['transparent', 'transparent']}
                    style={styles.filterGradient}
                  >
                    <Text style={[styles.filterText, filterType === 'today' && styles.filterTextActive]}>
                      TODAY
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                <View style={styles.filterSpacer} />

                <TouchableOpacity
                  style={[styles.filterButton, filterType === '7days' && styles.filterButtonActive]}
                  onPress={() => setFilterType('7days')}
                >
                  <LinearGradient
                    colors={filterType === '7days' ? ['#10b981', '#059669'] : ['transparent', 'transparent']}
                    style={styles.filterGradient}
                  >
                    <Text style={[styles.filterText, filterType === '7days' && styles.filterTextActive]}>
                      7 DAYS
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <View style={styles.graphCard}>
                {graphData.length > 0 ? (
                  <View>
                    <View style={styles.graphContainer}>
                      <View style={styles.yAxis}>
                        {[0, 1, 2, 3, 4].map((i) => {
                          const maxCount = Math.max(...graphData.map(d => d.count), 1);
                          const value = Math.ceil((maxCount * (4 - i)) / 4);
                          return (
                            <Text key={`y-${i}`} style={styles.yAxisLabel}>
                              {value}
                            </Text>
                          );
                        })}
                      </View>

                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.barsScrollView}>
                        <View style={styles.barsContainer}>
                          {graphData.map((slot, index) => {
                            const maxCount = Math.max(...graphData.map(d => d.count), 1);
                            const heightPercentage = (slot.count / maxCount) * 100;
                            const barHeight = Math.max((heightPercentage / 100) * 180, slot.count > 0 ? 8 : 0);

                            return (
                              <View key={`bar-${index}`} style={styles.barWrapper}>
                                <View style={styles.barColumn}>
                                  {slot.count > 0 ? (
                                    <View>
                                      {slot.malicious > 0 && (
                                        <View
                                          style={[
                                            styles.barSegment,
                                            {
                                              height: (slot.malicious / slot.count) * barHeight,
                                              backgroundColor: '#ef4444',
                                            },
                                          ]}
                                        />
                                      )}
                                      {slot.suspicious > 0 && (
                                        <View
                                          style={[
                                            styles.barSegment,
                                            {
                                              height: (slot.suspicious / slot.count) * barHeight,
                                              backgroundColor: '#f59e0b',
                                            },
                                          ]}
                                        />
                                      )}
                                      {slot.clean > 0 && (
                                        <View
                                          style={[
                                            styles.barSegment,
                                            {
                                              height: (slot.clean / slot.count) * barHeight,
                                              backgroundColor: '#10b981',
                                            },
                                          ]}
                                        />
                                      )}
                                      <Text style={styles.barCount}>{slot.count}</Text>
                                    </View>
                                  ) : (
                                    <View style={styles.emptyBar} />
                                  )}
                                </View>
                                <Text style={styles.barLabel}>{slot.label}</Text>
                              </View>
                            );
                          })}
                        </View>
                      </ScrollView>
                    </View>

                    <View style={styles.legend}>
                      <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
                        <Text style={styles.legendText}>Safe</Text>
                      </View>
                      <View style={styles.legendSpacer} />
                      <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
                        <Text style={styles.legendText}>Suspicious</Text>
                      </View>
                      <View style={styles.legendSpacer} />
                      <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
                        <Text style={styles.legendText}>Blocked</Text>
                      </View>
                    </View>
                  </View>
                ) : (
                  <View style={styles.noDataContainer}>
                    <Text style={styles.noDataIcon}>📊</Text>
                    <Text style={styles.noDataText}>No scan data available</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.bottomSpacer} />
          </ScrollView>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1},
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20   },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal:10, paddingBottom: 20 },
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
   backButton: { width: 44, height: 44 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  shieldIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  shieldIcon: {
    fontSize: 24,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  settingsButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  settingsGradient: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: {
    fontSize: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 0,
  },
  statusCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  statusGradient: {
    padding: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },
  statusTime: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
  },
  toggle: {
    marginHorizontal: 20,
    marginBottom: 32,
  },
  section: {
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  featureCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  featureGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
  },
  featureIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  featureEmoji: {
    fontSize: 28,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 18,
  },
  arrow: {
    fontSize: 24,
    color: '#64748b',
    fontWeight: '700',
  },
  historyList: {
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  graphSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  filterSpacer: { width: 12 },
  filterButton: {
    flex: 1,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  filterButtonActive: {},
  filterGradient: {
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
  },
  filterTextActive: {
    color: '#fff',
  },
  graphCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  graphContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  yAxis: {
    justifyContent: 'space-between',
    height: 180,
    paddingRight: 8,
    paddingTop: 5,
  },
  yAxisLabel: {
    fontSize: 10,
    color: '#64748b',
    textAlign: 'right',
    width: 20,
    fontWeight: '600',
  },
  barsScrollView: {
    flex: 1,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 180,
    paddingHorizontal: 4,
  },
  barWrapper: {
    alignItems: 'center',
    marginHorizontal: 6,
    minWidth: 40,
  },
  barColumn: {
    width: 32,
    minHeight: 8,
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
  },
  barSegment: {
    width: '100%',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  barCount: {
    position: 'absolute',
    top: -20,
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  emptyBar: {
    width: '100%',
    height: 2,
    backgroundColor: 'rgba(71, 85, 105, 0.5)',
    borderRadius: 1,
  },
  barLabel: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '600',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(71, 85, 105, 0.3)',
  },
  legendSpacer: { width: 20 },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
  },
  noDataContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noDataIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  noDataText: {
    fontSize: 14,
    color: '#64748b',
  },
  bottomSpacer: { height: 50 },
});