// services/scancentre/AppScanner.ts
import { createFinding } from '@/app/scancentre/Finding';
import { Finding } from '@/types/scancentretypes';
import * as Application from 'expo-application';
import { NativeModules, Platform } from 'react-native';
import { VirusDatabase } from './VirusDatabase';

const { AppManagerModule } = NativeModules;

interface InstalledApp {
  packageName: string;
  appName: string;
  versionName?: string;
  versionCode?: number;
  installTime?: number;
  updateTime?: number;
  isSystemApp: boolean;
}

export class AppScanner {
  private isPaused = false;

  // Trusted system app package prefixes
  private readonly TRUSTED_SYSTEM_PREFIXES = [
    'com.android.',
    'com.google.',
    'android.',
    'system.',
    'com.samsung.',
    'com.huawei.',
    'com.xiaomi.',
    'com.oppo.',
    'com.vivo.',
    'com.oneplus.',
    'com.lge.', // LG
    'com.sony.',
    'com.motorola.',
    'com.htc.',
    'com.nokia.',
    'com.blackberry.',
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

  /**
   * Reset scanner state
   */
  reset(): void {
    this.isPaused = false;
  }

  /**
   * Redact package name for logging to avoid leaking sensitive information
   * TODO: Document log retention and privacy compliance per GDPR/CCPA
   * Only show full package names in development environment
   */
  private redactPackageName(packageName: string): string {
    if (__DEV__) {
      return packageName;
    }
    // In production, redact to prevent identification
    const parts = packageName.split('.');
    if (parts.length > 2) {
      return `${parts.slice(0, -1).join('.')}.*`;
    }
    return '*'.repeat(packageName.length);
  }

  /**
   * Scan installed applications for malware
   */
  async scanInstalledApps(
    onProgress: (current: number, total: number) => void
  ): Promise<Finding[]> {
    const findings: Finding[] = [];
    
    try {
      // Get list of installed apps
      const apps = await this.getInstalledApplications();
      const total = apps.length;

      for (let i = 0; i < apps.length; i++) {
        if (this.isPaused) break;
        
        onProgress(i + 1, total);
        
        const app = apps[i];
        const threat = await this.analyzeApp(app);
        
        if (threat) {
          findings.push(threat);
        }
        
        // Small delay to allow UI updates
        await this.delay(50);
      }
    } catch (error) {
      console.error('Error scanning apps:', error);
    }

    return findings;
  }

  /**
   * Get list of installed applications using native module
   */
  private async getInstalledApplications(): Promise<InstalledApp[]> {
    const apps: InstalledApp[] = [];

    try {
      // Check if native module is available (Android only)
      if (Platform.OS !== 'android') {
        console.warn('App scanning only available on Android');
        return this.getFallbackAppList();
      }

      if (!AppManagerModule) {
        console.warn('AppManagerModule not available, falling back to basic detection');
        return this.getFallbackAppList();
      }

      // Get installed apps from native module
      console.log('Fetching installed apps from native module...');
      const installedApps = await AppManagerModule.getInstalledApps();
      
      if (Array.isArray(installedApps)) {
        for (const app of installedApps) {
          apps.push({
            packageName: app.packageName || 'unknown',
            appName: app.appName || 'Unknown App',
            versionName: app.versionName,
            versionCode: app.versionCode,
            installTime: app.installTime,
            updateTime: app.updateTime,
            isSystemApp: app.isSystemApp || false
          });
        }
      }

      console.log(`Successfully fetched ${apps.length} installed apps`);
    } catch (error) {
      console.error('Error getting installed apps from native module:', error);
      // Fallback to basic detection
      return this.getFallbackAppList();
    }

    return apps;
  }

  /**
   * Fallback method if native module is unavailable
   * Returns at least the current app info
   */
  private async getFallbackAppList(): Promise<InstalledApp[]> {
    const apps: InstalledApp[] = [];

    try {
      // Current app info
      const currentPackage = Application.applicationId || 'unknown';
      const currentName = Application.applicationName || 'Unknown App';
      
      apps.push({
        packageName: currentPackage,
        appName: currentName,
        versionName: Application.nativeApplicationVersion || undefined,
        versionCode: Application.nativeBuildVersion ? (() => {
          const parsed = parseInt(Application.nativeBuildVersion, 10);
          return isNaN(parsed) ? undefined : parsed;
        })() : undefined,        isSystemApp: false
      });

      console.log('Using fallback app detection (native module not available)');
    } catch (error) {
      console.error('Error in fallback app detection:', error);
    }

    return apps;
  }

  /**
   * Check if package is a trusted system package
   */
  private isTrustedSystemPackage(packageName: string): boolean {
    return this.TRUSTED_SYSTEM_PREFIXES.some(prefix => packageName.startsWith(prefix));
  }

  /**
   * Analyze app for malicious behavior
   */
  private async analyzeApp(app: InstalledApp): Promise<Finding | null> {
    // Skip trusted system apps
    if (app.isSystemApp && this.isTrustedSystemPackage(app.packageName)) {
      console.info(`[AppScanner] Skipping trusted system app: ${this.redactPackageName(app.packageName)}`);
      return null;
    }

    // Log warning for untrusted system apps
    if (app.isSystemApp && !this.isTrustedSystemPackage(app.packageName)) {
      console.warn(`[AppScanner] System app not in trusted list, scanning anyway: ${this.redactPackageName(app.packageName)}`);
    }

    let threatLevel: 'threat' | 'suspicious' | 'clean' = 'clean';
    let threatName = '';
    let description = '';
    let reasons: string[] = [];

    // 1. Check against known malicious apps database
    const knownMalware = VirusDatabase.isMaliciousApp(app.packageName, app.appName);
    if (knownMalware) {
      threatLevel = 'threat';
      threatName = knownMalware.name || app.appName;
      description = knownMalware.description;
      reasons.push(`Known malware: ${knownMalware.description}`);
    }

    // 2. Check for suspicious package names
    if (VirusDatabase.isSuspiciousPackage(app.packageName)) {
      if (threatLevel !== 'threat') {
        threatLevel = 'suspicious';
      }
      threatName = threatName || 'Suspicious App Package';
      reasons.push('Package name exhibits suspicious patterns');
    }

    // 3. Check for fake system apps
    if (this.isFakeSystemApp(app.packageName, app.appName)) {
      threatLevel = 'threat';
      threatName = 'Fake System App';
      description = 'App impersonating legitimate system application';
      reasons.push('Impersonates system application');
    }

    // 4. Check for common malware indicators in app name
    if (this.hasMalwareIndicators(app.appName)) {
      if (threatLevel === 'clean') {
        threatLevel = 'suspicious';
      }
      reasons.push('App name contains malware-related terms');
    }

    // 5. Check for suspicious naming patterns
    if (this.hasSuspiciousNaming(app.appName, app.packageName)) {
      if (threatLevel === 'clean') {
        threatLevel = 'suspicious';
      }
      reasons.push('Unusual naming pattern detected');
    }

    // If any threats found, create finding
    if (threatLevel !== 'clean') {
      return createFinding(
        'app',
        app.packageName,
        app.appName,
        threatLevel,
        threatName || 'Potentially Unwanted Application',
        description || reasons.join('; '),
        {
          packageName: app.packageName,
          versionName: app.versionName,
          versionCode: app.versionCode,
          reasons
        }
      );
    }

    return null;
  }

  /**
   * Check if app is impersonating a system app
   */
  private isFakeSystemApp(packageName: string, appName: string): boolean {
    const systemKeywords = [
      'android.system',
      'com.android.system',
      'com.google.android',
      'system settings',
      'system update'
    ];

    const lowerPackage = packageName.toLowerCase();
    const lowerName = appName.toLowerCase();

    // Check if trying to look like system app but not from legitimate source
    for (const keyword of systemKeywords) {
      if (lowerPackage.includes(keyword) || lowerName.includes(keyword)) {
        // Not from Google or Samsung = fake
        if (!lowerPackage.startsWith('com.google.') && 
            !lowerPackage.startsWith('com.android.') &&
            !lowerPackage.startsWith('com.samsung.')) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Check for malware indicators in app name
   */
  private hasMalwareIndicators(appName: string): boolean {
    const malwareTerms = [
      'hack', 'crack', 'cheat', 'mod', 'fake',
      'trojan', 'virus', 'malware', 'spy',
      'unlock', 'generator', 'free gems'
    ];

    const lowerName = appName.toLowerCase();
    return malwareTerms.some(term => lowerName.includes(term));
  }

  /**
   * Check for suspicious naming patterns
   */
  private hasSuspiciousNaming(appName: string, packageName: string): boolean {
    // Very short app names (< 3 chars)
    if (appName.length < 3) {
      return true;
    }

    // App name all numbers
    if (/^\d+$/.test(appName)) {
      return true;
    }

    // Package name mismatch with app name
    // e.g., app "Facebook" but package "com.xyz.randomapp"
    const appWords = appName.toLowerCase().split(/\s+/);
    const hasMatch = appWords.some(word => 
      word.length > 3 && packageName.toLowerCase().includes(word)
    );

    if (appWords.length > 1 && !hasMatch) {
      return true;
    }

    // Excessive special characters in name
    const specialChars = (appName.match(/[^a-zA-Z0-9\s]/g) || []).length;
    if (specialChars > appName.length * 0.3) {
      return true;
    }

    return false;
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}