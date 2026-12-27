import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin, type UserRole } from '@/lib/auth-utils';
import { getSupabaseAdmin } from '@/lib/supabase';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { getCreditAccount, grantCredits } from '@/lib/ai-credits';
import { logAdminAudit } from '@/lib/admin-audit';

export interface AdminUserRecord {
  id: string;
  email: string | null;
  name: string | null;
  role: UserRole;
  suspended: boolean;
  creditBalance: number;
  usedThisMonth: number;
  source: 'supabase' | 'firebase';
  createdAt: string | null;
}

const PatchUserSchema = z.object({
  userId: z.string().min(1).max(128),
  role: z.enum(['user', 'creator', 'admin', 'super_admin']).optional(),
  suspended: z.boolean().optional(),
  grantCredits: z.number().int().min(1).max(10000).optional(),
});

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const { searchParams } = new URL(req.url);
  const query = (searchParams.get('q') || '').trim().toLowerCase();

  const usersMap = new Map<string, AdminUserRecord>();
  const sources: string[] = [];

  // 1. Supabase profiles via privileged service_role client
  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from('profiles')
        .select('uid, email, display_name, role, created_at')
        .order('created_at', { ascending: false })
        .limit(200);

      if (!error && Array.isArray(data)) {
        sources.push('supabase');
        for (const row of data) {
          const id = String(row.uid);
          const credits = await getCreditAccount(id);
          usersMap.set(id, {
            id,
            email: row.email ?? null,
            name: row.display_name ?? null,
            role: (row.role as UserRole) || 'user',
            suspended: false,
            creditBalance: credits.balance,
            usedThisMonth: credits.usedThisMonth,
            source: 'supabase',
            createdAt: row.created_at ?? null,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[Admin Users] Supabase query error:', err);
  }

  // 2. Firebase Firestore users via Admin SDK
  try {
    if (adminDb) {
      const snap = await adminDb.collection('users').limit(200).get();
      sources.push('firebase');
      for (const doc of snap.docs) {
        if (usersMap.has(doc.id)) continue;
        const data = doc.data();
        const credits = await getCreditAccount(doc.id);
        usersMap.set(doc.id, {
          id: doc.id,
          email: data.email ?? null,
          name: data.name ?? null,
          role: (data.role as UserRole) || 'user',
          suspended: Boolean(data.suspended),
          creditBalance: credits.balance,
          usedThisMonth: credits.usedThisMonth,
          source: 'firebase',
          createdAt: data.created_at ?? null,
        });
      }
    }
  } catch (err) {
    console.warn('[Admin Users] Firestore query error:', err);
  }

  // 3. Firebase Auth user directory via Admin SDK (shows all real registered users)
  try {
    if (adminAuth) {
      const list = await adminAuth.listUsers(200);
      if (!sources.includes('firebase')) sources.push('firebase');
      for (const u of list.users) {
        if (usersMap.has(u.uid)) continue;
        const credits = await getCreditAccount(u.uid);
        usersMap.set(u.uid, {
          id: u.uid,
          email: u.email ?? null,
          name: u.displayName ?? null,
          role: 'user',
          suspended: Boolean(u.disabled),
          creditBalance: credits.balance,
          usedThisMonth: credits.usedThisMonth,
          source: 'firebase',
          createdAt: u.metadata?.creationTime ?? null,
        });
      }
    }
  } catch (err) {
    console.warn('[Admin Users] Firebase Auth listUsers error:', err);
  }

  // Deduplicate/merge duplicate records that share the same normalized email
  // (e.g., same user signed in via Google, GitHub, Email/Password, or NextAuth doc ID)
  const roleRank: Record<UserRole, number> = { super_admin: 3, admin: 2, creator: 1, user: 0 };
  const mergedByIdentity = new Map<string, AdminUserRecord>();
  for (const record of usersMap.values()) {
    const key = record.email ? `email:${record.email.trim().toLowerCase()}` : `uid:${record.id}`;
    const existing = mergedByIdentity.get(key);
    if (!existing) {
      mergedByIdentity.set(key, record);
      continue;
    }
    mergedByIdentity.set(key, {
      ...existing,
      name: existing.name || record.name,
      role: roleRank[record.role] > roleRank[existing.role] ? record.role : existing.role,
      creditBalance: Math.max(existing.creditBalance, record.creditBalance),
      usedThisMonth: Math.max(existing.usedThisMonth, record.usedThisMonth),
      suspended: existing.suspended && record.suspended,
    });
  }

  let users = Array.from(mergedByIdentity.values());
  if (query) {
    users = users.filter(
      (u) =>
        (u.email || '').toLowerCase().includes(query) ||
        (u.name || '').toLowerCase().includes(query) ||
        u.id.toLowerCase().includes(query)
    );
  }

  return NextResponse.json({
    users,
    sources,
    configured: sources.length > 0,
    message:
      sources.length === 0
        ? 'No user database connected yet. Configure Firebase Admin or run Supabase SQL migration.'
        : undefined,
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const raw = await req.json().catch(() => null);
  const parsed = PatchUserSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid input', details: parsed.error.issues[0]?.message },
      { status: 400 }
    );
  }

  const { userId, role, suspended, grantCredits: creditAmount } = parsed.data;

  // Prevent demoting self accidentally
  if (userId === admin.caller.uid && role && role !== admin.caller.role) {
    return NextResponse.json(
      { error: 'You cannot change your own role from this panel.' },
      { status: 400 }
    );
  }

  // Only super_admin may grant admin / super_admin roles
  if ((role === 'admin' || role === 'super_admin') && admin.caller.role !== 'super_admin') {
    return NextResponse.json(
      { error: 'Only super_admin can assign admin or super_admin roles.' },
      { status: 403 }
    );
  }

  const updates: Record<string, unknown> = {};

  if (role) {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      await supabaseAdmin.from('profiles').update({ role, updated_at: new Date().toISOString() }).eq('uid', userId);
    }
    if (adminDb) {
      await adminDb.collection('users').doc(userId).set({ role }, { merge: true });
    }
    updates.role = role;
  }

  if (typeof suspended === 'boolean') {
    if (adminDb) {
      await adminDb.collection('users').doc(userId).set({ suspended }, { merge: true });
    }
    updates.suspended = suspended;
  }

  let updatedCredits = null;
  if (typeof creditAmount === 'number' && creditAmount > 0) {
    updatedCredits = await grantCredits(userId, creditAmount);
    updates.grantedCredits = creditAmount;
  }

  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: 'user.updated',
    entity: `user:${userId}`,
    metadata: updates,
  });

  return NextResponse.json({
    success: true,
    userId,
    updates,
    credits: updatedCredits,
  });
}
