/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');

const outPath = path.join(__dirname, '..', 'public', 'firebase-messaging-sw.js');

const cfg = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || '',
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.REACT_APP_FIREBASE_APP_ID || '',
};

const content = `/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/12.11.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.11.0/firebase-messaging-compat.js');

firebase.initializeApp(${JSON.stringify(cfg, null, 2)});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.notification?.title || payload?.data?.title || 'CommUNITY update';
  const body = payload?.notification?.body || payload?.data?.body || '';
  self.registration.showNotification(title, {
    body,
    icon: '/logo192.png',
  });
});
`;

fs.writeFileSync(outPath, content, 'utf8');
console.log('Generated firebase-messaging-sw.js');
