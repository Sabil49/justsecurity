// services/scancentre/ScanService.ts - UPDATED VERSION
import {
    Finding,
    ProgressCallback,
    ProgressEvent,
    ScanOptions,
    ScanResult,
    ScanStatus,
    ScanType,
} from '@/types/scancentretypes';
import { saveScanResult } from '@/utils/storage';
import { MovingAverage } from '@/utils/time';
import { AppScanner } from './AppScanner';
import { FileScanner } from './FileScanner';
import { NetworkInspector } from './NetworkInspector';

type ScanState = {
  status: ScanStatus;
  type: ScanType;
  startTime: number;
  scanned: number;
  total: number;
  findings: Finding[];
  pausedAt?: number;
  pausedScanned?: number;
};

export class ScanService {
  private fileScanner: FileScanner;
  private networkInspector: NetworkInspector;
  private appScanner: AppScanner;
  private currentScan: ScanState | null = null;
  private abortController: AbortController | null = null;
  private callbacks: Set<ProgressCallback> = new Set();
  private etaCalculator: MovingAverage = new MovingAverage(5);

  // Progress pacing configuration
  private readonly MIN_SCAN_DURATION_MS = 30000; // Minimum 30 seconds for comprehensive scan
  private readonly PROGRESS_UPDATE_INTERVAL_MS = 200; // Update every 200ms
  
  // Progress pacing state
  private actualProgress = 0; // Real scan progress (0-100)
  private displayProgress = 0; // What we show to user (0-100)
  private progressInterval: ReturnType<typeof setInterval> | null = null;
  private scanFindings: AnyFinding[] = []; // Store findings as they come in

  constructor() {
    this.fileScanner = new FileScanner();
    this.networkInspector = new NetworkInspector();
    this.appScanner = new AppScanner();
  }

  /**
   * Check if the current scan is paused
   */
  private isScanPaused(): boolean {
    return this.currentScan?.status === 'paused' || this.fileScanner.isPausedState();
  }

  /**
   * Subscribe to scan progress events
   */
  subscribe(callback: ProgressCallback): () => void {
    this.callbacks.add(callback);
    return () => {
      this.callbacks.delete(callback);
    };
  }

  /**
   * Start a new scan with real malware detection
   */
  async startScan(options: ScanOptions): Promise<string> {
   if (this.currentScan && (this.currentScan.status === 'scanning' || this.currentScan.status === 'paused')) {
      throw new Error('A scan is already in progress. Please cancel or resume the existing scan.');
     }

    const scanId = `scan_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    this.abortController = new AbortController();
    
    this.currentScan = {
      status: 'scanning',
      type: options.type,
      startTime: Date.now(),
      scanned: 0,
      total: 0,
      findings: [],
    };

    // Reset progress pacing
    this.actualProgress = 0;
    this.displayProgress = 0;
    this.scanFindings = [];

    // Ensure all scanners are not paused
    this.fileScanner.setPaused(false);
    this.appScanner.setPaused(false);
    this.networkInspector.setPaused(false);

    // Start smooth progress updater
    this.startProgressPacing();

    this.emit({
      type: 'progress',
      percent: 0,
      scanned: 0,
      total: 0,
      elapsedMs: 0,
      etaMs: this.MIN_SCAN_DURATION_MS,
    });

    // Run comprehensive scan asynchronously
    this.runScan(scanId, options).catch(error => {
      console.error('Scan error:', error);
      if (this.currentScan) {
        this.currentScan.status = 'error';
      }
      this.emit({
        type: 'error',
        message: error.message,
      });
      this.stopProgressPacing();
      this.cleanup();
    });

    return scanId;
  }

  /**
   * Start smooth progress pacing
   */
  private startProgressPacing(): void {
    this.stopProgressPacing();

    this.progressInterval = setInterval(() => {
      if (!this.currentScan || this.currentScan.status !== 'scanning') {
        this.stopProgressPacing();
        return;
      }

      const elapsedMs = Date.now() - this.currentScan.startTime;
      
      // Calculate minimum expected progress based on time elapsed
      const minProgressByTime = Math.min(
        (elapsedMs / this.MIN_SCAN_DURATION_MS) * 100,
        99
      );

      // Display progress is max of time-based and actual progress
      const targetProgress = Math.max(minProgressByTime, this.actualProgress);

      // Smoothly interpolate display progress
      if (this.displayProgress < targetProgress) {
        const increment = Math.max(0.5, (targetProgress - this.displayProgress) * 0.1);
        this.displayProgress = Math.min(this.displayProgress + increment, targetProgress);
      }

      // Calculate ETA
      const remainingProgress = 100 - this.displayProgress;
      const progressRate = this.displayProgress / elapsedMs;
      const etaMs = progressRate > 0 
        ? Math.max(remainingProgress / progressRate, 1000)
        : this.MIN_SCAN_DURATION_MS - elapsedMs;

      // Emit progress
      this.emit({
        type: 'progress',
        percent: Math.min(this.displayProgress, 99),
        scanned: this.currentScan.scanned,
        total: this.currentScan.total,
        currentPath: this.currentScan.total > 0 
          ? `Scanning item ${this.currentScan.scanned}/${this.currentScan.total}`
          : 'Initializing scan...',
        elapsedMs,
        etaMs: Math.max(etaMs, 1000),
      });

      // Emit any new findings
      if (this.scanFindings.length > 0) {
        const newFindings = this.scanFindings.splice(0);
        newFindings.forEach(finding => {
          this.emit({
            type: 'item',
            path: finding.path,
            found: [finding],
            currentPath: finding.path,
          });
        });
      }

    }, this.PROGRESS_UPDATE_INTERVAL_MS);
  }

  private stopProgressPacing(): void {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }

  /**
   * Pause scan - stops all scanning loops
   */
  pauseScan(): void {
    if (this.currentScan && this.currentScan.status === 'scanning') {
      this.currentScan.status = 'paused';
      this.currentScan.pausedAt = Date.now();
      this.currentScan.pausedScanned = this.currentScan.scanned;
      
      // ✅ FIXED: Propagate pause to all scanners
      this.fileScanner.setPaused(true);
      this.appScanner.setPaused(true);
      this.networkInspector.setPaused(true);

      this.stopProgressPacing();

      this.emit({
        type: 'paused',
        scanned: this.currentScan.scanned,
        total: this.currentScan.total,
      });
    }
  }

  /**
   * Resume scan
   */
  resumeScan(): void {
    if (this.currentScan && this.currentScan.status === 'paused') {
      this.currentScan.status = 'scanning';
      const pausedDuration = this.currentScan.pausedAt 
        ? Date.now() - this.currentScan.pausedAt 
        : 0;
      this.currentScan.startTime += pausedDuration;
      
      // ✅ FIXED: Resume all scanners
      this.fileScanner.setPaused(false);
      this.appScanner.setPaused(false);
      this.networkInspector.setPaused(false);

      this.startProgressPacing();

      this.emit({
        type: 'resumed',
        scanned: this.currentScan.scanned,
        total: this.currentScan.total,
      });
    }
  }

  /**
   * Cancel current scan
   */
  cancelScan(): void {
    if (this.currentScan) {
      this.abortController?.abort();
      this.currentScan.status = 'cancelled';
      
      // Reset all scanners pause state
      this.fileScanner.setPaused(false);
      this.appScanner.setPaused(false);
      this.networkInspector.setPaused(false);
      
      this.stopProgressPacing();
      
      this.emit({
        type: 'cancelled',
        scanned: this.currentScan.scanned,
        total: this.currentScan.total,
      });
      
      this.cleanup();
    }
  }

  /**
   * Get current scan state
   */
  getCurrentScan(): ScanState | null {
    return this.currentScan;
  }

  /**
   * Run comprehensive scan with real malware detection
   */
  private async runScan(scanId: string, options: ScanOptions): Promise<void> {
    if (!this.currentScan) return;

    try {
      let findings: Finding[] = [];

      switch (options.type) {
        case 'smart':
          findings = await this.runSmartScan(options);
          break;
        case 'deep':
          findings = await this.runDeepScan(options);
          break;
        case 'file':
          findings = await this.runFileScan(options);
          break;
        case 'network':
          findings = await this.runNetworkScan();
          break;
      }

      if (this.currentScan.status === 'cancelled') {
        return;
      }

      // Mark actual progress as complete
      this.actualProgress = 100;

      // Wait for display progress to catch up (increased timeout)
      await this.waitForDisplayProgress();

      this.stopProgressPacing();
      this.currentScan.status = 'completed';
      this.currentScan.findings = findings;

      const result: ScanResult = {
        id: scanId,
        type: this.mapScanType(options.type),
        status: findings.filter(f => f.threatLevel === 'threat' || f.threatLevel === 'suspicious').length > 0 
          ? 'issues_found' 
          : 'clean',
        startTime: this.currentScan.startTime,
        endTime: Date.now(),
        durationMs: Date.now() - this.currentScan.startTime,
        totalScanned: this.currentScan.scanned,
        threatsFound: findings.filter(f => f.threatLevel === 'threat').length,
        suspiciousFound: findings.filter(f => f.threatLevel === 'suspicious').length,
        findings,
      };

      await saveScanResult(result);

      this.emit({
        type: 'complete',
        percent: 100,
        scanned: result.totalScanned,
        total: result.totalScanned,
        found: findings,
        elapsedMs: result.durationMs,
      });

    } catch (error) {
      console.error('Scan error:', error);
      if (this.currentScan) {
        this.currentScan.status = 'error';
      }
      this.stopProgressPacing();
      this.emit({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      this.cleanup();
    }
  }

  /**
   * Smart scan - comprehensive virus/malware detection
   */
  private async runSmartScan(options: ScanOptions): Promise<Finding[]> {
    const findings: Finding[] = [];
    
    // Progress allocation:
    // 40% - App scanning
    // 40% - File scanning
    // 20% - Network scanning
    
    // 1. Scan installed applications for malware (40%)
    console.log('📱 Scanning installed applications...');
    const appFindings = await this.appScanner.scanInstalledApps(
      (current, total) => {
        this.currentScan!.scanned = current;
        this.currentScan!.total = total;
        this.actualProgress = (current / total) * 40; // 40% of progress
      }
    );
    findings.push(...appFindings);
    this.scanFindings.push(...appFindings);

    if (this.abortController?.signal.aborted || this.isScanPaused()) return findings;

    // 2. Scan files for viruses and malware (40%)
    console.log('📁 Scanning files for threats...');
    const paths = this.fileScanner.getAccessiblePaths();
    const baseProgress = 40;
    
    for (let i = 0; i < paths.length; i++) {
      if (this.abortController?.signal.aborted || this.isScanPaused()) break;
      
      const pathFindings = await this.fileScanner.scanFolders(
        [paths[i]],
        (scanned, total, currentPath) => {
          this.handleFileProgress(scanned, total, currentPath);
          // Add to base progress
          const fileProgress = baseProgress + (scanned / total) * 40 * (i + 1) / paths.length;
          this.actualProgress = Math.min(fileProgress, 80);
        },
        this.abortController?.signal
      );
      
      findings.push(...pathFindings);
      this.scanFindings.push(...pathFindings);
    }

    if (this.abortController?.signal.aborted || this.isScanPaused()) return findings;

    // 3. Scan network for threats (20%)
    console.log('📶 Scanning network security...');
    const networkFindings = await this.networkInspector.scanNetwork(
      (current, total) => {
        this.handleNetworkProgress(current, total);
        const networkProgress = 80 + (current / total) * 20;
        this.actualProgress = Math.min(networkProgress, 99);
      }
    );
    findings.push(...networkFindings);
    this.scanFindings.push(...networkFindings);

    return findings;
  }

  /**
   * Deep scan - exhaustive malware detection
   */
  private async runDeepScan(options: ScanOptions): Promise<AnyFinding[]> {
    const findings: AnyFinding[] = [];
    
    // Deep scan includes everything
    const smartFindings = await this.runSmartScan(options);
    findings.push(...smartFindings);
    
    return findings;
  }

  /**
   * File-only scan
   */
  private async runFileScan(options: ScanOptions): Promise<Finding[]> {
    if (!options.targetPaths || options.targetPaths.length === 0) {
      throw new Error('No target paths specified for file scan');
    }

    return await this.fileScanner.scanFolders(
      options.targetPaths,
      this.handleFileProgress.bind(this),
      this.abortController?.signal
    );
  }

  /**
   * Network-only scan
   */
  private async runNetworkScan(): Promise<Finding[]> {
    return await this.networkInspector.scanNetwork(
      this.handleNetworkProgress.bind(this)
    );
  }

  private handleFileProgress(scanned: number, total: number, currentPath: string): void {
    if (!this.currentScan) return;

    this.currentScan.scanned = scanned;
    this.currentScan.total = total;

    // Update actualProgress for standalone file scans
    if (this.currentScan.type === 'file' && total > 0) {
      this.actualProgress = (scanned / total) * 99;
    }
  }

  private handleNetworkProgress(current: number, total: number): void {
    if (!this.currentScan) return;

    this.currentScan.scanned = current;
    this.currentScan.total = total;

    // Update actualProgress for standalone network scans
    if (this.currentScan.type === 'network' && total > 0) {
      this.actualProgress = (current / total) * 99;
    } 
  }

  /**
   * ✅ FIXED: Increased timeout and better handling
   */
  private async waitForDisplayProgress(): Promise<void> {
    return new Promise<void>((resolve) => {
      const checkProgress = setInterval(() => {
        if (this.displayProgress >= 99 || !this.progressInterval) {
          clearInterval(checkProgress);
          resolve();
        }
      }, 100);
      
      // ✅ Increased timeout from 5s to 10s
      setTimeout(() => {
        clearInterval(checkProgress);
        console.log(`Progress wait timeout - display: ${this.displayProgress}%, actual: ${this.actualProgress}%`);
        resolve();
      }, 10000);
    });
  }

  private emit(event: ProgressEvent): void {
    this.callbacks.forEach(callback => callback(event));
  }

  /**
   * Map internal ScanType to storage ScanResult type
   */
  private mapScanType(type: ScanType): 'deep-scan' | 'file-scan' | 'network-scan' | 'smart-scan' {
    switch (type) {
      case 'smart':
        return 'smart-scan';
      case 'deep':
        return 'deep-scan';
      case 'file':
        return 'file-scan';
      case 'network':
        return 'network-scan';
      default:
        return 'smart-scan';
    }
  }

  private cleanup(): void {
    this.stopProgressPacing();
    this.etaCalculator.reset();
    this.fileScanner.reset();
    this.appScanner.reset();
    this.networkInspector.reset();
    this.abortController = null;
    this.actualProgress = 0;
    this.displayProgress = 0;
    this.scanFindings = [];
  }
}

// Singleton instance
export const scanService = new ScanService();