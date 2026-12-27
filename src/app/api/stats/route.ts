import { NextResponse, NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { requireAuth } from '@/lib/auth-utils';

export async function GET() {
  if (!adminDb) {
    return NextResponse.json({
      available: false,
      happyStudents: null,
      resumesCreated: null,
      supportLocations: null,
      successfulPlacements: null,
      weeklyActivities: null,
      supportSessions: null,
      message: 'Not enough data yet — analytics database is not configured.',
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
      happyStudents: typeof totalUsers === 'number' ? totalUsers : null,
      resumesCreated: typeof data?.resumesCreated === 'number' ? data.resumesCreated : 0,
      supportLocations: typeof data?.supportLocations === 'number' ? data.supportLocations : null,
      successfulPlacements: typeof data?.successfulPlacements === 'number' ? data.successfulPlacements : null,
      weeklyActivities: typeof data?.weeklyActivities === 'number' ? data.weeklyActivities : null,
      supportSessions: typeof data?.supportSessions === 'number' ? data.supportSessions : null,
    });
  } catch (error: unknown) {
    console.error('[API Stats] Error fetching real metrics:', error);
    return NextResponse.json(
      {
        available: false,
        happyStudents: null,
        resumesCreated: null,
        supportLocations: null,
        successfulPlacements: null,
        weeklyActivities: null,
        supportSessions: null,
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
