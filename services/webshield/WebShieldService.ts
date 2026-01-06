import { PhishingReason, PhishingReasonMessages, PhishingReasonType, ScanResult, ScanVerdict, UrlMetadata } from '@/types/webshieldtypes';
import { DomainParser } from './DomainParser';
import { PolicyService } from './PolicyService';

export class WebShieldService {
  private static scanCache: Map<string, ScanResult> = new Map();
  private static readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private static readonly MAX_CACHE_SIZE = 1000;
  private static cleanupInterval: ReturnType<typeof setInterval> | null = null;

  // Start periodic cleanup
  static {
    this.cleanupInterval = setInterval(() => {
      this.evictStaleEntries();
    }, this.CACHE_DURATION / 2); // Clean every 2.5 minutes
  }

  private static evictStaleEntries(): void {
    const now = Date.now();
    for (const [key, value] of this.scanCache.entries()) {
      if (now - value.lastAccess >= this.CACHE_DURATION) {
        this.scanCache.delete(key);
      }
    }
  }

  private static enforceMaxSize(): void {
    while (this.scanCache.size > this.MAX_CACHE_SIZE) {
      const firstKey = this.scanCache.keys().next().value;
      if (firstKey !== undefined) {
        this.scanCache.delete(firstKey);
      }
    }
  }

  static async scanUrl(url: string): Promise<ScanResult> {
    try {
      const trimmed = url.trim();
      const urlObj = new URL(trimmed);
      urlObj.protocol = urlObj.protocol.toLowerCase();
      urlObj.hostname = urlObj.hostname.toLowerCase();
      const normalizedUrl = urlObj.toString();      
      // Check cache
      const cached = this.scanCache.get(normalizedUrl);
      if (cached && Date.now() - cached.lastAccess < this.CACHE_DURATION) {
        // Update lastAccess and move to end for LRU
        cached.lastAccess = Date.now();
        this.scanCache.delete(normalizedUrl);
        this.scanCache.set(normalizedUrl, cached);
        return cached;
      }

      // Check policies first
      const isAllowed = await PolicyService.isAllowed(normalizedUrl);
      if (isAllowed) {
        const result: ScanResult = {
          url: normalizedUrl,
          domain: DomainParser.extractDomain(normalizedUrl).domain,
          verdict: 'clean',
          reasons: [],
          timestamp: Date.now(),
          lastAccess: Date.now(),
          blocked: false,
          confidence: 1.0,
        };
        this.evictStaleEntries();
        this.enforceMaxSize();
        this.scanCache.set(normalizedUrl, result);
        return result;
      }

      const isBlocked = await PolicyService.isBlocked(normalizedUrl);
      if (isBlocked) {
        const result: ScanResult = {
          url: normalizedUrl,
          domain: DomainParser.extractDomain(normalizedUrl).domain,
          verdict: 'malicious',
          reasons: [{
            type: PhishingReasonType.USER_POLICY,
            message: 'Blocked by user policy',
            severity: 'high',
          }],
          timestamp: Date.now(),
          lastAccess: Date.now(),
          blocked: true,
          confidence: 1.0,
        };
        this.evictStaleEntries();
        this.enforceMaxSize();
        this.scanCache.set(normalizedUrl, result);
        return result;
      }

      const isAllowedOnce = await PolicyService.isAllowedOnce(normalizedUrl);
      if (isAllowedOnce) {
        const result: ScanResult = {
          url: normalizedUrl,
          domain: DomainParser.extractDomain(normalizedUrl).domain,
          verdict: 'clean',
          reasons: [],
          timestamp: Date.now(),
          lastAccess: Date.now(),
          blocked: false,
          confidence: 1.0,
        };
        return result;
      }

      // Run local checks
      const localChecks = await this.runLocalChecks(normalizedUrl);
      
      // Mock cloud reputation (can be replaced with real API)
      const cloudCheck = await this.checkCloudReputation(normalizedUrl);
      
      // Merge results
      const allReasons = [...localChecks.reasons, ...cloudCheck.reasons];
      const verdict = this.determineVerdict(allReasons);
      
      const result: ScanResult = {
        url: normalizedUrl,
        domain: DomainParser.extractDomain(normalizedUrl).domain,
        verdict,
        reasons: allReasons,
        timestamp: Date.now(),
        lastAccess: Date.now(),
        blocked: verdict === 'malicious',
        confidence: this.calculateConfidence(allReasons),
      };

      this.evictStaleEntries();
      this.enforceMaxSize();
      this.scanCache.set(normalizedUrl, result);
      return result;
        } catch (error) {
          console.error('WebShieldService scan error:', error);
          return {
            url,
            domain: '',
            verdict: 'suspicious',
            reasons: [{
              type: PhishingReasonType.SCAN_ERROR,
              message: 'Unable to complete security scan',
              severity: 'medium',
            }],
            timestamp: Date.now(),
            lastAccess: Date.now(),
            blocked: true, // Fail-safe: block on scan errors
            confidence: 0,
          };
        }
    }

  private static async runLocalChecks(url: string): Promise<{ reasons: PhishingReason[] }> {
    const reasons: PhishingReason[] = [];
    const metadata: UrlMetadata = DomainParser.parse(url);

    // Check 1: Punycode
    if (metadata.isPunycode) {
      reasons.push({
        type: PhishingReasonType.PUNYCODE,
        message: PhishingReasonMessages[PhishingReasonType.PUNYCODE],
        severity: 'high',
      });
    }

    // Check 2: Homograph attack
    if (this.hasHomographChars(metadata.hostname)) {
      reasons.push({
        type: PhishingReasonType.HOMOGRAPH,
        message: PhishingReasonMessages[PhishingReasonType.HOMOGRAPH],
        severity: 'high',
      });
    }

    // Check 3: Suspicious TLD
    if (DomainParser.hasSuspiciousTLD(metadata.tld)) {
      reasons.push({
        type: PhishingReasonType.SUSPICIOUS_TLD,
        message: PhishingReasonMessages[PhishingReasonType.SUSPICIOUS_TLD],
        severity: 'medium',
      });
    }

    // Check 4: IP address URL
    if (metadata.isIPAddress) {
      reasons.push({
        type: PhishingReasonType.IP_ADDRESS,
        message: PhishingReasonMessages[PhishingReasonType.IP_ADDRESS],
        severity: 'high',
      });
    }

    // Check 5: Long query string
    if (metadata.query.length > 200) {
      reasons.push({
        type: PhishingReasonType.LONG_QUERY,
        message: PhishingReasonMessages[PhishingReasonType.LONG_QUERY],
        severity: 'low',
      });
    }

    // Check 6: Brand impersonation
    const brand = DomainParser.checkBrandSimilarity(metadata.hostname);
    if (brand) {
      reasons.push({
        type: PhishingReasonType.BRAND_IMPERSONATION,
        message: `${PhishingReasonMessages[PhishingReasonType.BRAND_IMPERSONATION]}: ${brand}`,
        severity: 'high',
      });
    }

    // Check 7: HTTP only (not HTTPS)
    if (metadata.protocol === 'http:') {
      reasons.push({
        type: PhishingReasonType.HTTP_ONLY,
        message: PhishingReasonMessages[PhishingReasonType.HTTP_ONLY],
        severity: 'medium',
      });
    }

    // Check 8: Excessive subdomains
    if (metadata.subdomain.split('.').length > 3) {
      reasons.push({
        type: PhishingReasonType.EXCESSIVE_SUBDOMAINS,
        message: PhishingReasonMessages[PhishingReasonType.EXCESSIVE_SUBDOMAINS],
        severity: 'medium',
      });
    }

    // Check 9: Suspicious keywords
    if (this.hasSuspiciousKeywords(url)) {
      reasons.push({
        type: PhishingReasonType.SUSPICIOUS_KEYWORDS,
        message: PhishingReasonMessages[PhishingReasonType.SUSPICIOUS_KEYWORDS],
        severity: 'medium',
      });
    }

    return { reasons };
  }

  private static async checkCloudReputation(url: string): Promise<{ reasons: PhishingReason[] }> {
    // Mock implementation - replace with actual API call
    // For production, integrate with Google Safe Browsing, VirusTotal, etc.
    return { reasons: [] };
  }

  private static hasHomographChars(domain: string): boolean {
    const homographPatterns = /[а-яА-Я]/; // Cyrillic
    return homographPatterns.test(domain);
  }

  private static hasSuspiciousKeywords(url: string): boolean {
    const keywords = ['login', 'verify', 'account', 'update', 'secure', 'banking', 'confirm', 'suspended'];
    const lowerUrl = url.toLowerCase();
    return keywords.some(kw => lowerUrl.includes(kw));
  }

  private static determineVerdict(reasons: PhishingReason[]): ScanVerdict {
    if (reasons.length === 0) return 'clean';
    
    const highSeverityCount = reasons.filter(r => r.severity === 'high').length;
    const mediumSeverityCount = reasons.filter(r => r.severity === 'medium').length;
    
    if (highSeverityCount >= 2) return 'malicious';
    if (highSeverityCount >= 1 && mediumSeverityCount >= 1) return 'malicious';
    if (highSeverityCount === 1) return 'suspicious';
    if (mediumSeverityCount >= 2) return 'suspicious';
    if (mediumSeverityCount === 1) return 'suspicious';
    
    return 'clean'; // Only low-severity reasons present
  }
  private static calculateConfidence(reasons: PhishingReason[]): number {
    if (reasons.length === 0) return 1.0;
    
    let score = 0;
    reasons.forEach(reason => {
      if (reason.severity === 'high') score += 0.4;
      if (reason.severity === 'medium') score += 0.2;
      if (reason.severity === 'low') score += 0.1;
    });
    
    return Math.min(score, 1.0);
  }

  static clearCache(): void {
    this.scanCache.clear();
  }
}