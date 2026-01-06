// app/(modals)/hack-alerts.tsx - BOLD SECURITY THEME
import {
  BreachCheckResult,
  breachMonitoringService,
  MonitoredEmail,
} from '@/services/BreachMonitoringService';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function HackAlertsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'monitoring' | 'check'>('monitoring');
  
  const [monitoredEmails, setMonitoredEmails] = useState<MonitoredEmail[]>([]);
  const [loadingMonitored, setLoadingMonitored] = useState(true);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  
  const [checkEmail, setCheckEmail] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<BreachCheckResult | null>(null);
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    loadMonitoredEmails();
  }, []);

  const loadMonitoredEmails = async () => {
    try {
      setLoadingMonitored(true);
      const emails = await breachMonitoringService.getMonitoredEmails();
      setMonitoredEmails(emails);
    } catch (error) {
      console.error('Load error:', error);
    } finally {
      setLoadingMonitored(false);
    }
  };

  const handleAddEmail = async () => {
    if (!newEmail.trim()) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    if (!isValidEmail(newEmail)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    try {
      setAdding(true);
      const added = await breachMonitoringService.addEmailToMonitoring(newEmail);
      setMonitoredEmails(prev => [...prev, added]);
      setNewEmail('');      setShowAddModal(false);
      
      if (added.status === 'compromised') {
        Alert.alert(
          'Compromised Account Found',
          `This email was found in ${added.breachCount} data breach(es).`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Email Added', 'We\'ll monitor this email and alert you of any breaches.');
      }
    } catch (error: any) {
      if (error.message === 'Please login to monitor emails') {
        Alert.alert(
          'Login Required',
          'You need to be logged in to monitor emails.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Login', onPress: () => router.push('/login' as any) },
          ]
        );
      } else {
        Alert.alert('Error', error.message || 'Failed to add email');
      }
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveEmail = (emailId: string) => {
    const email = monitoredEmails.find(e => e.id === emailId);
    if (!email) return;
    Alert.alert(
      'Remove Email',
      `Stop monitoring ${email.email}?`,
      [        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await breachMonitoringService.removeEmailMonitoring(emailId);
              setMonitoredEmails(prev => prev.filter(e => e.id !== emailId));
            } catch {
              Alert.alert('Error', 'Failed to remove email');
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleRefreshEmail = async (emailId: string) => {
    try {
      setRefreshingId(emailId);
      const updated = await breachMonitoringService.refreshEmailStatus(emailId);
      if (updated) {
        setMonitoredEmails(prev => prev.map(e => e.id === emailId ? updated : e));
        
        if (updated.status === 'compromised' && updated.breachCount > 0) {
          Alert.alert(
            'Breach Detected',
            `Found in ${updated.breachCount} breach(es)`,
            [{ text: 'OK' }]
          );
        }
      }
    } catch {
      Alert.alert('Error', 'Failed to refresh status');
    } finally {
      setRefreshingId(null);
    }
  };

  const handleCheckNow = async () => {
    if (!checkEmail.trim()) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    if (!isValidEmail(checkEmail)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    try {
      setChecking(true);
      const result = await breachMonitoringService.checkEmailBreach(checkEmail);
      setCheckResult(result);
    } catch {
      Alert.alert('Error', 'Failed to check email. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const canAddMore = async () => {
    return await breachMonitoringService.canAddMoreEmails();
  };

  const handleAddEmailPress = async () => {
    try {
      const canAdd = await canAddMore();
      if (!canAdd) {
        Alert.alert(
          'Upgrade Required',
          'Free plan allows monitoring 1 email. Upgrade to Premium for unlimited monitoring.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Upgrade', onPress: () => router.push('/paywall/premium' as any) },
          ]
        );
        return;
      }
      setShowAddModal(true);
    } catch {
      Alert.alert('Error', 'Unable to check subscription status. Please try again.');
    }
  };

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
      </View>

      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <LinearGradient colors={['#ef4444', '#dc2626']} style={styles.heroIconGradient}>
            <Text style={styles.heroIconText}>🛡️</Text>
          </LinearGradient>
        </View>
        <Text style={styles.heroTitle}>Hack Alerts</Text>
        <Text style={styles.heroSubtitle}>
          Enter your email to see if your passwords have been leaked.
        </Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'monitoring' && styles.tabActive]}
          onPress={() => setActiveTab('monitoring')}
        >
          <Text style={[styles.tabText, activeTab === 'monitoring' && styles.tabTextActive]}>
            Monitoring
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'check' && styles.tabActive]}
          onPress={() => setActiveTab('check')}
        >
          <Text style={[styles.tabText, activeTab === 'check' && styles.tabTextActive]}>
            Check now
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {activeTab === 'monitoring' && (
          <View>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>MONITORING FOR:</Text>
            </View>

            {loadingMonitored ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#10b981" />
              </View>
            ) : monitoredEmails.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateIcon}>📧</Text>
                <Text style={styles.emptyStateText}>No emails being monitored</Text>
                <Text style={styles.emptyStateSubtext}>
                  Add an email to get alerts when your data is compromised
                </Text>
              </View>
            ) : (
              <View style={styles.emailList}>
                {monitoredEmails.map((email) => (
                  <View key={email.id} style={styles.emailCard}>
                    <View style={styles.emailCardHeader}>
                      <View style={[styles.emailIcon, email.status === 'safe' ? styles.emailIconSafe : styles.emailIconDanger]}>
                        <Text style={styles.emailIconText}>
                          {email.status === 'safe' ? '🛡️' : '⚠️'}
                        </Text>
                      </View>
                      <View style={styles.emailInfo}>
                        <Text style={styles.emailAddress}>{email.email}</Text>
                        <Text style={[styles.emailStatus, email.status === 'safe' ? styles.statusSafe : styles.statusDanger]}>
                          {email.status === 'safe' 
                            ? 'No compromised accounts' 
                            : `${email.breachCount} breach(es) found`}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={() => handleRemoveEmail(email.id)} style={styles.deleteButton}>
                        <Text style={styles.deleteButtonText}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                    
                    <View style={styles.emailCardFooter}>
                      <Text style={styles.lastChecked}>
                        Last checked: {formatDate(email.lastChecked)}
                      </Text>
                      <TouchableOpacity onPress={() => handleRefreshEmail(email.id)} disabled={refreshingId === email.id} style={styles.refreshButton}>
                        {refreshingId === email.id ? (
                          <ActivityIndicator size="small" color="#10b981" />
                        ) : (
                          <Text style={styles.refreshButtonText}>↻ Refresh</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            <TouchableOpacity style={styles.addButton} onPress={handleAddEmailPress}>
              <LinearGradient colors={['#f59e0b', '#d97706']} style={styles.addButtonGradient}>
                <Text style={styles.addButtonText}>ADD EMAIL</Text>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.freeNote}>
              Free plan: Monitor 1 email • Premium: Unlimited emails
            </Text>
          </View>
        )}

        {activeTab === 'check' && (
          <View>
            <View style={styles.checkSection}>
              <TextInput
                style={styles.checkInput}
                placeholder="Enter email address"
                placeholderTextColor="#64748b"
                value={checkEmail}
                onChangeText={setCheckEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!checking}
              />

              <TouchableOpacity style={[styles.checkButton, checking && styles.checkButtonDisabled]} onPress={handleCheckNow} disabled={checking} activeOpacity={0.85}>
                <LinearGradient colors={['#10b981', '#059669']} style={styles.checkButtonGradient}>
                  {checking ? (
                    <View style={styles.checkingContainer}>
                      <ActivityIndicator color="#fff" size="small" />
                      <Text style={styles.checkButtonText}>Checking...</Text>
                    </View>
                  ) : (
                    <Text style={styles.checkButtonText}>CHECK NOW</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {checkResult && !checking && (
              <View style={styles.resultCard}>
                {checkResult.isBreached ? (
                  <>
                    <View style={styles.resultDangerBanner}>
                      <Text style={styles.resultIcon}>⚠️</Text>
                      <View style={styles.resultTextContainer}>
                        <Text style={styles.resultTitle}>Compromised Account</Text>
                        <Text style={styles.resultSubtitle}>
                          Found in {checkResult.totalBreaches} data breach(es)
                        </Text>
                      </View>
                    </View>
                    
                    <View style={styles.resultContent}>
                      <Text style={styles.resultDescription}>
                        Your email and associated passwords were found in known data breaches. 
                        We recommend changing your passwords immediately.
                      </Text>
                      
                      {checkResult.breaches.slice(0, 3).map((breach, idx) => (
                        <View key={idx} style={styles.breachItem}>
                          <Text style={styles.breachName}>• {breach.title}</Text>
                          <Text style={styles.breachDate}>
                            {new Date(breach.breachDate).toLocaleDateString()}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.resultSafeBanner}>
                      <View style={styles.safeIconContainer}>
                        <LinearGradient colors={['#10b981', '#059669']} style={styles.safeIconGradient}>
                          <Text style={styles.safeIcon}>✓</Text>
                        </LinearGradient>
                      </View>
                    </View>
                    
                    <View style={styles.resultContent}>
                      <Text style={styles.resultSafeTitle}>All Clear!</Text>
                      <Text style={styles.resultSafeText}>
                        Your email hasn&apos;t been found in any known password leaks. 
                        We&apos;ll alert you if your passwords are ever exposed.
                      </Text>
                    </View>
                  </>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <Modal visible={showAddModal} transparent animationType="slide" onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Email</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Enter email address"
              placeholderTextColor="#64748b"
              value={newEmail}
              onChangeText={setNewEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoFocus
            />

            <TouchableOpacity style={[styles.modalButton, adding && styles.modalButtonDisabled]} onPress={handleAddEmail} disabled={adding}>
              <LinearGradient colors={['#10b981', '#059669']} style={styles.modalButtonGradient}>
                {adding ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalButtonText}>ADD EMAIL</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
          </SafeAreaView>
    </SafeAreaProvider>
    );
}

const formatDate = (date: Date): string => {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20 },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' },
  backButton: { width: 44, height: 44 , marginLeft: 10 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  hero: { alignItems: 'center', paddingVertical: 0 },
  heroIcon: { width: 60, height: 60, borderRadius: 60, marginBottom: 15, overflow: 'hidden' },
  heroIconGradient: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  heroIconText: { fontSize: 30 },
  heroTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 8 },
  heroSubtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center', paddingHorizontal: 40, lineHeight: 20 },
  tabs: { flexDirection: 'row', backgroundColor: 'rgba(30, 41, 59, 0.8)', borderBottomWidth: 1, borderBottomColor: 'rgba(71, 85, 105, 0.3)' },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: '#10b981' },
  tabText: { fontSize: 15, fontWeight: '700', color: '#64748b' },
  tabTextActive: { color: '#10b981' },
  content: { flex: 1 },
  contentContainer: { padding: 16 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: '#64748b', letterSpacing: 1.5 },
  loadingContainer: { paddingVertical: 60, alignItems: 'center' },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyStateIcon: { fontSize: 64, marginBottom: 16 },
  emptyStateText: { fontSize: 18, fontWeight: '700', color: '#fff', marginBottom: 8 },
  emptyStateSubtext: { fontSize: 14, color: '#64748b', textAlign: 'center', paddingHorizontal: 40, lineHeight: 20 },
  emailList: { gap: 12 },
  emailCard: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  emailCardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  emailIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  emailIconSafe: { backgroundColor: 'rgba(16, 185, 129, 0.2)' },
  emailIconDanger: { backgroundColor: 'rgba(239, 68, 68, 0.2)' },
  emailIconText: { fontSize: 24 },
  emailInfo: { flex: 1 },
  emailAddress: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  emailStatus: { fontSize: 13, fontWeight: '600' },
  statusSafe: { color: '#10b981' },
  statusDanger: { color: '#ef4444' },
  deleteButton: { padding: 8 },
  deleteButtonText: { fontSize: 20 },
  emailCardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(71, 85, 105, 0.3)' },
  lastChecked: { fontSize: 12, color: '#64748b' },
  refreshButton: { paddingHorizontal: 12, paddingVertical: 6 },
  refreshButtonText: { fontSize: 13, fontWeight: '700', color: '#10b981' },
  addButton: { borderRadius: 12, overflow: 'hidden', marginTop: 24, marginBottom: 12, shadowColor: '#f59e0b', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  addButtonGradient: { paddingVertical: 16, alignItems: 'center' },
  addButtonText: { fontSize: 15, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  freeNote: { fontSize: 12, color: '#64748b', textAlign: 'center', marginTop: 8 },
  checkSection: { gap: 16 },
  checkInput: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)', paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: '#fff' },
  checkButton: { borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  checkButtonGradient: { paddingVertical: 16, alignItems: 'center' },
  checkButtonDisabled: { opacity: 0.6 },
  checkingContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkButtonText: { fontSize: 15, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
  resultCard: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, marginTop: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  resultDangerBanner: { backgroundColor: 'rgba(239, 68, 68, 0.2)', padding: 20, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(239, 68, 68, 0.3)' },
  resultSafeBanner: { backgroundColor: 'rgba(16, 185, 129, 0.2)', padding: 32, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(16, 185, 129, 0.3)' },
  safeIconContainer: { width: 80, height: 80, borderRadius: 40, overflow: 'hidden' },
  safeIconGradient: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  safeIcon: { fontSize: 48, color: '#fff', fontWeight: '800' },
  resultIcon: { fontSize: 32, marginRight: 16 },
  resultTextContainer: { flex: 1 },
  resultTitle: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 4 },
  resultSubtitle: { fontSize: 14, color: '#ef4444', fontWeight: '600' },
  resultContent: { padding: 20 },
  resultDescription: { fontSize: 14, color: '#94a3b8', lineHeight: 20, marginBottom: 16 },
  breachItem: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(71, 85, 105, 0.3)' },
  breachName: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 4 },
  breachDate: { fontSize: 12, color: '#64748b' },
  resultSafeTitle: { fontSize: 20, fontWeight: '800', color: '#fff', textAlign: 'center', marginBottom: 12 },
  resultSafeText: { fontSize: 14, color: '#94a3b8', lineHeight: 20, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.8)', justifyContent: 'center' },
  modalContent: { backgroundColor: '#1e293b', borderRadius: 20, padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  modalClose: { fontSize: 24, color: '#64748b', fontWeight: '700' },
  modalInput: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)', paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: '#fff', marginBottom: 16 },
  modalButton: { borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  modalButtonGradient: { paddingVertical: 16, alignItems: 'center' },
  modalButtonDisabled: { opacity: 0.6 },
  modalButtonText: { fontSize: 15, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
})