import { getMessaging, getToken, isSupported, onMessage } from 'firebase/messaging';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { getFirebaseApp, isFirebaseConfigured } from './config';

const VAPID_KEY = process.env.REACT_APP_FIREBASE_VAPID_KEY;


export async function requestWebPushToken() {
  if (!isFirebaseConfigured() || typeof window === 'undefined') return '';
  if (!VAPID_KEY) return '';
  const supported = await isSupported().catch(() => false);
  if (!supported) return '';
  if (!('Notification' in window)) return '';

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission().catch(() => 'denied');
  }
  if (permission !== 'granted') return '';

  const app = getFirebaseApp();
  if (!app) return '';
  const messaging = getMessaging(app);
  return (
    (await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: await navigator.serviceWorker.ready,
    }).catch(() => '')) || ''
  );
}


export async function subscribeForegroundPush(onPayload) {
  if (!isFirebaseConfigured() || typeof window === 'undefined') return () => {};
  const supported = await isSupported().catch(() => false);
  if (!supported) return () => {};
  const app = getFirebaseApp();
  if (!app) return () => {};
  const messaging = getMessaging(app);
  const unsubscribe = onMessage(messaging, (payload) => {
    if (onPayload) onPayload(payload);
  });
  return () => unsubscribe();
}


export async function requestNativePushToken() {
  if (!isFirebaseConfigured()) return '';
  if (!Capacitor.isNativePlatform()) return '';
  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive !== 'granted') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') return '';

    const token = await new Promise((resolve) => {
      let resolved = false;
      let regSub;
      let errSub;
      const done = (value) => {
        if (resolved) return;
        resolved = true;
        try {
          regSub && regSub.remove();
          errSub && errSub.remove();
        } catch {
        
        }
        resolve(value || '');
      };
      PushNotifications.addListener('registration', (t) => done(t?.value || ''))
        .then((s) => {
          regSub = s;
        })
        .catch(() => {});
      PushNotifications.addListener('registrationError', () => done(''))
        .then((s) => {
          errSub = s;
        })
        .catch(() => {});
      PushNotifications.register().catch(() => done(''));
      setTimeout(() => done(''), 12000);
    });
    return token || '';
  } catch {
    return '';
  }
}

export async function ensureNativePushChannel() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await PushNotifications.createChannel({
      id: 'community_updates',
      name: 'CommUNITY Updates',
      description: 'Status updates for your reports',
      importance: 5,
      visibility: 1,
      sound: 'default',
    });
  } catch {
 
  }
}


export async function subscribeNativeForegroundPush(onPayload) {
  if (!Capacitor.isNativePlatform()) return () => {};
  const listener = await PushNotifications.addListener(
    'pushNotificationReceived',
    (notification) => {
      if (onPayload) onPayload(notification);
    }
  ).catch(() => null);
  return () => {
    try {
      listener && listener.remove();
    } catch {
   
    }
  };
}
