// hooks/webshield/useUrlScanner.ts
import { WebShieldService } from '@/services/webshield/WebShieldService';
import { ScanResult } from '@/types/webshieldtypes';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useUrlScanner() {
   const [scanning, setScanning] = useState(false);
   const [lastScan, setLastScan] = useState<ScanResult | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

   const scanUrl = useCallback(async (url: string): Promise<ScanResult> => {
    // Cancel any in-flight scan
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();
    const currentController = abortControllerRef.current;

     setScanning(true);
     try {
      const result = await WebShieldService.scanUrl(url, currentController.signal);      // Only update state if this scan wasn't aborted
      if (!currentController.signal.aborted) {
        setLastScan(result);
        return result;
      } else {
        throw new Error('Scan aborted');
      }     } finally {
     if (!currentController.signal.aborted) {
       setScanning(false);
      }
     }
   }, []);

   return {
     scanning,
     lastScan,
     scanUrl,
   };
 }