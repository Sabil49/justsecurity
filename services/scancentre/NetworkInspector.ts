  // services/scancentre/NetworkInspector.ts

import { createFinding } from '@/app/scancentre/Finding';
import { HIGH_RISK_PORTS } from '@/app/scancentre/ScanSettings';
import { NetworkFinding } from '@/types/scancentretypes';
import * as Network from 'expo-network';

interface NetworkDevice {
  ip: string;
  hostname?: string;
  mac?: string;
  deviceType?: string;
  ports?: number[];
  latencyMs?: number;
}

export class NetworkInspector {
  private isPaused = false;

  /**
   * Set pause state
   */
  setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  /**
   * Check if scanner is paused
   */
  isPausedState(): boolean {
    return this.isPaused;
  }

  /**
   * Reset scanner state
   */
  reset(): void {
    this.isPaused = false;
  }

  /**
   * Scan local network for devices and threats
   * NOTE: This is mostly mocked for Expo managed workflow
   * Real implementation would require native modules or prebuild
   */
  async scanNetwork(
    onProgress: (current: number, total: number) => void
  ): Promise<NetworkFinding[]> {
    const findings: NetworkFinding[] = [];
    
    // Get current network info
    const networkState = await Network.getNetworkStateAsync();
    const ipAddress = await Network.getIpAddressAsync();
    
    if (!networkState.isConnected) {
      return findings;
    }

    // Mock device discovery (in real implementation, would scan local network)
    const mockDevices = await this.mockDeviceDiscovery(ipAddress);
    const total = mockDevices.length;

    for (let i = 0; i < mockDevices.length; i++) {
      if (this.isPaused) break;
      
      onProgress(i + 1, total);
      
      const device = mockDevices[i];
      const finding = await this.analyzeDevice(device);
      
      if (finding) {
        findings.push(finding);
      }

      // Simulate scanning delay
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return findings;
  }

  /**
   * Check specific domain/IP for threats
   */
  async checkEndpoint(hostname: string): Promise<NetworkFinding | null> {
    try {
      const start = Date.now();
      
      // Simulate network request
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const latency = Date.now() - start;
      
      // Check against threat indicators
      const threatLevel = this.assessThreatLevel(hostname);
      
      if (threatLevel !== 'clean') {
        return {
          ...createFinding(
            'network',
            hostname,
            hostname,
            threatLevel,
            'Suspicious network endpoint',
            this.getThreatReason(hostname)
          ),
          type: 'network',
          hostname,
          latencyMs: latency,
        };
      }
    } catch (error) {
      console.error('Error checking endpoint:', error);
    }
    
    return null;
  }

  /**
   * Get current network information
   */
  async getNetworkInfo(): Promise<{
    type: string;
    ip: string;
    isConnected: boolean;
    isInternetReachable: boolean;
  }> {
    try {
      const state = await Network.getNetworkStateAsync();
      const ip = await Network.getIpAddressAsync();
      
      return {
        type: state.type || 'unknown',
        ip: ip || 'unknown',
        isConnected: state.isConnected || false,
        isInternetReachable: state.isInternetReachable || false,
      };
    } catch (error) {
      console.error('Failed to get network info:', error);
      return {
        type: 'unknown',
        ip: 'unknown',
        isConnected: false,
        isInternetReachable: false,
      };
    }
  }
  /**
   * Mock device discovery (replace with actual network scanning in native build)
   */
  private async mockDeviceDiscovery(localIp: string): Promise<NetworkDevice[]> {
    // Generate mock devices based on local IP
    const baseIp = localIp.substring(0, localIp.lastIndexOf('.'));
    const devices: NetworkDevice[] = [];

    // Router
    devices.push({
      ip: `${baseIp}.1`,
      hostname: 'router.local',
      deviceType: 'Router',
      ports: [80, 443],
      latencyMs: 5,
    });

    // Current device
    devices.push({
      ip: localIp,
      hostname: 'This Device',
      deviceType: 'Mobile',
      ports: [],
      latencyMs: 0,
    });

    // Mock additional devices (2-5 random devices)
    const deviceCount = Math.floor(Math.random() * 4) + 2;
    for (let i = 0; i < deviceCount; i++) {
      const randomHost = Math.floor(Math.random() * 250) + 2;
      devices.push({
        ip: `${baseIp}.${randomHost}`,
        hostname: this.generateRandomHostname(),
        deviceType: this.getRandomDeviceType(),
        ports: this.getRandomPorts(),
        latencyMs: Math.floor(Math.random() * 100) + 10,
      });
    }

    return devices;
  }

  /**
   * Analyze device for security threats
   */
  private async analyzeDevice(device: NetworkDevice): Promise<NetworkFinding | null> {
    const threats: string[] = [];
    let threatLevel: 'clean' | 'suspicious' | 'threat' = 'clean';

    // Check for high-risk open ports
    if (device.ports) {
      const riskyPorts = device.ports.filter(port => HIGH_RISK_PORTS.includes(port));
      if (riskyPorts.length > 0) {
        threats.push(`Open risky ports: ${riskyPorts.join(', ')}`);
        threatLevel = 'suspicious';
      }

      // Too many open ports
      if (device.ports.length > 10) {
        threats.push(`Unusual number of open ports: ${device.ports.length}`);
        threatLevel = 'suspicious';
      }
    }

    // Check hostname for suspicious patterns
    if (device.hostname) {
      if (this.isSuspiciousHostname(device.hostname)) {
        threats.push('Suspicious hostname pattern');
        threatLevel = 'threat';
      }
    }

    // Check for high latency
    if (device.latencyMs && device.latencyMs > 500) {
      threats.push(`High latency: ${device.latencyMs}ms`);
      if (threatLevel === 'clean') threatLevel = 'suspicious';
    }

    if (threats.length > 0) {
      return {
        ...createFinding(
          'network',
          device.ip,
          device.hostname || device.ip,
          threatLevel,
          threats[0],
          threats.join('\n')
        ),
        type: 'network',
        ip: device.ip,
        hostname: device.hostname,
        ports: device.ports,
        latencyMs: device.latencyMs,
        deviceType: device.deviceType,
      };
    }

    return null;
  }

  private assessThreatLevel(hostname: string): 'clean' | 'suspicious' | 'threat' {
    const suspicious = [
      /phish/i,
      /malware/i,
      /hack/i,
      /trojan/i,
      /virus/i,
      /spam/i,
      /scam/i,
    ];

    for (const pattern of suspicious) {
      if (pattern.test(hostname)) {
        return 'threat';
      }
    }

    // Check for unusual TLD
    if (hostname.match(/\.(tk|ml|ga|cf|gq)$/)) {
      return 'suspicious';
    }

    return 'clean';
  }

  private getThreatReason(hostname: string): string {
    if (/phish/i.test(hostname)) return 'Potential phishing domain';
    if (/malware|virus|trojan/i.test(hostname)) return 'Known malware distribution';
    if (/spam|scam/i.test(hostname)) return 'Associated with spam/scam activity';
    if (hostname.match(/\.(tk|ml|ga|cf|gq)$/)) return 'Suspicious top-level domain';
    return 'Suspicious network activity detected';
  }
  private isSuspiciousHostname(hostname: string): boolean {
    // Check for random-looking hostnames
    const alphanumericOnly = hostname.replace(/[^a-z0-9]/gi, '');
    if (alphanumericOnly.length === 0) return false;
    const digitRatio = (hostname.match(/\d/g) || []).length / alphanumericOnly.length;
    
    if (digitRatio > 0.5) return true;
    
    // Check suspicious patterns
    if (this.assessThreatLevel(hostname) !== 'clean') return true;
    
    return false;
  } 
  private generateRandomHostname(): string {
    const types = ['PC', 'Laptop', 'Phone', 'Tablet', 'TV', 'Printer', 'Camera', 'Speaker'];
    const brands = ['Samsung', 'Apple', 'HP', 'Dell', 'LG', 'Sony', 'Canon', 'Epson'];
    const type = types[Math.floor(Math.random() * types.length)];
    const brand = brands[Math.floor(Math.random() * brands.length)];
    return `${brand}-${type}`;
  }

  private getRandomDeviceType(): string {
    const types = ['Computer', 'Mobile', 'Smart TV', 'IoT Device', 'Printer', 'Camera', 'Unknown'];
    return types[Math.floor(Math.random() * types.length)];
  }

  private getRandomPorts(): number[] {
    const allPorts = [80, 443, 22, 21, 25, 8080, 3306, 5432];
    const count = Math.floor(Math.random() * 4);
    const ports: number[] = [];
    
    while (ports.length < count && ports.length < allPorts.length) {
      const port = allPorts[Math.floor(Math.random() * allPorts.length)];
      if (!ports.includes(port)) {
        ports.push(port);
      }
    }
    
    return ports.sort((a, b) => a - b);
  }
}