// modules/PackageManagerModule.ts
// ⚠️ PRIVACY NOTICE: This module handles sensitive PII (installed apps and permissions).
// Collection requires explicit user consent and is subject to GDPR/CCPA compliance.
// See Privacy Policy: https://justsecurity.com/privacy
// Data retention: 30 days max, opt-out available in settings.
// Never log or transmit app data without encryption and user consent.

import { NativeModules, Platform } from "react-native";
import { storage } from "../utils/storage";

const { PackageManagerModule } = NativeModules;

if (!PackageManagerModule) {
  throw new Error('PackageManagerModule is not available. Ensure the native module is properly linked.');
}
export interface NativeAppInfo {
  appName: string;
  packageName: string;
  permissions: string[];
}

export default {
  /**
   * Get installed apps with privacy controls
   * @param consentToken - Required consent token from user
   * @returns Promise<NativeAppInfo[]> - Only if consent and permissions are granted
   */
  async getInstalledApps(consentToken: string): Promise<NativeAppInfo[]> {
    // Check explicit user consent
    const storedConsent = await storage.getItem('appScanConsent') as string;
    if (!storedConsent || storedConsent !== consentToken) {
      throw new Error('User consent required for app scanning. See Privacy Policy.');
    }
    // Fetch data (ensure native module doesn't log sensitive data)
    let apps: NativeAppInfo[];
    try {
      apps = await PackageManagerModule.getInstalledApps();
    } catch (error) {
      if (Platform.OS === 'android' && Platform.Version >= 30 && 
          error instanceof Error && error.message.includes('package visibility')) {
        throw new Error('QUERY_ALL_PACKAGES permission must be declared in AndroidManifest.xml for Android 11+ to query installed apps.');
      }
      throw error;
    }
    // Never log app details in production
    if (__DEV__) {
      console.log(`[PackageManager] Retrieved ${apps.length} apps with consent`);
    }

    return apps;
  },
};
