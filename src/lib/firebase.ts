import { getApp, getApps, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getMessaging, getToken, isSupported as isMessagingSupported } from 'firebase/messaging';
import { getDownloadURL, getStorage, ref as storageRef, uploadBytes } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const resolvedConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
};

export const app = getApps().length > 0 ? getApp() : initializeApp(resolvedConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Optional Firebase App Check initialization (safe no-op if site key is unset)
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
if (typeof window !== 'undefined' && recaptchaSiteKey) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    // Non-fatal so public pages remain usable
  }
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function mapAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and retry.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in window closed before completing authentication.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password did not match an existing account.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Please sign in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password with at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please pause briefly and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication service. Check your connection.';
    case 'auth/user-token-expired':
      return 'Your session has expired. Please sign in again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method). Use Google Sign-In or enable Email/Password.';
    default:
      return 'Authentication could not be completed. Please retry.';
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function registerWithEmail(email: string, password: string, displayName: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 100) });
  }
  await sendEmailVerification(cred.user).catch(() => undefined);
  return cred;
}

export async function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function sendPasswordReset(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function resendEmailVerification(user: User) {
  return sendEmailVerification(user);
}

export async function signOutUser() {
  return signOut(auth);
}

// Firebase Storage helper with strict client-side type & size guardrails matching storage.rules
export async function uploadStorageFile(
  path: string,
  file: File,
  options: { maxBytes: number; allowedPrefixes: string[] },
): Promise<string> {
  if (file.size > options.maxBytes) {
    const mb = Math.round(options.maxBytes / (1024 * 1024));
    throw new Error(`File exceeds maximum allowed size (${mb} MB).`);
  }
  const typeAllowed = options.allowedPrefixes.some((prefix) => file.type.startsWith(prefix));
  if (!typeAllowed) {
    throw new Error('Selected file format is not permitted for this upload.');
  }
  const targetRef = storageRef(storage, path);
  await uploadBytes(targetRef, file, { contentType: file.type });
  return getDownloadURL(targetRef);
}

// Firebase Cloud Messaging opt-in (honest permission flow; never fabricates tokens)
export async function requestBrowserPushToken(): Promise<{
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  token?: string;
  note: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      supported: false,
      permission: 'unsupported',
      note: 'This browser does not support push notifications.',
    };
  }
  const supported = await isMessagingSupported().catch(() => false);
  if (!supported) {
    return {
      supported: false,
      permission: Notification.permission,
      note: 'Firebase Cloud Messaging is unavailable in this browser context.',
    };
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      supported: true,
      permission,
      note: 'Notification permission was denied. You can still review all alerts inside the in-app notification centre.',
    };
  }
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  if (!vapidKey) {
    return {
      supported: true,
      permission,
      note: 'Browser permission granted. Configure VITE_FIREBASE_VAPID_KEY in your Firebase project settings to issue push delivery tokens.',
    };
  }
  const messaging = getMessaging(app);
  const token = await getToken(messaging, { vapidKey });
  return {
    supported: true,
    permission,
    token,
    note: token ? 'Push token registered cleanly.' : 'Could not retrieve push token from messaging service.',
  };
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function makeSafeDocId(...parts: string[]): string {
  return parts
    .join('__')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
