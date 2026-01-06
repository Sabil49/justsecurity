// app/scancentre/history.tsx - BOLD SECURITY THEME
import { useScanHistory } from '@/hooks/scancentre/useScanHistory';
import { formatDuration, formatRelativeTime } from '@/utils/time';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function ScanHistoryScreen() {
  const router = useRouter();
  const { history, loading, deleteScan, clearAll } = useScanHistory();
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Scan',
      'Are you sure you want to delete this scan result?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(id);
                        try {
              await deleteScan(id);
            } catch (error) {
              console.error('Failed to delete scan:', error);
              Alert.alert('Error', 'Failed to delete scan. Please try again.');
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All History',
      'Are you sure you want to delete all scan history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearAll();
            } catch (error) {
              console.error('Failed to clear history:', error);
              Alert.alert('Error', 'Failed to clear history. Please try again.');
            }
          },
        },
      ]
    );
  };
  const getScanTypeLabel = (type: string) => {
    switch (type) {
      case 'smart':
        return 'Smart Scan';
      case 'deep':
        return 'Deep Scan';
      case 'file':
        return 'File Scan';
      case 'network':
        return 'Network Scan';
      default:
        return 'Scan';
    }
  };

  const getScanTypeIcon = (type: string) => {
    switch (type) {
      case 'smart':
        return '⚡';
      case 'deep':
        return '🔍';
      case 'file':
        return '📁';
      case 'network':
        return '🌐';
      default:
        return '🛡️';
    }
  };

  const getStatusColor = (threatsFound: number, suspiciousFound: number) => {
    if (threatsFound > 0) return ['#ef4444', '#dc2626'] as const;
    if (suspiciousFound > 0) return ['#f59e0b', '#d97706'] as const;
    return ['#10b981', '#059669'] as const;
  };

  const getStatusText = (threatsFound: number, suspiciousFound: number) => {
    if (threatsFound > 0) return `${threatsFound} threat${threatsFound > 1 ? 's' : ''} found`;
    if (suspiciousFound > 0) return `${suspiciousFound} suspicious item${suspiciousFound > 1 ? 's' : ''}`;
    return 'Clean';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Loading history...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
         <SafeAreaView style={styles.container}> 
        <View style={styles.innerContainer}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <View style={styles.backButtonCircle}>
                      <Text style={styles.backArrow}>←</Text>
                    </View>
                  </TouchableOpacity>
          <Text style={styles.title}>Scan History</Text>
          
          {history.length > 0 ? (
            <TouchableOpacity
              onPress={handleClearAll}
              accessibilityLabel="Clear all history"
              testID="clear-all-button"
            >
              <Text style={styles.clearAllText}>Clear All</Text>
            </TouchableOpacity>
          ) :  <View style={{ width: 44 }} />}
        </View>

        {history.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <LinearGradient colors={['rgba(59, 130, 246, 0.2)', 'rgba(37, 99, 235, 0.1)']} style={styles.emptyIconGradient}>
                <Text style={styles.emptyIconText}>📋</Text>
              </LinearGradient>
            </View>
            <Text style={styles.emptyTitle}>No Scan History</Text>
            <Text style={styles.emptyText}>
              Your scan history will appear here after you run your first scan.
            </Text>
          </View>
        ) : (
          <View style={styles.historyList}>
             {history.map((item) => (
             <View key={item.id} style={styles.historyItem}>
                <TouchableOpacity
                  style={styles.historyItemContent}
                  disabled={deleting === item.id}
                  accessibilityLabel={`View ${getScanTypeLabel(item.type)} details`}
                  testID={`history-item-${item.id}`}
                  activeOpacity={0.85}
                  onPress={() => {/* Navigate to details screen if needed */}}
                >
                  <View style={styles.historyItemHeader}>
                    <View style={styles.scanTypeContainer}>
                      <View style={styles.scanTypeIconContainer}>
                        <Text style={styles.scanTypeIcon}>
                          {getScanTypeIcon(item.type)}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.scanTypeLabel}>
                          {getScanTypeLabel(item.type)}
                        </Text>
                        <Text style={styles.timestamp}>
                          {formatRelativeTime(item.timestamp)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.historyItemStats}>
                    <View style={[styles.statItem, styles.statItem1]}>
                      <Text style={styles.statLabel}>SCANNED</Text>
                      <Text style={styles.statValue}>
                        {item.totalScanned.toLocaleString()}
                      </Text>
                    </View>

                    <View style={styles.statDivider} />

                    <View style={[styles.statItem, styles.statItem2]}>
                      <Text style={styles.statLabel}>DURATION</Text>
                      <Text style={styles.statValue}>
                        {formatDuration(item.durationMs)}
                      </Text>
                    </View>

                    <View style={styles.statDivider} />

                    <View style={[styles.statItem, styles.statItem3]}>
                      <Text style={styles.statLabel}>STATUS</Text>
                      <LinearGradient colors={getStatusColor(item.threatsFound, item.suspiciousFound)}
                        style={styles.statusBadge}
                      >
                        <Text style={styles.statusText}>
                          {getStatusText(item.threatsFound, item.suspiciousFound)}
                        </Text>
                      </LinearGradient>
                    </View>
                  </View>

                  {(item.threatsFound > 0 || item.suspiciousFound > 0) && (
                    <View style={styles.findingsSummary}>
                      {item.threatsFound > 0 && (
                        <View style={styles.findingBadge}>
                          <LinearGradient colors={['rgba(239, 68, 68, 0.2)', 'rgba(220, 38, 38, 0.1)']} style={styles.findingBadgeGradient}>
                            <Text style={styles.findingBadgeText}>
                              ⚠️ {item.threatsFound} threat{item.threatsFound > 1 ? 's' : ''}
                            </Text>
                          </LinearGradient>
                        </View>
                      )}
                      {item.suspiciousFound > 0 && (
                        <View style={styles.findingBadge}>
                          <LinearGradient colors={['rgba(245, 158, 11, 0.2)', 'rgba(217, 119, 6, 0.1)']} style={styles.findingBadgeGradient}>
                            <Text style={styles.findingBadgeText}>
                              ⚡ {item.suspiciousFound} suspicious
                            </Text>
                          </LinearGradient>
                        </View>
                      )}
                    </View>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDelete(item.id)}
                  disabled={deleting === item.id}
                  accessibilityLabel="Delete scan"
                  testID={`delete-button-${item.id}`}
                >
                  {deleting === item.id ? (
                    <ActivityIndicator size="small" color="#ef4444" />
                  ) : (
                    <Text style={styles.deleteIcon}>🗑️</Text>
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative',paddingTop: 10 },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  loadingText: { marginTop: 16, fontSize: 16, color: '#94a3b8' },
  content: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal:10 },
  backButton: { width: 44, height: 44 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  title: { fontSize: 24, fontWeight: '800', color: '#fff' },
  clearAllText: { fontSize: 14, fontWeight: '700', color: '#ef4444' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80, paddingHorizontal: 40 },
  emptyIcon: { width: 100, height: 100, borderRadius: 50, marginBottom: 24, overflow: 'hidden' },
  emptyIconGradient: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  emptyIconText: { fontSize: 60 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#94a3b8', textAlign: 'center', lineHeight: 24 },
  historyList: { paddingHorizontal: 10, paddingTop: 10},
  historyItem: { flexDirection: 'row', backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  historyItemContent: { flex: 1, padding: 16 },
  historyItemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  scanTypeContainer: { flexDirection: 'row', alignItems: 'center' },
  scanTypeIconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(59, 130, 246, 0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  scanTypeIcon: { fontSize: 24 },
  scanTypeLabel: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 2 },
  timestamp: { fontSize: 12, color: '#64748b' },
  historyItemStats: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  statItem:{},
  statItem1: { flexGrow: 1 },
  statItem2: { flexGrow: 1},
    statItem3: { flexGrow: 2},
  statLabel: { fontSize: 10, color: '#64748b', marginBottom: 6, fontWeight: '800', letterSpacing: 0.5 },
  statValue: { fontSize: 16, fontWeight: '700', color: '#fff' },
  statDivider: { width: 1, height: 32, backgroundColor: 'rgba(71, 85, 105, 0.3)', marginHorizontal: 12 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start' },
  statusText: { fontSize: 11, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  findingsSummary: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  findingBadge: { borderRadius: 8, overflow: 'hidden' },
  findingBadgeGradient: { paddingHorizontal: 12, paddingVertical: 6 },
  findingBadgeText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  deleteButton: { width: 60, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(239, 68, 68, 0.2)' },
  deleteIcon: { fontSize: 24 },
});