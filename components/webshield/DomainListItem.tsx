// components/webshield/DomainListItem.tsx
import { PolicyItem } from '@/types/webshieldtypes';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface DomainListItemProps {
  item: PolicyItem;
  onRemove: (domain: string) => void;
}

export const DomainListItem: React.FC<DomainListItemProps> = ({ item, onRemove }) => {
  const handleRemove = () => {
    Alert.alert(
      'Remove Domain',
      `Remove ${item.domain} from the ${item.type === 'allow' ? 'allow' : 'block'} list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => onRemove(item.domain),
        },
      ]
    );
  };

  const dateObj = new Date(item.addedAt);
  const date = isNaN(dateObj.getTime()) ? 'Unknown' : dateObj.toLocaleDateString();  const isBlock = item.type === 'block';

  return (
    <View style={styles.container}>
      <View style={[styles.typeIndicator, isBlock ? styles.blockIndicator : styles.allowIndicator]}>
        <Text style={styles.typeIcon}>{isBlock ? '🚫' : '✓'}</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.domain}>{item.domain}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.typeLabel}>{isBlock ? 'BLOCKED' : 'ALLOWED'}</Text>
          <Text style={styles.date}>Added {date}</Text>
        </View>
      </View>
      <TouchableOpacity 
        style={styles.removeButton} 
        onPress={handleRemove} 
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.domain} from ${item.type} list`}
        accessibilityHint="Double tap to remove this domain"
      >
        <LinearGradient
          colors={['#dc2626', '#991b1b']}
          style={styles.removeButtonGradient}
        >
          <Text style={styles.removeText}>Remove</Text>
        </LinearGradient>
      </TouchableOpacity>    </View>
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
    padding: 16,
    marginBottom: 12,
  },
  typeIndicator: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  blockIndicator: {
    backgroundColor: 'rgba(220, 38, 38, 0.2)',
  },
  allowIndicator: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  typeIcon: {
    fontSize: 20,
  },
  content: {
    flex: 1,
  },
  domain: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  typeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
  },
  date: {
    fontSize: 12,
    color: '#94a3b8',
  },
  removeButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  removeButtonGradient: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  removeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#fff',
  },
});