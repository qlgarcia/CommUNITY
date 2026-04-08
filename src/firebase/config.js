import { getApp, getApps, initializeApp } from 'firebase/app';

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}


export function getFirestoreRulesConsoleUrl() {
  const id = firebaseConfig.projectId;
  if (!id) return null;
  return `https://console.firebase.google.com/project/${encodeURIComponent(
    id
  )}/firestore/databases/-default-/rules`;
}


export function getFirebaseApp(appName) {
  if (!isFirebaseConfigured()) {
    return null;
  }
  if (!appName) {
    if (getApps().length > 0) {
      try {
        return getApp();
      } catch {
        return getApps()[0];
      }
    }
    return initializeApp(firebaseConfig);
  }
  const existing = getApps().find((a) => a.name === appName);
  if (existing) return existing;
  return initializeApp(firebaseConfig, appName);
}
