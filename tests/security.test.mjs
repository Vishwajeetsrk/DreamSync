import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

// ── 1. HTML Escaping (XSS protection for portfolio generator) ──────
function escapeHtml(input) {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

test('escapeHtml neutralizes script tags and quotes', () => {
  assert.equal(escapeHtml('<script>alert("xss")</script>'), '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  assert.equal(escapeHtml("O'Brien & Co."), 'O&#39;Brien &amp; Co.');
  assert.equal(escapeHtml(null), '');
});

// ── 2. URL Protocol Sanitization ───────────────────────────────────
function sanitizeUrl(raw, allowedProtocols = ['http:', 'https:', 'mailto:']) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '#') return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return escapeHtml(trimmed);
  try {
    const parsed = new URL(trimmed);
    return allowedProtocols.includes(parsed.protocol) ? escapeHtml(parsed.toString()) : '';
  } catch {
    return '';
  }
}

test('sanitizeUrl blocks javascript:, data:, vbscript: and protocol-relative URLs', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeUrl('//evil.com/steal'), '');
  assert.equal(sanitizeUrl('https://github.com/Vishwajeetsrk'), 'https://github.com/Vishwajeetsrk');
  assert.equal(sanitizeUrl('/dashboard'), '/dashboard');
  assert.equal(sanitizeUrl('mailto:hello@example.com'), 'mailto:hello@example.com');
});

// ── 3. Open Redirect Prevention ────────────────────────────────────
function getSafeRedirectPath(raw, fallback = '/dashboard') {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return fallback;
  return trimmed;
}

test('getSafeRedirectPath allows safe internal paths and rejects external targets', () => {
  assert.equal(getSafeRedirectPath('/dashboard'), '/dashboard');
  assert.equal(getSafeRedirectPath('/admin?tab=health'), '/admin?tab=health');
  assert.equal(getSafeRedirectPath('https://evil.com'), '/dashboard');
  assert.equal(getSafeRedirectPath('//evil.com'), '/dashboard');
  assert.equal(getSafeRedirectPath('/\\evil.com'), '/dashboard');
  assert.equal(getSafeRedirectPath(''), '/dashboard');
});

// ── 4. Magic Bytes File Signature Verification ─────────────────────
const isPdf = (b) => b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d;
const isDocx = (b) => b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
const isDoc = (b) => b.length >= 4 && b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;

test('magic bytes checks reject disguised executables and accept real signatures', () => {
  assert.equal(isPdf(Buffer.from('%PDF-1.7\n')), true);
  assert.equal(isPdf(Buffer.from('<html>not a pdf</html>')), false);
  assert.equal(isDocx(Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14])), true);
  assert.equal(isDocx(Buffer.from('MZ fake exe')), false);
  assert.equal(isDoc(Buffer.from([0xd0, 0xcf, 0x11, 0xe0])), true);
  assert.equal(isDoc(Buffer.from('plain text')), false);
});

// ── 5. Prompt Firewall Sanitization ────────────────────────────────
function sanitizePromptInput(input, maxLength = 6000) {
  return input
    .replace(/\u0000/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .slice(0, maxLength);
}

test('sanitizePromptInput strips null/zero-width chars and enforces maxLength', () => {
  assert.equal(sanitizePromptInput('hello\u0000\u200Bworld'), 'helloworld');
  assert.equal(sanitizePromptInput('a'.repeat(500), 100).length, 100);
});

// ── 6. OAuth CSRF State Signing & Tamper Rejection ─────────────────
function signState(secret, uid, cid, iat = Date.now()) {
  const payload = JSON.stringify({ uid, cid, nonce: crypto.randomBytes(8).toString('hex'), iat });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyState(secret, token, expectedUid, expectedCid, maxAgeMs = 600_000) {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  return data.uid === expectedUid && data.cid === expectedCid && Date.now() - data.iat <= maxAgeMs;
}

test('OAuth CSRF state accepts valid token and rejects tampering/user mismatch/expiry', () => {
  const secret = 'test-signing-secret';
  const valid = signState(secret, 'user-1', 'github');
  assert.equal(verifyState(secret, valid, 'user-1', 'github'), true);
  assert.equal(verifyState(secret, valid, 'user-2', 'github'), false);
  assert.equal(verifyState(secret, valid, 'user-1', 'google-drive'), false);
  assert.equal(verifyState(secret, valid + 'x', 'user-1', 'github'), false);
  const expired = signState(secret, 'user-1', 'github', Date.now() - 700_000);
  assert.equal(verifyState(secret, expired, 'user-1', 'github'), false);
});

// ── 7. Timing-Safe CRON_SECRET Bearer Check ────────────────────────
function verifyCronBearer(secret, authHeader) {
  if (!secret || secret.length < 16) return false;
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader || '', 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

test('verifyCronBearer uses timing-safe comparison and rejects invalid tokens', () => {
  const secret = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
  assert.equal(verifyCronBearer(secret, `Bearer ${secret}`), true);
  assert.equal(verifyCronBearer(secret, `Bearer ${secret}x`), false);
  assert.equal(verifyCronBearer(secret, 'Bearer wrong'), false);
  assert.equal(verifyCronBearer('short', 'Bearer short'), false);
  assert.equal(verifyCronBearer('', 'Bearer '), false);
});

// ── 7. Atomic AI Credit Ledger (Reserve -> Settle / Release) ───────
test('atomic AI credit ledger refunds on failure and prevents double deduction', () => {
  const account = { balance: 10, quota: 10, used: 0 };
  const reservations = new Map();

  const reserve = (key, cost) => {
    if (reservations.has(key)) return { ok: true, idempotent: true };
    if (account.balance < cost) return { ok: false };
    account.balance -= cost;
    reservations.set(key, { cost, status: 'reserved' });
    return { ok: true };
  };

  const settle = (key) => {
    const r = reservations.get(key);
    if (!r || r.status !== 'reserved') return;
    r.status = 'settled';
    account.used += r.cost;
  };

  const release = (key) => {
    const r = reservations.get(key);
    if (!r || r.status !== 'reserved') return;
    r.status = 'released';
    account.balance += r.cost;
  };

  // Reserve & settle
  assert.equal(reserve('op-1', 3).ok, true);
  assert.equal(account.balance, 7);
  // Idempotent duplicate reserve does NOT double deduct
  assert.equal(reserve('op-1', 3).idempotent, true);
  assert.equal(account.balance, 7);
  settle('op-1');
  assert.equal(account.used, 3);

  // Reserve & fail -> release refunds 100%
  assert.equal(reserve('op-2', 4).ok, true);
  assert.equal(account.balance, 3);
  release('op-2');
  assert.equal(account.balance, 7);
  assert.equal(account.used, 3);
});
