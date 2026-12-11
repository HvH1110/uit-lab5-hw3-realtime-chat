import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';

export interface FirebaseAuthUser {
  uid: string;
  displayName: string;
  email: string | null;
  getIdToken: () => Promise<string>;
}

export function isFirebaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_FIREBASE_API_KEY &&
      import.meta.env.VITE_FIREBASE_PROJECT_ID
  );
}

export async function signInWithGoogleModular(): Promise<FirebaseAuthUser> {
  if (!isFirebaseConfigured()) {
    return {
      uid: 'demo-google-uid',
      displayName: 'Khiem (Demo OAuth)',
      email: 'khiem@uit.edu.vn',
      getIdToken: async () => 'demo-google-bearer-token',
    };
  }

  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });

  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);

  return {
    uid: cred.user.uid,
    displayName: cred.user.displayName ?? 'Community Member',
    email: cred.user.email,
    getIdToken: () => cred.user.getIdToken(),
  };
}

export async function signOutModular(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const auth = getAuth(getApp());
  await firebaseSignOut(auth);
}
