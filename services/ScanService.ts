// services/ScanService.ts
import { storage, STORAGE_KEYS } from "@/utils/storage";
import * as Crypto from "expo-crypto";
import * as FileSystem from "expo-file-system/legacy";
import { apiPost } from "./api";

/* -------------------- Types -------------------- */

export interface ScanFile {
  uri: string;
  name: string;
  size: number;
  path: string;
}

export interface ScanResult {
  file: ScanFile;
  hash: string;
  isThreat: boolean;
  threatName?: string;
  severity?: "low" | "medium" | "high" | "critical";
  category?: string;
  timestamp?: string;
}

export interface ScanProgress {
  filesScanned: number;
  totalFiles: number;
  threatsFound: number;
  currentFile?: string;
  percentage?: number;
  status?: "initializing" | "scanning" | "analyzing" | "completing";
}

export interface ScanHistoryEntry {
  id: string;
  type: "quick" | "full";
  timestamp: string;
  filesScanned: number;
  threatsFound: number;
  duration: number;
  status: "completed" | "cancelled" | "failed";
}

export interface ScanStats {
  totalScans: number;
  totalThreatsFound: number;
  lastScanDate?: string;
  averageScanDuration: number;
}

/* -------------------- Constants -------------------- */

const BATCH_SIZE = 50;
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

/* -------------------- Mutex -------------------- */

class ScanMutex {
  private locked = false;
  private queue: (() => void)[] = [];

  async acquire(): Promise<() => void> {
    return new Promise((resolve) => {
      const unlock = () => {
        const next = this.queue.shift();
        if (next) next();
        else this.locked = false;
      };

      if (!this.locked) {
        this.locked = true;
        resolve(unlock);
      } else {
        this.queue.push(() => resolve(unlock));
      }
    });
  }
}

const scanMutex = new ScanMutex();

/* -------------------- State -------------------- */

let scanCancelled = false;
let currentScanType: "quick" | "full" | null = null;

/* -------------------- Public API -------------------- */

export const quickScan = async (onProgress?: (p: ScanProgress) => void) =>
  performScan("quick", onProgress);

export const fullScan = async (onProgress?: (p: ScanProgress) => void) =>
  performScan("full", onProgress);

export const cancelScan = () => {
  scanCancelled = true;
};

export const isScanInProgress = () => currentScanType !== null;

export const getCurrentScanType = () => currentScanType;

/* -------------------- History / Stats -------------------- */

export const getScanHistory = async (): Promise<ScanHistoryEntry[]> => {
  try {
    const history = await storage.getItem(STORAGE_KEYS.scan_history);
    return history ? JSON.parse(history) : [];
  } catch {
    return [];
  }
};

export const getScanStats = async (): Promise<ScanStats> => {
  const history = await getScanHistory();
  const totalScans = history.length;

  return {
    totalScans,
    totalThreatsFound: history.reduce((s, e) => s + e.threatsFound, 0),
    lastScanDate: history[0]?.timestamp,
    averageScanDuration:
      totalScans === 0
        ? 0
        : history.reduce((s, e) => s + e.duration, 0) / totalScans,
  };
};

export const clearScanHistory = async () => {
  await storage.removeItem(STORAGE_KEYS.scan_history);
};

/* -------------------- Core Scan Flow -------------------- */

async function performScan(
  type: "quick" | "full",
  onProgress?: (p: ScanProgress) => void
): Promise<ScanResult[]> {
  const release = await scanMutex.acquire();

  scanCancelled = false;
  currentScanType = type;

  const startTime = Date.now();
  const results: ScanResult[] = [];
  let threatsFound = 0;
  let status: "completed" | "cancelled" | "failed" = "completed";

  try {
    const { accessToken } = await storage.getAuthTokens();
    if (!accessToken) throw new Error("No auth token");

    onProgress?.({
      filesScanned: 0,
      totalFiles: 0,
      threatsFound: 0,
      percentage: 0,
      status: "initializing",
    });

    const filesToScan = await getFilesToScan(type);
    const totalFiles = filesToScan.length;

    for (let i = 0; i < totalFiles; i += BATCH_SIZE) {
      if (scanCancelled) {
        status = "cancelled";
        break;
      }

      const batch = filesToScan.slice(i, i + BATCH_SIZE);

      onProgress?.({
        filesScanned: i,
        totalFiles,
        threatsFound,
        currentFile: batch[0]?.name,
        percentage: Math.round((i / totalFiles) * 100),
        status: "scanning",
      });

      const hashed = await Promise.allSettled(batch.map(hashFile));
      const valid = hashed
        .filter(
          (r): r is PromiseFulfilledResult<{ file: ScanFile; hash: string }> =>
            r.status === "fulfilled" && r.value.hash.length === 64
        )
        .map((r) => r.value);

      if (valid.length) {
        onProgress?.({ filesScanned: i, totalFiles, threatsFound, status: "analyzing" });

        const resp = await retryWithBackoff(
          async () =>
            apiPost(
              "/scan/hash-check",
              {
                hashes: valid.map((v) => v.hash),
                deviceId: await getDeviceId(),
              },
              { headers: { Authorization: `Bearer ${accessToken}` } }
            ),
          MAX_RETRIES
        );

        const serverResults = resp?.data?.data?.results ?? [];

        for (const v of valid) {
          const threat = serverResults.find((r: any) => r.hash === v.hash);
          const entry: ScanResult = {
            file: v.file,
            hash: v.hash,
            isThreat: !!threat?.isThreat,
            threatName: threat?.threatName,
            severity: threat?.severity,
            category: threat?.category,
            timestamp: new Date().toISOString(),
          };
          results.push(entry);
          if (entry.isThreat) threatsFound++;
        }
      }

      const scannedAfter = Math.min(i + batch.length, totalFiles);

      onProgress?.({
        filesScanned: scannedAfter,
        totalFiles,
        threatsFound,
        currentFile: batch[batch.length - 1]?.name,
        percentage: Math.round((scannedAfter / totalFiles) * 100),
        status: "scanning",
      });
    }

    onProgress?.({
      filesScanned: totalFiles,
      totalFiles,
      threatsFound,
      percentage: 100,
      status: "completing",
    });

    await saveScanHistory({
      id: Date.now().toString(),
      type,
      timestamp: new Date().toISOString(),
      filesScanned: totalFiles,
      threatsFound,
      duration: Date.now() - startTime,
      status,
    });

    await reportScanResults(type, startTime, results, threatsFound, totalFiles);

    return results;
  } catch (error) {
    status = "failed";
    throw error;
  } finally {
    currentScanType = null;
    scanCancelled = false;
    release();
  }}

/* -------------------- File Discovery -------------------- */

async function getFilesToScan(type: "quick" | "full"): Promise<ScanFile[]> {
  const files: ScanFile[] = [];
  const dirs = [FileSystem.documentDirectory, FileSystem.cacheDirectory].filter(
    Boolean
  ) as string[];

  for (const dir of dirs) {
    await scanDirectory(dir, files, type === "full");
  }

  return Array.from(new Map(files.map((f) => [f.path, f])).values());
}

async function scanDirectory(
  dir: string,
  files: ScanFile[],
  recursive: boolean
) {
  try {
    const entries = await FileSystem.readDirectoryAsync(dir);
    for (const entry of entries) {
      if (scanCancelled || entry.startsWith(".")) continue;

      const path = `${dir}${dir.endsWith("/") ? "" : "/"}${entry}`;
      const info = await FileSystem.getInfoAsync(path);

      if (!info.exists) continue;

      if (info.isDirectory && recursive) {
        await scanDirectory(path, files, recursive);
      } else if (!info.isDirectory && (info.size ?? 0) <= MAX_FILE_SIZE) {
        files.push({ uri: path, path, name: entry, size: info.size ?? 0 });
      }
    }
  } catch (error) {
    console.warn(`Failed to scan directory ${dir}:`, error);
  }
}
/* -------------------- Hashing -------------------- */

async function hashFile(
  file: ScanFile
): Promise<{ file: ScanFile; hash: string }> {
  const CHUNK_SIZE = 64 * 1024; // 64KB chunks to avoid loading large files into memory
  let position = 0;
  const hasher = CryptoJS.algo.SHA256.create();

  while (true) {
    try {
      const chunk = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64,
        position,
        length: CHUNK_SIZE,
      });

      if (!chunk || chunk.length === 0) break;

      const binary = globalThis.atob(chunk);
      hasher.update(CryptoJS.enc.Latin1.parse(binary));
      position += CHUNK_SIZE;
    } catch (error) {
      // If reading fails (e.g., end of file), break
      break;
    }
  }

  const hash = hasher.finalize().toString(CryptoJS.enc.Hex);
  return { file, hash };
}

/* -------------------- Reporting -------------------- */

async function reportScanResults(
  type: "quick" | "full",
  startTime: number,
  results: ScanResult[],
  threatsFound: number,
  totalFiles: number
) {
  const { accessToken } = await storage.getAuthTokens();
  if (!accessToken) return;

  const hashString = (v: string) =>
    Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, v);

  await apiPost(
    "/scan/report",
    {
      deviceId: await getDeviceId(),
      scanType: type,
      status: "completed",
      filesScanned: totalFiles,
      threatsFound,
      startedAt: new Date(startTime).toISOString(),
      completedAt: new Date().toISOString(),
      threats: await Promise.all(
        results
          .filter((r) => r.isThreat)
          .map(async (r) => ({
            fileHash: r.hash,
            fileNameHash: await hashString(r.file.name),
            threatName: r.threatName ?? null,
            severity: r.severity ?? null,
          }))
      ),
    },
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
}

/* -------------------- Helpers -------------------- */

async function saveScanHistory(entry: ScanHistoryEntry) {
  const history = await getScanHistory();
  await storage.setItem(
    STORAGE_KEYS.scan_history,
    JSON.stringify([entry, ...history].slice(0, 50))
  );
}

async function getDeviceId() {
  return storage.getDeviceId();
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function retryWithBackoff<T>(fn: () => Promise<T>, retries: number) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      await delay(RETRY_DELAY * 2 ** i);
    }
  }
  throw lastErr;
}

/* -------------------- Export -------------------- */

export const scanService = {
  quickScan,
  fullScan,
  cancelScan,
  isScanInProgress,
  getCurrentScanType,
  getScanHistory,
  getScanStats,
  clearScanHistory,
};

export default scanService;
