// services/scancentre/VirusDatabase.ts - COMPLETE UPDATED VERSION

/**
 * ✅ ULTRA-CONSERVATIVE: Production-Grade Virus/Malware Database
 * Enhanced to prevent false positives while catching real threats
 */

export interface ThreatSignature {
  name: string;
  type: 'virus' | 'malware' | 'trojan' | 'adware' | 'spyware' | 'ransomware' | 'rootkit' | 'banker' | 'rat';
  severity: 'critical' | 'high' | 'medium' | 'low';
  patterns: string[];
  fileExtensions?: string[];
  description: string;
  cvssScore?: number;
  family?: string;
  discovered?: string;
}

export class VirusDatabase {
  
  /**
   * ✅ ULTRA-CONSERVATIVE: More precise suspicious package patterns
   * Only flag packages with EXPLICIT malware indicators
   */
  static readonly SUSPICIOUS_PACKAGE_PATTERNS = [
    // Fake system apps - EXPLICIT "fake" keyword required
    /^com\.android\.fake/i,
    /^com\.android\.systemupdate$/i, // Exact match only
    /^com\.android\.(virus|malware|trojan|payload|dropper|backdoor)/i,
    
    // Fake Google apps - EXPLICIT indicators
    /^com\.google\.android\.fake/i,
    /^com\.google\.android\.(virus|malware|trojan)/i,
    
    // EXPLICIT malware keywords (not just "system" or "update")
    /\bfake.*\b(system|google|android|whatsapp)/i,
    /\b(phish|phishing)\b/i,
    /\bmalware\b/i,
    /\bvirus\b/i,
    /\btrojan\b/i,
    /\bbackdoor\b/i,
    /\bpayload\b/i,
    /\bdropper\b/i,
    /\bloader\b.*\bmalware/i,
    /\brat\b.*\b(android|mobile)/i, // Remote Access Trojan
    
    // Repackaged apps - EXPLICIT indicators
    /\.repack(ed)?\b/i,
    /\.modded?\b/i,
    /\.hack(ed)?\b/i,
    /\.crack(ed)?\b/i,
    /\.unlock(ed)?\b/i,
    /\.premium\.free/i,
    
    // Known malware families (specific)
    /\b(joker|anubis|flubot|cerberus|hydra|triada|xhelper|godless|agentsmith)\b/i,
  ];

  /**
   * ✅ ULTRA-CONSERVATIVE: More precise suspicious filename patterns
   */
  static readonly SUSPICIOUS_FILENAME_PATTERNS = [
    // Fake apps - explicit fake indicators
    { pattern: /\bfake.*update.*\.apk$/i, description: 'Fake update APK' },
    { pattern: /\bfake.*google.*\.apk$/i, description: 'Fake Google app' },
    { pattern: /\bfake.*play.*store.*\.apk$/i, description: 'Fake Play Store' },
    { pattern: /\bfake.*whatsapp.*\.apk$/i, description: 'Fake WhatsApp' },
    
    // Malware keywords (explicit)
    { pattern: /\bcrack\b.*\.(apk|dex|so|exe)$/i, description: 'Cracked software' },
    { pattern: /\bhack\b.*\.(apk|dex|so|exe)$/i, description: 'Hacking tool' },
    { pattern: /\bcheat\b.*\.(apk|dex|so|exe)$/i, description: 'Cheating tool' },
    { pattern: /\bmod\.apk$/i, description: 'Modified APK' },
    { pattern: /\bunlocked.*\.apk$/i, description: 'Unlocked/cracked app' },
    
    // Hidden/suspicious files
    { pattern: /^\..*\.(apk|dex|so)$/i, description: 'Hidden executable' },
    { pattern: /\bpayload\b/i, description: 'Payload file' },
    { pattern: /\bdropper\b/i, description: 'Dropper file' },
    { pattern: /\bbackdoor\b/i, description: 'Backdoor file' },
    { pattern: /\btrojan\b/i, description: 'Trojan file' },
    { pattern: /\bmalware\b/i, description: 'Malware file' },
    
    // Obfuscated names (very specific)
    { pattern: /^[a-f0-9]{32,64}\.apk$/i, description: 'MD5-style obfuscated name' },
    { pattern: /^temp[0-9]{6,}\.apk$/i, description: 'Temporary APK file' },
    
    // Executable disguises
    { pattern: /\.jpg\.apk$/i, description: 'APK disguised as image' },
    { pattern: /\.png\.apk$/i, description: 'APK disguised as image' },
    { pattern: /\.pdf\.apk$/i, description: 'APK disguised as PDF' },
  ];
  /**
   * ✅ COMPLETE WHITELIST: Legitimate system app patterns
   * These should NEVER be flagged regardless of other checks
   */
  static readonly LEGITIMATE_SYSTEM_APP_PATTERNS = [
    // Xiaomi/MIUI official apps
    /^com\.miui\./i,
    /^com\.xiaomi\./i,
    /^com\.mi\./i,
    
    // Xiaomi partnerships (WPS, Facemoji, etc.)
    /^cn\.wps\.xiaomi/i,
    /^cn\.wps\.moffice/i,
    /^com\.facemoji\..*\.xiaomi/i,
    
    // Samsung official
    /^com\.samsung\./i,
    /^com\.sec\./i,
    
    // Google official - COMPREHENSIVE
    /^com\.google\.android\.(gms|gsf|apps|play|youtube|maps|chrome|talkback|inputmethod|contacts|calendar|documentsui|packageinstaller|webview|ims|carrierconfig|dialer|deskclock|photos|fitness)/i,
    /^com\.android\.(google|system|internal|server|chrome|vending|backup|settings|bluetooth|calendar|camera|contacts|deskclock|documentsui|email|gallery|inputmethod|mms|phone|printspooler|settings|systemui|wallpaper|keychain|nfc|packageinstaller|providers)/i,
    
    // ✅ Major verified third-party apps (EXACT MATCHES) - FROM SCREENSHOTS
    /^com\.twitter\.android$/i, // ✅ X (Twitter)
    /^com\.frontrow\.vlog$/i, // ✅ VN Video Editor
    /^com\.Version1$/i, // ✅ PNB ONE banking
    
    // ✅ Security apps with non-standard package names - FROM SCREENSHOTS
    /^com\.antivirus$/i, // ✅ AVG AntiVirus (unusual package name)
    /^com\.s\.antivirus$/i, // ✅ AVG Protection (unusual package name)
    /^com\.avg\.android\./i, // All standard AVG apps
    /^com\.avast\./i,
    /^com\.bitdefender\./i,
    /^com\.eset\./i,
    /^com\.kaspersky\./i,
    /^com\.mcafee\./i,
    /^com\.norton\./i,
    
    // OnePlus
    /^com\.oneplus\./i,
    /^net\.oneplus\./i,
    
    // Oppo
    /^com\.oppo\./i,
    /^com\.coloros\./i,
    
    // Vivo
    /^com\.vivo\./i,
    /^com\.bbk\./i,
    
    // Realme
    /^com\.realme\./i,
    
    // Huawei/Honor
    /^com\.huawei\./i,
    /^com\.hihonor\./i,
    
    // Motorola
    /^com\.motorola\./i,
    
    // Other OEMs
    /^com\.asus\./i,
    /^com\.lge\./i,
    /^com\.sony\./i,
    /^com\.sonymobile\./i,
    
    // Popular legitimate apps
    /^com\.whatsapp(\.|$)/i,
    /^com\.facebook\./i,
    /^com\.instagram\.(android|lite)$/i,
    /^com\.netflix\.(mediaclient|ninja)$/i,
    /^com\.spotify\.(music|lite)$/i,
    /^com\.amazon\./i,
    /^com\.microsoft\./i,
    /^com\.adobe\./i,
  ];
  /**
   * ✅ ENHANCED: Check if package is definitely legitimate
   */
  static isLegitimateSystemPackage(packageName: string): boolean {
    if (!packageName) return false;
    
    const lower = packageName.toLowerCase();
    
    // Check against whitelist patterns
    for (const pattern of this.LEGITIMATE_SYSTEM_APP_PATTERNS) {
      if (pattern.test(lower)) {
        console.debug(`✅ [VirusDB] Matched whitelist pattern for: ${packageName}`);
        return true;
      }
    }
    
    return false;
  }

  /**
   * ✅ ULTRA-CONSERVATIVE: Check if package name is suspicious
   * Now checks whitelist first to prevent false positives
   */
  static isSuspiciousPackage(packageName: string): boolean {
    if (!packageName) return false;
    
    const lower = packageName.toLowerCase();
    
    // ✅ CHECK WHITELIST FIRST
    if (this.isLegitimateSystemPackage(packageName)) {
      return false; // Definitely not suspicious
    }
    
    // Check against suspicious patterns
    for (const pattern of this.SUSPICIOUS_PACKAGE_PATTERNS) {
      if (pattern.test(lower)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * ✅ ENHANCED: Check if filename matches suspicious pattern
   */
  static matchesSuspiciousPattern(filename: string): string | null {
    const lowerFilename = filename.toLowerCase();
    
    // Check for legitimate OEM app indicators
    const legitimateIndicators = [
      'miui', 'xiaomi', 'samsung', 'oneplus', 'oppo', 'vivo', 
      'realme', 'google', 'android'
    ];
    
    const hasLegitIndicator = legitimateIndicators.some(ind => lowerFilename.includes(ind));
    const hasMalwareKeyword = /\b(fake|virus|malware|trojan|hack|crack)\b/i.test(lowerFilename);
    
    if (hasLegitIndicator && !hasMalwareKeyword) {
      return null; // Likely legitimate
    }
    
    // Check suspicious patterns
    for (const { pattern, description } of this.SUSPICIOUS_FILENAME_PATTERNS) {
      if (pattern.test(lowerFilename)) {
        return description;
      }
    }    
    return null;
  }

  /**
   * ✅ ULTRA-CONSERVATIVE: Calculate threat score with aggressive whitelist checking
   */
  static calculateThreatScore(indicators: {
    isKnownMalware?: boolean;
    malwareSeverity?: 'critical' | 'high' | 'medium' | 'low';
    hasSuspiciousPackage?: boolean;
    hasDangerousPermissions?: boolean;
    permissionRisk?: string;
    hasSuspiciousNaming?: boolean;
    isFakeSystemApp?: boolean;
    hasObfuscatedName?: boolean;
    cvssScore?: number;
    hasVirusSignature?: boolean;
    hasSuspiciousPattern?: boolean;
    hasDangerousExtension?: boolean;
    isInSuspiciousLocation?: boolean;
    isHidden?: boolean;
    packageName?: string;
  }): number {
    let score = 0;
    
    // ✅ WHITELIST CHECK - If legitimate, return 0 immediately
    if (indicators.packageName && this.isLegitimateSystemPackage(indicators.packageName)) {
      console.debug(`✅ [ThreatScore] Whitelisted package, returning 0: ${indicators.packageName}`);
      return 0;
    }
    
    // Known malware - highest priority (but verify it's not whitelisted above)
    if (indicators.isKnownMalware) {
      switch (indicators.malwareSeverity) {
        case 'critical': score += 95; break; // Raised from 90
        case 'high': score += 75; break; // Raised from 70
        case 'medium': score += 55; break; // Raised from 50
        case 'low': score += 35; break; // Raised from 30
      }
    }
    
    // Virus signature match - very high confidence
    if (indicators.hasVirusSignature) {
      score += 70; // Raised from 60
    }
    
    // Fake system app - very high risk
    if (indicators.isFakeSystemApp) score += 45; // Raised from 40
    
    // Dangerous permissions (reduced weight - many legit apps have these)
    if (indicators.hasDangerousPermissions) {
      switch (indicators.permissionRisk) {
        case 'critical': score += 30; break; // Reduced from 35
        case 'high': score += 20; break; // Reduced from 25
        case 'medium': score += 10; break; // Reduced from 15
      }
    }
    
    // Suspicious patterns (reduced weight)
    if (indicators.hasSuspiciousPattern) score += 20; // Reduced from 25
    
    // Dangerous extension in wrong location
    if (indicators.hasDangerousExtension && indicators.isInSuspiciousLocation) {
      score += 25; // Reduced from 30
    } else if (indicators.hasDangerousExtension) {
      score += 5; // Reduced from 10
    }
    
    // Suspicious package name (reduced weight)
    if (indicators.hasSuspiciousPackage) score += 15; // Reduced from 20
    
    // Suspicious naming patterns (reduced weight)
    if (indicators.hasSuspiciousNaming) score += 10; // Reduced from 15
    
    // Obfuscated name (reduced weight)
    if (indicators.hasObfuscatedName) score += 8; // Reduced from 10
    
    // Hidden file (reduced weight)
    if (indicators.isHidden) score += 5; // Reduced from 10
    
    // CVSS score contribution (reduced weight)
    if (indicators.cvssScore) {
      score += (indicators.cvssScore / 10) * 12; // Reduced from 15
    }
    
    return Math.min(Math.round(score), 100);
  }

  /**
   * Dangerous file extensions
   */
  static readonly DANGEROUS_EXTENSIONS = [
    '.apk', '.dex', '.so', '.elf', '.odex', '.jar', '.class',
    '.sh', '.bin', '.dat', '.payload', '.exe', '.dll', '.vbs',
    '.js', '.bat', '.cmd', '.scr', '.pif'
  ];

  /**
   * Check if file extension is dangerous
   */
  
  static isDangerousExtension(filename: string): boolean {
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) return false; // No extension
    const ext = filename.substring(lastDotIndex).toLowerCase();
    return this.DANGEROUS_EXTENSIONS.includes(ext);
  }  /**
   * Check if filename matches known malware
   */
  static isMaliciousFilename(filename: string): ThreatSignature | null {
    // Only flag if filename has explicit malware keywords
    const malwareKeywords = [
      'droidkungfu', 'ginmaster', 'basebridge', 'fakeinstaller',
      'obad', 'notcompat', 'zsone', 'fakeplayer', 'plankton',
      'lotoor', 'droiddream', 'godless', 'agentsmith', 'xhelper',
      'joker', 'anubis', 'flubot', 'cerberus', 'hydra'
    ];
    
    const lower = filename.toLowerCase();
    const hasKeyword = malwareKeywords.some(k => lower.includes(k));
    
    if (!hasKeyword) return null;
    
    return {
      name: 'Potential Malware',
      type: 'malware',
      severity: 'high',
      patterns: [],
      description: 'File name matches known malware pattern',
      cvssScore: 7.5
    };
  }

  /**
   * Get threat severity from score
   */
  static getThreatSeverity(score: number): 'critical' | 'high' | 'medium' | 'low' {
    if (score >= 80) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 40) return 'medium';
    return 'low';
  }

  /**
   * Get threat level from score (ULTRA-CONSERVATIVE thresholds)
   */
  static getThreatLevel(score: number): 'threat' | 'suspicious' | 'clean' {
    if (score >= 75) return 'threat'; // Raised from 70
    if (score >= 50) return 'suspicious'; // Raised from 40
    return 'clean';
  }

  /**
   * ✅ ENHANCED: Check if app is known malware
   * Now checks whitelist to prevent false positives
   */
  static isMaliciousApp(packageName: string, appName: string): ThreatSignature | null {
    if (!packageName && !appName) return null;
    
    // ✅ CHECK WHITELIST FIRST
    if (packageName && this.isLegitimateSystemPackage(packageName)) {
      return null; // Whitelisted, definitely not malware
    }
    
    const lowerPackage = packageName?.toLowerCase() || '';
    const lowerApp = appName?.toLowerCase() || '';
    
    // Only flag if there are EXPLICIT malware indicators
    const explicitMalwareKeywords = [
      'joker', 'anubis', 'flubot', 'cerberus', 'hydra',
      'pegasus', 'droidjack', 'ahmyth', 'androrat',
      'simplocker', 'lockerdroid', 'triada', 'ghostpush',
      'hummingbad', 'vultur', 'teabot', 'sharkbot', 'brata',
      'xenomorph', 'fake', 'virus', 'malware', 'trojan'
    ];
    
    const hasExplicitMalware = explicitMalwareKeywords.some(keyword => 
      lowerPackage.includes(keyword) || lowerApp.includes(keyword)
    );
    
    if (!hasExplicitMalware) {
      return null; // No explicit malware indicators
    }
    
    // Known malware families database
    const knownMalware = this.KNOWN_MALICIOUS_APPS.find(malware => {
      if (malware.packageName && lowerPackage === malware.packageName.toLowerCase()) {
        return true;
      }
      if (malware.appName && lowerApp.includes(malware.appName.toLowerCase())) {
        return true;
      }
      return false;
    });
    
    if (knownMalware) {
      return {
        name: knownMalware.name,
        type: knownMalware.type,
        severity: knownMalware.severity,
        patterns: [packageName || appName],
        description: knownMalware.description,
        cvssScore: knownMalware.cvssScore,
        family: knownMalware.family
      };
    }
    
    // Generic malware detection
    if (hasExplicitMalware) {
      return {
        name: 'Potential Malware',
        type: 'malware',
        severity: 'high',
        patterns: [packageName || appName],
        description: 'App contains malware indicators',
        cvssScore: 7.0
      };
    }
    
    return null;
  }

  /**
   * Known malicious apps database
   */
  private static readonly KNOWN_MALICIOUS_APPS = [
    {
      name: 'Joker Malware',
      packageName: '',
      appName: 'joker',
      type: 'malware' as const,
      severity: 'critical' as const,
      description: 'SMS fraud and subscription scam malware',
      cvssScore: 9.0,
      family: 'Joker'
    },
    {
      name: 'Anubis Banking Trojan',
      packageName: '',
      appName: 'anubis',
      type: 'banker' as const,
      severity: 'critical' as const,
      description: 'Banking credential stealer',
      cvssScore: 9.5,
      family: 'Anubis'
    },
    {
      name: 'FluBot Malware',
      packageName: '',
      appName: 'flubot',
      type: 'trojan' as const,
      severity: 'critical' as const,
      description: 'SMS phishing and credential theft',
      cvssScore: 9.0,
      family: 'FluBot'
    },
    {
      name: 'Fake System App',
      packageName: 'com.android.fake',
      appName: '',
      type: 'trojan' as const,
      severity: 'high' as const,
      description: 'Disguised as system application',
      cvssScore: 8.5,
      family: 'FakeApp'
    },
    {
      name: 'Agent Smith',
      packageName: '',
      appName: 'agentsmith',
      type: 'malware' as const,
      severity: 'high' as const,
      description: 'Replaces legitimate apps with malicious versions',
      cvssScore: 8.0,
      family: 'AgentSmith'
    }
  ];
}

export default VirusDatabase;