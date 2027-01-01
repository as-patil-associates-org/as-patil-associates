# Architecture — A S Patil & Associates

Static site + Vercel Serverless API (Node, ESM) + private Vercel Blob JSON
storage, all on the firm's own Vercel account. No paid services.

| Layer | Implementation |
|---|---|
| Public site | `index.html` (single page: About, Founder, 10 Areas of Service, Arthgyan, Career, Contact, Privacy) |
| Admin portal | `admin.html` (noindex): Overview, Career, Enquiries, Posts, Activity Logs, Settings |
| API | `api/submit.js` (public forms), `api/auth.js` (OTP login/session), `api/admin.js` (records, resume download, CSV/backup export, activity), `api/posts.js` (Arthgyan), shared `api/_auth.js` |
| Storage | Private Vercel Blob: `submissions/<type>/<id>.json`, `posts/<id>.json`, `activity/<date>/<id>.json`, `auth/*` (OTP hash, rate limits, session version) |
| Email | Resend (free) for login OTP only; account must be the firm's email |
| Headers | `vercel.json`: CSP, HSTS, nosniff, frame denial, referrer/permissions policy |

## Data model
Submission: id, type (career/contact), name, contact, email, role, message,
resumeName/Type/Base64 (career), status, notes, submittedAt, updatedAt.
Post: id, slug, title, topic, author, content, seoTitle, seoDescription,
attachmentUrl, sourceLinks[], internalLinks[], status, createdAt, updatedAt.
Activity: id, action, actor, at (UTC), plus safe ids/changed-field names only.

## PostgreSQL evaluation (not migrated)
Blob JSON is adequate at current volume (single admin, low write rate) but
has no transactions, constraints, or query layer; concurrent writes to the
same record are last-write-wins, and list operations scan prefixes.
Migrate to managed PostgreSQL (e.g. Supabase free tier, firm-owned account)
when any of these become true: multiple admins, >~1,000 records, reporting
queries, or scheduled publishing. Migration path: create tables mirroring
the JSON shapes above, import via the admin backup export, dual-write,
verify counts, then cut over. Do not migrate without a verified backup.
