import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { USER_NOTIFICATIONS_COLLECTION } from '../../firebase/notifications';
import { logAdminAction } from './adminLogsAdmin';
import { getAdminDb } from './adminFirebase';

export const COMMUNITY_FEEDS_COLLECTION = 'community_feeds';
const USERS_COLLECTION = 'users';

function formatTs(ts) {
  if (!ts) return '—';
  try {
    if (typeof ts.toDate === 'function') return ts.toDate().toLocaleString();
  } catch {
    /* ignore */
  }
  return '—';
}

export async function listCommunityFeeds() {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  const snap = await getDocs(collection(db, COMMUNITY_FEEDS_COLLECTION));
  const rows = [];
  snap.forEach((d) => {
    const data = d.data();
    const seconds =
      data.created_at?.seconds ??
      (data.created_at?.toMillis ? Math.floor(data.created_at.toMillis() / 1000) : 0);
    rows.push({
      _sort: seconds,
      id: data.feed_id ?? d.id,
      title: data.title ?? '',
      body: data.body ?? '',
      image_url: typeof data.image_url === 'string' ? data.image_url.trim() : '',
      createdAt: formatTs(data.created_at),
      updatedAt: formatTs(data.updated_at),
    });
  });
  rows.sort((a, b) => b._sort - a._sort);
  return rows.map(({ _sort, ...rest }) => rest);
}

export async function upsertCommunityFeed(existingId, fields) {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  const col = collection(db, COMMUNITY_FEEDS_COLLECTION);
  const docRef = existingId ? doc(db, COMMUNITY_FEEDS_COLLECTION, existingId) : doc(col);
  const feedId = existingId || docRef.id;
  const isCreate = !existingId;
  await setDoc(
    docRef,
    {
      feed_id: feedId,
      title: fields.title ?? '',
      body: fields.body ?? '',
      image_url: typeof fields.image_url === 'string' ? fields.image_url.trim() : '',
      updated_at: serverTimestamp(),
      ...(existingId ? {} : { created_at: serverTimestamp() }),
    },
    { merge: true }
  );
  try {
    await logAdminAction({
      action: isCreate ? 'create' : 'update',
      entity: COMMUNITY_FEEDS_COLLECTION,
      entityId: feedId,
      details: isCreate ? 'Created community feed post' : 'Updated community feed post',
    });
  } catch (e) {
    console.warn('logAdminAction(community_feed upsert):', e);
  }

  if (isCreate) {
    try {
      const userSnap = await getDocs(collection(db, USERS_COLLECTION));
      if (!userSnap.empty) {
        const title = (fields.title ?? '').trim() || 'New community update';
        const bodyRaw = (fields.body ?? '').trim();
        const body =
          bodyRaw.length > 140 ? `${bodyRaw.slice(0, 137).trimEnd()}...` : bodyRaw;
        const jobs = [];
        userSnap.forEach((u) => {
          const userId = (u.data()?.user_id ?? u.id ?? '').trim();
          if (!userId) return;
          jobs.push(
            addDoc(collection(db, USER_NOTIFICATIONS_COLLECTION), {
              user_id: userId,
              title,
              body: body || 'A new post was added to Community Feeds.',
              type: 'community_feed_post',
              source_collection: COMMUNITY_FEEDS_COLLECTION,
              source_id: feedId,
              status_from: '',
              status_to: '',
              is_read: false,
              created_at: serverTimestamp(),
            })
          );
        });
        if (jobs.length) await Promise.allSettled(jobs);
      }
    } catch (e) {
      // Keep post creation successful even if notifications fail.
      console.warn('community feed notifications:', e);
    }
  }

  return feedId;
}

export async function deleteCommunityFeed(feedId) {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  await deleteDoc(doc(db, COMMUNITY_FEEDS_COLLECTION, feedId));
  try {
    await logAdminAction({
      action: 'delete',
      entity: COMMUNITY_FEEDS_COLLECTION,
      entityId: feedId,
      details: 'Deleted community feed post',
    });
  } catch (e) {
    console.warn('logAdminAction(community_feed delete):', e);
  }
}
