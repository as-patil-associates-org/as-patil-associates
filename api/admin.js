import {
  requireAuth, noStore, listJson, readJson, writeJson,
  requireSameOrigin, logActivity,
} from './_auth.js';

// Admin data API. Every route requires the OTP-verified session.
// GET              -> submissions (resume bytes never included)
// GET ?activity=1  -> audit log (read-only; no edit/delete route exists)
// GET ?download=id -> authorised resume download (audited)
// GET ?export=csv  -> enquiries CSV   GET ?export=backup -> JSON backup
// PATCH            -> update record status / internal notes (audited)
export const CAREER_STATUSES = ['new', 'under-review', 'shortlisted', 'rejected', 'selected'];
export const ENQUIRY_STATUSES = ['new', 'in-progress', 'resolved', 'archived'];
const RESUME_TYPES = {
  'application/pdf': '.pdf',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};
const clean = (v, max) => String(v || '').trim().slice(0, max);
export function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // spreadsheet formula-injection guard
  return '"' + s.replace(/"/g, '""') + '"';
}

async function submissions() {
  const items = await listJson('submissions/');
  items.sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
  return items;
}
function publicRecord(r) {
  const { resumeBase64, ...rest } = r;
  return { ...rest, status: r.status || 'new', notes: r.notes || '', hasResume: Boolean(resumeBase64) };
}

export default async function handler(req, res) {
  noStore(res);
  if (!['GET', 'PATCH'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed' });
  if (req.method === 'PATCH' && !requireSameOrigin(req, res)) return;
  if (!(await requireAuth(req, res))) return;
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: 'Blob storage is not connected yet.' });
  const q = req.query || {};
  try {
    if (req.method === 'PATCH') {
      const b = req.body || {};
      const id = clean(b.id, 60);
      const type = b.type === 'career' ? 'career' : 'contact';
      if (!/^[a-z0-9]+$/i.test(id)) return res.status(400).json({ error: 'Invalid record id.' });
      const path = `submissions/${type}/${id}.json`;
      const record = await readJson(path);
      if (!record) return res.status(404).json({ error: 'Record not found.' });
      const allowed = type === 'career' ? CAREER_STATUSES : ENQUIRY_STATUSES;
      const changed = [];
      if (b.status !== undefined) {
        if (!allowed.includes(b.status)) return res.status(400).json({ error: 'Invalid status.' });
        record.status = b.status; changed.push('status');
      }
      if (b.notes !== undefined) { record.notes = clean(b.notes, 2000); changed.push('notes'); }
      record.updatedAt = new Date().toISOString();
      await writeJson(path, record);
      await logActivity('record.updated', { recordId: id, type, changed });
      return res.status(200).json({ ok: true, item: publicRecord(record) });
    }

    if (q.activity === '1') {
      const logs = await listJson('activity/', 1000);
      logs.sort((a, b) => String(b.at).localeCompare(String(a.at)));
      return res.status(200).json({ ok: true, logs: logs.slice(0, 300) });
    }
    if (q.download) {
      const id = clean(q.download, 60);
      if (!/^[a-z0-9]+$/i.test(id)) return res.status(400).json({ error: 'Invalid record id.' });
      const record = await readJson(`submissions/career/${id}.json`);
      if (!record || !record.resumeBase64) return res.status(404).json({ error: 'Resume not found.' });
      const type = RESUME_TYPES[record.resumeType] ? record.resumeType : 'application/octet-stream';
      const ext = RESUME_TYPES[record.resumeType] || '';
      const name = (clean(record.resumeName, 120).replace(/[^\w.\- ]+/g, '_') || 'resume' + ext);
      await logActivity('resume.downloaded', { recordId: id });
      res.setHeader('Content-Type', type);
      res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(Buffer.from(record.resumeBase64, 'base64'));
    }
    if (q.export === 'csv') {
      const rows = (await submissions()).filter(r => r.type !== 'career');
      const csv = [['Submitted', 'Name', 'Contact', 'Email', 'Status', 'Message'],
        ...rows.map(r => [r.submittedAt, r.name, r.contact, r.email, r.status || 'new', r.message])]
        .map(r => r.map(csvCell).join(',')).join('\r\n');
      await logActivity('enquiries.exported_csv', { count: rows.length });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="enquiries.csv"');
      return res.status(200).send(csv);
    }
    if (q.export === 'backup') {
      const [records, posts, logs] = await Promise.all([
        submissions(), listJson('posts/'), listJson('activity/', 1000),
      ]);
      await logActivity('backup.exported', { records: records.length, posts: posts.length });
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition',
        `attachment; filename="as-patil-backup-${new Date().toISOString().slice(0, 10)}.json"`);
      // Contains personal data + resumes: store the downloaded file securely.
      return res.status(200).send(JSON.stringify(
        { exportedAt: new Date().toISOString(), submissions: records, posts, activity: logs }, null, 2));
    }
    const items = (await submissions()).map(publicRecord);
    return res.status(200).json({ ok: true, items });
  } catch {
    return res.status(500).json({ error: 'Could not load admin data.' });
  }
}
