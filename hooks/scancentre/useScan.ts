// hooks/scancentre/useScan.ts
import { scanService } from '@/services/scancentre/ScanService';
import {
  Finding,
  ProgressEvent,
  ScanOptions
} from '@/types/scancentretypes';
import { useCallback, useEffect, useRef, useState } from 'react';

export const useScan = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scanned, setScanned] = useState(0);
  const [total, setTotal] = useState(0);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [etaMs, setEtaMs] = useState(0);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [scanId, setScanId] = useState<string | null>(null);

  const unsubscribeRef = useRef<(() => void) | null>(null);
  const hasStartedRef = useRef(false);
  const progressThrottleRef = useRef<number>(0);

  const handleProgress = useCallback((event: ProgressEvent) => {
    switch (event.type) {
      case 'progress':
        const newProgress = event.percent || 0;
        const now = Date.now();
        
        if (now - progressThrottleRef.current >= 100) {
          progressThrottleRef.current = now;
          setProgress(newProgress);
          setScanned(event.scanned || 0);
          setTotal(event.total || 0);
          setCurrentPath(event.currentPath || '');
          setElapsedMs(event.elapsedMs || 0);
          setEtaMs(event.etaMs || 0);
        }
        break;

      case 'item':
        if (event.found) {
          setFindings(prev => [...prev, ...event.found!]);
        }
        break;

      case 'complete':
        setIsScanning(false);
        setIsPaused(false);
        setProgress(100);
        if (event.found) {
          setFindings(prev => {
            const existingMap = new Map(prev.map(f => [f.id, f]));
            event.found!.forEach(finding => existingMap.set(finding.id, finding));
            return Array.from(existingMap.values());
          });
        }
        hasStartedRef.current = false;
        break;

      case 'paused':
        setIsPaused(true);
        setIsScanning(false);
        break;

      case 'resumed':
        setIsPaused(false);
        setIsScanning(true);
        break;

      case 'cancelled':
        setIsScanning(false);
        setIsPaused(false);
        hasStartedRef.current = false;
        break;

      case 'error':
        setIsScanning(false);
        setIsPaused(false);
        setError(event.message || 'An error occurred during scanning');
        hasStartedRef.current = false;
        break;
    }
  }, []);

  useEffect(() => {
    unsubscribeRef.current = scanService.subscribe(handleProgress);

    return () => {
      unsubscribeRef.current?.();
    };
  }, [handleProgress]);

  const startScan = useCallback(async (options: ScanOptions) => {
    if (hasStartedRef.current) {
      console.log('Scan already in progress, ignoring duplicate start');
      return null;
    }

    try {
      hasStartedRef.current = true;
      setError(null);
      setFindings([]);
      setProgress(0);
      setScanned(0);
      setTotal(0);
      setCurrentPath('');
      setElapsedMs(0);
      setEtaMs(0);
      setIsScanning(true);
      setIsPaused(false);
      progressThrottleRef.current = 0;

      const id = await scanService.startScan(options);
      setScanId(id);
      return id;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start scan');
      setIsScanning(false);
      hasStartedRef.current = false;
      throw err;
    }
  }, []);

  const pauseScan = useCallback(() => {
    scanService.pauseScan();
  }, []);

  const resumeScan = useCallback(() => {
    scanService.resumeScan();
  }, []);

  const cancelScan = useCallback(() => {
    scanService.cancelScan();
    setIsScanning(false);
    setIsPaused(false);
    hasStartedRef.current = false;
  }, []);

  const reset = useCallback(() => {
    setIsScanning(false);
    setIsPaused(false);
    setProgress(0);
    setScanned(0);
    setTotal(0);
    setCurrentPath('');
    setElapsedMs(0);
    setEtaMs(0);
    setFindings([]);
    setError(null);
    setScanId(null);
    hasStartedRef.current = false;
    progressThrottleRef.current = 0;
  }, []);

  return {
    isScanning,
    isPaused,
    progress,
    scanned,
    total,
    currentPath,
    elapsedMs,
    etaMs,
    findings,
    error,
    scanId,
    startScan,
    pauseScan,
    resumeScan,
    cancelScan,
    reset,
  };
};