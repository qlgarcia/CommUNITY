const admin = require('firebase-admin');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { logger } = require('firebase-functions');

admin.initializeApp();

exports.sendPushOnUserNotification = onDocumentCreated(
  'user_notifications/{notificationId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data() || {};
    const userId = data.user_id;
    if (!userId) return;

    const userSnap = await admin.firestore().doc(`users/${userId}`).get();
    if (!userSnap.exists) return;
    const tokens = Array.isArray(userSnap.get('push_tokens'))
      ? userSnap.get('push_tokens').filter((t) => typeof t === 'string' && t.trim())
      : [];

    if (!tokens.length) {
      logger.info('No push tokens for user', { userId });
      return;
    }

    const title = data.title || 'CommUNITY update';
    const body = data.body || '';
    const message = {
      tokens,
      notification: { title, body },
      data: {
        type: data.type || 'generic',
        source_collection: data.source_collection || '',
        source_id: data.source_id || '',
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'community_updates',
        },
      },
      webpush: {
        notification: {
          title,
          body,
          icon: '/logo192.png',
        },
      },
    };

    const resp = await admin.messaging().sendEachForMulticast(message);
    if (resp.failureCount > 0) {
      const invalidTokens = [];
      resp.responses.forEach((r, i) => {
        if (!r.success) {
          const code = r.error && r.error.code ? r.error.code : '';
          if (
            code === 'messaging/invalid-registration-token' ||
            code === 'messaging/registration-token-not-registered'
          ) {
            invalidTokens.push(tokens[i]);
          }
        }
      });
      if (invalidTokens.length > 0) {
        const filtered = tokens.filter((t) => !invalidTokens.includes(t));
        await admin.firestore().doc(`users/${userId}`).set(
          {
            push_tokens: filtered,
          },
          { merge: true }
        );
      }
    }
  }
);
