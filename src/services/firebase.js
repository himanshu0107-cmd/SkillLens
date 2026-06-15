import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  orderBy,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// ─── AUTH ────────────────────────────────────────────────
export const signInWithGoogle = async (idToken) => {
  const credential = GoogleAuthProvider.credential(idToken);
  return signInWithCredential(auth, credential);
};

export const signOutUser = () => signOut(auth);

export const onAuthChange = (callback) => onAuthStateChanged(auth, callback);

// ─── USER PROFILE ────────────────────────────────────────
export const saveUserProfile = async (uid, profileData) => {
  // 🟡 FIX: Validate inputs before making Firestore calls
  if (!uid) {
    console.error('saveUserProfile: uid is required');
    return { success: false, error: 'User ID is missing. Please sign in again.' };
  }
  if (!profileData || typeof profileData !== 'object') {
    console.error('saveUserProfile: profileData must be a non-null object');
    return { success: false, error: 'Invalid profile data.' };
  }
  try {
    await setDoc(doc(db, 'users', uid), profileData, { merge: true });
    return { success: true };
  } catch (error) {
    console.error('saveUserProfile error:', error);
    return { success: false, error };
  }
};

export const getUserProfile = async (uid) => {
  // 🟡 FIX: Validate uid
  if (!uid) {
    console.error('getUserProfile: uid is required');
    return { success: false, error: 'User ID is missing.', data: null };
  }
  try {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { success: true, data: docSnap.data() };
    }
    return { success: false, data: null };
  } catch (error) {
    console.error('getUserProfile error:', error);
    return { success: false, error, data: null };
  }
};

export const updateUserProfile = async (uid, updates) => {
  // 🟡 FIX: Validate inputs
  if (!uid) {
    console.error('updateUserProfile: uid is required');
    return { success: false, error: 'User ID is missing. Please sign in again.' };
  }
  if (!updates || typeof updates !== 'object' || Object.keys(updates).length === 0) {
    console.error('updateUserProfile: updates must be a non-empty object');
    return { success: false, error: 'No updates provided.' };
  }
  try {
    await updateDoc(doc(db, 'users', uid), updates);
    return { success: true };
  } catch (error) {
    console.error('updateUserProfile error:', error);
    return { success: false, error };
  }
};

// ─── PROGRESS (LEARNING PATH WEEKS) ─────────────────────
export const saveWeekProgress = async (uid, weekId, completed) => {
  // 🟡 FIX: Validate uid and weekId
  if (!uid) {
    console.error('saveWeekProgress: uid is required');
    return { success: false, error: 'User ID is missing.' };
  }
  if (weekId === undefined || weekId === null) {
    console.error('saveWeekProgress: weekId is required');
    return { success: false, error: 'Week ID is missing.' };
  }
  try {
    await setDoc(
      doc(db, 'progress', uid, 'weeks', String(weekId)),
      { completed, completedAt: completed ? new Date().toISOString() : null },
      { merge: true }
    );
    return { success: true };
  } catch (error) {
    console.error('saveWeekProgress error:', error);
    return { success: false, error };
  }
};

export const getUserProgress = async (uid) => {
  // 🟡 FIX: Validate uid
  if (!uid) {
    console.error('getUserProgress: uid is required');
    return { success: false, error: 'User ID is missing.', data: {} };
  }
  try {
    const weeksRef = collection(db, 'progress', uid, 'weeks');
    const q = query(weeksRef, orderBy('__name__'));
    const snapshot = await getDocs(q);
    const progress = {};
    snapshot.forEach((docSnap) => {
      progress[docSnap.id] = docSnap.data();
    });
    return { success: true, data: progress };
  } catch (error) {
    console.error('getUserProgress error:', error);
    return { success: false, error, data: {} };
  }
};
