// hooks/webshield/usePolicyManager.ts
import { PolicyService } from '@/services/webshield/PolicyService';
import { PolicyList } from '@/types/webshieldtypes';
import { useCallback, useEffect, useState } from 'react';

export function usePolicyManager() {
  const [policies, setPolicies] = useState<PolicyList>({ allowlist: [], blocklist: [] });
  const [loading, setLoading] = useState(true);

  const loadPolicies = useCallback(async () => {
    setLoading(true);
   try {      const policyList = await PolicyService.getPolicyList();
      setPolicies(policyList);
    } catch (error) {
      console.error('Failed to load policies:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPolicies();
  }, [loadPolicies]);

  const addToAllowlist = async (url: string) => {
    try {
      await PolicyService.allow(url);
      await loadPolicies();
    } catch (error) {
      console.error('Failed to add to allowlist:', error);
      throw error;
    }
  };
  const addToBlocklist = async (url: string) => {
    try {
      await PolicyService.block(url);
      await loadPolicies();
    } catch (error) {
      console.error('Failed to add to blocklist:', error);
      throw error;
    }
  };

  const removeDomain = async (domain: string) => {
    try {
      await PolicyService.remove(domain);
      await loadPolicies();
    } catch (error) {
      console.error('Failed to remove domain:', error);
      throw error;
    }
  };

  const allowOnce = async (url: string) => {
    try {
      await PolicyService.allowOnce(url);
      // Note: Not refreshing policies if this is a temporary permission
    } catch (error) {
      console.error('Failed to allow once:', error);
      throw error;
    }
  };
  return {
    policies,
    loading,
    addToAllowlist,
    addToBlocklist,
    removeDomain,
    allowOnce,
    refresh: loadPolicies,
  };
}