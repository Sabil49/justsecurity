// app/scancentre/ScanSettings.ts - BOLD SECURITY THEME

export interface ScanSettings {
  // File scanning
  maxFileSize: number; // bytes
  suspiciousExtensions: string[];
  suspiciousPatterns: RegExp[];
  skipHiddenFiles: boolean;

  // Performance
  batchSize: number;
  progressUpdateInterval: number; // ms

  // Network
  networkTimeout: number; // ms
  maxDevicesToScan: number;

  // Storage
  maxHistoryItems: number;
  autoCleanHistory: boolean;
}

// ──────────────────────────────────────────────────────────
// DEFAULT SETTINGS (BOLD SECURITY THEME)
// ──────────────────────────────────────────────────────────
export const DEFAULT_SETTINGS: ScanSettings = {
  maxFileSize: 100 * 1024 * 1024, // 100MB

  // Suspicious extensions
  suspiciousExtensions: [
    '.exe', '.com', '.scr', '.bat', '.cmd',
    '.apk', '.ipa', '.dmg', '.pkg',
    '.jar', '.class', '.dex', '.so'
  ],

  // Suspicious patterns
  suspiciousPatterns: [
    // High confidence malware terms
    /\b(backdoor|rootkit|ransomware|keylogger|trojan|malware|virus)\b/i,

    // Medium confidence (require context)
    /\b(keygen|cracked\s+version)\b/i,
    /\b(command\s*and\s*control)\b/i,
    /\b(botnet)\b/i,

    // Suspicious phrases (more specific)
    /\b(download\s+and\s+execute)\b/i,
    /\b(privilege\s+escalation)\b/i,
    /\b(remote\s+shell)\b/i,
  ],
  skipHiddenFiles: false,

  // Performance
  batchSize: 50,
  progressUpdateInterval: 100,

  // Network scanning
  networkTimeout: 5000,
  maxDevicesToScan: 50,

  // Storage
  maxHistoryItems: 100,
  autoCleanHistory: true,
};

// ──────────────────────────────────────────────────────────
// SUSPICIOUS FILENAMES
// ──────────────────────────────────────────────────────────
export const SUSPICIOUS_FILENAMES = [
  'payload.bin',
  'exploit.dat',
  'keylogger.log',
  'passwords.txt',
  'credentials.json',
  'autorun.inf',
  'desktop.ini',
  'thumbs.db',
  '.htaccess',
  'config.php',
  'wp-config.php',
];

// ──────────────────────────────────────────────────────────
// PORT SECURITY CLASSIFICATIONS
// ──────────────────────────────────────────────────────────

// Commonly targeted ports that require monitoring
// These ports are legitimate but frequently exploited if misconfigured
export const COMMONLY_TARGETED_PORTS = [
  // File Transfer & Remote Access
  21,    // FTP - File Transfer (unencrypted, often exploited)
  22,    // SSH - Secure Shell (legitimate but brute-force target)
  23,    // Telnet - Remote access (unencrypted, deprecated)
  3389,  // RDP - Remote Desktop Protocol (ransomware vector)
  5900,  // VNC - Virtual Network Computing (remote access)
  
  // Email Services
  25,    // SMTP - Email sending (spam/phishing relay)
  110,   // POP3 - Email retrieval (unencrypted)
  143,   // IMAP - Email access (unencrypted)
  
  // Web Services
  80,    // HTTP - Standard web traffic (legitimate but unencrypted)
  443,   // HTTPS - Encrypted web traffic (legitimate, monitor for C2)
  8080,  // HTTP Alternative (often used by malware)
  8443,  // HTTPS Alternative (proxy/backend services)
  
  // Database Services
  1433,  // MS SQL Server (targeted for data theft)
  3306,  // MySQL (targeted for data theft)
  5432,  // PostgreSQL (targeted for data theft)
  
  // Windows Services
  135,   // MS RPC - Remote Procedure Call (exploit target)
  139,   // NetBIOS Session Service (legacy, exploit target)
  445,   // SMB - File sharing (ransomware/worm vector)
  
  // DNS
  53,    // DNS - Domain Name System (legitimate but DDoS/tunneling risk)
];

// Ports that should NEVER be exposed on public networks
export const DANGEROUS_EXPOSED_PORTS = [
  23,    // Telnet - Unencrypted, no legitimate modern use
  135,   // MS RPC - Should never be internet-facing
  139,   // NetBIOS - Should never be internet-facing
  445,   // SMB - Major ransomware vector when exposed
  1433,  // MS SQL - Should never be directly exposed
  3306,  // MySQL - Should never be directly exposed
  3389,  // RDP - High-risk when internet-facing without VPN
  5432,  // PostgreSQL - Should never be directly exposed
  5900,  // VNC - Weak authentication, easy exploit
];

// Ports used by legitimate services (monitor but rarely block)
export const STANDARD_SERVICE_PORTS = [
  22,    // SSH - Legitimate when properly configured
  53,    // DNS - Essential service
  80,    // HTTP - Standard web traffic
  443,   // HTTPS - Standard encrypted web traffic
];

// Port risk assessment helper
export const getPortRiskLevel = (port: number): 'critical' | 'high' | 'medium' | 'low' => {
  if (DANGEROUS_EXPOSED_PORTS.includes(port)) {
    return 'critical';
  }
  
  if ([21, 23, 135, 139, 445, 1433, 3306, 3389, 5432, 5900].includes(port)) {
    return 'high';
  }
  
  if ([25, 110, 143, 8080, 8443].includes(port)) {
    return 'medium';
  }
  
  return 'low';
};

// Human-readable port descriptions
export const PORT_DESCRIPTIONS: Record<number, { name: string; risk: string; recommendation: string }> = {
  21: {
    name: 'FTP',
    risk: 'Unencrypted file transfer - credentials sent in plain text',
    recommendation: 'Use SFTP (port 22) or FTPS instead',
  },
  22: {
    name: 'SSH',
    risk: 'Legitimate but target for brute-force attacks',
    recommendation: 'Use key-based auth, disable password login, enable fail2ban',
  },
  23: {
    name: 'Telnet',
    risk: 'CRITICAL: Completely unencrypted remote access',
    recommendation: 'Disable immediately, use SSH instead',
  },
  25: {
    name: 'SMTP',
    risk: 'Email relay - can be abused for spam/phishing',
    recommendation: 'Require authentication, implement rate limiting',
  },
  53: {
    name: 'DNS',
    risk: 'Can be exploited for DDoS amplification or tunneling',
    recommendation: 'Monitor for unusual query patterns, use DNSSEC',
  },
  80: {
    name: 'HTTP',
    risk: 'Unencrypted web traffic - data can be intercepted',
    recommendation: 'Redirect to HTTPS (443), use TLS certificates',
  },
  110: {
    name: 'POP3',
    risk: 'Unencrypted email retrieval',
    recommendation: 'Use POP3S (995) or IMAPS (993) instead',
  },
  135: {
    name: 'MS RPC',
    risk: 'CRITICAL: Frequent exploit target, enables lateral movement',
    recommendation: 'Never expose to internet, firewall block',
  },
  139: {
    name: 'NetBIOS',
    risk: 'CRITICAL: Legacy protocol with known vulnerabilities',
    recommendation: 'Disable NetBIOS, use modern protocols',
  },
  143: {
    name: 'IMAP',
    risk: 'Unencrypted email access',
    recommendation: 'Use IMAPS (993) instead',
  },
  443: {
    name: 'HTTPS',
    risk: 'Legitimate but can hide malware C2 communications',
    recommendation: 'Monitor for suspicious certificates and domains',
  },
  445: {
    name: 'SMB',
    risk: 'CRITICAL: Primary ransomware and worm propagation vector',
    recommendation: 'Never expose to internet, use VPN for remote access',
  },
  1433: {
    name: 'MS SQL Server',
    risk: 'CRITICAL: Database exposure leads to data theft',
    recommendation: 'Never expose to internet, use VPN and strong auth',
  },
  3306: {
    name: 'MySQL',
    risk: 'CRITICAL: Database exposure leads to data theft',
    recommendation: 'Never expose to internet, bind to localhost only',
  },
  3389: {
    name: 'RDP',
    risk: 'CRITICAL: Major ransomware delivery mechanism',
    recommendation: 'Never expose to internet, use VPN or SSH tunnel',
  },
  5432: {
    name: 'PostgreSQL',
    risk: 'CRITICAL: Database exposure leads to data theft',
    recommendation: 'Never expose to internet, use VPN access only',
  },
  5900: {
    name: 'VNC',
    risk: 'CRITICAL: Weak default security, easy to exploit',
    recommendation: 'Use SSH tunnel, require strong passwords, or switch to RDP with NLA',
  },
  8080: {
    name: 'HTTP Alternative',
    risk: 'Often used by malware for C2 or as proxy',
    recommendation: 'Verify legitimacy, monitor for suspicious traffic',
  },
  8443: {
    name: 'HTTPS Alternative',
    risk: 'Backend service that may bypass security controls',
    recommendation: 'Ensure proper TLS configuration and authentication',
  },
};

// Legacy alias for backward compatibility (deprecated - use COMMONLY_TARGETED_PORTS)
/** @deprecated Use COMMONLY_TARGETED_PORTS instead - these are not inherently high-risk */
export const HIGH_RISK_PORTS = COMMONLY_TARGETED_PORTS;

// ──────────────────────────────────────────────────────────
// SCAN TYPES (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const SCAN_TYPES = {
  QUICK: {
    id: 'quick',
    label: 'QUICK SCAN',
    description: 'Fast system check for immediate threats',
    icon: '⚡',
    duration: '30 sec',
    color: '#10b981',
  },
  FULL: {
    id: 'full',
    label: 'FULL SCAN',
    description: 'Deep analysis of all files and apps',
    icon: '🛡️',
    duration: '5-10 min',
    color: '#3b82f6',
  },
  CUSTOM: {
    id: 'custom',
    label: 'CUSTOM SCAN',
    description: 'Select specific areas to scan',
    icon: '⚙️',
    duration: 'Variable',
    color: '#8b5cf6',
  },
} as const;

// ──────────────────────────────────────────────────────────
// SCAN CATEGORIES (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const SCAN_CATEGORIES = {
  FILES: {
    id: 'files',
    label: 'FILES',
    description: 'Scan documents and downloads',
    icon: '📁',
    color: '#10b981',
  },
  APPS: {
    id: 'apps',
    label: 'APPS',
    description: 'Check installed applications',
    icon: '📱',
    color: '#3b82f6',
  },
  NETWORK: {
    id: 'network',
    label: 'NETWORK',
    description: 'Monitor network connections',
    icon: '🌐',
    color: '#8b5cf6',
  },
  PERMISSIONS: {
    id: 'permissions',
    label: 'PERMISSIONS',
    description: 'Review app permissions',
    icon: '🔐',
    color: '#f59e0b',
  },
} as const;

// ──────────────────────────────────────────────────────────
// THREAT SEVERITY LEVELS (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const THREAT_SEVERITY = {
  CRITICAL: {
    level: 4,
    label: 'CRITICAL',
    color: '#dc2626',
    gradient: ['#dc2626', '#991b1b'],
    icon: '🦠',
    action: 'IMMEDIATE ACTION REQUIRED',
  },
  HIGH: {
    level: 3,
    label: 'HIGH',
    color: '#ef4444',
    gradient: ['#ef4444', '#dc2626'],
    icon: '⚠️',
    action: 'ACTION RECOMMENDED',
  },
  MEDIUM: {
    level: 2,
    label: 'MEDIUM',
    color: '#f59e0b',
    gradient: ['#f59e0b', '#d97706'],
    icon: '⚡',
    action: 'REVIEW SUGGESTED',
  },
  LOW: {
    level: 1,
    label: 'LOW',
    color: '#64748b',
    gradient: ['#64748b', '#475569'],
    icon: 'ℹ️',
    action: 'INFORMATIONAL',
  },
  SAFE: {
    level: 0,
    label: 'SAFE',
    color: '#10b981',
    gradient: ['#10b981', '#059669'],
    icon: '✓',
    action: 'NO ACTION NEEDED',
  },
} as const;

// ──────────────────────────────────────────────────────────
// SCAN STATUS (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const SCAN_STATUS = {
  IDLE: {
    id: 'idle',
    label: 'READY',
    color: '#64748b',
    icon: '⏸️',
  },
  SCANNING: {
    id: 'scanning',
    label: 'SCANNING',
    color: '#3b82f6',
    icon: '🔍',
  },
  ANALYZING: {
    id: 'analyzing',
    label: 'ANALYZING',
    color: '#8b5cf6',
    icon: '⚡',
  },
  COMPLETE: {
    id: 'complete',
    label: 'COMPLETE',
    color: '#10b981',
    icon: '✓',
  },
  ERROR: {
    id: 'error',
    label: 'ERROR',
    color: '#ef4444',
    icon: '⚠️',
  },
  CANCELLED: {
    id: 'cancelled',
    label: 'CANCELLED',
    color: '#64748b',
    icon: '⏹️',
  },
} as const;

// ──────────────────────────────────────────────────────────
// PROTECTION FEATURES (NEW - FOR BOLD THEME)
// ──────────────────────────────────────────────────────────
export const PROTECTION_FEATURES = [
  {
    id: 'realtime',
    icon: '⚡',
    title: 'Real-Time Protection',
    description: 'Continuous monitoring and threat detection',
    color: '#10b981',
  },
  {
    id: 'malware',
    icon: '🛡️',
    title: 'Malware Detection',
    description: 'Advanced virus and malware scanning',
    color: '#3b82f6',
  },
  {
    id: 'network',
    icon: '🌐',
    title: 'Network Security',
    description: 'Monitor suspicious connections',
    color: '#8b5cf6',
  },
  {
    id: 'privacy',
    icon: '🔐',
    title: 'Privacy Guard',
    description: 'Protect your personal data',
    color: '#f59e0b',
  },
] as const;

// ──────────────────────────────────────────────────────────
// HELPER FUNCTIONS
// ──────────────────────────────────────────────────────────
export const isSuspiciousExtension = (filename: string): boolean => {
  const lastDotIndex = filename.lastIndexOf('.');
  if (lastDotIndex === -1 || lastDotIndex === filename.length - 1) {
    return false; // No extension or ends with dot
  }
  const ext = filename.toLowerCase().substring(lastDotIndex);
  return DEFAULT_SETTINGS.suspiciousExtensions.includes(ext);
};

export const hasSuspiciousPattern = (content: string): boolean => {
  return DEFAULT_SETTINGS.suspiciousPatterns.some(pattern => 
    pattern.test(content)
  );
};

/** 
 * Check if a port is commonly targeted by attackers
 * @deprecated Use getPortRiskLevel() for more nuanced risk assessment
 */
export const isHighRiskPort = (port: number): boolean => {
  return COMMONLY_TARGETED_PORTS.includes(port);
};

/**
 * Check if a port should be monitored for security threats
 * More accurate name for the same functionality
 */
export const isMonitoredPort = (port: number): boolean => {
  return COMMONLY_TARGETED_PORTS.includes(port);
};

/**
 * Check if a port is dangerous when exposed to the internet
 */
export const isDangerousExposedPort = (port: number): boolean => {
  return DANGEROUS_EXPOSED_PORTS.includes(port);
};

/**
 * Check if a port is used by standard legitimate services
 */
export const isStandardServicePort = (port: number): boolean => {
  return STANDARD_SERVICE_PORTS.includes(port);
};

/**
 * Get detailed information about a port
 */
export const getPortInfo = (port: number) => {
  const description = PORT_DESCRIPTIONS[port];
  const riskLevel = getPortRiskLevel(port);
  const isMonitored = isMonitoredPort(port);
  const isDangerous = isDangerousExposedPort(port);
  const isStandard = isStandardServicePort(port);

  return {
    port,
    ...description,
    riskLevel,
    isMonitored,
    isDangerous,
    isStandard,
  };
};

export const formatScanDuration = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
};

export const formatFileSize = (bytes: number): string => {
  if( bytes < 0) return 'invalid';
  if (bytes === 0) return '0 B';
  
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(4, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, index);
  
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
};

export const getScanTypeById = (id: string) => {
  return Object.values(SCAN_TYPES).find(type => type.id === id);
};

export const getCategoryById = (id: string) => {
  return Object.values(SCAN_CATEGORIES).find(cat => cat.id === id);
};

export const getThreatSeverityByLevel = (level: number) => {
  return Object.values(THREAT_SEVERITY).find(severity => severity.level === level);
};