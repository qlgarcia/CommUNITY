import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { isFirebaseConfigured } from '../firebase/config';
import { getAuthInstance, isAdminUser } from './firestore/adminAuth';
import AdminLoginForm from './components/AdminLoginForm.jsx';
import AdminUsersPanel from './components/AdminUsersPanel.jsx';
import AdminViolationsPanel from './components/AdminViolationsPanel.jsx';
import AdminLostFoundPanel from './components/AdminLostFoundPanel.jsx';
import AdminCommunityFeedsPanel from './components/AdminCommunityFeedsPanel.jsx';
import AdminLogsPanel from './components/AdminLogsPanel.jsx';
import './admin.css';

const TABS = [
  { id: 'users', label: 'Users' },
  { id: 'violations', label: 'Violations' },
  { id: 'lostfound', label: 'Lost & Found (items)' },
  { id: 'pets', label: 'Missing pets & adoption' },
  { id: 'communityfeeds', label: 'Community feeds' },
  { id: 'logs', label: 'Admin logs' },
];

export default function AdminApp() {
  const navigate = useNavigate();
  const [user, setUser] = useState(undefined);
  const [tab, setTab] = useState('users');

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setUser(null);
      return;
    }
    const auth = getAuthInstance();
    if (!auth) {
      setUser(null);
      return;
    }
    return onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUser(null);
        return;
      }
      const ok = await isAdminUser(u.uid);
      if (!ok) {
        // Don’t sign out Firebase here — same Auth is used by the resident app.
        setUser(null);
        return;
      }
      setUser(u);
    });
  }, []);

  /** Leave /admin but keep Firebase session so Animal Report etc. still work. */
  const handleExitAdmin = () => {
    navigate('/');
  };

  /** End session on this device (shared / kiosk). */
  const handleSignOutCompletely = async () => {
    const auth = getAuthInstance();
    if (auth) await signOut(auth);
    setUser(null);
    navigate('/');
  };

  return (
    <div className="admin-root">
      {user === undefined ? (
        <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light">
          <div className="text-center text-secondary">
            <div className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
            Loading…
          </div>
        </div>
      ) : !user ? (
        <AdminLoginForm onSignedIn={setUser} />
      ) : (
        <div className="d-flex flex-column flex-lg-row min-vh-100 admin-app-main">
          <aside className="admin-sidebar bg-dark text-white d-flex flex-column border-end border-secondary">
            <div className="p-3 border-bottom border-secondary border-opacity-25">
              <Link
                to="/"
                className="link-light link-underline-opacity-75 link-underline-opacity-100-hover small d-inline-block mb-2"
              >
                ← Resident app
              </Link>
              <div className="fw-bold fs-5">CommUNITY</div>
              <div className="text-white-50 small text-uppercase tracking-wide">Admin console</div>
            </div>
            <nav className="d-flex flex-row flex-lg-column flex-wrap gap-1 p-2 flex-grow-1" aria-label="Admin sections">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`btn admin-nav-btn text-start rounded-2 py-2 px-3 ${tab === t.id ? 'active' : ''}`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </nav>
            <div className="p-3 border-top border-secondary border-opacity-25">
              <div className="small text-white-50 text-break mb-2">{user.email}</div>
              <p className="small text-white-50 mb-2">
                This account is the only Firebase user on this site URL — resident app uses it too unless
                you use another port or browser for admin.
              </p>
              <button
                type="button"
                className="btn btn-outline-light btn-sm w-100 mb-2"
                onClick={handleExitAdmin}
              >
                Exit admin
              </button>
              <button
                type="button"
                className="btn btn-link btn-sm text-white-50 text-decoration-none p-0 w-100 small"
                onClick={handleSignOutCompletely}
              >
                Sign out completely
              </button>
            </div>
          </aside>
          <main className="flex-grow-1 bg-light overflow-auto" style={{ minHeight: '100vh' }}>
            <div className="container-fluid py-4 px-3 px-lg-4">
              {tab === 'users' ? <AdminUsersPanel /> : null}
              {tab === 'violations' ? <AdminViolationsPanel /> : null}
              {tab === 'lostfound' ? <AdminLostFoundPanel variant="items" /> : null}
              {tab === 'pets' ? <AdminLostFoundPanel variant="pets" /> : null}
              {tab === 'communityfeeds' ? <AdminCommunityFeedsPanel /> : null}
              {tab === 'logs' ? <AdminLogsPanel /> : null}
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
