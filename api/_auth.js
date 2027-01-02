import crypto from 'node:crypto';

// Shared auth/storage helpers. Never log passwords, OTPs, or tokens.
// Blob is imported lazily so pure helpers can be unit-tested without it.
export const SESSION_SECONDS = 30 * 60;
export const OTP_SECONDS = 5 * 60;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;

export function adminEmail() {
  return String(process.env.ADMIN_EMAIL || 'caaspatilandassociates@gmail.com').trim().toLowerCase();
}
function secret() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
  return crypto.createHash('sha256').update('as-patil-session:' + s).digest();
}
export function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
export function hashOtp(otp) {
  return crypto.createHmac('sha256', secret()).update(adminEmail() + ':' + String(otp)).digest('hex');
}

// --- Session: signed, server-enforced expiry, revocable via version ---
export async function sessionVersion() {
  const rec = await readJson('auth/session-version.json');
  return rec && Number.isInteger(rec.version) ? rec.version : 1;
}
export async function bumpSessionVersion() {
  const next = (await sessionVersion()) + 1;
  await writeJson('auth/session-version.json', { version: next, updatedAt: new Date().toISOString() });
  return next;
}
export function makeSession(version = 1, nowSeconds = Math.floor(Date.now() / 1000)) {
  const payload = Buffer.from(JSON.stringify({
    sub: adminEmail(), iat: nowSeconds, exp: nowSeconds + SESSION_SECONDS,
    ver: version, jti: crypto.randomBytes(12).toString('hex'),
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return payload + '.' + sig;
}
// Returns the payload when signature + expiry are valid, else null.
// Version (revocation) is checked in requireAuth, which can read storage.
export function verifySession(token, nowSeconds = Math.floor(Date.now() / 1000)) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
    if (!safeEqual(sig, expected)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (data.sub !== adminEmail() || !(data.exp > nowSeconds)) return null;
    if (!(data.iat <= nowSeconds + 60) || data.exp - data.iat > SESSION_SECONDS) return null;
    return data;
  } catch { return null; }
}
export function sessionCookie(req) {
  const cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').map(c => {
    const i = c.indexOf('='); return i < 0 ? [c.trim(), ''] : [c.slice(0, i).trim(), decodeURIComponent(c.slice(i + 1))];
  }));
  return cookies.admin_session || '';
}
export async function currentSession(req) {
  const data = verifySession(sessionCookie(req));
  if (!data) return null;
  if ((data.ver || 1) !== (await sessionVersion())) return null; // revoked (logout-all / password change)
  return data;
}
export async function requireAuth(req, res) {
  if (!process.env.ADMIN_PASSWORD) { res.status(503).json({ error: 'Admin is not configured yet.' }); return null; }
  const session = await currentSession(req);
  if (!session) { res.status(401).json({ error: 'Session expired. Please log in again.' }); return null; }
  return session;
}
export function setSessionCookie(res, value, maxAge) {
  res.setHeader('Set-Cookie',
    `admin_session=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`);
}

// --- CSRF: state-changing requests must come from this site's origin ---
export function originAllowed(req) {
  const host = String(req.headers.host || '');
  const origin = req.headers.origin || req.headers.referer || '';
  if (!host || !origin) return false;
  try { return new URL(origin).host === host; } catch { return false; }
}
export function requireSameOrigin(req, res) {
  if (originAllowed(req)) return true;
  res.status(403).json({ error: 'Cross-site request blocked.' });
  return false;
}

// --- Private Blob JSON storage ---
async function blob() { return import('@vercel/blob'); }
export async function readJson(pathname) {
  try {
    const { get } = await blob();
    const result = await get(pathname, { access: 'private' });
    if (!result) return null;
    return JSON.parse(await new Response(result.stream).text());
  } catch { return null; }
}
export async function writeJson(pathname, data) {
  const { put } = await blob();
  await put(pathname, JSON.stringify(data), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true,
  });
}
export async function listJson(prefix, limit = 500) {
  const { list, get } = await blob();
  const blobs = [];
  let cursor;
  do { // paginate: Blob list() caps each page, older records must not vanish
    const page = await list({ prefix, limit: Math.min(1000, limit - blobs.length), cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && blobs.length < limit);
  const items = [];
  for (const b of blobs) {
    try {
      const result = await get(b.pathname, { access: 'private' });
      if (result) items.push(JSON.parse(await new Response(result.stream).text()));
    } catch { /* skip unreadable record */ }
  }
  return items;
}
export async function deleteBlob(pathname) {
  const { del } = await blob();
  await del(pathname);
}

// --- Audit log: server-side only, append-only blobs, no secrets/PII ---
export async function logActivity(action, details = {}) {
  try {
    const safe = {};
    for (const [k, v] of Object.entries(details)) {
      if (/pass|otp|token|secret|resume|message|note/i.test(k)) continue;
      safe[k] = Array.isArray(v) ? v.slice(0, 20).map(x => String(x).slice(0, 80)) : String(v).slice(0, 160);
    }
    const now = new Date();
    const id = now.getTime().toString(36) + crypto.randomBytes(4).toString('hex');
    await writeJson(`activity/${now.toISOString().slice(0, 10)}/${id}.json`, {
      id, action: String(action).slice(0, 60), actor: adminEmail(),
      at: now.toISOString(), ...safe,
    });
  } catch { /* audit failure must not break the request */ }
}

export function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
}
export function ipHash(req) {
  return crypto.createHmac('sha256', secret()).update(clientIp(req)).digest('hex').slice(0, 16);
}
// Simple Blob-backed rate limit: max `limit` hits per key per window.
export async function rateLimited(key, limit, windowMs) {
  const path = 'auth/ratelimit.json';
  const now = Date.now();
  const store = (await readJson(path)) || {};
  const hits = (store[key] || []).filter(t => now - t < windowMs);
  if (hits.length >= limit) { store[key] = hits; await writeJson(path, store); return true; }
  hits.push(now); store[key] = hits;
  for (const k of Object.keys(store)) {
    store[k] = store[k].filter(t => now - t < windowMs);
    if (!store[k].length) delete store[k];
  }
  await writeJson(path, store);
  return false;
}
export function noStore(res) { res.setHeader('Cache-Control', 'no-store'); }
export function slugify(v) {
  return String(v || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 80);
}
