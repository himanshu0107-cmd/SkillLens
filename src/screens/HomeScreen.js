import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, Animated, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { getDailyTip } from '../services/gemini';
import ScoreCard from '../components/ScoreCard';
// 🔴 FIX: Track tip error state separately from tip data

const TIP_CATEGORY_COLORS = {
  Networking: '#FF6B6B',
  Resume: COLORS.primary,
  Technical: COLORS.secondary,
  Interview: '#FFA502',
  Projects: '#A29BFE',
  Productivity: '#00CEC9',
};

const HomeScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { profile } = useUser();
  const [tip, setTip] = useState(null);
  const [tipError, setTipError] = useState(false); // 🔴 FIX: track fetch failures
  const [tipLoading, setTipLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // 🔴 FIX: Wrap in useCallback with [profile] so the reference is stable and
  // the effect dep array can include it without triggering infinite loops.
  const fetchTip = useCallback(async () => {
    if (!profile?.goal) return; // 🔴 FIX: guard against null profile
    setTipLoading(true);
    setTipError(false);
    const result = await getDailyTip(profile.goal, profile.skills || []);
    if (result.success && result.data) {
      setTip(result.data);
    } else {
      setTip(null); // 🟢 FIX: don't show misleading hardcoded fallback tip
      setTipError(true);
    }
    setTipLoading(false);
  }, [profile]);

  // 🔴 FIX: Include fetchTip in dep array so tips re-load when profile changes
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
    fetchTip();
  }, [fetchTip]);

  // 🔴 FIX: Guard against null profile before calling fetchTip
  const onRefresh = useCallback(async () => {
    if (!profile) {
      setRefreshing(false);
      return;
    }
    setRefreshing(true);
    await fetchTip();
    setRefreshing(false);
  }, [profile, fetchTip]);

  const firstName = profile?.name?.split(' ')[0] || 'there';
  const score = profile?.resumeScore || 0;
  const skills = profile?.skills || [];
  const goal = profile?.goal || 'SDE';

  const MISSING_SKILLS_PREVIEW = {
    SDE: ['System Design', 'Docker', 'SQL'],
    'Data Scientist': ['TensorFlow', 'SQL', 'Statistics'],
    'ML Engineer': ['MLOps', 'Docker', 'Kubernetes'],
    'Full Stack Developer': ['TypeScript', 'GraphQL', 'Docker'],
    'DevOps Engineer': ['Kubernetes', 'Terraform', 'CI/CD'],
    'Frontend Developer': ['TypeScript', 'Next.js', 'Testing'],
    'Backend Developer': ['System Design', 'Redis', 'Docker'],
    'Android Developer': ['Jetpack Compose', 'Kotlin', 'MVVM'],
  };
  const topMissing = MISSING_SKILLS_PREVIEW[goal] || ['DSA', 'System Design', 'SQL'];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.surface} />

      {/* Header */}
      <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}, {firstName} 👋</Text>
          <Text style={styles.subGreeting}>Your career readiness dashboard</Text>
        </View>
        <TouchableOpacity style={styles.notifBtn}>
          <Ionicons name="notifications-outline" size={22} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </Animated.View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

          {/* Goal pill */}
          <View style={styles.goalPill}>
            <Ionicons name="flag" size={14} color={COLORS.primary} />
            <Text style={styles.goalPillText}>Goal: {goal}</Text>
          </View>

          {/* Resume Score Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Resume Score</Text>
              <TouchableOpacity
                style={styles.analyzeBtn}
                onPress={() => navigation.navigate('ResumeAnalyzer')}
                activeOpacity={0.8}
              >
                <Text style={styles.analyzeBtnText}>Analyze</Text>
                <Ionicons name="arrow-forward" size={13} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            <ScoreCard score={score} size={130} />
            {score === 0 && (
              <Text style={styles.noScoreHint}>
                ✨ Paste your resume to get an AI score
              </Text>
            )}
          </View>

          {/* Skill Gap Preview */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Top Skill Gaps</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Skill Gap')}
                style={styles.analyzeBtn}
              >
                <Text style={styles.analyzeBtnText}>View all</Text>
                <Ionicons name="arrow-forward" size={13} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.cardSubtitle}>Skills to prioritize for {goal}</Text>
            <View style={styles.missingSkillsRow}>
              {topMissing.map((s) => (
                <View key={s} style={styles.missingSkillChip}>
                  <Ionicons name="add-circle-outline" size={13} color={COLORS.error} />
                  <Text style={styles.missingSkillText}>{s}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Your Skills */}
          {skills.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Your Skills</Text>
              <Text style={styles.cardSubtitle}>{skills.length} skills added</Text>
              <View style={styles.skillsRow}>
                {skills.slice(0, 6).map((s) => (
                  <View key={s} style={styles.skillBadge}>
                    <Text style={styles.skillBadgeText}>{s}</Text>
                  </View>
                ))}
                {skills.length > 6 && (
                  <View style={styles.moreBadge}>
                    <Text style={styles.moreBadgeText}>+{skills.length - 6}</Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Daily Tip */}
          <View style={[styles.card, styles.tipCard]}>
            <View style={styles.tipHeader}>
              <View style={styles.tipIconWrapper}>
                <Ionicons name="bulb" size={20} color="#FFA502" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tipTitle}>Daily Career Tip</Text>
                {tip?.category && (
                  <Text style={[styles.tipCategory, { color: TIP_CATEGORY_COLORS[tip.category] || COLORS.primary }]}>
                    {tip.category}
                  </Text>
                )}
              </View>
              <TouchableOpacity onPress={fetchTip} disabled={tipLoading}>
                <Ionicons name="refresh" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
            {/* 🟢 FIX: Show real error + retry instead of hardcoded misleading fallback */}
            {tipLoading ? (
              <Text style={styles.tipText}>Generating your tip...</Text>
            ) : tipError ? (
              <View>
                <Text style={styles.tipText}>Could not load today{'\u2019'}s tip.</Text>
                <TouchableOpacity style={styles.retryBtn} onPress={fetchTip}>
                  <Ionicons name="refresh-outline" size={14} color={COLORS.primary} />
                  <Text style={styles.retryBtnText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.tipText}>
                {tip?.tip || 'Pull down to refresh for a new tip!'}
              </Text>
            )}
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsRow}>
            {[
              { icon: 'document-text', label: 'Analyze Resume', screen: 'ResumeAnalyzer', color: COLORS.primary },
              { icon: 'map', label: 'Learning Path', screen: 'Learning Path', color: COLORS.secondary },
              { icon: 'analytics', label: 'Skill Gap', screen: 'Skill Gap', color: '#FFA502' },
              { icon: 'person', label: 'Edit Profile', screen: 'Profile', color: '#A29BFE' },
            ].map(({ icon, label, screen, color }) => (
              <TouchableOpacity
                key={label}
                style={styles.quickAction}
                onPress={() => navigation.navigate(screen)}
                activeOpacity={0.8}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: color + '18' }]}>
                  <Ionicons name={icon} size={22} color={color} />
                </View>
                <Text style={styles.quickActionLabel}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

        </Animated.View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16,
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  greeting: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subGreeting: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  notifBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center',
  },
  scrollContent: { padding: 16, paddingBottom: 32 },
  goalPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.surfaceVariant, alignSelf: 'flex-start',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 14,
  },
  goalPillText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  card: {
    backgroundColor: COLORS.surface, borderRadius: 16, padding: 16, marginBottom: 14,
    shadowColor: COLORS.shadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1, shadowRadius: 10, elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  cardSubtitle: { fontSize: 12, color: COLORS.textMuted, marginBottom: 10 },
  analyzeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.surfaceVariant, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  analyzeBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  noScoreHint: { textAlign: 'center', fontSize: 13, color: COLORS.textMuted, marginTop: 4, marginBottom: 4 },
  missingSkillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  missingSkillChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#FFF1F0', borderWidth: 1, borderColor: '#FFCDD2',
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
  },
  missingSkillText: { fontSize: 13, fontWeight: '600', color: COLORS.error },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  skillBadge: {
    backgroundColor: COLORS.surfaceVariant,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  skillBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  moreBadge: {
    backgroundColor: COLORS.border,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  moreBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  tipCard: { borderLeftWidth: 4, borderLeftColor: '#FFA502' },
  tipHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  tipIconWrapper: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#FFF8EC', alignItems: 'center', justifyContent: 'center',
  },
  tipTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  tipCategory: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  tipText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  retryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8,
    alignSelf: 'flex-start', backgroundColor: COLORS.surfaceVariant,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  retryBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 12, marginTop: 4 },
  quickActionsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quickAction: { alignItems: 'center', flex: 1 },
  quickActionIcon: {
    width: 54, height: 54, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  quickActionLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },
});

export default HomeScreen;
