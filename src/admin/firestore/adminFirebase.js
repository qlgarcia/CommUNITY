import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFirebaseApp } from '../../firebase/config';

const ADMIN_APP_NAME = 'admin-console-app';

export function getAdminFirebaseApp() {
  return getFirebaseApp(ADMIN_APP_NAME);
}

export function getAdminAuth() {
  const app = getAdminFirebaseApp();
  return app ? getAuth(app) : null;
}

export function getAdminDb() {
  const app = getAdminFirebaseApp();
  return app ? getFirestore(app) : null;
}
