import React, { useState, useCallback } from 'react';
import './EmailVerificationGate.css';
import { isFirebaseConfigured } from '../firebase/config';
import {
  sendVerificationEmail,
  reloadAuthUser,
} from '../firebase/emailVerification';

/**
 * Blocks the app until email/password users verify via link in email.
 * Firebase sends a verification *link*, not a numeric code (see docs/EMAIL_VERIFICATION.md).
 */
export function EmailVerificationGate({ user, onAuthRefresh, onSignOut }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleResend = useCallback(async () => {
    setError('');
    setMessage('');
    if (!isFirebaseConfigured() || !user) return;
    setBusy(true);
    try {
      const continueUrl =
        typeof window !== 'undefined' ? window.location.origin : undefined;
      await sendVerificationEmail(user, {
        url: continueUrl,
        handleCodeInApp: false,
      });
      setMessage('Verification email sent. Check your inbox and spam folder.');
    } catch (e) {
      console.error(e);
      if (e?.code === 'auth/too-many-requests') {
        setError('Too many emails sent. Wait a few minutes and try again.');
      } else {
        setError(e?.message || 'Could not send email. Try again later.');
      }
    } finally {
      setBusy(false);
    }
  }, [user]);

  const handleChecked = useCallback(async () => {
    setError('');
    setMessage('');
    if (!user) return;
    setBusy(true);
    try {
      await reloadAuthUser(user);
      if (user.emailVerified) {
        setMessage('Email verified. Continuing…');
        onAuthRefresh?.();
      } else {
        setError(
          'Still not verified. Open the link in the email we sent, then tap this again.'
        );
      }
    } catch (e) {
      console.error(e);
      setError(e?.message || 'Could not refresh. Try again.');
    } finally {
      setBusy(false);
    }
  }, [user, onAuthRefresh]);

  return (
    <div className="email-verify-overlay" role="dialog" aria-modal="true">
      <div className="email-verify-card">
        <h1 className="email-verify-title">Verify your email</h1>
        <p className="email-verify-text">
          For security, please confirm your email address. We sent a message to:
        </p>
        <p className="email-verify-email">{user?.email}</p>
        <p className="email-verify-text small">
          Open the email and tap <strong>Verify email</strong> (or the link inside).
          This uses a <strong>link</strong>, not a numeric code in the email.
        </p>

        {message && (
          <p className="email-verify-banner email-verify-banner-success">
            {message}
          </p>
        )}
        {error && (
          <p className="email-verify-banner email-verify-banner-error" role="alert">
            {error}
          </p>
        )}

        <div className="email-verify-actions">
          <button
            type="button"
            className="email-verify-btn email-verify-btn-primary"
            onClick={handleResend}
            disabled={busy}
          >
            {busy ? 'Please wait…' : 'Resend verification email'}
          </button>
          <button
            type="button"
            className="email-verify-btn email-verify-btn-secondary"
            onClick={handleChecked}
            disabled={busy}
          >
            I’ve verified — continue
          </button>
          <button
            type="button"
            className="email-verify-btn email-verify-btn-ghost"
            onClick={onSignOut}
            disabled={busy}
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
