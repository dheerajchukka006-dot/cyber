import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  loginWithEmail,
  registerWithEmail,
  resendEmailVerification,
  sendPasswordReset,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase.ts';
import type { Difficulty, UserProfileRecord } from '../../shared/types.ts';

const BOOTSTRAP_ADMIN_EMAIL = 'dheerajchukka006@gmail.com';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  isAdmin: boolean;
  authReady: boolean;
  signIn: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (email: string, password: string, displayName: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshProfile: () => Promise<void>;
  updateProfileFields: (patch: {
    displayName: string;
    photoURL?: string;
    bio: string;
    targetCareer: string;
    experienceLevel: Difficulty;
    notificationsEnabled: boolean;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const syncProfile = useCallback(async (firebaseUser: User) => {
    const userPath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);

    // Only attempt verified Firestore profile creation when email_verified is true (matching firestore.rules)
    if (firebaseUser.emailVerified) {
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const cleanName = (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Student').slice(0, 100);
          const photo = firebaseUser.photoURL ? firebaseUser.photoURL.slice(0, 512) : '';
          const newProfile: UserProfileRecord = {
            uid: firebaseUser.uid,
            email: (firebaseUser.email || '').slice(0, 160),
            displayName: cleanName,
            ...(photo ? { photoURL: photo } : {}),
            bio: '',
            targetCareer: 'SOC Analyst',
            experienceLevel: 'foundation',
            notificationsEnabled: true,
            disabled: false,
          };
          await setDoc(userRef, {
            ...newProfile,
            lastSeenAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(newProfile);
        } else {
          const data = snap.data() as UserProfileRecord;
          setProfile(data);
          await updateDoc(userRef, {
            lastSeenAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }
    } else {
      setProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Student',
        experienceLevel: 'foundation',
        notificationsEnabled: true,
        disabled: false,
      });
    }

    const emailMatch =
      Boolean(firebaseUser.emailVerified) &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
    if (emailMatch) {
      setIsAdmin(true);
      return;
    }

    if (firebaseUser.emailVerified) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch {
        setIsAdmin(false);
      }
    } else {
      setIsAdmin(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await syncProfile(nextUser);
        } catch {
          setProfile(null);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [syncProfile]);

  const signIn = useCallback(async () => {
    await signInWithGoogle();
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await loginWithEmail(email, password);
  }, []);

  const registerEmail = useCallback(async (email: string, password: string, displayName: string) => {
    await registerWithEmail(email, password, displayName);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordReset(email);
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await resendEmailVerification(auth.currentUser);
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await syncProfile(auth.currentUser);
  }, [syncProfile]);

  const updateProfileFields = useCallback(
    async (patch: {
      displayName: string;
      photoURL?: string;
      bio: string;
      targetCareer: string;
      experienceLevel: Difficulty;
      notificationsEnabled: boolean;
    }) => {
      if (!auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const userRef = doc(db, 'users', uid);
      try {
        const cleanPatch = {
          displayName: patch.displayName.trim().slice(0, 100),
          ...(patch.photoURL !== undefined ? { photoURL: patch.photoURL.slice(0, 512) } : {}),
          bio: patch.bio.trim().slice(0, 400),
          targetCareer: patch.targetCareer.trim().slice(0, 80),
          experienceLevel: patch.experienceLevel,
          notificationsEnabled: patch.notificationsEnabled,
          updatedAt: serverTimestamp(),
        };
        await updateDoc(userRef, cleanPatch);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: cleanPatch.displayName,
                ...(patch.photoURL !== undefined ? { photoURL: patch.photoURL.slice(0, 512) } : {}),
                bio: cleanPatch.bio,
                targetCareer: cleanPatch.targetCareer,
                experienceLevel: cleanPatch.experienceLevel,
                notificationsEnabled: cleanPatch.notificationsEnabled,
              }
            : prev,
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      isAdmin,
      authReady,
      signIn,
      signInEmail,
      registerEmail,
      requestPasswordReset,
      resendVerification,
      logout,
      getIdToken,
      refreshProfile,
      updateProfileFields,
    }),
    [
      user,
      profile,
      isAdmin,
      authReady,
      signIn,
      signInEmail,
      registerEmail,
      requestPasswordReset,
      resendVerification,
      logout,
      getIdToken,
      refreshProfile,
      updateProfileFields,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
