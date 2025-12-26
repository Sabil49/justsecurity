// components/webshield/ScanHistoryItem.tsx
import { ScanResult, ScanVerdictColors } from '@/types/webshieldtypes';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface ScanHistoryItemProps {
  scan: ScanResult;
  onPress?: () => void;
}

export const ScanHistoryItem: React.FC<ScanHistoryItemProps> = ({ scan, onPress }) => {
  const color = ScanVerdictColors[scan.verdict] || '#64748b'; // fallback to gray
  
  const dateObj = new Date(scan.timestamp);
  const isValidDate = !isNaN(dateObj.getTime());
  
  const time = isValidDate ? dateObj.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit' 
  }) : '--:--';
  
  const date = isValidDate ? dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  }) : 'Invalid';
  const getVerdictIcon = () => {
    switch (scan.verdict) {
      case 'clean': return '✓';
      case 'suspicious': return '⚠';
      case 'malicious': return '✕';
      default: return '?';
    }
  };

  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.statusIndicator, { backgroundColor: color }]}>
        <Text style={styles.statusIcon}>{getVerdictIcon()}</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.domain} numberOfLines={1}>
          {scan.domain}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.time}>{date} • {time}</Text>
        </View>
      </View>
      <View style={[styles.badge, { backgroundColor: `${color}20`, borderColor: `${color}40` }]}>
        <Text style={[styles.badgeText, { color }]}>{scan.verdict.toUpperCase()}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  statusIndicator: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  statusIcon: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  content: {
    flex: 1,
  },
  domain: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  time: {
    fontSize: 12,
    color: '#94a3b8',
  },
  badge: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});