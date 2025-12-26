// hooks/scancentre/useScanHistory.ts
import { ScanHistoryItem, ScanResult } from '@/types/scancentretypes';
import {
  clearScanHistory,
  deleteScanResult,
  getScanHistory,
  getScanResult,
} from '@/utils/storage';
import { useCallback, useEffect, useState } from 'react';

export const useScanHistory = () => {
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getScanHistory();
      setHistory(data);
    } catch (err) {
      console.error('[LOAD_HISTORY_ERROR]', err);
      setError(err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadScanResult = useCallback(async (id: string): Promise<ScanResult | null> => {
    try {
      return await getScanResult(id);
    } catch (err) {
      console.error('[LOAD_SCAN_RESULT_ERROR]', err);
      setError(err instanceof Error ? err.message : 'Failed to load scan result');
      return null;
    }
  }, []);

  const deleteScan = useCallback(async (id: string) => {
    try {
      console.log('[DELETE_SCAN] Deleting scan:', id);
      await deleteScanResult(id);
      
      // Immediately update local state
      setHistory(prev => prev.filter(item => item.id !== id));
      
      // Then reload from storage to ensure consistency
      await loadHistory();
      
      console.log('[DELETE_SCAN] Successfully deleted:', id);
    } catch (err) {
      console.error('[DELETE_SCAN_ERROR]', err);
      setError(err instanceof Error ? err.message : 'Failed to delete scan');
      // Reload history to restore correct state
      await loadHistory();
    }
  }, [loadHistory]);

  const clearAll = useCallback(async () => {
    try {
      console.log('[CLEAR_ALL] Clearing all history');
      await clearScanHistory();
      
      // Immediately update local state
      setHistory([]);
      
      // Reload to confirm
      await loadHistory();
      
      console.log('[CLEAR_ALL] Successfully cleared all history');
    } catch (err) {
      console.error('[CLEAR_ALL_ERROR]', err);
      setError(err instanceof Error ? err.message : 'Failed to clear history');
      // Reload history to restore correct state
      await loadHistory();
    }
  }, [loadHistory]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return {
    history,
    loading,
    error,
    loadHistory,
    loadScanResult,
    deleteScan,
    clearAll,
  };
};