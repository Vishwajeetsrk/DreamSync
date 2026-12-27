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
  providers: string[];
  createdAt: string | null;
}

const PatchUserSchema = z.object({
  userId: z.string().min(1).max(128),
  name: z.string().trim().min(1).max(120).optional(),
  email: z.string().trim().email().max(160).optional(),
  role: z.enum(['user', 'creator', 'admin', 'super_admin']).optional(),
  suspended: z.boolean().optional(),
  grantCredits: z.number().int().min(1).max(10000).optional(),
});

const PostUserActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    email: z.string().trim().email('Please enter a valid email address').max(160),
    name: z.string().trim().max(120).optional(),
    role: z.enum(['user', 'creator', 'admin', 'super_admin']).optional(),
    password: z.string().min(6, 'Password must be at least 6 characters').max(128).optional().or(z.literal('')),
  }),
  z.object({
    action: z.literal('merge'),
    primaryUserId: z.string().min(1).max(128),
    secondaryUserId: z.string().min(1).max(128),
  }),
  z.object({
    action: z.literal('reset_password'),
    userId: z.string().min(1).max(128),
    email: z.string().trim().email().optional().nullable(),
    newPassword: z.string().min(6, 'Password must be at least 6 characters').max(128).optional().or(z.literal('')),
  }),
]);

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const { searchParams } = new URL(req.url);
  const query = (searchParams.get('q') || '').trim().toLowerCase();

  const usersMap = new Map<string, AdminUserRecord>();
  const authEmailByUid = new Map<string, { email: string | null; name: string | null; providers: string[]; disabled: boolean; createdAt: string | null }>();
  const sources: string[] = [];

  const mapProviderLabel = (providerId: string): string => {
    if (providerId.includes('google')) return 'Google';
    if (providerId.includes('github')) return 'GitHub';
    if (providerId.includes('password')) return 'Email';
    return providerId;
  };

  // 0. Load Firebase Auth directory FIRST so every Firestore doc gets its real email & providers
  try {
    if (adminAuth) {
      const list = await adminAuth.listUsers(200);
      sources.push('firebase');
      for (const u of list.users) {
        const providers = (u.providerData || []).map((p) => mapProviderLabel(p.providerId));
        authEmailByUid.set(u.uid, {
          email: u.email ?? null,
          name: u.displayName ?? null,
          providers: providers.length ? Array.from(new Set(providers)) : ['Email'],
          disabled: Boolean(u.disabled),
          createdAt: u.metadata?.creationTime ?? null,
        });
      }
    }
  } catch (err) {
    console.warn('[Admin Users] Firebase Auth listUsers error:', err);
  }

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
          const authInfo = authEmailByUid.get(id);
          usersMap.set(id, {
            id,
            email: row.email ?? authInfo?.email ?? null,
            name: row.display_name ?? authInfo?.name ?? null,
            role: (row.role as UserRole) || 'user',
            suspended: Boolean(authInfo?.disabled),
            creditBalance: credits.balance,
            usedThisMonth: credits.usedThisMonth,
            source: 'supabase',
            providers: authInfo?.providers || [],
            createdAt: row.created_at ?? authInfo?.createdAt ?? null,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[Admin Users] Supabase query error:', err);
  }

  // 2. Firebase Firestore users via Admin SDK (enriched with Firebase Auth email/providers)
  try {
    if (adminDb) {
      const snap = await adminDb.collection('users').limit(200).get();
      if (!sources.includes('firebase')) sources.push('firebase');
      for (const doc of snap.docs) {
        const data = doc.data();
        const authInfo = authEmailByUid.get(doc.id);
        const existing = usersMap.get(doc.id);
        const docProviders: string[] = Array.isArray(data.merged_providers) ? data.merged_providers : [];
        if (existing) {
          usersMap.set(doc.id, {
            ...existing,
            email: existing.email || data.email || authInfo?.email || null,
            name: existing.name || data.name || authInfo?.name || null,
            role: existing.role === 'user' && data.role ? (data.role as UserRole) : existing.role,
            providers: Array.from(new Set([...(existing.providers || []), ...(authInfo?.providers || []), ...docProviders])),
          });
          continue;
        }
        const credits = await getCreditAccount(doc.id);
        usersMap.set(doc.id, {
          id: doc.id,
          email: data.email ?? authInfo?.email ?? null,
          name: data.name ?? authInfo?.name ?? null,
          role: (data.role as UserRole) || 'user',
          suspended: Boolean(data.suspended || authInfo?.disabled),
          creditBalance: credits.balance,
          usedThisMonth: credits.usedThisMonth,
          source: 'firebase',
          providers: Array.from(new Set([...(authInfo?.providers || []), ...docProviders])),
          createdAt: data.created_at ?? authInfo?.createdAt ?? null,
        });
      }
    }
  } catch (err) {
    console.warn('[Admin Users] Firestore query error:', err);
  }

  // 3. Add any remaining Firebase Auth users not yet present in Firestore or Supabase
  for (const [uid, info] of authEmailByUid.entries()) {
    if (usersMap.has(uid)) continue;
    const credits = await getCreditAccount(uid);
    usersMap.set(uid, {
      id: uid,
      email: info.email,
      name: info.name,
      role: 'user',
      suspended: info.disabled,
      creditBalance: credits.balance,
      usedThisMonth: credits.usedThisMonth,
      source: 'firebase',
      providers: info.providers,
      createdAt: info.createdAt,
    });
  }

  // 4. Deduplicate/merge records sharing the same normalized email (Google + GitHub + Email -> 1 row)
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
      providers: Array.from(new Set([...(existing.providers || []), ...(record.providers || [])])),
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

  const { userId, name, email, role, suspended, grantCredits: creditAmount } = parsed.data;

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
  const fsUpdates: Record<string, unknown> = {};
  const sbUpdates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  const authUpdates: Record<string, unknown> = {};

  if (name) {
    fsUpdates.name = name;
    sbUpdates.display_name = name;
    authUpdates.displayName = name;
    updates.name = name;
  }

  if (email) {
    fsUpdates.email = email.toLowerCase();
    sbUpdates.email = email.toLowerCase();
    authUpdates.email = email.toLowerCase();
    updates.email = email.toLowerCase();
  }

  if (role) {
    fsUpdates.role = role;
    sbUpdates.role = role;
    updates.role = role;
  }

  if (typeof suspended === 'boolean') {
    fsUpdates.suspended = suspended;
    authUpdates.disabled = suspended;
    updates.suspended = suspended;
  }

  if (Object.keys(sbUpdates).length > 1) {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      await supabaseAdmin.from('profiles').update(sbUpdates).eq('uid', userId);
    }
  }

  if (Object.keys(fsUpdates).length > 0 && adminDb) {
    await adminDb.collection('users').doc(userId).set(fsUpdates, { merge: true });
  }

  if (Object.keys(authUpdates).length > 0 && adminAuth) {
    await adminAuth.updateUser(userId, authUpdates).catch((err) => {
      console.warn('[Admin Users PATCH] Auth update warning:', err?.message);
    });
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

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const raw = await req.json().catch(() => null);
  const parsed = PostUserActionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid input' },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // 1. CREATE USER (only email required!)
  if (data.action === 'create') {
    const email = data.email.toLowerCase();
    const displayName = data.name || email.split('@')[0];
    const role: UserRole = data.role || 'user';

    if ((role === 'admin' || role === 'super_admin') && admin.caller.role !== 'super_admin') {
      return NextResponse.json(
        { error: 'Only super_admin can create admin or super_admin users.' },
        { status: 403 }
      );
    }

    if (!adminAuth) {
      return NextResponse.json(
        { error: 'Firebase Admin Auth is not configured.' },
        { status: 503 }
      );
    }

    try {
      const created = await adminAuth.createUser({
        email,
        displayName,
        ...(data.password ? { password: data.password } : {}),
        emailVerified: false,
      });

      if (adminDb) {
        await adminDb.collection('users').doc(created.uid).set(
          {
            name: displayName,
            email,
            role,
            suspended: false,
            created_at: new Date().toISOString(),
          },
          { merge: true }
        );
      }

      const supabaseAdmin = getSupabaseAdmin();
      if (supabaseAdmin) {
        await supabaseAdmin
          .from('profiles')
          .upsert({ uid: created.uid, email, display_name: displayName, role }, { onConflict: 'uid' });
      }

      let resetLink: string | null = null;
      if (!data.password) {
        resetLink = await adminAuth.generatePasswordResetLink(email).catch(() => null);
      }

      await logAdminAudit({
        actorId: admin.caller.uid,
        actorEmail: admin.caller.email,
        action: 'user.created',
        entity: `user:${created.uid}`,
        metadata: { email, role, displayName },
      });

      return NextResponse.json({
        success: true,
        user: { id: created.uid, email, name: displayName, role },
        resetLink,
      }, { status: 201 });
    } catch (err: any) {
      if (err?.code === 'auth/email-already-exists') {
        return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 409 });
      }
      return NextResponse.json({ error: err?.message || 'Failed to create user.' }, { status: 500 });
    }
  }

  // 2. MERGE TWO USERS (secondary -> primary)
  if (data.action === 'merge') {
    const { primaryUserId, secondaryUserId } = data;
    if (primaryUserId === secondaryUserId) {
      return NextResponse.json({ error: 'Cannot merge a user into themselves.' }, { status: 400 });
    }

    const roleRank: Record<UserRole, number> = { super_admin: 3, admin: 2, creator: 1, user: 0 };
    const mapProvider = (id: string) =>
      id.includes('google') ? 'Google' : id.includes('github') ? 'GitHub' : id.includes('password') ? 'Email' : id;

    let primaryData: Record<string, any> = {};
    let secondaryData: Record<string, any> = {};

    if (adminDb) {
      const [pSnap, sSnap] = await Promise.all([
        adminDb.collection('users').doc(primaryUserId).get(),
        adminDb.collection('users').doc(secondaryUserId).get(),
      ]);
      primaryData = pSnap.data() || {};
      secondaryData = sSnap.data() || {};
    }

    let pProviders: string[] = Array.isArray(primaryData.merged_providers) ? primaryData.merged_providers : [];
    let sProviders: string[] = Array.isArray(secondaryData.merged_providers) ? secondaryData.merged_providers : [];
    let pEmail = primaryData.email || null;
    let sEmail = secondaryData.email || null;
    let pName = primaryData.name || null;
    let sName = secondaryData.name || null;

    if (adminAuth) {
      const [pAuth, sAuth] = await Promise.all([
        adminAuth.getUser(primaryUserId).catch(() => null),
        adminAuth.getUser(secondaryUserId).catch(() => null),
      ]);
      if (pAuth) {
        pEmail = pEmail || pAuth.email || null;
        pName = pName || pAuth.displayName || null;
        pProviders = [...pProviders, ...(pAuth.providerData || []).map((p) => mapProvider(p.providerId))];
      }
      if (sAuth) {
        sEmail = sEmail || sAuth.email || null;
        sName = sName || sAuth.displayName || null;
        sProviders = [...sProviders, ...(sAuth.providerData || []).map((p) => mapProvider(p.providerId))];
      }
    }

    const pRole = (primaryData.role as UserRole) || 'user';
    const sRole = (secondaryData.role as UserRole) || 'user';
    const mergedRole: UserRole = roleRank[sRole] > roleRank[pRole] ? sRole : pRole;
    const mergedProviders = Array.from(new Set([...pProviders, ...sProviders].filter(Boolean)));
    const mergedUids = Array.from(
      new Set([...(Array.isArray(primaryData.merged_uids) ? primaryData.merged_uids : []), secondaryUserId])
    );

    if (adminDb) {
      await adminDb.collection('users').doc(primaryUserId).set(
        {
          name: pName || sName || 'Unnamed',
          ...(pEmail || sEmail ? { email: (pEmail || sEmail).toLowerCase() } : {}),
          role: mergedRole,
          merged_providers: mergedProviders,
          merged_uids: mergedUids,
          updated_at: new Date().toISOString(),
        },
        { merge: true }
      );
      await adminDb.collection('users').doc(secondaryUserId).delete().catch(() => {});
    }

    // Delete secondary from Supabase & Firebase Auth so duplicate never returns
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      await supabaseAdmin.from('profiles').delete().eq('uid', secondaryUserId);
    }
    if (adminAuth && secondaryUserId !== admin.caller.uid) {
      await adminAuth.deleteUser(secondaryUserId).catch(() => {});
    }

    await logAdminAudit({
      actorId: admin.caller.uid,
      actorEmail: admin.caller.email,
      action: 'user.merged',
      entity: `user:${primaryUserId}`,
      metadata: { secondaryUserId, mergedProviders, mergedRole },
    });

    return NextResponse.json({
      success: true,
      primaryUserId,
      secondaryUserId,
      mergedProviders,
    });
  }

  // 3. RESET PASSWORD (set directly OR generate Firebase reset link)
  if (data.action === 'reset_password') {
    if (!adminAuth) {
      return NextResponse.json({ error: 'Firebase Admin Auth is not configured.' }, { status: 503 });
    }

    if (data.newPassword) {
      try {
        await adminAuth.updateUser(data.userId, { password: data.newPassword });
        await logAdminAudit({
          actorId: admin.caller.uid,
          actorEmail: admin.caller.email,
          action: 'user.password_set',
          entity: `user:${data.userId}`,
        });
        return NextResponse.json({ success: true, mode: 'set' });
      } catch (err: any) {
        return NextResponse.json({ error: err?.message || 'Failed to update password.' }, { status: 500 });
      }
    }

    try {
      const authUser = await adminAuth.getUser(data.userId).catch(() => null);
      const targetEmail = data.email || authUser?.email;
      if (!targetEmail) {
        return NextResponse.json(
          { error: 'This user has no email address on file. Enter a new password directly or edit their email first.' },
          { status: 400 }
        );
      }
      const resetLink = await adminAuth.generatePasswordResetLink(targetEmail);
      await logAdminAudit({
        actorId: admin.caller.uid,
        actorEmail: admin.caller.email,
        action: 'user.password_reset_link',
        entity: `user:${data.userId}`,
        metadata: { email: targetEmail },
      });
      return NextResponse.json({ success: true, mode: 'link', resetLink, email: targetEmail });
    } catch (err: any) {
      return NextResponse.json({ error: err?.message || 'Failed to generate reset link.' }, { status: 500 });
    }
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
  }
  if (userId === admin.caller.uid) {
    return NextResponse.json({ error: 'You cannot delete your own admin account from here.' }, { status: 400 });
  }

  if (adminDb) {
    await adminDb.collection('users').doc(userId).delete().catch(() => {});
  }
  const supabaseAdmin = getSupabaseAdmin();
  if (supabaseAdmin) {
    await supabaseAdmin.from('profiles').delete().eq('uid', userId);
  }
  if (adminAuth) {
    await adminAuth.deleteUser(userId).catch(() => {});
  }

  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: 'user.deleted',
    entity: `user:${userId}`,
  });

  return NextResponse.json({ success: true, deletedUserId: userId });
}
