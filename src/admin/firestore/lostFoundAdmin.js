import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { createUserNotification } from '../../firebase/notifications';
import { logAdminAction } from './adminLogsAdmin';
import { getAdminDb } from './adminFirebase';

export const LOST_FOUND_COLLECTION = 'lost_found_items';

/** Lost / surrendered items (admin “Lost & Found” tab) */
export const ITEM_RECORD_TYPES = [
  { value: 'lost_item', label: 'Lost item' },
  { value: 'found_item', label: 'Surrendered / found item' },
];

/** Missing pets & adoption workflow (admin “Missing pets” tab) */
export const PET_RECORD_TYPES = [{ value: 'missing_pet', label: 'Missing pet' }];

/** All types (e.g. legacy docs, exports) */
export const RECORD_TYPES = [...ITEM_RECORD_TYPES, ...PET_RECORD_TYPES];

export const LOST_FOUND_STATUSES = [
  'Open',
  'Claimed',
  'Returned',
  'For adoption',
];

function formatTs(ts) {
  if (!ts) return '—';
  try {
    if (typeof ts.toDate === 'function') return ts.toDate().toLocaleString();
  } catch {
    /* ignore */
  }
  return '—';
}

/**
 * @param {{ recordTypes?: string[] }} [options]
 * When `recordTypes` is set, only rows whose `record_type` is in the list are returned.
 */
export async function listLostFoundItems(options = {}) {
  const { recordTypes } = options;
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  const snap = await getDocs(collection(db, LOST_FOUND_COLLECTION));
  const rows = [];
  snap.forEach((d) => {
    const data = d.data();
    const seconds =
      data.created_at?.seconds ??
      (data.created_at?.toMillis
        ? Math.floor(data.created_at.toMillis() / 1000)
        : 0);
    const record_type = data.record_type ?? 'lost_item';
    rows.push({
      _sort: seconds,
      id: data.item_id ?? d.id,
      user_id: data.user_id ?? '',
      record_type,
      title: data.title ?? '',
      description: data.description ?? '',
      location: data.location ?? '',
      category: data.category ?? '',
      status: data.status ?? 'Open',
      source: data.source ?? '',
      image_url: typeof data.image_url === 'string' ? data.image_url.trim() : '',
      createdAt: formatTs(data.created_at),
      updatedAt: formatTs(data.updated_at),
    });
  });
  rows.sort((a, b) => b._sort - a._sort);
  let out = rows.map(({ _sort, ...rest }) => rest);
  if (recordTypes?.length) {
    const allow = new Set(recordTypes);
    out = out.filter((r) => allow.has(r.record_type));
  }
  return out;
}

export async function upsertLostFoundItem(existingId, fields) {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  const col = collection(db, LOST_FOUND_COLLECTION);
  const docRef = existingId ? doc(db, LOST_FOUND_COLLECTION, existingId) : doc(col);
  const itemId = existingId || docRef.id;
  const isCreate = !existingId;
  const beforeSnap = existingId ? await getDoc(docRef) : null;
  const before = beforeSnap?.exists() ? beforeSnap.data() : null;
  const oldStatus = before?.status ?? '';
  const oldSource = before?.source ?? '';
  const oldRecordType = before?.record_type ?? '';
  const oldUserId = before?.user_id ?? '';
  await setDoc(
    docRef,
    {
      item_id: itemId,
      record_type: fields.record_type ?? 'lost_item',
      title: fields.title ?? '',
      description: fields.description ?? '',
      location: fields.location ?? '',
      category: fields.category ?? '',
      status: fields.status ?? 'Open',
      image_url: typeof fields.image_url === 'string' ? fields.image_url.trim() : '',
      updated_at: serverTimestamp(),
      ...(existingId ? {} : { created_at: serverTimestamp() }),
    },
    { merge: true }
  );
  try {
    await logAdminAction({
      action: isCreate ? 'create' : 'update',
      entity: LOST_FOUND_COLLECTION,
      entityId: itemId,
      details: isCreate ? 'Created lost/found entry' : 'Updated lost/found entry',
      meta: {
        record_type: fields.record_type ?? oldRecordType ?? '',
        status_from: oldStatus || '',
        status_to: fields.status ?? oldStatus ?? 'Open',
      },
    });
  } catch (e) {
    console.warn('logAdminAction(lost_found upsert):', e);
  }
  const newStatus = fields.status ?? oldStatus ?? 'Open';
  const effectiveSource = oldSource;
  const effectiveRecordType = fields.record_type ?? oldRecordType;
  if (
    existingId &&
    oldUserId &&
    oldStatus !== newStatus &&
    (effectiveRecordType === 'missing_pet' || effectiveSource === 'animal_report')
  ) {
    try {
      await createUserNotification({
        db,
        userId: oldUserId,
        type: 'animal_report_status',
        title: 'Animal report status updated',
        body: `Your report ${itemId.slice(0, 8)} is now "${newStatus}".`,
        sourceCollection: LOST_FOUND_COLLECTION,
        sourceId: itemId,
        statusFrom: oldStatus,
        statusTo: newStatus,
      });
    } catch (e) {
      // Keep admin status update successful even if notification write is blocked.
      console.warn('createUserNotification(animal_report_status):', e);
    }
  }
  return itemId;
}

export async function deleteLostFoundItem(itemId) {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  await deleteDoc(doc(db, LOST_FOUND_COLLECTION, itemId));
  try {
    await logAdminAction({
      action: 'delete',
      entity: LOST_FOUND_COLLECTION,
      entityId: itemId,
      details: 'Deleted lost/found entry',
    });
  } catch (e) {
    console.warn('logAdminAction(lost_found delete):', e);
  }
}
