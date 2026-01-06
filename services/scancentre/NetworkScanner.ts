// services/scancentre/NetworkScanner.ts
import { NetworkFinding } from '@/types/scancentretypes';
import { Platform } from 'react-native';
import { NetworkInfo } from 'react-native-network-info';

// NOTE: Current implementation uses HTTP-based port detection (fetch) which only works for HTTP(S) services.
// For proper TCP port scanning that detects non-HTTP services (SSH, FTP, RDP, etc.), native TCP socket support
// is required. However, react-native-tcp-socket is not compatible with Expo's managed workflow.
// To implement proper TCP port scanning, this app would need to:
// 1. Use expo-dev-client and eject from managed workflow, or
// 2. Use a custom native module, or
// 3. Implement server-side port scanning via API calls.
// As a limitation, this implementation will falsely mark non-HTTP ports as closed.

export interface NetworkScanConfig {
  timeoutMs?: number;
  concurrentScans?: number;
  scanPorts?: boolean;
  commonPorts?: number[];
  suspiciousPorts?: number[];
  quickScan?: boolean; // Only scan common IP ranges
}

export interface NetworkScanProgress {
  current: number;
  total: number;
  percentage: number;
  currentIp?: string;
}

export type NetworkScanProgressCallback = (progress: NetworkScanProgress) => void;

const DEFAULT_CONFIG: Required<NetworkScanConfig> = {
  timeoutMs: 500,        // Reduced from 1000ms
  concurrentScans: 20,   // Increased from 10
  scanPorts: true,
  commonPorts: [80, 443, 8080, 22], // Reduced port list for speed
  suspiciousPorts: [21, 23, 445, 3389],
  quickScan: true,       // Enable quick scan by default
};

// Common IP ranges for quick scanning
const QUICK_SCAN_RANGES = [
  { start: 1, end: 10 },     // Router and common devices
  { start: 100, end: 150 },  // DHCP range for many routers
  { start: 200, end: 254 },  // Upper range
];

export class NetworkScanner {
  private config: Required<NetworkScanConfig>;
  private cancelled: boolean = false;

  constructor(config?: NetworkScanConfig) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Cancel the current scan
   */
  public cancel(): void {
    this.cancelled = true;
  }

  /**
   * Reset cancelled state
   */
  private reset(): void {
    this.cancelled = false;
  }

  /**
   * Get the local IP address
   */
  public async getLocalIpAddress(): Promise<string | null> {
    try {
      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        const ip = await NetworkInfo.getIPV4Address();
        return ip;
      }
      return null;
    } catch (error) {
      console.error('Error getting IP address:', error);
      return null;
    }
  }

  /**
   * Get the gateway IP address
   */
  public async getGatewayIp(): Promise<string | null> {
    try {
      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        const gateway = await NetworkInfo.getGatewayIPAddress();
        return gateway;
      }
      return null;
    } catch (error) {
      console.error('Error getting gateway IP:', error);
      return null;
    }
  }

  /**
   * Get network subnet mask
   */
  public async getSubnetMask(): Promise<string | null> {
    try {
      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        const subnet = await NetworkInfo.getSubnet();
        return subnet;
      }
      return null;
    } catch (error) {
      console.error('Error getting subnet mask:', error);
      return null;
    }
  }

  /**
   * Scan the entire network
   */
  public async scanNetwork(
    onProgress?: NetworkScanProgressCallback
  ): Promise<NetworkFinding[]> {
    this.reset();

    // Get local IP to determine subnet
    const localIp = await this.getLocalIpAddress();
    if (!localIp) {
      throw new Error('Unable to retrieve local IP address');
    }

    // Extract subnet (assumes /24 network)
    const subnet = localIp.split('.').slice(0, 3).join('.') + '.';
    
    return this.scanSubnet(subnet, onProgress);
  }

  /**
   * Scan a specific subnet with optimized strategy
   */
  public async scanSubnet(
    subnet: string,
    onProgress?: NetworkScanProgressCallback
  ): Promise<NetworkFinding[]> {
    const devices: NetworkFinding[] = [];
    
    if (this.config.quickScan) {
      return this.quickScanSubnet(subnet, onProgress);
    }

    // Full scan
    const totalHosts = 254;
    let scannedCount = 0;

    for (let i = 1; i <= totalHosts; i += this.config.concurrentScans) {
      if (this.cancelled) break;

      const batch: Promise<NetworkFinding | null>[] = [];
      const batchSize = Math.min(this.config.concurrentScans, totalHosts - i + 1);
      
      for (let j = 0; j < batchSize; j++) {
        const hostNum = i + j;
        batch.push(this.scanHost(subnet, hostNum));
      }

      const results = await Promise.all(batch);
      const validDevices = results.filter((d): d is NetworkFinding => d !== null);
      devices.push(...validDevices);

      scannedCount += batchSize;
      
      if (onProgress) {
        const percentage = Math.round((scannedCount / totalHosts) * 100);
        onProgress({
          current: scannedCount,
          total: totalHosts,
          percentage,
          currentIp: `${subnet}${i + batchSize - 1}`,
        });
      }
    }

    return devices;
  }

  /**
   * Quick scan - only scan likely IP ranges
   */
  private async quickScanSubnet(
    subnet: string,
    onProgress?: NetworkScanProgressCallback
  ): Promise<NetworkFinding[]> {
    const devices: NetworkFinding[] = [];
    
    // Calculate total hosts to scan in quick mode
    const totalHosts = QUICK_SCAN_RANGES.reduce(
      (sum, range) => sum + (range.end - range.start + 1),
      0
    );
    
    let scannedCount = 0;

    for (const range of QUICK_SCAN_RANGES) {
      if (this.cancelled) break;

      for (let i = range.start; i <= range.end; i += this.config.concurrentScans) {
        if (this.cancelled) break;

        const batch: Promise<NetworkFinding | null>[] = [];
        const batchEnd = Math.min(i + this.config.concurrentScans - 1, range.end);
        
        for (let hostNum = i; hostNum <= batchEnd; hostNum++) {
          batch.push(this.scanHost(subnet, hostNum));
        }

        const results = await Promise.all(batch);
        const validDevices = results.filter((d): d is NetworkFinding => d !== null);
        devices.push(...validDevices);

        scannedCount += (batchEnd - i + 1);
        
        if (onProgress) {
          const percentage = Math.round((scannedCount / totalHosts) * 100);
          onProgress({
            current: scannedCount,
            total: totalHosts,
            percentage,
            currentIp: `${subnet}${batchEnd}`,
          });
        }
      }
    }

    return devices;
  }

  /**
   * Scan a single host with optimizations
   */
  private async scanHost(subnet: string, hostNum: number): Promise<NetworkFinding | null> {
    const ip = `${subnet}${hostNum}`;

    try {
      // Quick reachability check
      const reachabilityResult = await this.quickCheckReachability(ip);
      if (!reachabilityResult.reachable) return null;

      // Scan ports if enabled (only on reachable hosts)
      const openPorts = this.config.scanPorts 
        ? await this.quickScanPorts(ip) 
        : [];

      // Determine threat level
      const threatLevel = this.determineThreatLevel(openPorts);
      const reason = this.getThreatReason(openPorts, threatLevel);

      return {
         id: ip,
        name: reachabilityResult.serverSoftware || `Device-${hostNum}`,
         ipAddress: ip,
        hostname: `device-${hostNum}.local`,
         type: 'network',
         path: ip,
         timestamp: Date.now(),
         threatLevel,
         reason,
         ports: openPorts,
         latencyMs: reachabilityResult.latency,
       };
    } catch {
      return null;
    }
  }

  /**
   * Quick reachability check - tries only most common ports
   */
  private async quickCheckReachability(
    ip: string
  ): Promise<{ reachable: boolean; latency: number; serverSoftware?: string }> {
    const startTime = Date.now();
    
    // Try most common ports first
    const quickChecks = [
      { protocol: 'http', port: '' },
      { protocol: 'https', port: '' },
      { protocol: 'http', port: ':8080' },
    ];

    for (const check of quickChecks) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(
          () => controller.abort(),
          this.config.timeoutMs
        );

        const response = await fetch(`${check.protocol}://${ip}${check.port}`, {
          method: 'HEAD',
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        
        const latency = Date.now() - startTime;
        const serverSoftware = response.headers.get('server') || undefined;
        return { reachable: true, latency, serverSoftware };
      } catch {
        // Try next
      }
    }

    return { reachable: false, latency: 0 };
  }

  /**
   * Quick port scan - only scan specified ports
   */
  private async quickScanPorts(ip: string): Promise<number[]> {
    const openPorts: number[] = [];
    
    // Scan ports concurrently
    const portChecks = this.config.commonPorts.map(port =>
      this.quickCheckPort(ip, port).then(isOpen => ({ port, isOpen }))
    );

    const results = await Promise.all(portChecks);
    
    results.forEach(({ port, isOpen }) => {
      if (isOpen) {
        openPorts.push(port);
      }
    });

    return openPorts;
  }

  /**
   * Quick port check with minimal timeout
   * NOTE: This implementation uses HTTP-based detection which only works for HTTP(S) services.
   * Non-HTTP services (SSH, FTP, RDP, SMB, etc.) will be incorrectly marked as closed.
   * For proper TCP port scanning, native socket support is required (see note at top of file).
   */
  private async quickCheckPort(ip: string, port: number): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        this.config.timeoutMs
      );

      // Try most likely protocol for this port
      const protocol = port === 443 || port === 8443 ? 'https' : 'http';
      
      await fetch(`${protocol}://${ip}:${port}`, {
        method: 'HEAD',
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Determine threat level based on open ports
   */
  private determineThreatLevel(openPorts: number[]): NetworkFinding['threatLevel'] {
    if (openPorts.length === 0) return 'safe';

    const hasSuspiciousPorts = openPorts.some(port =>
      this.config.suspiciousPorts.includes(port)
    );

    if (hasSuspiciousPorts) return 'suspicious';

    if (openPorts.length > 5) return 'suspicious';

    return 'safe';
  }

  /**
   * Get threat reason description
   */
  private getThreatReason(
    openPorts: number[],
    threatLevel: NetworkFinding['threatLevel']
  ): string {
    if (threatLevel === 'safe') {
      return openPorts.length === 0
        ? 'No open ports detected'
        : `${openPorts.length} common service${openPorts.length > 1 ? 's' : ''} detected`;
    }

    const portNames: Record<number, string> = {
      21: 'FTP',
      22: 'SSH',
      23: 'Telnet',
      25: 'SMTP',
      53: 'DNS',
      80: 'HTTP',
      110: 'POP3',
      143: 'IMAP',
      443: 'HTTPS',
      445: 'SMB',
      3306: 'MySQL',
      3389: 'RDP',
      5432: 'PostgreSQL',
      8080: 'HTTP-Alt',
      8443: 'HTTPS-Alt',
    };

    const suspiciousServices = openPorts
      .filter(p => this.config.suspiciousPorts.includes(p))
      .map(p => portNames[p] || `Port ${p}`)
      .filter(Boolean);

    if (suspiciousServices.length > 0) {
      return `Potentially risky services: ${suspiciousServices.join(', ')}`;
    }

    return `${openPorts.length} open ports detected - review recommended`;
  }

  /**
   * Get service name for a port
   */
  public getServiceName(port: number): string {
    const services: Record<number, string> = {
      21: 'FTP',
      22: 'SSH',
      23: 'Telnet',
      25: 'SMTP',
      53: 'DNS',
      80: 'HTTP',
      110: 'POP3',
      143: 'IMAP',
      443: 'HTTPS',
      445: 'SMB',
      3306: 'MySQL',
      3389: 'RDP',
      5432: 'PostgreSQL',
      8080: 'HTTP-Alt',
      8443: 'HTTPS-Alt',
    };

    return services[port] || `Port ${port}`;
  }
}

// Export singleton instance with optimized config
export const networkScanner = new NetworkScanner({
  timeoutMs: 500,
  concurrentScans: 20,
  quickScan: true,
});
