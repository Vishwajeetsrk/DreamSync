/**
 * /api/career-agent
 * AI Career Agent — Expert Persona
 */

import { NextResponse, NextRequest } from 'next/server';
import { z } from 'zod';
import { callAI, parseJSON } from '@/lib/ai';
import { validateCareerInput } from '@/lib/aiGuard';
import { searchWeb } from '@/lib/serper';
import { verifyRequestCaller } from '@/lib/auth-utils';
import { getCreditAccount } from '@/lib/ai-credits';
import { buildDreamSyncGuidePrompt } from '@/lib/dreamsync-knowledge';
import { sanitizePromptInput } from '@/lib/security';

const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(2000),
});

const BodySchema = z.object({
  messages: z.array(MessageSchema).min(1).max(20),
  context: z.string().max(1000).optional(),
  mode: z.enum(['career', 'guide']).optional(),
  currentPath: z.string().max(200).optional(),
});

const LIVE_SEARCH_KEYWORDS =
  /\b(job|jobs|salary|salaries|live|hiring|latest|today|upcoming|future|trend|trends|next\s*year|2025|2026|2027|2028|news|update|scholarship|exam|deadline|govt|government|scheme|internship|course|apply|portal|link|official|website|recruitment|vacancy|opening)\b/i;

function sanitizeLinkUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const SYSTEM_PROMPT = `You are "AI Career Agent" — a high-efficiency career coach. You MUST follow the Direct Answer Protocol:

🎯 INTENT DETECTION RULES:
1. IF USER ASKS "ATS Score Check" or related:
   - Provide ONLY the direct button data.
   - Reply: "Use our professional ATS Score Check tool to verify your resume readiness."
   - jobLinks: [{ "platform": "Internal", "url": "/ats-check", "label": "ATS CHECK BUTTON", "summary": "Direct link to score analysis." }]
   - ZERO OTHER SECTIONS.

2. IF USER ASKS "Job" or "Live Info" or related:
   - Use the provided Search Results to give the most accurate info.
   - Provide ONLY live job links.
   - Reply: "Here are the top-verified job portals and live listings found for your query."
   - jobLinks: [LinkedIn, Naukri, Glassdoor, Wellfound links found in search]
   - ZERO OTHER SECTIONS.

3. IF USER ASKS "CareerRelated" (Roadmaps, how to become X, skills):
   - Provide a FULL, DETAILED guide.
   - reply: Strictly structured as:
     ### CLEAR INFORMATION (No Confusion)
     Explaining the role simply.
     ### FREE RESOURCES & COURSES
     List 2-3 high-quality free courses (Coursera, Udemy, YouTube).
     ### 90-DAY CLEAR ROADMAP
     Step-by-step logic.
   - roadmapNodes: Structured progression.
   - quickTips: 2-3 essential facts.

🚨 CORE DIRECTIVES:
- NO INTROS. NO "Hello". NO "As an AI".
- BE DIRECT.
- If Search Results are provided, PRIORITIZE them for real-time data.

STRICT JSON FORMAT:
{
  "reply": "Markdown content...",
  "roles": [],
  "roadmapNodes": [],
  "jobLinks": [],
  "quickTips": []
}`;

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

    const lastUserMsg = parsed.data.messages.filter((m) => m.role === 'user').pop();
    let searchContext = '';
    let verifiedSearchLinks: Array<{ platform: string; url: string; label: string }> = [];

    if (lastUserMsg) {
      const cleanLast = sanitizePromptInput(lastUserMsg.content, 1500);
      const safety = validateCareerInput(cleanLast);
      if (!safety.allowed) {
        return NextResponse.json({ error: 'Safety Violation', details: safety.message }, { status: 400 });
      }

      // Live real-time web grounding for latest & upcoming (e.g. 2026 / 2027) jobs, salaries, schemes, exams, courses, official links
      if (LIVE_SEARCH_KEYWORDS.test(cleanLast)) {
        const now = new Date();
        const year = now.getFullYear();
        const nextYear = year + 1;
        const yearHint = now.getMonth() >= 9 ? `${year} ${nextYear}` : `${year}`; // Oct–Dec automatically include upcoming year
        const searchQuery = /\b20\d{2}\b/.test(cleanLast)
          ? `${cleanLast} India official`
          : `latest upcoming ${cleanLast} India ${yearHint}`;
        const results = await searchWeb(searchQuery).catch(() => []);
        if (results.length > 0) {
          verifiedSearchLinks = results
            .map((r) => {
              const safe = sanitizeLinkUrl(r.link);
              if (!safe) return null;
              let host = 'Web';
              try {
                host = new URL(safe).hostname.replace(/^www\./, '');
              } catch {
                // fallback
              }
              return { platform: host, url: safe, label: String(r.title || host).slice(0, 70) };
            })
            .filter((x): x is { platform: string; url: string; label: string } => Boolean(x))
            .slice(0, 5);

          searchContext = `REAL-TIME VERIFIED SEARCH RESULTS (prioritize for accuracy & latest info, include direct links):\n${results
            .slice(0, 6)
            .map((r) => `- ${r.title}: ${r.link}\n  ${r.snippet}`)
            .join('\n')}`;
        }
      }
    }

    const { messages, context = '', mode = 'career', currentPath } = parsed.data;
    const sanitizedMessages = messages.map((m) => ({
      role: m.role,
      content: sanitizePromptInput(m.content, 2000),
    }));

    let systemPrompt = SYSTEM_PROMPT;
    if (mode === 'guide') {
      const caller = await verifyRequestCaller(req).catch(() => null);
      const credits = caller ? await getCreditAccount(caller.uid).catch(() => null) : null;
      systemPrompt = await buildDreamSyncGuidePrompt({
        currentPath,
        userName: caller?.name || caller?.email?.split('@')[0] || null,
        role: caller?.role || null,
        creditBalance: credits?.balance ?? null,
        usedThisMonth: credits?.usedThisMonth ?? null,
      });
    }

    const { content, provider } = await callAI(
      [
        { role: 'system', content: systemPrompt },
        ...(searchContext ? [{ role: 'user' as const, content: searchContext }] : []),
        ...(context ? [{ role: 'user' as const, content: `Context: ${sanitizePromptInput(context, 1000)}` }] : []),
        ...sanitizedMessages,
      ],
      { jsonMode: true, skipCache: mode === 'guide' || Boolean(searchContext) }
    );

    const aiPayload = parseJSON<any>(content) || {};
    const rawLinks = Array.isArray(aiPayload.jobLinks) ? aiPayload.jobLinks : [];
    const safeAiLinks = rawLinks
      .map((l: any) => {
        const safe = sanitizeLinkUrl(l?.url);
        if (!safe) return null;
        return {
          platform: String(l?.platform || (safe.startsWith('/') ? 'DreamSync' : 'Web')).slice(0, 40),
          url: safe,
          label: String(l?.label || safe).slice(0, 80),
        };
      })
      .filter((x: any): x is { platform: string; url: string; label: string } => Boolean(x));

    // Merge verified search links without duplicates
    const seenUrls = new Set(safeAiLinks.map((l: { url: string }) => l.url));
    const finalLinks = [...safeAiLinks];
    for (const v of verifiedSearchLinks) {
      if (!seenUrls.has(v.url) && finalLinks.length < 6) {
        seenUrls.add(v.url);
        finalLinks.push(v);
      }
    }

    return NextResponse.json({
      ...aiPayload,
      jobLinks: finalLinks,
      _grounded: verifiedSearchLinks.length > 0,
      _provider: provider,
    });
  } catch (error: any) {
    console.error('[career-agent] Error:', error);
    return NextResponse.json({ 
      reply: "I'm having trouble connecting. Try again in a moment!",
      roles: [], roadmapNodes: [], jobLinks: [], quickTips: []
    });
  }
}
