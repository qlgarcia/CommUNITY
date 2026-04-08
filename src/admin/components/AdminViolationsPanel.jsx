import { useEffect, useState } from 'react';
import {
  listAllViolations,
  updateViolationStatus,
  VIOLATION_STATUSES,
} from '../firestore/violationsAdmin';
import { getAuthInstance } from '../firestore/adminAuth';

export default function AdminViolationsPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pending, setPending] = useState({});

  const load = async () => {
    const auth = getAuthInstance();
    if (!auth?.currentUser) {
      // During sign-out transitions this panel can still render briefly.
      // Avoid flashing a permission error while auth state settles.
      setRows([]);
      setError('');
      setLoading(false);
      return;
    }
    setError('');
    setLoading(true);
    try {
      setRows(await listAllViolations());
    } catch (e) {
      if (e?.code === 'permission-denied' || e?.code === 'auth/insufficient-permission') {
        setRows([]);
        setError('');
      } else {
        setError(e?.message || 'Failed to load violations');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id, status) => {
    setError('');
    setPending((p) => ({ ...p, [id]: true }));
    try {
      await updateViolationStatus(id, status);
      await load();
    } catch (e) {
      setError(e?.message || 'Update failed — check Firestore rules for admin updates');
    } finally {
      setPending((p) => {
        const n = { ...p };
        delete n[id];
        return n;
      });
    }
  };

  const isImageUrl = (val) => {
    if (!val) return false;
    return val.startsWith('http') || val.startsWith('data:image');
  };

  const openFullImage = (url) => {
    const w = window.open();
    if (w) {
      w.document.write(`<img src="${url}" style="max-width:100%;" />`);
      w.document.title = "Evidence Image";
    }
  };

  return (
    <div>
      <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-2">Reported violations</h2>
          <p className="text-secondary small mb-0">
            <strong>Pending</strong> → <strong>Under Review</strong> →{' '}
            <strong>Resolved</strong> or <strong>Dismissed</strong>.
          </p>
        </div>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={load}>
          Refresh
        </button>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      <div className="card shadow-sm border-0">
        <div className="card-body p-0">
          {loading ? (
            <p className="text-secondary small p-4 mb-0">
              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
              Loading…
            </p>
          ) : rows.length === 0 ? (
            <p className="text-secondary small p-4 mb-0">No violation reports.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover table-sm align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="text-secondary text-uppercase small">Status</th>
                    <th className="text-secondary text-uppercase small">Category</th>
                    <th className="text-secondary text-uppercase small">Violation</th>
                    <th className="text-secondary text-uppercase small">Location</th>
                    <th className="text-secondary text-uppercase small">Reporter</th>
                    <th className="text-secondary text-uppercase small">Evidence</th>
                    <th className="text-secondary text-uppercase small">Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td style={{ minWidth: 140 }}>
                        <select
                          className="form-select form-select-sm"
                          value={r.status}
                          disabled={pending[r.id]}
                          onChange={(e) => setStatus(r.id, e.target.value)}
                        >
                          {VIOLATION_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>{r.category}</td>
                      <td className="small">{r.violation}</td>
                      <td className="admin-table-clip small">{r.location || '—'}</td>
                      <td className="admin-table-mono small">{r.user_id?.slice(0, 10)}…</td>
                      <td className="admin-table-clip small">
                        {isImageUrl(r.evidence) ? (
                          <img
                            src={r.evidence}
                            alt="Evidence"
                            className="rounded border"
                            style={{ height: '50px', cursor: 'pointer', objectFit: 'cover' }}
                            onClick={() => openFullImage(r.evidence)}
                          />
                        ) : (
                          r.evidence || '—'
                        )}
                      </td>
                      <td className="small text-nowrap">{r.submittedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
