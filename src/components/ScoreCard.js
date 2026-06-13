import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { COLORS } from '../constants/colors';

const ScoreCard = ({ score = 0, size = 120, title = 'Resume Score' }) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: score,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, [score]);

  const getScoreColor = (s) => {
    if (s >= 75) return COLORS.scoreHigh;
    if (s >= 50) return COLORS.scoreMedium;
    return COLORS.scoreLow;
  };

  const scoreColor = getScoreColor(score);
  const radius = size / 2 - 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
        <View
          style={[
            styles.outerRing,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: COLORS.border,
              borderWidth: 8,
            },
          ]}
        />
        <View
          style={[
            styles.progressRing,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: scoreColor,
              borderWidth: 8,
              borderRightColor: 'transparent',
              borderBottomColor: score > 50 ? scoreColor : 'transparent',
              transform: [{ rotate: `${(score / 100) * 360 - 90}deg` }],
            },
          ]}
        />
        <View style={styles.innerContent}>
          <Text style={[styles.scoreNumber, { color: scoreColor }]}>{score}</Text>
          <Text style={styles.scoreLabel}>/ 100</Text>
        </View>
      </View>
      <Text style={[styles.ratingText, { color: scoreColor }]}>
        {score >= 75 ? '🌟 Excellent' : score >= 50 ? '⚡ Good' : score > 0 ? '📈 Needs Work' : '—'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 16,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  circle: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
  },
  progressRing: {
    position: 'absolute',
  },
  innerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontSize: 32,
    fontWeight: '800',
  },
  scoreLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  ratingText: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default ScoreCard;
