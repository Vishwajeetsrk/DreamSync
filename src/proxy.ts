import { NextRequest, NextResponse } from 'next/server';
import { globalRateLimit, authRateLimit, toolRateLimit, uploadRateLimit } from './lib/ratelimit';

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = getClientIp(request);

  if (pathname.startsWith('/api/')) {
    // Upload endpoints
    if (pathname.startsWith('/api/resume-parse') || pathname.startsWith('/api/ats-advanced')) {
      const { success, limit, remaining, reset } = await uploadRateLimit.limit(`upload_${ip}`);
      if (!success) return rateLimitResponse(limit, remaining, reset, 'Upload rate limit exceeded. Please wait a few minutes.');
    } else if (
      pathname.startsWith('/api/roadmap') ||
      pathname.startsWith('/api/linkedin') ||
      pathname.startsWith('/api/career-agent') ||
      pathname.startsWith('/api/mental-health') ||
      pathname.startsWith('/api/ikigai') ||
      pathname.startsWith('/api/portfolio') ||
      pathname.startsWith('/api/resume')
    ) {
      const { success, limit, remaining, reset } = await toolRateLimit.limit(`tool_${ip}`);
      if (!success) return rateLimitResponse(limit, remaining, reset, 'AI Tool rate limit exceeded. Please try again in a minute.');
    } else if (pathname.startsWith('/api/auth/') && request.method === 'POST') {
      const { success, limit, remaining, reset } = await authRateLimit.limit(`auth_api_${ip}`);
      if (!success) return rateLimitResponse(limit, remaining, reset, 'Too many authentication attempts. Please try again in 15 minutes.');
    } else {
      const { success, limit, remaining, reset } = await globalRateLimit.limit(`global_${ip}`);
      if (!success) return rateLimitResponse(limit, remaining, reset, 'Global rate limit exceeded.');
    }
  }

  // Only rate-limit POST attempts to auth pages, never block GET page loads
  if ((pathname === '/login' || pathname === '/signup') && request.method === 'POST') {
    const { success, limit, remaining, reset } = await authRateLimit.limit(`auth_page_${ip}`);
    if (!success) return rateLimitResponse(limit, remaining, reset, 'Login attempt limit exceeded. Please try again in 15 minutes.');
  }

  return NextResponse.next();
}

function rateLimitResponse(limit: number, remaining: number, reset: number, customMessage: string) {
  return new NextResponse(
    JSON.stringify({ error: 'Too Many Requests', message: customMessage }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'X-RateLimit-Limit': limit.toString(),
        'X-RateLimit-Remaining': remaining.toString(),
        'X-RateLimit-Reset': reset.toString(),
      },
    }
  );
}

export const config = {
  matcher: ['/api/:path*', '/login', '/signup'],
};
