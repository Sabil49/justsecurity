// components/webshield/ShieldCard.tsx
import { ScanVerdict, ScanVerdictColors } from '@/types/webshieldtypes';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

interface ShieldCardProps {
  verdict: ScanVerdict;
  enabled: boolean;
  style?: ViewStyle;
}

export const ShieldCard: React.FC<ShieldCardProps> = ({ verdict, enabled, style }) => {
  const getStatusText = () => {
    if (!enabled) return 'DISABLED';
    switch (verdict) {
      case 'clean': return 'PROTECTED';
      case 'suspicious': return 'WARNING';
      case 'malicious': return 'THREAT DETECTED';
      default: return 'UNKNOWN';
    }
  };

  const getGradientColors = (): readonly [string, string, ...string[]] => {
    if (!enabled) return ['#475569', '#334155'];
    switch (verdict) {
      case 'clean': return ['#10b981', '#059669'];
      case 'suspicious': return ['#f59e0b', '#d97706'];
      case 'malicious': return ['#dc2626', '#991b1b'];
      default: return ['#475569', '#334155'];
    }
  };

  return (
    <View 
      style={[styles.container, style]}
      accessibilityLabel={`Web Shield: ${getStatusText()}`}
      accessibilityRole="alert"
    >
      <LinearGradient
        colors={getGradientColors()}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <View style={styles.shieldContainer}>
            <View style={styles.shield} accessibilityElementsHidden={true}>
              <Text style={styles.shieldIcon}>🛡️</Text>
            </View>
            {enabled && verdict === 'clean' && (
              <View style={styles.checkmark} accessibilityElementsHidden={true}>
                <Text style={styles.checkmarkText}>✓</Text>
              </View>
            )}
          </View>
          <View style={styles.textContent} accessibilityElementsHidden={true}>
            <Text style={styles.title}>WEB SHIELD</Text>
            <Text style={styles.status}>{getStatusText()}</Text>
          </View>
        </View>
        
        {enabled && (
          <View style={styles.statusDot}>
            <View style={styles.statusDotInner} />
          </View>
        )}
      </LinearGradient>
    </View>
  );};

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  gradient: {
    padding: 24,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shieldContainer: {
    position: 'relative',
    marginRight: 18,
  },
  shield: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldIcon: {
    fontSize: 40,
  },
  checkmark: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '800',
  },
  textContent: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  status: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
  },
  statusDot: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
});