/**
 * DreamSync Secure OAuth & External Connectors Layer
 * - Distinguishes honest states: CONNECTED, EXPIRED, NOT_CONFIGURED, FAILING
 * - Never reports CONNECTED simply because env keys exist
 * - HMAC-SHA256 CSRF state signing/verification
 * - Least-privilege scopes & strict per-user isolation
 */

import crypto from 'crypto';
import { getCanonicalOrigin } from '@/lib/auth-utils';

export type ConnectorStatus = 'CONNECTED' | 'EXPIRED' | 'NOT_CONFIGURED' | 'FAILING' | 'DISCONNECTED';

export interface ConnectorDescriptor {
  id: 'google-drive' | 'github' | 'linkedin' | 'email-resend' | 'redis' | 'supabase';
  name: string;
  category: 'oauth' | 'storage' | 'email' | 'database' | 'cache';
  description: string;
  requiredEnvVars: string[];
  configured: boolean;
  scopes: string[];
  redirectUri?: string;
  status: ConnectorStatus;
  detail: string;
}

function getStateSecret(): string {
  return process.env.NEXTAUTH_SECRET || process.env.CONNECTOR_STATE_SECRET || '';
}

/**
 * Creates a signed CSRF state token bound to a specific user and connector.
 */
export function signOAuthState(userId: string, connectorId: string): string {
  const secret = getStateSecret();
  if (!secret) {
    throw new Error('NEXTAUTH_SECRET is required to sign OAuth state tokens.');
  }
  const payload = JSON.stringify({
    uid: userId,
    cid: connectorId,
    nonce: crypto.randomBytes(12).toString('hex'),
    iat: Date.now(),
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

/**
 * Verifies a signed CSRF state token and enforces max age (10 minutes).
 */
export function verifyOAuthState(
  token: string,
  expectedUserId: string,
  expectedConnectorId: string,
  maxAgeMs: number = 10 * 60_000
): { ok: boolean; error?: string } {
  const secret = getStateSecret();
  if (!secret) return { ok: false, error: 'State signing secret not configured.' };

  const parts = token.split('.');
  if (parts.length !== 2) return { ok: false, error: 'Malformed state token.' };

  const [encoded, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: 'Invalid state signature.' };
  }

  try {
    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      uid: string;
      cid: string;
      iat: number;
    };
    if (data.uid !== expectedUserId) return { ok: false, error: 'State user mismatch.' };
    if (data.cid !== expectedConnectorId) return { ok: false, error: 'State connector mismatch.' };
    if (Date.now() - data.iat > maxAgeMs) return { ok: false, error: 'State token expired.' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Corrupt state payload.' };
  }
}

/**
 * Returns honest connector metadata and configuration state.
 * OAuth connectors only show CONNECTED when a verified per-user token exists and is valid.
 */
export function getConnectorsCatalog(userConnectedIds: Set<string> = new Set()): ConnectorDescriptor[] {
  const origin = getCanonicalOrigin();

  const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const githubConfigured = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
  const linkedinConfigured = Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
  const resendConfigured = Boolean(process.env.RESEND_API_KEY);
  const redisConfigured = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
  const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

  return [
    {
      id: 'google-drive',
      name: 'Google Drive (Project Files)',
      category: 'oauth',
      description: 'Isolated per-user folder storage using least-privilege drive.file scope.',
      requiredEnvVars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
      configured: googleConfigured,
      scopes: ['openid', 'email', 'https://www.googleapis.com/auth/drive.file'],
      redirectUri: `${origin}/api/auth/callback/google`,
      status: !googleConfigured
        ? 'NOT_CONFIGURED'
        : userConnectedIds.has('google-drive')
          ? 'CONNECTED'
          : 'DISCONNECTED',
      detail: !googleConfigured
        ? 'Integration not configured — missing Google OAuth env credentials.'
        : userConnectedIds.has('google-drive')
          ? 'Active per-user connection verified.'
          : 'Ready to connect. No active user token yet.',
    },
    {
      id: 'github',
      name: 'GitHub',
      category: 'oauth',
      description: 'Import public profile & repositories for portfolio generation.',
      requiredEnvVars: ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'],
      configured: githubConfigured,
      scopes: ['read:user'],
      redirectUri: `${origin}/api/auth/callback/github`,
      status: !githubConfigured
        ? 'NOT_CONFIGURED'
        : userConnectedIds.has('github')
          ? 'CONNECTED'
          : 'DISCONNECTED',
      detail: !githubConfigured
        ? 'Integration not configured — missing GitHub OAuth env credentials.'
        : userConnectedIds.has('github')
          ? 'Active per-user connection verified.'
          : 'Ready to connect. No active user token yet.',
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      category: 'oauth',
      description: 'Sync basic profile data for resume & headline optimization.',
      requiredEnvVars: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
      configured: linkedinConfigured,
      scopes: ['openid', 'profile', 'email'],
      redirectUri: `${origin}/api/auth/callback/linkedin`,
      status: !linkedinConfigured
        ? 'NOT_CONFIGURED'
        : userConnectedIds.has('linkedin')
          ? 'CONNECTED'
          : 'DISCONNECTED',
      detail: !linkedinConfigured
        ? 'Integration not configured — missing LinkedIn OAuth env credentials.'
        : userConnectedIds.has('linkedin')
          ? 'Active per-user connection verified.'
          : 'Ready to connect. No active user token yet.',
    },
    {
      id: 'email-resend',
      name: 'Email (Resend)',
      category: 'email',
      description: 'Transactional notifications, receipts, and support confirmations.',
      requiredEnvVars: ['RESEND_API_KEY'],
      configured: resendConfigured,
      scopes: [],
      status: resendConfigured ? 'DISCONNECTED' : 'NOT_CONFIGURED',
      detail: resendConfigured
        ? 'Env key detected — run live health ping in Admin Fix Center to verify delivery.'
        : 'Integration not configured — RESEND_API_KEY missing.',
    },
    {
      id: 'redis',
      name: 'Upstash Redis',
      category: 'cache',
      description: 'Distributed rate limiting, AI caching, and credit ledger backing store.',
      requiredEnvVars: ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
      configured: redisConfigured,
      scopes: [],
      status: redisConfigured ? 'DISCONNECTED' : 'NOT_CONFIGURED',
      detail: redisConfigured
        ? 'Env keys detected — run live ping in Admin Fix Center to verify connectivity.'
        : 'Integration not configured — running bounded in-memory fallback.',
    },
    {
      id: 'supabase',
      name: 'Supabase Database',
      category: 'database',
      description: 'Primary relational store with strict Row-Level Security (RLS).',
      requiredEnvVars: ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'],
      configured: supabaseConfigured,
      scopes: [],
      status: supabaseConfigured ? 'DISCONNECTED' : 'NOT_CONFIGURED',
      detail: supabaseConfigured
        ? 'Env keys detected — run live ping in Admin Fix Center to verify connectivity.'
        : 'Integration not configured — missing Supabase URL or service-role key.',
    },
  ];
}
