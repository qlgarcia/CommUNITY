import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { useNavigate, useLocation } from 'react-router-dom';
import { signOut, getAuth, onAuthStateChanged } from 'firebase/auth';
import SplashScreen from './components/SplashScreen';
import LoginScreen from './components/LoginScreen';
import Dashboard from './components/Dashboard';
import Profile from './components/Profile';
import LostFound from './components/LostFound';
import MissingPetsAdoption from './components/MissingPetsAdoption';
import CommunityFeed from './components/CommunityFeed';
import AboutUs from './components/AboutUs';
import AnimalReport from './components/AnimalReport';
import ReportViolation from './components/ReportViolation';
import NotificationsPage from './components/NotificationsPage';
import { EmailVerificationGate } from './components/EmailVerificationGate';
import { getFirebaseApp, isFirebaseConfigured } from './firebase/config';
import { needsEmailVerification } from './firebase/emailVerification';
import { addUserPushToken, ensureUserProfileDocument } from './firebase/userProfile';
import {
  ensureNativePushChannel,
  requestWebPushToken,
  subscribeForegroundPush,
  requestNativePushToken,
  subscribeNativeForegroundPush,
} from './firebase/pushNotifications';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeUserNotifications,
} from './firebase/notifications';
import './App.css';

const normalizePath = (path) => {
  if (!path || typeof path !== 'string') return '/';
  const trimmed = path.replace(/\/+/g, '/').replace(/\/?$/, '');
  return trimmed === '' ? '/' : trimmed.toLowerCase();
};

export default function ResidentApp() {
  const [showSplash, setShowSplash] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showLostFound, setShowLostFound] = useState(false);
  const [showMissingPetsAdoption, setShowMissingPetsAdoption] = useState(false);
  const [showCommunityFeed, setShowCommunityFeed] = useState(false);
  const [showAboutUs, setShowAboutUs] = useState(false);
  const [showAnimalReport, setShowAnimalReport] = useState(false);
  const [showReportViolation, setShowReportViolation] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [, setAuthRefreshTick] = useState(0);
  const bumpAuthRefresh = useCallback(() => {
    setAuthRefreshTick((n) => n + 1);
  }, []);

  const navigate = useNavigate();
  const location = useLocation();
  const routeStackRef = useRef([]);

  const currentPath = normalizePath(location.pathname);

  const splashCompleteRef = useRef(false);

  const clearAllMainScreens = useCallback(() => {
    setShowDashboard(false);
    setShowProfile(false);
    setShowLostFound(false);
    setShowMissingPetsAdoption(false);
    setShowCommunityFeed(false);
    setShowAboutUs(false);
    setShowAnimalReport(false);
    setShowReportViolation(false);
    setShowNotifications(false);
  }, []);

  const setScreenFromPath = useCallback(
    (path) => {
      const normalized = normalizePath(path);
      clearAllMainScreens();

      switch (normalized) {
        case '/':
        case '/dashboard':
          setShowDashboard(true);
          break;
        case '/profile':
          setShowProfile(true);
          break;
        case '/lost-found':
          setShowLostFound(true);
          break;
        case '/missing-pets':
          setShowMissingPetsAdoption(true);
          break;
        case '/community-feed':
          setShowCommunityFeed(true);
          break;
        case '/about-us':
          setShowAboutUs(true);
          break;
        case '/animal-report':
          setShowAnimalReport(true);
          break;
        case '/report-violation':
          setShowReportViolation(true);
          break;
        case '/notifications':
          setShowNotifications(true);
          break;
        default:
          setShowDashboard(true);
          break;
      }
    },
    [clearAllMainScreens]
  );

  // Sync internal state with URL location
  useEffect(() => {
    setScreenFromPath(location.pathname);
  }, [location.pathname, setScreenFromPath]);

  const navigateToAppPath = useCallback(
    (path) => {
      const normalized = normalizePath(path);
      if (normalized === '/' || normalized === '/dashboard') {
        navigate('/', { replace: currentPath !== '/' && currentPath !== '/dashboard' });
      } else {
        navigate(normalized);
      }
    },
    [currentPath, navigate]
  );

  useEffect(() => {
    if (!isFirebaseConfigured()) return undefined;
    const app = getFirebaseApp();
    if (!app) return undefined;
    const auth = getAuth(app);
    return onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
  }, []);


  useEffect(() => {
    if (!splashCompleteRef.current || !currentUser || !showLogin) return;
    setShowLogin(false);
    setShowDashboard(true);
    ensureUserProfileDocument(currentUser.uid, currentUser).catch((err) => {
      console.warn('ensureUserProfileDocument:', err);
    });
  }, [currentUser, showLogin]);

  const handleSplashComplete = () => {
    splashCompleteRef.current = true;
    setShowSplash(false);

    if (isFirebaseConfigured()) {
      const app = getFirebaseApp();
      const auth = app ? getAuth(app) : null;
      const u = auth?.currentUser ?? null;
      if (u) {
        setCurrentUser(u);
        setShowLogin(false);
        ensureUserProfileDocument(u.uid, u).catch((err) => {
          console.warn('ensureUserProfileDocument:', err);
        });
        navigateToAppPath('/');
        return;
      }
    }
    setShowLogin(true);
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user ?? null);
    setShowLogin(false);
    navigateToAppPath('/');

    const u = user ?? null;
    if (u?.uid && isFirebaseConfigured()) {
      ensureUserProfileDocument(u.uid, u).catch((err) => {
        console.warn('ensureUserProfileDocument:', err);
      });
    }
  };

  const goToDashboard = () => {
    navigateToAppPath('/');
  };

  const goToProfile = () => {
    navigateToAppPath('/profile');
  };

  const goToLostFound = () => {
    navigateToAppPath('/lost-found');
  };

  const goToMissingPetsAdoption = () => {
    navigateToAppPath('/missing-pets');
  };

  const goToCommunityFeed = () => {
    navigateToAppPath('/community-feed');
  };

  const goToAboutUs = () => {
    navigateToAppPath('/about-us');
  };

  const goToAnimalReport = () => {
    navigateToAppPath('/animal-report');
  };

  const goToReportViolation = () => {
    navigateToAppPath('/report-violation');
  };

  const goToNotifications = () => {
    navigateToAppPath('/notifications');
  };

  const handleLogout = async () => {
    if (isFirebaseConfigured()) {
      const app = getFirebaseApp();
      if (app) {
        try {
          await signOut(getAuth(app));
        } catch (e) {
          console.error(e);
        }
      }
    }
    setCurrentUser(null);
    setNotifications([]);
    clearAllMainScreens();
    setShowLogin(true);
  };

  const unreadNotificationCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!currentUser?.uid || !isFirebaseConfigured()) {
      setNotifications([]);
      return undefined;
    }
    let lastNewestId = '';
    const unsub = subscribeUserNotifications(
      currentUser.uid,
      (rows) => {
        if (rows.length > 0 && lastNewestId && rows[0].id !== lastNewestId) {
          const newest = rows[0];
          if (
            !Capacitor.isNativePlatform() &&
            typeof window !== 'undefined' &&
            document.hidden &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            new Notification(newest.title || 'CommUNITY update', {
              body: newest.body || '',
            });
          }
        }
        if (rows.length > 0) {
          lastNewestId = rows[0].id;
        }
        setNotifications(rows);
      },
      (err) => {
        console.error('notifications subscription', err);
      }
    );
    return () => unsub();
  }, [currentUser?.uid]);

  useEffect(() => {
    if (!currentUser || typeof window === 'undefined') return;
    if (Capacitor.isNativePlatform()) return;
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }, [currentUser]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(() => {});
  }, []);

  useEffect(() => {
    ensureNativePushChannel().catch(() => {});
  }, []);

  useEffect(() => {
    if (!currentUser?.uid) return;
    let cancelled = false;
    (async () => {
      const token = await requestWebPushToken();
      if (!token || cancelled) return;
      try {
        await addUserPushToken(currentUser.uid, token);
      } catch (e) {
        console.warn('addUserPushToken:', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    if (!currentUser?.uid) return;
    let cancelled = false;
    (async () => {
      const token = await requestNativePushToken();
      if (!token || cancelled) return;
      try {
        await addUserPushToken(currentUser.uid, token);
      } catch (e) {
        console.warn('addUserPushToken(native):', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    let unsub = () => {};
    subscribeForegroundPush((payload) => {
      const title =
        payload?.notification?.title || payload?.data?.title || 'CommUNITY update';
      const body = payload?.notification?.body || payload?.data?.body || '';
      if (
        !Capacitor.isNativePlatform() &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification(title, { body });
      }
    }).then((u) => {
      unsub = typeof u === 'function' ? u : () => {};
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    let unsub = () => {};
    subscribeNativeForegroundPush((payload) => {
      const title = payload?.title || 'CommUNITY update';
      const body = payload?.body || '';
      if (
        !Capacitor.isNativePlatform() &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification(title, { body });
      }
    }).then((u) => {
      unsub = typeof u === 'function' ? u : () => {};
    });
    return () => unsub();
  }, []);

  const handleMarkAllNotificationsRead = useCallback(async () => {
    if (!currentUser?.uid) return;
    try {
      await markAllNotificationsAsRead(currentUser.uid);
    } catch (e) {
      console.error(e);
    }
  }, [currentUser?.uid]);

  const handleMarkNotificationRead = useCallback(async (id) => {
    try {
      await markNotificationAsRead(id);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const showEmailVerifyGate =
    Boolean(currentUser) &&
    !showLogin &&
    needsEmailVerification(currentUser);

  const showSessionEndedBanner =
    !showSplash &&
    !showLogin &&
    !currentUser &&
    (showDashboard ||
      showProfile ||
      showLostFound ||
      showMissingPetsAdoption ||
      showCommunityFeed ||
      showAboutUs ||
      showAnimalReport ||
      showReportViolation ||
      showNotifications);

  const handleSignInAgain = useCallback(() => {
    clearAllMainScreens();
    setShowLogin(true);
  }, [clearAllMainScreens]);

  return (
    <>
      {showSplash && <SplashScreen onAnimationComplete={handleSplashComplete} />}
      {showLogin && <LoginScreen onLoginSuccess={handleLoginSuccess} />}

      {showDashboard && (
        <Dashboard
          firebaseUser={currentUser}
          onGoHome={goToDashboard}
          onGoProfile={goToProfile}
          onGoLostFound={goToLostFound}
          onGoMissingPetsAdoption={goToMissingPetsAdoption}
          onGoCommunityFeed={goToCommunityFeed}
          onGoAbout={goToAboutUs}
          onGoAnimalReport={goToAnimalReport}
          onGoReportViolation={goToReportViolation}
          onGoNotifications={goToNotifications}
          notificationCount={unreadNotificationCount}
        />
      )}
      {showCommunityFeed && (
        <CommunityFeed
          onGoHome={goToDashboard}
          onGoProfile={goToProfile}
          onGoAbout={goToAboutUs}
          onGoNotifications={goToNotifications}
          notificationCount={unreadNotificationCount}
        />
      )}
      {showLostFound && (
        <LostFound
          onGoHome={goToDashboard}
          onGoProfile={goToProfile}
          onGoAbout={goToAboutUs}
          onGoNotifications={goToNotifications}
          notificationCount={unreadNotificationCount}
        />
      )}
      {showMissingPetsAdoption && (
        <MissingPetsAdoption
          onGoHome={goToDashboard}
          onGoProfile={goToProfile}
          onGoAbout={goToAboutUs}
          onGoNotifications={goToNotifications}
          notificationCount={unreadNotificationCount}
        />
      )}
      {showProfile && (
        <Profile
          firebaseUser={currentUser}
          onLogout={handleLogout}
          onGoHome={goToDashboard}
          onGoAbout={goToAboutUs}
          onGoNotifications={goToNotifications}
          notificationCount={unreadNotificationCount}
        />
      )}
      {showAboutUs && (
        <AboutUs
          onGoHome={goToDashboard}
          onGoProfile={goToProfile}
          onGoAbout={goToAboutUs}
          onGoNotifications={goToNotifications}
          notificationCount={unreadNotificationCount}
        />
      )}
      {showAnimalReport && (
        <AnimalReport
          firebaseUser={currentUser}
          onGoHome={goToDashboard}
          onGoProfile={goToProfile}
          onGoAbout={goToAboutUs}
          onGoNotifications={goToNotifications}
          notificationCount={unreadNotificationCount}
        />
      )}
      {showReportViolation && (
        <ReportViolation
          firebaseUser={currentUser}
          onGoHome={goToDashboard}
          onGoProfile={goToProfile}
          onGoAbout={goToAboutUs}
          onGoNotifications={goToNotifications}
          notificationCount={unreadNotificationCount}
        />
      )}
      {showNotifications && (
        <NotificationsPage
          notifications={notifications}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onMarkRead={handleMarkNotificationRead}
          onGoHome={goToDashboard}
          onGoAbout={goToAboutUs}
          onGoProfile={goToProfile}
          onGoNotifications={goToNotifications}
        />
      )}

      {showEmailVerifyGate && (
        <EmailVerificationGate
          user={currentUser}
          onAuthRefresh={bumpAuthRefresh}
          onSignOut={handleLogout}
        />
      )}

      {showSessionEndedBanner ? (
        <div
          className="position-fixed bottom-0 start-0 end-0 p-3"
          style={{ zIndex: 1080 }}
          role="status"
        >
          <div className="alert alert-dark shadow mb-0 d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-between gap-2">
            <span className="small">
              You&apos;re signed out (e.g. another tab or the admin console ended the session). Sign in
              again to use reports and saved data.
            </span>
            <button type="button" className="btn btn-light btn-sm flex-shrink-0" onClick={handleSignInAgain}>
              Sign in again
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
