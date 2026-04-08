import { collection, getDocs } from 'firebase/firestore';
import { getFirebaseDb } from './userProfile';

export const LOST_FOUND_COLLECTION = 'lost_found_items';

function formatTs(ts) {
  if (!ts) return '';
  try {
    if (typeof ts.toDate === 'function') return ts.toDate().toLocaleDateString();
  } catch {
    
  }
  return '';
}


export async function fetchLostFoundItems() {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured.');
  const snap = await getDocs(collection(db, LOST_FOUND_COLLECTION));
  const rows = [];
  snap.forEach((d) => {
    const data = d.data();
    const seconds =
      data.created_at?.seconds ??
      (data.created_at?.toMillis ? Math.floor(data.created_at.toMillis() / 1000) : 0);
    const record_type = data.record_type ?? 'lost_item';
    const imageRaw = typeof data.image_url === 'string' ? data.image_url.trim() : '';
    rows.push({
      _sort: seconds,
      id: data.item_id ?? d.id,
      record_type,
      title: (data.title ?? '').trim(),
      description: (data.description ?? '').trim(),
      location: (data.location ?? '').trim(),
      category: (data.category ?? '').trim(),
      status: data.status ?? 'Open',
      image_url: imageRaw,
      dateLabel: formatTs(data.created_at),
    });
  });
  rows.sort((a, b) => b._sort - a._sort);
  return rows.map(({ _sort, ...rest }) => rest);
}


export function filterItemsForLostFoundMode(items, mode) {
  if (mode === 'lost') {
    return items.filter((i) => i.record_type === 'lost_item');
  }
  return items.filter((i) => i.record_type === 'found_item');
}


export function filterMissingPetsItems(items) {
  return items.filter(
    (i) =>
      i.record_type === 'missing_pet' &&
      i.status !== 'For adoption' &&
      i.status !== 'Returned'
  );
}


export function filterAdoptionPetsItems(items) {
  return items.filter(
    (i) => i.record_type === 'missing_pet' && i.status === 'For adoption'
  );
}
