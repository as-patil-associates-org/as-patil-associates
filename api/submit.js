import crypto from 'node:crypto';
import { requireSameOrigin, rateLimited, clientIp } from './_auth.js';

// Same-page form submit: Career + Contact -> private JSON in Vercel Blob.
// Server-side validation incl. resume type/size/magic bytes. No mailto,
// no redirect, no Google Form.
export const MAX_RESUME_BYTES = 3 * 1024 * 1024;
const TYPES = {
  'application/pdf': { ext: '.pdf', magic: b => b.subarray(0, 4).toString() === '%PDF' },
  'application/msword': { ext: '.doc', magic: b => b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0 },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    { ext: '.docx', magic: b => b[0] === 0x50 && b[1] === 0x4b },
};
// Returns an error string, or '' when the resume is acceptable/absent.
export function validateResume(name, type, base64) {
  if (!base64) return '';
  const spec = TYPES[type];
  if (!spec) return 'Resume must be a PDF, DOC or DOCX file.';
  if (!String(name || '').toLowerCase().endsWith(spec.ext)) return 'Resume file extension does not match its type.';
  if (typeof base64 !== 'string' || base64.length > Math.ceil(MAX_RESUME_BYTES * 4 / 3) + 8
      || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return 'Resume is too large. Please upload a file under 3 MB.';
  let buf;
  try { buf = Buffer.from(base64, 'base64'); } catch { return 'Resume file could not be read.'; }
  if (!buf.length || buf.length > MAX_RESUME_BYTES) return 'Resume is too large. Please upload a file under 3 MB.';
  if (!spec.magic(buf)) return 'Resume file content does not match its type.';
  return '';
}

export const CAREER_ROLES = ['Articled Assistant', 'Direct Tax Assistant', 'IDT Tax Assistant'];
export function validContact(v) {
  const s = String(v || '').trim();
  return /^\+?[\d\s\-()]{7,20}$/.test(s) && s.replace(/\D/g, '').length >= 7;
}
export function validEmail(v) {
  return /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/.test(String(v || '').trim());
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!requireSameOrigin(req, res)) return;
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Form storage is not connected yet. Please email aspatil.associates@gmail.com.' });
  }
  try {
    const b = req.body || {};
    if (b.website) return res.status(200).json({ ok: true }); // honeypot: silently drop bots
    if (await rateLimited('submit:' + clientIp(req), 10, 60 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many submissions. Please try again later or email aspatil.associates@gmail.com.' });
    }
    if (b.consent !== true) return res.status(400).json({ error: 'Please tick the consent box to submit.' });
    const type = b.type === 'career' ? 'career' : 'contact';
    const clean = (v, max = 500) => String(v || '').trim().slice(0, max);
    const record = {
      id: Date.now().toString(36) + crypto.randomBytes(6).toString('hex'),
      type, status: 'new', notes: '',
      name: clean(b.name, 120),
      contact: clean(b.contact, 60),
      email: clean(b.email, 160),
      role: type === 'career' ? clean(b.role, 80) : '',
      message: type === 'contact' ? clean(b.message, 4000) : '',
      resumeName: type === 'career' ? clean(b.resumeName, 200) : '',
      resumeType: type === 'career' ? clean(b.resumeType, 100) : '',
      resumeBase64: type === 'career' ? String(b.resumeBase64 || '') : '',
      submittedAt: new Date().toISOString(),
    };
    if (!record.name || !validContact(record.contact) || !validEmail(record.email)) {
      return res.status(400).json({ error: 'Please fill name, a valid contact number and a valid email.' });
    }
    if (type === 'career' && !CAREER_ROLES.includes(record.role)) return res.status(400).json({ error: 'Please select a valid role.' });
    if (type === 'contact' && !record.message) return res.status(400).json({ error: 'Please write a message.' });
    const resumeError = validateResume(record.resumeName, record.resumeType, record.resumeBase64);
    if (resumeError) return res.status(400).json({ error: resumeError });
    const { put } = await import('@vercel/blob');
    await put(`submissions/${type}/${record.id}.json`, JSON.stringify(record), {
      access: 'private', contentType: 'application/json', addRandomSuffix: false,
    });
    return res.status(200).json({ ok: true, id: record.id });
  } catch {
    return res.status(500).json({ error: 'Could not submit. Please try again or email aspatil.associates@gmail.com.' });
  }
}
