// app/(tabs)/explore.tsx - BOLD SECURITY THEME
import { useSubscription } from '@/hooks/useSubscription';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function ExploreScreen() {
  const router = useRouter();
  const { subscription } = useSubscription();

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Explore</Text>
        </View>

{subscription?.tier === 'free' && (
  <View style={styles.upgradeCard}>
    <LinearGradient colors={['#dc2626', '#991b1b']} style={styles.upgradeGradient}>
      <Text style={styles.upgradeTitle}>🔒 Maximize your protection</Text>
      <Text style={styles.upgradeText}>
        Unlock all premium features for maximum protection, privacy and security.
      </Text>
      <TouchableOpacity 
        style={styles.upgradeButton} 
        onPress={() => router.push("/paywall/premium")}
        accessibilityLabel="Upgrade to premium"
        accessibilityRole="button"
        accessibilityHint="Opens premium subscription options"
      >
        <Text style={styles.upgradeButtonText}>UPGRADE</Text>
      </TouchableOpacity>
    </LinearGradient>
  </View>
)}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>DEVICE PROTECTION</Text>
          <FeatureRow icon="📋" title="Scan Centre" onPress={() => router.push('/scancentre' as any)} />
          <FeatureRow icon="🌐" title="Web Shield" onPress={() => router.push('/webshield' as any)} />
          <FeatureRow icon="🛡️" title="Scam Protection" onPress={() => router.push('/webshield/scamprotection' as any)} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ONLINE PRIVACY</Text>
          <FeatureRow icon="🚨" title="Hack Alerts" onPress={() => router.push('(modals)/hack-alerts' as any)} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SMOOTH PERFORMANCE</Text>
          <FeatureRow icon="📶" title="Wi-Fi Speed Test" onPress={() => router.push('(modals)/speed-test' as any)} />
        </View>
      </ScrollView>
    </View>
  );
}

function FeatureRow({ icon, title, locked, onPress } : { icon: string; title: string; isPremium?: boolean; locked?: boolean; onPress: () => void }) {
  return (
        <TouchableOpacity 
      style={styles.featureRow} 
      onPress={onPress} 
      activeOpacity={0.85}
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityHint={`Navigate to ${title}`}
    >
      <Text style={styles.featureIcon}>{icon}</Text>
      <Text style={styles.featureTitle}>{title}</Text>
      {locked && (
        <View style={styles.cardLock}>
          <Text style={styles.lockText}>🔒</Text>
        </View>
      )}
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  scrollView: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
  title: { fontSize: 32, fontWeight: '800', color: '#fff' },
  upgradeCard: { marginHorizontal: 20, borderRadius: 16, overflow: 'hidden', marginBottom: 32 },
  upgradeGradient: { padding: 24 },
  upgradeTitle: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 12 },
  upgradeText: { fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', marginBottom: 20, lineHeight: 20 },
  upgradeButton: { backgroundColor: '#fff', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  upgradeButtonText: { color: '#dc2626', fontWeight: '800', fontSize: 15, letterSpacing: 0.5 },
  section: { marginBottom: 32, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: '#64748b', letterSpacing: 1.5, marginBottom: 16 },
  featureRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(30, 41, 59, 0.8)', paddingVertical: 16, paddingHorizontal: 16, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  featureIcon: { fontSize: 24, marginRight: 16 },
  featureTitle: { fontSize: 16, color: '#fff', flex: 1, fontWeight: '600' },
  cardLock: { marginRight: 12 },
  lockText: { fontSize: 16 },
  chevron: { fontSize: 20, color: '#64748b' },
});