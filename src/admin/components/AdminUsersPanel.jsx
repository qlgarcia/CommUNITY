import { useEffect, useState } from 'react';
import {
  listUserProfiles,
  upsertUserProfile,
  deleteUserProfile,
} from '../firestore/usersAdmin';

export default function AdminUsersPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [formUid, setFormUid] = useState('');
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [editingUid, setEditingUid] = useState(null);

  const load = async () => {
    setError('');
    setLoading(true);
    try {
      setRows(await listUserProfiles());
    } catch (e) {
      setError(e?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingUid(null);
    setFormUid('');
    setFormName('');
    setFormPhone('');
    setFormAddress('');
  };

  const openEdit = (u) => {
    setEditingUid(u.uid);
    setFormUid(u.uid);
    setFormName(u.name);
    setFormPhone(u.phone_number);
    setFormAddress(u.address);
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const uid = editingUid || formUid.trim();
    if (!uid) {
      setError(
        'UID is required. Create the user in Firebase Authentication first, then paste their UID.'
      );
      return;
    }
    setSaving(true);
    try {
      await upsertUserProfile(uid, {
        name: formName,
        phone_number: formPhone,
        address: formAddress,
      });
      openCreate();
      await load();
    } catch (err) {
      setError(err?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (uid) => {
    if (
      !window.confirm(
        `Delete Firestore profile for ${uid}? This does not delete the Auth user.`
      )
    ) {
      return;
    }
    setError('');
    try {
      await deleteUserProfile(uid);
      await load();
    } catch (err) {
      setError(err?.message || 'Delete failed');
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-2">User profiles</h2>
        <p className="text-secondary small mb-0">
          Firestore <code>users/{'{uid}'}</code>. Profiles do not create Auth logins — add users in
          Authentication first, then use their UID here.
        </p>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white py-3 border-bottom">
              <h3 className="h6 fw-bold mb-0">
                {editingUid ? 'Edit profile' : 'Create / update profile'}
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={save}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">
                    Firebase Auth UID {!editingUid ? '(required)' : ''}
                  </label>
                  <input
                    className="form-control"
                    value={formUid}
                    onChange={(e) => setFormUid(e.target.value)}
                    disabled={Boolean(editingUid)}
                    placeholder="Paste UID from Console"
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Display name</label>
                  <input
                    className="form-control"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Phone</label>
                  <input
                    className="form-control"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Address</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                  />
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <button type="submit" className="btn btn-dark" disabled={saving}>
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                  {editingUid ? (
                    <button type="button" className="btn btn-outline-secondary" onClick={openCreate}>
                      Cancel
                    </button>
                  ) : null}
                </div>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card shadow-sm border-0">
            <div className="card-header bg-white py-3 border-bottom d-flex align-items-center justify-content-between">
              <span className="fw-semibold">All profiles</span>
              <span className="badge bg-secondary">{loading ? '…' : rows.length}</span>
            </div>
            <div className="card-body p-0">
              {loading ? (
                <p className="text-secondary small p-4 mb-0">
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                  Loading…
                </p>
              ) : rows.length === 0 ? (
                <p className="text-secondary small p-4 mb-0">No user documents yet.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="text-secondary text-uppercase small">UID</th>
                        <th className="text-secondary text-uppercase small">Name</th>
                        <th className="text-secondary text-uppercase small">Phone</th>
                        <th className="text-secondary text-uppercase small">Address</th>
                        <th className="text-secondary text-uppercase small text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((u) => (
                        <tr key={u.uid}>
                          <td className="admin-table-mono">{u.uid.slice(0, 10)}…</td>
                          <td>{u.name || '—'}</td>
                          <td>{u.phone_number || '—'}</td>
                          <td className="admin-table-clip small">{u.address || '—'}</td>
                          <td className="text-end text-nowrap">
                            <button
                              type="button"
                              className="btn btn-link btn-sm py-0"
                              onClick={() => openEdit(u)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-link btn-sm text-danger py-0"
                              onClick={() => remove(u.uid)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
