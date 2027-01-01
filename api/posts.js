import crypto from 'node:crypto';
import { list, get, del } from '@vercel/blob';
import { requireAuth, readJson, writeJson, noStore } from './_auth.js';

// Arthgyan posts, stored as private JSON in Vercel Blob (posts/<id>.json).
// Public: GET returns published posts only. Create/edit/delete and the
// full list (?all=1) require the OTP-verified admin session.
const clean = (v, max) => String(v || '').trim().slice(0, max);
function validUrl(u) {
  if (!u) return true;
  if (u.startsWith('/') || u.startsWith('#')) return !u.startsWith('//');
  try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:'; }
  catch { return false; }
}
function linkList(v) {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 20).map(l => ({
    label: clean(l && l.label, 120), url: clean(l && l.url, 500),
  })).filter(l => l.url && validUrl(l.url));
}
async function allPosts() {
  const { blobs } = await list({ prefix: 'posts/', limit: 500 });
  const posts = [];
  for (const blob of blobs) {
    try {
      const result = await get(blob.pathname, { access: 'private' });
      if (!result) continue;
      posts.push(JSON.parse(await new Response(result.stream).text()));
    } catch { /* skip unreadable record */ }
  }
  posts.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return posts;
}

export default async function handler(req, res) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Storage is not connected yet.' });
  }
  try {
    if (req.method === 'GET') {
      const wantAll = String((req.query || {}).all || '') === '1';
      if (wantAll) { noStore(res); if (!requireAuth(req, res)) return; }
      const posts = await allPosts();
      return res.status(200).json({
        ok: true,
        posts: wantAll ? posts : posts.filter(p => p.status === 'published'),
      });
    }
    if (!['POST', 'PUT', 'DELETE'].includes(req.method)) {
      return res.status(405).json({ error: 'Method not allowed' });
    }
    noStore(res);
    if (!requireAuth(req, res)) return;
    const b = req.body || {};

    if (req.method === 'DELETE') {
      const id = clean(b.id, 60);
      if (!/^[a-z0-9-]+$/.test(id)) return res.status(400).json({ error: 'Invalid post id.' });
      await del(`posts/${id}.json`);
      return res.status(200).json({ ok: true });
    }

    const title = clean(b.title, 200);
    const topic = clean(b.topic, 120);
    const content = clean(b.content, 30000);
    const attachmentUrl = clean(b.attachmentUrl, 500);
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });
    if (!validUrl(attachmentUrl)) return res.status(400).json({ error: 'Attachment link must be a valid http(s) URL.' });

    let id = clean(b.id, 60);
    let createdAt = new Date().toISOString();
    if (req.method === 'PUT') {
      if (!/^[a-z0-9-]+$/.test(id)) return res.status(400).json({ error: 'Invalid post id.' });
      const existing = await readJson(`posts/${id}.json`);
      if (!existing) return res.status(404).json({ error: 'Post not found.' });
      createdAt = existing.createdAt || createdAt;
    } else {
      id = Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    }
    const post = {
      id, title, topic, content, attachmentUrl,
      sourceLinks: linkList(b.sourceLinks),
      internalLinks: linkList(b.internalLinks),
      status: b.status === 'draft' ? 'draft' : 'published',
      createdAt, updatedAt: new Date().toISOString(),
    };
    await writeJson(`posts/${id}.json`, post);
    return res.status(200).json({ ok: true, post });
  } catch {
    return res.status(500).json({ error: 'Could not process post. Please try again.' });
  }
}
