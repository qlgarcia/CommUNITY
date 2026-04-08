import React, { useEffect, useState } from 'react';
import './CommunityFeed.css';
import './BottomNav.css';
import { AboutUsNavIcon } from './AboutUs';
import trafficAdvisory from '../assets/trafficAdvisory.jpg';
import { isFirebaseConfigured } from '../firebase/config';
import { fetchCommunityFeeds } from '../firebase/communityFeeds';

const CommunityFeed = ({
  onGoHome,
  onGoProfile,
  onGoAbout,
  onGoNotifications,
  notificationCount = 0,
}) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setLoading(false);
      setItems([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const rows = await fetchCommunityFeeds();
        if (!cancelled) setItems(rows);
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Could not load community feeds.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="communityfeed-page page-fade-in scrollable-page-container">
      <div className="communityfeed-content">
        <h2 className="communityfeed-title">Community Feed</h2>

        {!isFirebaseConfigured() ? (
          <div className="alert alert-warning small" role="status">
            Firebase is not configured. Add <code>REACT_APP_FIREBASE_*</code> to load community feeds.
          </div>
        ) : null}

        {error ? (
          <div className="alert alert-danger small" role="alert">
            {error}
          </div>
        ) : null}

        {loading ? (
          <p className="text-secondary small py-3 mb-0">
            <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
            Loading…
          </p>
        ) : items.length === 0 ? (
          <p className="text-secondary small py-3 mb-0">No community feeds yet.</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            {items.map((item) => (
              <div key={item.id} className="communityfeed-card">
                <img
                  src={item.image_url || trafficAdvisory}
                  alt={item.title || 'Community feed image'}
                  className="communityfeed-image"
                />
                <div className="communityfeed-body">
                  <h3 className="communityfeed-heading">{item.title || 'Untitled'}</h3>
                  {item.dateLabel ? (
                    <p className="communityfeed-text text-muted small mb-2">Posted: {item.dateLabel}</p>
                  ) : null}
                  <p className="communityfeed-text">{item.body || 'No content.'}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <nav className="bottom-nav">
        <button
          type="button"
          className="nav-icon-btn nav-icon-active"
          onClick={onGoHome}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        </button>
      </nav>

    </div>
  );
};

export default CommunityFeed;