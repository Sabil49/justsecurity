export type ScanVerdict = 'clean' | 'suspicious' | 'malicious';

export const ScanVerdictLabels: Record<ScanVerdict, string> = {
  clean: 'Safe',
  suspicious: 'Suspicious',
  malicious: 'Dangerous',
};

export const ScanVerdictColors: Record<ScanVerdict, string> = {
  clean: '#00a652',
  suspicious: '#ff9800',
  malicious: '#e53935',
};

export interface UrlMetadata {
  url: string;
  protocol: string;
  hostname: string;
  domain: string;
  subdomain: string;
  tld: string;
  path: string;
  query: string;
  isPunycode: boolean;
  isIPAddress: boolean;
}
export interface DomainInfo {
  domain: string;
  normalized: string;
  isValid: boolean;
  hasPunycode: boolean;
  decoded: string;
}
export interface PolicyItem {
  domain: string;
  type: 'allow' | 'block';
  addedAt: number;
  source: 'user' | 'auto';
}
export interface PolicyList {
  allowlist: PolicyItem[];
  blocklist: PolicyItem[];
}
export enum PhishingReasonType {
  PUNYCODE = 'punycode',
  HOMOGRAPH = 'homograph',
  SUSPICIOUS_TLD = 'suspicious_tld',
  IP_ADDRESS = 'ip_address',
  LONG_QUERY = 'long_query',
  BRAND_IMPERSONATION = 'brand_impersonation',
  HTTP_ONLY = 'http_only',
  EXCESSIVE_SUBDOMAINS = 'excessive_subdomains',
  SCAN_ERROR = 'scan_error',
  SUSPICIOUS_KEYWORDS = 'suspicious_keywords',
  TYPOSQUATTING = 'typosquatting',
  CLOUD_REPUTATION = 'cloud_reputation',
  USER_POLICY = 'user_policy',
}

export interface PhishingReason {
  type: PhishingReasonType;
  message: string;
  severity: 'low' | 'medium' | 'high';
}

export const PhishingReasonMessages: Record<PhishingReasonType, string> = {
  [PhishingReasonType.PUNYCODE]: 'Contains encoded international characters',
  [PhishingReasonType.HOMOGRAPH]: 'Uses look-alike characters to mimic trusted sites',
  [PhishingReasonType.SUSPICIOUS_TLD]: 'Uses a suspicious domain extension',
  [PhishingReasonType.IP_ADDRESS]: 'Direct IP address instead of domain name',
  [PhishingReasonType.LONG_QUERY]: 'Unusually long URL parameters',
  [PhishingReasonType.BRAND_IMPERSONATION]: 'May be impersonating a trusted brand',
  [PhishingReasonType.HTTP_ONLY]: 'Not using secure HTTPS connection',
  [PhishingReasonType.EXCESSIVE_SUBDOMAINS]: 'Too many subdomains detected',
  [PhishingReasonType.SCAN_ERROR]: 'Error during URL scan',
  [PhishingReasonType.SUSPICIOUS_KEYWORDS]: 'Contains suspicious keywords',
  [PhishingReasonType.TYPOSQUATTING]: 'Similar to a legitimate domain',
  [PhishingReasonType.CLOUD_REPUTATION]: 'Flagged by threat intelligence',
  [PhishingReasonType.USER_POLICY]: 'Blocked by user policy',
};


export interface ScanResult {
  url: string;
  domain: string;
  verdict: ScanVerdict;
  reasons: PhishingReason[];
  timestamp: number;
  lastAccess: number;
  blocked: boolean;
  confidence: number;
}

export interface WebShieldSettings {
  enabled: boolean;
  scanOnNavigation: boolean;
  blockMalicious: boolean;
  warnSuspicious: boolean;
  checkCloudReputation: boolean;
  scanHttpOnly: boolean;
}

export const defaultWebShieldSettings: WebShieldSettings = {
  enabled: true,
  scanOnNavigation: true,
  blockMalicious: true,
  warnSuspicious: true,
  checkCloudReputation: false,
  scanHttpOnly: true,
};