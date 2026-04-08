import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { logAdminAction } from './adminLogsAdmin';
import { getAdminDb } from './adminFirebase';

export const USERS_COLLECTION = 'users';

export async function listUserProfiles() {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  const snap = await getDocs(collection(db, USERS_COLLECTION));
  const rows = [];
  snap.forEach((d) => {
    const data = d.data();
    rows.push({
      uid: d.id,
      user_id: data.user_id ?? d.id,
      name: data.name ?? '',
      phone_number: data.phone_number ?? '',
      address: data.address ?? '',
      profile_photo_data_url: data.profile_photo_data_url ?? '',
    });
  });
  rows.sort((a, b) => (a.name || a.uid).localeCompare(b.name || b.uid));
  return rows;
}

export async function upsertUserProfile(uid, fields) {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  if (!uid?.trim()) throw new Error('UID is required');
  const cleanUid = uid.trim();
  const ref = doc(db, USERS_COLLECTION, cleanUid);
  await setDoc(
    ref,
    {
      user_id: cleanUid,
      name: fields.name ?? '',
      phone_number: fields.phone_number ?? '',
      address: fields.address ?? '',
      ...(fields.profile_photo_data_url !== undefined
        ? { profile_photo_data_url: fields.profile_photo_data_url ?? '' }
        : {}),
      updated_at: serverTimestamp(),
    },
    { merge: true }
  );
  try {
    await logAdminAction({
      action: 'upsert',
      entity: USERS_COLLECTION,
      entityId: cleanUid,
      details: 'Created or updated user profile',
    });
  } catch (e) {
    console.warn('logAdminAction(users upsert):', e);
  }
}

export async function deleteUserProfile(uid) {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  await deleteDoc(doc(db, USERS_COLLECTION, uid));
  try {
    await logAdminAction({
      action: 'delete',
      entity: USERS_COLLECTION,
      entityId: uid,
      details: 'Deleted user profile',
    });
  } catch (e) {
    console.warn('logAdminAction(users delete):', e);
  }
}
