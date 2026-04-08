import { collection, doc, getDoc, getDocs, updateDoc } from 'firebase/firestore';
import { createUserNotification } from '../../firebase/notifications';
import { logAdminAction } from './adminLogsAdmin';
import { getAdminDb } from './adminFirebase';

export const REPORT_VIOLATIONS_COLLECTION = 'report_violations';

export const VIOLATION_STATUSES = [
  'Pending',
  'Under Review',
  'Resolved',
  'Dismissed',
];

function formatCreatedAt(ts) {
  if (!ts) return '—';
  try {
    if (typeof ts.toDate === 'function') return ts.toDate().toLocaleString();
  } catch {
    /* ignore */
  }
  return '—';
}

export async function listAllViolations() {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  const snap = await getDocs(collection(db, REPORT_VIOLATIONS_COLLECTION));
  const rows = [];
  snap.forEach((d) => {
    const data = d.data();
    const seconds =
      data.created_at?.seconds ??
      (data.created_at?.toMillis
        ? Math.floor(data.created_at.toMillis() / 1000)
        : 0);
    rows.push({
      _sort: seconds,
      id: data.report_id ?? d.id,
      user_id: data.user_id ?? '',
      category: data.category ?? '',
      violation: data.violation ?? '',
      evidence: data.evidence ?? '',
      location: data.location ?? '',
      status: data.status ?? 'Pending',
      submittedAt: formatCreatedAt(data.created_at),
    });
  });
  rows.sort((a, b) => b._sort - a._sort);
  return rows.map(({ _sort, ...rest }) => rest);
}

export async function updateViolationStatus(reportId, status) {
  const db = getAdminDb();
  if (!db) throw new Error('Firebase not configured');
  if (!VIOLATION_STATUSES.includes(status)) {
    throw new Error('Invalid status');
  }
  const ref = doc(db, REPORT_VIOLATIONS_COLLECTION, reportId);
  const snap = await getDoc(ref);
  const before = snap.exists() ? snap.data() : null;
  const oldStatus = before?.status ?? '';
  await updateDoc(doc(db, REPORT_VIOLATIONS_COLLECTION, reportId), { status });
  try {
    await logAdminAction({
      action: 'update_status',
      entity: REPORT_VIOLATIONS_COLLECTION,
      entityId: reportId,
      details: `Violation status: ${oldStatus || 'unknown'} -> ${status}`,
      meta: { status_from: oldStatus || '', status_to: status },
    });
  } catch (e) {
    console.warn('logAdminAction(violation status):', e);
  }
  const userId = before?.user_id ?? '';
  if (userId && oldStatus !== status) {
    try {
      await createUserNotification({
        db,
        userId,
        type: 'violation_status',
        title: 'Violation report status updated',
        body: `Report ${reportId.slice(0, 8)} is now "${status}".`,
        sourceCollection: REPORT_VIOLATIONS_COLLECTION,
        sourceId: reportId,
        statusFrom: oldStatus,
        statusTo: status,
      });
    } catch (e) {
      // Keep admin status update successful even if notification write is blocked.
      console.warn('createUserNotification(violation_status):', e);
    }
  }
}
