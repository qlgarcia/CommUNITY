import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseDb } from './userProfile';

export const USER_NOTIFICATIONS_COLLECTION = 'user_notifications';

function tsMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

function normalizeNotification(id, data) {
  return {
    id,
    user_id: data.user_id ?? '',
    title: data.title ?? 'Update',
    body: data.body ?? '',
    type: data.type ?? 'generic',
    source_collection: data.source_collection ?? '',
    source_id: data.source_id ?? '',
    status_from: data.status_from ?? '',
    status_to: data.status_to ?? '',
    is_read: data.is_read === true,
    created_at: data.created_at ?? null,
    _sortMs: tsMillis(data.created_at),
  };
}

export async function createUserNotification({
  db,
  userId,
  title,
  body,
  type = 'generic',
  sourceCollection = '',
  sourceId = '',
  statusFrom = '',
  statusTo = '',
}) {
  const targetDb = db ?? getFirebaseDb();
  if (!targetDb) throw new Error('Firebase not configured');
  if (!userId) throw new Error('userId is required');
  await addDoc(collection(targetDb, USER_NOTIFICATIONS_COLLECTION), {
    user_id: userId,
    title: title ?? 'Update',
    body: body ?? '',
    type,
    source_collection: sourceCollection,
    source_id: sourceId,
    status_from: statusFrom,
    status_to: statusTo,
    is_read: false,
    created_at: serverTimestamp(),
  });
}

export function subscribeUserNotifications(userId, onChange, onError) {
  const db = getFirebaseDb();
  if (!db || !userId) return () => {};
  const q = query(
    collection(db, USER_NOTIFICATIONS_COLLECTION),
    where('user_id', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = [];
      snap.forEach((d) => rows.push(normalizeNotification(d.id, d.data())));
      rows.sort((a, b) => b._sortMs - a._sortMs);
      onChange(rows.map(({ _sortMs, ...rest }) => rest));
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function markNotificationAsRead(notificationId) {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase not configured');
  if (!notificationId) return;
  await updateDoc(doc(db, USER_NOTIFICATIONS_COLLECTION, notificationId), {
    is_read: true,
  });
}

export async function markAllNotificationsAsRead(userId) {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase not configured');
  if (!userId) return;
  const snap = await getDocs(
    query(collection(db, USER_NOTIFICATIONS_COLLECTION), where('user_id', '==', userId))
  );
  if (snap.empty) return;
  const batch = writeBatch(db);
  let hasUpdates = false;
  snap.forEach((d) => {
    if (d.data()?.is_read !== true) {
      hasUpdates = true;
      batch.update(doc(db, USER_NOTIFICATIONS_COLLECTION, d.id), {
        is_read: true,
      });
    }
  });
  if (hasUpdates) await batch.commit();
}
