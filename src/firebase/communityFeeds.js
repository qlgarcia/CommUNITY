import { collection, getDocs } from 'firebase/firestore';
import { getFirebaseDb } from './userProfile';

export const COMMUNITY_FEEDS_COLLECTION = 'community_feeds';

function formatTs(ts) {
  if (!ts) return '';
  try {
    if (typeof ts.toDate === 'function') return ts.toDate().toLocaleDateString();
  } catch {
   
  }
  return '';
}

export async function fetchCommunityFeeds() {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured.');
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
      title: (data.title ?? '').trim(),
      body: (data.body ?? '').trim(),
      image_url: typeof data.image_url === 'string' ? data.image_url.trim() : '',
      dateLabel: formatTs(data.created_at),
    });
  });
  rows.sort((a, b) => b._sort - a._sort);
  return rows.map(({ _sort, ...rest }) => rest);
}
