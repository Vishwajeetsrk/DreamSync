import { NextRequest, NextResponse } from 'next/server';
import { getConnectorsCatalog } from '@/lib/connectors';
import { verifyRequestCaller } from '@/lib/auth-utils';

export async function GET(req: NextRequest) {
  const caller = await verifyRequestCaller(req);
  const isAdmin = caller?.role === 'admin' || caller?.role === 'super_admin';

  // Never leak env var names or internal redirect details to unauthenticated public callers
  const connectors = getConnectorsCatalog().map((c) => {
    if (isAdmin) return c;
    return {
      id: c.id,
      name: c.name,
      category: c.category,
      description: c.description,
      status: c.status,
      detail: c.status === 'NOT_CONFIGURED' ? 'Integration not configured' : c.detail,
    };
  });

  return NextResponse.json({ connectors });
}
