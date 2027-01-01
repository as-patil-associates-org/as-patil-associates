import { put } from '@vercel/blob';

// Same-page form submit: Career + Contact. Stores each submission as a
// private JSON blob in Vercel Blob (free Hobby storage). No email app,
// no redirect, no Google Form, no third-party form service.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Form storage is not connected yet. Please email aspatil.associates@gmail.com.' });
  }
  try {
    const b = req.body || {};
    const type = b.type === 'career' ? 'career' : 'contact';
    const clean = (v, max = 500) => String(v || '').trim().slice(0, max);
    const record = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      type,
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
    if (!record.name || !record.contact || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(record.email)) {
      return res.status(400).json({ error: 'Please fill name, contact and a valid email.' });
    }
    if (type === 'career' && !record.role) return res.status(400).json({ error: 'Please select a role.' });
    if (type === 'contact' && !record.message) return res.status(400).json({ error: 'Please write a message.' });
    // ~3 MB resume limit (base64 inflates by ~33%; Vercel body limit ~4.5 MB)
    if (record.resumeBase64.length > 4_000_000) {
      return res.status(413).json({ error: 'Resume is too large. Please upload a file under 3 MB.' });
    }
    await put(`submissions/${type}/${record.id}.json`, JSON.stringify(record), {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
    });
    return res.status(200).json({ ok: true, id: record.id });
  } catch (e) {
    return res.status(500).json({ error: 'Could not submit. Please try again or email aspatil.associates@gmail.com.' });
  }
}
