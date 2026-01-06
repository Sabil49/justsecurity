import { DomainInfo, UrlMetadata } from '@/types/webshieldtypes';
export class DomainParser {
  private static readonly SUSPICIOUS_TLDS = [
    '.xyz', '.top', '.tk', '.ml', '.ga', '.cf', '.gq',
    '.zip', '.work', '.click', '.loan', '.download', '.faith'
  ];

   private static readonly TRUSTED_BRANDS = [
    'google', 'facebook', 'amazon', 'paypal', 'microsoft',
    'apple', 'netflix', 'instagram', 'twitter', 'x', 'linkedin'
  ];

  private static readonly LEGITIMATE_DOMAINS = [
    'google.com', 'facebook.com', 'amazon.com', 'paypal.com', 'microsoft.com',
    'apple.com', 'netflix.com', 'instagram.com', 'twitter.com', 'x.com', 'linkedin.com'
  ];
  static parse(url: string): UrlMetadata {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;
      const parts = hostname.split('.');
      
      const tld = parts.length > 1 ? `.${parts[parts.length - 1]}` : '';
      const domain = parts.length > 1 ? parts[parts.length - 2] : hostname;
      const subdomain = parts.length > 2 ? parts.slice(0, -2).join('.') : '';

      return {
        url,
        protocol: urlObj.protocol,
        hostname: hostname,
        domain,
        subdomain,
        tld,
        path: urlObj.pathname,
        query: urlObj.search,
        isPunycode: hostname.includes('xn--'),
        isIPAddress: this.isIPAddress(hostname),
      };
    } catch (error) {
      return {
        url,
        protocol: '',
        hostname: '',
        domain: '',
        subdomain: '',
        tld: '',
        path: '',
        query: '',
        isPunycode: false,
        isIPAddress: false,
      };
    }
  }

  static extractDomain(url: string): DomainInfo {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;
      const hasPunycode = hostname.includes('xn--');
      
      return {
        domain: hostname,
        normalized: this.normalize(hostname),
        isValid: true,
        hasPunycode,
        decoded: hasPunycode ? this.decodePunycode(hostname) : hostname,
      };
    } catch (error) {
      return {
        domain: url,
        normalized: url,
        isValid: false,
        hasPunycode: false,
        decoded: url,
      };
    }
  }

  static normalize(domain: string): string {
    return domain.toLowerCase().replace(/^www\./, '');
  }

  static decodePunycode(domain: string): string {
  try {
    // The URL API automatically handles punycode decoding
    // Just create a dummy URL with the domain
    const url = new URL(`http://${domain}`);
    return url.hostname;
  } catch (error) {
    return domain;
  }
}

  private static punycodeToUnicode(encoded: string): string {
    try {
      if (!encoded.startsWith('xn--')) return encoded;
      const punycode = encoded.substring(4);
      
      const delimiter = punycode.lastIndexOf('-');
      const base = delimiter > 0 ? punycode.substring(0, delimiter) : '';
      const extended = delimiter >= 0 ? punycode.substring(delimiter + 1) : punycode;
      
      let output = base.split('');
      let n = 128;
      let i = 0;
      let bias = 72;
      
      for (let j = 0; j < extended.length; ) {
        const oldi = i;
        let w = 1;
        for (let k = 36; ; k += 36) {
          if (j >= extended.length) break;
          const digit = this.decodeDigit(extended[j++]);
          if (digit >= 36) break;
          i += digit * w;
          const t = k <= bias ? 1 : (k >= bias + 26 ? 26 : k - bias);
          if (digit < t) break;
          w *= 36 - t;
        }
        
        bias = this.adapt(i - oldi, output.length + 1, oldi === 0);
        n += Math.floor(i / (output.length + 1));
        i %= output.length + 1;
        output.splice(i, 0, String.fromCodePoint(n));
        i++;
      }
      
      return output.join('');
    } catch (error) {
      return encoded;
    }
  }

  private static decodeDigit(cp: string): number {
    const code = cp.charCodeAt(0);
    return code - 48 < 10 ? code - 22 : code - 65 < 26 ? code - 65 : code - 97 < 26 ? code - 97 : 36;
  }

  private static adapt(delta: number, numPoints: number, firstTime: boolean): number {
    delta = firstTime ? Math.floor(delta / 700) : delta >> 1;
    delta += Math.floor(delta / numPoints);
    let k = 0;
    while (delta > 455) {
      delta = Math.floor(delta / 35);
      k += 36;
    }
    return Math.floor(k + (36 * delta) / (delta + 38));
  }

  static isIPAddress(hostname: string): boolean {
    // Validate IPv4 with octet range check
    const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (ipv4Pattern.test(hostname)) {
      const octets = hostname.split('.');
      return octets.every(octet => {
        const num = parseInt(octet, 10);
        return num >= 0 && num <= 255;
      });
    }
    try {
      new URL(`http://[${hostname}]`);
      return true;
    } catch {
      return false;
    } 
   }
  static hasSuspiciousTLD(tld: string): boolean {
    return this.SUSPICIOUS_TLDS.includes(tld.toLowerCase());
  }

  static checkBrandSimilarity(domain: string): string | null {
   const normalized = domain.toLowerCase();
   
   // Skip if exact match with allowlist
   if (this.LEGITIMATE_DOMAINS.includes(normalized)) {
     return null;
   }
   
   // Extract second-level domain (e.g., "google" from "www.google.com" or "login.google.com")
   const parts = normalized.split('.');
   const namePart = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    
    for (const brand of this.TRUSTED_BRANDS) {
   
      // Use Levenshtein distance
      const distance = this.calculateLevenshtein(brand, namePart);
     // Use the longer of the two strings for threshold calculation
     const maxLength = Math.max(brand.length, namePart.length);
     const similarityThreshold = Math.max(1, Math.floor(maxLength * 0.3)); // ~30% errors allowed

      if (distance <= similarityThreshold) {
        return brand; // suspicious domain detected
      }
    }
    return null;
  }


  static calculateLevenshtein(a: string, b: string): number {
    const matrix: number[][] = [];
    
    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[b.length][a.length];
  }
}