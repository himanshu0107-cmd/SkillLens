import React, { createContext, useContext, useState, useCallback } from 'react';
import { getUserProfile, saveUserProfile, updateUserProfile } from '../services/firebase';

const UserContext = createContext(null);

export const UserProvider = ({ children }) => {
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSetupComplete, setProfileSetupComplete] = useState(false);

  const loadProfile = useCallback(async (uid) => {
    setProfileLoading(true);
    try {
      const result = await getUserProfile(uid);
      if (result.success && result.data) {
        setProfile(result.data);
        // Profile is complete if name and goal exist
        if (result.data.name && result.data.goal) {
          setProfileSetupComplete(true);
        }
      }
    } catch (error) {
      console.error('loadProfile error:', error);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const saveProfile = useCallback(async (uid, data) => {
    setProfileLoading(true);
    try {
      const result = await saveUserProfile(uid, data);
      if (result.success) {
        setProfile(data);
        setProfileSetupComplete(true);
      }
      return result;
    } catch (error) {
      console.error('saveProfile error:', error);
      return { success: false, error };
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const updateProfile = useCallback(async (uid, updates) => {
    try {
      const result = await updateUserProfile(uid, updates);
      if (result.success) {
        setProfile((prev) => ({ ...prev, ...updates }));
      }
      return result;
    } catch (error) {
      console.error('updateProfile error:', error);
      return { success: false, error };
    }
  }, []);

  const clearProfile = useCallback(() => {
    setProfile(null);
    setProfileSetupComplete(false);
  }, []);

  return (
    <UserContext.Provider
      value={{
        profile,
        profileLoading,
        profileSetupComplete,
        loadProfile,
        saveProfile,
        updateProfile,
        clearProfile,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
};
