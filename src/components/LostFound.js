import React, { useEffect, useMemo, useState } from 'react';
import './LostFound.css';
import './BottomNav.css';
import { AboutUsNavIcon } from './AboutUs';
import { isFirebaseConfigured } from '../firebase/config';
import {
  fetchLostFoundItems,
  filterItemsForLostFoundMode,
} from '../firebase/lostFoundItems';

export function PawIcon() {
  return (
    <svg
      className="lostfound-placeholder-icon"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <ellipse cx="12" cy="16.5" rx="4.2" ry="3.2" />
      <circle cx="7.5" cy="9.5" r="2.2" />
      <circle cx="12" cy="7.5" r="2.2" />
      <circle cx="16.5" cy="9.5" r="2.2" />
      <circle cx="9" cy="13" r="1.6" />
      <circle cx="15" cy="13" r="1.6" />
    </svg>
  );
}

export function LostFoundThumb({ src, isPet }) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [src]);

  if (src && !broken) {
    return (
      <img
        className="lostfound-thumb"
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <div
      className={`lostfound-image-placeholder ${isPet ? 'lostfound-image-placeholder--pet' : ''}`}
      aria-hidden
    >
      {isPet ? <PawIcon /> : null}
    </div>
  );
}

function recordTypeLabel(recordType) {
  switch (recordType) {
    case 'lost_item':
      return 'Lost item';
    case 'found_item':
      return 'Found / surrendered';
    case 'missing_pet':
      return 'Pet';
    default:
      return recordType;
  }
}


const CATEGORY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'wallet', label: 'Wallet' },
  { id: 'purse', label: 'Purse' },
  { id: 'bags', label: 'Bags' },
  { id: 'electronics', label: 'Electronics' },
];

const TABS = [
  { id: 'lost', label: 'Lost items' },
  { id: 'found', label: 'Found items' },
];

const LostFound = ({
  onGoHome,
  onGoProfile,
  onGoAbout,
  onGoNotifications,
  notificationCount = 0,
}) => {
  const [mode, setMode] = useState('lost');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setLoading(false);
      setAllItems([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const rows = await fetchLostFoundItems();
        if (!cancelled) setAllItems(rows);
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Could not load listings.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const modeItems = useMemo(() => filterItemsForLostFoundMode(allItems, mode), [allItems, mode]);

  const searchLc = search.trim().toLowerCase();

  const visibleItems = useMemo(() => {
    let list = modeItems;
    if (category !== 'all') {
      list = list.filter(
        (i) => (i.category || '').trim().toLowerCase() === category
      );
    }
    if (searchLc) {
      list = list.filter((i) => {
        const hay = [i.title, i.description, i.location, i.category].join(' ').toLowerCase();
        return hay.includes(searchLc);
      });
    }
    return list;
  }, [modeItems, category, searchLc]);

  return (
    <div className={`lostfound-page ${mode}-mode scrollable-page-container`}>
      <div className="lostfound-content container">
        <h2 className="lostfound-title">Lost &amp; Found</h2>
        <p className="lostfound-subtitle text-secondary small mb-3">
          Listings posted by staff. <strong>Lost</strong> shows missing items;{' '}
          <strong>Found</strong> shows surrendered items. Missing pets and adoption are on{' '}
          <strong>Missing pets &amp; Adoption</strong> from the home screen.
        </p>

        <div className="pets-adoption-tabs">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`pets-adoption-tab ${mode === id ? 'pets-adoption-tab--active' : ''}`}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="lostfound-search input-group">
          <input
            type="search"
            className="form-control lostfound-search-input"
            placeholder="Search title, description, location, category"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoComplete="off"
          />
        </div>

        <div className="lostfound-categories">
          {CATEGORY_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`btn btn-sm lostfound-chip ${
                category === id ? 'lostfound-chip-active' : 'btn-outline-secondary'
              }`}
              onClick={() => setCategory(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {!isFirebaseConfigured() ? (
          <div className="alert alert-warning small" role="status">
            Firebase is not configured. Add <code>REACT_APP_FIREBASE_*</code> to show live listings.
          </div>
        ) : null}

        {error ? (
          <div className="alert alert-danger small" role="alert">
            {error}
          </div>
        ) : null}

        <div className="card lostfound-card">
          <div className="card-body p-3">
            {loading ? (
              <p className="text-secondary small mb-0 py-4 text-center">
                <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                Loading listings…
              </p>
            ) : visibleItems.length === 0 ? (
              <p className="text-secondary small mb-0 py-4 text-center">
                No entries in this view yet. Check back later or try the other tab.
              </p>
            ) : (
              <div className="lostfound-grid row gy-3">
                {visibleItems.map((item) => (
                  <div key={item.id} className="col-12">
                    <article className="lostfound-item">
                      <div className="lostfound-item-media">
                        <LostFoundThumb src={item.image_url} isPet={item.record_type === 'missing_pet'} />
                      </div>
                      <div className="lostfound-meta">
                        <div className="lostfound-meta-row d-flex flex-wrap align-items-center gap-2 mb-1">
                          <span className="lostfound-kind badge rounded-pill text-bg-light border">
                            {recordTypeLabel(item.record_type)}
                          </span>
                          {item.status ? (
                            <span
                              className={`lostfound-status badge rounded-pill ${
                                item.status === 'Open' || item.status === 'For adoption'
                                  ? 'text-bg-primary'
                                  : 'text-bg-secondary'
                              }`}
                            >
                              {item.status}
                            </span>
                          ) : null}
                        </div>
                        <div className="lostfound-meta-title fw-semibold text-dark">{item.title || 'Untitled'}</div>
                        {item.dateLabel ? (
                          <div className="lostfound-meta-label">
                            <span className="text-muted">Listed:</span> {item.dateLabel}
                          </div>
                        ) : null}
                        {item.location ? (
                          <div className="lostfound-meta-label">
                            <span className="text-muted">Location:</span> {item.location}
                          </div>
                        ) : null}
                        {item.category ? (
                          <div className="lostfound-meta-label">
                            <span className="text-muted">Category:</span> {item.category}
                          </div>
                        ) : null}
                        {item.description ? (
                          <p className="lostfound-description small text-secondary mb-0 mt-1">{item.description}</p>
                        ) : null}
                      </div>
                    </article>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

      <nav className="bottom-nav">
        <button type="button" className="nav-icon-btn nav-icon-active" onClick={onGoHome}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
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
        <button type="button" className="nav-icon-btn" onClick={onGoAbout} aria-label="About us">
          <AboutUsNavIcon />
        </button>
        <button type="button" className="nav-icon-btn" onClick={onGoProfile}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </button>
      </nav>
    </div>
  );
};

export default LostFound;
