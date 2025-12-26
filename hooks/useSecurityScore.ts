// hooks/useSecurityScore.ts
import { useEffect, useState } from 'react';
import { apiGet } from '../services/api';

interface SecurityMetrics {
  score: number; // 0-100
  threatLevel: 'critical' | 'high' | 'medium' | 'low' | 'safe';
  threatsDetected: number;
  lastScan?: string;
  issues: string[];
}

export function useSecurityScore() {
  const [metrics, setMetrics] = useState<SecurityMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const API_URL = process.env.EXPO_PUBLIC_API_URL;
    if (!API_URL) {
      setError('API URL is not defined');
      setLoading(false);
      return;
    }
    loadSecurityScore();
    // Refresh every 5 minutes
    const interval = setInterval(loadSecurityScore, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const loadSecurityScore = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiGet('/security/score');
      setMetrics(response.data.metrics);
      setError(null);
    } catch (error) {
      console.error('[LOAD_SECURITY_SCORE_ERROR]', error);
      setError(error instanceof Error ? error.message : 'Failed to load security score');
    } finally {
      setLoading(false);
    }
  };

  return { metrics, loading, error, refresh: loadSecurityScore };
}