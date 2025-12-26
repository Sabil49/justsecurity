// components/scancentre/ScanStageCard.tsx
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface ScanStageCardProps {
  stage: {
    id: string;
    title: string;
    icon: string;
  };
  progress: number;
  isActive: boolean;
}

export const ScanStageCard: React.FC<ScanStageCardProps> = ({
  stage,
  progress,
  isActive,
}) => {
  return (
    <View style={[styles.container, isActive && styles.activeContainer]}>
      <View style={[styles.iconContainer, isActive && styles.activeIconContainer]}>
        <Text style={styles.icon}>{stage.icon}</Text>
        {isActive && (
          <View style={styles.activeIndicator}>
            <View style={styles.activeDot} />
          </View>
        )}
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, isActive && styles.activeTitle]}>{stage.title}</Text>
        {isActive && (
          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={['#10b981', '#059669']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressFill, { width: `${progress}%` }]}
              />
            </View>
            <Text style={styles.progressText}>{Math.round(progress)}%</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    padding: 16,
    marginBottom: 12,
    opacity: 0.5,
  },
  activeContainer: {
    opacity: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    borderColor: 'rgba(16, 185, 129, 0.5)',
    borderWidth: 2,
    shadowColor: '#10b981',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    position: 'relative',
  },
  activeIconContainer: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  icon: {
    fontSize: 28,
  },
  activeIndicator: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#94a3b8',
    marginBottom: 8,
  },
  activeTitle: {
    color: '#fff',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#10b981',
    minWidth: 40,
    textAlign: 'right',
  },
});