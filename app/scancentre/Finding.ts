// app/scancentre/Finding.ts - BOLD SECURITY THEME UTILITIES
import { Finding, FindingAction, ThreatLevel } from '@/types/scancentretypes';

// ──────────────────────────────────────────────────────────
// CREATE FINDING OBJECT
// ──────────────────────────────────────────────────────────
export const createFinding = (
  type: Finding['type'],
  path: string,
  name: string,
  threatLevel: ThreatLevel,
  reason: string,
  details?: string,
  metadata?: Record<string, any>
): Finding => ({
  id: `${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
  type,
  path,
  name,
  threatLevel,
  reason,
  details,
  timestamp: Date.now(),
  metadata,
});

// ──────────────────────────────────────────────────────────
// THREAT COLORS (BOLD SECURITY THEME)
// ──────────────────────────────────────────────────────────
export const getThreatColor = (level: ThreatLevel): string => {
  switch (level) {
    case 'clean':
      return '#10b981'; // Green - matches bold theme
    case 'safe':
      return '#10b981'; // Green - matches bold theme
    case 'suspicious':
      return '#f59e0b'; // Amber/Orange - matches bold theme
    case 'threat':
      return '#ef4444'; // Red - matches bold theme
    default:
      return '#64748b'; // Gray - matches bold theme
  }
};

// ──────────────────────────────────────────────────────────
// THREAT GRADIENT COLORS (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const getThreatGradient = (level: ThreatLevel): [string, string] => {
  switch (level) {
    case 'clean':
    case 'safe':
      return ['#10b981', '#059669']; // Green gradient
    case 'suspicious':
      return ['#f59e0b', '#d97706']; // Orange gradient
    case 'threat':
      return ['#ef4444', '#dc2626']; // Red gradient
    default:
      return ['#64748b', '#475569']; // Gray gradient
  }
};

// ──────────────────────────────────────────────────────────
// THREAT ICONS
// ──────────────────────────────────────────────────────────
export const getThreatIcon = (level: ThreatLevel): string => {
  switch (level) {
    case 'clean':
    case 'safe':
      return '✓'; // Checkmark for clean/safe
    case 'suspicious':
      return '⚠️'; // Warning for suspicious
    case 'threat':
      return '⚠️'; // Alert for threat
    default:
      return '?'; // Question mark for unknown
  }
};

// ──────────────────────────────────────────────────────────
// THREAT EMOJI ICONS (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const getThreatEmoji = (level: ThreatLevel): string => {
  switch (level) {
    case 'clean':
    case 'safe':
      return '🛡️'; // Shield for clean/safe
    case 'suspicious':
      return '⚡'; // Lightning for suspicious
    case 'threat':
      return '🦠'; // Virus for threat
    default:
      return '❓'; // Question mark for unknown
  }
};

// ──────────────────────────────────────────────────────────
// THREAT LABELS
// ──────────────────────────────────────────────────────────
export const getThreatLabel = (level: ThreatLevel): string => {
  switch (level) {
    case 'clean':
      return 'Clean';
    case 'safe':
      return 'Safe';
    case 'suspicious':
      return 'Suspicious';
    case 'threat':
      return 'Threat';
    default:
      return 'Unknown';
  }
};

// ──────────────────────────────────────────────────────────
// THREAT LABELS (UPPERCASE - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const getThreatLabelBold = (level: ThreatLevel): string => {
  switch (level) {
    case 'clean':
      return 'CLEAN';
    case 'safe':
      return 'SAFE';
    case 'suspicious':
      return 'SUSPICIOUS';
    case 'threat':
      return 'HIGH RISK';
    default:
      return 'UNKNOWN';
  }
};

// ──────────────────────────────────────────────────────────
// ACTION LABELS
// ──────────────────────────────────────────────────────────
export const getActionLabel = (action: FindingAction): string => {
  switch (action) {
    case 'allow':
      return 'Allowed';
    case 'ignore':
      return 'Ignored';
    case 'quarantine':
      return 'Quarantined';
    case 'delete':
      return 'Deleted';
    default:
      return 'Action';
  }
};

// ──────────────────────────────────────────────────────────
// ACTION LABELS (UPPERCASE - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const getActionLabelBold = (action: FindingAction): string => {
  switch (action) {
    case 'allow':
      return 'ALLOWED';
    case 'ignore':
      return 'IGNORED';
    case 'quarantine':
      return 'QUARANTINED';
    case 'delete':
      return 'DELETED';
    default:
      return 'ACTION';
  }
};

// ──────────────────────────────────────────────────────────
// ACTION COLORS (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const getActionColor = (action: FindingAction): string => {
  switch (action) {
    case 'allow':
      return '#10b981'; // Green
    case 'ignore':
      return '#64748b'; // Gray
    case 'quarantine':
      return '#f59e0b'; // Orange
    case 'delete':
      return '#ef4444'; // Red
    default:
      return '#64748b'; // Gray
  }
};

// ──────────────────────────────────────────────────────────
// GROUP FINDINGS BY THREAT LEVEL
// ──────────────────────────────────────────────────────────
 export const groupFindingsByThreatLevel = (
   findings: Finding[]
): Partial<Record<ThreatLevel, Finding[]>> => {
  const initial: Record<ThreatLevel, Finding[]> = {
    clean: [],
    safe: [],
    suspicious: [],
    threat: [],
  };
  return findings.reduce((acc, finding) => {
    const level = finding.threatLevel;

     acc[level].push(finding);

     return acc;
  }, initial);
 };

// ──────────────────────────────────────────────────────────
// SORT FINDINGS BY SEVERITY (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const sortFindingsBySeverity = (findings: Finding[]): Finding[] => {
  const severityOrder: Record<ThreatLevel, number> = {
    threat: 0,
    suspicious: 1,
    safe: 2,
    clean: 3,
  };

  return [...findings].sort((a, b) => {
    const orderA = severityOrder[a.threatLevel] ?? 999;
    const orderB = severityOrder[b.threatLevel] ?? 999;
    return orderA - orderB;
  });
};

// ──────────────────────────────────────────────────────────
// GET FINDING CATEGORY ICON (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const getCategoryIcon = (category: Finding['category']): string => {
  switch (category) {
    case 'file':
      return '📁';
    case 'app':
      return '📱';
    case 'network':
      return '🌐';
    case 'permission':
      return '🔐';
    default:
      return '📋';
  }
};

// ──────────────────────────────────────────────────────────
// GET FINDING CATEGORY LABEL (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const getCategoryLabel = (category: Finding['category']): string => {
  switch (category) {
    case 'file':
      return 'FILE';
    case 'app':
      return 'APP';
    case 'network':
      return 'NETWORK';
    case 'permission':
      return 'PERMISSION';
    default:
      return 'OTHER';
  }
};

// ──────────────────────────────────────────────────────────
// FORMAT FINDING SIZE (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const formatFindingSize = (bytes?: number): string => {
  if (!bytes || bytes === 0) return '0 B';
  
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(3, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, index);
  
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
};

// ──────────────────────────────────────────────────────────
// GET THREAT STATISTICS (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const getThreatStatistics = (findings: Finding[]) => {
  return {
    total: findings.length,
    threats: findings.filter(f => f.threatLevel === 'threat').length,
    suspicious: findings.filter(f => f.threatLevel === 'suspicious').length,
    safe: findings.filter(f => f.threatLevel === 'safe').length,
    clean: findings.filter(f => f.threatLevel === 'clean').length,
    byCategory: {
      file: findings.filter(f => f.category === 'file').length,
      app: findings.filter(f => f.category === 'app').length,
      network: findings.filter(f => f.category === 'network').length,
      permission: findings.filter(f => f.category === 'permission').length,
    },
  };
};