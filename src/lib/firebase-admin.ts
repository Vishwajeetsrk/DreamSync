import * as admin from 'firebase-admin';

let adminDb: admin.firestore.Firestore | null = null;
let adminAuth: admin.auth.Auth | null = null;
let adminStorage: admin.storage.Storage | null = null;
let firebaseAdminInitError: string | null = null;

function normalizePrivateKey(raw: string): string {
  let key = raw.trim();
  // Strip accidental surrounding double or single quotes pasted into Vercel
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, '\n');
}

if (typeof window === 'undefined') {
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    'dreamsync-d153d';
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (projectId && clientEmail && rawPrivateKey) {
    if (!admin.apps.length) {
      try {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId,
            clientEmail,
            privateKey: normalizePrivateKey(rawPrivateKey),
          }),
          databaseURL:
            process.env.FIREBASE_DATABASE_URL ||
            `https://${projectId}-default-rtdb.asia-southeast1.firebasedatabase.app`,
          storageBucket:
            process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
            `${projectId}.firebasestorage.app`,
        });
        console.log('[Firebase Admin] Initialized successfully');
      } catch (error) {
        firebaseAdminInitError = error instanceof Error ? error.message : String(error);
        console.error('[Firebase Admin] Initialization error:', firebaseAdminInitError);
      }
    }
  } else {
    const missing = [
      !projectId ? 'FIREBASE_PROJECT_ID' : '',
      !clientEmail ? 'FIREBASE_CLIENT_EMAIL' : '',
      !rawPrivateKey ? 'FIREBASE_PRIVATE_KEY' : '',
    ].filter(Boolean);
    firebaseAdminInitError = `Missing env: ${missing.join(', ')}`;
    console.warn(`[Firebase Admin] ${firebaseAdminInitError}. Running in mock/build mode.`);
  }

  if (admin.apps.length) {
    adminDb = admin.firestore();
    adminAuth = admin.auth();
    adminStorage = admin.storage();
    firebaseAdminInitError = null;
  }
}

export const db = adminDb as admin.firestore.Firestore;
export const auth = adminAuth as admin.auth.Auth;
export const storage = adminStorage as admin.storage.Storage;
export { adminDb, adminAuth, adminStorage, admin, firebaseAdminInitError };

