import { useEffect, useState } from 'react';
import {
  deleteCommunityFeed,
  listCommunityFeeds,
  upsertCommunityFeed,
} from '../firestore/communityFeedsAdmin';

export default function AdminCommunityFeedsPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [editId, setEditId] = useState(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const load = async () => {
    setError('');
    setLoading(true);
    try {
      setRows(await listCommunityFeeds());
    } catch (e) {
      setError(e?.message || 'Failed to load community feeds.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditId(null);
    setTitle('');
    setBody('');
    setImageUrl('');
  };

  const openEdit = (row) => {
    setEditId(row.id);
    setTitle(row.title ?? '');
    setBody(row.body ?? '');
    setImageUrl(row.image_url ?? '');
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await upsertCommunityFeed(editId, { title, body, image_url: imageUrl });
      openNew();
      await load();
    } catch (e) {
      setError(e?.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this community feed post?')) return;
    try {
      await deleteCommunityFeed(id);
      if (id === editId) openNew();
      await load();
    } catch (e) {
      setError(e?.message || 'Delete failed.');
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-2">Community feeds</h2>
        <p className="text-secondary small mb-0">
          Create and manage news posts shown on the resident dashboard and community feed page.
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
              <h3 className="h6 fw-bold mb-0">{editId ? 'Edit post' : 'New post'}</h3>
            </div>
            <div className="card-body">
              <form onSubmit={save}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Title</label>
                  <input
                    className="form-control"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Content</label>
                  <textarea
                    className="form-control"
                    rows={5}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">
                    Image URL (optional)
                  </label>
                  <textarea
                    className="form-control font-monospace small"
                    rows={2}
                    placeholder="https://..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <button type="submit" className="btn btn-dark" disabled={saving}>
                    {saving ? 'Saving…' : editId ? 'Update' : 'Create'}
                  </button>
                  {editId ? (
                    <button type="button" className="btn btn-outline-secondary" onClick={openNew}>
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
              <span className="fw-semibold">Posts</span>
              <span className="badge bg-secondary">{loading ? '…' : rows.length}</span>
            </div>
            <div className="card-body p-0">
              {loading ? (
                <p className="text-secondary small p-4 mb-0">
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                  Loading…
                </p>
              ) : rows.length === 0 ? (
                <p className="text-secondary small p-4 mb-0">No posts yet.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="text-secondary text-uppercase small">Title</th>
                        <th className="text-secondary text-uppercase small">Updated</th>
                        <th className="text-secondary text-uppercase small text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id}>
                          <td>{r.title || 'Untitled'}</td>
                          <td className="small text-nowrap">{r.updatedAt}</td>
                          <td className="text-end text-nowrap">
                            <button
                              type="button"
                              className="btn btn-link btn-sm py-0"
                              onClick={() => openEdit(r)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-link btn-sm text-danger py-0"
                              onClick={() => remove(r.id)}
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
