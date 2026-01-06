// app/global-error.tsx
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset?: () => void }) {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1e293b', '#0f172a']}
        style={styles.backgroundGradient}
      />

      <View style={styles.content}>
        <View style={styles.errorIcon} accessible accessibilityLabel="Warning icon">
          <Text style={styles.errorIconText}>⚠️</Text>
        </View>

        <Text style={styles.errorTitle}>SYSTEM ERROR</Text>
        <Text style={styles.errorCode}>CRITICAL FAILURE</Text>
        
        <View style={styles.errorBox}>
          <Text style={styles.errorLabel}>Error Details:</Text>
          <Text style={styles.errorMessage}>
            {error?.message ?? 'An unexpected error occurred'}
          </Text>
          {error?.digest && (
            <Text style={styles.errorDigest}>ID: {error.digest}</Text>
          )}
        </View>

        {reset && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={reset}
            activeOpacity={0.85}
            accessibilityLabel="Retry loading the application"
            accessibilityRole="button"
          >
            <LinearGradient
              colors={['#dc2626', '#991b1b']}
              style={styles.retryButtonGradient}
            >
              <Text style={styles.retryButtonIcon}>🔄</Text>
              <Text style={styles.retryButtonText}>RETRY</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        <View style={styles.infoBox}>
          <Text style={styles.infoIcon} accessibilityLabel="Information">💡</Text>
          <Text style={styles.infoText}>
            If this error persists, try restarting the app or contact support.
          </Text>
        </View>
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
    backgroundColor: 'rgba(220, 38, 38, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: 'rgba(220, 38, 38, 0.3)',
  },
  errorIconText: {
    fontSize: 48,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#dc2626',
    letterSpacing: 2,
    marginBottom: 4,
  },
  errorCode: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 24,
  },
  errorBox: {
    width: '100%',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.3)',
    marginBottom: 24,
  },
  errorLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#dc2626',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 13,
    color: '#e2e8f0',
    lineHeight: 20,
    marginBottom: 8,
  },
  errorDigest: {
    fontSize: 11,
    color: '#64748b',
    fontFamily: 'monospace',
  },
  retryButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
  },
  retryButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
  },
  retryButtonIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 20,
  },
});