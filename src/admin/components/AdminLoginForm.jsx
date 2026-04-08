import { useState } from 'react';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { isFirebaseConfigured } from '../../firebase/config';
import { getAuthInstance, isAdminUser } from '../firestore/adminAuth';

export default function AdminLoginForm({ onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isFirebaseConfigured()) {
      setError('Set REACT_APP_FIREBASE_* in project .env.local');
      return;
    }
    const auth = getAuthInstance();
    if (!auth) {
      setError('Firebase not initialized');
      return;
    }
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const ok = await isAdminUser(cred.user.uid);
      if (!ok) {
        await signOut(auth);
        setError(
          'Not an admin: add users/{yourUid}.isAdmin = true or admins/{yourUid} in Firestore.'
        );
        return;
      }
      onSignedIn(cred.user);
    } catch (err) {
      setError(err?.message || 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="card shadow-lg" style={{ maxWidth: 420, width: '100%' }}>
        <div className="card-body p-4 p-md-5">
          <h1 className="h3 fw-bold mb-2">CommUNITY Admin</h1>
          <p className="text-secondary small mb-3">
            Staff console. Sign in with an account marked admin in Firestore.
          </p>
          <div className="alert alert-warning small py-2 mb-4" role="note">
            <strong>Same browser login as the resident app.</strong> Signing in here replaces the resident
            session on this site (e.g. <code>localhost:3000</code>). To keep a separate resident account
            open, use <strong>another port</strong> (<code>npm run start:admin</code> →{' '}
            <code>localhost:3001/admin</code>), <strong>Incognito</strong>, or another browser. See{' '}
            <code>docs/ADMIN_AND_RESIDENT_AUTH.md</code>.
          </div>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="admin-email" className="form-label small fw-semibold text-secondary">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                className="form-control form-control-lg"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="admin-password" className="form-label small fw-semibold text-secondary">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                className="form-control form-control-lg"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {error ? (
              <div className="alert alert-danger small py-2 mb-3" role="alert">
                {error}
              </div>
            ) : null}
            <button type="submit" className="btn btn-dark w-100 py-2 btn-lg" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
