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

/**
 * Resolves the caller's role from the database using privileged server-side clients.
 * Never trusts client-supplied role strings.
 */
export async function resolveUserRoleFromDB(uid: string, email: string | null): Promise<UserRole> {
  // 1. Check Supabase profiles/admin_roles via service-role client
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
    // Table may not exist yet; continue to Firestore check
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

  // 3. Explicit server env allowlist for bootstrapping super_admin
  if (email && ADMIN_EMAILS_ENV().includes(email.toLowerCase())) {
    return 'super_admin';
  }

  return 'user';
}

function isValidRole(value: string): value is UserRole {
  return value === 'user' || value === 'creator' || value === 'admin' || value === 'super_admin';
}

/**
 * Verifies the caller's identity from:
 *  1) Authorization: Bearer <firebase-id-token>
 *  2) NextAuth server session cookie
 * Never trusts client-supplied userId in query params or JSON body.
 */
export async function verifyRequestCaller(req: NextRequest): Promise<VerifiedCaller | null> {
  // 1. Check Firebase ID token in Authorization header
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token && adminAuth) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        const role = await resolveUserRoleFromDB(decoded.uid, decoded.email ?? null);
        return {
          uid: decoded.uid,
          email: decoded.email ?? null,
          name: decoded.name ?? null,
          role,
          provider: 'firebase',
        };
      } catch {
        // Invalid token
        return null;
      }
    }
  }

  // 2. Check NextAuth session cookie
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as { id?: string; email?: string | null; name?: string | null } | undefined;
    if (sessionUser?.email || sessionUser?.id) {
      const uid = sessionUser.id || sessionUser.email!.replace(/[^a-zA-Z0-9_-]/g, '_');
      const role = await resolveUserRoleFromDB(uid, sessionUser.email ?? null);
      return {
        uid,
        email: sessionUser.email ?? null,
        name: sessionUser.name ?? null,
        role,
        provider: 'next-auth',
      };
    }
  } catch {
    // Session unavailable
  }

  return null;
}

export async function requireAuth(req: NextRequest): Promise<{ caller: VerifiedCaller } | { response: NextResponse }> {
  const caller = await verifyRequestCaller(req);
  if (!caller) {
    return {
      response: NextResponse.json(
        { error: 'Unauthorized', message: 'Authentication required to access this resource.' },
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

/**
 * Validates that a redirect target is a safe relative path (prevents open redirects).
 */
export function getSafeRedirectPath(raw: string | null | undefined, fallback: string = '/dashboard'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}

/**
 * Resolves the canonical application origin URL from env vars (no hardcoded preview domains).
 */
export function getCanonicalOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'https://dreamssync.vercel.app')
  ).replace(/\/$/, '');
}
