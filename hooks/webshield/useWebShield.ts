// hooks/webshield/useWebShield.ts
import { WebShieldSettings, defaultWebShieldSettings } from '@/types/webshieldtypes';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';

const SETTINGS_KEY = 'webshield_settings';

export function useWebShield() {
  const [settings, setSettings] = useState<WebShieldSettings>(defaultWebShieldSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const stored = await SecureStore.getItemAsync(SETTINGS_KEY);
      if (stored) {
       const parsed = JSON.parse(stored);
       // Validate critical fields exist and have correct types
       
       if (parsed && typeof parsed.enabled === 'boolean') {
         setSettings({ ...defaultWebShieldSettings, ...parsed });
       }
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (updates: Partial<WebShieldSettings>) => {
    const previousSettings = settings;
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    
    try {
      await SecureStore.setItemAsync(SETTINGS_KEY, JSON.stringify(newSettings));
    } catch (error) {
      console.error('Failed to save settings:', error);
      // Rollback to previous state on failure
      setSettings(previousSettings);
      // Consider showing user-facing error notification here
    }
  };
  const toggleProtection = async () => {
    await updateSettings({ enabled: !settings.enabled });
  };

  return {
    settings,
    loading,
    updateSettings,
    toggleProtection,
  };
}