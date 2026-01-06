// services/scancentre/FileScanner.ts - COMPLETE UPDATED VERSION
import { createFinding } from '@/app/scancentre/Finding';
import { Finding } from '@/types/scancentretypes';
import { cacheDirectory, documentDirectory, getInfoAsync, readDirectoryAsync } from 'expo-file-system/legacy';
import * as SecurityWhitelist from './SecurityWhitelist';
import { VirusDatabase } from './VirusDatabase';

export interface FileNode {
  path: string;
  name: string;
  isDirectory: boolean;
  size?: number;
  children?: FileNode[];
  scanned?: boolean;
  threatLevel?: 'clean' | 'suspicious' | 'threat';
}

export class FileScanner {
  private scannedCount = 0;
  private totalCount = 0;
  private isCounting = false;
  private isPaused = false;

  private readonly SUSPICIOUS_LOCATIONS = [
    '/sdcard/Download',
    '/sdcard/Downloads', 
    '/sdcard/DCIM',
    '/cache',
    '/tmp'
  ];

  private readonly SYSTEM_DIRECTORIES = [
    '/system/app',
    '/system/priv-app',
    '/data/app',
    '/vendor/app'
  ];

  /**
   * Set pause state
   */
  setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  /**
   * Check if scanner is paused
   */
  isPausedState(): boolean {
    return this.isPaused;
  }

  private resolvePath(path: string): string {
    if (!path || typeof path !== 'string') return '';
    
    let normalized = path.trim();
    if (normalized.endsWith('/')) {
      normalized = normalized.slice(0, -1);
    }
    
    if (!normalized.startsWith('file://')) {
      normalized = `file://${normalized}`;
    }
    
    return normalized;
  }

  async buildFolderTree(rootPath: string, maxDepth: number = 5): Promise<FileNode> {
    const cleanPath = this.resolvePath(rootPath);

    const root: FileNode = {
      path: cleanPath,
      name: this.getFileName(cleanPath),
      isDirectory: true,
      children: [],
    };

    await this.buildTreeRecursive(root, 0, maxDepth);
    return root;
  }

  private async buildTreeRecursive(node: FileNode, depth: number, maxDepth: number): Promise<void> {
    if (depth >= maxDepth || this.isPaused) return;

    const cleanPath = this.resolvePath(node.path);

    try {
      const items = await readDirectoryAsync(cleanPath);

      for (const item of items) {
        if (this.isPaused) break;
        
        const itemPath = `${cleanPath}/${item}`;
        try {
          const info = await getInfoAsync(itemPath);
          if (!info.exists) continue;

          const child: FileNode = {
            path: itemPath,
            name: item,
            isDirectory: info.isDirectory,
            size: info.size,
            children: info.isDirectory ? [] : undefined,
          };

          if (child.isDirectory) {
            await this.buildTreeRecursive(child, depth + 1, maxDepth);
          }

          node.children!.push(child);
        } catch (e) {
          // Skip inaccessible files
        }
      }
    } catch (error) {
      console.error(`Error reading directory ${cleanPath}:`, error);
    }
  }

  async scanFolders(
    folders: string[],
    onProgress: (scanned: number, total: number, currentPath: string) => void,
    signal?: AbortSignal
  ): Promise<Finding[]> {
    this.scannedCount = 0;
    this.totalCount = 0;

    const findings: Finding[] = [];

    this.isCounting = true;
    for (const folder of folders) {
      if (signal?.aborted) break;
      await this.countFiles(this.resolvePath(folder), signal);
    }
    this.isCounting = false;

    for (const folder of folders) {
      if (signal?.aborted || this.isPaused) break;
      const sub = await this.scanFolderRecursive(
        this.resolvePath(folder),
        onProgress,
        signal
      );
      findings.push(...sub);
    }

    return findings;
  }

  private async countFiles(path: string, signal?: AbortSignal): Promise<void> {
    if (signal?.aborted || (this.isPaused && !this.isCounting)) return;
    
    try {
      const items = await readDirectoryAsync(path);

      for (const item of items) {
        if (signal?.aborted || (this.isPaused && !this.isCounting)) return;
        const itemPath = `${path}/${item}`;
        try {
          const info = await getInfoAsync(itemPath);
          if (!info.exists) continue;

          if (info.isDirectory) {
            await this.countFiles(itemPath, signal);
          } else {
            this.totalCount++;
          }
        } catch {}
      }
    } catch {
      // Skip inaccessible directories
    }
  }

  private async scanFolderRecursive(
    path: string,
    onProgress: (scanned: number, total: number, currentPath: string) => void,
    signal?: AbortSignal
  ): Promise<Finding[]> {
    const findings: Finding[] = [];

    if (signal?.aborted || this.isPaused) return findings;

    try {
      const items = await readDirectoryAsync(path);

      for (const item of items) {
        if (signal?.aborted || this.isPaused) break;

        const itemPath = `${path}/${item}`;

        try {
          const info = await getInfoAsync(itemPath);
          if (!info.exists) continue;

          if (info.isDirectory) {
            const sub = await this.scanFolderRecursive(itemPath, onProgress, signal);
            findings.push(...sub);
          } else {
            this.scannedCount++;
            onProgress(this.scannedCount, this.totalCount, itemPath);

            const threat = await this.analyzeFileForThreats(itemPath, item, info.size);
            if (threat) {
              findings.push(threat);
            }
          }
        } catch {
          // Skip files we can't access
        }
      }
    } catch (error) {
      console.error(`Error scanning folder ${path}:`, error);
    }

    return findings;
  }

  /**
   * ✅ FIXED VERSION: Deep threat analysis with corrected virus signature handling
   */
  private async analyzeFileForThreats(
    filePath: string,
    fileName: string,
    fileSize?: number
  ): Promise<Finding | null> {
    
    // Extract package name early
    let packageName: string | null = null;
    const isApk = fileName.toLowerCase().endsWith('.apk');
    
    if (isApk) {
      packageName = this.extractPackageFromPath(filePath);
    }

    // ============================================================
    // PHASE 0: ABSOLUTE WHITELIST CHECK (Highest Priority)
    // ============================================================
    
    // ✅ CHECK 1: VirusDatabase whitelist
    if (packageName && VirusDatabase.isLegitimateSystemPackage(packageName)) {
      console.log(`✅ WHITELISTED (VirusDB): ${packageName}`);
      return null;
    }

    // ✅ CHECK 2: SecurityWhitelist
    if (packageName && SecurityWhitelist.isLegitimate(packageName, filePath)) {
      console.log(`✅ WHITELISTED (SecurityWhitelist): ${packageName}`);
      return null;
    }

    // ============================================================
    // PHASE 1: SYSTEM PATH CHECKS (More Lenient)
    // ============================================================
    
    if (SecurityWhitelist.isSystemPath(filePath)) {
      // System files are safe unless they have EXPLICIT malware keywords
      const hasExplicitMalware = /\b(fake|virus|malware|trojan|payload|dropper|backdoor)\b/i.test(fileName);
      
      if (!hasExplicitMalware) {
        console.log(`✅ System path (no malware keywords): ${filePath}`);
        return null;
      }
      
      console.log(`⚠️ System file with malware keywords: ${fileName}`);
    }
    
    // ============================================================
    // PHASE 2: LEGITIMACY SCORE CHECK (FIXED)
    // ============================================================
    
    if (packageName) {
      const legitimacyScore = SecurityWhitelist.getLegitimacyScore(packageName, filePath);
      
      // ✅ FIXED: High legitimacy + virus signature = flag with priority
      if (legitimacyScore >= 70) {
        const virusSignature = VirusDatabase.isMaliciousFilename(fileName);
        if (virusSignature) {
          // Virus signature found in high-legitimacy app - flag immediately
          console.log(`🚨 Virus signature in high-legitimacy app: ${packageName}`);
          return createFinding(
            'file',
            filePath,
            fileName,
            'threat',
            virusSignature.name,
            virusSignature.description,
            {
              size: fileSize,
              threatScore: 85, // High score for virus in legitimate app
              legitimacyScore,
              hasVirusSignature: true,
              cvssScore: virusSignature.cvssScore || 0,
              packageName
            }
          );
        }
        // No virus signature - safe
        console.log(`✅ High legitimacy (${legitimacyScore}), no virus: ${packageName}`);
        return null;
      }

      // ✅ Medium legitimacy requires explicit threat evidence
      if (legitimacyScore >= 50) {
        const virusSignature = VirusDatabase.isMaliciousFilename(fileName);
        const suspiciousPattern = VirusDatabase.matchesSuspiciousPattern(fileName);
        
        if (!virusSignature && !suspiciousPattern) {
          console.log(`✅ Medium legitimacy (${legitimacyScore}), clean: ${packageName}`);
          return null;
        }
      }
    }

    // ============================================================
    // PHASE 3: THREAT ANALYSIS (Only for non-whitelisted files)
    // ============================================================
    
    const indicators = {
      hasVirusSignature: false,
      hasSuspiciousPattern: false,
      hasDangerousExtension: false,
      isInSuspiciousLocation: false,
      hasObfuscatedName: false,
      isHidden: false,
      cvssScore: 0,
      packageName: packageName || undefined
    };

    let threatName = '';
    let description = '';
    let minThreshold = 75; // Default threshold

    // 1. Virus signature check
    const virusSignature = VirusDatabase.isMaliciousFilename(fileName);
    if (virusSignature) {
      indicators.hasVirusSignature = true;
      indicators.cvssScore = virusSignature.cvssScore || 0;
      threatName = virusSignature.name;
      description = virusSignature.description;
      minThreshold = 60; // Lower threshold for explicit virus signatures
    }

    // 2. Suspicious patterns (non-system only)
    if (!SecurityWhitelist.isSystemPath(filePath)) {
      const suspiciousPattern = VirusDatabase.matchesSuspiciousPattern(fileName);
      if (suspiciousPattern) {
        indicators.hasSuspiciousPattern = true;
        if (!threatName) {
          threatName = 'Suspicious File Pattern';
          description = `Matches pattern: ${suspiciousPattern}`;
        }
      }
    }

    // 3. Dangerous extensions
    if (VirusDatabase.isDangerousExtension(fileName)) {
      indicators.hasDangerousExtension = true;
      
      const ext = this.getFileExtension(fileName);
      
      if (ext === '.apk') {
        if (SecurityWhitelist.isSystemPath(filePath)) {
          if (!indicators.hasVirusSignature) {
            return null;
          }
        } else if (!this.isSystemDirectory(filePath)) {
          if (packageName && SecurityWhitelist.hasValidPackageStructure(packageName)) {
            indicators.isInSuspiciousLocation = false;
          } else {
            indicators.isInSuspiciousLocation = true;
            if (!threatName) {
              threatName = 'APK in Suspicious Location';
              description = 'APK outside system directories';
            }
          }
        }
      }
    }

    // 4. File location
    if (this.isInSuspiciousLocation(filePath)) {
      indicators.isInSuspiciousLocation = true;
    }

    // 5. Obfuscated names (non-system only)
    if (!SecurityWhitelist.isSystemPath(filePath) && this.isObfuscatedName(fileName)) {
      indicators.hasObfuscatedName = true;
    }

    // 6. Hidden files
    if (fileName.startsWith('.') && !fileName.startsWith('..')) {
      indicators.isHidden = true;
    }

    // ============================================================
    // PHASE 4: THREAT SCORING & DECISION (ULTRA-CONSERVATIVE)
    // ============================================================
    
    const threatScore = VirusDatabase.calculateThreatScore(indicators);
    
    // System files need VERY high evidence
    if (SecurityWhitelist.isSystemPath(filePath)) {
      minThreshold = Math.max(minThreshold, 98); // Only flag with near-certainty
    }
    
    // Apps with legitimate package structure need higher threshold
    if (packageName && SecurityWhitelist.hasValidPackageStructure(packageName)) {
      const parts = packageName.split('.');
      if (parts.length >= 3) {
        minThreshold = Math.max(minThreshold, 80); // Require strong evidence
      }
    }
    
    // Final decision
    if (threatScore >= minThreshold) {
      // One more legitimacy check before flagging
      if (packageName && SecurityWhitelist.isLegitimate(packageName, filePath)) {
        console.log(`✅ FINAL WHITELIST CHECK PASSED: ${packageName}`);
        return null;
      }

      const threatLevel = threatScore >= 80 ? 'threat' : 'suspicious';
      
      console.log(`🚨 FLAGGED AS ${threatLevel.toUpperCase()}: ${fileName}`);
      console.log(`   Package: ${packageName || 'unknown'}`);
      console.log(`   Score: ${threatScore}`);
      console.log(`   Reason: ${threatName || 'Potential Threat'}`);
      
      return createFinding(
        'file',
        filePath,
        fileName,
        threatLevel,
        threatName || 'Potential Threat',
        description || 'File exhibits suspicious characteristics',
        {
          size: fileSize,
          threatScore,
          legitimacyScore: packageName ? SecurityWhitelist.getLegitimacyScore(packageName, filePath) : 0,
          ...indicators
        }
      );
    }

    console.log(`✅ CLEAN: ${fileName} (score: ${threatScore}, threshold: ${minThreshold})`);
    return null;
  }

  /**
   * Extract package name from APK file path
   */
  private extractPackageFromPath(path: string): string | null {
    if (!path) return null;

    // Format 1: /data/app/~~RANDOM~~/com.example.app-HASH/base.apk
    let match = path.match(/\/data\/app\/[^\/]+\/([^\/\-]+)/);
    if (match) return match[1];

    // Format 2: /data/app/com.example.app-HASH/base.apk
    match = path.match(/\/data\/app\/([^\/\-]+)/);
    if (match) return match[1];
    
    // Format 3: /data/data/com.example.app/
    match = path.match(/\/data\/data\/([^\/]+)/);
    if (match) return match[1];
    
    return null;
  }

  /**
   * Enhanced obfuscation detection
   */
  private isObfuscatedName(name: string): boolean {
    const nameWithoutExt = name.replace(/\.[^.]+$/, '');
    
    if (nameWithoutExt.length < 8) {
      return false;
    }
    
    // Check for random hex strings
    if (/^[a-f0-9]{32}$/i.test(nameWithoutExt) || /^[a-f0-9]{40}$/i.test(nameWithoutExt)) {
      return true;
    }
    
    // Check for random base64-style strings
    if (/^(?=.*[+/=])[a-zA-Z0-9+\/=]{20,}$/i.test(nameWithoutExt)) {
      return true;
    }
    
    // Check for excessive special characters
    const specialChars = (nameWithoutExt.match(/[^a-zA-Z0-9]/g) || []).length;
    if (specialChars > nameWithoutExt.length * 0.4) {
      return true;
    }
    
    // Check for excessive numbers
    const digits = (nameWithoutExt.match(/\d/g) || []).length;
    if (digits > nameWithoutExt.length * 0.6 && nameWithoutExt.length > 10) {
      return true;
    }
    
    // Check for random-looking strings (low vowel ratio)
    const vowels = (nameWithoutExt.match(/[aeiou]/gi) || []).length;
    const letters = (nameWithoutExt.match(/[a-z]/gi) || []).length;
    if (letters > 10 && vowels / letters < 0.15) {
      return true;
    }
    
    return false;
  }

  private isInSuspiciousLocation(path: string): boolean {
    return this.SUSPICIOUS_LOCATIONS.some(loc => path.includes(loc));
  }

  private isSystemDirectory(path: string): boolean {
    return this.SYSTEM_DIRECTORIES.some(dir => path.includes(dir));
  }

  getAccessiblePaths(): string[] {
    const paths: string[] = [];

    if (documentDirectory) {
      paths.push(this.resolvePath(documentDirectory));
    }
    if (cacheDirectory) {
      paths.push(this.resolvePath(cacheDirectory));
    }

    return paths;
  }

  private getFileName(path: string): string {
    return path.split('/').pop() || path;
  }

  private getFileExtension(fileName: string): string {
    const parts = fileName.split('.');
    return parts.length > 1 ? `.${parts.pop()?.toLowerCase()}` : '';
  }

  private formatBytes(bytes: number): string {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  }

  reset(): void {
    this.scannedCount = 0;
    this.totalCount = 0;
    this.isPaused = false;
  }
}