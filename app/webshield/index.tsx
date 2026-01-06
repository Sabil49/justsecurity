// app/webshield/index.tsx - FIXED
import { ProtectionToggle } from '@/components/webshield/ProtectionToggle';
import { ScanHistoryItem } from '@/components/webshield/ScanHistoryItem';
import { useWebShield } from '@/hooks/webshield/useWebShield';
import { ScanResult } from '@/types/webshieldtypes';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import React, { useEffect, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const SCAN_HISTORY_KEY = 'webshield_scan_history';
const { width } = Dimensions.get('window');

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
          if (scan.verdict === 'clean' || scan.verdict === 'suspicious' || scan.verdict === 'malicious') {
            hourSlots[hour][scan.verdict]++;
          }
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
            if (['clean', 'suspicious', 'malicious'].includes(scan.verdict)) {
              daySlots[index][scan.verdict]++;
            }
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
          
          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
              <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                <View style={styles.backButtonCircle}>
                  <Text style={styles.backArrow}>←</Text>
                </View>
              </TouchableOpacity>
              <View style={styles.headerLeft}>
                <View style={styles.shieldBadge}>
                  <Text style={styles.shieldBadgeIcon}>🛡️</Text>
                </View>
                <View>
                  <Text style={styles.headerTitle}>Web Shield</Text>
                  <Text style={styles.headerSubtitle}>Real-Time Protection</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.settingsButton}
                onPress={() => router.push('/webshield/settings')}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#475569', '#334155']}
                  style={styles.settingsButtonGradient}
                >
                  <Text style={styles.settingsIcon}>⚙️</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={styles.content}>
              <ProtectionToggle
                enabled={settings.enabled}
                onToggle={toggleProtection}
                style={styles.toggle}
              />

              <View style={styles.toolsSection}>
                <Text style={styles.sectionTitle}>SECURITY TOOLS</Text>
                
                <View style={styles.toolsGrid}>
                  <ToolCard
                    icon="🌐"
                    title="Protected"
                    subtitle="Browser"
                    color="#3b82f6"
                    onPress={() => router.push('/webshield/browser')}
                  />
                  <ToolCard
                    icon="📋"
                    title="Manage"
                    subtitle="Websites"
                    color="#8b5cf6"
                    onPress={() => router.push('/webshield/policies')}
                  />
                </View>
              </View>

              {recentScans.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>RECENT ACTIVITY</Text>
                  <View style={styles.historyList}>
                    {recentScans.slice(0, 5).map((scan, index) => (
                      <ScanHistoryItem key={index} scan={scan} />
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
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.filterText, filterType === 'today' && styles.filterTextActive]}>
                      Today
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.filterButton, filterType === '7days' && styles.filterButtonActive]}
                    onPress={() => setFilterType('7days')}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.filterText, filterType === '7days' && styles.filterTextActive]}>
                      Past 7 Days
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.graphCard}>
                  {graphData.length > 0 ? (
                    <>
                      <View style={styles.graphContainer}>
                        <View style={styles.yAxis}>
                          {[...Array(5)].map((_, i) => {
                            const maxCount = Math.max(...graphData.map(d => d.count), 1);
                            const value = Math.ceil((maxCount * (4 - i)) / 4);
                            return (
                              <Text key={i} style={styles.yAxisLabel}>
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
                                <View key={index} style={styles.barWrapper}>
                                  <View style={styles.barColumn}>
                                    {slot.count > 0 ? (
                                      <>
                                        {slot.malicious > 0 && (
                                          <View
                                            style={[
                                              styles.barSegment,
                                              {
                                                height: (slot.malicious / slot.count) * barHeight,
                                                backgroundColor: '#dc2626',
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
                                      </>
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
                        <View style={styles.legendItem}>
                          <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
                          <Text style={styles.legendText}>Suspicious</Text>
                        </View>
                        <View style={styles.legendItem}>
                          <View style={[styles.legendDot, { backgroundColor: '#dc2626' }]} />
                          <Text style={styles.legendText}>Blocked</Text>
                        </View>
                      </View>
                    </>
                  ) : (
                    <View style={styles.noDataContainer}>
                      <Text style={styles.noDataIcon}>📊</Text>
                      <Text style={styles.noDataText}>No scan data available</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={{ height: 50 }} />
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

interface ToolCardProps {
  icon: string;
  title: string;
  subtitle: string;
  color: string;
  onPress: () => void;
}

function ToolCard({ icon, title, subtitle, color, onPress }: ToolCardProps) {
  return (
    <TouchableOpacity
      style={styles.toolCard}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.toolCardContent}>
        <View style={[styles.toolIconCircle, { backgroundColor: `${color}20` }]}>
          <Text style={styles.toolIcon}>{icon}</Text>
        </View>
        <Text style={styles.toolTitle}>{title}</Text>
        <Text style={styles.toolSubtitle}>{subtitle}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingBottom: 20 },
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
    paddingVertical: 0,
  },
  backButton: { width: 44, height: 44 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shieldBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  shieldBadgeIcon: {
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
  settingsButtonGradient: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: {
    fontSize: 20,
  },
  content: {
    paddingHorizontal: 20,
  },
  toggle: {
    marginBottom: 20,
  },
  toolsSection: {
    marginBottom: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  toolCard: {
    width: (width - 52) / 2,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    marginHorizontal: 6,
    marginBottom: 12,
  },
  toolCardContent: {
    padding: 16,
    alignItems: 'center',
    minHeight: 150,
  },
  toolIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  toolIcon: {
    fontSize: 32,
  },
  toolTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 2,
  },
  toolSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
  },
  historyList: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    overflow: 'hidden',
  },
  graphSection: {
    marginBottom: 10,
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  filterButtonActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: '#10b981',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  filterTextActive: {
    color: '#10b981',
    fontWeight: '700',
  },
  graphCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    padding: 20,
    borderRadius: 12,
  },
  graphContainer: {
    flexDirection: 'row',
    marginBottom: 16,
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
    fontWeight: '600',
    color: '#e2e8f0',
  },
  emptyBar: {
    width: '100%',
    height: 2,
    backgroundColor: 'rgba(71, 85, 105, 0.5)',
    borderRadius: 1,
  },
  barLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 8,
    textAlign: 'center',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(71, 85, 105, 0.3)',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#94a3b8',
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
});