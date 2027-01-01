# Backup & Recovery — A S Patil & Associates

## Backup
Admin portal → Overview → "Download full backup (JSON)": submissions
(incl. resumes), posts, activity log. Admin-authenticated and audited.
Recommended: monthly, plus before migrations or bulk edits. The file
contains personal data — keep it in access-controlled storage only,
never in email/WhatsApp/public drives.

## Restore (manual, current Blob architecture)
There is no one-click restore. To restore records, re-upload each JSON
record to private Blob at its original path
(`submissions/<type>/<id>.json`, `posts/<id>.json`) using the Vercel
dashboard/CLI on the firm account, then verify counts in the portal.
Test this on a preview deployment before relying on it in an incident;
a restore drill has **not** been performed yet.

## Rollback (code)
Vercel dashboard → Deployments → previous Ready deployment → Promote.
Git history in the org repo is the source of truth for code.
