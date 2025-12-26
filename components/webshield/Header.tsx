// components/webshield/Header.tsx
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface HeaderProps {
  title: string;
  showBack?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ title, showBack = false }) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const styles = React.useMemo(() => StyleSheet.create({
    container: {
      paddingTop: insets.top + 20,
      paddingBottom: 20,
      paddingHorizontal: 20,
    },
    content: {
      gap: 16,
    },
    backButton: {
      alignSelf: 'flex-start',
    },
    backButtonInner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    backIcon: {
      fontSize: 20,
      color: '#60a5fa',
    },
    backText: {
      color: '#60a5fa',
      fontSize: 16,
      fontWeight: '600',
    },
    titleContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
    },
    shieldIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: 'rgba(16, 185, 129, 0.2)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    shieldEmoji: {
      fontSize: 24,
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
      color: '#ffffff',
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 16,
      color: '#94a3b8',
      textAlign: 'center',
    },
    gradient: {
      borderRadius: 16,
      padding: 20,
    },
  }), [insets]);  return (
    <LinearGradient
      colors={['#1e293b', '#0f172a']}
      style={styles.container}
    >
      <View style={styles.content}>
        {showBack && (
          <TouchableOpacity 
            onPress={() => router.back()} 
            style={styles.backButton}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            accessibilityHint="Navigate to the previous screen"
          >
            <View style={styles.backButtonInner}>
              <Text style={styles.backIcon}>←</Text>
              <Text style={styles.backText}>Back</Text>
            </View>
          </TouchableOpacity>        )}
        <View style={styles.titleContainer}>
          <View style={styles.shieldIcon}>
            <Text style={styles.shieldEmoji}>🛡️</Text>
          </View>
          <View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>Security Center</Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
};