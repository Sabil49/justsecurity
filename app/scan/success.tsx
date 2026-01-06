// app/scan/success.tsx - BOLD SECURITY THEME
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

interface SuccessProps {
  threatsFixed?: number;
  spaceFreedMb?: number;
}

export default function SuccessScreen({ threatsFixed, spaceFreedMb }: SuccessProps) {
  const router = useRouter();
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const springAnim = Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    });

    const fadeTimingAnim = Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      delay: 300,
      useNativeDriver: true,
    });

    const loopAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.6,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.3,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );

    springAnim.start();
    fadeTimingAnim.start();
    loopAnim.start();

    return () => {
      springAnim.stop();
      fadeTimingAnim.stop();
      loopAnim.stop();
    };
  }, []);
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1e293b', '#0f172a']} style={styles.backgroundGradient} />
      
      <View style={styles.content}>
        <Animated.View style={[styles.shieldContainer, { transform: [{ scale: scaleAnim }] }]}>
          <Animated.View style={[styles.shieldGlow, { opacity: glowAnim }]} />
          <View style={styles.shield}>
            <LinearGradient colors={['#10b981', '#059669']} style={styles.shieldGradient}>
              <Text style={styles.shieldIcon}>✓</Text>
            </LinearGradient>
          </View>
        </Animated.View>

        <Animated.View style={[styles.messageContainer, { opacity: fadeAnim }]}>
          <Text style={styles.successTitle}>All Threats Removed!</Text>
          <Text style={styles.successSubtitle}>
            Your device is now secure and optimized
          </Text>

          <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <LinearGradient colors={['rgba(16, 185, 129, 0.2)', 'rgba(5, 150, 105, 0.1)']} style={styles.statCardGradient}>
                  <Text style={styles.statValue}>{(threatsFixed ?? 0).toString()}</Text>
                  <Text style={styles.statLabel}>Threats Fixed</Text>
                </LinearGradient>
              </View>
              <View style={styles.statCard}>
                <LinearGradient colors={['rgba(59, 130, 246, 0.2)', 'rgba(37, 99, 235, 0.1)']} style={styles.statCardGradient}>
                  <Text style={styles.statValue}>{typeof spaceFreedMb === 'number' ? `${spaceFreedMb} MB` : '0 MB'}</Text>
                  <Text style={styles.statLabel}>Space Freed</Text>
                </LinearGradient>
              </View>
          </View>

          <TouchableOpacity
            style={styles.doneButton}
            onPress={() => router.push('/(tabs)')}
          >
            <LinearGradient colors={['#10b981', '#059669']} style={styles.doneButtonGradient}>
              <Text style={styles.doneButtonText}>DONE</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  backgroundGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  shieldContainer: { marginBottom: 40, position: 'relative' },
  shieldGlow: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: '#10b981', top: -20, left: -20 },
  shield: { width: 140, height: 140, borderRadius: 70, overflow: 'hidden', shadowColor: '#10b981', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 10 },
  shieldGradient: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  shieldIcon: { fontSize: 80, color: '#fff', fontWeight: '800' },
  messageContainer: { alignItems: 'center', width: '100%' },
  successTitle: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 12, textAlign: 'center' },
  successSubtitle: { fontSize: 16, color: '#94a3b8', marginBottom: 32, textAlign: 'center' },
  statsContainer: { flexDirection: 'row', width: '100%', marginBottom: 32, gap: 16 },
  statCard: { flex: 1, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(71, 85, 105, 0.3)' },
  statCardGradient: { padding: 20, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 4 },
  statLabel: { fontSize: 12, color: '#94a3b8', textAlign: 'center' },
  doneButton: { width: '100%', borderRadius: 12, overflow: 'hidden', shadowColor: '#10b981', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  doneButtonGradient: { paddingVertical: 18, alignItems: 'center' },
  doneButtonText: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 0.5 },
});