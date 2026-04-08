import {
  collection,
  doc,
  getDocs,
  query,
  where,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseDb } from './userProfile';
import { LOST_FOUND_COLLECTION } from './lostFoundItems';
import { compressImageToDataUrl } from '../utils/imageCompress';

export const ANIMAL_REPORTS_COLLECTION = 'animal_reports';


export async function createAnimalReport(userId, fields, options = {}) {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase is not configured.');
  }
  if (!userId) {
    throw new Error('You must be signed in to submit a report.');
  }

  const evidenceFile = options.evidenceFile ?? null;
  let imageUrl = '';
  if (evidenceFile && evidenceFile instanceof File && evidenceFile.type.startsWith('image/')) {
    imageUrl = await compressImageToDataUrl(evidenceFile);
  }

  const id = doc(collection(db, ANIMAL_REPORTS_COLLECTION)).id;
  const reportRef = doc(db, ANIMAL_REPORTS_COLLECTION, id);
  const listingRef = doc(db, LOST_FOUND_COLLECTION, id);

  const title = `${fields.animal_type ?? 'Animal'} · ${fields.situation ?? 'Report'}`.slice(0, 200);

  const batch = writeBatch(db);

  batch.set(reportRef, {
    report_id: id,
    user_id: userId,
    situation: fields.situation ?? '',
    animal_type: fields.animal_type ?? '',
    description: fields.description ?? '',
    evidence: fields.evidence ?? '',
    location: fields.location ?? '',
    status: 'Pending',
    image_url: imageUrl,
    listing_id: id,
    created_at: serverTimestamp(),
  });

  batch.set(listingRef, {
    item_id: id,
    user_id: userId,
    record_type: 'missing_pet',
    title,
    description: fields.description ?? '',
    location: fields.location ?? '',
    category: '',
    status: 'Open',
    image_url: imageUrl,
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
    source: 'animal_report',
  });

  await batch.commit();

  return { report_id: id, listing_id: id };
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


export async function fetchAnimalReportsForUser(userId) {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firebase is not configured.');
  }
  if (!userId) {
    return [];
  }

  const q = query(
    collection(db, ANIMAL_REPORTS_COLLECTION),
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
      situation: data.situation ?? '',
      animalType: data.animal_type ?? '',
      description: data.description ?? '',
      evidenceName: data.evidence ?? '',
      imageUrl: typeof data.image_url === 'string' ? data.image_url : '',
      location: data.location ?? '',
      status: data.status ?? 'Pending',
      submittedAt: formatCreatedAt(data.created_at),
    });
  });
  rows.sort((a, b) => b._sort - a._sort);
  return rows.map(({ _sort, ...rest }) => rest);
}
