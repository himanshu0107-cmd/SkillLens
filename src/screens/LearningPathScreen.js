import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { getLearningPath } from '../services/gemini';
import { saveWeekProgress, getUserProgress } from '../services/firebase';
import WeekCard from '../components/WeekCard';
import LoadingSpinner from '../components/LoadingSpinner';

const LearningPathScreen = () => {
  const { user } = useAuth();
  const { profile } = useUser();
  const [roadmap, setRoadmap] = useState([]);
  const [progress, setProgress] = useState({});
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // 🟠 FIX: Watch both goal AND skills — if skills change without goal changing,
  // the roadmap must still re-fetch. Use .join(',') for a stable primitive dep.
  const skillsKey = (profile?.skills || []).join(',');

  useEffect(() => {
    if (profile?.skills?.length && profile?.goal) {
      fetchAll();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.goal, skillsKey]);

  // 🟠 FIX: Wrap fetchAll in try/catch — Promise.all can still reject even if
  // individual functions handle errors internally.
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([fetchRoadmap(), loadProgress()]);
    } catch (err) {
      console.error('LearningPathScreen fetchAll error:', err);
      setError('Something went wrong loading your roadmap. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [profile, user?.uid]);

  const fetchRoadmap = async () => {
    if (!profile?.skills?.length || !profile?.goal) return;
    setError(null);
    const result = await getLearningPath(profile.skills, profile.goal);
    if (result.success) {
      setRoadmap(result.data.roadmap || []);
    } else {
      setError(result.error);
    }
  };

  const loadProgress = async () => {
    if (!user?.uid) return;
    const result = await getUserProgress(user.uid);
    if (result.success) setProgress(result.data);
  };

  // 🟡 FIX: Include fetchAll in deps so callback always has the latest closure
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  }, [fetchAll]);

  const handleToggleWeek = async (weekNum, completed) => {
    if (!user?.uid) return;
    // Optimistic update
    setProgress((prev) => ({
      ...prev,
      [String(weekNum)]: { completed, completedAt: completed ? new Date().toISOString() : null },
    }));
    const result = await saveWeekProgress(user.uid, weekNum, completed);
    if (!result.success) {
      // Revert on error
      setProgress((prev) => ({
        ...prev,
        [String(weekNum)]: { completed: !completed },
      }));
      Alert.alert('Error', 'Could not save progress. Please try again.');
    }
  };

  const completedCount = Object.values(progress).filter((w) => w.completed).length;
  const totalWeeks = roadmap.length;
  const progressPct = totalWeeks ? Math.round((completedCount / totalWeeks) * 100) : 0;

  if (loading) return <LoadingSpinner message={`Building your 12-week roadmap for ${profile?.goal}...`} />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Learning Path</Text>
          <Text style={styles.headerSubtitle}>{profile?.goal || 'Your Goal'} Roadmap</Text>
        </View>
        <TouchableOpacity onPress={fetchRoadmap} style={styles.refreshBtn} disabled={loading}>
          <Ionicons name="refresh" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Progress Banner */}
        {roadmap.length > 0 && (
          <View style={styles.progressBanner}>
            <View style={styles.progressLeft}>
              <Text style={styles.progressTitle}>Your Progress</Text>
              <Text style={styles.progressSub}>{completedCount} of {totalWeeks} weeks completed</Text>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${progressPct}%` }]} />
              </View>
            </View>
            <View style={styles.progressCircle}>
              <Text style={styles.progressPct}>{progressPct}%</Text>
            </View>
          </View>
        )}

        {/* Stats Row */}
        {roadmap.length > 0 && (
          <View style={styles.statsRow}>
            {[
              { label: 'Weeks', value: totalWeeks, icon: 'calendar-outline', color: COLORS.primary },
              { label: 'Done', value: completedCount, icon: 'checkmark-circle-outline', color: COLORS.secondary },
              {
                label: 'Hours Est.',
                value: roadmap.reduce((a, w) => a + (w.estimatedHours || 0), 0),
                icon: 'time-outline',
                color: COLORS.warning,
              },
            ].map(({ label, value, icon, color }) => (
              <View key={label} style={styles.statCard}>
                <Ionicons name={icon} size={18} color={color} />
                <Text style={[styles.statValue, { color }]}>{value}</Text>
                <Text style={styles.statLabel}>{label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Error */}
        {/* 🟢 FIX: Added retry button so users aren't stuck on error state */}
        {error && (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={20} color={COLORS.error} />
            <View style={{ flex: 1 }}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={fetchRoadmap}>
                <Ionicons name="refresh-outline" size={14} color={COLORS.error} />
                <Text style={styles.retryBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Week Timeline */}
        {roadmap.length > 0 && (
          <View style={styles.timeline}>
            {roadmap.map((week) => (
              <WeekCard
                key={week.week}
                week={week.week}
                topic={week.topic}
                description={week.description}
                tasks={week.tasks || []}
                resource={week.resource}
                resourceName={week.resourceName}
                estimatedHours={week.estimatedHours}
                completed={progress[String(week.week)]?.completed || false}
                onToggle={handleToggleWeek}
              />
            ))}
          </View>
        )}

        {/* Empty state */}
        {!loading && roadmap.length === 0 && !error && (
          <View style={styles.emptyState}>
            <Ionicons name="map-outline" size={56} color={COLORS.border} />
            <Text style={styles.emptyTitle}>No Roadmap Yet</Text>
            <Text style={styles.emptyDesc}>
              Generate a personalised 12-week learning path tailored to your skills and career goal.
            </Text>
            <TouchableOpacity style={styles.generateBtn} onPress={fetchRoadmap}>
              <Ionicons name="sparkles" size={18} color={COLORS.surface} />
              <Text style={styles.generateBtnText}>Generate My Roadmap</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  headerSubtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  refreshBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.surfaceVariant, alignItems: 'center', justifyContent: 'center',
  },
  scrollContent: { padding: 16, paddingBottom: 48 },
  progressBanner: {
    backgroundColor: COLORS.primary, borderRadius: 16, padding: 18,
    flexDirection: 'row', alignItems: 'center', marginBottom: 14,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 6,
  },
  progressLeft: { flex: 1, marginRight: 16 },
  progressTitle: { fontSize: 16, fontWeight: '700', color: COLORS.surface },
  progressSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginVertical: 8 },
  progressBarBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 3 },
  progressBarFill: { height: 6, backgroundColor: COLORS.surface, borderRadius: 3 },
  progressCircle: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)',
  },
  progressPct: { fontSize: 16, fontWeight: '800', color: COLORS.surface },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 12, padding: 12,
    alignItems: 'center', gap: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  errorCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: '#FFF1F0', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: '#FFCDD2', marginBottom: 14,
  },
  errorText: { fontSize: 14, color: COLORS.error, lineHeight: 20, marginBottom: 8 },
  retryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start',
    backgroundColor: '#FFCDD2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  retryBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.error },
  timeline: { paddingLeft: 4 },
  emptyState: { alignItems: 'center', paddingTop: 48, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, marginTop: 16, marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 21, marginBottom: 24 },
  generateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 14,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3,
    shadowRadius: 8, elevation: 5,
  },
  generateBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.surface },
});

export default LearningPathScreen;
