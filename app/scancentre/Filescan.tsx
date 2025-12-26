// app/scancentre/FileScan.tsx - BOLD SECURITY THEME
import { getThreatColor } from "@/app/scancentre/Finding";
import { ProgressBar } from "@/components/scancentre/ProgressBar";
import { useScan } from "@/hooks/scancentre/useScan";
import Constants from "expo-constants";
import { cacheDirectory, documentDirectory } from "expo-file-system/legacy";
import { LinearGradient } from 'expo-linear-gradient';
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  AppState,
  Linking,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

interface FolderItem {
  path: string;
  name: string;
  selected: boolean;
}

export default function FileScanScreen() {
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [scanStarted, setScanStarted] = useState(false);
  const [isDevClient, setIsDevClient] = useState(false);

  const {
    isScanning,
    progress,
    scanned,
    total,
    currentPath,
    elapsedMs,
    etaMs,
    findings,
    startScan,
    cancelScan,
  } = useScan();

  useEffect(() => {
    loadFolders();
  }, []);

  const loadFolders = () => {
   const devClient = String(Constants.executionEnvironment) !== "expo";
   setIsDevClient(devClient);
    const list: FolderItem[] = [];

    if (devClient) {
      list.push({ path: "/", name: "Root (requires permission)", selected: true });
      if (documentDirectory)
        list.push({ path: documentDirectory, name: "Documents", selected: true });
      if (cacheDirectory) list.push({ path: cacheDirectory, name: "Cache", selected: false });
    } else {
      if (documentDirectory)
        list.push({ path: documentDirectory, name: "Documents", selected: true });
      if (cacheDirectory) list.push({ path: cacheDirectory, name: "Cache", selected: false });
    }

    setFolders(list);
  };

  const toggleFolder = (index: number) => {
    if (isScanning) return;
    const updated = [...folders];
    updated[index].selected = !updated[index].selected;
    setFolders(updated);
  };

  const requestAndroidPermissions = async (): Promise<boolean> => {
    if (Platform.OS !== "android") return true;

    const sdkVersion = Platform.Version as number;

    if (sdkVersion >= 30) {
      const MANAGE_ALL_PERMISSION =
        (PermissionsAndroid.PERMISSIONS as any).MANAGE_EXTERNAL_STORAGE ||
        "android.permission.MANAGE_EXTERNAL_STORAGE";

      const hasManageAll = await PermissionsAndroid.check(MANAGE_ALL_PERMISSION);

      if (!hasManageAll) {
        return new Promise((resolve) => {
          Alert.alert(
            "Permission Required",
            "Please allow 'All files access' to scan your files.",
            [
              {
                text: "Open Settings",
                onPress: async () => {
                  try {
                    const IntentLauncher = require("expo-intent-launcher");
                    await IntentLauncher.startActivityAsync(
                      IntentLauncher.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION
                    );
                  } catch (err) {
                    console.warn("expo-intent-launcher not available", err);
                    Linking.openSettings();
                  }

         const subscription = AppState.addEventListener('change', async (nextAppState) => {
           if (nextAppState === 'active') {
             subscription.remove();
             const grantedNow = await PermissionsAndroid.check(MANAGE_ALL_PERMISSION);
             resolve(grantedNow);
           }
         });
                },
              },
              { text: "Cancel", onPress: () => resolve(false), style: "cancel" },
            ]
          );
        });
      }
    }

    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    ]);

    return (
      granted["android.permission.READ_EXTERNAL_STORAGE"] === "granted" &&
      granted["android.permission.WRITE_EXTERNAL_STORAGE"] === "granted"
    );
  };

  const handleStartScan = async () => {
    const selected = folders.filter((f) => f.selected).map((f) => f.path);
    if (selected.length === 0) {
      Alert.alert("No Folders Selected", "Select at least one folder.");
      return;
    }

    if (isDevClient && Platform.OS === "android") {
      const hasPermission = await requestAndroidPermissions();
      if (!hasPermission) {
        Alert.alert("Permission Denied", "Cannot scan without storage permissions.");
        return;
      }
    }

    setScanStarted(true);

    if (isDevClient) {
      try {
        const RNFS = require("react-native-fs");
        startScan({ type: "file", targetPaths: selected, fs: RNFS } as any);
      } catch (err) {
        console.warn("react-native-fs not available", err);
        Alert.alert("Error", "react-native-fs not available. Scan cannot proceed.");
      }
    } else {
      startScan({ type: "file", targetPaths: selected });
    }
  };

  const handleBack = () => {
    if (isScanning) {
      Alert.alert("Cancel Scan?", "Are you sure you want to stop scanning?", [
        { text: "Continue", style: "cancel" },
        {
          text: "Stop",
          style: "destructive",
          onPress: () => {
            cancelScan();
            router.back();
          },
        },
      ]);
    } else {
      router.back();
    }
  };

  const threatCount = findings.filter((f) => f.threatLevel === "threat").length;
  const suspiciousCount = findings.filter((f) => f.threatLevel === "suspicious").length;
  const scanComplete = scanStarted && !isScanning && progress === 100;

  return (
    <SafeAreaProvider>
              <SafeAreaView style={styles.container}> 
    <View style={styles.innerContainer}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {!scanStarted ? (
          <>
            <View style={styles.header}>
              <View style={styles.iconContainer}>
                <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.iconGradient}>
                  <Text style={styles.icon}>📁</Text>
                </LinearGradient>
              </View>
              <Text style={styles.title}>Select Folders to Scan</Text>
              <Text style={styles.subtitle}>Choose folders you want to scan</Text>
            </View>

            <View style={styles.folderList}>
              {folders.map((folder, index) => (
                <TouchableOpacity
                  key={`${folder.path}-${index}`}
                  style={styles.folderCard}
                  onPress={() => toggleFolder(index)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.checkbox, folder.selected && styles.checkboxChecked]}>
                    {folder.selected && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <View style={styles.folderInfo}>
                    <Text style={styles.folderName}>📁 {folder.name}</Text>
                    <Text style={styles.folderPath} numberOfLines={1}>
                      {folder.path}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.infoCard}>
              <LinearGradient colors={['rgba(59, 130, 246, 0.2)', 'rgba(37, 99, 235, 0.1)']} style={styles.infoGradient}>
                <Text style={styles.infoIcon}>ℹ️</Text>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>NOTE</Text>
                  <Text style={styles.infoText}>
                    {isDevClient
                      ? "Full device scanning enabled using dev-client build."
                      : "In Expo Go, scanning is simulated. For real scanning, use dev-client build with native file permissions."}
                  </Text>
                </View>
              </LinearGradient>
            </View>
          </>
        ) : (
          <>
            <View style={styles.header}>
              <View style={styles.iconContainer}>
                <LinearGradient 
                  colors={scanComplete 
                    ? (threatCount > 0 ? ['#ef4444', '#dc2626'] : ['#10b981', '#059669'])
                    : ['#3b82f6', '#2563eb']
                  } 
                  style={styles.iconGradient}
                >
                  <Text style={styles.icon}>
                    {scanComplete ? (threatCount > 0 ? "⚠️" : "✅") : "📁"}
                  </Text>
                </LinearGradient>
              </View>
              <Text style={styles.title}>{scanComplete ? "Scan Complete" : "Scanning Files"}</Text>
            </View>

            {isScanning && (
              <View style={styles.progressCard}>
                <ProgressBar
                  progress={progress}
                  scanned={scanned}
                  total={total}
                  currentPath={currentPath}
                  elapsedMs={elapsedMs}
                  etaMs={etaMs}
                />
              </View>
            )}

            {scanComplete && (
              <>
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <View style={styles.summaryItem}>
                      <LinearGradient colors={['rgba(59, 130, 246, 0.2)', 'rgba(37, 99, 235, 0.1)']} style={styles.summaryItemGradient}>
                        <Text style={styles.summaryValue}>{scanned}</Text>
                        <Text style={styles.summaryLabel}>Scanned</Text>
                      </LinearGradient>
                    </View>
                    <View style={styles.summaryItem}>
                      <LinearGradient colors={['rgba(239, 68, 68, 0.2)', 'rgba(220, 38, 38, 0.1)']} style={styles.summaryItemGradient}>
                        <Text style={[styles.summaryValue, { color: "#ef4444" }]}>{threatCount}</Text>
                        <Text style={styles.summaryLabel}>Threats</Text>
                      </LinearGradient>
                    </View>
                    <View style={styles.summaryItem}>
                      <LinearGradient colors={['rgba(245, 158, 11, 0.2)', 'rgba(217, 119, 6, 0.1)']} style={styles.summaryItemGradient}>
                        <Text style={[styles.summaryValue, { color: "#f59e0b" }]}>{suspiciousCount}</Text>
                        <Text style={styles.summaryLabel}>Suspicious</Text>
                      </LinearGradient>
                    </View>
                  </View>
                </View>

                {findings.length > 0 && (
                  <View style={styles.findingsSection}>
                    <Text style={styles.findingsTitle}>ISSUES FOUND</Text>
                    {findings.map((finding, index) => (
                      <View key={`${finding.id ?? "noid"}-${index}`} style={styles.findingCard}>
                        <View
                          style={[
                            styles.findingIndicator,
                            { backgroundColor: getThreatColor(finding.threatLevel) },
                          ]}
                        />
                        <View style={styles.findingContent}>
                          <Text style={styles.findingName}>{finding.name ?? "Unknown File"}</Text>
                          <Text style={styles.findingReason}>
                            {finding.reason ?? "Suspicious behavior detected"}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>

      <View style={styles.controls}>
        {!scanStarted ? (
          <TouchableOpacity style={styles.startButton} onPress={handleStartScan}>
            <LinearGradient colors={['#10b981', '#059669']} style={styles.buttonGradient}>
              <Text style={styles.startButtonText}>START SCAN</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : scanComplete ? (
          <TouchableOpacity style={styles.doneButton} onPress={handleBack}>
            <LinearGradient colors={['#10b981', '#059669']} style={styles.buttonGradient}>
              <Text style={styles.doneButtonText}>DONE</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleBack}
          >
            <Text style={styles.cancelButtonText}>CANCEL</Text>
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
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  content: { flex: 1 },
  header: { alignItems: 'center' },
  iconContainer: { width: 120, height: 120, borderRadius: 60, marginBottom: 12, overflow: 'hidden', shadowColor: '#3b82f6', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 10 },
  iconGradient: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  icon: { fontSize: 60 },
  title: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center' },
  folderList: { paddingHorizontal: 20, marginBottom: 20 },
  folderCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(30, 41, 59, 0.8)', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  checkbox: { width: 24, height: 24, borderWidth: 2, borderColor: '#10b981', borderRadius: 6, marginRight: 16, justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: '#10b981' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '800' },
  folderInfo: { flex: 1 },
  folderName: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 4 },
  folderPath: { fontSize: 12, color: '#64748b' },
  infoCard: { marginHorizontal: 20, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(59, 130, 246, 0.3)', marginBottom: 20 },
  infoGradient: { flexDirection: 'row', padding: 16 },
  infoIcon: { fontSize: 24, marginRight: 12 },
  infoContent: { flex: 1 },
  infoTitle: { fontSize: 14, fontWeight: '800', color: '#3b82f6', marginBottom: 4, letterSpacing: 1 },
  infoText: { fontSize: 14, color: '#cbd5e1', lineHeight: 20 },
  progressCard: { margin: 20, padding: 20, borderRadius: 16, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  summaryCard: { margin: 20, padding: 20, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryItem: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  summaryItemGradient: { alignItems: 'center', paddingVertical: 20 },
  summaryValue: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 4 },
  summaryLabel: { fontSize: 12, color: '#94a3b8', fontWeight: '600' },
  findingsSection: { paddingHorizontal: 20, paddingBottom: 20 },
  findingsTitle: { fontSize: 14, fontWeight: '800', color: '#64748b', marginBottom: 16, letterSpacing: 1.5 },
  findingCard: { flexDirection: 'row', backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  findingIndicator: { width: 4 },
  findingContent: { flex: 1, padding: 16 },
  findingName: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 4 },
  findingReason: { fontSize: 14, color: '#94a3b8' },
  controls: { paddingHorizontal: 20,paddingVertical:20, backgroundColor: '#1e293b', borderTopWidth: 1, borderTopColor: 'rgba(71, 85, 105, 0.3)' },
  startButton: { borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  buttonGradient: { paddingVertical: 16, alignItems: 'center' },
  startButtonText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  doneButton: { borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  doneButtonText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  cancelButton: { padding: 16, borderRadius: 12, alignItems: 'center', backgroundColor: 'rgba(30, 41, 59, 0.8)', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  cancelButtonText: { color: '#ef4444', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
});