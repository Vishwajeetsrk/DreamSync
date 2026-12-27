import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/nextauth-options';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { getSupabaseAdmin } from '@/lib/supabase';

export type UserRole = 'user' | 'creator' | 'admin' | 'super_admin';

export interface VerifiedCaller {
  uid: string;
  email: string | null;
  name: string | null;
  role: UserRole;
  provider: 'firebase' | 'next-auth' | 'supabase';
}

const ADMIN_EMAILS_ENV = () =>
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

// Cached Google public X.509 certs for Firebase ID token RS256 verification
let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiry = 0;

async function getGoogleFirebaseCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < cachedCertsExpiry) {
    return cachedCerts;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public certs: HTTP ${res.status}`);
  }
  const cc = res.headers.get('cache-control') || '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) * 1000 : 3600_000;
  cachedCerts = (await res.json()) as Record<string, string>;
  cachedCertsExpiry = now + Math.max(60_000, maxAgeMs);
  return cachedCerts;
}

/**
 * Cryptographically verifies a Firebase ID token using Google's public X.509 certs
 * when the Firebase Admin SDK service-account private key isn't initialized yet.
 */
async function verifyFirebaseJwtPublic(token: string): Promise<{ uid: string; email: string | null; name: string | null } | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    user_id?: string;
    email?: string;
    name?: string;
    exp?: number;
    iat?: number;
  };

  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;

  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    'dreamsync-d153d';

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) return null;
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  const uid = payload.sub || payload.user_id;
  if (!uid) return null;

  try {
    const certs = await getGoogleFirebaseCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const isValid = verifier.verify(cert, Buffer.from(sigB64, 'base64url'));
    if (!isValid) return null;

    return {
      uid,
      email: payload.email ?? null,
      name: payload.name ?? null,
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the caller's role from the database using privileged server-side clients.
 * Never trusts client-supplied role strings.
 */
export async function resolveUserRoleFromDB(uid: string, email: string | null): Promise<UserRole> {
  // 0. Server-only env allowlist (never client-controlled) guarantees super_admin bootstrap
  // even when a user's existing DB row still has default role='user'.
  if (email && ADMIN_EMAILS_ENV().includes(email.toLowerCase())) {
    return 'super_admin';
  }

  // 1. Check Supabase profiles via service-role client
  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      const { data } = await supabaseAdmin
        .from('profiles')
        .select('role')
        .eq('uid', uid)
        .maybeSingle();
      if (data?.role && isValidRole(data.role)) {
        return data.role;
      }
    }
  } catch {
    // Table may not exist yet; continue
  }

  // 2. Check Firestore users/{uid} via Firebase Admin SDK
  try {
    if (adminDb) {
      const snap = await adminDb.collection('users').doc(uid).get();
      const role = snap.data()?.role;
      if (typeof role === 'string' && isValidRole(role)) {
        return role;
      }
    }
  } catch {
    // Firestore unavailable
  }

  return 'user';
}

function isValidRole(value: string): value is UserRole {
  return value === 'user' || value === 'creator' || value === 'admin' || value === 'super_admin';
}

export interface AuthCheckResult {
  caller: VerifiedCaller | null;
  reason?: string;
}

/**
 * Verifies the caller's identity from:
 *  1) Authorization: Bearer <firebase-id-token> (Admin SDK or RS256 public cert verification)
 *  2) NextAuth server session cookie
 * Never trusts client-supplied userId in query params or JSON body.
 */
export async function verifyRequestCallerDetailed(req: NextRequest): Promise<AuthCheckResult> {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (!token) {
      return { caller: null, reason: 'EMPTY_BEARER_TOKEN' };
    }

    if (adminAuth) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        const role = await resolveUserRoleFromDB(decoded.uid, decoded.email ?? null);
        return {
          caller: {
            uid: decoded.uid,
            email: decoded.email ?? null,
            name: decoded.name ?? null,
            role,
            provider: 'firebase',
          },
        };
      } catch (err) {
        console.warn('[AuthUtils] Admin SDK token verify failed, trying public RS256:', err instanceof Error ? err.message : err);
      }
    }

    // Fallback cryptographic RS256 verification when Firebase Admin isn't configured or fails
    const verified = await verifyFirebaseJwtPublic(token);
    if (verified) {
      const role = await resolveUserRoleFromDB(verified.uid, verified.email);
      return {
        caller: {
          uid: verified.uid,
          email: verified.email,
          name: verified.name,
          role,
          provider: 'firebase',
        },
      };
    }

    // Safe non-secret JWT claim inspection to explain why verification failed
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return { caller: null, reason: 'MALFORMED_JWT' };
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
        aud?: string;
        iss?: string;
        exp?: number;
      };
      const projectId =
        process.env.FIREBASE_PROJECT_ID?.trim() ||
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
        'dreamsync-d153d';
      if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) {
        return { caller: null, reason: 'TOKEN_EXPIRED' };
      }
      if (payload.aud !== projectId) {
        return { caller: null, reason: `AUD_MISMATCH (got=${payload.aud}, expected=${projectId})` };
      }
      if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
        return { caller: null, reason: 'ISS_MISMATCH' };
      }
      return { caller: null, reason: 'SIGNATURE_OR_CERT_FAILED' };
    } catch {
      return { caller: null, reason: 'JWT_PARSE_FAILED' };
    }
  }

  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as { id?: string; email?: string | null; name?: string | null } | undefined;
    if (sessionUser?.email || sessionUser?.id) {
      const uid = sessionUser.id || sessionUser.email!.replace(/[^a-zA-Z0-9_-]/g, '_');
      const role = await resolveUserRoleFromDB(uid, sessionUser.email ?? null);
      return {
        caller: {
          uid,
          email: sessionUser.email ?? null,
          name: sessionUser.name ?? null,
          role,
          provider: 'next-auth',
        },
      };
    }
  } catch {
    return { caller: null, reason: 'NEXTAUTH_SESSION_ERROR' };
  }

  return { caller: null, reason: 'NO_AUTH_HEADER_OR_SESSION' };
}

export async function verifyRequestCaller(req: NextRequest): Promise<VerifiedCaller | null> {
  const { caller } = await verifyRequestCallerDetailed(req);
  return caller;
}

export async function requireAuth(req: NextRequest): Promise<{ caller: VerifiedCaller } | { response: NextResponse }> {
  const { caller, reason } = await verifyRequestCallerDetailed(req);
  if (!caller) {
    return {
      response: NextResponse.json(
        {
          error: 'Unauthorized',
          code: reason || 'UNAUTHENTICATED',
          message: `Authentication required (${reason || 'UNAUTHENTICATED'}).`,
        },
        { status: 401 }
      ),
    };
  }
  return { caller };
}

export async function requireAdmin(req: NextRequest): Promise<{ caller: VerifiedCaller } | { response: NextResponse }> {
  const authResult = await requireAuth(req);
  if ('response' in authResult) return authResult;

  if (authResult.caller.role !== 'admin' && authResult.caller.role !== 'super_admin') {
    return {
      response: NextResponse.json(
        { error: 'Forbidden', message: 'Administrator privileges required.' },
        { status: 403 }
      ),
    };
  }
  return authResult;
}

export function getSafeRedirectPath(raw: string | null | undefined, fallback: string = '/dashboard'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}

export function getCanonicalOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'https://dreamssync.vercel.app')
  ).replace(/\/$/, '');
}
