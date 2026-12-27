import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'dreamsync-d153d.firebaseapp.com',
  databaseURL:
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
    'https://dreamsync-d153d-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'dreamsync-d153d',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'dreamsync-d153d.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '578294474697',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:578294474697:web:7ca6119000b0009b916a18',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-CL8E5H565T',
};

// Initialize Firebase once
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Analytics only in browser AND only after explicit user consent (DPDP Act 2023/2025)
let analytics: ReturnType<typeof getAnalytics> | undefined;

function initConsentedAnalytics() {
  if (typeof window === 'undefined' || analytics) return;
  try {
    const consent = localStorage.getItem('ds_cookie_consent');
    if (consent !== 'accepted') return;
    isSupported().then((supported) => {
      if (supported && !analytics) {
        analytics = getAnalytics(app);
      }
    });
  } catch {
    // ignore storage errors
  }
}

if (typeof window !== 'undefined') {
  initConsentedAnalytics();
  window.addEventListener('ds:consent-change', initConsentedAnalytics);
}

export { auth, db, storage, app, analytics };
