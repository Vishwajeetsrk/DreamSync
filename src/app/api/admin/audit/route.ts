import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-utils';
import { getAdminAuditLogs } from '@/lib/admin-audit';
import { getRecentCreditAlerts } from '@/lib/ai-credits';

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const logs = await getAdminAuditLogs(100);
  const creditAlerts = getRecentCreditAlerts();

  return NextResponse.json({ logs, creditAlerts });
}
