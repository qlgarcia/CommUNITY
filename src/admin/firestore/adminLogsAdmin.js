import { addDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { getAuthInstance } from './adminAuth';
import { getAdminDb } from './adminFirebase';

export const ADMIN_LOGS_COLLECTION = 'admin_logs';

function formatTs(ts) {
  if (!ts) return '—';
  try {
    if (typeof ts.toDate === 'function') return ts.toDate().toLocaleString();
  } catch {
    /* ignore */
  }
  return '—';
}

export async function logAdminAction({
  action,
  entity,
  entityId = '',
  details = '',
  meta = {},
}) {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  const auth = getAuthInstance();
  const actor = auth?.currentUser ?? null;
  await addDoc(collection(db, ADMIN_LOGS_COLLECTION), {
    actor_uid: actor?.uid ?? '',
    actor_email: actor?.email ?? '',
    action: action ?? 'unknown_action',
    entity: entity ?? 'unknown_entity',
    entity_id: entityId ?? '',
    details: details ?? '',
    meta: meta ?? {},
    created_at: serverTimestamp(),
  });
}

export async function listAdminLogs() {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  const snap = await getDocs(collection(db, ADMIN_LOGS_COLLECTION));
  const rows = [];
  snap.forEach((d) => {
    const data = d.data();
    const seconds =
      data.created_at?.seconds ??
      (data.created_at?.toMillis ? Math.floor(data.created_at.toMillis() / 1000) : 0);
    rows.push({
      _sort: seconds,
      id: d.id,
      actor_uid: data.actor_uid ?? '',
      actor_email: data.actor_email ?? '',
      action: data.action ?? '',
      entity: data.entity ?? '',
      entity_id: data.entity_id ?? '',
      details: data.details ?? '',
      createdAt: formatTs(data.created_at),
    });
  });
  rows.sort((a, b) => b._sort - a._sort);
  return rows.map(({ _sort, ...rest }) => rest);
}
