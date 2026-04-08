import React from 'react';
import './NotificationsPage.css';
import './BottomNav.css';
import { AboutUsNavIcon } from './AboutUs';

function BellIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M15 17h5l-1.4-1.4a2 2 0 0 1-.6-1.4V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" />
      <path d="M9 17a3 3 0 0 0 6 0" />
    </svg>
  );
}

export default function NotificationsPage({
  notifications,
  onMarkAllRead,
  onMarkRead,
  onGoHome,
  onGoAbout,
  onGoProfile,
  onGoNotifications,
}) {
  return (
    <div className="notifications-page page-fade-in">
      <div className="notifications-content">
        <div className="notifications-header">
          <h1 className="notifications-title">Notifications</h1>
          <button
            type="button"
            className="notifications-mark-all-btn"
            onClick={onMarkAllRead}
            disabled={!notifications?.some((n) => !n.is_read)}
          >
            Mark all as read
          </button>
        </div>

        {notifications?.length ? (
          <ul className="notifications-list">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`notifications-item ${n.is_read ? '' : 'notifications-item--unread'}`}
              >
                <div className="notifications-item-main">
                  <p className="notifications-item-title">{n.title}</p>
                  {n.body ? (
                    <p className="notifications-item-body">{n.body}</p>
                  ) : null}
                  <p className="notifications-item-meta">
                    {n.created_at?.toDate
                      ? n.created_at.toDate().toLocaleString()
                      : 'Just now'}
                  </p>
                </div>
                {!n.is_read ? (
                  <button
                    type="button"
                    className="notifications-read-btn"
                    onClick={() => onMarkRead(n.id)}
                  >
                    Mark read
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="notifications-empty">No notifications yet.</p>
        )}
      </div>

      <nav className="bottom-nav" aria-label="Main navigation">
        <button type="button" className="nav-icon-btn" onClick={onGoHome} aria-label="Home">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </button>
        <button type="button" className="nav-icon-btn nav-icon-active" onClick={onGoNotifications} aria-label="Notifications">
          <BellIcon />
        </button>
        <button type="button" className="nav-icon-btn" onClick={onGoAbout} aria-label="About us">
          <AboutUsNavIcon />
        </button>
        <button type="button" className="nav-icon-btn" onClick={onGoProfile} aria-label="Profile">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </button>
      </nav>
    </div>
  );
}
