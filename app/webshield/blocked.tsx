// app/webshield/blocked.tsx
import { ReasonList } from '@/components/webshield/ReasonList';
import { usePolicyManager } from '@/hooks/webshield/usePolicyManager';
import { PhishingReason } from '@/types/webshieldtypes';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function BlockedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ url: string; reasons: string; domain: string }>();
  const { addToAllowlist, allowOnce } = usePolicyManager();
  const [isLoading, setIsLoading] = React.useState(false);
  React.useEffect(() => {
    if (!params.url || !params.domain) {
      console.error('Missing required parameters');
      router.back();
    }
  }, [params.url, params.domain, router]);
 
  if (!params.url || !params.domain) {
    return null;
  }

  const reasons: PhishingReason[] = (() => {
    try {
      return params.reasons ? JSON.parse(params.reasons) : [];
    } catch (error) {
      console.error('Failed to parse reasons:', error);
      return [];
    }
  })();
   const handleAllowOnce = async () => {
   if (isLoading) return;
   setIsLoading(true);
   try {
      await allowOnce(params.url);
      router.back();
   } catch (error) {
     console.error('Failed to allow once:', error);
       Alert.alert(
    'Error',
    'Failed to allow this website. Please try again.',
    [{ text: 'OK' }]
  );
   } finally {
     setIsLoading(false);
   }
  };

   const handleAlwaysAllow = async () => {
     if (isLoading) return;
   setIsLoading(true);
     try {
        await addToAllowlist(params.url);
        router.back();
     } catch (error) {
       console.error('Failed to add to allowlist:', error);
        Alert.alert(
    'Error',
    'Failed to allow this website. Please try again.',
    [{ text: 'OK' }]
  );
     } finally {
       setIsLoading(false);
     }
  };

  const handleGoBack = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1e293b', '#0f172a']}
        style={styles.backgroundGradient}
      />
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.shieldContainer}>
            <LinearGradient
              colors={['#dc2626', '#991b1b']}
              style={styles.shieldGradient}
            >
              <Text style={styles.shieldIcon}>🛡️</Text>
            </LinearGradient>
          </View>
          <Text style={styles.title}>WEBSITE BLOCKED</Text>
          <Text style={styles.subtitle}>
            This website has been blocked for your safety
          </Text>
        </View>

        <View style={styles.content}>
          <View style={styles.urlCard}>
            <View style={styles.urlHeader}>
              <Text style={styles.urlLabel}>BLOCKED URL</Text>
              <View style={styles.dangerBadge}>
                <Text style={styles.dangerBadgeText}>⚠ THREAT</Text>
              </View>
            </View>
            <Text style={styles.urlText} numberOfLines={3}>
              {params.url}
            </Text>
            <Text style={styles.domainText}>{params.domain}</Text>
          </View>

          <ReasonList reasons={reasons} />

          <View style={styles.actions}>
            <TouchableOpacity 
              style={styles.primaryButton} 
              onPress={handleGoBack}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={['#10b981', '#059669']}
                style={styles.primaryButtonGradient}
              >
                <Text style={styles.primaryButtonIcon}>←</Text>
                <Text style={styles.primaryButtonText}>GO BACK TO SAFETY</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.dangerZone}>
              <View style={styles.dangerHeader}>
                <Text style={styles.dangerTitle}>DANGER ZONE</Text>
                <Text style={styles.dangerWarning}>⚠️ Proceed with extreme caution</Text>
              </View>

              <View style={styles.secondaryActions}>
                <TouchableOpacity 
                  style={styles.secondaryButton} 
                  onPress={handleAllowOnce}
                  activeOpacity={0.85}
                  disabled={isLoading}
                >
                  <View style={styles.secondaryButtonContent}>
                    <Text style={styles.secondaryButtonIcon}>🔓</Text>
                        <Text style={styles.secondaryButtonText}>
                      {isLoading ? 'Processing...' : 'Allow Once'}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.secondaryButton} 
                  onPress={handleAlwaysAllow}
                  activeOpacity={0.85}
                >
                  <View style={styles.secondaryButtonContent}>
                    <Text style={styles.secondaryButtonIcon}>✓</Text>
                    <Text style={styles.secondaryButtonText}>Always Allow</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  shieldContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 24,
    shadowColor: '#dc2626',
    shadowOpacity: 0.6,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 10 },
    elevation: 20,
  },
  shieldGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldIcon: {
    fontSize: 56,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 12,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 16,
    color: '#cbd5e1',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  content: {
    padding: 20,
  },
  urlCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.3)',
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  urlHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  urlLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
  },
  dangerBadge: {
    backgroundColor: 'rgba(220, 38, 38, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dangerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#dc2626',
    letterSpacing: 0.5,
  },
  urlText: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 12,
    lineHeight: 20,
  },
  domainText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  actions: {
    gap: 24,
  },
  primaryButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#10b981',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  primaryButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  primaryButtonIcon: {
    fontSize: 20,
    color: '#fff',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dangerZone: {
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    borderRadius: 12,
    padding: 20,
  },
  dangerHeader: {
    marginBottom: 16,
  },
  dangerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#fbbf24',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  dangerWarning: {
    fontSize: 12,
    color: '#cbd5e1',
  },
  secondaryActions: {
    gap: 12,
  },
  secondaryButton: {
    backgroundColor: 'rgba(71, 85, 105, 0.4)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
    borderRadius: 10,
    overflow: 'hidden',
  },
  secondaryButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  secondaryButtonIcon: {
    fontSize: 18,
  },
  secondaryButtonText: {
    color: '#e2e8f0',
    fontSize: 15,
    fontWeight: '600',
  },
});