'use client';

import {
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export type SocialProvider = 'google' | 'github';

function createProvider(providerName: SocialProvider) {
  if (providerName === 'google') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    return provider;
  }
  const provider = new GithubAuthProvider();
  provider.addScope('user:email');
  return provider;
}

/**
 * Safely ensures a Firestore user profile document exists without blocking auth success.
 */
export async function ensureUserProfileDoc(user: User): Promise<void> {
  try {
    const userDocRef = doc(db, 'users', user.uid);
    const userDocSnap = await getDoc(userDocRef);
    if (!userDocSnap.exists()) {
      await setDoc(userDocRef, {
        uid: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'User',
        email: user.email || '',
        avatar_url: user.photoURL || '',
        created_at: new Date().toISOString(),
        onboarding_complete: false,
      });
    }
  } catch (err) {
    // Non-fatal: AuthContext falls back cleanly if Firestore rules block client write
    console.warn('[SocialAuth] Profile doc sync skipped:', err);
  }
}

export function formatAuthError(err: unknown, providerName?: SocialProvider): string {
  const code = (err as { code?: string })?.code || '';
  const providerLabel = providerName === 'github' ? 'GitHub' : providerName === 'google' ? 'Google' : 'this provider';

  switch (code) {
    case 'auth/invalid-api-key':
      return 'Firebase API key is missing or invalid. Check NEXT_PUBLIC_FIREBASE_API_KEY in Vercel Environment Variables and redeploy.';
    case 'auth/popup-blocked':
      return `Your browser blocked the ${providerLabel} sign-in popup. Allow popups for this site or wait while we redirect you...`;
    case 'auth/popup-closed-by-user':
      return `${providerLabel} sign-in window was closed before completing.`;
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled. Please try again.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method (e.g., Google or Email/Password). Please sign in with that method first.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication. Add dreamssync.vercel.app under Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/operation-not-allowed':
      return `${providerLabel} sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method.`;
    case 'auth/network-request-failed':
      return 'Network error during sign-in. Check your connection and try again.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please try again or reset it.';
    case 'auth/user-not-found':
      return 'No account found with this email. Please sign up.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'You already have an account with this email. Please login instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later.';
    default:
      return (err as { message?: string })?.message || `Failed to sign in with ${providerLabel}. Please try again.`;
  }
}

/**
 * Completes a pending OAuth redirect sign-in on page mount (if any).
 */
export async function completeRedirectSignIn(): Promise<{ user: User | null; error?: string }> {
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      await ensureUserProfileDoc(result.user);
      return { user: result.user };
    }
    return { user: null };
  } catch (err: unknown) {
    return { user: null, error: formatAuthError(err) };
  }
}

/**
 * Forces full-page OAuth redirect sign-in (works even when popups are blocked by browser/extensions).
 */
export async function signInWithSocialRedirect(providerName: SocialProvider): Promise<void> {
  const provider = createProvider(providerName);
  await signInWithRedirect(auth, provider);
}

/**
 * Attempts Firebase popup sign-in directly inside the user click gesture (no prior awaits)
 * and automatically falls back to full-page redirect if popups are blocked.
 */
export async function signInWithSocial(
  providerName: SocialProvider
): Promise<{ status: 'signed_in'; user: User } | { status: 'redirecting' }> {
  const provider = createProvider(providerName);
  try {
    const result = await signInWithPopup(auth, provider);
    // Do not block auth completion on Firestore profile sync
    void ensureUserProfileDoc(result.user);
    return { status: 'signed_in', user: result.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return { status: 'redirecting' };
    }
    throw err;
  }
}
