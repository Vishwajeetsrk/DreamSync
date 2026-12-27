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
  /** Timeout in ms per provider attempt. Default: 18000 (18s for snappy failover) */
  timeoutMs?: number;
  /** Disable response caching (e.g., for private mental-health chats) */
  skipCache?: boolean;
};

type ProviderResult = {
  content: string;
  provider: string;
  latencyMs: number;
};

export type ProviderName = 'groq' | 'gemini' | 'openai' | 'openrouter';

export interface ProviderHealth {
  name: ProviderName;
  configured: boolean;
  lastOk: boolean | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string | null;
  lastError?: string;
  rateLimitedCount: number;
  failureCount: number;
  successCount: number;
  quotaAlert: boolean;
}

const providerHealth: Record<ProviderName, ProviderHealth> = {
  groq: {
    name: 'groq',
    configured: Boolean(process.env.GROQ_API_KEY),
    lastOk: null,
    lastLatencyMs: null,
    lastCheckedAt: null,
    rateLimitedCount: 0,
    failureCount: 0,
    successCount: 0,
    quotaAlert: false,
  },
  gemini: {
    name: 'gemini',
    configured: Boolean(process.env.GOOGLE_API_KEY),
    lastOk: null,
    lastLatencyMs: null,
    lastCheckedAt: null,
    rateLimitedCount: 0,
    failureCount: 0,
    successCount: 0,
    quotaAlert: false,
  },
  openai: {
    name: 'openai',
    configured: Boolean(process.env.OPENAI_API_KEY),
    lastOk: null,
    lastLatencyMs: null,
    lastCheckedAt: null,
    rateLimitedCount: 0,
    failureCount: 0,
    successCount: 0,
    quotaAlert: false,
  },
  openrouter: {
    name: 'openrouter',
    configured: Boolean(process.env.OPENROUTER_API_KEY),
    lastOk: null,
    lastLatencyMs: null,
    lastCheckedAt: null,
    rateLimitedCount: 0,
    failureCount: 0,
    successCount: 0,
    quotaAlert: false,
  },
};

function recordHealth(name: ProviderName, ok: boolean, latencyMs: number, error?: string, statusCode?: number) {
  const prev = providerHealth[name];
  const isRateLimited = statusCode === 429 || (error ? error.includes('429') || error.toLowerCase().includes('quota') : false);
  const nextRateLimited = isRateLimited ? prev.rateLimitedCount + 1 : prev.rateLimitedCount;

  providerHealth[name] = {
    name,
    configured:
      name === 'groq'
        ? Boolean(process.env.GROQ_API_KEY)
        : name === 'gemini'
          ? Boolean(process.env.GOOGLE_API_KEY)
          : name === 'openai'
            ? Boolean(process.env.OPENAI_API_KEY)
            : Boolean(process.env.OPENROUTER_API_KEY),
    lastOk: ok,
    lastLatencyMs: latencyMs,
    lastCheckedAt: new Date().toISOString(),
    rateLimitedCount: nextRateLimited,
    failureCount: ok ? prev.failureCount : prev.failureCount + 1,
    successCount: ok ? prev.successCount + 1 : prev.successCount,
    quotaAlert: isRateLimited,
    ...(error ? { lastError: error.slice(0, 220) } : {}),
  };

  if (isRateLimited) {
    console.error(`[AI QUOTA ALERT] Provider ${name} hit 429/quota limit! Count=${nextRateLimited}`);
  }
}

export function getAIProviderHealth(): ProviderHealth[] {
  return [
    { ...providerHealth.groq, configured: Boolean(process.env.GROQ_API_KEY) },
    { ...providerHealth.gemini, configured: Boolean(process.env.GOOGLE_API_KEY) },
    { ...providerHealth.openai, configured: Boolean(process.env.OPENAI_API_KEY) },
    { ...providerHealth.openrouter, configured: Boolean(process.env.OPENROUTER_API_KEY) },
  ];
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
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

  // Verified live models available on Groq (Dec 2026)
  const models = [
    'openai/gpt-oss-120b',
    'qwen/qwen3.8-27b',
    'openai/gpt-oss-20b',
  ];
  let lastError = '';
  let lastStatus = 0;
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
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify(body),
        },
        opts.timeoutMs ?? 18_000
      );

      lastStatus = res.status;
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
      console.warn(`[AI] Groq ${model} failed →`, lastError.slice(0, 140));
    }
  }

  recordHealth('groq', false, Date.now() - start, lastError, lastStatus);
  throw new Error(`Groq failed: ${lastError}`);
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

  // Verified live fast Gemini models (Dec 2026)
  const models = ['gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];
  let lastError = '';
  let lastStatus = 0;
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
        opts.timeoutMs ?? 18_000
      );

      lastStatus = res.status;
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
      console.warn(`[AI] Gemini ${model} failed →`, lastError.slice(0, 140));
    }
  }

  recordHealth('gemini', false, Date.now() - start, lastError, lastStatus);
  throw new Error(`Gemini failed: ${lastError}`);
}

// ─── OPENAI (Secondary Backup) ────────────────────────────────────
async function callOpenAI(messages: AIMessage[], opts: AIOptions): Promise<ProviderResult> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('OPENAI_API_KEY not configured');

  const models = ['gpt-5.2', 'gpt-5.5'];
  let lastError = '';
  let lastStatus = 0;
  const start = Date.now();

  for (const model of models) {
    try {
      const body: Record<string, unknown> = {
        model,
        messages,
        temperature: opts.temperature ?? 0.7,
        max_completion_tokens: opts.maxTokens ?? 2048,
        ...(opts.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      };

      const res = await fetchWithTimeout(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify(body),
        },
        opts.timeoutMs ?? 18_000
      );

      lastStatus = res.status;
      if (!res.ok) {
        const err = await res.text();
        throw new Error(`OpenAI ${model} ${res.status}: ${err.slice(0, 200)}`);
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error(`OpenAI ${model} returned empty content`);
      const latencyMs = Date.now() - start;
      recordHealth('openai', true, latencyMs);
      return { content, provider: `openai:${model}`, latencyMs };
    } catch (e: unknown) {
      lastError = e instanceof Error ? e.message : String(e);
      console.warn(`[AI] OpenAI ${model} failed →`, lastError.slice(0, 140));
    }
  }

  recordHealth('openai', false, Date.now() - start, lastError, lastStatus);
  throw new Error(`OpenAI failed: ${lastError}`);
}

// ─── OPENROUTER (Free Fallback) ───────────────────────────────────
async function callOpenRouter(messages: AIMessage[], opts: AIOptions): Promise<ProviderResult> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error('OPENROUTER_API_KEY not configured');

  // Verified live free models on OpenRouter (Dec 2026)
  const models = [
    'google/gemma-4-31b-it:free',
    'google/gemma-4-26b-a4b-it:free',
    'nvidia/nemotron-3-ultra-550b-a55b:free',
    'nvidia/nemotron-3.5-lightning:free',
    'z-ai/glm-5.3:free',
  ];

  let lastError = '';
  let lastStatus = 0;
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
        opts.timeoutMs ?? 18_000
      );

      lastStatus = res.status;
      if (!res.ok) {
        const err = await res.text();
        throw new Error(`${model} ${res.status}: ${err.slice(0, 120)}`);
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error(`${model} returned empty content`);
      const latencyMs = Date.now() - start;
      recordHealth('openrouter', true, latencyMs);
      return { content, provider: `openrouter:${model}`, latencyMs };
    } catch (e: unknown) {
      lastError = e instanceof Error ? e.message : String(e);
      console.warn(`[AI] OpenRouter ${model} failed →`, lastError.slice(0, 140));
    }
  }

  recordHealth('openrouter', false, Date.now() - start, lastError, lastStatus);
  throw new Error(`OpenRouter failed: ${lastError}`);
}

// ─── MAIN: 4-Provider Fast Fallback (Groq → Gemini → OpenAI → OpenRouter) ──
export async function callAI(messages: AIMessage[], opts: AIOptions = {}): Promise<ProviderResult> {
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
    { name: 'OpenAI', fn: () => callOpenAI(safeMessages, opts) },
  ];

  for (const p of providers) {
    try {
      const result = await p.fn();
      if (!opts.skipCache) {
        safeRedisSet(cacheKey, result, 60 * 60 * 24).catch(() => {});
      }
      return result;
    } catch (e: unknown) {
      errors.push(`${p.name}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  throw new Error(`All AI providers failed:\n${errors.join('\n')}`);
}

export function parseJSON<T>(raw: string): T {
  let cleaned = raw.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  return JSON.parse(cleaned) as T;
}
