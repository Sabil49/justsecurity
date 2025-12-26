// components/webshield/ProtectionToggle.tsx - FIXED
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Switch, Text, View, ViewStyle } from 'react-native';

interface ProtectionToggleProps {
  enabled: boolean;
  onToggle: () => void;
  style?: ViewStyle;
}

export const ProtectionToggle: React.FC<ProtectionToggleProps> = ({
  enabled,
  onToggle,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <LinearGradient
        colors={enabled ? ['#10b981', '#059669'] : ['#475569', '#334155']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Text style={styles.icon}>{enabled ? '🛡️' : '⚠️'}</Text>
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.title}>WEB PROTECTION</Text>
            <Text style={styles.subtitle}>
              {enabled ? 'All websites are being monitored' : 'Protection is currently disabled'}
            </Text>
          </View>
        </View>
        <View style={styles.switchContainer}>
          <Switch
            value={enabled}
            onValueChange={onToggle}
            accessibilityLabel="Web protection toggle"
            accessibilityHint={enabled ? 'Disables web protection monitoring' : 'Enables web protection monitoring'}
            trackColor={{ false: 'rgba(255, 255, 255, 0.3)', true: 'rgba(255, 255, 255, 0.5)' }}
            thumbColor="#fff"
            ios_backgroundColor="rgba(255, 255, 255, 0.3)"
          />
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  gradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  icon: {
    fontSize: 24,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
  },
  switchContainer: {
    marginLeft: 12,
  },
});