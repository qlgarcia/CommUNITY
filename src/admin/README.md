# Admin console (`src/admin`)

Staff UI for managing Firestore **users**, **report_violations** status, and **lost_found_items**.

## Open in browser

With the main app running (`npm start` from repo root):

**[http://localhost:3000/admin](http://localhost:3000/admin)**

## Setup

1. Same **`.env.local`** as the resident app (`REACT_APP_FIREBASE_*`).
2. Firebase **Authentication**: Email/Password user for each admin.
3. Firestore: document **`admins/{uid}`** for that user’s UID.
4. Firestore **rules**: merge patterns in **`docs/FIRESTORE_ADMIN.md`**.

Lost & Found listing photos are stored **in Firestore** (like profile avatars); **Firebase Storage is optional** — see **`docs/FIREBASE_STORAGE_LOST_FOUND.md`** only if you add Storage later.

## UI

Uses **Bootstrap 5** (loaded globally from `src/index.js`) for forms, tables, cards, alerts, and layout. `admin.css` only adds the dark sidebar, login background, and a few helpers under `.admin-root`.

**Exit admin** returns to the resident app **without** calling Firebase `signOut`, so the same browser session can still use Animal Report and other resident Firestore features. Use **Sign out completely** on a shared PC to end the Firebase session everywhere in this app.

Admin and resident share **one Firebase Auth session per website origin** (e.g. both on `localhost:3000`). To sign in as admin **without** replacing a resident test account, run **`npm run start:admin`** and open **`http://localhost:3001/admin`**, or use Incognito / another browser. Details: **`docs/ADMIN_AND_RESIDENT_AUTH.md`**.

## Code map

| Path | Role |
|------|------|
| `AdminApp.jsx` | Login gate, sidebar, tab switching |
| `admin.css` | Sidebar + login shell (Bootstrap handles the rest) |
| `components/` | Users, Violations, Lost & Found (items), Missing pets & adoption panels |
| `firestore/` | Admin-only Firestore reads/writes |
