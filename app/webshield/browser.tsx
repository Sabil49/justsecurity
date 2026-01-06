// app/webshield/browser.tsx - COMPLETE SECURE BROWSER
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

// ============================================================================
// CONFIGURATION
// ============================================================================
const GOOGLE_SAFE_BROWSING_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_API_KEY;
const VIRUSTOTAL_API_KEY = process.env.EXPO_PUBLIC_VIRUSTOTAL_API_KEY;

const SECURITY_CONFIG = {
  enableGoogleSafeBrowsing: !!GOOGLE_SAFE_BROWSING_API_KEY,
  enableVirusTotal: !!VIRUSTOTAL_API_KEY,
  enableLocalHeuristics: true,
  enableConnectionSecurityCheck: true,
  maxScanTimeout: 15000,
  virusTotalTimeout: 10000,
};

interface ThreatReport {
  isSafe: boolean;
  threats: string[];
  warnings: string[];
  riskScore: number;
  details: {
    googleSafeBrowsing?: any;
    virusTotal?: any;
    heuristics?: any;
    connectionSecurity?: any;
  };
}

const QUICK_LINKS = [
  { title: 'Google', url: 'https://www.google.com', icon: '🔍' },
  { title: 'News', url: 'https://news.google.com', icon: '📰' },
  { title: 'YouTube', url: 'https://www.youtube.com', icon: '▶️' },
  { title: 'GitHub', url: 'https://github.com', icon: '💻' },
];

export default function SecureBrowserScreen() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState('');
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  // ============================================================================
  // GOOGLE SAFE BROWSING
  // ============================================================================
  const checkGoogleSafeBrowsing = async (targetUrl: string) => {
    if (!GOOGLE_SAFE_BROWSING_API_KEY) return null;

    setScanProgress('Checking Google Safe Browsing...');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SECURITY_CONFIG.maxScanTimeout);

    try {
      const response = await fetch(
        `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${GOOGLE_SAFE_BROWSING_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client: { clientId: 'webshield-app', clientVersion: '1.0.0' },
            threatInfo: {
              threatTypes: [
                'MALWARE',
                'SOCIAL_ENGINEERING',
                'UNWANTED_SOFTWARE',
                'POTENTIALLY_HARMFUL_APPLICATION',
              ],
              platformTypes: ['ANY_PLATFORM'],
              threatEntryTypes: ['URL'],
              threatEntries: [{ url: targetUrl }],
            },
          }),
          signal: controller.signal,
        }
      );
      clearTimeout(timer);

      if (!response.ok) {
        throw new Error(`Google Safe Browsing error: ${response.status}`);
      }

      return response.json();
    } catch (error) {
      clearTimeout(timer);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Google Safe Browsing request timed out');
      }
      throw error;
    }
  };

  // ============================================================================
  // VIRUSTOTAL
  // ============================================================================
  const checkVirusTotal = async (targetUrl: string) => {
    if (!VIRUSTOTAL_API_KEY) return null;

    setScanProgress('Checking VirusTotal database...');
    const urlId = btoa(encodeURIComponent(targetUrl)).replace(/=/g, '');

    let reportTimer: number | undefined;
    let submitTimer: number | undefined;
    let analysisTimer: number | undefined;

    try {
      const reportController = new AbortController();
      reportTimer = setTimeout(() => reportController.abort(), SECURITY_CONFIG.virusTotalTimeout) as any;

      const reportResponse = await fetch(
        `https://www.virustotal.com/api/v3/urls/${urlId}`,
        {
          headers: { 'x-apikey': VIRUSTOTAL_API_KEY },
          signal: reportController.signal,
        }
      );
      clearTimeout(reportTimer);
      reportTimer = undefined;

      if (reportResponse.ok) {
        return reportResponse.json();
      }

      setScanProgress('Submitting URL for analysis...');
      const submitController = new AbortController();
      submitTimer = setTimeout(() => submitController.abort(), SECURITY_CONFIG.virusTotalTimeout) as any;

      const submitResponse = await fetch(
        'https://www.virustotal.com/api/v3/urls',
        {
          method: 'POST',
          headers: {
            'x-apikey': VIRUSTOTAL_API_KEY,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `url=${encodeURIComponent(targetUrl)}`,
          signal: submitController.signal,
        }
      );
      clearTimeout(submitTimer);
      submitTimer = undefined;

      if (!submitResponse.ok) {
        throw new Error('VirusTotal submission failed');
      }

      const submitData = await submitResponse.json();
      const analysisId = submitData.data.id;

      for (let i = 0; i < 5; i++) {
        await new Promise(r => setTimeout(r, 2000));
        setScanProgress(`Analyzing (${i + 1}/5)...`);

        const analysisController = new AbortController();
        analysisTimer = setTimeout(() => analysisController.abort(), SECURITY_CONFIG.virusTotalTimeout) as any;

        const analysisResponse = await fetch(
          `https://www.virustotal.com/api/v3/analyses/${analysisId}`,
          {
            headers: { 'x-apikey': VIRUSTOTAL_API_KEY },
            signal: analysisController.signal,
          }
        );
        clearTimeout(analysisTimer);
        analysisTimer = undefined;

        if (analysisResponse.ok) {
          const data = await analysisResponse.json();
          if (data.data.attributes.status === 'completed') {
            return data;
          }
        }
      }

      return null;
    } catch (error) {
      if (reportTimer) clearTimeout(reportTimer);
      if (submitTimer) clearTimeout(submitTimer);
      if (analysisTimer) clearTimeout(analysisTimer);

      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('VirusTotal request timed out');
      }
      throw error;
    }
  };

  // ============================================================================
  // LOCAL HEURISTICS
  // ============================================================================
  const performLocalHeuristics = (targetUrl: string) => {
    setScanProgress('Running local security checks...');
    const findings: string[] = [];
    let score = 0;

    try {
      const urlObj = new URL(targetUrl);
      const domain = urlObj.hostname.toLowerCase();
      const fullUrl = targetUrl.toLowerCase();

      if (urlObj.protocol !== 'https:') {
        findings.push('Not using HTTPS');
        score += 30;
      }

      if (/^(\d{1,3}\.){3}\d{1,3}$/.test(domain)) {
        findings.push('IP address instead of domain');
        score += 25;
      }

      if (domain.length > 50) {
        findings.push('Unusually long domain');
        score += 15;
      }

      if (/[^\x00-\x7F]/.test(domain)) {
        findings.push('Possible homograph attack');
        score += 30;
      }

      const phishingPatterns = [
        /\bverify\b.*\baccount\b/i,
        /\bsecure\b.*\blogin\b/i,
        /\bconfirm\b.*\bidentity\b/i,
        /-{3,}/,
        /\d{5,}/,
      ];

      phishingPatterns.forEach(p => {
        if (p.test(fullUrl)) {
          findings.push('Matches phishing pattern');
          score += 20;
        }
      });

      return {
        suspicious: score >= 40,
        findings,
        score: Math.min(score, 100),
      };
    } catch {
      return { suspicious: true, findings: ['Invalid URL'], score: 100 };
    }
  };

  // ============================================================================
  // CONNECTION SECURITY
  // ============================================================================
  const checkConnectionSecurity = async (targetUrl: string) => {
    setScanProgress('Verifying connection security...');
    const urlObj = new URL(targetUrl);

    if (urlObj.protocol !== 'https:') {
      return {
        secure: false,
        message: 'HTTPS not used',
      };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(targetUrl, {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
      });

      clearTimeout(timeout);

      return {
        secure: true,
        message: 'Secure HTTPS connection',
        headers: {
          hsts: response.headers.get('strict-transport-security'),
          csp: response.headers.get('content-security-policy'),
        },
      };
    } catch {
      return {
        secure: false,
        message: 'Connection could not be verified',
        warning: 'Unable to validate security headers',
      };
    }
  };

  // ============================================================================
  // MAIN SCAN
  // ============================================================================
  const performSecurityScan = async (targetUrl: string) => {
    const report: ThreatReport = {
      isSafe: true,
      threats: [],
      warnings: [],
      riskScore: 0,
      details: {},
    };

    const results = await Promise.allSettled([
      SECURITY_CONFIG.enableLocalHeuristics
        ? Promise.resolve(performLocalHeuristics(targetUrl))
        : Promise.resolve(null),
      SECURITY_CONFIG.enableGoogleSafeBrowsing
        ? checkGoogleSafeBrowsing(targetUrl)
        : Promise.resolve(null),
      SECURITY_CONFIG.enableVirusTotal
        ? checkVirusTotal(targetUrl)
        : Promise.resolve(null),
      SECURITY_CONFIG.enableConnectionSecurityCheck
        ? checkConnectionSecurity(targetUrl)
        : Promise.resolve(null),
    ]);

    const heuristics = results[0].status === 'fulfilled' ? results[0].value : null;
    if (heuristics) {
      report.details.heuristics = heuristics;
      report.riskScore += heuristics.score * 0.3;
      report.warnings.push(...heuristics.findings);
    }

    const gsb = results[1].status === 'fulfilled' ? results[1].value : null;
    if (gsb?.matches?.length) {
      report.threats.push('Flagged by Google Safe Browsing');
      report.riskScore += 50;
      report.isSafe = false;
    }

    const vt = results[2].status === 'fulfilled' ? results[2].value : null;
    if (vt?.data?.attributes?.last_analysis_stats?.malicious > 0) {
      report.threats.push('Flagged by VirusTotal engines');
      report.riskScore += 40;
      report.isSafe = false;
    }

    const connSec = results[3].status === 'fulfilled' ? results[3].value : null;
    if (connSec) {
      report.details.connectionSecurity = connSec;
      if (!connSec.secure) {
        report.warnings.push(connSec.message);
        report.riskScore += 20;
      }
    }

    report.riskScore = Math.min(report.riskScore, 100);

    if (!report.isSafe || report.riskScore >= 70) {
      throw new Error(
        `⚠️ HIGH RISK DETECTED\n\nRisk Score: ${Math.round(report.riskScore)}/100\n\nThreats Found:\n${report.threats.join('\n')}\n\nAccess has been blocked for your safety.`
      );
    }

    if (report.riskScore >= 40) {
      await new Promise<void>((resolve, reject) => {
        Alert.alert(
          'Security Warning',
          `Risk Score: ${Math.round(report.riskScore)}/100\n\n${report.warnings.length > 0 ? 'Warnings:\n' + report.warnings.join('\n') + '\n\n' : ''}Do you want to proceed?`,
          [
            { text: 'Block', style: 'cancel', onPress: () => reject(new Error('User cancelled')) },
            { text: 'Proceed Anyway', style: 'destructive', onPress: () => resolve() },
          ]
        );
      });
    }
  };

  const normalizeUrl = (input: string): string => {
    let normalized = input.trim();

    if (!normalized) {
      throw new Error('Please enter a URL');
    }

    if (!/^https?:\/\//i.test(normalized)) {
      if (normalized.includes('.') && !normalized.includes(' ')) {
        normalized = `https://${normalized}`;
      } else {
        normalized = `https://www.google.com/search?q=${encodeURIComponent(normalized)}`;
      }
    }

    return normalized;
  };

  const handleNavigate = async (targetUrl?: string) => {
    const urlToVisit = targetUrl || url;

    if (!urlToVisit.trim()) {
      Alert.alert('Error', 'Please enter a URL or search term');
      return;
    }

    Keyboard.dismiss();
    setScanning(true);
    setScanProgress('Initializing security scan...');

    try {
      const normalizedUrl = normalizeUrl(urlToVisit);
      new URL(normalizedUrl);

      await performSecurityScan(normalizedUrl);

      setScanProgress('Opening secure browser...');
      await WebBrowser.openBrowserAsync(normalizedUrl);

      setUrl('');
    } catch (e: any) {
      console.error('Browser error:', e);
      const userMessage = e.message?.includes('HIGH RISK')
        ? e.message
        : e.message?.includes('User cancelled')
        ? 'Navigation cancelled'
        : 'Security scan failed. Please check the URL and try again.';

      Alert.alert('Security Alert', userMessage);
    } finally {
      setScanning(false);
      setScanProgress('');
    }
  };

  const handleQuickLink = (link: typeof QUICK_LINKS[0]) => {
    setUrl(link.url);
    handleNavigate(link.url);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.innerContainer}>
          <LinearGradient colors={['#1e293b', '#0f172a']} style={StyleSheet.absoluteFill} />

          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <View style={styles.backButtonCircle}>
                <Text style={styles.backArrow}>←</Text>
              </View>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Secure Browser</Text>
            <View style={styles.headerSpacer} />
          </View>

          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
            {!scanning ? (
              <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
                <View style={styles.heroSection}>
                  <Animated.View style={[styles.shieldCircle, { transform: [{ scale: pulseAnim }] }]}>
                    <LinearGradient colors={['#10b981', '#047857']} style={styles.shieldCircleGradient}>
                      <Text style={styles.shieldIcon}>🛡️</Text>
                    </LinearGradient>
                  </Animated.View>

                  <Text style={styles.heroTitle}>Protected Browsing</Text>
                  <Text style={styles.heroSubtitle}>
                    Every website is scanned for threats before you visit
                  </Text>
                </View>

                <View style={styles.searchSection}>
                  <View style={styles.addressBarContainer}>
                    <View style={styles.addressBar}>
                      <View style={styles.lockIcon}>
                        <Text style={styles.lockIconText}>🔒</Text>
                      </View>
                      <TextInput
                        ref={inputRef}
                        style={styles.input}
                        placeholder="Enter URL or search..."
                        placeholderTextColor="#64748b"
                        value={url}
                        onChangeText={setUrl}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="url"
                        returnKeyType="go"
                        onSubmitEditing={() => handleNavigate()}
                      />
                      {url.length > 0 && (
                        <TouchableOpacity onPress={() => setUrl('')} style={styles.clearButton}>
                          <Text style={styles.clearButtonText}>✕</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.goButton}
                    onPress={() => handleNavigate()}
                    activeOpacity={0.85}
                  >
                    <LinearGradient colors={['#10b981', '#059669']} style={styles.goButtonGradient}>
                      <Text style={styles.goText}>GO</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>

                <View style={styles.quickLinksSection}>
                  <Text style={styles.quickLinksTitle}>QUICK ACCESS</Text>
                  <View style={styles.quickLinksGrid}>
                    {QUICK_LINKS.map((link, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.quickLinkCard}
                        onPress={() => handleQuickLink(link)}
                        activeOpacity={0.85}
                      >
                        <View style={styles.quickLinkContent}>
                          <Text style={styles.quickLinkIcon}>{link.icon}</Text>
                          <Text style={styles.quickLinkTitle}>{link.title}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.featuresSection}>
                  <Text style={styles.featuresTitle}>SECURITY FEATURES</Text>
                  <View style={styles.featuresList}>
                    <View style={styles.featureItem}>
                      <View style={styles.featureCheck}>
                        <Text style={styles.featureCheckText}>✓</Text>
                      </View>
                      <Text style={styles.featureText}>Google Safe Browsing</Text>
                    </View>
                    <View style={styles.featureItem}>
                      <View style={styles.featureCheck}>
                        <Text style={styles.featureCheckText}>✓</Text>
                      </View>
                      <Text style={styles.featureText}>VirusTotal Scan</Text>
                    </View>
                    <View style={styles.featureItem}>
                      <View style={styles.featureCheck}>
                        <Text style={styles.featureCheckText}>✓</Text>
                      </View>
                      <Text style={styles.featureText}>Phishing Detection</Text>
                    </View>
                    <View style={styles.featureItem}>
                      <View style={styles.featureCheck}>
                        <Text style={styles.featureCheckText}>✓</Text>
                      </View>
                      <Text style={styles.featureText}>HTTPS Verification</Text>
                    </View>
                  </View>
                </View>
              </Animated.View>
            ) : (
              <View style={styles.scanningContainer}>
                <Animated.View style={[styles.scanningShield, { transform: [{ scale: pulseAnim }] }]}>
                  <LinearGradient colors={['#10b981', '#047857']} style={styles.scanningShieldGradient}>
                    <Text style={styles.scanningShieldIcon}>🛡️</Text>
                  </LinearGradient>
                </Animated.View>

                <Text style={styles.scanningTitle}>Scanning Website</Text>
                <Text style={styles.scanningSubtitle}>{scanProgress}</Text>

                <View style={styles.scanningIndicator}>
                  <ActivityIndicator size="large" color="#10b981" />
                </View>

                <View style={styles.scanningSteps}>
                  <View style={styles.scanningStep}>
                    <View style={styles.scanningStepDot} />
                    <Text style={styles.scanningStepText}>Checking malware databases</Text>
                  </View>
                  <View style={styles.scanningStep}>
                    <View style={styles.scanningStepDot} />
                    <Text style={styles.scanningStepText}>Analyzing URL patterns</Text>
                  </View>
                  <View style={styles.scanningStep}>
                    <View style={styles.scanningStepDot} />
                    <Text style={styles.scanningStepText}>Verifying connection security</Text>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative', paddingTop: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10 },
  backButton: { width: 44, height: 44 },
  backButtonCircle: { width: 44, lineHeight: 44, borderRadius: 22, backgroundColor: '#10b981', height: 44, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: '#fff', fontSize: 30, fontWeight: '700', marginTop: -10 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff', flex: 1, textAlign: 'center' },
  headerSpacer: { width: 44 },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 0 },
  content: { paddingHorizontal: 20 },
  heroSection: { alignItems: 'center', paddingVertical: 10 },
  shieldCircle: { width: 80, height: 80, borderRadius: 40, marginBottom: 20, overflow: 'hidden' },
  shieldCircleGradient: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  shieldIcon: { fontSize: 40 },
  heroTitle: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 8, textAlign: 'center' },
  heroSubtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center', lineHeight: 20 },
  searchSection: { marginBottom: 32 },
  addressBarContainer: { marginBottom: 12 },
  addressBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(30, 41, 59, 0.9)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)', padding: 4 },
  lockIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  lockIconText: { fontSize: 16 },
  input: { flex: 1, color: '#fff', fontSize: 14, paddingVertical: 10, paddingHorizontal: 8 },
  clearButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  clearButtonText: { color: '#64748b', fontSize: 18 },
  goButton: { borderRadius: 12, overflow: 'hidden' },
  goButtonGradient: { paddingVertical: 16, alignItems: 'center' },
  goText: { color: '#fff', fontSize: 15, fontWeight: '800', letterSpacing: 1 },
  quickLinksSection: { marginBottom: 32 },
  quickLinksTitle: { fontSize: 13, fontWeight: '800', color: '#64748b', letterSpacing: 1.5, marginBottom: 16 },
  quickLinksGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  quickLinkCard: { width: '48%', marginHorizontal: '1%', marginBottom: 12, backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  quickLinkContent: { padding: 16, alignItems: 'center' },
  quickLinkIcon: { fontSize: 32, marginBottom: 8 },
  quickLinkTitle: { fontSize: 14, fontWeight: '700', color: '#fff' },
  featuresSection: { marginBottom: 20 },
  featuresTitle: { fontSize: 13, fontWeight: '800', color: '#64748b', letterSpacing: 1.5, marginBottom: 16 },
  featuresList: { backgroundColor: 'rgba(30, 41, 59, 0.8)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)', padding: 20 },
  featureItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  featureCheck: { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(16, 185, 129, 0.2)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  featureCheckText: { color: '#10b981', fontSize: 12, fontWeight: '800' },
  featureText: { fontSize: 14, color: '#e2e8f0', fontWeight: '600', flex: 1 },
  scanningContainer: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20 },
  scanningShield: { width: 80, height: 80, borderRadius: 40, marginBottom: 30, overflow: 'hidden' },
  scanningShieldGradient: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  scanningShieldIcon: { fontSize: 60 },
  scanningTitle: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 8, textAlign: 'center' },
  scanningSubtitle: { fontSize: 14, color: '#94a3b8', textAlign: 'center', marginBottom: 30 },
  scanningIndicator: { marginBottom: 40 },
  scanningSteps: { width: '100%' },
  scanningStep: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, paddingHorizontal: 20 },
  scanningStepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10b981', marginRight: 12 },
  scanningStepText: { fontSize: 14, color: '#cbd5e1', flex: 1 },
});