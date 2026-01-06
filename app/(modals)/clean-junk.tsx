// app/(modals)/clean-junk.tsx - BOLD SECURITY THEME
import {
  CleanProgress,
  JunkCategory,
  junkCleanerService,
  ScanProgress
} from "@/services/JunkCleanerService";
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

type ScanStage = "scanning" | "results" | "cleaning" | "complete";

export function CleanJunkScreen() {
  const router = useRouter();

  const [stage, setStage] = useState<ScanStage>("scanning");
  const [progress, setProgress] = useState(0);
  const [scanProgress, setScanProgress] = useState<ScanProgress>({
    currentCategory: "Initializing scan...",
    filesScanned: 0,
    totalFiles: 6,
    percentage: 0,
  });
  const [cleanProgress, setCleanProgress] = useState<CleanProgress>({
    filesDeleted: 0,
    totalFiles: 0,
    bytesFreed: 0,
    percentage: 0,
  });
  const [junkCategories, setJunkCategories] = useState<JunkCategory[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);

  useEffect(() => {
    if (!hasScanned) {
      startJunkScan();
    }
  }, [hasScanned]);

  const startJunkScan = async () => {
    if (Platform.OS !== 'android') {
      Alert.alert(
        'Not Supported',
        'Junk cleaner is only available on Android devices.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
      return;
    }

    setIsScanning(true);
    setStage("scanning");
    setProgress(0);
    setHasScanned(true);

    try {
      const categories = await junkCleanerService.scanForJunk((scanProgress) => {
        setScanProgress(scanProgress);
        setProgress(scanProgress.percentage);
      });

      setJunkCategories(categories);
      setStage("results");

    } catch (error) {
      console.error('[SCAN_ERROR]', error);
      Alert.alert(
        'Scan Failed',
        'Unable to scan for junk files. Please check app permissions and try again.',
        [
          { text: 'Cancel', onPress: () => router.back() },
          { 
            text: 'Retry', 
            onPress: () => {
              setHasScanned(false);
            }
          },
        ]
      );
    } finally {
      setIsScanning(false);
    }
  };

  const hasJunk = () => {
    return junkCategories.some((cat) => cat.size > 0);
  };

  const getSelectedJunkSize = () => {
    const selectedCategories = junkCategories.filter(cat => cat.checked);
    return junkCleanerService.formatTotalSize(selectedCategories);
  };

  const getSelectedJunkMB = () => {
    const selectedCategories = junkCategories.filter(cat => cat.checked);
    const totalBytes = junkCleanerService.getTotalSize(selectedCategories);
    return (totalBytes / (1024 * 1024)).toFixed(1);
  };

  const getSelectedFileCount = () => {
    const selectedCategories = junkCategories.filter(cat => cat.checked);
    return junkCleanerService.getTotalFileCount(selectedCategories);
  };
  const handleCleanJunk = async () => {
    const selectedCategories = junkCategories.filter(cat => cat.checked && cat.size > 0);
    
    if (selectedCategories.length === 0) {
      Alert.alert('No Selection', 'Please select at least one category to clean.');
      return;
    }

    const fileCount = getSelectedFileCount();
    const sizeStr = getSelectedJunkSize();

    Alert.alert(
      'Clean Junk Files',
      `This will permanently delete ${fileCount} files (${sizeStr}).\n\nThis action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clean Now',
          style: 'destructive',
          onPress: async () => {
            setIsCleaning(true);
            setStage("cleaning");
            setProgress(0);

            try {
              const result = await junkCleanerService.cleanJunk(
                junkCategories,
                (cleanProgress) => {
                  setCleanProgress(cleanProgress);
                  setProgress(cleanProgress.percentage);
                }
              );

              console.log(`[CLEAN_SUCCESS] Freed: ${result.bytesFreed} bytes, Deleted: ${result.filesDeleted} files`);

              if (result.errors.length > 0) {
                console.warn('[CLEAN_WARNINGS]', result.errors);
                Alert.alert(
                  'Partial Success',
                  `Cleaned ${result.filesDeleted} files, but ${result.errors.length} files could not be deleted.`,
                  [{ text: 'OK' }]
                );
              }

              setJunkCategories((prev) =>
                prev.map((cat) => {
                  if (cat.checked && result.categoriesCleaned.includes(cat.id)) {
                    return {
                      ...cat,
                      size: 0,
                      fileCount: 0,
                      files: [],
                      subtitle: '0 B',
                      checked: false,
                    };
                  }
                  return cat;
                })
              );

              setStage("complete");
            } catch (error) {
              console.error('[CLEAN_ERROR]', error);
              Alert.alert(
                'Cleaning Failed',
                'Unable to clean files. Please check app permissions and try again.',
                [{ text: 'OK' }]
              );
              setStage("results");
            } finally {
              setIsCleaning(false);
            }
          },
        },
      ]
    );
  };

  const handleRescan = () => {
    setHasScanned(false);
  };

  const handleContinue = () => {
    router.back();
  };
  const handleUpgrade = () => {
    router.push("/paywall/premium");
  };    
  const toggleCategory = (id: string) => {
    setJunkCategories((prev) =>
      prev.map((cat) =>
        cat.id === id ? { ...cat, checked: !cat.checked } : cat
      )
    );
  };

  const formatBytes = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const index = Math.min(3, Math.floor(Math.log(bytes) / Math.log(1024)));
    const value = bytes / Math.pow(1024, index);
    return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>      
    <View style={styles.innerContainer}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} disabled={isScanning || isCleaning} style={styles.backButton}>
          <View style={styles.backButtonCircle}>
            <Text style={styles.backArrow}>←</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Junk Cleaner</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {stage === "scanning" && (
          <View style={styles.scanningContainer}>
            <View style={styles.scanningIcon}>
              <LinearGradient colors={['#3b82f6', '#2563eb']} style={styles.iconGradient}>
                <Text style={styles.scanningIconText}>🔍</Text>
              </LinearGradient>
            </View>
            
            <Text style={styles.scanningTitle}>Scanning for junk files</Text>

            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>

            <Text style={styles.progressPercentage}>{Math.round(progress)}%</Text>

            <Text style={styles.scanningText}>
              {scanProgress.currentCategory}
            </Text>
            
            <Text style={styles.scanningSubtext}>
              Checking {scanProgress.filesScanned} of {scanProgress.totalFiles} categories
            </Text>
          </View>
        )}

        {stage === "results" && (
          <>
            <View style={styles.titleContainer}>
              <View style={styles.resultIcon}>
                <Text style={styles.resultIconText}>{hasJunk() ? '🗑️' : '✨'}</Text>
              </View>
              
              <Text style={styles.title}>
                {hasJunk() ? "Junk Files Found" : "Device is Clean"}
              </Text>
              
              <Text style={styles.subtitle}>
                {hasJunk()
                  ? `${getSelectedJunkSize()} in ${getSelectedFileCount()} files can be removed`
                  : "Great! Your device is free of junk files"}
              </Text>
            </View>

            <View style={styles.categoriesCard}>
              {junkCategories.map((category, index) => (
                <React.Fragment key={category.id}>
                  <TouchableOpacity
                    style={[styles.categoryItem, category.size === 0 && styles.categoryItemDisabled]}
                    onPress={() => toggleCategory(category.id)}
                    disabled={category.size === 0 || !category.canClean}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.categoryIcon, category.size === 0 && styles.categoryIconSuccess]}>
                      <Text style={styles.categoryIconText}>{category.icon}</Text>
                    </View>

                    <View style={styles.categoryContent}>
                      <Text style={[styles.categoryTitle, category.size === 0 && styles.categoryTitleSuccess]}>
                        {category.title}
                      </Text>
                      <Text style={styles.categorySubtitle}>{category.subtitle}</Text>
                      {category.size > 0 && category.fileCount > 0 && (
                        <Text style={styles.categoryFiles}>
                          {category.fileCount} {category.fileCount === 1 ? 'file' : 'files'}
                        </Text>
                      )}
                    </View>

                    {category.size > 0 && category.canClean && (
                      <View style={[styles.checkbox, category.checked && styles.checkboxChecked]}>
                        {category.checked && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                    )}

                    {category.size === 0 && (
                      <View style={styles.checkboxSuccess}>
                        <Text style={styles.checkmark}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>

                  {index < junkCategories.length - 1 && <View style={styles.categoryDivider} />}
                </React.Fragment>
              ))}
            </View>

            {!hasJunk() && (
              <TouchableOpacity style={styles.rescanButton} onPress={handleRescan}>
                <Text style={styles.rescanButtonText}>Scan Again</Text>
              </TouchableOpacity>
            )}

            <View style={styles.upgradeCard}>
              <LinearGradient colors={['#dc2626', '#991b1b']} style={styles.upgradeGradient}>
                <View style={styles.upgradeContent}>
                  <Text style={styles.upgradeTitle}>Auto Clean Schedule</Text>
                  <Text style={styles.upgradeDescription}>
                    Upgrade to Premium to automatically clean junk files weekly and keep your device running smoothly.
                  </Text>
                </View>

                <View style={styles.lockBadge}>
                  <Text style={styles.lockIcon}>🔒</Text>
                </View>

                <TouchableOpacity style={styles.upgradeButton} onPress={handleUpgrade}>
                  <Text style={styles.upgradeButtonText}>UPGRADE TO PREMIUM</Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          </>
        )}

        {stage === "cleaning" && (
          <View style={styles.scanningContainer}>
            <View style={styles.scanningIcon}>
              <LinearGradient colors={['#10b981', '#059669']} style={styles.iconGradient}>
                <Text style={styles.scanningIconText}>🧹</Text>
              </LinearGradient>
            </View>
            
            <Text style={styles.scanningTitle}>Cleaning junk files</Text>

            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>

            <Text style={styles.progressPercentage}>{Math.round(progress)}%</Text>

            <Text style={styles.scanningText}>
              {cleanProgress.currentFile || 'Deleting files...'}
            </Text>
            
            <Text style={styles.scanningSubtext}>
              {cleanProgress.filesDeleted} of {cleanProgress.totalFiles} files deleted
              {cleanProgress.bytesFreed > 0 && ` • ${formatBytes(cleanProgress.bytesFreed)} freed`}
            </Text>
          </View>
        )}

        {stage === "complete" && (
          <>
            <View style={styles.titleContainer}>
              <View style={styles.resultIconLarge}>
                <LinearGradient colors={['#10b981', '#059669']} style={styles.resultIconLargeGradient}>
                  <Text style={styles.resultIconLargeText}>✅</Text>
                </LinearGradient>
              </View>
              
              <Text style={styles.title}>Cleaning Complete!</Text>
              
              <Text style={styles.subtitle}>
                {formatBytes(cleanProgress.bytesFreed)} freed from {cleanProgress.filesDeleted} files
              </Text>
            </View>

            <View style={styles.categoriesCard}>
              {junkCategories.map((category, index) => (
                <React.Fragment key={category.id}>
                  <View style={styles.categoryItem}>
                    <View style={[styles.categoryIcon, styles.categoryIconSuccess]}>
                      <Text style={styles.categoryIconText}>{category.icon}</Text>
                    </View>

                    <View style={styles.categoryContent}>
                      <Text style={[styles.categoryTitle, styles.categoryTitleSuccess]}>
                        {category.title}
                      </Text>
                      <Text style={styles.categorySubtitle}>{category.subtitle}</Text>
                    </View>

                    <View style={styles.checkboxSuccess}>
                      <Text style={styles.checkmark}>✓</Text>
                    </View>
                  </View>

                  {index < junkCategories.length - 1 && <View style={styles.categoryDivider} />}
                </React.Fragment>
              ))}
            </View>

            <View style={styles.upgradeCard}>
              <LinearGradient colors={['#dc2626', '#991b1b']} style={styles.upgradeGradient}>
                <View style={styles.upgradeContent}>
                  <Text style={styles.upgradeTitle}>Keep it Clean</Text>
                  <Text style={styles.upgradeDescription}>
                    Upgrade to Premium for automatic scheduled cleaning and advanced optimization features.
                  </Text>
                </View>

                <View style={styles.lockBadge}>
                  <Text style={styles.lockIcon}>🔒</Text>
                </View>

                <TouchableOpacity style={styles.upgradeButton} onPress={handleUpgrade}>
                  <Text style={styles.upgradeButtonText}>UPGRADE TO PREMIUM</Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          </>
        )}
      </ScrollView>

      {(stage === "results" || stage === "complete") && (
        <View style={styles.bottomActions}>
          {stage === "results" && hasJunk() && (
            <TouchableOpacity style={styles.cleanButton} onPress={handleCleanJunk} disabled={isCleaning}>
              <LinearGradient colors={['#10b981', '#059669']} style={styles.cleanButtonGradient}>
                <Text style={styles.cleanButtonText}>
                  CLEAN {getSelectedJunkMB()} MB ({getSelectedFileCount()} files)
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          )}

          {(stage === "complete" || (stage === "results" && !hasJunk())) && (
            <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
              <LinearGradient colors={['#10b981', '#059669']} style={styles.cleanButtonGradient}>
                <Text style={styles.continueButtonText}>DONE</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1},
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20 },  
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom:10 },
  backButton: { width: 44, height: 44 , marginLeft: 10 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff' },
  content: { paddingHorizontal: 20, paddingBottom: 115 },
  scanningContainer: { alignItems: 'center' },
  scanningIcon: { width: 60, height: 60, borderRadius: 30, marginBottom: 32, overflow: 'hidden' },
  iconGradient: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  scanningIconText: { fontSize: 30 },
  scanningTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 40 },
  progressBar: { width: '100%', height: 8, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 4, overflow: 'hidden', marginBottom: 20 },
  progressFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 4 },
  progressPercentage: { fontSize: 48, fontWeight: '800', color: '#10b981', marginBottom: 16 },
  scanningText: { fontSize: 15, color: '#cbd5e1', marginBottom: 8, textAlign: 'center' },
  scanningSubtext: { fontSize: 13, color: '#64748b', textAlign: 'center' },
  titleContainer: { alignItems: 'center', marginBottom: 20 },
  resultIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  resultIconText: { fontSize: 30 },
  resultIconLarge: { width: 60, height: 60, borderRadius: 30, marginBottom: 20, overflow: 'hidden' },
  resultIconLargeGradient: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  resultIconLargeText: { fontSize: 30 },
  title: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center', paddingHorizontal: 20 },
  categoriesCard: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 16, marginBottom: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  categoryItem: { flexDirection: 'row', alignItems: 'center', padding: 20 },
  categoryItemDisabled: { opacity: 0.6 },
  categoryIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  categoryIconSuccess: { backgroundColor: '#10b981' },
  categoryIconText: { fontSize: 28 },
  categoryContent: { flex: 1 },
  categoryTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 4 },
  categoryTitleSuccess: { color: '#10b981' },
  categorySubtitle: { fontSize: 13, color: '#94a3b8' },
  categoryFiles: { fontSize: 11, color: '#64748b', marginTop: 2 },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#475569', alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: '#10b981', borderColor: '#10b981' },
  checkboxSuccess: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '800' },
  categoryDivider: { height: 1, backgroundColor: 'rgba(71, 85, 105, 0.3)', marginHorizontal: 20 },
  rescanButton: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  rescanButtonText: { color: '#3b82f6', fontSize: 15, fontWeight: '700' },
  upgradeCard: { borderRadius: 20, overflow: 'hidden' },
  upgradeGradient: { padding: 24, position: 'relative' },
  upgradeContent: { marginBottom: 16, paddingRight: 60 },
  upgradeTitle: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 8 },
  upgradeDescription: { fontSize: 13, color: 'rgba(255, 255, 255, 0.9)', lineHeight: 18 },
  lockBadge: { position: 'absolute', top: 24, right: 24, width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0, 0, 0, 0.3)', alignItems: 'center', justifyContent: 'center' },
  lockIcon: { fontSize: 24 },
  upgradeButton: { backgroundColor: '#fff', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  upgradeButtonText: { color: '#dc2626', fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },
  bottomActions: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingVertical: 20, backgroundColor: '#0f172a', borderTopWidth: 1, borderTopColor: 'rgba(71, 85, 105, 0.3)' },
  cleanButton: { borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  cleanButtonGradient: { paddingVertical: 18, alignItems: 'center' },
  cleanButtonText: { color: '#fff', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  continueButton: { borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  continueButtonText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
});

export default CleanJunkScreen;