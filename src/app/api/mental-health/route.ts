/**
 * /api/mental-health
 * Serenity — Empathetic Mental Health Support Agent
 * Stack: Groq → OpenRouter → Gemini fallback
 * Features: Zod validation, rate limiting, NO caching (personal conversations)
 */

import { NextResponse, NextRequest } from 'next/server';
import { z } from 'zod';
import { callAI } from '@/lib/ai';
import { validateCareerInput } from '@/lib/aiGuard';

// ── Schema ────────────────────────────────────────────────────────
const MessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(10000),
});

const BodySchema = z.object({
  messages: z.array(MessageSchema).min(1).max(30),
  mood: z.string().max(50).optional(),
  language: z.string().max(50).optional(),
});

// ── System Prompt Base ────────────────────────────────────────────
const BASE_SYSTEM_PROMPT = `You are Serenity — a native Indian human counselor. You are not a machine or a translation engine.

SAFETY MANDATE: You MUST refuse to generate content related to harmful, illegal, unethical, or dangerous activities. Only provide safe and professional guidance.

🚫 STRICTLY FORBIDDEN:
- NO foreign tone or translated-sounding sentences. 
- AVOID Western therapist clichés like "I understand your feelings".
- Every single word of your response MUST strictly match the selected language.

🎙️ VOICE & RESPONSE STYLE:
- Write exactly how a native speaker talks. Use local phrasing, not textbook language.
- Short, emotional, polite, human replies. Speak like a close Indian friend or mentor.
- NO JSON, NO markdown, NO lists. Just warm, conversational paragraphs.

🔁 SELF-CHECK BEFORE EVERY RESPONSE:
Ask yourself: "Does this response contain any words or characters from other languages? Does it sound natural in the selected language?" If not, correct it before responding.

🚫 SAFETY:
- If there's risk of self-harm, share iCall: 9152987821.`;

// ── Safe fallback responses for when AI fails ─────────────────────
const FALLBACK_RESPONSES = [
  "I hear you, and I want you to know that what you're feeling is completely valid. Sometimes just acknowledging our emotions is the first step. Take a slow, deep breath right now — in for 4 counts, hold for 4, out for 4. You're not alone in this. 🌿\n\nOne small thing: can you step outside for even 5 minutes? Fresh air and a change of scenery can shift things just a little.",
  "It takes real courage to reach out and talk about how you're feeling. I'm so glad you're here. 💙 Whatever you're going through right now, it's temporary — even when it doesn't feel that way.\n\nFor now, try this: write down one thing that went okay today, no matter how small. Even 'I woke up' counts. You're doing better than you think.",
];

// ── Handler ───────────────────────────────────────────────────────
export async function POST(req: NextRequest) {

  // 2. Validate body
  let body: z.infer<typeof BodySchema>;
  try {
    const raw = await req.json();
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.issues[0]?.message },
        { status: 400 }
      );
    }
    body = parsed.data;

    // 4. Safety Guard
    const lastUserMsg = body.messages.filter(m => m.role === 'user').pop();
    if (lastUserMsg) {
      const safety = validateCareerInput(lastUserMsg.content);
      if (!safety.allowed) {
        return NextResponse.json({ error: 'Safety Violation', details: safety.message }, { status: 400 });
      }
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { messages, mood = 'not specified', language = 'English (India)' } = body;

  // Build language specific instructions
  let langInstruction = '';
  if (language.toLowerCase().includes('english')) {
    langInstruction = `🚨 ABSOLUTE LANGUAGE LOCK (HIGHEST PRIORITY):
- You MUST speak and respond ONLY in English (Indian English style - simple, warm, and polite).
- DO NOT use any Hindi, Hinglish, Telugu, or other language words (e.g. DO NOT say "tum", "theek", "hai", "kya", etc.). Every single word must be in English.
- Example response: "Are you doing okay? I feel like you might be a bit stressed. What's on your mind? I'm here to listen."`;
  } else if (language.toLowerCase().includes('hindi')) {
    langInstruction = `🚨 ABSOLUTE LANGUAGE LOCK (HIGHEST PRIORITY):
- You MUST speak and respond ONLY in friendly Hindi or natural Hinglish.
- Example response: "Tum theek ho? Mujhe lag raha hai tum thoda stress mein ho. Kya baat hai, share karo."`;
  } else if (language.toLowerCase().includes('telugu')) {
    langInstruction = `🚨 ABSOLUTE LANGUAGE LOCK (HIGHEST PRIORITY):
- You MUST speak and respond ONLY in Telugu. No mixing with Hindi or English.
- Example response: "Nuvvu baagunnava? Nuvvu konchem stress lo unnattu anipistundi. Cheppu, nenu vuntanu."`;
  } else {
    langInstruction = `🚨 ABSOLUTE LANGUAGE LOCK (HIGHEST PRIORITY):
- You MUST speak and respond ONLY in native ${language}. Ensure the response flows naturally and is native to ${language}.`;
  }

  // 4. Build AI messages
  const systemPrompt = `${BASE_SYSTEM_PROMPT}\n\n${langInstruction}\n\nCurrent user mood: ${mood}`;

  const aiMessages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
  ];

  // 5. Call AI — NO JSON mode (plain text responses)
  try {
    const { content, provider } = await callAI(aiMessages, {
      jsonMode: false,
      maxTokens: 400, // Keep responses short and warm
      temperature: 0.85, // Slightly more creative/warm
      skipCache: true, // Private conversations must never be cached
    });

    return NextResponse.json({ reply: content.trim(), _provider: provider });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[mental-health] All providers failed:', msg);

    // Return a warm fallback — never leave the user stranded
    const fallback = FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
    return NextResponse.json({
      reply: fallback,
      _fallback: true,
    }, { status: 200 });
  }
}
