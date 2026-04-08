import {
  arrayUnion,
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { getFirebaseApp } from './config';


export const USERS_COLLECTION = 'users';


export function getFirebaseDb() {
  const app = getFirebaseApp();
  if (!app) return null;
  return getFirestore(app);
}


export function userProfileRef(uid) {
  const db = getFirebaseDb();
  if (!db || !uid) return null;
  return doc(db, USERS_COLLECTION, uid);
}


export async function fetchUserProfile(uid) {
  const ref = userProfileRef(uid);
  if (!ref) {
    throw new Error('Firebase is not configured.');
  }
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    return null;
  }
  const data = snap.data();
  return {
    user_id: data.user_id ?? uid,
    name: data.name ?? '',
    phone_number: data.phone_number ?? '',
    address: data.address ?? '',
    profile_photo_data_url: data.profile_photo_data_url ?? '',
  };
}

export async function ensureUserProfileDocument(uid, authUser) {
  const ref = userProfileRef(uid);
  if (!ref) return;
  const snap = await getDoc(ref);
  if (snap.exists()) return;

  const email = authUser?.email?.trim() ?? '';
  const nameFromEmail = email.includes('@') ? email.split('@')[0] : '';
  const name =
    authUser?.displayName?.trim() ||
    nameFromEmail ||
    '';
  const phone = authUser?.phoneNumber?.trim() || '';

  await setDoc(
    ref,
    {
      user_id: uid,
      name,
      phone_number: phone,
      address: '',
      profile_photo_data_url: '',
      updated_at: serverTimestamp(),
    },
    { merge: true }
  );
}


export async function saveUserProfile(
  uid,
  { name, phone_number, address, profile_photo_data_url = '' }
) {
  const ref = userProfileRef(uid);
  if (!ref) {
    throw new Error('Firebase is not configured.');
  }
  await setDoc(
    ref,
    {
      user_id: uid,
      name: name ?? '',
      phone_number: phone_number ?? '',
      address: address ?? '',
      profile_photo_data_url: profile_photo_data_url ?? '',
      updated_at: serverTimestamp(),
    },
    { merge: true }
  );
}


export async function addUserPushToken(uid, token) {
  const ref = userProfileRef(uid);
  if (!ref) {
    throw new Error('Firebase is not configured.');
  }
  if (!uid || !token) return;
  await setDoc(
    ref,
    {
      user_id: uid,
      push_tokens: arrayUnion(token),
      updated_at: serverTimestamp(),
    },
    { merge: true }
  );
}
