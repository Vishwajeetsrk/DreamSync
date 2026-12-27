import crypto from 'crypto';
import { safeRedisGet, safeRedisSet } from './ratelimit';
import { getCanonicalOrigin } from './auth-utils';
import { sanitizePromptInput } from './security';

export type AIMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type AIOptions = {
  jsonMode?: boolean;
  maxTokens?: number;
  temperature?: number;
  /** Timeout in ms per provider attempt. Default: 45000 (45s) */
  timeoutMs?: number;
  /** Disable response caching (e.g., for private mental-health chats) */
  skipCache?: boolean;
};

type ProviderResult = {
  content: string;
  provider: string;
  latencyMs: number;
};

export interface ProviderHealth {
  name: 'groq' | 'openrouter' | 'gemini';
  configured: boolean;
  lastOk: boolean | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string | null;
  lastError?: string;
}

const providerHealth: Record<ProviderHealth['name'], ProviderHealth> = {
  groq: {
    name: 'groq',
    configured: Boolean(process.env.GROQ_API_KEY),
    lastOk: null,
    lastLatencyMs: null,
    lastCheckedAt: null,
  },
  openrouter: {
    name: 'openrouter',
    configured: Boolean(process.env.OPENROUTER_API_KEY),
    lastOk: null,
    lastLatencyMs: null,
    lastCheckedAt: null,
  },
  gemini: {
    name: 'gemini',
    configured: Boolean(process.env.GOOGLE_API_KEY),
    lastOk: null,
    lastLatencyMs: null,
    lastCheckedAt: null,
  },
};

function recordHealth(name: ProviderHealth['name'], ok: boolean, latencyMs: number, error?: string) {
  providerHealth[name] = {
    name,
    configured:
      name === 'groq'
        ? Boolean(process.env.GROQ_API_KEY)
        : name === 'openrouter'
          ? Boolean(process.env.OPENROUTER_API_KEY)
          : Boolean(process.env.GOOGLE_API_KEY),
    lastOk: ok,
    lastLatencyMs: latencyMs,
    lastCheckedAt: new Date().toISOString(),
    ...(error ? { lastError: error.slice(0, 200) } : {}),
  };
}

export function getAIProviderHealth(): ProviderHealth[] {
  return [
    { ...providerHealth.groq, configured: Boolean(process.env.GROQ_API_KEY) },
    { ...providerHealth.openrouter, configured: Boolean(process.env.OPENROUTER_API_KEY) },
    { ...providerHealth.gemini, configured: Boolean(process.env.GOOGLE_API_KEY) },
  ];
}

// ─── Timeout Fetch Helper ─────────────────────────────────────────
async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// ─── GROQ (Primary — Fastest) ─────────────────────────────────────
async function callGroq(messages: AIMessage[], opts: AIOptions): Promise<ProviderResult> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY not configured');

  const models = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
  let lastError = '';
  const start = Date.now();

  for (const model of models) {
    try {
      const body: Record<string, unknown> = {
        model,
        messages,
        temperature: opts.temperature ?? 0.7,
        max_tokens: Math.min(opts.maxTokens ?? 2048, 4000),
        ...(opts.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      const res = await fetchWithTimeout(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify(body),
        },
        opts.timeoutMs ?? 45_000
      );

      if (!res.ok) {
        const err = await res.text();
        throw new Error(`Groq ${res.status}: ${err.slice(0, 200)}`);
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error('Groq returned empty content');
      const latencyMs = Date.now() - start;
      recordHealth('groq', true, latencyMs);
      return { content, provider: `groq:${model}`, latencyMs };
    } catch (e: unknown) {
      lastError = e instanceof Error ? e.message : String(e);
      console.warn(`[AI] Groq ${model} failed →`, lastError.slice(0, 120));
    }
  }

  recordHealth('groq', false, Date.now() - start, lastError);
  throw new Error(`Groq exhaustive failure: ${lastError}`);
}

// ─── GEMINI (Secondary — Fast & Reliable) ─────────────────────────
async function callGemini(messages: AIMessage[], opts: AIOptions): Promise<ProviderResult> {
  const key = process.env.GOOGLE_API_KEY;
  if (!key) throw new Error('GOOGLE_API_KEY not configured');

  const systemMsg = messages.find((m) => m.role === 'system')?.content ?? '';
  const userMessages = messages.filter((m) => m.role !== 'system');
  const contents = userMessages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const models = ['gemini-2.0-flash', 'gemini-1.5-flash'];
  let lastError = '';
  const start = Date.now();

  for (const model of models) {
    try {
      const body: Record<string, unknown> = {
        contents,
        generationConfig: {
          temperature: opts.temperature ?? 0.7,
          maxOutputTokens: opts.maxTokens ?? 2048,
          ...(opts.jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
        ...(systemMsg ? { systemInstruction: { parts: [{ text: systemMsg }] } } : {}),
      };

      const res = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
        opts.timeoutMs ?? 45_000
      );

      if (!res.ok) {
        const err = await res.text();
        throw new Error(`Gemini ${res.status}: ${err.slice(0, 200)}`);
      }

      const data = await res.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!content) throw new Error('Gemini returned empty content');
      const latencyMs = Date.now() - start;
      recordHealth('gemini', true, latencyMs);
      return { content, provider: `gemini:${model}`, latencyMs };
    } catch (e: unknown) {
      lastError = e instanceof Error ? e.message : String(e);
      console.warn(`[AI] Gemini ${model} failed →`, lastError.slice(0, 120));
    }
  }

  recordHealth('gemini', false, Date.now() - start, lastError);
  throw new Error(`Gemini exhaustive failure: ${lastError}`);
}

// ─── OPENROUTER (Fallback) ────────────────────────────────────────
async function callOpenRouter(messages: AIMessage[], opts: AIOptions): Promise<ProviderResult> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error('OPENROUTER_API_KEY not configured');

  const models = [
    'meta-llama/llama-3.3-70b-instruct:free',
    'qwen/qwen-2.5-72b-instruct:free',
    'openai/gpt-4o-mini',
    'meta-llama/llama-3.3-70b-instruct',
    'anthropic/claude-3-haiku',
  ];

  let lastError = '';
  const start = Date.now();
  const referer = getCanonicalOrigin();

  for (const model of models) {
    try {
      const body: Record<string, unknown> = {
        model,
        messages,
        temperature: opts.temperature ?? 0.7,
        max_tokens: opts.maxTokens ?? 2048,
        ...(opts.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      const res = await fetchWithTimeout(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
            'HTTP-Referer': referer,
            'X-Title': 'DreamSync AI',
          },
          body: JSON.stringify(body),
        },
        opts.timeoutMs ?? 45_000
      );

      if (!res.ok) {
        const err = await res.text();
        throw new Error(`${model} ${res.status}: ${err.slice(0, 100)}`);
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error(`${model} returned empty content`);
      const latencyMs = Date.now() - start;
      recordHealth('openrouter', true, latencyMs);
      return { content, provider: `openrouter:${model}`, latencyMs };
    } catch (e: unknown) {
      lastError = e instanceof Error ? e.message : String(e);
      console.warn(`[AI] OpenRouter ${model} failed →`, lastError.slice(0, 120));
    }
  }

  recordHealth('openrouter', false, Date.now() - start, lastError);
  throw new Error(`OpenRouter exhaustive failure: ${lastError}`);
}

// ─── MAIN: Multi-Provider Gateway (Groq -> Gemini -> OpenRouter) ──
export async function callAI(
  messages: AIMessage[],
  opts: AIOptions = {}
): Promise<ProviderResult> {
  // Sanitize prompt messages to strip null/invisible control chars
  const safeMessages: AIMessage[] = messages.map((m) => ({
    role: m.role,
    content: sanitizePromptInput(m.content, m.role === 'system' ? 12_000 : 16_000),
  }));

  const cacheKey = `ds:ai:cache:${crypto
    .createHash('sha256')
    .update(JSON.stringify({ messages: safeMessages, jsonMode: opts.jsonMode, temperature: opts.temperature, maxTokens: opts.maxTokens }))
    .digest('hex')}`;

  if (!opts.skipCache) {
    const cached = await safeRedisGet<ProviderResult>(cacheKey);
    if (cached) {
      return { ...cached, provider: `${cached.provider} (cached)`, latencyMs: 0 };
    }
  }

  const errors: string[] = [];

  const providers = [
    { name: 'Groq', fn: () => callGroq(safeMessages, opts) },
    { name: 'Gemini', fn: () => callGemini(safeMessages, opts) },
    { name: 'OpenRouter', fn: () => callOpenRouter(safeMessages, opts) },
  ];

  for (const p of providers) {
    try {
      const result = await p.fn();
      if (!opts.skipCache) {
        safeRedisSet(cacheKey, result, 60 * 60 * 24).catch(() => {});
      }
      return result;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`${p.name}: ${msg}`);
    }
  }

  throw new Error(`All AI providers failed:\n${errors.join('\n')}`);
}

/**
 * Safely parse JSON from an AI response.
 * Strips markdown fences that some models add.
 */
export function parseJSON<T>(raw: string): T {
  let cleaned = raw.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  return JSON.parse(cleaned) as T;
}
