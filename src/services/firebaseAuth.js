import { initializeApp, getApps } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let authInstance = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export function subscribeFirebaseAuth(callback) {
  if (!authInstance) return () => {};
  return onAuthStateChanged(authInstance, async (fbUser) => {
    if (!fbUser) {
      callback(null);
      return;
    }
    const idToken = await fbUser.getIdToken();
    // Keep only anonymous-safe uid + token in memory (never expose email/name in chat UI)
    callback({
      uid: fbUser.uid,
      provider: 'google.com',
      mode: 'firebase',
      idToken,
    });
  });
}

export async function signInWithFirebaseGoogle() {
  if (!authInstance || !googleProvider) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const cred = await signInWithPopup(authInstance, googleProvider);
  const idToken = await cred.user.getIdToken();
  return {
    uid: cred.user.uid,
    provider: 'google.com',
    mode: 'firebase',
    idToken,
  };
}

export async function signOutFirebase() {
  if (authInstance) {
    await signOut(authInstance);
  }
}
