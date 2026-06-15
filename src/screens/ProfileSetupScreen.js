import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, Animated, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { SKILL_OPTIONS, CAREER_GOALS, YEAR_OPTIONS, BRANCH_OPTIONS } from '../constants/prompts';
import SkillChip from '../components/SkillChip';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';

const STEPS = ['Personal Info', 'Career Goal', 'Your Skills'];

const ProfileSetupScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { saveProfile, profileLoading, profile } = useUser();

  const [step, setStep] = useState(0);
  const [name, setName] = useState(profile?.name || user?.displayName || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [branch, setBranch] = useState(profile?.branch || '');
  const [year, setYear] = useState(profile?.year || '');
  const [goal, setGoal] = useState(profile?.goal || '');
  const [selectedSkills, setSelectedSkills] = useState(profile?.skills || []);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: (step + 1) / STEPS.length,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [step]);

  const animateSlide = (direction, callback) => {
    Animated.sequence([
      Animated.timing(slideAnim, { toValue: direction * -40, duration: 200, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
    setTimeout(callback, 200);
  };

  const nextStep = () => {
    if (step === 0) {
      if (!name.trim()) return Alert.alert('Required', 'Please enter your name.');
      if (!college.trim()) return Alert.alert('Required', 'Please enter your college name.');
      if (!branch) return Alert.alert('Required', 'Please select your branch.');
      if (!year) return Alert.alert('Required', 'Please select your year.');
    }
    if (step === 1 && !goal) return Alert.alert('Required', 'Please select a career goal.');
    if (step < STEPS.length - 1) {
      animateSlide(1, () => setStep((s) => s + 1));
    }
  };

  const prevStep = () => {
    if (step > 0) animateSlide(-1, () => setStep((s) => s - 1));
  };

  const toggleSkill = (skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleSave = async () => {
    if (selectedSkills.length < 2)
      return Alert.alert('Add Skills', 'Please select at least 2 skills.');
    // 🟢 FIX: Guard missing UID — user could theoretically be null if auth state
    // is lost between screens (e.g. token expiry during setup flow).
    if (!user?.uid) {
      return Alert.alert(
        'Session Expired',
        'Your session has expired. Please sign in again.',
      );
    }
    const profileData = {
      name: name.trim(),
      college: college.trim(),
      branch,
      year,
      goal,
      skills: selectedSkills,
      resumeScore: profile?.resumeScore || 0,
      updatedAt: new Date().toISOString(),
    };
    const result = await saveProfile(user.uid, profileData);
    if (!result.success) {
      Alert.alert('Error', 'Could not save profile. Please try again.');
    }
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  if (profileLoading) {
    return <LoadingSpinner message="Saving your profile..." />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        {step > 0 && (
          <TouchableOpacity onPress={prevStep} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
        )}
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Profile Setup</Text>
          <Text style={styles.stepLabel}>Step {step + 1} of {STEPS.length} — {STEPS[step]}</Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBg}>
        <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ transform: [{ translateX: slideAnim }] }}>

          {/* STEP 0: Personal Info */}
          {step === 0 && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>Tell us about yourself</Text>
              <Text style={styles.stepSubtitle}>This helps us personalise your experience.</Text>

              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Arjun Sharma"
                placeholderTextColor={COLORS.textMuted}
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.label}>College / University</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. IIT Bombay"
                placeholderTextColor={COLORS.textMuted}
                value={college}
                onChangeText={setCollege}
              />

              <Text style={styles.label}>Branch</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.optionScroll}>
                {BRANCH_OPTIONS.map((b) => (
                  <TouchableOpacity
                    key={b}
                    style={[styles.optionChip, branch === b && styles.optionChipSelected]}
                    onPress={() => setBranch(b)}
                  >
                    <Text style={[styles.optionChipText, branch === b && styles.optionChipTextSelected]}>
                      {b}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>Year of Study</Text>
              <View style={styles.yearRow}>
                {YEAR_OPTIONS.map((y) => (
                  <TouchableOpacity
                    key={y}
                    style={[styles.yearChip, year === y && styles.yearChipSelected]}
                    onPress={() => setYear(y)}
                  >
                    <Text style={[styles.yearChipText, year === y && styles.yearChipTextSelected]}>{y}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* STEP 1: Career Goal */}
          {step === 1 && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>What's your career goal?</Text>
              <Text style={styles.stepSubtitle}>We'll tailor your skill gaps and learning path.</Text>

              {CAREER_GOALS.map((g) => (
                <TouchableOpacity
                  key={g.value}
                  style={[styles.goalCard, goal === g.value && styles.goalCardSelected]}
                  onPress={() => setGoal(g.value)}
                  activeOpacity={0.8}
                >
                  <View style={styles.goalLeft}>
                    <View style={[styles.goalRadio, goal === g.value && styles.goalRadioSelected]}>
                      {goal === g.value && <View style={styles.goalRadioDot} />}
                    </View>
                    <Text style={[styles.goalLabel, goal === g.value && styles.goalLabelSelected]}>
                      {g.label}
                    </Text>
                  </View>
                  {goal === g.value && (
                    <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* STEP 2: Skills */}
          {step === 2 && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>What do you already know?</Text>
              <Text style={styles.stepSubtitle}>
                Select all skills you're comfortable with ({selectedSkills.length} selected)
              </Text>

              <View style={styles.chipsGrid}>
                {SKILL_OPTIONS.map((skill) => (
                  <SkillChip
                    key={skill}
                    skill={skill}
                    selected={selectedSkills.includes(skill)}
                    onPress={toggleSkill}
                  />
                ))}
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Footer button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.nextBtn}
          onPress={step === STEPS.length - 1 ? handleSave : nextStep}
          activeOpacity={0.85}
        >
          <Text style={styles.nextBtnText}>
            {step === STEPS.length - 1 ? '🚀 Launch SkillLens' : 'Continue'}
          </Text>
          {step < STEPS.length - 1 && (
            <Ionicons name="arrow-forward" size={18} color={COLORS.surface} />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center',
    marginRight: 12,
  },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  stepLabel: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  progressBg: { height: 4, backgroundColor: COLORS.border },
  progressFill: { height: 4, backgroundColor: COLORS.primary, borderRadius: 2 },
  scrollContent: { padding: 20, paddingBottom: 120 },
  stepContainer: {},
  stepTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 6 },
  stepSubtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 24, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.4 },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: 12, borderWidth: 1.5, borderColor: COLORS.border,
    padding: 14, fontSize: 15, color: COLORS.textPrimary,
  },
  optionScroll: { marginBottom: 4 },
  optionChip: {
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10,
    backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border,
    marginRight: 8, marginBottom: 4,
  },
  optionChipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  optionChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  optionChipTextSelected: { color: COLORS.surface },
  yearRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  yearChip: {
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10,
    backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border,
  },
  yearChipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  yearChipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  yearChipTextSelected: { color: COLORS.surface },
  goalCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.surface, borderRadius: 14, padding: 16,
    marginBottom: 10, borderWidth: 1.5, borderColor: COLORS.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  goalCardSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.surfaceVariant },
  goalLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalRadio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: COLORS.border,
    alignItems: 'center', justifyContent: 'center',
  },
  goalRadioSelected: { borderColor: COLORS.primary },
  goalRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  goalLabel: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  goalLabelSelected: { color: COLORS.primary },
  chipsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: 20, paddingBottom: 36, backgroundColor: COLORS.surface,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  nextBtn: {
    backgroundColor: COLORS.primary, borderRadius: 14,
    paddingVertical: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  nextBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.surface },
});

export default ProfileSetupScreen;
