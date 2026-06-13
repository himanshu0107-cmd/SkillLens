import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

const WeekCard = ({ week, topic, description, tasks = [], resource, resourceName, estimatedHours, completed, onToggle }) => {
  const handleOpenResource = () => {
    if (resource) Linking.openURL(resource).catch(() => {});
  };

  return (
    <View style={[styles.container, completed && styles.containerDone]}>
      {/* Left timeline line + dot */}
      <View style={styles.timeline}>
        <View style={[styles.dot, completed ? styles.dotDone : styles.dotPending]} />
        <View style={[styles.line, completed ? styles.lineDone : styles.linePending]} />
      </View>

      {/* Card body */}
      <View style={[styles.card, completed && styles.cardDone]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.weekBadge}>
            <Text style={styles.weekBadgeText}>Week {week}</Text>
          </View>
          <TouchableOpacity
            onPress={() => onToggle && onToggle(week, !completed)}
            style={[styles.checkBtn, completed && styles.checkBtnDone]}
            activeOpacity={0.8}
          >
            <Ionicons
              name={completed ? 'checkmark-circle' : 'ellipse-outline'}
              size={22}
              color={completed ? COLORS.secondary : COLORS.border}
            />
          </TouchableOpacity>
        </View>

        {/* Topic */}
        <Text style={[styles.topic, completed && styles.topicDone]}>{topic}</Text>
        <Text style={styles.description}>{description}</Text>

        {/* Tasks */}
        {tasks.length > 0 && (
          <View style={styles.tasksContainer}>
            {tasks.map((task, i) => (
              <View key={i} style={styles.taskRow}>
                <View style={styles.taskBullet} />
                <Text style={styles.taskText}>{task}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.timeRow}>
            <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.timeText}>{estimatedHours}h estimated</Text>
          </View>
          {resource && (
            <TouchableOpacity onPress={handleOpenResource} style={styles.resourceBtn}>
              <Text style={styles.resourceText}>{resourceName || 'Learn'}</Text>
              <Ionicons name="open-outline" size={12} color={COLORS.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  containerDone: {
    opacity: 0.85,
  },
  timeline: {
    width: 36,
    alignItems: 'center',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 20,
    zIndex: 1,
    borderWidth: 2,
  },
  dotDone: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  dotPending: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 2,
  },
  lineDone: { backgroundColor: COLORS.secondary },
  linePending: { backgroundColor: COLORS.border },
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    marginLeft: 8,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardDone: {
    backgroundColor: '#F0FFF4',
    borderWidth: 1,
    borderColor: '#C6F6D5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  weekBadge: {
    backgroundColor: COLORS.surfaceVariant,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  weekBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  checkBtn: { padding: 2 },
  checkBtnDone: {},
  topic: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  topicDone: { color: COLORS.secondary },
  description: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 10,
  },
  tasksContainer: { marginBottom: 10 },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  taskBullet: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: COLORS.primary,
    marginTop: 5,
    marginRight: 8,
  },
  taskText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    paddingTop: 8,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginLeft: 3,
  },
  resourceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surfaceVariant,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  resourceText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginRight: 3,
  },
});

export default WeekCard;
