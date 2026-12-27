import { NextResponse, NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { requireAuth } from '@/lib/auth-utils';
import { getSiteConfig } from '@/lib/site-config';

export async function GET() {
  const siteConfig = await getSiteConfig();
  const parseOverride = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = parseInt(trimmed, 10);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  if (!adminDb) {
    return NextResponse.json({
      available: Boolean(parseOverride(siteConfig.stats.supportLocations) !== null || parseOverride(siteConfig.stats.happyStudents) !== null),
      happyStudents: parseOverride(siteConfig.stats.happyStudents),
      resumesCreated: parseOverride(siteConfig.stats.resumesCreated),
      supportLocations: parseOverride(siteConfig.stats.supportLocations),
      successfulPlacements: parseOverride(siteConfig.stats.successfulPlacements),
      weeklyActivities: parseOverride(siteConfig.stats.weeklyActivities),
      activeMembers: parseOverride(siteConfig.stats.activeMembers),
    });
  }

  try {
    const usersSnapshot = await adminDb.collection('users').count().get();
    const totalUsers = usersSnapshot.data().count;

    const statsDocRef = adminDb.collection('stats').doc('global');
    const statsDocSnap = await statsDocRef.get();
    const data = statsDocSnap.exists ? statsDocSnap.data() : null;

    return NextResponse.json({
      available: true,
      happyStudents: parseOverride(siteConfig.stats.happyStudents) ?? (typeof totalUsers === 'number' ? totalUsers : null),
      resumesCreated: parseOverride(siteConfig.stats.resumesCreated) ?? (typeof data?.resumesCreated === 'number' ? data.resumesCreated : 0),
      supportLocations: parseOverride(siteConfig.stats.supportLocations) ?? (typeof data?.supportLocations === 'number' ? data.supportLocations : null),
      successfulPlacements: parseOverride(siteConfig.stats.successfulPlacements) ?? (typeof data?.successfulPlacements === 'number' ? data.successfulPlacements : null),
      weeklyActivities: parseOverride(siteConfig.stats.weeklyActivities) ?? (typeof data?.weeklyActivities === 'number' ? data.weeklyActivities : null),
      activeMembers: parseOverride(siteConfig.stats.activeMembers) ?? (typeof totalUsers === 'number' ? totalUsers : null),
    });
  } catch (error: unknown) {
    console.error('[API Stats] Error fetching real metrics:', error);
    return NextResponse.json(
      {
        available: false,
        happyStudents: parseOverride(siteConfig.stats.happyStudents),
        resumesCreated: parseOverride(siteConfig.stats.resumesCreated),
        supportLocations: parseOverride(siteConfig.stats.supportLocations),
        successfulPlacements: parseOverride(siteConfig.stats.successfulPlacements),
        weeklyActivities: parseOverride(siteConfig.stats.weeklyActivities),
        activeMembers: parseOverride(siteConfig.stats.activeMembers),
        message: 'Unable to fetch live metrics right now.',
      },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  if (!adminDb) {
    return NextResponse.json(
      { success: false, message: 'Database not configured' },
      { status: 503 }
    );
  }

  try {
    const statsDocRef = adminDb.collection('stats').doc('global');
    await adminDb.runTransaction(async (transaction) => {
      const sfDoc = await transaction.get(statsDocRef);
      if (!sfDoc.exists) {
        transaction.set(statsDocRef, { resumesCreated: 1 });
      } else {
        const newCount = (sfDoc.data()?.resumesCreated || 0) + 1;
        transaction.update(statsDocRef, { resumesCreated: newCount });
      }
    });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('[API Stats] Error incrementing resume count:', error);
    return NextResponse.json({ error: 'Failed to update metrics' }, { status: 500 });
  }
}
