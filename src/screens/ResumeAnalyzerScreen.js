import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, Animated, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { analyzeResume } from '../services/gemini';
import { updateUserProfile } from '../services/firebase';
import LoadingSpinner from '../components/LoadingSpinner';
import ScoreCard from '../components/ScoreCard';

const Section = ({ icon, title, items, color, bg }) => (
  <View style={[styles.section, { borderLeftColor: color, backgroundColor: bg || COLORS.surface }]}>
    <View style={styles.sectionHeader}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
    </View>
    {items.map((item, i) => (
      <View key={i} style={styles.sectionItem}>
        <View style={[styles.bullet, { backgroundColor: color }]} />
        <Text style={styles.sectionItemText}>{item}</Text>
      </View>
    ))}
  </View>
);

const ResumeAnalyzerScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { profile, updateProfile } = useUser();
  const [resumeText, setResumeText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const resultAnim = useRef(new Animated.Value(0)).current;

  const handleAnalyze = async () => {
    if (!resumeText.trim() || resumeText.trim().length < 50) {
      return Alert.alert('Too Short', 'Please paste your full resume content (at least 50 characters).');
    }
    setLoading(true);
    setResult(null);
    const goal = profile?.goal || 'SDE';
    const response = await analyzeResume(resumeText, goal);
    setLoading(false);

    if (!response.success) {
      return Alert.alert('Analysis Failed', response.error);
    }

    // 🟠 FIX: Validate the response has the expected fields before storing
    const data = response.data;
    if (
      !data ||
      typeof data.score !== 'number' ||
      !Array.isArray(data.strengths) ||
      !Array.isArray(data.improvements)
    ) {
      return Alert.alert(
        'Unexpected Response',
        'The AI returned an incomplete analysis. Please try again.'
      );
    }

    setResult(data);

    // 🟠 FIX: Guard updateProfile errors instead of silently swallowing them
    if (data.score && user?.uid) {
      try {
        const updateResult = await updateProfile(user.uid, { resumeScore: data.score });
        if (!updateResult.success) {
          console.warn('ResumeAnalyzer: could not persist score:', updateResult.error);
        }
      } catch (err) {
        console.warn('ResumeAnalyzer: updateProfile threw:', err);
      }
    }

    Animated.spring(resultAnim, { toValue: 1, friction: 6, useNativeDriver: true }).start();
  };

  const clearAll = () => {
    setResumeText('');
    setResult(null);
    resultAnim.setValue(0);
  };

  if (loading) {
    return <LoadingSpinner message={`Analyzing your resume with AI...\nThis may take 10\u201315 seconds.`} />;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Resume Analyzer</Text>
        {result && (
          <TouchableOpacity onPress={clearAll} style={styles.clearBtn}>
            <Text style={styles.clearBtnText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Input area */}
        {!result && (
          <View>
            <Text style={styles.inputLabel}>Paste Your Resume</Text>
            <Text style={styles.inputHint}>
              Copy all text from your resume and paste it below. The AI will score it for <Text style={styles.goalText}>{profile?.goal || 'SDE'}</Text> roles.
            </Text>
            <View style={styles.textAreaWrapper}>
              <TextInput
                style={styles.textArea}
                multiline
                numberOfLines={16}
                placeholder={`Paste your full resume text here...\n\nInclude: Contact info, Education, Skills, Projects, Experience, etc.`}
                placeholderTextColor={COLORS.textMuted}
                value={resumeText}
                onChangeText={setResumeText}
                textAlignVertical="top"
              />
              <View style={styles.charCount}>
                <Text style={styles.charCountText}>{resumeText.length} characters</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.analyzeBtn, !resumeText.trim() && styles.analyzeBtnDisabled]}
              onPress={handleAnalyze}
              disabled={!resumeText.trim()}
              activeOpacity={0.85}
            >
              <Ionicons name="sparkles" size={20} color={COLORS.surface} />
              <Text style={styles.analyzeBtnText}>Analyze with AI</Text>
            </TouchableOpacity>

            {/* Tips */}
            <View style={styles.tipsCard}>
              <Text style={styles.tipsTitle}>💡 Tips for best results</Text>
              {[
                'Include all sections: Education, Skills, Projects, Experience',
                'Add measurable achievements (e.g., "Improved performance by 40%")',
                'Use keywords relevant to your target role',
              ].map((t, i) => (
                <Text key={i} style={styles.tipItem}>• {t}</Text>
              ))}
            </View>
          </View>
        )}

        {/* Results */}
        {result && (
          <Animated.View style={{ opacity: resultAnim, transform: [{ scale: resultAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }] }}>

            {/* Score */}
            <View style={styles.scoreCard}>
              <ScoreCard score={result.score} size={140} title="Your Resume Score" />
              {result.summary && (
                <Text style={styles.summaryText}>{result.summary}</Text>
              )}
            </View>

            {/* Strengths */}
            <Section
              icon="checkmark-circle"
              title="Top Strengths"
              items={result.strengths || []}
              color={COLORS.secondary}
              bg="#F0FFF4"
            />

            {/* Improvements */}
            <Section
              icon="arrow-up-circle"
              title="Areas to Improve"
              items={result.improvements || []}
              color={COLORS.warning}
              bg="#FFFBF0"
            />

            {/* Missing Keywords */}
            {result.missingKeywords?.length > 0 && (
              <View style={styles.keywordsCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="key-outline" size={18} color={COLORS.primary} />
                  <Text style={[styles.sectionTitle, { color: COLORS.primary }]}>Missing Keywords</Text>
                </View>
                <View style={styles.keywordsRow}>
                  {result.missingKeywords.map((kw, i) => (
                    <View key={i} style={styles.keywordChip}>
                      <Text style={styles.keywordText}>{kw}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Re-analyze button */}
            <TouchableOpacity style={styles.reAnalyzeBtn} onPress={clearAll} activeOpacity={0.8}>
              <Ionicons name="refresh" size={18} color={COLORS.primary} />
              <Text style={styles.reAnalyzeBtnText}>Analyze Another Resume</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 14,
    backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  clearBtn: {
    paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: COLORS.background, borderRadius: 8,
  },
  clearBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.error },
  scrollContent: { padding: 16, paddingBottom: 40 },
  inputLabel: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 6 },
  inputHint: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 14, lineHeight: 19 },
  goalText: { fontWeight: '700', color: COLORS.primary },
  textAreaWrapper: {
    backgroundColor: COLORS.surface, borderRadius: 14,
    borderWidth: 1.5, borderColor: COLORS.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2, marginBottom: 14,
  },
  textArea: {
    padding: 16, fontSize: 14, color: COLORS.textPrimary,
    minHeight: 240, lineHeight: 22,
  },
  charCount: {
    borderTopWidth: 1, borderTopColor: COLORS.divider,
    padding: 8, paddingHorizontal: 16, alignItems: 'flex-end',
  },
  charCountText: { fontSize: 11, color: COLORS.textMuted },
  analyzeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 16, marginBottom: 20,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10, elevation: 6,
  },
  analyzeBtnDisabled: { opacity: 0.5, shadowOpacity: 0 },
  analyzeBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.surface },
  tipsCard: {
    backgroundColor: COLORS.surfaceVariant, borderRadius: 12,
    padding: 14, borderWidth: 1, borderColor: COLORS.border,
  },
  tipsTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  tipItem: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4, lineHeight: 18 },
  scoreCard: {
    backgroundColor: COLORS.surface, borderRadius: 16, padding: 20,
    marginBottom: 14, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
  },
  summaryText: {
    fontSize: 14, color: COLORS.textSecondary, textAlign: 'center',
    lineHeight: 20, marginTop: 8, paddingHorizontal: 8,
  },
  section: {
    borderRadius: 14, padding: 14, marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  sectionItem: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6, gap: 8 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 6, flexShrink: 0 },
  sectionItemText: { fontSize: 14, color: COLORS.textPrimary, lineHeight: 20, flex: 1 },
  keywordsCard: {
    backgroundColor: COLORS.surface, borderRadius: 14, padding: 14,
    marginBottom: 12, borderLeftWidth: 4, borderLeftColor: COLORS.primary,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  keywordsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  keywordChip: {
    backgroundColor: COLORS.surfaceVariant, borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 5,
  },
  keywordText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  reAnalyzeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: COLORS.surface, borderRadius: 14, paddingVertical: 14,
    borderWidth: 1.5, borderColor: COLORS.primary, marginTop: 6,
  },
  reAnalyzeBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
});

export default ResumeAnalyzerScreen;
