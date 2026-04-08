import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { getFirebaseDb } from './userProfile';
import { compressImageToDataUrl } from '../utils/imageCompress';


export const REPORT_VIOLATIONS_COLLECTION = 'report_violations';


export async function createReportViolation(userId, fields, options = {}) {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase is not configured.');
  }
  if (!userId) {
    throw new Error('You must be signed in to submit a report.');
  }

  const evidenceFile = options.evidenceFile ?? null;
  let evidence = fields.evidence ?? '';

  if (evidenceFile && evidenceFile instanceof File && evidenceFile.type.startsWith('image/')) {
    try {
      evidence = await compressImageToDataUrl(evidenceFile);
    } catch (err) {
      console.warn('Image compression failed, falling back to filename:', err);
    }
  }

  const colRef = collection(db, REPORT_VIOLATIONS_COLLECTION);
  const docRef = doc(colRef);

  await setDoc(docRef, {
    report_id: docRef.id,
    user_id: userId,
    category: fields.category ?? '',
    violation: fields.violation ?? '',
    evidence: evidence,
    location: fields.location ?? '',
    status: 'Pending',
    created_at: serverTimestamp(),
  });

  return { report_id: docRef.id };
}

function formatCreatedAt(ts) {
  if (!ts) return '—';
  try {
    if (typeof ts.toDate === 'function') {
      return ts.toDate().toLocaleString();
    }
  } catch {
    
  }
  return '—';
}


export async function fetchReportViolationsForUser(userId) {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase is not configured.');
  }
  if (!userId) {
    return [];
  }

  const q = query(
    collection(db, REPORT_VIOLATIONS_COLLECTION),
    where('user_id', '==', userId)
  );
  const snap = await getDocs(q);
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
      categoryLabel: data.category ?? '',
      nature: data.violation ?? '',
      evidenceName: data.evidence ?? '',
      location: data.location ?? '',
      status: data.status ?? 'Pending',
      submittedAt: formatCreatedAt(data.created_at),
    });
  });
  rows.sort((a, b) => b._sort - a._sort);
  return rows.map(({ _sort, ...rest }) => rest);
}
