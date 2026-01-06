// services/AutoScanService.ts
import * as BackgroundFetch from "expo-background-fetch";
import * as Battery from "expo-battery";
import * as Crypto from 'expo-crypto';
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import * as TaskManager from "expo-task-manager";
import { ScanResult, scanService } from "./ScanService";

/* -------------------- Types -------------------- */

export type ScanSchedule = "daily" | "weekly" | "monthly";

export interface AutoScanSettings {
  enabled: boolean;
  schedule: ScanSchedule;
  scanOnBattery: boolean;
  deepScan: boolean;
  notifyOnThreats: boolean;
  lastScanTime?: string;
  nextScheduledScan?: string;
}

export interface ScanHistory {
  id: string;
  timestamp: string;
  scanType: "quick" | "full";
  filesScanned: number;
  threatsFound: number;
  duration: number;
  triggeredBy: "manual" | "scheduled";
}

/* -------------------- Constants -------------------- */

const STORAGE_KEY = "auto_scan_settings";
const HISTORY_KEY = "scan_history";
const BACKGROUND_TASK_NAME = "BACKGROUND_SCAN_TASK";
const MAX_HISTORY_ITEMS = 50;

// Schedule intervals in seconds
const SCHEDULE_INTERVALS = {
  daily: 24 * 60 * 60, // 24 hours
  weekly: 7 * 24 * 60 * 60, // 7 days
  monthly: 30 * 24 * 60 * 60, // 30 days
};

/* -------------------- Notification Configuration -------------------- */

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/* -------------------- Background Task Definition -------------------- */

TaskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
  try {
    console.log("[BACKGROUND_SCAN] Task started");
    
    const settings = await autoScanService.loadSettings();
    if (!settings?.enabled) {
      console.log("[BACKGROUND_SCAN] Auto-scan disabled, skipping");
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    // Check battery level if required
    if (!settings.scanOnBattery) {
      const batteryLevel = await Battery.getBatteryLevelAsync();
      const batteryState = await Battery.getBatteryStateAsync();
      
      if (batteryState !== Battery.BatteryState.CHARGING && batteryLevel < 0.3) {
        console.log("[BACKGROUND_SCAN] Battery too low, postponing scan");
        await autoScanService.sendNotification(
          "Scan Postponed",
          "Battery level too low. Scan will run when device is charging.",
          "low_battery"
        );
        return BackgroundFetch.BackgroundFetchResult.NoData;
      }
    }

    // Perform the scan with timeout to avoid iOS limits
    const scanPromise = autoScanService.performBackgroundScan(settings.deepScan);
    const timeoutPromise = new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 25000)); // 25s timeout
    
    const scanResult = await Promise.race([scanPromise, timeoutPromise]);
    
    if (scanResult === 'timeout') {
      console.log("[BACKGROUND_SCAN] Scan timed out due to iOS background time limits");
      await autoScanService.sendNotification(
        "Scan Timed Out",
        "Background scan took too long and was aborted to comply with iOS limits.",
        "timeout"
      );
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }
    
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error("[BACKGROUND_SCAN] Error:", error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

/* -------------------- AutoScanService Class -------------------- */

class AutoScanService {
  private isInitialized = false;

  /* -------------------- Initialization -------------------- */

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Request notification permissions
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        console.warn("[AutoScan] Notification permission not granted");
      }

      // Load existing settings and register if enabled
      const settings = await this.loadSettings();
      if (settings?.enabled) {
        await this.registerBackgroundTask(settings.schedule);
      }

      this.isInitialized = true;
      console.log("[AutoScan] Service initialized");
    } catch (error) {
      console.error("[AutoScan] Initialization error:", error);
    }
  }

  /* -------------------- Settings Management -------------------- */

  async saveSettings(settings: AutoScanSettings): Promise<void> {
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(settings));
  }

  async loadSettings(): Promise<AutoScanSettings | null> {
    const json = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!json) return null;

    try {
      return JSON.parse(json) as AutoScanSettings;
    } catch {
      return null;
    }
  }

  async getDefaultSettings(): Promise<AutoScanSettings> {
    return {
      enabled: false,
      schedule: "daily",
      scanOnBattery: false,
      deepScan: false,
      notifyOnThreats: true,
    };
  }

  /* -------------------- Enable/Disable Auto-Scan -------------------- */

  async enableAutoScan(settings: Omit<AutoScanSettings, "enabled">): Promise<boolean> {
   try {
     const fullSettings: AutoScanSettings = {
       ...settings,
       enabled: true,
       nextScheduledScan: this.calculateNextScanTime(settings.schedule),
     };

    // Register task first to ensure it succeeds before saving settings
    await this.registerBackgroundTask(settings.schedule);
    await this.saveSettings(fullSettings);

     // Send confirmation notification
     await this.sendNotification(
       "Auto-Scan Enabled",
       `Your device will be scanned ${settings.schedule}. Next scan: ${this.formatScanTime(fullSettings.nextScheduledScan!)}`,
       "scan_enabled"
     );

     console.log("[AutoScan] Enabled with settings:", fullSettings);
     return true;
   } catch (error) {
     console.error("[AutoScan] Enable error:", error);
     return false;
   }
 }

  async disableAutoScan(): Promise<boolean> {
    try {
      const settings = await this.loadSettings();
      if (settings) {
        settings.enabled = false;
        await this.saveSettings(settings);
      }

      await this.unregisterBackgroundTask();

      await this.sendNotification(
        "Auto-Scan Disabled",
        "Automatic scanning has been turned off",
        "scan_disabled"
      );

      console.log("[AutoScan] Disabled");
      return true;
    } catch (error) {
      console.error("[AutoScan] Disable error:", error);
      return false;
    }
  }

  /* -------------------- Background Task Management -------------------- */

  async registerBackgroundTask(schedule: ScanSchedule): Promise<void> {
    try {
      // Unregister existing task first
      await this.unregisterBackgroundTask();

      const interval = SCHEDULE_INTERVALS[schedule];

      // ✅ FIXED: Use new API without deprecated parameters
      await BackgroundFetch.registerTaskAsync(BACKGROUND_TASK_NAME, {
        minimumInterval: interval,
        // Removed deprecated options: stopOnTerminate, startOnBoot
      });

      console.log(`[AutoScan] Background task registered with ${schedule} schedule`);
    } catch (error) {
      console.error("[AutoScan] Register task error:", error);
      throw error;
    }
  }

  async unregisterBackgroundTask(): Promise<void> {
    try {
      const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME);
      if (isRegistered) {
        // ✅ FIXED: Use BackgroundFetch.unregisterTaskAsync for consistency
        await BackgroundFetch.unregisterTaskAsync(BACKGROUND_TASK_NAME);
        console.log("[AutoScan] Background task unregistered");
      }
    } catch (error) {
      console.error("[AutoScan] Unregister task error:", error);
    }
  }

  /* -------------------- Scan Execution -------------------- */

  async performBackgroundScan(deepScan: boolean): Promise<void> {
    const startTime = Date.now();
    let results: ScanResult[] = [];
    let threatsFound = 0;

    try {
      await this.sendNotification(
        "Scanning Device",
        "Automatic security scan in progress...",
        "scan_started"
      );

      // Perform scan based on settings
      if (deepScan) {
        results = await scanService.fullScan();
      } else {
        results = await scanService.quickScan();
      }

      threatsFound = results.filter((r) => r.isThreat).length;
      const duration = Date.now() - startTime;

      // Save to history
      await this.addToHistory({
        id: Crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        scanType: deepScan ? "full" : "quick",
        filesScanned: results.length,
        threatsFound,
        duration,
        triggeredBy: "scheduled",
      });

      // Update last scan time
      const settings = await this.loadSettings();
      if (settings) {
        settings.lastScanTime = new Date().toISOString();
        settings.nextScheduledScan = this.calculateNextScanTime(settings.schedule);
        await this.saveSettings(settings);
      }

      // Send result notification
      if (threatsFound > 0 && settings?.notifyOnThreats) {
        await this.sendNotification(
          "⚠️ Threats Detected",
          `Found ${threatsFound} threat${threatsFound > 1 ? "s" : ""} on your device. Tap to review.`,
          "threats_found",
          { threatsFound: threatsFound.toString() }
        );
      } else {
        await this.sendNotification(
          "✓ Scan Complete",
          `Your device is secure. Scanned ${results.length} files.`,
          "scan_complete"
        );
      }

      console.log(`[AutoScan] Completed: ${results.length} files, ${threatsFound} threats, ${duration}ms`);
    } catch (error) {
      console.error("[AutoScan] Scan error:", error);
      
      await this.sendNotification(
        "Scan Failed",
        "Automatic scan encountered an error. Please run a manual scan.",
        "scan_error"
      );
    }
  }

  /* -------------------- Manual Scan Trigger -------------------- */

  async triggerManualScan(deepScan: boolean = false): Promise<ScanResult[]> {
    const startTime = Date.now();
    try {
      const results = deepScan 
        ? await scanService.fullScan() 
        : await scanService.quickScan();
      
      const threatsFound = results.filter((r) => r.isThreat).length;
      const duration = Date.now() - startTime;

      await this.addToHistory({
        id: `${Date.now()}-${Math.random().toString(36).substring(7)}`,
        timestamp: new Date().toISOString(),
        scanType: deepScan ? "full" : "quick",
        filesScanned: results.length,
        threatsFound,
        duration,
        triggeredBy: "scheduled",
      });
      return results;
    } catch (error) {
      console.error("[AutoScan] Manual scan error:", error);
      throw error;
    }
  }
  /* -------------------- Scan History -------------------- */

  async addToHistory(scan: ScanHistory): Promise<void> {
    try {
      const history = await this.getScanHistory();
      history.unshift(scan);

      // Keep only last MAX_HISTORY_ITEMS
      const trimmed = history.slice(0, MAX_HISTORY_ITEMS);
      
      await SecureStore.setItemAsync(HISTORY_KEY, JSON.stringify(trimmed));
    } catch (error) {
      console.error("[AutoScan] Add to history error:", error);
    }
  }

  async getScanHistory(): Promise<ScanHistory[]> {
    try {
      const json = await SecureStore.getItemAsync(HISTORY_KEY);
      return json ? JSON.parse(json) : [];
    } catch {
      return [];
    }
  }

  async clearHistory(): Promise<void> {
    await SecureStore.deleteItemAsync(HISTORY_KEY);
  }

  /* -------------------- Notifications -------------------- */

  async sendNotification(
    title: string,
    body: string,
    identifier: string,
    data?: Record<string, string>
  ): Promise<void> {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data || {},
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Send immediately
      });
    } catch (error) {
      console.error("[AutoScan] Notification error:", error);
    }
  }

  /* -------------------- Utility Functions -------------------- */

  calculateNextScanTime(schedule: ScanSchedule): string {
    const now = new Date();
    let next = new Date(now);

    switch (schedule) {
      case "daily":
        next.setDate(next.getDate() + 1);
        next.setHours(2, 0, 0, 0); 
        break;
      case "weekly":
        next.setDate(next.getDate() + 7);
        next.setHours(2, 0, 0, 0);
        break;
      case "monthly":
        next.setDate(next.getDate() + 30);
        next.setHours(2, 0, 0, 0);
        break;
    }
    return next.toISOString();
  }

  formatScanTime(isoString: string): string {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 1) return `in ${diffDays} days`;
    if (diffHours > 1) return `in ${diffHours} hours`;
    return "soon";
  }

  async getDeviceInfo(): Promise<string> {
    return `${Device.modelName || "Unknown"} (${Device.osName} ${Device.osVersion})`;
  }

  /* -------------------- Status Check -------------------- */

  async getStatus(): Promise<{
    enabled: boolean;
    lastScan?: string;
    nextScan?: string;
    scansPastWeek: number;
    totalThreatsFound: number;
  }> {
    const settings = await this.loadSettings();
    const history = await this.getScanHistory();

    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentScans = history.filter((s) => new Date(s.timestamp).getTime() > weekAgo);
    const totalThreats = history.reduce((sum, s) => sum + s.threatsFound, 0);

    return {
      enabled: settings?.enabled || false,
      lastScan: settings?.lastScanTime,
      nextScan: settings?.nextScheduledScan,
      scansPastWeek: recentScans.length,
      totalThreatsFound: totalThreats,
    };
  }
}

/* -------------------- Export -------------------- */

export const autoScanService = new AutoScanService();
export default autoScanService;