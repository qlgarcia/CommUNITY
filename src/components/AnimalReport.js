import React, { useState, useEffect, useCallback, useRef } from 'react';
import './AnimalReport.css';
import './BottomNav.css';
import { AboutUsNavIcon } from './AboutUs';
import { ProfileAddressMapModal } from './ProfileAddressMapModal';
import { getFirestoreRulesConsoleUrl, isFirebaseConfigured } from '../firebase/config';
import {
  createAnimalReport,
  fetchAnimalReportsForUser,
} from '../firebase/animalReports';

const SITUATIONS = [
  'Stray animal',
  'Injured or sick animal',
  'Animal trapped or in danger',
  'Aggressive or unsafe behavior',
  'Other',
];

const ANIMAL_TYPES = [
  'Dog',
  'Cat',
  'Bird',
  'Wildlife / other species',
  'Livestock',
  'Unknown',
];

const STATUS_BADGE_CLASS = {
  Pending: 'bg-warning text-dark',
  'Under Review': 'bg-info text-dark',
  Resolved: 'bg-success',
  Dismissed: 'bg-secondary',
};

const AnimalReport = ({
  firebaseUser,
  onGoHome,
  onGoProfile,
  onGoAbout,
  onGoNotifications,
  notificationCount = 0,
}) => {
  const [situation, setSituation] = useState('');
  const [animalType, setAnimalType] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceName, setEvidenceName] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitRulesHint, setSubmitRulesHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reports, setReports] = useState([]);
  const [loadError, setLoadError] = useState('');

  const fileInputRef = useRef(null);
  const firestoreRulesUrl = getFirestoreRulesConsoleUrl();

  const loadReports = useCallback(async () => {
    const uid = firebaseUser?.uid;
    if (!uid || !isFirebaseConfigured()) {
      setLoadError('');
      setReports([]);
      return;
    }
    setLoadError('');
    try {
      const list = await fetchAnimalReportsForUser(uid);
      setReports(list);
    } catch (e) {
      console.error(e);
      setLoadError('Could not load your reports.');
      setReports([]);
    }
  }, [firebaseUser?.uid]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleEvidenceClick = () => {
    fileInputRef.current?.click();
  };

  const handleEvidenceChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setEvidenceName(file.name);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitRulesHint(false);
    if (!firebaseUser?.uid) {
      setSubmitError('You must be signed in to submit a report.');
      return;
    }
    if (!isFirebaseConfigured()) {
      setSubmitError('Firebase is not configured.');
      return;
    }
    if (!situation || !animalType) {
      setSubmitError('Please select situation and animal type.');
      return;
    }
    setSubmitting(true);
    try {
      const evidenceFile = fileInputRef.current?.files?.[0] ?? null;
      await createAnimalReport(
        firebaseUser.uid,
        {
          situation,
          animal_type: animalType,
          description: description.trim(),
          evidence: evidenceName ?? '',
          location: locationLabel ?? '',
        },
        { evidenceFile }
      );
      setDescription('');
      setEvidenceName('');
      setLocationLabel('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      await loadReports();
    } catch (err) {
      console.error(err);
      if (err?.code === 'permission-denied') {
        setSubmitRulesHint(true);
        setSubmitError(
          'Firestore rejected this save. Your Console rules must match the repo file firestore.rules (includes animal_reports + lost_found_items for residents).'
        );
      } else {
        setSubmitError(
          err?.message ||
            'Could not save your report. Check Firestore rules and try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animalreport-page page-fade-in scrollable-page-container">
      <div className="animalreport-content">
        <h1 className="animalreport-title">Animal Report</h1>
        <p className="animalreport-subtitle">
          Report stray, injured, or at-risk animals so local animal control or
          rescue can respond. Add a clear photo and location when safe to do so.
        </p>

        <div className="animalreport-card">
          <p className="animalreport-section-label">New report</p>
          <form onSubmit={handleSubmit}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="d-none"
              onChange={handleEvidenceChange}
            />

            <label className="form-label small fw-semibold text-dark mb-2">
              Situation
            </label>
            <div className="animalreport-chip-row mb-3">
              {SITUATIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`btn btn-sm animalreport-chip ${
                    situation === s
                      ? 'btn-dark'
                      : 'btn-outline-secondary'
                  }`}
                  onClick={() => setSituation(s)}
                >
                  {s}
                </button>
              ))}
            </div>

            <label
              htmlFor="animalTypeSelect"
              className="form-label small fw-semibold text-dark mb-1"
            >
              Animal type
            </label>
            <select
              id="animalTypeSelect"
              className="form-select rounded-3 mb-3"
              value={animalType}
              onChange={(e) => setAnimalType(e.target.value)}
              required
            >
              <option value="">Select…</option>
              {ANIMAL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <label className="form-label small text-muted mb-1">
              Details (optional)
            </label>
            <textarea
              className="form-control rounded-3 mb-3"
              rows={3}
              placeholder="Size, color, collar, behavior, time seen…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <p className="small text-danger mb-2">
              Note: Use real-time photos when possible to help responders verify
              the report.
            </p>

            <div className="mb-3">
              <label className="form-label small text-muted mb-1">
                Photo (camera)
              </label>
              <button
                type="button"
                className="form-control text-start py-2 rounded-3"
                onClick={handleEvidenceClick}
              >
                {evidenceName || 'Tap to capture a photo'}
              </button>
            </div>

            <div className="mb-3">
              <label className="form-label small text-muted mb-1">
                Location
              </label>
              <button
                type="button"
                className="form-control text-start py-2 rounded-3"
                onClick={() => setShowLocationModal(true)}
              >
                {locationLabel || 'Tap to set location on map'}
              </button>
            </div>

            {submitError ? (
              <div className="alert alert-danger small mb-2 py-2" role="alert">
                <p className="mb-2">{submitError}</p>
                {submitRulesHint ? (
                  <div className="mb-0">
                    <ol className="ps-3 mb-2 small">
                      <li>
                        Open{' '}
                        {firestoreRulesUrl ? (
                          <a href={firestoreRulesUrl} target="_blank" rel="noopener noreferrer">
                            Firestore Rules for this app&apos;s project
                          </a>
                        ) : (
                          'Firebase Console → Firestore → Rules'
                        )}
                        .
                      </li>
                      <li>
                        Replace everything with the full contents of{' '}
                        <code className="user-select-all">firestore.rules</code> in the project root
                        (same text as <code>docs/FIRESTORE_RULES_MERGED.md</code>).
                      </li>
                      <li>
                        Click <strong>Publish</strong>, wait a few seconds, then submit again.
                      </li>
                    </ol>
                    <p className="mb-0 small text-muted">
                      Project in use:{' '}
                      <code>{process.env.REACT_APP_FIREBASE_PROJECT_ID || 'not set'}</code>
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            <button
              type="submit"
              className="btn btn-dark w-100 animalreport-submit"
              disabled={submitting}
            >
              {submitting ? 'SUBMITTING…' : 'SUBMIT REPORT'}
            </button>
          </form>
        </div>

        <div className="animalreport-list-section">
          <p className="animalreport-section-label">Your reports</p>
          {loadError ? (
            <p className="text-danger small">{loadError}</p>
          ) : reports.length === 0 ? (
            <p className="text-muted small mb-0">
              No animal reports yet. Submit one above to track status here.
            </p>
          ) : (
            <ul className="list-unstyled mb-0">
              {reports.map((r) => (
                <li key={r.id} className="card border mb-3 animalreport-status-item">
                  <div className="card-body py-3 px-3">
                    {r.imageUrl ? (
                      <div className="animalreport-report-thumb-wrap mb-3">
                        <img
                          src={r.imageUrl}
                          alt=""
                          className="animalreport-report-thumb rounded border"
                        />
                      </div>
                    ) : null}
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <span className="small fw-semibold text-dark">
                        {r.situation} · {r.animalType}
                      </span>
                      <span
                        className={`badge rounded-pill ${
                          STATUS_BADGE_CLASS[r.status] || 'bg-secondary'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    {r.description ? (
                      <p className="small mb-2 text-dark">{r.description}</p>
                    ) : null}
                    <p className="small text-muted mb-1">
                      <span className="fw-semibold">Location:</span>{' '}
                      {r.location || '—'}
                    </p>
                    {r.evidenceName ? (
                      <p className="small text-muted mb-1">
                        <span className="fw-semibold">Photo:</span>{' '}
                        {r.evidenceName}
                      </p>
                    ) : null}
                    <p className="small text-muted mb-0">
                      <span className="fw-semibold">Submitted:</span>{' '}
                      {r.submittedAt}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ProfileAddressMapModal
        isOpen={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onPickAddress={(address) => {
          setLocationLabel(address);
          setShowLocationModal(false);
        }}
        title="Animal location"
        hint="Place the pin where you saw the animal (or use your current location), then confirm."
        confirmLabel="Use this location"
      />

      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          className="nav-icon-btn nav-icon-active"
          onClick={onGoHome}
          aria-label="Home"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </button>
        <button
          type="button"
          className="nav-icon-btn nav-icon-btn-bell"
          onClick={onGoNotifications}
          aria-label="Notifications"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 17h5l-1.4-1.4a2 2 0 0 1-.6-1.4V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" />
            <path d="M9 17a3 3 0 0 0 6 0" />
          </svg>
          {notificationCount > 0 ? (
            <span className="nav-notification-badge">
              {notificationCount > 99 ? '99+' : notificationCount}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          className="nav-icon-btn"
          onClick={onGoAbout}
          aria-label="About us"
        >
          <AboutUsNavIcon />
        </button>
        <button
          type="button"
          className="nav-icon-btn"
          onClick={onGoProfile}
          aria-label="Profile"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </button>
      </nav>
    </div>
  );
};

export default AnimalReport;
