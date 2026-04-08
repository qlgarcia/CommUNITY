import React, { useMemo, useState, useEffect } from 'react';
import './Dashboard.css';
import './BottomNav.css';
import { AboutUsNavIcon } from './AboutUs';
import trafficAdvisory from '../assets/trafficAdvisory.jpg';
import { isFirebaseConfigured } from '../firebase/config';
import { fetchUserProfile } from '../firebase/userProfile';
import { fetchCommunityFeeds } from '../firebase/communityFeeds';


function greetingFromAuth(user) {
  if (!user) return 'User';
  const dn = user.displayName?.trim();
  if (dn) return dn;
  const email = user.email?.trim();
  if (email?.includes('@')) return email.split('@')[0];
  const phone = user.phoneNumber?.trim();
  if (phone) return phone;
  return 'User';
}


function greetingFromProfile(user, profileName) {
  const saved = profileName?.trim();
  if (saved) return saved;
  return greetingFromAuth(user);
}

const Dashboard = ({
  firebaseUser,
  onGoProfile,
  onGoHome,
  onGoLostFound,
  onGoMissingPetsAdoption,
  onGoCommunityFeed,
  onGoAbout,
  onGoAnimalReport,
  onGoReportViolation,
  onGoNotifications,
  notificationCount = 0,
}) => {
  const [greetingName, setGreetingName] = useState(() =>
    greetingFromAuth(firebaseUser)
  );
  const [feedRows, setFeedRows] = useState([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [newsIndex, setNewsIndex] = useState(0);

  const latestFeeds = useMemo(() => feedRows.slice(0, 3), [feedRows]);
  const activeNews = useMemo(() => latestFeeds[newsIndex] ?? null, [latestFeeds, newsIndex]);

  useEffect(() => {
    setGreetingName(greetingFromAuth(firebaseUser));
    const uid = firebaseUser?.uid;
    if (!uid || !isFirebaseConfigured()) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchUserProfile(uid);
        if (cancelled) return;
        setGreetingName(greetingFromProfile(firebaseUser, data?.name));
      } catch {
        if (!cancelled) setGreetingName(greetingFromAuth(firebaseUser));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [firebaseUser]);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setFeedLoading(false);
      setFeedRows([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setFeedLoading(true);
      try {
        const rows = await fetchCommunityFeeds();
        if (!cancelled) setFeedRows(rows);
      } catch {
        if (!cancelled) setFeedRows([]);
      } finally {
        if (!cancelled) setFeedLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (newsIndex >= latestFeeds.length) setNewsIndex(0);
  }, [latestFeeds.length, newsIndex]);

  useEffect(() => {
    if (latestFeeds.length <= 1) return undefined;
    const timer = setInterval(() => {
      setNewsIndex((prev) => (prev + 1) % latestFeeds.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [latestFeeds.length]);

  const goPrevNews = () => {
    if (!latestFeeds.length) return;
    setNewsIndex((prev) => (prev - 1 + latestFeeds.length) % latestFeeds.length);
  };

  const goNextNews = () => {
    if (!latestFeeds.length) return;
    setNewsIndex((prev) => (prev + 1) % latestFeeds.length);
  };

  return (
    <div className="dashboard scrollable-page-container">
      <div className="dashboard-content">
        <div className="card greeting-card">
          <h2 className="greeting-title">Hello, {greetingName}!</h2>
          <p className="greeting-subtitle">What's happening in QC today?</p>
        </div>

        <div className="card helplines-card" aria-labelledby="helplines-heading">
          <h3 id="helplines-heading" className="helplines-title">
            QC helplines
          </h3>
          <p className="helplines-hint">Tap a number to call (on your phone).</p>
          <ul className="helplines-list list-unstyled mb-0">
            <li className="helplines-row">
              <span className="helplines-label">QC Helpline</span>
              <a className="helplines-tel" href="tel:122">
                122
              </a>
            </li>
            <li className="helplines-row">
              <span className="helplines-label">QCDRRMO</span>
              <span className="helplines-nums">
                <a className="helplines-tel" href="tel:0289275914">
                  8927-5914
                </a>
                <span className="helplines-sep">;</span>
                <a className="helplines-tel" href="tel:0289284396">
                  8928-4396
                </a>
              </span>
            </li>
            <li className="helplines-row helplines-row-multiline">
              <span className="helplines-label">Others</span>
              <div className="helplines-nums helplines-nums-stack">
                <a className="helplines-tel" href="tel:+639190670096">
                  0919-0670096
                </a>
                <span className="helplines-sep">;</span>
                <a className="helplines-tel" href="tel:+639190670715">
                  0919-0670715
                </a>
                <span className="helplines-sep">;</span>
                <a className="helplines-tel" href="tel:+639190670236">
                  0919-0670236
                </a>
                <span className="helplines-sep">;</span>
                <span className="helplines-landline">
                  <a className="helplines-tel" href="tel:0289884242">
                    8988-4242
                  </a>
                  <span className="helplines-ext"> loc. 8416 / 8407</span>
                </span>
              </div>
            </li>
          </ul>
        </div>

        <div className="action-section">
          <h3 className="section-title">Select an action to take.</h3>
          <div className="card action-card">
            <div className="row g-3">
              <div className="col-6">
                <button
                  type="button"
                  className="btn btn-action w-100"
                  onClick={onGoCommunityFeed}
                >
                  Community Feeds
                </button>
              </div>
              <div className="col-6">
                <button
                  type="button"
                  className="btn btn-action w-100"
                  onClick={onGoReportViolation}
                >
                  Report Violation
                </button>
              </div>
              <div className="col-6">
                <button
                  className="btn btn-action w-100"
                  type="button"
                  onClick={onGoLostFound}
                >
                  Lost &amp; Found
                </button>
              </div>
              <div className="col-6">
                <button
                  type="button"
                  className="btn btn-action w-100"
                  onClick={onGoMissingPetsAdoption}
                >
                  Missing pets &amp; adoption
                </button>
              </div>
              <div className="col-12">
                <button
                  type="button"
                  className="btn btn-action w-100"
                  onClick={onGoAnimalReport}
                >
                  Animal Report
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="news-section">
          <h3 className="section-title">Latest news!</h3>
          <div className="card news-card">
            {feedLoading ? (
              <p className="news-text mb-0">Loading latest news...</p>
            ) : !activeNews ? (
              <p className="news-text mb-0">No latest news yet.</p>
            ) : (
              <>
                <div className="row g-3">
                  <div className="col-4">
                    <img
                      src={activeNews.image_url || trafficAdvisory}
                      alt={activeNews.title || 'Traffic Advisory'}
                      className="news-image"
                    />
                  </div>
                  <div className="col-8">
                    <h4 className="news-title">{activeNews.title || 'Untitled'}</h4>
                    <p className="news-text">
                      {activeNews.body || 'Admins can post updates from Admin > Community feeds.'}
                    </p>
                  </div>
                </div>
                {latestFeeds.length > 1 ? (
                  <div className="news-carousel-controls">
                    <button
                      type="button"
                      className="news-carousel-btn"
                      onClick={goPrevNews}
                      aria-label="Previous news"
                    >
                      Prev
                    </button>
                    <div className="news-carousel-dots" aria-label="News slide position">
                      {latestFeeds.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`news-carousel-dot ${idx === newsIndex ? 'active' : ''}`}
                          onClick={() => setNewsIndex(idx)}
                          aria-label={`Go to news ${idx + 1}`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      className="news-carousel-btn"
                      onClick={goNextNews}
                      aria-label="Next news"
                    >
                      Next
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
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

export default Dashboard;
