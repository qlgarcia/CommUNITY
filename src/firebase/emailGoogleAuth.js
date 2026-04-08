import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { getFirebaseAuth } from './phoneAuth';

export function isNativeRuntime() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function isNativeGooglePluginAvailable() {
  try {
    return Capacitor.isPluginAvailable('FirebaseAuthentication');
  } catch {
    return false;
  }
}


export async function signInWithGooglePopup() {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase is not configured.');
  }
  if (isNativeRuntime()) {
    if (!isNativeGooglePluginAvailable()) {
      const err = new Error(
        'Native Google Sign-In is unavailable in this APK build. Reinstall the latest APK or use Email/Phone sign-in.'
      );
      err.code = 'auth/native-google-unavailable';
      throw err;
    }
    let result;
    try {
      result = await FirebaseAuthentication.signInWithGoogle({
        skipNativeAuth: false,
      });
    } catch (nativeErr) {
      if (
        nativeErr?.message &&
        String(nativeErr.message).toLowerCase().includes('plugin is not implemented')
      ) {
        const err = new Error(
          'Native Google Sign-In is unavailable in this APK build. Reinstall the latest APK or use Email/Phone sign-in.'
        );
        err.code = 'auth/native-google-unavailable';
        throw err;
      }
      throw nativeErr;
    }
    const idToken = result?.credential?.idToken;
    const accessToken = result?.credential?.accessToken;
    if (!idToken && !accessToken) {
      const err = new Error(
        'Google Sign-In did not return a token. Ensure google-services.json is configured and Google provider is enabled.'
      );
      err.code = 'auth/native-google-token-missing';
      throw err;
    }
    const credential = GoogleAuthProvider.credential(idToken ?? null, accessToken ?? null);
    return signInWithCredential(auth, credential);
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, provider);
}


export async function signInWithEmail(email, password) {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase is not configured.');
  }
  return signInWithEmailAndPassword(auth, email.trim(), password);
}


export async function createUserWithEmail(email, password) {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase is not configured.');
  }
  return createUserWithEmailAndPassword(auth, email.trim(), password);
}
