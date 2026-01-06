// types/index.ts

/**
 * Shared Types
 */
export type Platform = 'ios' | 'android';

/**
 * User Types
 */
export interface User {
  id: string;
  email: string;
  name?: string;
  authProvider: 'google' | 'apple' | 'email';
  createdAt: string; // ISO 8601 string
}
export interface AuthToken {
  token: string;
  refreshToken?: string;
  expiresIn: number;
}

/**
 * Device Types
 */
export interface Device {
  id: string;
  userId: string;
  deviceId: string;
  deviceName: string;
  platform: Platform;
  osVersion: string;
  appVersion: string;
  isActive: boolean;
  lastSeen: Date;
}

export interface AnonymousAuthResult {
  success: boolean;
  token: string;
  refreshToken: string;
  userId: string;
  isAnonymous: boolean;
  isOffline?: boolean;
}

export interface DeviceInfo {
  deviceId: string;
  deviceName: string;
  platform: Platform;
  osVersion: string;
  appVersion: string;
  model?: string;
  brand?: string;
}

export interface PushToken {
  id: string;
  deviceId: string;
  token: string;
  platform: 'fcm' | 'apns';
  isActive: boolean;
}

/**
 * Scanning Types
 */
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
  severity?: string;
  category?: string;
}

export interface ScanProgress {
  filesScanned: number;
  totalFiles: number;
  threatsFound: number;
  currentFile?: string;
}

export interface ScanLog {
  id: string;
  deviceId: string;
  scanType: 'quick' | 'full' | 'custom';
  status: 'in_progress' | 'completed' | 'failed' | 'cancelled';
  filesScanned: number;
  threatsFound: number;
  startedAt: Date;
  completedAt?: Date;
  duration?: number;
}

/**
 * Threat Types
 */
export interface ThreatSignature {
  id: string;
  type: 'hash' | 'package' | 'url' | 'behavior';
  signature: string;
  threatName: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'malware' | 'spyware' | 'adware' | 'trojan' | 'phishing' | 'other';
  description?: string;
  isActive: boolean;
  version: number;
  metadata?: Record<string, any>;
}

export interface HashCheckRequest {
  hashes: string[];
  deviceId: string;
}

export interface HashCheckResponse {
  results: {
    hash: string;
    isThreat: boolean;
    threatName?: string;
    severity?: string;
    category?: string;
  }[];
  scanned: number;
  threatsFound: number;
}

/**
 * Quarantine Types
 */
export interface Quarantine {
  id: string;
  deviceId: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  fileHash: string;
  threatName: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'quarantined' | 'restored' | 'deleted';
  storageKey?: string;
  storageUrl?: string;
  uploadedAt?: Date;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface SignedUploadUrl {
  uploadUrl: string;
  storageKey: string;
  expiresIn: number;
}

/**
 * Anti-Theft Types
 */
export interface AntiTheftCommand {
  id: string;
  deviceId: string;
  commandType: 'locate' | 'ring' | 'lock' | 'wipe';
  status: 'pending' | 'sent' | 'executed' | 'failed';
  issuedAt: Date;
  executedAt?: Date;
  metadata?: Record<string, any>;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: Date;
}

/**
 * Subscription Types
 */
export interface Subscription {
  id: string;
  userId: string;
  tier: 'free' | 'premium';
  status: 'active' | 'trial' | 'expired' | 'cancelled';
  platform: 'ios' | 'android' | 'web';
  platformSubId?: string;
  trialEndsAt?: Date;
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Product {
  productId: string;
  title: string;
  description: string;
  price: string;
  currency: string;
}

export interface PurchaseResult {
  productId: string;
  transactionId: string;
  receipt: string;
  signature?: string;
}

/**
 * Notification Types
 */
export interface NotificationPayload {
  type: 'threat' | 'scan_complete' | 'anti_theft' | 'update' | 'subscription' | 'system';
  title: string;
  body: string;
  data?: Record<string, any>;
  priority?: 'high' | 'normal';
  sound?: boolean;
  badge?: boolean;
}

export interface NotificationHistory {
  id: string;
  payload: NotificationPayload;
  receivedAt: Date;
  actionTaken?: string;
}

/**
 * Telemetry Types
 */
export interface TelemetryEvent {
  eventType: string;
  eventData: Record<string, any>;
  timestamp: Date;
}

export interface TelemetryLog {
  id: string;
  userId: string;
  eventType: string;
  eventData: Record<string, any>;
  timestamp: Date;
}

/**
 * Security & Performance Types
 */
export interface SecurityScore {
  score: number; // 0-100
  threatLevel: 'critical' | 'high' | 'medium' | 'low' | 'safe';
  threatsDetected: number;
  lastScan?: Date;
  issues: string[];
}

export interface PermissionInfo {
  appName: string;
  packageName: string;
  permissions: string[];
  riskyPermissions: string[];
  riskLevel: 'high' | 'medium' | 'low';
}

export interface StorageInfo {
  total: number;
  used: number;
  free: number;
}

export interface BatteryInfo {
  level: number;
  isCharging: boolean;
}

/**
 * API Response Types
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ApiError {
  code: string;
  message: string;
  statusCode: number;
  details?: Record<string, any>;
}

/**
 * Error Types
 */
export enum ErrorCode {
  NETWORK_ERROR = 'NETWORK_ERROR',
  AUTH_ERROR = 'AUTH_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  PERMISSION_ERROR = 'PERMISSION_ERROR',
  SERVER_ERROR = 'SERVER_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface AppError {
  code: ErrorCode;
  message: string;
  statusCode?: number;
  originalError?: Error;
}

/**
 * Utility Types
 */
export type AsyncFunction<T> = () => Promise<T>;
export type Callback<T> = (data: T) => void;
export type ErrorCallback = (error: AppError) => void;

/**
 * Feature Flags
 */
export interface FeatureFlags {
  quickScan: boolean;
  fullScan: boolean;
  quarantine: boolean;
  antiTheft: boolean;
  permissionsScanner: boolean;
  wifiScan: boolean;
  performanceTools: boolean;
  premiumFeatures: boolean;
}