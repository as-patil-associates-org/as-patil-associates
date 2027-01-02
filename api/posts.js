import crypto from 'node:crypto';
import {
  requireAuth, readJson, writeJson, listJson, deleteBlob, noStore,
  requireSameOrigin, logActivity, slugify, rateLimited, clientIp,
} from './_auth.js';

// Arthgyan posts, private JSON in Vercel Blob (posts/<id>.json).
// Public GET: published only (draft/archived never public); views are admin-only and stripped.
// Admin GET ?all=1 (OTP session): full list including views.
// Public POST {action:'view'}: increments views once per visitor cookie.
// Create/edit/delete/archive/publish + full list (?all=1): OTP session only.
const clean = (v, max) => String(v || '').trim().slice(0, max);
export function validUrl(u) {
  if (!u) return true;
  if (/[\s\\\u0000-\u001f]/.test(u)) return false;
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
export const POST_STATUSES = ['published', 'draft', 'archived'];
export function normalizeStatus(v) {
  return POST_STATUSES.includes(v) ? v : 'draft'; // fail-safe: unknown status is never public
}
// Pure status transition for Instagram-style post management actions.
export function nextStatus(action, current, beforeArchive) {
  if (action === 'archive') return 'archived';
  if (action === 'unarchive') return normalizeStatus(beforeArchive) === 'archived' ? 'draft' : normalizeStatus(beforeArchive || 'draft');
  if (action === 'publish') return 'published';
  if (action === 'unpublish') return 'draft';
  return null;
}
export function normalizeViews(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}
export function publicPost(post) {
  const { views, lastViewedAt, statusBeforeArchive, archivedAt, ...rest } = post;
  return rest;
}
export function seenPostIds(cookieHeader) {
  const m = String(cookieHeader || '').match(/(?:^|;\s*)arthgyan_seen=([^;]*)/);
  if (!m) return [];
  try { return decodeURIComponent(m[1]).split(',').filter(x => /^[a-z0-9-]+$/.test(x)).slice(-50); }
  catch { return []; }
}
async function allPosts() {
  const posts = await listJson('posts/');
  for (const p of posts) { p.status = normalizeStatus(p.status); p.views = normalizeViews(p.views); }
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
        posts: wantAll ? posts : posts.filter(p => p.status === 'published').map(publicPost),
      });
    }
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      return res.status(405).json({ error: 'Method not allowed' });
    }
    noStore(res);
    if (!requireSameOrigin(req, res)) return;
    const b = req.body || {};

    // Public view counter: published posts only, once per visitor cookie.
    if (req.method === 'POST' && b.action === 'view') {
      const id = clean(b.id, 60);
      if (!/^[a-z0-9-]+$/.test(id)) return res.status(400).json({ error: 'Invalid post id.' });
      const post = await readJson(`posts/${id}.json`);
      if (!post || normalizeStatus(post.status) !== 'published') {
        return res.status(404).json({ error: 'Post not found.' });
      }
      post.views = normalizeViews(post.views);
      const seen = seenPostIds(req.headers.cookie);
      if (!seen.includes(id)) {
        if (await rateLimited('view:' + clientIp(req), 60, 60 * 60 * 1000)) {
          return res.status(200).json({ ok: true, id }); // silently stop counting spam
        }
        post.views += 1;
        post.lastViewedAt = new Date().toISOString();
        await writeJson(`posts/${id}.json`, post); // updatedAt untouched: no reordering
        seen.push(id);
        res.setHeader('Set-Cookie',
          `arthgyan_seen=${encodeURIComponent(seen.slice(-50).join(','))}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${30 * 24 * 3600}`);
      }
      return res.status(200).json({ ok: true, id }); // views count is admin-only
    }

    if (!(await requireAuth(req, res))) return;

    // Instagram-style actions: archive / unarchive / publish / unpublish.
    if (req.method === 'PATCH') {
      const id = clean(b.id, 60);
      const action = clean(b.action, 20);
      if (!/^[a-z0-9-]+$/.test(id)) return res.status(400).json({ error: 'Invalid post id.' });
      const post = await readJson(`posts/${id}.json`);
      if (!post) return res.status(404).json({ error: 'Post not found.' });
      const from = normalizeStatus(post.status);
      const to = nextStatus(action, from, post.statusBeforeArchive);
      if (!to) return res.status(400).json({ error: 'Unknown action.' });
      if (action === 'archive' && from !== 'archived') post.statusBeforeArchive = from;
      if (action === 'unarchive') delete post.statusBeforeArchive;
      post.status = to;
      post.views = normalizeViews(post.views);
      if (to === 'published') post.publishedAt = post.publishedAt || new Date().toISOString();
      if (to === 'archived') post.archivedAt = new Date().toISOString(); else delete post.archivedAt;
      post.updatedAt = new Date().toISOString();
      await writeJson(`posts/${id}.json`, post);
      const audit = { archive: 'post.archived', unarchive: 'post.unarchived',
        publish: 'post.published', unpublish: 'post.unpublished' }[action];
      await logActivity(audit, { postId: id, slug: post.slug || '', from, to });
      return res.status(200).json({ ok: true, post });
    }

    if (req.method === 'DELETE') {
      const id = clean(b.id, 60);
      if (!/^[a-z0-9-]+$/.test(id)) return res.status(400).json({ error: 'Invalid post id.' });
      if (!(await readJson(`posts/${id}.json`))) return res.status(404).json({ error: 'Post not found.' });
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
      status: normalizeStatus(b.status),
      views: existing ? normalizeViews(existing.views) : 0,
      ...(existing && existing.statusBeforeArchive ? { statusBeforeArchive: existing.statusBeforeArchive } : {}),
      ...(existing && existing.publishedAt ? { publishedAt: existing.publishedAt } : {}),
      ...(existing && existing.lastViewedAt ? { lastViewedAt: existing.lastViewedAt } : {}),
      createdAt, updatedAt: new Date().toISOString(),
    };
    if (post.status === 'published' && !post.publishedAt) post.publishedAt = post.updatedAt;
    if (post.status === 'archived') post.archivedAt = (existing && existing.archivedAt) || post.updatedAt;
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
