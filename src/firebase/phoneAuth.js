import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { getFirebaseApp } from './config';

const RECAPTCHA_CONTAINER_ID = 'recaptcha-container-login';


export function getFirebaseAuth() {
  const app = getFirebaseApp();
  if (!app) return null;
  return getAuth(app);
}

export function createInvisibleRecaptcha(auth) {
  return new RecaptchaVerifier(auth, RECAPTCHA_CONTAINER_ID, {
    size: 'invisible',
    callback: () => {},
  });
}


export function clearRecaptchaVerifier(verifier) {
  if (!verifier) return;
  try {
    verifier.clear();
  } catch {
    
  }
}


export async function sendPhoneVerificationCode(phoneE164, recaptchaVerifier) {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase is not configured. Add your keys to .env');
  }
  return signInWithPhoneNumber(auth, phoneE164, recaptchaVerifier);
}


export async function confirmPhoneCode(confirmationResult, code) {
  return confirmationResult.confirm(code.trim());
}

export { RECAPTCHA_CONTAINER_ID };
