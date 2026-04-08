import { useEffect, useRef, useState } from 'react';
import {
  listLostFoundItems,
  upsertLostFoundItem,
  deleteLostFoundItem,
  ITEM_RECORD_TYPES,
  PET_RECORD_TYPES,
  LOST_FOUND_STATUSES,
} from '../firestore/lostFoundAdmin';
import { compressImageToDataUrl } from '../../utils/imageCompress';

/** Must match resident Lost & Found filter chips + `__etc__` for custom text. */
const CATEGORY_PRESETS = [
  { value: 'wallet', label: 'wallet' },
  { value: 'purse', label: 'purse' },
  { value: 'bags', label: 'bags' },
  { value: 'electronics', label: 'electronics' },
];
const CATEGORY_ETC_VALUE = '__etc__';

function categoryForFirestore(choice, etcText) {
  return choice === CATEGORY_ETC_VALUE ? etcText.trim() : choice.trim();
}

const VARIANT_CONFIG = {
  items: {
    heading: 'Lost & Found (items)',
    recordOptions: ITEM_RECORD_TYPES,
    defaultRecordType: 'lost_item',
    filterRecordTypes: ITEM_RECORD_TYPES.map((t) => t.value),
    showTypeColumn: true,
  },
  pets: {
    heading: 'Missing pets & adoption',
    recordOptions: PET_RECORD_TYPES,
    defaultRecordType: 'missing_pet',
    filterRecordTypes: PET_RECORD_TYPES.map((t) => t.value),
    showTypeColumn: false,
  },
};

export default function AdminLostFoundPanel({ variant = 'items' }) {
  const cfg = VARIANT_CONFIG[variant] ?? VARIANT_CONFIG.items;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editId, setEditId] = useState(null);
  const [recordType, setRecordType] = useState(cfg.defaultRecordType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  /** '' | wallet | purse | bags | electronics | CATEGORY_ETC_VALUE */
  const [categoryChoice, setCategoryChoice] = useState('');
  const [categoryEtcText, setCategoryEtcText] = useState('');
  const [status, setStatus] = useState('Open');
  /** From file picker (compressed data URL, same as resident profile). */
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  /** Optional https://… — saved first if non-empty (overrides upload). */
  const [imageLink, setImageLink] = useState('');
  const [photoCompressing, setPhotoCompressing] = useState(false);
  const photoFileRef = useRef(null);

  const displayImage = imageLink.trim() || photoDataUrl;

  const applyCategoryFromStored = (stored) => {
    const raw = (stored ?? '').trim();
    if (!raw) {
      setCategoryChoice('');
      setCategoryEtcText('');
      return;
    }
    const lower = raw.toLowerCase();
    const isPreset = CATEGORY_PRESETS.some((p) => p.value === lower);
    if (isPreset) {
      setCategoryChoice(lower);
      setCategoryEtcText('');
    } else {
      setCategoryChoice(CATEGORY_ETC_VALUE);
      setCategoryEtcText(raw);
    }
  };

  const load = async () => {
    setError('');
    setLoading(true);
    try {
      setRows(await listLostFoundItems({ recordTypes: cfg.filterRecordTypes }));
    } catch (e) {
      setError(e?.message || 'Failed to load entries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when switching admin tab / variant
  }, [variant]);

  const openNew = () => {
    setEditId(null);
    setRecordType(cfg.defaultRecordType);
    setTitle('');
    setDescription('');
    setLocation('');
    setCategoryChoice('');
    setCategoryEtcText('');
    setStatus('Open');
    setPhotoDataUrl('');
    setImageLink('');
  };

  const openEdit = (row) => {
    setEditId(row.id);
    const allowed = new Set(cfg.recordOptions.map((t) => t.value));
    setRecordType(allowed.has(row.record_type) ? row.record_type : cfg.defaultRecordType);
    setTitle(row.title);
    setDescription(row.description);
    setLocation(row.location);
    if (variant === 'pets') {
      setCategoryChoice('');
      setCategoryEtcText('');
    } else {
      applyCategoryFromStored(row.category);
    }
    setStatus(row.status);
    const url = row.image_url ?? '';
    if (url.startsWith('data:')) {
      setPhotoDataUrl(url);
      setImageLink('');
    } else {
      setPhotoDataUrl('');
      setImageLink(url);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const allowed = new Set(cfg.recordOptions.map((t) => t.value));
      const safeType = allowed.has(recordType) ? recordType : cfg.defaultRecordType;
      await upsertLostFoundItem(editId, {
        record_type: safeType,
        title,
        description,
        location,
        category: variant === 'pets' ? '' : categoryForFirestore(categoryChoice, categoryEtcText),
        status,
        image_url: imageLink.trim() || photoDataUrl,
      });
      openNew();
      await load();
    } catch (err) {
      setError(err?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    try {
      await deleteLostFoundItem(id);
      if (editId === id) openNew();
      await load();
    } catch (err) {
      setError(err?.message || 'Delete failed');
    }
  };

  const statusHint =
    variant === 'pets'
      ? 'Use “For adoption” when the pet is available for adoption; “Claimed” when reunited.'
      : 'Use “Returned” when an item went back to the owner.';

  const handlePhotoSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setPhotoCompressing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
      setImageLink('');
    } catch (err) {
      setError(err?.message || 'Could not use this image.');
    } finally {
      setPhotoCompressing(false);
    }
  };

  const typeSelect =
    cfg.recordOptions.length === 1 ? (
      <div className="mb-3">
        <label className="form-label small fw-semibold text-secondary">Type</label>
        <input className="form-control" value={cfg.recordOptions[0].label} readOnly disabled />
      </div>
    ) : (
      <div className="mb-3">
        <label className="form-label small fw-semibold text-secondary">Type</label>
        <select
          className="form-select"
          value={recordType}
          onChange={(e) => setRecordType(e.target.value)}
        >
          {cfg.recordOptions.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
    );

  return (
    <div>
      <div className="mb-4">
        <h2 className="h4 fw-bold mb-2">{cfg.heading}</h2>
        {variant === 'pets' ? (
          <p className="text-secondary small mb-0">
            Log missing pets. Use <strong>For adoption</strong> when the animal is available for
            adoption; <strong>Claimed</strong> when reunited.
          </p>
        ) : (
          <p className="text-secondary small mb-0">
            Log lost property and surrendered or found items. Use status{' '}
            <strong>Returned</strong> or <strong>Claimed</strong> when resolved.
          </p>
        )}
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
              <h3 className="h6 fw-bold mb-0">{editId ? 'Edit entry' : 'New entry'}</h3>
            </div>
            <div className="card-body">
              <form onSubmit={save}>
                {typeSelect}
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">
                    Title / short label
                  </label>
                  <input
                    className="form-control"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Description</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">
                    Location / last seen
                  </label>
                  <input
                    className="form-control"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                {variant !== 'pets' ? (
                  <div className="mb-3">
                    <label
                      className="form-label small fw-semibold text-secondary"
                      htmlFor={`lf-category-select-${variant}`}
                    >
                      Category
                    </label>
                    <select
                      id={`lf-category-select-${variant}`}
                      className="form-select"
                      value={categoryChoice}
                      onChange={(e) => {
                        const v = e.target.value;
                        setCategoryChoice(v);
                        if (v !== CATEGORY_ETC_VALUE) setCategoryEtcText('');
                      }}
                    >
                      <option value="">Select category…</option>
                      {CATEGORY_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                      <option value={CATEGORY_ETC_VALUE}>Etc…</option>
                    </select>
                    {categoryChoice === CATEGORY_ETC_VALUE ? (
                      <div className="mt-2">
                        <label
                          className="form-label small fw-semibold text-secondary"
                          htmlFor={`lf-category-etc-${variant}`}
                        >
                          Custom category
                        </label>
                        <input
                          id={`lf-category-etc-${variant}`}
                          className="form-control"
                          value={categoryEtcText}
                          onChange={(e) => setCategoryEtcText(e.target.value)}
                          placeholder="e.g. dog, keys, umbrella"
                          autoComplete="off"
                        />
                      </div>
                    ) : null}
                    <div className="form-text">
                      Presets match resident app filters; use Etc… for anything else.
                    </div>
                  </div>
                ) : null}
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Photo</label>
                  <input
                    ref={photoFileRef}
                    type="file"
                    accept="image/*"
                    className="d-none"
                    tabIndex={-1}
                    aria-hidden="true"
                    onChange={handlePhotoSelected}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm mb-2"
                    disabled={photoCompressing || saving}
                    onClick={() => photoFileRef.current?.click()}
                  >
                    {photoCompressing ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                        Processing…
                      </>
                    ) : displayImage ? (
                      'Replace photo'
                    ) : (
                      'Choose photo'
                    )}
                  </button>
                  {displayImage ? (
                    <div className="mt-1 d-flex flex-column gap-2">
                      <div className="border rounded p-2 bg-light d-inline-block align-self-start">
                        <img
                          src={displayImage}
                          alt=""
                          className="rounded"
                          style={{ maxHeight: 120, maxWidth: '100%', objectFit: 'contain' }}
                        />
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm align-self-start"
                        disabled={photoCompressing || saving}
                        onClick={() => {
                          setPhotoDataUrl('');
                          setImageLink('');
                        }}
                      >
                        Remove photo
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">
                    Image URL (optional)
                  </label>
                  <textarea
                    className="form-control font-monospace small"
                    rows={imageLink.startsWith('data:') ? 4 : 2}
                    autoComplete="off"
                    placeholder="https://… or paste a data URL if needed"
                    value={imageLink}
                    onChange={(e) => {
                      const v = e.target.value;
                      setImageLink(v);
                      if (v.trim()) setPhotoDataUrl('');
                    }}
                  />
                  <div className="form-text">
                    If set, this overrides the photo above. Shown in the resident Lost &amp; Found list.
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-secondary">Status</label>
                  <select
                    className="form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {LOST_FOUND_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="small text-muted mb-3">{statusHint}</p>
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
              <span className="fw-semibold">Entries</span>
              <span className="badge bg-secondary">{loading ? '…' : rows.length}</span>
            </div>
            <div className="card-body p-0">
              {loading ? (
                <p className="text-secondary small p-4 mb-0">
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                  Loading…
                </p>
              ) : rows.length === 0 ? (
                <p className="text-secondary small p-4 mb-0">No entries yet.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="text-secondary text-uppercase small">Photo</th>
                        {cfg.showTypeColumn ? (
                          <th className="text-secondary text-uppercase small">Type</th>
                        ) : null}
                        <th className="text-secondary text-uppercase small">Title</th>
                        <th className="text-secondary text-uppercase small">Status</th>
                        <th className="text-secondary text-uppercase small">Updated</th>
                        <th className="text-secondary text-uppercase small text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id}>
                          <td className="p-2" style={{ width: 48 }}>
                            {r.image_url ? (
                              <img
                                src={r.image_url}
                                alt=""
                                className="rounded border"
                                style={{ width: 40, height: 40, objectFit: 'cover' }}
                              />
                            ) : (
                              <span className="text-secondary small">—</span>
                            )}
                          </td>
                          {cfg.showTypeColumn ? (
                            <td className="small">
                              {cfg.recordOptions.find((x) => x.value === r.record_type)?.label ??
                                r.record_type}
                            </td>
                          ) : null}
                          <td>{r.title}</td>
                          <td>
                            <span
                              className={
                                r.status === 'Open' ? 'badge text-bg-primary' : 'badge text-bg-secondary'
                              }
                            >
                              {r.status}
                            </span>
                          </td>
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
