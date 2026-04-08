import { doc, getDoc } from 'firebase/firestore';
import { USERS_COLLECTION } from '../../firebase/userProfile';
import { getAdminAuth, getAdminDb } from './adminFirebase';

export function getAuthInstance() {
  return getAdminAuth();
}

const ADMINS_COLLECTION = 'admins';

/**
 * Staff if either:
 * - document `admins/{uid}` exists, or
 * - `users/{uid}` has boolean field `isAdmin: true`
 */
export async function isAdminUser(uid) {
  const db = getAdminDb();
  if (!db || !uid) return false;

  const adminSnap = await getDoc(doc(db, ADMINS_COLLECTION, uid));
  if (adminSnap.exists()) return true;

  const userSnap = await getDoc(doc(db, USERS_COLLECTION, uid));
  if (!userSnap.exists()) return false;
  return userSnap.data()?.isAdmin === true;
}
