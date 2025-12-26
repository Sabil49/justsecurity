// app/(modals)/auto-scan.tsx - BOLD SECURITY THEME
import { autoScanService, AutoScanSettings, ScanHistory, ScanSchedule } from '@/services/AutoScanService';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function AutoScanScreen() {
  const router = useRouter();
  
  const [selectedSchedule, setSelectedSchedule] = useState<ScanSchedule>('daily');
  const [scanOnBattery, setScanOnBattery] = useState(false);
  const [deepScan, setDeepScan] = useState(false);
  const [notifyOnThreats, setNotifyOnThreats] = useState(true);
  const [isEnabled, setIsEnabled] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [scanHistory, setScanHistory] = useState<ScanHistory[]>([]);

  const [status, setStatus] = useState<{
    lastScan?: string;
    nextScan?: string;
    scansPastWeek: number;
    totalThreatsFound: number;
  } | null>(null);

  useEffect(() => {
  const init = async () => {
    try {
      await autoScanService.initialize();
      await loadData();
    } catch (error) {
      console.error('[AutoScan UI] Init error:', error);
      Alert.alert('Error', 'Failed to initialize auto-scan service');
      
      // Attempt fallback loadData
      try {
        await loadData();
      } catch (loadError) {
        console.error('[AutoScan UI] Fallback loadData also failed:', loadError);
        
      }
      
      setLoading(false);
    }
  };
  init();
 }, []);

 

  const loadData = async () => {
    try {
      setLoading(true);
      
      const saved = await autoScanService.loadSettings();
      if (saved) {
        setSelectedSchedule(saved.schedule);
        setScanOnBattery(saved.scanOnBattery);
        setDeepScan(saved.deepScan);
        setNotifyOnThreats(saved.notifyOnThreats);
        setIsEnabled(saved.enabled);
      }

      const currentStatus = await autoScanService.getStatus();
      setStatus(currentStatus);

      const history = await autoScanService.getScanHistory();
      setScanHistory(history.slice(0, 5));
    } catch (error) {
      console.error('[AutoScan UI] Load error:', error);
      Alert.alert('Error', 'Failed to load auto-scan settings');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleToggleAutoScan = async () => {
    try {
      if (isEnabled) {
        const success = await autoScanService.disableAutoScan();
        if (success) {
          setIsEnabled(false);
          Alert.alert('Auto-Scan Disabled', 'Automatic scanning has been turned off');
        } else {
          Alert.alert('Error', 'Failed to disable auto-scan');
        }
      } else {
        const settings: Omit<AutoScanSettings, 'enabled'> = {
          schedule: selectedSchedule,
          scanOnBattery,
          deepScan,
          notifyOnThreats,
        };
        
        const success = await autoScanService.enableAutoScan(settings);
        if (success) {
          setIsEnabled(true);
         await loadData(); // Refresh first to get updated nextScan
         const updatedStatus = await autoScanService.getStatus();
          Alert.alert(
            'Auto-Scan Enabled',
            `Your device will be scanned ${selectedSchedule}. Next scan: ${updatedStatus?.nextScan ? formatNextScan(updatedStatus.nextScan) : 'soon'}`
          );
        } else {
          Alert.alert('Error', 'Failed to enable auto-scan');
        }
      }
    } catch (error) {
      console.error('[AutoScan UI] Toggle error:', error);
      Alert.alert('Error', 'An error occurred. Please try again.');
    }
  };

  const handleRunManualScan = async () => {
    Alert.alert(
      'Run Manual Scan?',
      'This will perform a scan now using your current settings',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Scan Now',
          onPress: async () => {
            try {
              Alert.alert('Scan Started', 'Running scan in background...');
              const results = await autoScanService.triggerManualScan(deepScan);
              const threats = results.filter(r => r.isThreat).length;
              
              Alert.alert(
                'Scan Complete',
                `Scanned ${results.length} files\nThreats found: ${threats}`,
                [{ text: 'OK', onPress: () => loadData() }]
              );
            } catch {
              Alert.alert('Scan Failed', 'Please try again');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
    <View style={styles.innerContainer}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <View style={styles.backButtonCircle}>
            <Text style={styles.backArrow}>←</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Auto Scanner</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />
        }
      >
        {isEnabled && status && (
          <View style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <Text style={styles.statusTitle}>Protection Status</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusBadgeText}>ACTIVE</Text>
              </View>
            </View>
            
            <View style={styles.statusGrid}>
              <StatusItem label="Last Scan" value={status.lastScan ? formatDate(status.lastScan) : 'Never'} />
              <StatusItem label="Next Scan" value={status.nextScan ? formatNextScan(status.nextScan) : 'N/A'} />
              <StatusItem label="Scans (7d)" value={status.scansPastWeek.toString()} />
              <StatusItem label="Threats" value={status.totalThreatsFound.toString()} highlight={status.totalThreatsFound > 0} />
            </View>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.masterToggleContainer}>
            <View style={{ flex: 1 }}>
              <Text style={styles.masterToggleTitle}>
                {isEnabled ? 'Auto-Scan Enabled' : 'Enable Auto-Scan'}
              </Text>
              <Text style={styles.masterToggleDesc}>
                {isEnabled ? `Scanning ${selectedSchedule} at 2:00 AM` : 'Turn on automatic scheduled scans'}
              </Text>
            </View>
            <Switch
              value={isEnabled}
              onValueChange={handleToggleAutoScan}
              trackColor={{ false: '#475569', true: '#059669' }}
              thumbColor={isEnabled ? '#10b981' : '#94a3b8'}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SCAN SCHEDULE</Text>
          <Text style={styles.description}>
            Choose how often to scan your device automatically
          </Text>
          <View style={styles.scheduleOptions}>
            <ScheduleOption label="Daily" time="Every day at 2:00 AM" selected={selectedSchedule === 'daily'} onPress={() => setSelectedSchedule('daily')} disabled={isEnabled} />
            <ScheduleOption label="Weekly" time="Every Sunday at 2:00 AM" selected={selectedSchedule === 'weekly'} onPress={() => setSelectedSchedule('weekly')} disabled={isEnabled} />
            <ScheduleOption label="Monthly" time="1st of each month at 2:00 AM" selected={selectedSchedule === 'monthly'} onPress={() => setSelectedSchedule('monthly')} disabled={isEnabled} />
          </View>
          {isEnabled && <Text style={styles.warningText}>Disable auto-scan to change schedule</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SCAN SETTINGS</Text>
          <ToggleSetting label="Scan on battery power" description="Allow scans when not charging (requires >30% battery)" value={scanOnBattery} onChange={setScanOnBattery} disabled={isEnabled} />
          <ToggleSetting label="Deep scan enabled" description="Thorough scan (takes longer but more comprehensive)" value={deepScan} onChange={setDeepScan} disabled={isEnabled} />
          <ToggleSetting label="Notify on threats" description="Get notifications when threats are detected" value={notifyOnThreats} onChange={setNotifyOnThreats} disabled={isEnabled} />
          {isEnabled && <Text style={styles.warningText}>Disable auto-scan to change settings</Text>}
        </View>

        {scanHistory.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>RECENT SCANS</Text>
            <View style={styles.historyList}>
              {scanHistory.map((scan) => <HistoryItem key={scan.id} scan={scan} />)}
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.scanButton} onPress={handleRunManualScan} activeOpacity={0.85}>
          <LinearGradient colors={['#10b981', '#059669']} style={styles.scanButtonGradient}>
            <Text style={styles.scanButtonText}>Run Scan Now</Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Automatic scans run in the background and won&apos;t interrupt your device usage. You&apos;ll receive notifications when scans complete.
          </Text>
        </View>
      </ScrollView>
    </View>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

interface StatusItemProps {
  label: string;
  value: string;
  highlight?: boolean;
}

function StatusItem({ label, value, highlight }: StatusItemProps) {
  return (
    <View style={styles.statusItem}>
      <Text style={styles.statusItemLabel}>{label}</Text>
      <Text style={[styles.statusItemValue, highlight && styles.statusItemValueHighlight]}>{value}</Text>
    </View>
  );
}

interface ScheduleOptionProps {
  label: string;
  time: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}

function ScheduleOption({ label, time, selected, onPress, disabled }: ScheduleOptionProps) {
  return (
    <TouchableOpacity
      style={[styles.scheduleOption, selected && styles.scheduleOptionSelected, disabled && styles.scheduleOptionDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.scheduleLabel, disabled && styles.disabledText]}>{label}</Text>
        <Text style={[styles.scheduleTime, disabled && styles.disabledText]}>{time}</Text>
      </View>
      <View style={[styles.radioButton, selected && styles.radioButtonSelected, disabled && styles.radioButtonDisabled]} />
    </TouchableOpacity>
  );
}

interface ToggleSettingProps {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

function ToggleSetting({ label, description, value, onChange, disabled }: ToggleSettingProps) {
  return (
    <View style={styles.toggleItem}>
      <View style={styles.toggleTextContainer}>
        <Text style={[styles.toggleLabel, disabled && styles.disabledText]}>{label}</Text>
        {description && <Text style={[styles.toggleDescription, disabled && styles.disabledText]}>{description}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: '#475569', true: '#059669' }}
        thumbColor={value ? '#10b981' : '#94a3b8'}
      />
    </View>
  );
}

interface HistoryItemProps {
  scan: ScanHistory;
}

function HistoryItem({ scan }: HistoryItemProps) {
  const getTypeIcon = (type: string) => type === 'full' ? '🔍' : '⚡';
  const getTriggerBadge = (trigger: string) => trigger === 'manual' ? '👤' : '🤖';
  
  return (
    <View style={styles.historyItem}>
      <View style={styles.historyItemHeader}>
        <Text style={styles.historyItemIcon}>{getTypeIcon(scan.scanType)} {getTriggerBadge(scan.triggeredBy)}</Text>
        <Text style={styles.historyItemDate}>{formatDate(scan.timestamp)}</Text>
      </View>
      <View style={styles.historyItemStats}>
        <Text style={styles.historyItemStat}>📁 {scan.filesScanned} files</Text>
        <Text style={[styles.historyItemStat, scan.threatsFound > 0 && styles.historyItemThreat]}>
          {scan.threatsFound > 0 ? '⚠️' : '✓'} {scan.threatsFound} threats
        </Text>
        <Text style={styles.historyItemStat}>⏱️ {formatDuration(scan.duration)}</Text>
      </View>
    </View>
  );
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function formatNextScan(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 1) return `In ${diffDays} days`;
  if (diffHours > 1) return `In ${diffHours} hours`;
  if (diffHours === 1) return 'In 1 hour';
  return 'Soon';
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative',paddingTop: 20 },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#64748b', marginTop: 16, fontSize: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom:10},
  backButton: { width: 44, height: 44 , marginLeft: 10 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  content: { paddingHorizontal: 20, paddingVertical: 10 },
  statusCard: { backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: 16, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.3)' },
  statusHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  statusTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  statusBadge: { backgroundColor: '#10b981', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  statusBadgeText: { color: '#000', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  statusItem: { flex: 1, minWidth: '45%' },
  statusItemLabel: { color: '#94a3b8', fontSize: 12, marginBottom: 4, fontWeight: '600' },
  statusItemValue: { color: '#fff', fontSize: 18, fontWeight: '700' },
  statusItemValueHighlight: { color: '#ef4444' },
  masterToggleContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(30, 41, 59, 0.8)', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  masterToggleTitle: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 4 },
  masterToggleDesc: { color: '#94a3b8', fontSize: 13 },
  section: { marginBottom: 32 },
  sectionTitle: { color: '#64748b', fontSize: 13, fontWeight: '800', letterSpacing: 1.5, marginBottom: 16 },
  description: { color: '#94a3b8', fontSize: 14, marginBottom: 16, lineHeight: 20 },
  scheduleOptions: { gap: 12 },
  scheduleOption: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 2, borderColor: 'transparent' },
  scheduleOptionSelected: { borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)' },
  scheduleOptionDisabled: { opacity: 0.5 },
  scheduleLabel: { color: '#fff', fontSize: 15, fontWeight: '700' },
  scheduleTime: { color: '#94a3b8', fontSize: 12, marginTop: 4 },
  radioButton: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#475569' },
  radioButtonSelected: { borderColor: '#10b981', backgroundColor: '#10b981' },
  radioButtonDisabled: { borderColor: '#334155' },
  toggleItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(71, 85, 105, 0.3)' },
  toggleTextContainer: { flex: 1, marginRight: 16 },
  toggleLabel: { color: '#fff', fontSize: 14, fontWeight: '600', marginBottom: 4 },
  toggleDescription: { color: '#94a3b8', fontSize: 12, lineHeight: 18 },
  historyList: { gap: 12 },
  historyItem: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  historyItemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  historyItemIcon: { fontSize: 16 },
  historyItemDate: { color: '#64748b', fontSize: 12, fontWeight: '600' },
  historyItemStats: { flexDirection: 'row', gap: 16 },
  historyItemStat: { color: '#94a3b8', fontSize: 12 },
  historyItemThreat: { color: '#ef4444', fontWeight: '700' },
  scanButton: { borderRadius: 12, overflow: 'hidden', marginBottom: 16, shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  scanButtonGradient: { paddingVertical: 18, alignItems: 'center' },
  scanButtonText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  warningText: { color: '#fbbf24', fontSize: 12, marginTop: 12, fontWeight: '600' },
  infoBox: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  infoText: { color: '#94a3b8', fontSize: 12, lineHeight: 18 },
  disabledText: { color: '#475569' },
});