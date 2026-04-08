import React, { useState, useEffect, useCallback, useRef } from 'react';
import './Profile.css';
import './BottomNav.css';
import { AboutUsNavIcon } from './AboutUs';
import { isFirebaseConfigured } from '../firebase/config';
import { fetchUserProfile, saveUserProfile } from '../firebase/userProfile';
import { ProfileAddressMapModal } from './ProfileAddressMapModal';
import { compressImageToDataUrl } from '../utils/imageCompress';

const Profile = ({
  onLogout,
  onGoHome,
  onGoAbout,
  onGoNotifications,
  notificationCount = 0,
  firebaseUser,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [accountId, setAccountId] = useState('');
  /** Saved or newly picked custom photo (Firestore). Empty = no custom photo saved. */
  const [avatarDataUrl, setAvatarDataUrl] = useState('');

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [saveState, setSaveState] = useState('idle');
  const [saveError, setSaveError] = useState(null);
  const [showAddressMapModal, setShowAddressMapModal] = useState(false);
  const [avatarPickError, setAvatarPickError] = useState('');
  const [avatarCompressing, setAvatarCompressing] = useState(false);
  const [uidCopied, setUidCopied] = useState(false);

  const avatarFileRef = useRef(null);
  
  // Create refs for input fields
  const nameInputRef = useRef(null);
  const phoneInputRef = useRef(null);
  const addressInputRef = useRef(null);

  /** Shown in circle: custom / Firestore first, else Google (or other) Auth photo. */
  const displayPhoto =
    avatarDataUrl || firebaseUser?.photoURL || '';

  useEffect(() => {
    if (!firebaseUser?.uid) {
      setName('');
      setPhone('');
      setAddress('');
      setAccountId('');
      setAvatarDataUrl('');
      setProfileError(null);
      return;
    }

    const uid = firebaseUser.uid;
    setAccountId(uid);

    let cancelled = false;
    setProfileLoading(true);
    setProfileError(null);

    (async () => {
      if (!isFirebaseConfigured()) {
        setName(firebaseUser.displayName || '');
        setPhone(firebaseUser.phoneNumber || '');
        setAddress('');
        setAvatarDataUrl('');
        setProfileLoading(false);
        return;
      }
      try {
        const data = await fetchUserProfile(uid);
        if (cancelled) return;
        if (data) {
          setName(data.name || firebaseUser.displayName || '');
          setPhone(data.phone_number || firebaseUser.phoneNumber || '');
          setAddress(data.address || '');
          setAvatarDataUrl(data.profile_photo_data_url || '');
        } else {
          setName(firebaseUser.displayName || '');
          setPhone(firebaseUser.phoneNumber || '');
          setAddress('');
          setAvatarDataUrl('');
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          setProfileError(
            'Could not load profile from the database. Check Firestore rules and that Firestore is enabled.'
          );
          setName(firebaseUser.displayName || '');
          setPhone(firebaseUser.phoneNumber || '');
          setAddress('');
          setAvatarDataUrl('');
        }
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [firebaseUser]);

  const copyAccountId = useCallback(async () => {
    if (!accountId || typeof navigator?.clipboard?.writeText !== 'function') {
      return;
    }
    try {
      await navigator.clipboard.writeText(accountId);
      setUidCopied(true);
      window.setTimeout(() => setUidCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }, [accountId]);

  const handleAvatarFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarPickError('');
    setAvatarCompressing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setAvatarDataUrl(dataUrl);
    } catch (err) {
      console.error(err);
      setAvatarPickError(err?.message || 'Could not use this image.');
    } finally {
      setAvatarCompressing(false);
    }
  };

  const handleSave = useCallback(async () => {
    setSaveError(null);
    if (!firebaseUser?.uid) {
      setSaveError('You must be signed in to save.');
      return;
    }
    if (!isFirebaseConfigured()) {
      setSaveError('Firebase is not configured.');
      return;
    }

    setSaveState('saving');
    try {
      await saveUserProfile(firebaseUser.uid, {
        name: name.trim(),
        phone_number: phone.trim(),
        address: address.trim(),
        profile_photo_data_url: avatarDataUrl,
      });
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 2500);
    } catch (e) {
      console.error(e);
      setSaveState('error');
      setSaveError(
        e?.code === 'permission-denied'
          ? 'Permission denied. Update Firestore rules (see docs/FIRESTORE_USERS.md).'
          : e?.message || 'Could not save. Try again.'
      );
    }
  }, [firebaseUser, name, phone, address, avatarDataUrl]);

  return (
    <div className="profile-page scrollable-page-container">
      <div className="profile-content">
        <div className="profile-avatar-wrapper">
          <div
            className={`profile-avatar-circle ${
              displayPhoto ? 'profile-avatar-circle--photo' : ''
            }`}
          >
            {displayPhoto ? (
              <img
                src={displayPhoto}
                alt=""
                className="profile-avatar-image"
              />
            ) : (
              <svg
                width="72"
                height="72"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            )}
          </div>
          <input
            ref={avatarFileRef}
            type="file"
            accept="image/*"
            className="profile-avatar-file-input"
            onChange={handleAvatarFile}
            aria-hidden="true"
            tabIndex={-1}
          />
          <button
            type="button"
            className="profile-avatar-upload"
            onClick={() => avatarFileRef.current?.click()}
            disabled={profileLoading || avatarCompressing}
            aria-label="Upload profile photo"
            title="Upload photo"
          >
            {avatarCompressing ? (
              <span className="profile-avatar-upload-spinner" aria-hidden="true" />
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
                <polyline points="7 9 12 4 17 9" />
                <line x1="12" y1="4" x2="12" y2="16" />
              </svg>
            )}
          </button>
        </div>

        {avatarDataUrl ? (
          <button
            type="button"
            className="profile-avatar-remove"
            onClick={() => {
              setAvatarDataUrl('');
              setAvatarPickError('');
            }}
            disabled={profileLoading || avatarCompressing}
          >
            Remove saved photo
          </button>
        ) : null}

        {avatarPickError ? (
          <p className="profile-avatar-pick-error" role="alert">
            {avatarPickError}
          </p>
        ) : null}

        <p className="profile-avatar-hint small text-muted text-center px-2">
          Photo is resized and saved in Firestore (no Storage needed). Tap{' '}
          <strong>SAVE</strong> to keep changes.
        </p>

        {profileLoading && (
          <p className="profile-status profile-status-loading">Loading profile…</p>
        )}
        {profileError && (
          <p className="profile-status profile-status-warning" role="alert">
            {profileError}
          </p>
        )}

        <div className="profile-field-card">
          <div className="profile-field-label">Name:</div>
          <input
            ref={nameInputRef}
            type="text"
            className="profile-field-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            disabled={profileLoading}
          />
          <button 
            type="button" 
            className="profile-field-icon-btn"
            onClick={() => nameInputRef.current?.focus()}
            disabled={profileLoading}
          >
            <span className="material-edit-icon">✎</span>
          </button>
        </div>

        <div className="profile-field-card">
          <div className="profile-field-label">Phone No:</div>
          <input
            ref={phoneInputRef}
            type="tel"
            className="profile-field-input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter your phone number"
            disabled={profileLoading}
          />
          <button 
            type="button" 
            className="profile-field-icon-btn"
            onClick={() => phoneInputRef.current?.focus()}
            disabled={profileLoading}
          >
            <span className="material-edit-icon">✎</span>
          </button>
        </div>

        <div className="profile-field-card">
          <div className="profile-field-label">Address:</div>
          <input
            ref={addressInputRef}
            type="text"
            className="profile-field-input"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter your address"
            disabled={profileLoading}
          />
          <button
            type="button"
            className="profile-field-icon-btn profile-field-map-btn"
            onClick={() => setShowAddressMapModal(true)}
            aria-label="Open map to pick address"
            title="Pick address on map"
            disabled={profileLoading}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </button>
        </div>

        <div className="profile-field-card profile-field-card-readonly">
          <div className="profile-field-label">Account ID:</div>
          <div className="profile-account-id-row">
            <input
              type="text"
              className="profile-field-input profile-field-input-flex"
              value={accountId}
              readOnly
              title="Your Firebase user id (stored as user_id in Firestore)"
              aria-readonly="true"
            />
            {accountId ? (
              <button
                type="button"
                className="profile-copy-uid-btn"
                onClick={copyAccountId}
              >
                {uidCopied ? 'Copied!' : 'Copy'}
              </button>
            ) : null}
          </div>
        </div>

        {saveError && (
          <p className="profile-status profile-status-error" role="alert">
            {saveError}
          </p>
        )}

        <button
          type="button"
          className="profile-save-btn"
          onClick={handleSave}
          disabled={profileLoading || saveState === 'saving'}
        >
          {saveState === 'saving'
            ? 'SAVING…'
            : saveState === 'saved'
              ? 'SAVED'
              : 'SAVE'}
        </button>

        <button
          type="button"
          className="profile-logout-btn"
          onClick={onLogout}
        >
          LOGOUT
        </button>
      </div>

      <ProfileAddressMapModal
        isOpen={showAddressMapModal}
        onClose={() => setShowAddressMapModal(false)}
        onPickAddress={(formatted) => setAddress(formatted)}
      />

      <nav className="bottom-nav">
        <button
          type="button"
          className="nav-icon-btn"
          onClick={onGoHome}
        >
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
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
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
        <button type="button" className="nav-icon-btn nav-icon-active">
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

export default Profile;