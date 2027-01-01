import crypto from 'node:crypto';
import { put, get } from '@vercel/blob';

// Shared auth helpers. Never log passwords, OTPs, or tokens.
export const SESSION_SECONDS = 30 * 60;
export const OTP_SECONDS = 5 * 60;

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
export function makeSession() {
  const payload = Buffer.from(JSON.stringify({
    sub: adminEmail(), exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    jti: crypto.randomBytes(12).toString('hex'),
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return payload + '.' + sig;
}
export function verifySession(token) {
  try {
    const [payload, sig] = String(token || '').split('.');
    if (!payload || !sig) return false;
    const expected = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
    if (!safeEqual(sig, expected)) return false;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.sub === adminEmail() && data.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}
export function sessionCookie(req) {
  const cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').map(c => {
    const i = c.indexOf('='); return i < 0 ? [c.trim(), ''] : [c.slice(0, i).trim(), decodeURIComponent(c.slice(i + 1))];
  }));
  return cookies.admin_session || '';
}
export function requireAuth(req, res) {
  if (!process.env.ADMIN_PASSWORD) { res.status(503).json({ error: 'Admin is not configured yet.' }); return false; }
  if (!verifySession(sessionCookie(req))) { res.status(401).json({ error: 'Session expired. Please log in again.' }); return false; }
  return true;
}
export function setSessionCookie(res, value, maxAge) {
  res.setHeader('Set-Cookie',
    `admin_session=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`);
}
export async function readJson(pathname) {
  try {
    const result = await get(pathname, { access: 'private' });
    if (!result) return null;
    return JSON.parse(await new Response(result.stream).text());
  } catch { return null; }
}
export async function writeJson(pathname, data) {
  await put(pathname, JSON.stringify(data), {
    access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true,
  });
}
export function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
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
