// utils/storage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import "react-native-get-random-values";
import { v4 as uuidv4 } from "uuid";

// Import all shared types from the single source of truth
import {
  Finding,
  ScanHistoryItem,
  ScanResult,
  StorageOptions
} from "@/types/scancentretypes";

// Module-level singleton promise for device ID generation
let deviceIdPromise: Promise<string> | null = null;

// ──────────────────────────────────────────
// STORAGE KEYS (MERGED)
// ──────────────────────────────────────────
export const STORAGE_KEYS = {
  authToken: "authToken",
  refreshToken: "refreshToken",
  apiKey: "apiKey",

  deviceId: "deviceId",      // from version 1
  device_id: "device_id",    // from version 2 (kept both)

  FIREBASE_REFRESH_TOKEN: "FIREBASE_REFRESH_TOKEN",
  PUSH_TOKEN: "PUSH_TOKEN",
  DEVICE_LOCKED: "DEVICE_LOCKED",
  LOCK_MESSAGE: "LOCK_MESSAGE",
  LOCK_PHONE_NUMBER: "LOCK_PHONE_NUMBER",
  notificationsEnabled: "notificationsEnabled",
  quarantine_log: "QUARANTINE_LOG",
  scan_history: "scan_history",            // from version 1
  scan_history_v2: "@scanCentre:history",  // from version 2 (kept both)
  scan_result: "@scanCentre:result:",      // +scanId
  isAnonymous: "isAnonymous",
  anonymousUserId: "anonymousUserId",
  anonymousCreatedAt: "anonymousCreatedAt",
  appScanConsent: "appScanConsent",

} as const;

export type StorageKey = keyof typeof STORAGE_KEYS;

// ──────────────────────────────────────────
// INTERNAL STORAGE TYPES
// ──────────────────────────────────────────

interface StoredPayload {
  value: string;
  _ttl?: number;
}

// ──────────────────────────────────────────
// RE-EXPORT SHARED TYPES for convenience
// ──────────────────────────────────────────
export type { Finding, ScanHistoryItem, ScanResult, StorageOptions };

// ──────────────────────────────────────────
// SECURE KEYS
// ──────────────────────────────────────────
const SECURE_KEYS = [
  STORAGE_KEYS.authToken,
  STORAGE_KEYS.refreshToken,
  STORAGE_KEYS.apiKey,
] as const satisfies readonly StorageKey[];

// ──────────────────────────────────────────
// GENERIC STORAGE FUNCTIONS (VERSION 1)
// ──────────────────────────────────────────
export async function setItem(
  key: StorageKey,
  value: string,
  options?: StorageOptions
): Promise<void> {
  try {
    if (SECURE_KEYS.includes(key as typeof SECURE_KEYS[number]) || options?.secure) {
      await SecureStore.setItemAsync(key, value);
      return;
    }

    const payload: StoredPayload = { value };
    if (options?.ttl) payload._ttl = Date.now() + options.ttl * 1000;

    await AsyncStorage.setItem(key, JSON.stringify(payload));
  } catch (error) {
    console.error(`[STORAGE_SET_ERROR] ${key}`, error);
  }
}

export async function getItem(key: StorageKey): Promise<string | null> {
  try {
    if (SECURE_KEYS.includes(key as typeof SECURE_KEYS[number])) {
      return await SecureStore.getItemAsync(key);
    }

    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;

    try {
      const data: StoredPayload = JSON.parse(raw);
      // Handle legacy data that wasn't wrapped in StoredPayload
      if (typeof data.value === 'undefined' && typeof data !== 'object') {
        return raw; // Return raw string for legacy data
      }
      if (data._ttl && data._ttl < Date.now()) {
        await removeItem(key);
        return null;
      }
      return data.value ?? raw; // Fallback to raw if value is missing
    } catch {
      // If JSON.parse fails, treat as legacy raw string
      return raw;
    }
  } catch (error) {
    console.error(`[STORAGE_GET_ERROR] ${key}`, error);
    return null;
  }
}


export async function removeItem(key: StorageKey): Promise<void> {
  try {
    if (SECURE_KEYS.includes(key as typeof SECURE_KEYS[number])) {
      await SecureStore.deleteItemAsync(key);
      return;
    }
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error(`[STORAGE_REMOVE_ERROR] ${key}`, error);
  }
}

export async function clear(): Promise<void> {
  try {
    await AsyncStorage.clear();
    for (const key of SECURE_KEYS) {
      await SecureStore.deleteItemAsync(key);
    }
  } catch (error) {
    console.error(`[STORAGE_CLEAR_ERROR]`, error);
  }
}

export async function getAllKeys(): Promise<string[]> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    return [...keys];
  } catch (error) {
    console.error(`[STORAGE_GET_ALL_KEYS_ERROR]`, error);
    return [];
  }
}

// ──────────────────────────────────────────
// SECURE HELPERS (FROM VERSION 2)
// ──────────────────────────────────────────
export async function secureSet(key: string, value: string) {
  return SecureStore.setItemAsync(key, value);
}

export async function secureGet(key: string) {
  return SecureStore.getItemAsync(key);
}

export async function secureDelete(key: string) {
  return SecureStore.deleteItemAsync(key);
}

// ──────────────────────────────────────────
// DEVICE ID (MERGED BOTH VERSIONS)
// ──────────────────────────────────────────
export async function getDeviceId(): Promise<string> {
  if (deviceIdPromise) {
    return deviceIdPromise;
  }

  deviceIdPromise = (async () => {
    try {
      let id =
        (await getItem(STORAGE_KEYS.deviceId)) ||
        (await AsyncStorage.getItem(STORAGE_KEYS.device_id));

      if (!id) {
        id = uuidv4();
        await setItem(STORAGE_KEYS.deviceId, id);
        await AsyncStorage.setItem(STORAGE_KEYS.device_id, id);
      }

      return id;
    } catch (error) {
      deviceIdPromise = null;
      throw error;
    }
  })();

  return deviceIdPromise;
}

// ──────────────────────────────────────────
// AUTH HELPERS (VERSION 1)
// ──────────────────────────────────────────
export async function setAuthTokens(accessToken: string, refreshToken: string) {
  await setItem(STORAGE_KEYS.authToken, accessToken, { secure: true });
  await setItem(STORAGE_KEYS.refreshToken, refreshToken, { secure: true });
}

export async function getIdToken() {
  return getItem(STORAGE_KEYS.authToken);
}

export async function getRefreshToken() {
  return getItem(STORAGE_KEYS.refreshToken);
}

export async function getAuthTokens() {
  return {
    accessToken: await getIdToken(),
    refreshToken: await getRefreshToken(),
  };
}

export async function clearAuthTokens() {
  await removeItem(STORAGE_KEYS.authToken);
  await removeItem(STORAGE_KEYS.refreshToken);
}

// ──────────────────────────────────────────
// NOTIFICATIONS FLAG
// ──────────────────────────────────────────
export async function notificationsEnabled(): Promise<boolean> {
  const value = await getItem(STORAGE_KEYS.notificationsEnabled);
  return value === "true";
}

// ──────────────────────────────────────────
// SCAN HISTORY (FROM VERSION 2)
export async function getScanHistory(): Promise<ScanHistoryItem[]> {
  try {
    let data = await AsyncStorage.getItem(STORAGE_KEYS.scan_history);
    const isV1 = !!data;
    
    if (!data) {
      data = await AsyncStorage.getItem(STORAGE_KEYS.scan_history_v2);
    }

    if (!data) return [];

    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) {
      console.warn("[SCAN_HISTORY] Corrupt data detected — resetting.");
      return [];
    }

    // Migrate v2 data to v1 location
    if (!isV1 && parsed.length > 0) {
      await AsyncStorage.setItem(STORAGE_KEYS.scan_history, data);
    }

    return parsed;
  } catch (error) {
    console.error("Error loading scan history:", error);
    return [];
  }
}

export async function saveScanResult(result: ScanResult): Promise<void> {
  try {
    let history = await getScanHistory();
    if (!Array.isArray(history)) history = [];

    const historyItem: ScanHistoryItem = {
      id: result.id,
      type: result.type,
      timestamp: result.startTime,
      durationMs: result.durationMs,
      totalScanned: result.totalScanned,
      threatsFound: result.threatsFound,
      suspiciousFound: result.suspiciousFound,
      status: result.status,
    };

    history.unshift(historyItem);
    if (history.length > 100) history.splice(100);

    await AsyncStorage.setItem(
      STORAGE_KEYS.scan_history,
      JSON.stringify(history)
    );

    await AsyncStorage.setItem(
      STORAGE_KEYS.scan_result + result.id,
      JSON.stringify(result)
    );
  } catch (error) {
    console.error("Error saving scan result:", error);
  }
}

export async function getScanResult(scanId?: string): Promise<ScanResult | null> {
  try {
    // If no scanId provided, get the latest scan from history
    if (!scanId) {
      const history = await getScanHistory();
      if (history.length === 0) return null;
      
      const latestScan = history[0];
      scanId = latestScan.id;
    }

    const data = await AsyncStorage.getItem(
      STORAGE_KEYS.scan_result + scanId
    );
    return data ? (JSON.parse(data) as ScanResult) : null;
  } catch (error) {
    console.error("Error loading scan result:", error);
    return null;
  }
}

export async function deleteScanResult(scanId: string): Promise<void> {
  try {
    console.log('[STORAGE] Deleting scan result:', scanId);
    
    // Delete the detailed scan result
    await AsyncStorage.removeItem(STORAGE_KEYS.scan_result + scanId);
    
    // Update the history index - remove this item from the list
    let history = await getScanHistory();
    if (Array.isArray(history)) {
      const updatedHistory = history.filter(item => item.id !== scanId);
      await AsyncStorage.setItem(
        STORAGE_KEYS.scan_history,
        JSON.stringify(updatedHistory)
      );
      console.log('[STORAGE] Scan deleted successfully');
    }
  } catch (error) {
    console.error("Error deleting scan result:", error);
    throw error;
  }
}

export async function clearScanHistory(): Promise<void> {
  try {
    console.log('[STORAGE] Clearing all scan history');
    
    // Get all history items first
    const history = await getScanHistory();
    
    // Delete all individual scan results
    if (Array.isArray(history) && history.length > 0) {
      const deletePromises = history.map(item =>
        AsyncStorage.removeItem(STORAGE_KEYS.scan_result + item.id)
      );
      await Promise.all(deletePromises);
    }
    
    // Clear the history index
    await AsyncStorage.removeItem(STORAGE_KEYS.scan_history);
    await AsyncStorage.removeItem(STORAGE_KEYS.scan_history_v2);
    
    console.log('[STORAGE] All scan history cleared successfully');
  } catch (error) {
    console.error("Error clearing scan history:", error);
    throw error;
  }
}

// ──────────────────────────────────────────
// STORAGE API EXPORT
// ──────────────────────────────────────────
export const storage = {
  setItem,
  getItem,
  removeItem,
  clear,
  getAllKeys,

  secureSet,
  secureGet,
  secureDelete,

  getDeviceId,

  setAuthTokens,
  getIdToken,
  getRefreshToken,
  getAuthTokens,
  clearAuthTokens,

  notificationsEnabled,

  getScanHistory,
  saveScanResult,
  getScanResult,
  clearScanHistory,
  deleteScanResult,
  
}