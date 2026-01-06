import { PolicyItem, PolicyList } from '@/types/webshieldtypes';
import * as SecureStore from 'expo-secure-store';
import { DomainParser } from './DomainParser';

const ALLOWLIST_KEY = 'webshield_allowlist';
const BLOCKLIST_KEY = 'webshield_blocklist';
const ONCE_ALLOW_KEY = 'webshield_once_allow';


export class PolicyService {
  private static allowlistCache: Map<string, PolicyItem> = new Map();
  private static blocklistCache: Map<string, PolicyItem> = new Map();
  private static onceAllowCache: Set<string> = new Set();
  private static initialized = false;
  private static initPromise: Promise<void> | null = null;

  static async initialize(): Promise<void> {
    if (this.initialized) return;
  if (this.initPromise) return this.initPromise;
    
   this.initPromise = this.doInitialize();
   return this.initPromise;
 }
  private static async doInitialize(): Promise<void> {
    try {
      const [allowlistData, blocklistData, onceAllowData] = await Promise.all([
        SecureStore.getItemAsync(ALLOWLIST_KEY),
        SecureStore.getItemAsync(BLOCKLIST_KEY),
        SecureStore.getItemAsync(ONCE_ALLOW_KEY),
      ]);

      if (allowlistData) {
        const items: PolicyItem[] = JSON.parse(allowlistData);
        items.forEach(item => this.allowlistCache.set(item.domain, item));
      }

      if (blocklistData) {
        const items: PolicyItem[] = JSON.parse(blocklistData);
        items.forEach(item => this.blocklistCache.set(item.domain, item));
      }

      if (onceAllowData) {
        const urls: string[] = JSON.parse(onceAllowData);
        urls.forEach(url => this.onceAllowCache.add(url));
      }

      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize PolicyService:', error);
      this.initPromise = null; // Allow retry on failure
      throw error;
    }  }

  static async isAllowed(url: string): Promise<boolean> {
    await this.initialize();
    const domainInfo = DomainParser.extractDomain(url);
    if (!domainInfo || !domainInfo.domain || domainInfo.domain.trim() === '') {
      return false;
    }
    const domain = DomainParser.normalize(domainInfo.domain);
    return this.allowlistCache.has(domain);
  }

  static async isBlocked(url: string): Promise<boolean> {
    await this.initialize();
    const domainInfo = DomainParser.extractDomain(url);
    if (!domainInfo || !domainInfo.domain || domainInfo.domain.trim() === '') {
      return false;
    }
    const domain = DomainParser.normalize(domainInfo.domain);
    return this.blocklistCache.has(domain);
  }

  static async isAllowedOnce(url: string): Promise<boolean> {
    await this.initialize();
    return this.onceAllowCache.has(url);
  }

  static async allow(url: string): Promise<void> {
    await this.initialize();
    const domainInfo = DomainParser.extractDomain(url);
    if (!domainInfo || !domainInfo.domain || domainInfo.domain.trim() === '') {
      return;
    }
    const domain = DomainParser.normalize(domainInfo.domain);
    
    const item: PolicyItem = {
      domain,
      type: 'allow',
      addedAt: Date.now(),
      source: 'user',
    };
    
    this.allowlistCache.set(domain, item);
    this.blocklistCache.delete(domain);
    
    await this.persist();
  }

  static async block(url: string): Promise<void> {
    await this.initialize();
    const domainInfo = DomainParser.extractDomain(url);
    if (!domainInfo || !domainInfo.domain || domainInfo.domain.trim() === '') {
      return;
    }
    const domain = DomainParser.normalize(domainInfo.domain);
    
    const item: PolicyItem = {
      domain,
      type: 'block',
      addedAt: Date.now(),
      source: 'user',
    };
    
    this.blocklistCache.set(domain, item);
    this.allowlistCache.delete(domain);
    
    await this.persist();
  }

  static async allowOnce(url: string): Promise<void> {
    await this.initialize();
    this.onceAllowCache.add(url);
    
    try {
      const urls = Array.from(this.onceAllowCache);
      await SecureStore.setItemAsync(ONCE_ALLOW_KEY, JSON.stringify(urls));
    } catch (error) {
      console.error('Failed to persist once-allow:', error);
    }
  }

  static async remove(domain: string): Promise<void> {
    await this.initialize();
    if (!domain || domain.trim() === '') {
      return;
    }
    const normalized = DomainParser.normalize(domain);
    
    this.allowlistCache.delete(normalized);
    this.blocklistCache.delete(normalized);
    
    await this.persist();
  }

  static async getAllowlist(): Promise<PolicyItem[]> {
    await this.initialize();
    return Array.from(this.allowlistCache.values()).sort((a, b) => b.addedAt - a.addedAt);
  }

  static async getBlocklist(): Promise<PolicyItem[]> {
    await this.initialize();
    return Array.from(this.blocklistCache.values()).sort((a, b) => b.addedAt - a.addedAt);
  }

  static async getPolicyList(): Promise<PolicyList> {
    const [allowlist, blocklist] = await Promise.all([
      this.getAllowlist(),
      this.getBlocklist(),
    ]);
    
    return { allowlist, blocklist };
  }

  static async clearAll(): Promise<void> {
    await this.initialize();
    this.allowlistCache.clear();
    this.blocklistCache.clear();
    this.onceAllowCache.clear();
    
    await Promise.all([
      SecureStore.deleteItemAsync(ALLOWLIST_KEY),
      SecureStore.deleteItemAsync(BLOCKLIST_KEY),
      SecureStore.deleteItemAsync(ONCE_ALLOW_KEY),
    ]);
  }

  static clearOnceAllowCache(): void {
    this.onceAllowCache.clear();
  }

  private static async persist(): Promise<void> {
    try {
      const allowlist = Array.from(this.allowlistCache.values());
      const blocklist = Array.from(this.blocklistCache.values());
      
      await Promise.all([
        SecureStore.setItemAsync(ALLOWLIST_KEY, JSON.stringify(allowlist)),
        SecureStore.setItemAsync(BLOCKLIST_KEY, JSON.stringify(blocklist)),
      ]);
    } catch (error) {
      console.error('Failed to persist policies:', error);
    }
  }
}