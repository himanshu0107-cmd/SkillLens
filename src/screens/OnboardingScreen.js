import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Dimensions, StatusBar, Alert,
} from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { signInWithGoogle } from '../services/firebase';

WebBrowser.maybeCompleteAuthSession();

const { width, height } = Dimensions.get('window');

const OnboardingScreen = () => {
  const { user } = useAuth();
  const { loadProfile } = useUser();
  const [signing, setSigning] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;

  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, { toValue: 1, friction: 5, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 800, delay: 300, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 700, delay: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (response?.type === 'success') {
      handleGoogleSuccess(response.authentication.idToken);
    } else if (response?.type === 'error') {
      Alert.alert('Sign-in Error', 'Google sign-in failed. Please try again.');
      setSigning(false);
    }
  }, [response]);

  const handleGoogleSuccess = async (idToken) => {
    try {
      const result = await signInWithGoogle(idToken);
      if (result.user) {
        await loadProfile(result.user.uid);
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Sign-in failed.');
    } finally {
      setSigning(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setSigning(true);
    await promptAsync();
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background blobs */}
      <View style={styles.blob1} />
      <View style={styles.blob2} />
      <View style={styles.blob3} />

      {/* Logo */}
      <Animated.View style={[styles.logoContainer, { transform: [{ scale: logoScale }] }]}>
        <View style={styles.logoCircle}>
          <Ionicons name="eye" size={44} color={COLORS.surface} />
        </View>
      </Animated.View>

      {/* Text */}
      <Animated.View style={[styles.textContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <Text style={styles.appName}>SkillLens</Text>
        <Text style={styles.tagline}>Know your gaps.{'\n'}Grow your career.</Text>
        <Text style={styles.subtitle}>
          AI-powered career readiness for{'\n'}the next generation of engineers.
        </Text>
      </Animated.View>

      {/* Features */}
      <Animated.View style={[styles.features, { opacity: fadeAnim }]}>
        {[
          { icon: 'analytics-outline', label: 'Skill Gap Analysis' },
          { icon: 'document-text-outline', label: 'Resume Scoring' },
          { icon: 'map-outline', label: '12-Week Roadmap' },
        ].map(({ icon, label }) => (
          <View key={label} style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name={icon} size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.featureLabel}>{label}</Text>
          </View>
        ))}
      </Animated.View>

      {/* Sign-in button */}
      <Animated.View style={[styles.buttonContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <TouchableOpacity
          style={[styles.googleBtn, signing && styles.googleBtnDisabled]}
          onPress={handleGoogleSignIn}
          disabled={!request || signing}
          activeOpacity={0.85}
        >
          {signing ? (
            <Animated.View style={styles.loadingDot} />
          ) : (
            <Ionicons name="logo-google" size={20} color={COLORS.primary} />
          )}
          <Text style={styles.googleBtnText}>
            {signing ? 'Signing in...' : 'Continue with Google'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.termsText}>
          By continuing, you agree to our Terms & Privacy Policy.
        </Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A2E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  blob1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: COLORS.primary,
    opacity: 0.15,
    top: -80,
    right: -100,
  },
  blob2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COLORS.secondary,
    opacity: 0.1,
    bottom: 80,
    left: -60,
  },
  blob3: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: COLORS.primaryLight,
    opacity: 0.08,
    bottom: -40,
    right: 30,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logoCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  appName: {
    fontSize: 38,
    fontWeight: '800',
    color: COLORS.surface,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primaryLight,
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    lineHeight: 22,
  },
  features: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 40,
  },
  featureItem: {
    alignItems: 'center',
    flex: 1,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(108,99,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  featureLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '600',
    textAlign: 'center',
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    paddingVertical: 16,
    width: '100%',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  googleBtnDisabled: {
    opacity: 0.7,
  },
  googleBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  termsText: {
    marginTop: 14,
    fontSize: 11,
    color: 'rgba(255,255,255,0.35)',
    textAlign: 'center',
  },
});

export default OnboardingScreen;
