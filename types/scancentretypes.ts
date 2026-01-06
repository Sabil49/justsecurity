// types/scancentretypes.ts - UPDATED WITH IGNORED FINDINGS

/* ──────────────────────────────────────────────────────────
   BASIC ENUM TYPES (MERGED)
────────────────────────────────────────────────────────── */

export type ScanType = 'smart' | 'deep' | 'file' | 'network';

export type ScanStatus =
  | 'idle'
  | 'scanning'
  | 'paused'
  | 'completed'
  | 'cancelled'
  | 'error';

export type ThreatLevel = 'clean' | 'suspicious' | 'threat' | 'safe';

export type FindingAction = 'allow' | 'ignore' | 'quarantine' | 'delete';

/* ──────────────────────────────────────────────────────────
   SCAN OPTIONS (FULL MERGE)
────────────────────────────────────────────────────────── */

export interface ScanOptions {
  type: ScanType;

  // Base options
  targetPaths?: string[];

  // From version 2
  deepScan?: boolean;

  // Extended options
  deepScanLevel?: number;
  includeSystemFiles?: boolean;
  maxFileSize?: number;
}

/* ──────────────────────────────────────────────────────────
   FINDING (FULL MERGE)
────────────────────────────────────────────────────────── */

export interface Finding {
  id: string;

  // extended type categories
  type?: 'file' | 'network' | 'app' | 'permission';

  // core
  path?: string;
  name?: string;
  size?: number;

  // threat assessment
  threatLevel: ThreatLevel;
  threatName?: string;
  category?: string;

  // details
  description?: string;
  reason?: string;
  details?: string;

  // signature metadata
  signature?: string;
  hash?: string;

  timestamp: number;

  // action taken
  action?: FindingAction;

  // extended metadata
  metadata?: Record<string, any>;
}

/* ──────────────────────────────────────────────────────────
   NETWORK FINDING (EXTENDED)
────────────────────────────────────────────────────────── */

export interface NetworkFinding extends Finding {
  ipAddress?: string;
  hostname?: string;
  ports?: number[];
  latencyMs?: number;
  deviceType?: string;
  port?: number;
  protocol?: string;
  connectionType?: string;
}

export type AnyFinding = Finding | NetworkFinding;

/* ──────────────────────────────────────────────────────────
   SCAN RESULT (UNIFIED - Now includes storage types)
   ✅ UPDATED: Added ignoredFindings field
────────────────────────────────────────────────────────── */

export interface ScanResult {
  id: string;
  
  // Unified type that supports both formats
  type: ScanType | "deep-scan" | "file-scan" | "network-scan" | "smart-scan";
  
  // Unified status that supports both formats
  status: ScanStatus | "no_issues" | "issues_found" | "cancelled" | "failed" | "pending" | "in_progress";
  startTime: number;
  endTime?: number;

  durationMs: number;

  totalScanned: number;
  threatsFound: number;
  suspiciousFound: number;
  cleanCount?: number;

  findings: Finding[];
  
  // ✅ NEW: Array of ignored finding IDs
  ignoredFindings?: string[];

  // optional summary (from v2)
  summary?: string;
}

/* ──────────────────────────────────────────────────────────
   SCAN HISTORY ITEM (UNIFIED)
────────────────────────────────────────────────────────── */

export interface ScanHistoryItem {
  id: string;
  
  // Unified type that supports both formats
  type: ScanType | "deep-scan" | "file-scan" | "network-scan" | "smart-scan";
  
  timestamp: number;
  durationMs: number;
  totalScanned: number;
  threatsFound: number;
  suspiciousFound: number;
  
  // Unified status that supports both formats
  status: ScanStatus | "clean" | "issues_found" | "cancelled" | "failed";
}

/* ──────────────────────────────────────────────────────────
   SCAN STATE (v1 only)
────────────────────────────────────────────────────────── */

export interface ScanState {
  isScanning: boolean;
  isPaused: boolean;

  currentScan?: {
    type: ScanType;
    progress: number;
    scanned: number;
    total: number;
    currentPath?: string;
    elapsedMs: number;
    etaMs: number;
    findings: Finding[];
  };
}

/* ──────────────────────────────────────────────────────────
   PROGRESS EVENTS (UNIFIED + EXTENDED)
────────────────────────────────────────────────────────── */

export type ProgressEvent =
  | {
      type: 'progress';
      percent: number;
      scanned: number;
      total: number;
      currentPath?: string;
      elapsedMs?: number;
      etaMs?: number;
    }
  | {
      type: 'item';
      path: string;
      found?: Finding[];
      currentPath?: string;
      scanned?: number;
      total?: number;
    }
  | {
      type: 'complete';
      percent: number;
      scanned: number;
      total: number;
      found: Finding[];
      elapsedMs: number;
      etaMs?: number;
      message?: string;
    }
  | {
      type: 'paused';
      scanned: number;
      total: number;
    }
  | {
      type: 'resumed';
      scanned: number;
      total: number;
    }
  | {
      type: 'cancelled';
      scanned: number;
      total: number;
    }
  | {
      type: 'error';
      message: string;
    };

export type ProgressCallback = (event: ProgressEvent) => void;

/* ──────────────────────────────────────────────────────────
   STORAGE OPTIONS (from storage.ts)
────────────────────────────────────────────────────────── */

export interface StorageOptions {
  secure?: boolean;
  ttl?: number; // seconds
}

/* ──────────────────────────────────────────────────────────
   TYPE UTILITIES - Helper types for working with scan types
────────────────────────────────────────────────────────── */

// Map between ScanType and storage type strings
export type ScanTypeMap = {
  smart: 'smart-scan';
  deep: 'deep-scan';
  file: 'file-scan';
  network: 'network-scan';
};

// Map between ScanStatus and storage status strings
export type ScanStatusMap = {
  idle: 'pending';
  scanning: 'in_progress';
  paused: 'pending';
  completed: 'clean' | 'issues_found';
  cancelled: 'cancelled';
  error: 'failed';
};