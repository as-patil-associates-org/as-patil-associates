import crypto from 'node:crypto';
import {
  requireAuth, readJson, writeJson, listJson, deleteBlob, noStore,
  requireSameOrigin, logActivity, slugify,
} from './_auth.js';

// Arthgyan posts, private JSON in Vercel Blob (posts/<id>.json).
// Public GET: published only, SEO/internal fields included for rendering.
// Create/edit/delete + full list (?all=1): OTP session + same-origin only.
const clean = (v, max) => String(v || '').trim().slice(0, max);
export function validUrl(u) {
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
  const posts = await listJson('posts/');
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
      if (wantAll) { noStore(res); if (!(await requireAuth(req, res))) return; }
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
    if (!requireSameOrigin(req, res)) return;
    if (!(await requireAuth(req, res))) return;
    const b = req.body || {};

    if (req.method === 'DELETE') {
      const id = clean(b.id, 60);
      if (!/^[a-z0-9-]+$/.test(id)) return res.status(400).json({ error: 'Invalid post id.' });
      await deleteBlob(`posts/${id}.json`);
      await logActivity('post.deleted', { postId: id });
      return res.status(200).json({ ok: true });
    }

    const title = clean(b.title, 200);
    const topic = clean(b.topic, 120);
    const content = clean(b.content, 30000);
    const attachmentUrl = clean(b.attachmentUrl, 500);
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });
    if (!validUrl(attachmentUrl)) return res.status(400).json({ error: 'Attachment link must be a valid http(s) URL.' });
    const slug = slugify(b.slug || title);
    if (!slug) return res.status(400).json({ error: 'A valid slug is required.' });

    let id = clean(b.id, 60);
    let createdAt = new Date().toISOString();
    let existing = null;
    if (req.method === 'PUT') {
      if (!/^[a-z0-9-]+$/.test(id)) return res.status(400).json({ error: 'Invalid post id.' });
      existing = await readJson(`posts/${id}.json`);
      if (!existing) return res.status(404).json({ error: 'Post not found.' });
      createdAt = existing.createdAt || createdAt;
    } else {
      id = Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
    }
    const clash = (await allPosts()).find(p => p.slug === slug && p.id !== id);
    if (clash) return res.status(409).json({ error: 'That slug is already used by another post.' });

    const post = {
      id, title, topic, content, attachmentUrl, slug,
      seoTitle: clean(b.seoTitle, 200) || title,
      seoDescription: clean(b.seoDescription, 320),
      author: clean(b.author, 120),
      sourceLinks: linkList(b.sourceLinks),
      internalLinks: linkList(b.internalLinks),
      status: b.status === 'draft' ? 'draft' : 'published',
      createdAt, updatedAt: new Date().toISOString(),
    };
    const changed = existing
      ? Object.keys(post).filter(k => JSON.stringify(post[k]) !== JSON.stringify(existing[k]) && k !== 'updatedAt')
      : Object.keys(post);
    await writeJson(`posts/${id}.json`, post);
    await logActivity(existing ? 'post.updated' : 'post.created',
      { postId: id, slug, status: post.status, changed });
    return res.status(200).json({ ok: true, post });
  } catch {
    return res.status(500).json({ error: 'Could not process post. Please try again.' });
  }
}
