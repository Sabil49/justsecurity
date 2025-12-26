// components/scancentre/ProgressBar.tsx
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

interface ProgressBarProps {
  progress: number;
  scanned: number;
  total: number;
  currentPath?: string;
  elapsedMs?: number;
  etaMs?: number;
  testID?: string;
}

const formatDuration = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hrs = Math.floor(minutes / 60);
  
  if (hrs > 0) return `${hrs}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  scanned,
  total,
  currentPath,
  elapsedMs = 0,
  etaMs = 0,
  testID = 'progress-bar',
}) => {
  const animatedWidth = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  useEffect(() => {
    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    glowAnimation.start();
    
    return () => glowAnimation.stop();
  }, []);
  const widthInterpolation = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <View style={styles.container} testID={testID}>
      {/* Progress Bar */}
      <View style={styles.barContainer}>
        <View style={styles.barTrack} />
        <Animated.View style={[styles.barFillWrapper, { width: widthInterpolation }]}>
          <LinearGradient
            colors={['#10b981', '#059669']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.barFill}
          >
            <Animated.View style={[styles.barGlow, { opacity: glowOpacity }]} />
          </LinearGradient>
        </Animated.View>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>PROGRESS</Text>
          <Text style={styles.statValue}>{Math.round(progress)}%</Text>
        </View>
        
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>SCANNED</Text>
          <Text style={styles.statValue}>{scanned.toLocaleString()}</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={styles.statLabel}>TOTAL</Text>
          <Text style={styles.statValue}>{total.toLocaleString()}</Text>
        </View>
      </View>

      {/* Time Info */}
      {(elapsedMs > 0 || etaMs > 0) && (
        <View style={styles.timeContainer}>
          {elapsedMs > 0 && (
            <View style={styles.timeBox}>
              <Text style={styles.timeIcon}>⏱️</Text>
              <View>
                <Text style={styles.timeLabel}>Elapsed</Text>
                <Text style={styles.timeValue}>{formatDuration(elapsedMs)}</Text>
              </View>
            </View>
          )}
          {etaMs > 0 && (
            <View style={styles.timeBox}>
              <Text style={styles.timeIcon}>⏳</Text>
              <View>
                <Text style={styles.timeLabel}>Remaining</Text>
                <Text style={styles.timeValue}>{formatDuration(etaMs)}</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Current Path */}
      {currentPath && (
        <View style={styles.currentItem}>
          <View style={styles.currentHeader}>
            <View style={styles.scanningDot} />
            <Text style={styles.currentLabel}>SCANNING</Text>
          </View>
          <Text style={styles.currentPath} numberOfLines={1} ellipsizeMode="middle">
            {currentPath}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  barContainer: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 24,
    position: 'relative',
    backgroundColor: 'rgba(71, 85, 105, 0.3)',
  },
  barTrack: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
  },
  barFillWrapper: {
    height: '100%',
    position: 'relative',
  },
  barFill: {
    height: '100%',
    width: '100%',
  },
  barGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  statsGrid: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(71, 85, 105, 0.3)',
    padding: 12,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  timeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  timeBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.6)',
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  timeIcon: {
    fontSize: 24,
  },
  timeLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginBottom: 2,
  },
  timeValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  currentItem: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: 12,
    padding: 16,
  },
  currentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  scanningDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  currentLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#10b981',
    letterSpacing: 1,
  },
  currentPath: {
    fontSize: 13,
    color: '#cbd5e1',
    fontFamily: 'monospace',
  },
});