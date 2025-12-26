// app/(tabs)/index/DashboardScreen.tsx - BOLD SECURITY THEME
import { useSubscription } from '@/hooks/useSubscription';
import { isAnonymousUser } from "@/services/auth/anonymousAuth";
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const router = useRouter();
  const { subscription } = useSubscription();
   const [lastScan, setLastScan] = useState<Date | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    checkGuestStatus();
  const animations = startAnimations();
    return () => {
      animations.forEach(anim => anim.stop());
    };
  }, []);

  const startAnimations = () => {
    // Scan button scale
    const scaleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );

    // Shield glow
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: false,
        }),
      ])
    );

    scaleLoop.start();
    glowLoop.start();

    return [scaleLoop, glowLoop];
  };

  const checkGuestStatus = async () => {
    const userIsGuest = await isAnonymousUser();
    setIsGuest(userIsGuest);
  };

  const isPremium = subscription?.tier === 'premium';

  const glowColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(16, 185, 129, 0.2)', 'rgba(16, 185, 129, 0.4)'],
  });

  return (
    <SafeAreaProvider>
          <SafeAreaView style={styles.container}>
    <View style={styles.innerContainer}>
      {/* Bold Gradient Background */}
      <LinearGradient
        colors={['#1e293b', '#0f172a']}
        style={styles.backgroundGradient}
      />
      
      {/* Pattern Overlay */}
      <View style={styles.patternOverlay} />
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.brandContainer}>
            <View style={styles.brandIcon}>
                <Image source={require('../../assets/images/logo.png')} style={styles.logoImage} />
             
            </View>
            <View>
              <Text style={styles.brandName}>JustSecurity</Text>
              <Text style={styles.brandTagline}>Total Protection</Text>
            </View>
          </View>
          {!isPremium && (
            <TouchableOpacity 
              style={styles.proButton}
              onPress={() => router.push("/paywall/premium")}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#f59e0b', '#d97706']}
                style={styles.proButtonGradient}
              >
                <Text style={styles.proButtonText}>GO PRO</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>

        {/* Premium Status */}
        {isPremium && (
          <View style={styles.premiumStatus}>
            <LinearGradient
              colors={['#fbbf24', '#f59e0b']}
              style={styles.premiumStatusGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.premiumStatusIcon}>★</Text>
              <Text style={styles.premiumStatusText}>PREMIUM MEMBER</Text>
            </LinearGradient>
          </View>
        )}

        {/* Guest Warning */}
        {/* {isGuest && (
          <View style={styles.warningBanner}>
            <View style={styles.warningContent}>
              <View style={styles.warningIconBox}>
                <Text style={styles.warningIcon}>⚠</Text>
              </View>
              <View style={styles.warningTextBox}>
                <Text style={styles.warningTitle}>Guest Mode</Text>
                <Text style={styles.warningDesc}>Sign up to save your data</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.warningAction}
              onPress={() => router.push('/(auth)/register?skip=true' as any)}
            >
              <Text style={styles.warningActionText}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        )} */}

        {/* Hero Scan Section */}
        <View style={styles.heroSection}>
          <View style={styles.statusRow}>
            <View style={styles.statusBadge}>
              <View style={styles.statusDotActive} />
              <Text style={styles.statusBadgeText}>PROTECTED</Text>
            </View>
            <Text style={styles.statusTime}>
              {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>

          {/* Big Shield Button */}
          <TouchableOpacity
            style={styles.shieldButton}
            onPress={() => router.push('/scan' as any)}
            activeOpacity={0.85}
          >
            <Animated.View style={[styles.shieldContainer, { transform: [{ scale: scaleAnim }] }]}>
              <Animated.View style={[styles.shieldGlow, { backgroundColor: glowColor }]} />
              <LinearGradient
                colors={['#10b981', '#059669', '#047857']}
                style={styles.shieldGradient}
              >
                <View style={styles.shieldInner}>
                  <Text style={styles.shieldEmoji}>🛡️</Text>
                  <Text style={styles.shieldLabel}>SCAN NOW</Text>
                </View>
              </LinearGradient>
            </Animated.View>
          </TouchableOpacity>

          <Text style={styles.scanDescription}>
            Full system scan in 30 seconds
          </Text>

          {lastScan && (
            <View style={styles.lastScanRow}>
              <View style={styles.checkmarkCircle}>
                <Text style={styles.checkmark}>✓</Text>
              </View>
              <Text style={styles.lastScanText}>
                Last scan: {formatLastScan(lastScan)}
              </Text>
            </View>
          )}
        </View>

        {/* Tools Section - 2 Column Grid */}
        <View style={styles.toolsSection}>
          <Text style={styles.toolsTitle}>SECURITY TOOLS</Text>
          
          <View style={styles.toolsGrid}>
            <ToolCard
              icon="🔒"
              title="Real-Time"
              subtitle="Protection"
              color="#3b82f6"
              onPress={() => router.push("(modals)/hack-alerts" as any)}
            />
            <ToolCard
              icon="🗑️"
              title="Storage"
              subtitle="Cleaner"
              color="#8b5cf6"
              onPress={() => router.push("(modals)/clean-junk" as any)}
            />
            <ToolCard
              icon="⚡"
              title="Speed"
              subtitle="Booster"
              color="#06b6d4"
              onPress={() => router.push("(modals)/speed-test" as any)}
            />
            <ToolCard
              icon="🤖"
              title="Auto"
              subtitle="Scanner"
              color="#f59e0b"
              onPress={() => router.push("(modals)/auto-scan" as any)}
            />
          </View>
        </View>

        {/* Pro Upgrade Banner */}
        {!isPremium && (
          <View style={styles.upgradeBanner}>
            <LinearGradient
              colors={['#dc2626', '#991b1b']}
              style={styles.upgradeBannerGradient}
            >
              <View style={styles.upgradeContent}>
                <Text style={styles.upgradeTitle}>Unlock Full Protection</Text>
                <Text style={styles.upgradeSubtitle}>
                  Get premium features and 24/7 security
                </Text>

                <View style={styles.upgradeFeaturesList}>
                  <UpgradeFeature text="Zero ads" />
                  <UpgradeFeature text="Real-time threat alerts" />
                  <UpgradeFeature text="Automated scanning" />
                  <UpgradeFeature text="Premium support" />
                  <UpgradeFeature text="Web Shield Protection" />
                  <UpgradeFeature text="Hack Alerts" />
                </View>

                <TouchableOpacity
                  style={styles.upgradeButton}
                  onPress={() => router.push("/paywall/premium")}
                  activeOpacity={0.9}
                >
                  <Text style={styles.upgradeButtonText}>GET PREMIUM NOW</Text>
                  <Text style={styles.upgradeButtonIcon}>→</Text>
                </TouchableOpacity>

                <Text style={styles.upgradeFooter}>
                  7-day free trial • No commitment
                </Text>
              </View>
            </LinearGradient>
          </View>
        )}

        <View style={{ height: 50 }} />
      </ScrollView>
    </View>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

interface ToolCardProps {
  icon: string;
  title: string;
  subtitle: string;
  color: string;
  isPremium?: boolean;
  locked?: boolean;
  onPress: () => void;
}

function ToolCard({ 
  icon, 
  title, 
  subtitle,
  color,
  isPremium, 
  locked, 
  onPress 
}: ToolCardProps) {
  return (
    <TouchableOpacity
      style={styles.toolCard}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.toolCardContent}>
        <View style={[styles.toolIconCircle, { backgroundColor: `${color}20` }]}>
          <Text style={styles.toolIcon}>{icon}</Text>
          {locked && (
            <View style={styles.toolLockOverlay}>
              <Text style={styles.toolLockIcon}>🔒</Text>
            </View>
          )}
        </View>
        <Text style={styles.toolTitle}>{title}</Text>
        <Text style={styles.toolSubtitle}>{subtitle}</Text>
        {isPremium && (
          <View style={[styles.proBadge, { backgroundColor: color }]}>
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

function UpgradeFeature({ text }: { text: string }) {
  return (
    <View style={styles.upgradeFeatureItem}>
      <View style={styles.upgradeFeatureCheck}>
        <Text style={styles.upgradeFeatureCheckText}>✓</Text>
      </View>
      <Text style={styles.upgradeFeatureText}>{text}</Text>
    </View>
  );
}

function formatLastScan(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  innerContainer: { flex: 1, position: 'relative',paddingTop: 20 },
  backgroundGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  scrollContent:{},
  patternOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  scrollView: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 0,
  },
  brandIconGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandIconText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  brandTagline: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  proButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  proButtonGradient: {
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  proButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  premiumStatus: {
    marginHorizontal: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  premiumStatusGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumStatusIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  premiumStatusText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  warningBanner: {
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  warningContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  warningIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fbbf24',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  warningIcon: {
    fontSize: 20,
  },
  warningTextBox: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fbbf24',
    marginBottom: 2,
  },
  warningDesc: {
    fontSize: 12,
    color: '#cbd5e1',
  },
  warningAction: {
    backgroundColor: '#fbbf24',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  warningActionText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '700',
  },
  heroSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 32,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDotActive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  statusBadgeText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  statusTime: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  shieldButton: {
    marginBottom: 24,
  },
  shieldContainer: {
    position: 'relative',
  },
  shieldGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    top: -10,
    left: -10,
  },
  shieldGradient: {
    width: 180,
    height: 180,
    borderRadius: 90,
    shadowColor: '#10b981',
    shadowOpacity: 0.6,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 10 },
    elevation: 20,
  },
  shieldInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldEmoji: {
    fontSize: 56,
    marginBottom: 8,
  },
  shieldLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  scanDescription: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 16,
  },
  lastScanRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkmarkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkmark: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '800',
  },
  lastScanText: {
    fontSize: 13,
    color: '#64748b',
  },
  toolsSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  toolsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1.5,
    marginBottom: 16,
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  toolCard: {
    width: (width - 52) / 2,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    marginHorizontal: 6,
    marginBottom: 12,
  },
  toolCardContent: {
    padding: 16,
    alignItems: 'center',
    minHeight: 150,
  },
  toolIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    position: 'relative',
  },
  toolIcon: {
    fontSize: 32,
  },
  toolLockOverlay: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolLockIcon: {
    fontSize: 20,
  },
  toolTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 2,
  },
  toolSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
  },
  proBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  proBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
  upgradeBanner: {
    marginHorizontal: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#dc2626',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  upgradeBannerGradient: {
    padding: 24,
  },
  upgradeContent: {
    gap: 10,
  },
  upgradeTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
  },
  upgradeSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 10,
  },
  upgradeFeaturesList: {
    gap: 10,
  },
  upgradeFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  upgradeFeatureCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  upgradeFeatureCheckText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  upgradeFeatureText: {
    fontSize: 14,
    color: '#fff',
  },
  upgradeButton: {
    backgroundColor: '#fff',
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeButtonText: {
    color: '#dc2626',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginRight: 8,
  },
  upgradeButtonIcon: {
    color: '#dc2626',
    fontSize: 18,
    fontWeight: '700',
  },
  upgradeFooter: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  logoImage: {
  width: 42,
  height: 42,
  resizeMode: 'contain',
},
});