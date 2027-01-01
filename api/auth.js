import crypto from 'node:crypto';
import {
  adminEmail, safeEqual, hashOtp, makeSession, verifySession, sessionCookie,
  setSessionCookie, readJson, writeJson, clientIp, rateLimited, noStore,
  SESSION_SECONDS, OTP_SECONDS,
} from './_auth.js';

// Login flow: email + password -> 6-digit OTP emailed to the admin ->
// OTP verify -> signed httpOnly session cookie, 30 minutes, auto logout.
// OTP is stored only as an HMAC hash in private Vercel Blob, 5-min expiry.
export default async function handler(req, res) {
  noStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!process.env.ADMIN_PASSWORD || !process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Admin login is not configured yet.' });
  }
  const b = req.body || {};
  const action = String(b.action || '');

  if (action === 'me') {
    return res.status(200).json({ ok: verifySession(sessionCookie(req)) });
  }
  if (action === 'logout') {
    setSessionCookie(res, '', 0);
    return res.status(200).json({ ok: true });
  }

  if (action === 'login') {
    if (!process.env.RESEND_API_KEY) {
      return res.status(503).json({ error: 'OTP email is not configured yet (RESEND_API_KEY missing in Vercel).' });
    }
    if (await rateLimited('login:' + clientIp(req), 5, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many attempts. Try again after 15 minutes.' });
    }
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    if (email !== adminEmail() || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const otp = String(crypto.randomInt(100000, 1000000));
    await writeJson('auth/otp.json', {
      hash: hashOtp(otp), exp: Date.now() + OTP_SECONDS * 1000, attempts: 0,
    });
    const from = process.env.OTP_FROM_EMAIL || 'A S Patil & Associates <onboarding@resend.dev>';
    const mail = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [adminEmail()],
        subject: 'Admin portal login OTP — A S Patil & Associates',
        text: `Your admin portal OTP is ${otp}. It is valid for 5 minutes. If you did not request this, ignore this email and change the admin password.`,
      }),
    });
    if (!mail.ok) {
      await writeJson('auth/otp.json', { hash: '', exp: 0, attempts: 0 });
      return res.status(502).json({ error: 'Could not send OTP email. Please try again.' });
    }
    return res.status(200).json({ ok: true, step: 'otp' });
  }

  if (action === 'verify') {
    if (await rateLimited('verify:' + clientIp(req), 10, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many attempts. Try again after 15 minutes.' });
    }
    const record = await readJson('auth/otp.json');
    if (!record || !record.hash || record.exp < Date.now()) {
      return res.status(401).json({ error: 'OTP expired. Please log in again.' });
    }
    if (record.attempts >= 5) {
      await writeJson('auth/otp.json', { hash: '', exp: 0, attempts: 0 });
      return res.status(429).json({ error: 'Too many wrong OTP attempts. Please log in again.' });
    }
    const otp = String(b.otp || '').trim();
    if (!/^\d{6}$/.test(otp) || !safeEqual(hashOtp(otp), record.hash)) {
      record.attempts += 1;
      await writeJson('auth/otp.json', record);
      return res.status(401).json({ error: 'Wrong OTP.' });
    }
    await writeJson('auth/otp.json', { hash: '', exp: 0, attempts: 0 }); // single use
    setSessionCookie(res, makeSession(), SESSION_SECONDS);
    return res.status(200).json({ ok: true, expiresIn: SESSION_SECONDS });
  }

  return res.status(400).json({ error: 'Unknown action.' });
}
