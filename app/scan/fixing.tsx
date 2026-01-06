// app/scan/fixing.tsx - UPDATED VERSION WITH FIXES
import { useSubscription } from '@/hooks/useSubscription';
import { Finding } from '@/types/scancentretypes';
import { getScanResult, saveScanResult } from '@/utils/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteAsync, getInfoAsync } from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import * as SecurityWhitelist from '@/services/scancentre/SecurityWhitelist';
import { VirusDatabase } from '@/services/scancentre/VirusDatabase';

type FixStage = {
  id: string;
  title: string;
  icon: string;
  status: 'pending' | 'fixing' | 'complete' | 'failed' | 'requires_action';
  finding?: Finding;
  errorMessage?: string;
  action?: 'deleted' | 'quarantined' | 'uninstall_required' | 'blocked';
};

type FixResult = {
  success: boolean;
  action?: 'deleted' | 'quarantined' | 'uninstall_required' | 'blocked';
  error?: string;
  requiresUserAction?: boolean;
  blockedTarget?: string;
  note?: string;
};

interface BlocklistEntry {
  target: string;
  reason: string;
  severity: string;
  blockedAt: number;
}

const BLOCKLIST_KEY = 'network_blocklist';

// Blocklist Management Functions

/**
 * ✅ FIXED: Invalidate cache after adding to blocklist
 */
const addToBlocklist = async (
  target: string,
  metadata: Omit<BlocklistEntry, 'target' | 'blockedAt'>
): Promise<void> => {
  try {
    const existingBlocklist = await getBlocklist();
    
    const entry: BlocklistEntry = {
      target,
      ...metadata,
      blockedAt: Date.now(),
    };

    existingBlocklist.set(target, entry);
    
    await AsyncStorage.setItem(
      BLOCKLIST_KEY,
      JSON.stringify(Array.from(existingBlocklist.entries()))
    );

    // ✅ FIXED: Invalidate cache so next check sees the new entry
    cachedBlocklist = null;
    blocklistCacheTime = 0;

    console.log(`Added ${target} to persistent blocklist (cache invalidated)`);
  } catch (error) {
    console.error('Failed to add to blocklist:', error);
    throw error;
  }
};

const getBlocklist = async (): Promise<Map<string, BlocklistEntry>> => {
  try {
    const stored = await AsyncStorage.getItem(BLOCKLIST_KEY);
    if (!stored) return new Map();
    
    const entries = JSON.parse(stored) as [string, BlocklistEntry][];
    return new Map(entries);
  } catch (error) {
    console.error('Failed to load blocklist:', error);
    throw new Error(`Blocklist storage error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

const isBlocked = async (target: string): Promise<boolean> => {
  return isTargetBlocked(target);
};

// Cached blocklist with TTL
let cachedBlocklist: Map<string, BlocklistEntry> | null = null;
let blocklistCacheTime = 0;
const BLOCKLIST_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Refresh cached blocklist if needed
const refreshBlocklistCache = async (): Promise<void> => {
  const now = Date.now();
  if (!cachedBlocklist || (now - blocklistCacheTime) > BLOCKLIST_CACHE_TTL) {
    try {
      cachedBlocklist = await getBlocklist();
      blocklistCacheTime = now;
    } catch (error) {
      console.error('Failed to refresh blocklist cache:', error);
      // Keep old cache if available, or set to empty
      if (!cachedBlocklist) {
        cachedBlocklist = new Map();
      }
    }
  }
};

// Check if target is blocked (hostname or IP)
const isTargetBlocked = async (target: string): Promise<boolean> => {
  await refreshBlocklistCache();
  return cachedBlocklist!.has(target);
};

// Safe fetch wrapper with blocklist checking
export const safeFetch = async (
  input: RequestInfo | URL,
  init?: RequestInit & { bypassBlocklist?: boolean }
): Promise<Response> => {
  // Check for bypass flag
  if (init?.bypassBlocklist) {
    const { bypassBlocklist, ...cleanInit } = init;
    return fetch(input, cleanInit);
  }

  // Check for bypass header
  const headers = init?.headers;
  let bypassHeader: string | null = null;
  if (headers instanceof Headers) {
    bypassHeader = headers.get('x-bypass-blocklist');
  } else if (Array.isArray(headers)) {
    const entry = headers.find(([key]) => key.toLowerCase() === 'x-bypass-blocklist');
    bypassHeader = entry?.[1] ?? null;
  } else if (headers) {
    bypassHeader = (headers as Record<string, string>)['x-bypass-blocklist'];
  }
  if (bypassHeader === 'true') {
    return fetch(input, init);
  }
  let hostname: string;
  try {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const urlObj = new URL(url);
    hostname = urlObj.hostname;
  } catch {
    // If URL is malformed, allow the request to proceed (fetch will handle the error)
    return fetch(input, init);
  }

  // Check hostname
  if (await isTargetBlocked(hostname)) {
    console.warn(`🚫 Blocked request to: ${hostname}`);
    throw new Error(`Request blocked: ${hostname} is on the threat blocklist`);
  }

  return fetch(input, init);};

export default function FixingScreen() {
  const router = useRouter();
  const { subscription } = useSubscription();
  const isPremium = subscription?.tier === 'premium';
  const [stages, setStages] = useState<FixStage[]>([]);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [fixedCount, setFixedCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [actionRequiredCount, setActionRequiredCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;
  
  // Refs for navigation timeout management
  const navigationTimeoutRef = useRef<number | null>(null);
  const isPremiumRef = useRef(isPremium);
  
  // Ref for fixing process timeout and mount state
  const fixingTimeoutRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    loadFindingsAndFix();
    
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.5,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.3,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    ).start();

    return () => {
      pulseAnim.stopAnimation();
      glowAnim.stopAnimation();
    };
  }, []);

  // Update premium status ref and cleanup navigation timeout
  useEffect(() => {
    isPremiumRef.current = isPremium;
    
    return () => {
      if (navigationTimeoutRef.current) {
        clearTimeout(navigationTimeoutRef.current);
        navigationTimeoutRef.current = null;
      }
      if (fixingTimeoutRef.current) {
        clearTimeout(fixingTimeoutRef.current);
        fixingTimeoutRef.current = null;
      }
      isMountedRef.current = false;
    };
  }, [isPremium]);

  const loadFindingsAndFix = async () => {
    try {
      setIsLoading(true);
      
      const scanResult = await getScanResult();
      if (!scanResult || !scanResult.findings) {
        setIsLoading(false);
        Alert.alert('Error', 'No scan results found', [
          { text: 'OK', onPress: () => router.replace('/(tabs)') }
        ]);
        return;
      }

      const findings = scanResult.findings.filter(
        f => f.threatLevel === 'threat' || f.threatLevel === 'suspicious'
      );

      if (findings.length === 0) {
        setIsLoading(false);
        Alert.alert('Info', 'No issues to fix', [
          { text: 'OK', onPress: () => router.replace('/(tabs)') }
        ]);
        return;
      }

      const sortedFindings = findings.sort((a, b) => {
        if (a.threatLevel === 'threat' && b.threatLevel !== 'threat') return -1;
        if (a.threatLevel !== 'threat' && b.threatLevel === 'threat') return 1;
        return 0;
      });

      const fixStages: FixStage[] = sortedFindings.map(finding => ({
        id: finding.id,
        title: `Removing: ${finding.name}`,
        icon: finding.threatLevel === 'threat' ? '🦠' : '⚠️',
        status: 'pending',
        finding,
      }));

      setStages(fixStages);
      setIsLoading(false);
      
      fixingTimeoutRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          startFixingProcess(fixStages, scanResult);
        }
      }, 500);
    } catch (error) {
      console.error('Error loading findings:', error);
      setIsLoading(false);
      Alert.alert(
        'Error',
        'Failed to load scan results. Please try again.',
        [{ text: 'OK', onPress: () => router.replace('/(tabs)') }]
      );
    }
  };

  const startFixingProcess = async (fixStages: FixStage[], scanResult: any) => {
    const successfullyFixed: string[] = [];
    const requiresAction: string[] = [];
    let currentFixed = 0;
    let currentFailed = 0;
    let currentAction = 0;

    for (let i = 0; i < fixStages.length; i++) {
      if (!isMountedRef.current) return;
      setCurrentStageIndex(i);
      
      setStages(prev => 
        prev.map((stage, idx) => 
          idx === i ? { ...stage, status: 'fixing' } : stage
        )
      );

      Animated.timing(progressAnim, {
        toValue: ((i + 1) / fixStages.length) * 100,
        duration: 1500,
        useNativeDriver: false,
      }).start();

      const result = await attemptFix(fixStages[i].finding!);

      if (!isMountedRef.current) return;

      let finalStatus: FixStage['status'];
      if (result.success) {
        finalStatus = 'complete';
        currentFixed++;
        if (isMountedRef.current) {
          setFixedCount(currentFixed);
          successfullyFixed.push(fixStages[i].finding!.id);
        }
      } else if (result.requiresUserAction) {
        finalStatus = 'requires_action';
        currentAction++;
        if (isMountedRef.current) {
          setActionRequiredCount(currentAction);
          requiresAction.push(fixStages[i].finding!.id);
        }
      } else {
        finalStatus = 'failed';
        currentFailed++;
        if (isMountedRef.current) {
          setFailedCount(currentFailed);
        }
      }

      if (isMountedRef.current) {
        setStages(prev => 
          prev.map((stage, idx) => 
            idx === i ? { 
              ...stage, 
              status: finalStatus,
              action: result.action,
              errorMessage: result.error 
            } : stage
          )
        );
      }

      await delay(800);
      if (!isMountedRef.current) return;
    }

    if (!isMountedRef.current) return;
    await updateScanResultAfterFix(scanResult, successfullyFixed);

    if (requiresAction.length > 0 && isMountedRef.current) {
      await logQuarantinedItems(fixStages.filter(s => requiresAction.includes(s.id)));
    }

    if (isMountedRef.current) {
      setIsComplete(true);
    }
    
    if (isMountedRef.current) {
      navigationTimeoutRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          if (!isPremiumRef.current) {
            router.replace({
              pathname: '/paywall/premium',
              params: {
                fixedCount: currentFixed.toString(),
                failedCount: currentFailed.toString(),
                actionRequiredCount: currentAction.toString(),
                totalCount: fixStages.length.toString(),
              },
            });
            return;
          }
          router.replace({
            pathname: '/(tabs)',
          });
        }
      }, 1500);
    }
  };

  const attemptFix = async (finding: Finding): Promise<FixResult> => {
    try {
      await delay(1200 + Math.random() * 800);

      const isFalsePositive = await checkIfFalsePositive(finding);
      
      if (isFalsePositive) {
        console.log(`✅ False positive detected: ${finding.name} - marking as resolved`);
        return {
          success: true,
          action: 'blocked',
          error: undefined
        };
      }

      switch (finding.category) {
        case 'file':
          return await fixMaliciousFile(finding);
        
        case 'app':
          return await fixMaliciousApp(finding);
        
        case 'network':
          return await fixNetworkThreat(finding);
        
        case 'permission':
          return await fixPermissionIssue(finding);
        
        default:
          return await fixGenericThreat(finding);
      }
    } catch (error) {
      console.error('Fix failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error occurred' 
      };
    }
  };

  const checkIfFalsePositive = async (finding: Finding): Promise<boolean> => {
    const details = finding.details as any;
    const packageName = details?.packageName || extractPackageNameFromPath(finding.path || '');
    const MALWARE_KEYWORDS = /\b(fake|virus|malware|trojan|payload|dropper|backdoor)\b/i;

    if (packageName && VirusDatabase.isLegitimateSystemPackage(packageName)) {
      console.log(`✅ FALSE POSITIVE (VirusDB Whitelist): ${packageName}`);
      return true;
    }

    if (packageName && SecurityWhitelist.isLegitimate(packageName, finding.path)) {
      const reason = SecurityWhitelist.getLegitimacyReason(packageName, finding.path);
      console.log(`✅ FALSE POSITIVE (SecurityWhitelist): ${packageName} - ${reason}`);
      return true;
    }

    if (finding.path && SecurityWhitelist.isSystemPath(finding.path)) {
      const hasExplicitMalware = finding.name && MALWARE_KEYWORDS.test(finding.name);
      
      if (!hasExplicitMalware) {
        console.log(`✅ FALSE POSITIVE (System Path, No Malware Keywords): ${finding.path}`);
        return true;
      }
      
      console.log(`⚠️ System file with malware keywords: ${finding.name}`);
    }

    if (packageName) {
      const legitimacyScore = SecurityWhitelist.getLegitimacyScore(packageName, finding.path);
      
      if (legitimacyScore >= 60) {
        const virusSignature = finding.name ? VirusDatabase.isMaliciousFilename(finding.name) : false;
        const hasExplicitMalware = finding.name && MALWARE_KEYWORDS.test(finding.name);
        
        if (!virusSignature && !hasExplicitMalware) {
          console.log(`✅ FALSE POSITIVE (High Legitimacy ${legitimacyScore}): ${packageName}`);
          return true;
        }
      }

      if (legitimacyScore >= 40 && finding.threatLevel === 'suspicious') {
        const threatScore = details?.threatScore || 0;
        
        if (threatScore < 75) {
          console.log(`✅ FALSE POSITIVE (Medium Legitimacy ${legitimacyScore}, Low Threat ${threatScore}): ${packageName}`);
          return true;
        }
      }
    }

    if (finding.threatLevel === 'suspicious') {
      const threatScore = details?.threatScore || 0;
      const hasVirusSignature = details?.hasVirusSignature || false;
      const hasExplicitMalware = finding.name && MALWARE_KEYWORDS.test(finding.name);
      
      if (threatScore < 70 && !hasVirusSignature && !hasExplicitMalware) {
        console.log(`✅ FALSE POSITIVE (Low Confidence): ${finding.name} (score: ${threatScore})`);
        return true;
      }
    }

    if (packageName && SecurityWhitelist.hasValidPackageStructure(packageName)) {
      const parts = packageName.split('.');
      const topDomain = parts[0]?.toLowerCase();
      
      if (['com', 'net', 'org', 'io', 'co', 'cn', 'in'].includes(topDomain)) {
        const threatScore = details?.threatScore || 0;
        
        if (threatScore < 75 && finding.threatLevel === 'suspicious') {
          console.log(`✅ FALSE POSITIVE (Valid Package Structure, Low Threat): ${packageName}`);
          return true;
        }
      }
    }

    console.log(`❌ LEGITIMATE THREAT: ${finding.name} (package: ${packageName || 'unknown'})`);
    return false;
  };

  const extractPackageNameFromPath = (path: string): string | null => {
    if (!path) return null;
    
    let match = path.match(/\/data\/app\/[^\/]+\/([^\/\-]+)/);
    if (match) return match[1];
    
    match = path.match(/\/data\/app\/([^\/\-]+)/);
    if (match) return match[1];
    
    match = path.match(/\/data\/data\/([^\/]+)/);
    if (match) return match[1];
    
    return null;
  };

  /**
   * ✅ IMPROVED: Added retry logic and better verification
   */
  const fixMaliciousFile = async (finding: Finding): Promise<FixResult> => {
    if (!finding.path) {
      return { success: false, error: 'No file path provided' };
    }

    try {
      console.log(`🔍 Attempting to remove malicious file: ${finding.path}`);
      
      const fileInfo = await getInfoAsync(finding.path);
      
      if (!fileInfo.exists) {
        console.log('✅ File already removed');
        return { success: true, action: 'deleted' };
      }

      // Attempt deletion with retries
      const maxRetries = 2;
      for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
          await deleteAsync(finding.path, { idempotent: true });
          
          // Wait a bit before verifying
          await delay(300);
          
          const verifyInfo = await getInfoAsync(finding.path);
          if (!verifyInfo.exists) {
            const action = finding.threatLevel === 'threat' ? 'deleted' : 'quarantined';
            console.log(`✅ Successfully ${action}: ${finding.path}`);
            return { success: true, action };
          }
        } catch (deleteError) {
          if (attempt === maxRetries - 1) {
            console.warn('All deletion attempts failed:', deleteError);
          } else {
            await delay(500);
          }
        }
      }

      return { 
        success: false, 
        error: 'Unable to remove file - may be system protected',
        requiresUserAction: true
      };

    } catch (error) {
      console.error(`❌ Failed to process file: ${finding.path}`, error);
      
      if (error instanceof Error) {
        const errorMsg = error.message.toLowerCase();
        if (errorMsg.includes('permission') || 
            errorMsg.includes('denied') || 
            errorMsg.includes('eacces')) {
          return { 
            success: false, 
            error: 'Permission denied - file is system protected',
            requiresUserAction: true
          };
        }
      }
      
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to remove file' 
      };
    }
  };

  const fixMaliciousApp = async (finding: Finding): Promise<FixResult> => {
    try {
      console.log(`🔍 Attempting to remove malicious app: ${finding.name}`);

      if (Platform.OS === 'android') {
        const packageName = extractPackageName(finding);
        
        if (!packageName) {
          return { 
            success: false, 
            error: 'Could not determine app package name',
            requiresUserAction: true
          };
        }

        const isSystemApp = finding.path?.includes('/system/') || 
                           finding.path?.includes('/vendor/');

        if (isSystemApp) {
          return {
            success: false,
            error: 'System app cannot be uninstalled - requires root access',
            requiresUserAction: true,
            action: 'uninstall_required'
          };
        }

        try {
          await IntentLauncher.startActivityAsync(
            'android.intent.action.DELETE',
            {
              data: `package:${packageName}`,
              flags: 1,
            }
          );

          console.log(`✅ Uninstall dialog opened for: ${packageName}`);
          
          return { 
            success: false,
            requiresUserAction: true,
            action: 'uninstall_required',
            error: 'Please confirm app uninstallation'
          };

        } catch (intentError) {
          console.warn('Uninstall intent failed, opening app settings:', intentError);
          
          try {
            await IntentLauncher.startActivityAsync(
              IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS,
              {
                data: `package:${packageName}`,
              }
            );

            return { 
              success: false,
              requiresUserAction: true,
              action: 'uninstall_required',
              error: 'Please manually uninstall from app settings'
            };

          } catch (settingsError) {
            console.error('Failed to open app settings:', settingsError);
            return { 
              success: false, 
              error: 'Unable to open uninstall interface',
              requiresUserAction: true
            };
          }
        }
      } else {
        return { 
          success: false,
          requiresUserAction: true,
          error: 'iOS apps must be manually uninstalled',
          action: 'uninstall_required'
        };
      }

    } catch (error) {
      console.error('App removal failed:', error);
      return { 
        success: false, 
        error: 'Unable to initiate app uninstallation',
        requiresUserAction: true
      };
    }
  };

  /**
   * ✅ FIXED: Added target validation
   */
  const fixNetworkThreat = async (finding: Finding): Promise<FixResult> => {
    try {
      console.log(`🔍 Processing network threat: ${finding.name}`);

      const details = finding.details as any;
      const target = details?.ip || details?.domain;
      
      if (!target) {
        return {
          success: false,
          error: 'Unable to identify threat target (no IP or domain found)',
        };
      }

      // ✅ FIXED: Validate target format
      if (!isValidNetworkTarget(target)) {
        console.error(`❌ Invalid network target format: ${target}`);
        return {
          success: false,
          error: 'Invalid target format - cannot add to blocklist',
        };
      }

      await addToBlocklist(target, {
        reason: finding.name || 'Unknown threat',
        severity: finding.threatLevel
      });

      console.log(`✅ Network threat added to blocklist: ${target}`);
      
      return {
        success: true,
        action: 'blocked',
        blockedTarget: target,
        note: 'Added to network blocklist. Outgoing requests to this target will be blocked.',
      };
    } catch (error) {
      console.error('Network threat fix failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unable to block network threat',
      };
    }
  };

  /**
   * ✅ NEW: Validate network target format
   */
  const isValidNetworkTarget = (target: string): boolean => {
    if (!target || typeof target !== 'string' || target.trim() === '') {
      return false;
    }

    const trimmed = target.trim();

    // Validate IP address (IPv4)
    const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (ipPattern.test(trimmed)) {
      const parts = trimmed.split('.');
      return parts.every(part => {
        const num = parseInt(part, 10);
        return num >= 0 && num <= 255;
      });
    }

    // Validate IP address (IPv6)
    const ipv6Pattern = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::([0-9a-fA-F]{1,4}:){0,6}[0-9a-fA-F]{1,4}$|^([0-9a-fA-F]{1,4}:){1,7}:$|^([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}$|^([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}$|^([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}$|^([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}$|^([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}$|^[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})$|^:((:[0-9a-fA-F]{1,4}){1,7}|:)$/i;
    if (ipv6Pattern.test(trimmed)) {
      return true;
    }

    // Validate domain name
    const domainPattern = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i;
    if (domainPattern.test(trimmed)) {
      // Check length constraints
      if (trimmed.length > 253) return false;
      const labels = trimmed.split('.');
      return labels.every(label => label.length > 0 && label.length <= 63);
    }

    return false;
  };

  const fixPermissionIssue = async (finding: Finding): Promise<FixResult> => {
    try {
      if (Platform.OS === 'android' && finding.path) {
        const packageName = extractPackageName(finding);
        
        if (packageName) {
          await IntentLauncher.startActivityAsync(
            IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS,
            {
              data: `package:${packageName}`,
            }
          );
        }
      }
    } catch (error) {
      console.error('Failed to open settings:', error);
    }

    return {
      success: false,
      requiresUserAction: true,
      error: 'Please review and revoke dangerous permissions in app settings'
    };
  };

  const fixGenericThreat = async (finding: Finding): Promise<FixResult> => {
   console.warn(`⚠️ Unhandled threat category "${finding.category}": ${finding.name}`);

    return {
      success: false,
      requiresUserAction: true,
      error: 'Unknown threat type - manual review recommended'
    };
  };

  const extractPackageName = (finding: Finding): string | null => {
    if (!finding.path) {
      const details = finding.details as any;
      if (details?.packageName) {
        return details.packageName;
      }
      return null;
    }
    
    const path = finding.path;
    
    let match = path.match(/\/data\/app\/([^\/\-]+)/);
    if (match) return match[1];
    
    match = path.match(/\/data\/data\/([^\/]+)/);
    if (match) return match[1];
    
    if (path.includes('/system/app/') || path.includes('/system/priv-app/')) {
      const details = finding.details as any;
      return details?.packageName || null;
    }
    
    return null;
  };

  const updateScanResultAfterFix = async (scanResult: any, fixedFindingIds: string[]) => {
    try {
      const updatedFindings = scanResult.findings.filter(
        (f: Finding) => !fixedFindingIds.includes(f.id)
      );

      const updatedResult = {
        ...scanResult,
        findings: updatedFindings,
        threatsFound: updatedFindings.filter((f: Finding) => f.threatLevel === 'threat').length,
        suspiciousFound: updatedFindings.filter((f: Finding) => f.threatLevel === 'suspicious').length,
        status: updatedFindings.length > 0 ? 'issues_found' : 'clean',
        lastFixDate: new Date().toISOString(),
        lastFixedCount: fixedFindingIds.length,
        lastFixedIds: fixedFindingIds,
      };

      await saveScanResult(updatedResult);
      console.log(`✅ Updated scan result: removed ${fixedFindingIds.length} fixed findings`);
    } catch (error) {
      console.error('Failed to update scan result:', error);
    }
  };

  const logQuarantinedItems = async (fixStages: FixStage[]) => {
    try {
      const quarantineLog = fixStages.map(stage => ({
        name: stage.finding?.name,
        path: stage.finding?.path,
        threatLevel: stage.finding?.threatLevel,
        action: stage.action,
        timestamp: new Date().toISOString(),
      }));

      console.log('📋 Quarantined items:', quarantineLog);
    } catch (error) {
      console.error('Failed to log quarantined items:', error);
    }
  };

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const getStageIcon = (stage: FixStage) => {
    switch (stage.status) {
      case 'complete':
        return '✅';
      case 'failed':
        return '❌';
      case 'requires_action':
        return '⚡';
      case 'fixing':
        return stage.icon;
      default:
        return '⏳';
    }
  };

  const getStageColor = (stage: FixStage) => {
    switch (stage.status) {
      case 'complete':
        return '#10b981';
      case 'failed':
        return '#ef4444';
      case 'requires_action':
        return '#f59e0b';
      case 'fixing':
        return '#3b82f6';
      default:
        return '#64748b';
    }
  };

  const getActionText = (action?: string) => {
    switch (action) {
      case 'deleted':
        return 'Deleted';
      case 'quarantined':
        return 'Quarantined';
      case 'uninstall_required':
        return 'Uninstall Required';
      case 'blocked':
        return 'Blocked';
      default:
        return '';
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Preparing malware removal...</Text>
      </View>
    );
  }

  if (stages.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>No Issues to Fix</Text>
        <Text style={styles.errorMessage}>All threats have been resolved.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Removing Threats</Text>
          <Text style={styles.headerSubtitle}>
            {isComplete 
              ? 'Removal process complete' 
              : `${currentStageIndex + 1} of ${stages.length}`}
          </Text>
        </View>

        <View style={styles.progressContainer}>
          <Animated.View style={[styles.progressCircle, { transform: [{ scale: isComplete ? 1 : pulseAnim }] }]}>
            <Animated.View style={[styles.progressGlow, { opacity: isComplete ? 0 : glowAnim }]} />
            <View style={styles.progressInner}>
              {isComplete ? (
                <>
                  <Text style={styles.completeIcon}>🛡️</Text>
                  <Text style={styles.completeText}>Secured!</Text>
                </>
              ) : (
                <>
                  <ActivityIndicator size="large" color="#10b981" />
                  <Text style={styles.progressText}>Removing...</Text>
                </>
              )}
            </View>
          </Animated.View>
        </View>

        <View style={styles.progressBarContainer}>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 100],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.progressPercent}>
            {Math.round(((currentStageIndex + (isComplete ? 1 : 0)) / stages.length) * 100)}%
          </Text>
        </View>

        <View style={styles.stagesContainer}>
          {stages.map((stage, index) => (
            <View
              key={stage.id}
              style={[
                styles.stageCard,
                index === currentStageIndex && !isComplete && styles.stageCardActive,
              ]}
            >
              <Text style={styles.stageIcon}>{getStageIcon(stage)}</Text>
              <View style={styles.stageContent}>
                <Text
                  style={[
                    styles.stageTitle,
                    { color: getStageColor(stage) },
                  ]}
                  numberOfLines={1}
                >
                  {stage.title}
                </Text>
                {stage.action && (
                  <Text style={styles.stageAction}>
                    {getActionText(stage.action)}
                  </Text>
                )}
                {stage.finding && (
                  <Text style={styles.stagePath} numberOfLines={1} ellipsizeMode="middle">
                    {stage.finding.path || stage.finding.description}
                  </Text>
                )}
                {stage.status === 'failed' && stage.errorMessage && (
                  <Text style={styles.errorText} numberOfLines={2}>
                    {stage.errorMessage}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  content: { paddingBottom: 40 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  loadingText: { color: '#94a3b8', fontSize: 16, marginTop: 12 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  errorIcon: { fontSize: 64, marginBottom: 20 },
  errorTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 12 },
  errorMessage: { fontSize: 16, color: '#94a3b8', textAlign: 'center', paddingHorizontal: 20 },
  header: { alignItems: 'center', paddingVertical: 20, paddingHorizontal: 20, paddingTop: 20 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 8 },
  headerSubtitle: { fontSize: 16, color: '#94a3b8' },
  progressContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 40, paddingBottom: 30 },
  progressCircle: { width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(30, 41, 59, 0.8)', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#10b981' },
  progressGlow: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: '#10b981' },
  progressInner: { alignItems: 'center', justifyContent: 'center' },
  progressText: { fontSize: 14, color: '#94a3b8', marginTop: 8 },
  completeIcon: { fontSize: 64 },
  completeText: { fontSize: 18, fontWeight: '800', color: '#10b981', marginTop: 8 },
  progressBarContainer: { paddingHorizontal: 20, marginBottom: 32 },
  progressBar: { height: 8, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: '100%', backgroundColor: '#10b981', borderRadius: 4 },
  progressPercent: { fontSize: 14, color: '#94a3b8', textAlign: 'right' },
  stagesContainer: { paddingHorizontal: 20, paddingBottom: 20 },
  stageCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, padding: 16, marginBottom: 12, opacity: 0.6, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  stageCardActive: { opacity: 1, borderWidth: 2, borderColor: '#3b82f6' },
  stageIcon: { fontSize: 24, marginRight: 16 },
  stageContent: { flex: 1 },
  stageTitle: { fontSize: 15, fontWeight: '700', color: '#fff', marginBottom: 4 },
  stageAction: { fontSize: 11, color: '#3b82f6', fontWeight: '700', marginBottom: 4 },
  stagePath: { fontSize: 11, color: '#64748b', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  errorText: { fontSize: 11, color: '#ef4444', marginTop: 4, fontStyle: 'italic' },
});