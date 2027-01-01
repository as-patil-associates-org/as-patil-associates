import { list, get } from '@vercel/blob';

// Admin panel data: password-protected list of Career + Contact submissions.
// Password comes from the ADMIN_PASSWORD environment variable in Vercel.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return res.status(503).json({ error: 'ADMIN_PASSWORD is not set in Vercel environment variables.' });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: 'Blob storage is not connected yet.' });
  const given = String((req.body || {}).password || '');
  if (given !== expected) return res.status(401).json({ error: 'Wrong password.' });
  try {
    const { blobs } = await list({ prefix: 'submissions/', limit: 500 });
    const items = [];
    for (const blob of blobs) {
      try {
        const result = await get(blob.pathname, { access: 'private' });
        if (!result) continue;
        const text = await new Response(result.stream).text();
        items.push(JSON.parse(text));
      } catch { /* skip unreadable record */ }
    }
    items.sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
    return res.status(200).json({ ok: true, items });
  } catch (e) {
    return res.status(500).json({ error: 'Could not load submissions.' });
  }
}
