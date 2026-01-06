// app/webshield/settings.tsx - COMPLETE FIXED VERSION
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const SETTINGS_KEY = '@webshield_settings';

const DEFAULT_SETTINGS = {
  enabled: true,
  scanOnNavigation: true,
  blockMalicious: true,
  warnSuspicious: true,
  scanHttpOnly: true,
};

export default function SettingsScreen() {
  const router = useRouter();
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const updateSetting = (key: string, value: boolean) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const settingsOptions = [
    {
      key: 'enabled',
      icon: '🛡️',
      title: 'Web Shield Protection',
      description: 'Master switch for all web protection features',
      value: settings.enabled,
      color: '#10b981',
    },
    {
      key: 'scanOnNavigation',
      icon: '⚡',
      title: 'Real-time Scanning',
      description: 'Scan websites as you browse in real-time',
      value: settings.scanOnNavigation,
      color: '#3b82f6',
    },
    {
      key: 'blockMalicious',
      icon: '🚫',
      title: 'Block Dangerous Sites',
      description: 'Automatically block confirmed malicious websites',
      value: settings.blockMalicious,
      color: '#dc2626',
    },
    {
      key: 'warnSuspicious',
      icon: '⚠️',
      title: 'Warn on Suspicious Sites',
      description: 'Show warnings for potentially unsafe websites',
      value: settings.warnSuspicious,
      color: '#f59e0b',
    },
    {
      key: 'scanHttpOnly',
      icon: '🔓',
      title: 'Check Insecure Connections',
      description: 'Warn about non-HTTPS websites',
      value: settings.scanHttpOnly,
      color: '#8b5cf6',
    },
  ];

  const resetSettings = () => {
    Alert.alert(
      'Reset Settings',
      'Are you sure you want to restore default settings?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setSettings(DEFAULT_SETTINGS);
            Alert.alert('Success', 'Settings have been reset to defaults');
          },
        },
      ]
    );
  };

   

   useEffect(() => {
     AsyncStorage.getItem(SETTINGS_KEY)
       .then((value) => {
         if (value) {
           try {
             setSettings(JSON.parse(value));
           } catch (error) {
             console.error('Failed to parse settings:', error);
           }
         }
        setIsInitialLoad(false);
       })
       .catch((error) => {
         console.error('Failed to load settings:', error);
        setIsInitialLoad(false);
       });
   }, []);

   useEffect(() => {
    if (isInitialLoad) return;
    
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
      .catch((error) => {
        console.error('Failed to save settings:', error);
      });
   }, [settings]);

  const viewLogs = () => {
    Alert.alert('Coming Soon', 'Activity logs feature will be available in a future update.');
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.innerContainer}>
          <LinearGradient
            colors={['#1e293b', '#0f172a']}
            style={styles.backgroundGradient}
          />

          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <View style={styles.backButtonCircle}>
                <Text style={styles.backArrow}>←</Text>
              </View>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Shield Settings</Text>
            <View style={styles.headerSpacer} />
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.settingsList}>
              {settingsOptions.map((option, index) => (
                <View key={option.key}>
                  <View style={styles.settingCard}>
                    <View style={styles.settingMain}>
                      <View style={[styles.settingIconBox, { backgroundColor: `${option.color}20` }]}>
                        <Text style={styles.settingIcon}>{option.icon}</Text>
                      </View>
                      <View style={styles.settingContent}>
                        <Text style={styles.settingTitle}>{option.title}</Text>
                        <Text style={styles.settingDesc}>{option.description}</Text>
                      </View>
                    </View>
                    <Switch
                      value={option.value}
                      onValueChange={(value) => updateSetting(option.key, value)}
                      disabled={option.key !== 'enabled' && !settings.enabled}
                      trackColor={{ false: 'rgba(71, 85, 105, 0.3)', true: 'rgba(16, 185, 129, 0.3)' }}
                      thumbColor={option.value ? '#10b981' : (option.key !== 'enabled' && !settings.enabled) ? '#334155' : '#475569'}
                      ios_backgroundColor="rgba(71, 85, 105, 0.3)"
                    />
                  </View>
                  {index < settingsOptions.length - 1 && <View style={styles.divider} />}
                </View>
              ))}
            </View>

            <View style={styles.infoCard}>
              <LinearGradient
                colors={['rgba(59, 130, 246, 0.15)', 'rgba(37, 99, 235, 0.1)']}
                style={styles.infoCardGradient}
              >
                <View style={styles.infoHeader}>
                  <Text style={styles.infoIcon}>ℹ️</Text>
                  <Text style={styles.infoTitle}>ABOUT WEB SHIELD</Text>
                </View>
                <Text style={styles.infoText}>
                  Web Shield protects you from phishing attempts, malicious websites, and unsafe connections using advanced heuristics and real-time threat intelligence.
                </Text>
                <View style={styles.infoStats}>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>256K+</Text>
                    <Text style={styles.statLabel}>Threats Blocked</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>99.9%</Text>
                    <Text style={styles.statLabel}>Detection Rate</Text>
                  </View>
                </View>
              </LinearGradient>
            </View>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.actionButton}
                activeOpacity={0.85}
                onPress={resetSettings}
              >
                <View style={styles.actionButtonContent}>
                  <Text style={styles.actionIcon}>🔄</Text>
                  <View style={styles.actionTextBox}>
                    <Text style={styles.actionTitle}>Reset Settings</Text>
                    <Text style={styles.actionDesc}>Restore default configuration</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <View style={styles.actionSpacer} />

              <TouchableOpacity
                style={styles.actionButton}
                activeOpacity={0.85}
                onPress={viewLogs}
              >
                <View style={styles.actionButtonContent}>
                  <Text style={styles.actionIcon}>📋</Text>
                  <View style={styles.actionTextBox}>
                    <Text style={styles.actionTitle}>View Logs</Text>
                    <Text style={styles.actionDesc}>Check protection history</Text>
                  </View>
                </View>
              </TouchableOpacity>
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },

  backgroundGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
 
  backButton: { width: 44, height: 44 },
  backButtonCircle: { width: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },

  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: { width: 44 },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  settingsList: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    marginBottom: 20,
    overflow: 'hidden',
  },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
  },
  settingMain: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  settingIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  settingIcon: {
    fontSize: 24,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 3,
  },
  settingDesc: {
    fontSize: 12,
    color: '#94a3b8',
    lineHeight: 17,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(71, 85, 105, 0.2)',
    marginLeft: 80,
  },
  infoCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },
  infoCardGradient: {
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#3b82f6',
    letterSpacing: 0.5,
  },
  infoText: {
    fontSize: 13,
    color: '#cbd5e1',
    lineHeight: 20,
    marginBottom: 20,
  },
  infoStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
  },
  actions: {
    marginBottom: 20,
  },
  actionSpacer: { height: 12 },
  actionButton: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    overflow: 'hidden',
  },
  actionButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
  },
  actionIcon: {
    fontSize: 28,
    marginRight: 14,
  },
  actionTextBox: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 3,
  },
  actionDesc: {
    fontSize: 12,
    color: '#94a3b8',
  },
  bottomSpacer: { height: 40 },
});