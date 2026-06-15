import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { getUserProgress } from '../services/firebase';
import SkillChip from '../components/SkillChip';

const StatItem = ({ icon, value, label, color }) => (
  <View style={styles.statItem}>
    <View style={[styles.statIconBg, { backgroundColor: color + '18' }]}>
      <Ionicons name={icon} size={20} color={color} />
    </View>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const ProfileScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const { profile, clearProfile } = useUser();
  const [weeksCompleted, setWeeksCompleted] = useState(0);

  // 🟠 FIX: Narrow dependency to user?.uid — avoids spurious re-runs when user
  // object reference changes without the uid actually changing.
  useEffect(() => {
    if (user?.uid) loadProgress();
  }, [user?.uid]);

  const loadProgress = async () => {
    // 🟠 FIX: Defensive uid guard inside the function body
    if (!user?.uid) return;
    const result = await getUserProgress(user.uid);
    if (result.success) {
      const done = Object.values(result.data).filter((w) => w.completed).length;
      setWeeksCompleted(done);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            clearProfile();
          },
        },
      ]
    );
  };

  const score = profile?.resumeScore || 0;
  const skills = profile?.skills || [];

  const getScoreColor = (s) => {
    if (s >= 75) return COLORS.secondary;
    if (s >= 50) return COLORS.warning;
    return s > 0 ? COLORS.error : COLORS.textMuted;
  };

  const avatarLetter = profile?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || '?';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerBlob1} />
          <View style={styles.bannerBlob2} />

          {/* Avatar */}
          {user?.photoURL ? (
            <Image source={{ uri: user.photoURL }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarLetter}>{avatarLetter}</Text>
            </View>
          )}
          <Text style={styles.userName}>{profile?.name || 'Student'}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          <View style={styles.goalBadge}>
            <Ionicons name="flag" size={12} color={COLORS.surface} />
            <Text style={styles.goalBadgeText}>{profile?.goal || 'Goal not set'}</Text>
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          {[
            { icon: 'school-outline', label: 'College', value: profile?.college || '—' },
            { icon: 'git-branch-outline', label: 'Branch', value: profile?.branch || '—' },
            { icon: 'calendar-outline', label: 'Year', value: profile?.year || '—' },
          ].map(({ icon, label, value }) => (
            <View key={label} style={styles.infoRow}>
              <View style={styles.infoIconBg}>
                <Ionicons name={icon} size={16} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Stats */}
        <View style={styles.statsCard}>
          <Text style={styles.sectionTitle}>Your Stats</Text>
          <View style={styles.statsRow}>
            <StatItem
              icon="document-text"
              value={score > 0 ? score : '—'}
              label="Resume Score"
              color={getScoreColor(score)}
            />
            <StatItem
              icon="checkmark-circle"
              value={skills.length}
              label="Skills Added"
              color={COLORS.primary}
            />
            <StatItem
              icon="trophy"
              value={weeksCompleted}
              label="Weeks Done"
              color={COLORS.secondary}
            />
          </View>
        </View>

        {/* Skills */}
        {skills.length > 0 && (
          <View style={styles.skillsCard}>
            <Text style={styles.sectionTitle}>Your Skills</Text>
            <View style={styles.chipsRow}>
              {skills.map((s) => (
                <SkillChip key={s} skill={s} selected disabled />
              ))}
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsCard}>
          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => navigation.navigate('ProfileSetup')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBg, { backgroundColor: COLORS.primary + '18' }]}>
              <Ionicons name="create-outline" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.actionText}>Edit Profile</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => navigation.navigate('ResumeAnalyzer')}
            activeOpacity={0.8}
          >
            <View style={[styles.actionIconBg, { backgroundColor: COLORS.secondary + '18' }]}>
              <Ionicons name="document-text-outline" size={20} color={COLORS.secondary} />
            </View>
            <Text style={styles.actionText}>Analyze Resume</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.actionRow} onPress={handleSignOut} activeOpacity={0.8}>
            <View style={[styles.actionIconBg, { backgroundColor: COLORS.error + '18' }]}>
              <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
            </View>
            <Text style={[styles.actionText, { color: COLORS.error }]}>Sign Out</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>

        {/* App Version */}
        <Text style={styles.version}>SkillLens v1.0.0 · Powered by Gemini AI</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { paddingBottom: 48 },
  banner: {
    backgroundColor: COLORS.primary, paddingTop: 64, paddingBottom: 32,
    alignItems: 'center', position: 'relative', overflow: 'hidden',
  },
  bannerBlob1: {
    position: 'absolute', width: 200, height: 200, borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)', top: -60, right: -60,
  },
  bannerBlob2: {
    position: 'absolute', width: 150, height: 150, borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.06)', bottom: -40, left: -40,
  },
  avatar: {
    width: 84, height: 84, borderRadius: 42,
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)', marginBottom: 12,
  },
  avatarFallback: {
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)', marginBottom: 12,
  },
  avatarLetter: { fontSize: 32, fontWeight: '800', color: COLORS.surface },
  userName: { fontSize: 22, fontWeight: '800', color: COLORS.surface, marginBottom: 4 },
  userEmail: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginBottom: 12 },
  goalBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
  },
  goalBadgeText: { fontSize: 13, fontWeight: '700', color: COLORS.surface },
  infoCard: {
    backgroundColor: COLORS.surface, marginHorizontal: 16, marginTop: -16,
    borderRadius: 16, padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1, shadowRadius: 12, elevation: 6,
  },
  infoRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.divider,
  },
  infoIconBg: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: COLORS.surfaceVariant, alignItems: 'center', justifyContent: 'center',
  },
  infoLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.4 },
  infoValue: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginTop: 1 },
  statsCard: {
    backgroundColor: COLORS.surface, marginHorizontal: 16, borderRadius: 16,
    padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 14 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center', gap: 6 },
  statIconBg: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  skillsCard: {
    backgroundColor: COLORS.surface, marginHorizontal: 16, borderRadius: 16,
    padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  actionsCard: {
    backgroundColor: COLORS.surface, marginHorizontal: 16, borderRadius: 16,
    padding: 4, marginBottom: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  actionRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14,
  },
  actionIconBg: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  actionText: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  divider: { height: 1, backgroundColor: COLORS.divider, marginHorizontal: 14 },
  version: { textAlign: 'center', fontSize: 12, color: COLORS.textMuted, marginTop: 8 },
});

export default ProfileScreen;
