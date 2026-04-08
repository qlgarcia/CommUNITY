import { useEffect, useState } from 'react';
import { listAdminLogs } from '../firestore/adminLogsAdmin';

export default function AdminLogsPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    setLoading(true);
    try {
      setRows(await listAdminLogs());
    } catch (e) {
      setError(e?.message || 'Failed to load admin logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-2">Admin logs</h2>
          <p className="text-secondary small mb-0">
            Audit trail of admin actions (create, update, delete, status changes).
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
        <div className="card-header bg-white py-3 border-bottom d-flex align-items-center justify-content-between">
          <span className="fw-semibold">Recent activity</span>
          <span className="badge bg-secondary">{loading ? '…' : rows.length}</span>
        </div>
        <div className="card-body p-0">
          {loading ? (
            <p className="text-secondary small p-4 mb-0">
              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
              Loading…
            </p>
          ) : rows.length === 0 ? (
            <p className="text-secondary small p-4 mb-0">No admin logs yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover table-sm align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="text-secondary text-uppercase small">When</th>
                    <th className="text-secondary text-uppercase small">Admin</th>
                    <th className="text-secondary text-uppercase small">Action</th>
                    <th className="text-secondary text-uppercase small">Collection</th>
                    <th className="text-secondary text-uppercase small">Target</th>
                    <th className="text-secondary text-uppercase small">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="small text-nowrap">{r.createdAt}</td>
                      <td className="small">{r.actor_email || r.actor_uid || '—'}</td>
                      <td className="small">{r.action || '—'}</td>
                      <td className="small">{r.entity || '—'}</td>
                      <td className="admin-table-mono small">{r.entity_id?.slice(0, 12) || '—'}</td>
                      <td className="small">{r.details || '—'}</td>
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
