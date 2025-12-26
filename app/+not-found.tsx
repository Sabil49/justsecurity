// app/+not-found.tsx
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function NotFound() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1e293b', '#0f172a']}
        style={styles.backgroundGradient}
      />

      <View style={styles.content}>
        <View style={styles.errorIcon}>
          <Text style={styles.errorIconText}>🔍</Text>
        </View>

        <Text style={styles.errorCode}>404</Text>
        <Text style={styles.errorTitle}>PAGE NOT FOUND</Text>
        <Text style={styles.errorMessage}>
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </Text>

        <TouchableOpacity
          style={styles.homeButton}
          onPress={() => router.replace('/(tabs)')}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Back to home"
        >
          <LinearGradient
            colors={['#10b981', '#059669']}
            style={styles.homeButtonGradient}
          >
            <Text style={styles.homeButtonText}>BACK TO HOME</Text>
            <Text style={styles.homeButtonIcon}>→</Text>
          </LinearGradient>
        </TouchableOpacity>
        <View style={styles.divider} />

        <View style={styles.quickLinks}>
          <Text style={styles.quickLinksTitle}>Quick Links</Text>
          <TouchableOpacity
            style={styles.quickLink}
            onPress={() => router.push('/scan' as any)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Navigate to Security Scan"
          >
            <Text style={styles.quickLinkIcon}>🛡️</Text>
            <Text style={styles.quickLinkText}>Security Scan</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickLink}
            onPress={() => router.push('/(modals)/hack-alerts' as any)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Navigate to Hack Alerts"
          >
            <Text style={styles.quickLinkIcon}>🔒</Text>
            <Text style={styles.quickLinkText}>Hack Alerts</Text>
          </TouchableOpacity>        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  backgroundGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  errorIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: 'rgba(71, 85, 105, 0.3)',
  },
  errorIconText: {
    fontSize: 48,
  },
  errorCode: {
    fontSize: 72,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 2,
    marginBottom: 8,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 2,
    marginBottom: 16,
  },
  errorMessage: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  homeButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 32,
  },
  homeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
  },
  homeButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginRight: 8,
  },
  homeButtonIcon: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  divider: {
    width: 60,
    height: 2,
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
    marginBottom: 24,
  },
  quickLinks: {
    width: '100%',
    alignItems: 'center',
  },
  quickLinksTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 16,
  },
  quickLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.2)',
    minWidth: 200,
  },
  quickLinkIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  quickLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e2e8f0',
  },
});