import React from 'react';
import './BottomNav.css';
import './AboutUs.css';


export function AboutUsNavIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

const AboutUs = ({
  onGoHome,
  onGoProfile,
  onGoAbout,
  onGoNotifications,
  notificationCount = 0,
}) => {
  return (
    <div className="aboutus-page page-fade-in scrollable-page-container">
      <div className="aboutus-content">
        <h1 className="aboutus-main-title">About CommUNITY</h1>

        <p className="aboutus-lead">
          At CommUNITY, we believe that a safe and thriving neighborhood starts
          with connection. We understand that keeping your neighborhood safe and
          informed shouldn&apos;t be complicated, which is why we built a
          platform designed to bridge the gap between residents and local
          authorities.
        </p>

        <p>
          CommUNITY is your all-in-one neighborhood companion, created to
          streamline local reporting and foster a stronger, more engaged
          community. Whether you need to alert authorities to a local issue or
          simply want to stay updated on what&apos;s happening down the street,
          we put the power of community right in your pocket.
        </p>

        <h2 className="aboutus-section-title">What We Do</h2>

        <p>
          Our app is built around the everyday needs of active citizens. We
          provide a seamless, user-friendly experience equipped with features
          that matter:
        </p>

        <ul className="aboutus-feature-list">
          <li>
            <strong>Report a Violation:</strong> Easily and securely report local
            violations or safety concerns directly to the proper authorities. We
            cut out the red tape so your voice is heard quickly.
          </li>
          <li>
            <strong>Community Feeds:</strong> Stay in the loop. Share updates,
            read local news, and connect with your neighbors in real-time.
          </li>
          <li>
            <strong>Lost &amp; Found:</strong> Misplaced something important or
            found an item left behind? Use our dedicated board to reunite
            neighbors with their belongings.
          </li>
          <li>
            <strong>Missing Pets &amp; Adoption:</strong> Pets are family. Post
            alerts for missing pets, help found animals get back home, or browse
            local pets in need of a loving forever home.
          </li>
          <li>
            <strong>Animal Reports:</strong> Safely report stray, injured, or
            at-risk animals so they can receive the proper care and attention
            from local animal control or rescue groups.
          </li>
        </ul>

        <h2 className="aboutus-section-title">Our Vision</h2>

        <p className="aboutus-closing">
          We envision neighborhoods where every resident feels empowered to make
          a difference. By making reporting accessible and communication
          transparent, CommUNITY aims to build spaces where people look out for
          one another. Together, we can build a safer, kinder, and more united
          community.
        </p>
      </div>

      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          className="nav-icon-btn"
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
          className="nav-icon-btn nav-icon-active"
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

export default AboutUs;
