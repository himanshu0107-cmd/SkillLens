import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Linking, RefreshControl, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { useUser } from '../context/UserContext';
import { getSkillGap } from '../services/gemini';
import SkillChip from '../components/SkillChip';
import LoadingSpinner from '../components/LoadingSpinner';

const PRIORITY_COLORS = { 1: COLORS.error, 2: COLORS.warning, 3: COLORS.secondary };
const PRIORITY_LABELS = { 1: 'Critical', 2: 'Important', 3: 'Good to have' };

const SkillGapCard = ({ item, index }) => {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: index * 100, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 350, delay: index * 100, useNativeDriver: true }),
    ]).start();
  }, []);

  const priorityColor = PRIORITY_COLORS[item.priority] || COLORS.primary;

  return (
    <Animated.View style={[styles.gapCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={[styles.priorityStrip, { backgroundColor: priorityColor }]} />
      <View style={styles.gapCardContent}>
        <View style={styles.gapCardHeader}>
          <Text style={styles.gapSkillName}>{item.skill}</Text>
          <View style={[styles.priorityBadge, { backgroundColor: priorityColor + '18' }]}>
            <Text style={[styles.priorityBadgeText, { color: priorityColor }]}>
              {PRIORITY_LABELS[item.priority] || 'Important'}
            </Text>
          </View>
        </View>
        <Text style={styles.gapWhy}>{item.why}</Text>
        {item.resource && (
          <TouchableOpacity
            style={styles.learnBtn}
            onPress={() => Linking.openURL(item.resource).catch(() => {})}
            activeOpacity={0.8}
          >
            <Ionicons name="book-outline" size={14} color={COLORS.primary} />
            <Text style={styles.learnBtnText}>{item.resourceName || 'Learn for free'}</Text>
            <Ionicons name="open-outline" size={13} color={COLORS.primary} />
          </TouchableOpacity>
        )}
      </View>
    </Animated.View>
  );
};

const SkillGapScreen = () => {
  const { profile } = useUser();
  const [gaps, setGaps] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastFetched, setLastFetched] = useState(null);

  // 🟠 FIX: Also depend on skills — if the user updates skills without changing
  // goal, the gap analysis must still refresh. Use a stable primitive key.
  const skillsKey = (profile?.skills || []).join(',');

  useEffect(() => {
    if (profile?.skills?.length && profile?.goal) fetchGaps();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.goal, skillsKey]);

  const fetchGaps = async () => {
    if (!profile?.skills?.length || !profile?.goal) return;
    setLoading(true);
    setError(null);
    const result = await getSkillGap(profile.skills, profile.goal);
    setLoading(false);
    if (result.success) {
      setGaps(result.data.missingSkills || []);
      setLastFetched(new Date());
    } else {
      setError(result.error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchGaps();
    setRefreshing(false);
  };

  if (loading) return <LoadingSpinner message={`Analyzing skill gaps for ${profile?.goal}...`} />;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Skill Gap Analysis</Text>
          <Text style={styles.headerSubtitle}>Target: {profile?.goal || 'SDE'}</Text>
        </View>
        <TouchableOpacity onPress={fetchGaps} style={styles.refreshBtn} disabled={loading}>
          <Ionicons name="refresh" size={20} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {/* Current Skills */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.secondary} />
            <Text style={styles.cardTitle}>Your Current Skills</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{profile?.skills?.length || 0}</Text>
            </View>
          </View>
          <View style={styles.chipsRow}>
            {(profile?.skills || []).map((s) => (
              <SkillChip key={s} skill={s} selected disabled />
            ))}
            {(!profile?.skills || profile.skills.length === 0) && (
              <Text style={styles.emptyText}>No skills added yet. Update your profile.</Text>
            )}
          </View>
        </View>

        {/* Error */}
        {/* 🟢 FIX: Added retry button so users aren't stuck on error state */}
        {error && (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={20} color={COLORS.error} />
            <View style={{ flex: 1 }}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={fetchGaps}>
                <Ionicons name="refresh-outline" size={14} color={COLORS.error} />
                <Text style={styles.retryBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Gap Results */}
        {gaps.length > 0 && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Skills to Learn</Text>
              <Text style={styles.sectionSubtitle}>{gaps.length} gaps identified</Text>
            </View>
            {gaps.map((item, i) => (
              <SkillGapCard key={i} item={item} index={i} />
            ))}
          </View>
        )}

        {/* Empty state */}
        {!loading && gaps.length === 0 && !error && (
          <View style={styles.emptyState}>
            <Ionicons name="analytics-outline" size={56} color={COLORS.border} />
            <Text style={styles.emptyTitle}>No Analysis Yet</Text>
            <Text style={styles.emptyDesc}>
              Pull down to refresh or tap the button below to identify your skill gaps.
            </Text>
            <TouchableOpacity style={styles.fetchBtn} onPress={fetchGaps}>
              <Ionicons name="sparkles" size={18} color={COLORS.surface} />
              <Text style={styles.fetchBtnText}>Analyze Skill Gaps</Text>
            </TouchableOpacity>
          </View>
        )}

        {lastFetched && (
          <Text style={styles.lastFetched}>
            Last updated: {lastFetched.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  headerSubtitle: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  refreshBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.surfaceVariant, alignItems: 'center', justifyContent: 'center',
  },
  scrollContent: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.surface, borderRadius: 16, padding: 16, marginBottom: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  countBadge: {
    backgroundColor: COLORS.secondary + '20', width: 26, height: 26,
    borderRadius: 13, alignItems: 'center', justifyContent: 'center',
  },
  countBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.secondary },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  emptyText: { fontSize: 13, color: COLORS.textMuted, fontStyle: 'italic' },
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
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  sectionSubtitle: { fontSize: 12, color: COLORS.textMuted },
  gapCard: {
    flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: 14,
    marginBottom: 10, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  priorityStrip: { width: 5 },
  gapCardContent: { flex: 1, padding: 14 },
  gapCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  gapSkillName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  priorityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  priorityBadgeText: { fontSize: 11, fontWeight: '700' },
  gapWhy: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 10 },
  learnBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.surfaceVariant, paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 8, alignSelf: 'flex-start',
  },
  learnBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  emptyState: { alignItems: 'center', paddingTop: 48, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, marginTop: 16, marginBottom: 8 },
  emptyDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 21, marginBottom: 24 },
  fetchBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 14,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3,
    shadowRadius: 8, elevation: 5,
  },
  fetchBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.surface },
  lastFetched: { textAlign: 'center', fontSize: 11, color: COLORS.textMuted, marginTop: 8 },
});

export default SkillGapScreen;
