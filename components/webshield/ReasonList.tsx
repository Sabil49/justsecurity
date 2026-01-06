// components/webshield/ReasonList.tsx
import { PhishingReason } from '@/types/webshieldtypes';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface ReasonListProps {
  reasons: PhishingReason[];
}

export const ReasonList: React.FC<ReasonListProps> = ({ reasons }) => {
  if (reasons.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerIcon}>⚠️</Text>
        <Text style={styles.title}>THREAT DETAILS</Text>
      </View>
      <View style={styles.reasonsList}>
        {reasons.map((reason, index) => (
          <View key={index} style={styles.reasonItem}>
            <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(reason.severity) }]}>
              <Text style={styles.severityText}>{reason.severity.toUpperCase()}</Text>
            </View>
            <Text style={styles.reasonText}>{reason.message}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const getSeverityColor = (severity: 'low' | 'medium' | 'high'): string => {
  switch (severity) {
    case 'high': return '#dc2626';
    case 'medium': return '#f59e0b';
    case 'low': return '#fbbf24';
  }
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.3)',
    borderRadius: 16,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    color: '#dc2626',
    letterSpacing: 1,
  },
  reasonsList: {
    gap: 12,
  },
  reasonItem: {
    gap: 10,
  },
  severityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  severityText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.5,
  },
  reasonText: {
    fontSize: 14,
    color: '#cbd5e1',
    lineHeight: 20,
  },
});