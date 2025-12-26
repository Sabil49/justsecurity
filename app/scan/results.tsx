// app/scan/results.tsx - BOLD SECURITY THEME WITH IGNORE FUNCTIONALITY
import { useSubscription } from '@/hooks/useSubscription';
import { Finding, ScanResult } from '@/types/scancentretypes';
import { getScanResult, saveScanResult } from '@/utils/storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

export default function ScanResultsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { isPremium } = useSubscription();

  const [findings, setFindings] = useState<Finding[]>([]);
  const [ignoredIds, setIgnoredIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  
  const hasLoadedRef = useRef(false);

  const threatsFound = parseInt(params.threatsFound as string) || 0;

  useEffect(() => {
    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true;
      loadScanResults();
    }
  }, []);

  const loadScanResults = async () => {
    try {
      const scanResult = await getScanResult();
      if (scanResult && scanResult.findings) {
        setFindings(scanResult.findings);
        
        if (scanResult.ignoredFindings) {
          setIgnoredIds(new Set(scanResult.ignoredFindings));
        }
      }
    } catch (error) {
      console.error('Failed to load scan results:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleIgnoreItem = async (findingId: string) => {
    Alert.alert(
      'Ignore This Item?',
      'This item will be marked as safe.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ignore',
          style: 'destructive',
          onPress: async () => {
            try {
              const newIgnoredIds = new Set(ignoredIds);
              newIgnoredIds.add(findingId);
              setIgnoredIds(newIgnoredIds);

              const scanResult = await getScanResult();
              if (scanResult) {
                const updatedIgnoredArray = Array.from(newIgnoredIds);
                
                const updatedFindings = scanResult.findings.filter(
                  (f: Finding) => !newIgnoredIds.has(f.id)
                );

                const updatedResult = {
                  ...scanResult,
                  findings: updatedFindings,
                  ignoredFindings: updatedIgnoredArray,
                  threatsFound: updatedFindings.filter((f: Finding) => f.threatLevel === 'threat').length,
                  suspiciousFound: updatedFindings.filter((f: Finding) => f.threatLevel === 'suspicious').length,
                  status: (updatedFindings.length > 0 ? 'issues_found' : 'clean') as ScanResult['status'],
                };

                await saveScanResult(updatedResult);
                setFindings(updatedFindings);
                
                console.log(`✅ Ignored item: ${findingId}`);
              }
            } catch (error) {
              console.error('Failed to ignore item:', error);
              Alert.alert('Error', 'Failed to ignore item. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleIgnoreAll = async () => {
    const activeFindings = findings.filter(f => !ignoredIds.has(f.id));
    const threats = activeFindings.filter(f => f.threatLevel === 'threat');
    const suspicious = activeFindings.filter(f => f.threatLevel === 'suspicious');
    const allIssues = [...threats, ...suspicious];
    
    const issueCount = allIssues.length;
    
    Alert.alert(
      'Ignore All Items?',
      `All ${issueCount} ${issueCount === 1 ? 'item' : 'items'} will be marked as safe.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ignore All',
          style: 'destructive',
          onPress: async () => {
            try {
              const allFindingIds = allIssues.map(f => f.id);
              const newIgnoredIds = new Set([...ignoredIds, ...allFindingIds]);
              setIgnoredIds(newIgnoredIds);

              const scanResult = await getScanResult();
              if (scanResult) {
                const updatedIgnoredArray = Array.from(newIgnoredIds);
                
                const updatedResult = {
                  ...scanResult,
                  findings: [],
                  ignoredFindings: updatedIgnoredArray,
                  threatsFound: 0,
                  suspiciousFound: 0,
                  status: 'clean' as ScanResult['status'],
                };

                await saveScanResult(updatedResult);
                setFindings([]);
                
                console.log(`✅ Ignored all ${issueCount} items`);
                
                setTimeout(() => {
                  router.replace('/paywall/premium');
                }, 500);
              }
            } catch (error) {
              console.error('Failed to ignore all:', error);
              Alert.alert('Error', 'Failed to ignore all items. Please try again.');
            }
          },
        },
      ]
    );
  };
  

  const activeFindings = findings.filter(f => !ignoredIds.has(f.id));
  const isClean = activeFindings.length === 0;
  const threats = activeFindings.filter(f => f.threatLevel === 'threat');
  const suspicious = activeFindings.filter(f => f.threatLevel === 'suspicious');
  const allIssues = [...threats, ...suspicious];

  const handleFixAll = () => {
    if (allIssues.length === 0) {
      Alert.alert('No Issues', 'All items have been ignored or resolved.');
      return;
    }

    router.push({
      pathname: '/scan/fixing',
      params: { issuesCount: allIssues.length.toString() },
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Loading results...</Text>
      </View>
    );
  }

  if (isClean) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
        
        <View style={styles.cleanContainer}>
          <View style={styles.cleanIcon}>
            <LinearGradient colors={['#10b981', '#059669']} style={styles.cleanIconGradient}>
              <Text style={styles.cleanIconText}>🛡️</Text>
            </LinearGradient>
          </View>
          
          <Text style={styles.cleanTitle}>Device is Clean!</Text>
          <Text style={styles.cleanSubtitle}>
            {ignoredIds.size > 0 
              ? `No threats detected (${ignoredIds.size} items ignored)`
              : 'No threats detected'}
          </Text>

          <TouchableOpacity 
            style={styles.doneButton} 
            onPress={() => router.replace('/paywall/premium')}
          >
            <LinearGradient colors={['#10b981', '#059669']} style={styles.doneButtonGradient}>
              <Text style={styles.doneButtonText}>DONE</Text>
            </LinearGradient>
          </TouchableOpacity>

          {ignoredIds.size > 0 && (
            <TouchableOpacity 
              style={styles.reviewButton}
              onPress={() => {
                Alert.alert(
                  'Ignored Items',
                  `You have ${ignoredIds.size} ignored items. This feature will be available in Settings soon.`
                );
              }}
            >
              <Text style={styles.reviewButtonText}>
                Review {ignoredIds.size} Ignored {ignoredIds.size === 1 ? 'Item' : 'Items'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.threatBadge}>
            <Text style={styles.threatCount}>{allIssues.length}</Text>
            <Text style={styles.threatLabel}>
              {allIssues.length === 1 ? 'ISSUE FOUND' : 'ISSUES FOUND'}
            </Text>
          </View>
          
          <Text style={styles.headerTitle}>Action Required</Text>
          <Text style={styles.headerSubtitle}>
            Secure your device by fixing these issues
          </Text>
        </View>

        <View style={styles.actionsTop}>
          <TouchableOpacity style={styles.ignoreAllButton} onPress={handleIgnoreAll}>
            <Text style={styles.ignoreAllText}>✓ Ignore All</Text>
          </TouchableOpacity>
        </View>

        {threats.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚠️ CRITICAL THREATS ({threats.length})</Text>
            {threats.slice(0, isPremium ? threats.length : 1).map((finding) => (
              <FindingCard 
                key={finding.id} 
                finding={finding}
                onIgnore={() => handleIgnoreItem(finding.id)}
              />
            ))}
          </View>
        )}

        {suspicious.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>⚡ SUSPICIOUS ITEMS ({suspicious.length})</Text>
            {suspicious.map((finding) => (
              <FindingCard 
                key={finding.id} 
                finding={finding}
                onIgnore={() => handleIgnoreItem(finding.id)}
              />
            ))}
          </View>
        )}

        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.fixButton} onPress={handleFixAll}>
            <LinearGradient colors={['#ef4444', '#dc2626']} style={styles.fixButtonGradient}>
              <Text style={styles.fixButtonText}>
                FIX ALL ISSUES ({allIssues.length})
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.laterButton} onPress={() => router.replace('/(tabs)')}>
            <Text style={styles.laterButtonText}>Remind Me Later</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

interface FindingCardProps {
  finding: Finding;
  onIgnore: () => void;
}

function FindingCard({ finding, onIgnore }: FindingCardProps) {
  const getSeverityColor = (level: Finding['threatLevel']) => {
    switch (level) {
      case 'threat':
        return '#ef4444';
      case 'suspicious':
        return '#f59e0b';
      default:
        return '#64748b';
    }
  };

  const getSeverityLabel = (level: Finding['threatLevel']) => {
    switch (level) {
      case 'threat':
        return 'HIGH RISK';
      case 'suspicious':
        return 'MEDIUM';
      default:
        return 'LOW';
    }
  };

  return (
    <View style={styles.findingCard}>
      <View style={styles.issueBox}>
      <View style={styles.findingHeader}>
        <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(finding.threatLevel) }]}>
          <Text style={styles.severityText}>{getSeverityLabel(finding.threatLevel)}</Text>
        </View>
        <Text style={styles.categoryText}>{finding.category}</Text>
      </View>
      
      <Text style={styles.findingName}>{finding.name}</Text>
      
      {finding.threatName && (
        <Text style={styles.threatName}>Threat: {finding.threatName}</Text>
      )}
      
      <Text style={styles.findingPath} numberOfLines={1} ellipsizeMode="middle">
        {finding.path}
      </Text>
      
      {finding.size != null && finding.size > 0 && (
        <Text style={styles.findingSize}>
          Size: {formatBytes(finding.size)}
        </Text>
      )}
      </View>
      <View style={styles.ignoreButtonView}>
      <TouchableOpacity style={styles.ignoreButton} onPress={onIgnore}>
        <Text style={styles.ignoreButtonText}>Ignore</Text>
      </TouchableOpacity>
      </View>
    </View>
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', paddingBottom: 20 },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  loadingText: { color: '#94a3b8', fontSize: 16, marginTop: 12 },
  cleanContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  cleanIcon: { width: 140, height: 140, borderRadius: 70, marginBottom: 32, overflow: 'hidden' },
  cleanIconGradient: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  cleanIconText: { fontSize: 80 },
  cleanTitle: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 12, textAlign: 'center' },
  cleanSubtitle: { fontSize: 16, color: '#94a3b8', marginBottom: 40, textAlign: 'center' },
  doneButton: { width: '100%', borderRadius: 12, overflow: 'hidden', marginBottom: 16, shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  doneButtonGradient: { paddingVertical: 18, alignItems: 'center' },
  doneButtonText: { fontSize: 16, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  reviewButton: { paddingVertical: 12 },
  reviewButtonText: { fontSize: 14, color: '#3b82f6', textDecorationLine: 'underline' },
  content: { paddingBottom: 40  },
  header: { alignItems: 'center', paddingVertical: 20, paddingHorizontal: 20, paddingTop: 20 },
  threatBadge: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  threatCount: { fontSize: 32, fontWeight: '800', color: '#fff' },
  threatLabel: { fontSize: 10, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 8 },
  headerSubtitle: { fontSize: 15, color: '#94a3b8', textAlign: 'center' },
  actionsTop: { paddingHorizontal: 20, marginBottom: 20 },
  ignoreAllButton: { backgroundColor: 'rgba(30, 41, 59, 0.8)', paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  ignoreAllText: { fontSize: 14, fontWeight: '700', color: '#94a3b8' },
  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: '#94a3b8', letterSpacing: 1.5, marginBottom: 16 },
  findingCard: { flexDirection: 'row',alignItems: 'flex-start',backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  findingHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  severityBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginRight: 12 },
  severityText: { fontSize: 10, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  categoryText: { fontSize: 12, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: '700' },
  findingName: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 6 },
  threatName: { fontSize: 13, color: '#f59e0b', marginBottom: 6, fontWeight: '600' },
  findingPath: { fontSize: 11, color: '#64748b', fontFamily: 'monospace', marginBottom: 6 },
  findingSize: { fontSize: 11, color: '#64748b', marginBottom: 12 },
  ignoreButton: { backgroundColor: '#1e293b', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: '#475569', alignSelf: 'flex-end' },
  ignoreButtonText: { fontSize: 12, fontWeight: '700', color: '#94a3b8' },
  bottomActions: { paddingHorizontal: 20, paddingTop: 0 },
  fixButton: { borderRadius: 12, overflow: 'hidden', marginBottom: 16, shadowColor: '#ef4444', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  fixButtonGradient: { paddingVertical: 18, alignItems: 'center' },
  fixButtonText: { fontSize: 16, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  laterButton: { paddingVertical: 12, alignItems: 'center' },
  laterButtonText: { fontSize: 14, color: '#64748b' },
  ignoreButtonView:{},
  issueBox:{flex: 1}
});