import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-utils';
import { pingRedis } from '@/lib/ratelimit';
import { pingSupabase } from '@/lib/supabase';
import { adminDb, firebaseAdminInitError } from '@/lib/firebase-admin';
import { getAIProviderHealth } from '@/lib/ai';
import { getConnectorsCatalog } from '@/lib/connectors';
import { getRecentCreditAlerts } from '@/lib/ai-credits';
import { logAdminAudit } from '@/lib/admin-audit';

export type IssueSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface DiagnosticIssue {
  id: string;
  severity: IssueSeverity;
  service: string;
  title: string;
  cause: string;
  impact: string;
  remediation: string;
}

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const [redisHealth, supabaseHealth] = await Promise.all([pingRedis(), pingSupabase()]);

  let firebaseHealth: { ok: boolean; configured: boolean; latencyMs: number; error?: string };
  if (!adminDb) {
    firebaseHealth = {
      ok: false,
      configured: false,
      latencyMs: 0,
      error: firebaseAdminInitError || 'FIREBASE_PROJECT_ID / CLIENT_EMAIL / PRIVATE_KEY missing',
    };
  } else {
    const start = Date.now();
    try {
      await adminDb.collection('stats').doc('global').get();
      firebaseHealth = { ok: true, configured: true, latencyMs: Date.now() - start };
    } catch (err: unknown) {
      firebaseHealth = {
        ok: false,
        configured: true,
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  const aiProviders = getAIProviderHealth();
  const connectors = getConnectorsCatalog();
  const creditAlerts = getRecentCreditAlerts();

  const issues: DiagnosticIssue[] = [];

  if (!supabaseHealth.configured) {
    issues.push({
      id: 'supabase-missing-env',
      severity: 'HIGH',
      service: 'Supabase Database',
      title: 'Supabase admin credentials not configured',
      cause: supabaseHealth.error || 'Missing env vars',
      impact: 'Relational queries and immutable SQL audit logs are unavailable.',
      remediation: 'Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment settings.',
    });
  } else if (!supabaseHealth.ok) {
    issues.push({
      id: 'supabase-ping-fail',
      severity: 'CRITICAL',
      service: 'Supabase Database',
      title: 'Supabase health ping failed',
      cause: supabaseHealth.error || 'Connection error',
      impact: 'Database operations may fail for users and admins.',
      remediation: 'Verify Supabase project status, network access, and service-role key rotation.',
    });
  }

  if (!redisHealth.configured) {
    issues.push({
      id: 'redis-fallback',
      severity: 'MEDIUM',
      service: 'Upstash Redis',
      title: 'Redis not configured — using in-memory fallback',
      cause: redisHealth.error || 'Missing env vars',
      impact: 'Rate limits, AI cache, and credit ledger are local to each serverless instance.',
      remediation: 'Configure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.',
    });
  } else if (!redisHealth.ok) {
    issues.push({
      id: 'redis-ping-fail',
      severity: 'HIGH',
      service: 'Upstash Redis',
      title: 'Upstash Redis ping failed',
      cause: redisHealth.error || 'Timeout or auth failure',
      impact: 'System automatically fell back to bounded in-memory rate limiting.',
      remediation: 'Rotate or verify Upstash REST token and database health.',
    });
  }

  if (!firebaseHealth.configured) {
    issues.push({
      id: 'firebase-missing-env',
      severity: 'HIGH',
      service: 'Firebase Admin',
      title: 'Firebase Admin SDK not configured',
      cause: firebaseHealth.error || 'Missing env vars',
      impact: 'Server-side Firebase ID token verification and Firestore admin reads are offline.',
      remediation: 'Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.',
    });
  } else if (!firebaseHealth.ok) {
    issues.push({
      id: 'firebase-ping-fail',
      severity: 'CRITICAL',
      service: 'Firebase Admin',
      title: 'Firebase Firestore ping failed',
      cause: firebaseHealth.error || 'Permission or network error',
      impact: 'User stats and server-verified role lookups may fail.',
      remediation: 'Check IAM permissions for the Firebase service account.',
    });
  }

  const configuredAI = aiProviders.filter((p) => p.configured);
  if (configuredAI.length === 0) {
    issues.push({
      id: 'ai-no-providers',
      severity: 'CRITICAL',
      service: 'AI Gateway',
      title: 'No AI provider keys configured',
      cause: 'GROQ_API_KEY, GOOGLE_API_KEY, OPENAI_API_KEY, and OPENROUTER_API_KEY are all missing.',
      impact: 'All AI features (Resume, ATS, Roadmap, Ikigai, Agent, Serenity) are offline.',
      remediation: 'Configure at least one primary provider key (GROQ_API_KEY or GOOGLE_API_KEY recommended).',
    });
  } else {
    for (const p of aiProviders) {
      if (p.quotaAlert || p.rateLimitedCount > 0) {
        issues.push({
          id: `ai-quota-${p.name}`,
          severity: 'HIGH',
          service: `AI Provider (${p.name})`,
          title: `${p.name.toUpperCase()} hit rate/quota limit (${p.rateLimitedCount}x)`,
          cause: p.lastError || 'HTTP 429 / quota exhausted',
          impact: `Traffic automatically fails over to the next provider, which may add latency.`,
          remediation: `Upgrade quota or rotate the API key for ${p.name.toUpperCase()} in Vercel env vars.`,
        });
      } else if (p.configured && p.lastOk === false && p.lastError) {
        issues.push({
          id: `ai-error-${p.name}`,
          severity: 'HIGH',
          service: `AI Provider (${p.name})`,
          title: `${p.name.toUpperCase()} last call failed`,
          cause: p.lastError,
          impact: `Failover handled by remaining providers (${configuredAI.length} configured).`,
          remediation: `Verify API key validity and model access for ${p.name.toUpperCase()}.`,
        });
      }
    }
  }

  const resendConnector = connectors.find((c) => c.id === 'email-resend');
  if (resendConnector && !resendConnector.configured) {
    issues.push({
      id: 'email-not-configured',
      severity: 'LOW',
      service: 'Email (Resend)',
      title: 'Transactional email not configured',
      cause: 'RESEND_API_KEY is missing.',
      impact: 'Automated email confirmations and admin alert emails cannot be sent.',
      remediation: 'Add RESEND_API_KEY and verify your sending domain in Resend.',
    });
  }

  const severityOrder: Record<IssueSeverity, number> = {
    CRITICAL: 0,
    HIGH: 1,
    MEDIUM: 2,
    LOW: 3,
  };
  issues.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: 'health.diagnostic_run',
    entity: 'system:health',
    metadata: { issueCount: issues.length },
  });

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    services: {
      supabase: supabaseHealth,
      redis: redisHealth,
      firebase: firebaseHealth,
      aiProviders,
    },
    connectors,
    creditAlerts,
    issues,
  });
}
