import React, { useState, useRef, useEffect, useCallback } from 'react';
import './LoginScreen.css';
import logoCommUNITY from '../assets/logoCommUNITY.png';
import phFlag from '../assets/ph-flag.png';
import modalSorry from '../assets/modal-sorry.png';
import { isFirebaseConfigured } from '../firebase/config';
import {
  getFirebaseAuth,
  createInvisibleRecaptcha,
  clearRecaptchaVerifier,
  sendPhoneVerificationCode,
  confirmPhoneCode,
} from '../firebase/phoneAuth';
import {
  signInWithGooglePopup,
  signInWithEmail,
  createUserWithEmail,
} from '../firebase/emailGoogleAuth';
import { sendVerificationEmail } from '../firebase/emailVerification';

const OTP_LENGTH = 6;

function mapFirebaseAuthError(err) {
  const code = err?.code;
  switch (code) {
    case 'auth/invalid-phone-number':
      return 'Invalid phone number.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again later.';
    case 'auth/invalid-verification-code':
      return 'Wrong code. Check the SMS and try again.';
    case 'auth/code-expired':
      return 'Code expired. Tap Resend for a new code.';
    case 'auth/missing-phone-number':
      return 'Phone number is required.';
    case 'auth/captcha-check-failed':
      return 'Verification check failed. Close and try again.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
      return 'No account for this email. Try Create account.';
    case 'auth/wrong-password':
      return 'Wrong password. Try again.';
    case 'auth/email-already-in-use':
      return 'This email is already registered. Try Sign in.';
    case 'auth/weak-password':
      return 'Use at least 6 characters for the password.';
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked. Allow pop-ups and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in was cancelled.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Console.';
    case 'auth/native-google-token-missing':
      return 'Google Sign-In token missing. Add/update android/google-services.json and enable Google provider in Firebase Auth.';
    case 'auth/native-google-unavailable':
      return 'Google Sign-In is not available in this installed APK. Reinstall the newest APK build. For now, use Email or Phone sign-in.';
    default:
      return err?.message || 'Something went wrong. Please try again.';
  }
}

const LoginScreen = ({ onLoginSuccess }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showQCModal, setShowQCModal] = useState(false);
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otp, setOtp] = useState(() => Array(OTP_LENGTH).fill(''));
  const [errorMessage, setErrorMessage] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailMode, setEmailMode] = useState('signin');
  const [emailField, setEmailField] = useState('');
  const [passwordField, setPasswordField] = useState('');
  const [emailSubmitting, setEmailSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [mainAuthError, setMainAuthError] = useState('');

  const confirmationRef = useRef(null);
  const verifierRef = useRef(null);

  const cleanupRecaptcha = useCallback(() => {
    clearRecaptchaVerifier(verifierRef.current);
    verifierRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupRecaptcha();
    };
  }, [cleanupRecaptcha]);

  const openPhoneModal = () => {
    setErrorMessage('');
    setMainAuthError('');
    setShowPhoneModal(true);
  };
  const closePhoneModal = () => {
    setShowPhoneModal(false);
    setErrorMessage('');
  };

  const openQCModal = () => setShowQCModal(true);
  const closeQCModal = () => setShowQCModal(false);

  const openEmailModal = () => {
    setErrorMessage('');
    setMainAuthError('');
    setEmailMode('signin');
    setShowEmailModal(true);
  };

  const closeEmailModal = () => {
    setShowEmailModal(false);
    setErrorMessage('');
    setEmailField('');
    setPasswordField('');
  };

  const handleGoogleSignIn = async () => {
    setMainAuthError('');
    if (!isFirebaseConfigured()) {
      setMainAuthError(
        'Firebase is not configured. Copy .env.example to .env.local and add your keys.'
      );
      return;
    }
    setGoogleLoading(true);
    try {
      const cred = await signInWithGooglePopup();
      if (onLoginSuccess) {
        onLoginSuccess(cred.user);
      }
    } catch (err) {
      console.error(err);
      setMainAuthError(mapFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSubmit = async () => {
    setErrorMessage('');
    const email = emailField.trim();
    if (!email || !passwordField) {
      setErrorMessage('Enter email and password.');
      return;
    }
    if (passwordField.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (!isFirebaseConfigured()) {
      setErrorMessage(
        'Firebase is not configured. Copy .env.example to .env.local and add your keys.'
      );
      return;
    }

    setEmailSubmitting(true);
    try {
      let cred;
      if (emailMode === 'signup') {
        cred = await createUserWithEmail(email, passwordField);
        try {
          await sendVerificationEmail(cred.user, {
            url:
              typeof window !== 'undefined'
                ? window.location.origin
                : undefined,
            handleCodeInApp: false,
          });
        } catch (verifyErr) {
          console.error('sendVerificationEmail', verifyErr);
          /* User can still sign in; verification gate offers resend. */
        }
      } else {
        cred = await signInWithEmail(email, passwordField);
      }
      closeEmailModal();
      if (onLoginSuccess) {
        onLoginSuccess(cred.user);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setEmailSubmitting(false);
    }
  };

  const closeOTPModal = () => {
    setShowOTPModal(false);
    setErrorMessage('');
    setOtp(Array(OTP_LENGTH).fill(''));
    confirmationRef.current = null;
    cleanupRecaptcha();
  };

  /** Send SMS OTP — creates Firebase account on first successful verification later */
  const sendSmsCode = async () => {
    setErrorMessage('');

    if (!isFirebaseConfigured()) {
      setErrorMessage(
        'Firebase is not configured. Copy .env.example to .env and add your Firebase web app keys.'
      );
      return false;
    }

    const digits = phoneNumber.replace(/\D/g, '');
    if (digits.length !== 10 || !digits.startsWith('9')) {
      setErrorMessage(
        'Enter a valid PH mobile number (10 digits, starting with 9).'
      );
      return false;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setErrorMessage('Could not start Firebase Auth.');
      return false;
    }

    const e164 = `+63${digits}`;

    cleanupRecaptcha();
    const verifier = createInvisibleRecaptcha(auth);
    verifierRef.current = verifier;

    try {
      const confirmation = await sendPhoneVerificationCode(e164, verifier);
      confirmationRef.current = confirmation;
      return true;
    } catch (err) {
      console.error(err);
      setErrorMessage(mapFirebaseAuthError(err));
      cleanupRecaptcha();
      return false;
    }
  };

  const handlePhoneContinue = async () => {
    setSendingCode(true);
    try {
      const ok = await sendSmsCode();
      if (ok) {
        setShowPhoneModal(false);
        setOtp(Array(OTP_LENGTH).fill(''));
        setShowOTPModal(true);
      }
    } finally {
      setSendingCode(false);
    }
  };

  const handleOTPChange = (value, index) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setErrorMessage('');

    if (value && index < OTP_LENGTH - 1) {
      const next = document.getElementById(`otp-${index + 1}`);
      next?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const entered = otp.join('');
    if (entered.length !== OTP_LENGTH) {
      setErrorMessage(`Enter the ${OTP_LENGTH}-digit code from SMS.`);
      return;
    }

    if (!confirmationRef.current) {
      setErrorMessage('Session expired. Go back and request a new code.');
      return;
    }

    setVerifying(true);
    setErrorMessage('');
    try {
      const cred = await confirmPhoneCode(confirmationRef.current, entered);
      setShowOTPModal(false);
      setPhoneNumber('');
      setOtp(Array(OTP_LENGTH).fill(''));
      confirmationRef.current = null;
      cleanupRecaptcha();
      if (onLoginSuccess) {
        onLoginSuccess(cred.user);
      }
    } catch (err) {
      console.error(err);
      setErrorMessage(mapFirebaseAuthError(err));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setErrorMessage('');
    try {
      const ok = await sendSmsCode();
      if (ok) {
        setOtp(Array(OTP_LENGTH).fill(''));
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      className={`login-screen ${
        showPhoneModal || showQCModal || showOTPModal || showEmailModal
          ? 'blurred'
          : ''
      }`}
    >

      <div
        id="recaptcha-container-login"
        className="recaptcha-container-login"
        aria-hidden="true"
      />


      <div className="login-container">
        <div className="login-branding">
          <div className="login-icon-container">
            <img
              src={logoCommUNITY}
              alt="CommUNITY logo"
              className="login-icon"
            />
          </div>
          <h1 className="login-title">
            <span className="login-title-comm">Comm</span>
            <span className="login-title-unity">UNITY</span>
          </h1>
          <p className="login-tagline">One app. One Community</p>
        </div>

        <div className="login-actions">
          {mainAuthError && (
            <p className="login-banner-error" role="alert">
              {mainAuthError}
            </p>
          )}

          <button
            className="btn login-button"
            type="button"
            onClick={openEmailModal}
          >
            Email &amp; Password
          </button>

          <button
            className="btn login-button"
            type="button"
            onClick={openPhoneModal}
          >
            Sign in With Phone Number
          </button>

          <button
            className="btn login-button"
            type="button"
            onClick={openQCModal}
          >
            Sign in with QC ID
          </button>

          <p className="login-divider">
            <span>or</span>
          </p>

          <div className="login-google-row login-google-row-after-or">
            <button
              type="button"
              className="login-google-icon-btn"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              aria-label={
                googleLoading ? 'Opening Google…' : 'Sign in with Google'
              }
              title="Google"
            >
              {googleLoading ? (
                <span className="login-google-loading" aria-hidden="true" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="26"
                  height="26"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {showEmailModal && (
        <div className="custom-modal-overlay">
          <div className="custom-modal login-email-modal">
            <h5 className="modal-title text-center">Email</h5>
            <div className="login-email-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={emailMode === 'signin'}
                className={`login-email-tab ${
                  emailMode === 'signin' ? 'active' : ''
                }`}
                onClick={() => {
                  setEmailMode('signin');
                  setErrorMessage('');
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={emailMode === 'signup'}
                className={`login-email-tab ${
                  emailMode === 'signup' ? 'active' : ''
                }`}
                onClick={() => {
                  setEmailMode('signup');
                  setErrorMessage('');
                }}
              >
                Create account
              </button>
            </div>
            <p className="small text-center text-white-50 mb-3">
              {emailMode === 'signup'
                ? 'Create a password (at least 6 characters).'
                : 'Use the email and password you registered with.'}
            </p>

            <label className="login-email-label" htmlFor="login-email-input">
              Email
            </label>
            <input
              id="login-email-input"
              type="email"
              className="login-email-input"
              autoComplete="email"
              value={emailField}
              onChange={(e) => setEmailField(e.target.value)}
              disabled={emailSubmitting}
              placeholder="you@example.com"
            />

            <label
              className="login-email-label"
              htmlFor="login-password-input"
            >
              Password
            </label>
            <input
              id="login-password-input"
              type="password"
              className="login-email-input"
              autoComplete={
                emailMode === 'signup' ? 'new-password' : 'current-password'
              }
              value={passwordField}
              onChange={(e) => setPasswordField(e.target.value)}
              disabled={emailSubmitting}
              placeholder="••••••••"
            />

            {errorMessage && (
              <p className="text-danger mt-2 small mb-0">{errorMessage}</p>
            )}

            <div className="modal-actions">
              <button
                className="btn btn-dark"
                type="button"
                onClick={closeEmailModal}
                disabled={emailSubmitting}
              >
                Cancel
              </button>
              <button
                className="btn btn-light"
                type="button"
                onClick={handleEmailSubmit}
                disabled={emailSubmitting}
              >
                {emailSubmitting
                  ? 'Please wait…'
                  : emailMode === 'signup'
                    ? 'Create account'
                    : 'Sign in'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPhoneModal && (
        <div className="custom-modal-overlay">
          <div className="custom-modal">
            <h5 className="modal-title text-center">Phone sign-in</h5>
            <p className="small text-center text-white-50 mb-3">
              We&apos;ll send a one-time code via SMS to verify your number.
            </p>

            <div className="phone-input-group">
              <div className="country-code">
                <img src={phFlag} alt="PH Flag" className="flag-icon" />
                +63
              </div>
              <input
                type="tel"
                className="phone-input"
                placeholder="9123456789"
                maxLength="10"
                value={phoneNumber}
                onChange={(e) =>
                  setPhoneNumber(e.target.value.replace(/\D/g, ''))
                }
                disabled={sendingCode}
              />
            </div>

            {errorMessage && (
              <p className="text-danger mt-2 small">{errorMessage}</p>
            )}

            <div className="modal-actions">
              <button
                className="btn btn-dark"
                type="button"
                onClick={closePhoneModal}
                disabled={sendingCode}
              >
                Cancel
              </button>
              <button
                className="btn btn-light"
                type="button"
                onClick={handlePhoneContinue}
                disabled={sendingCode}
              >
                {sendingCode ? 'Sending…' : 'Continue'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showOTPModal && (
        <div className="custom-modal-overlay">
          <div className="custom-modal text-center">
            <h5 className="modal-title">Verification</h5>
            <p className="dev-message">
              Enter the {OTP_LENGTH}-digit code sent to +63{phoneNumber}
            </p>

            <div className="otp-container otp-container-6">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  className="otp-input"
                  value={digit}
                  onChange={(e) => handleOTPChange(e.target.value, index)}
                  disabled={verifying}
                  autoComplete="one-time-code"
                />
              ))}
            </div>

            {errorMessage && (
              <p className="text-danger small mt-2 mb-0">{errorMessage}</p>
            )}

            <button
              className="btn btn-light mt-3 w-100"
              type="button"
              onClick={handleVerifyOTP}
              disabled={verifying}
            >
              {verifying ? 'Verifying…' : 'Verify'}
            </button>

            <p className="resend-text mt-3 mb-0">
              Didn&apos;t receive the code?{' '}
              <button
                type="button"
                className="btn btn-link resend-link p-0 align-baseline"
                onClick={handleResend}
                disabled={resending || verifying}
              >
                {resending ? 'Sending…' : 'Resend'}
              </button>
            </p>

            <button
              type="button"
              className="btn btn-link btn-sm text-white-50 mt-2"
              onClick={closeOTPModal}
            >
              Use a different number
            </button>
          </div>
        </div>
      )}

      {showQCModal && (
        <div className="custom-modal-overlay">
          <div
            className="custom-modal qc-modal-bg"
            style={{ backgroundImage: `url(${modalSorry})` }}
          >
            <div className="qc-overlay-content">
              <h5 className="modal-title">QC ID Login</h5>
              <p className="dev-message">
                This feature is currently under development.
                <br />
                We&apos;re working hard to bring it to you soon.
              </p>
              <button className="btn btn-light mt-3" onClick={closeQCModal}>
                Okay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginScreen;
