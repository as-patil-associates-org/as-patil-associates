import { list, get } from '@vercel/blob';
import { requireAuth, noStore } from './_auth.js';

// Career + Contact submissions. Requires a valid OTP-verified session
// cookie (see api/auth.js); no data is returned without authentication.
export default async function handler(req, res) {
  noStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!requireAuth(req, res)) return;
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: 'Blob storage is not connected yet.' });
  try {
    const { blobs } = await list({ prefix: 'submissions/', limit: 500 });
    const items = [];
    for (const blob of blobs) {
      try {
        const result = await get(blob.pathname, { access: 'private' });
        if (!result) continue;
        items.push(JSON.parse(await new Response(result.stream).text()));
      } catch { /* skip unreadable record */ }
    }
    items.sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
    return res.status(200).json({ ok: true, items });
  } catch {
    return res.status(500).json({ error: 'Could not load submissions.' });
  }
}
