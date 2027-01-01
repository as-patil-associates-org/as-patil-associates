# Security — A S Patil & Associates

## Authentication
Email + password (env `ADMIN_PASSWORD`, constant-time compare) → 6-digit
cryptographic OTP emailed to the admin → signed session cookie.
OTP: HMAC-hashed at rest, 5-minute expiry, single-use, max 5 attempts,
60-second resend cooldown, new OTP invalidates the old. Rate limits:
5 logins / 10 verifies per IP per 15 minutes.
Session: HMAC-signed, `HttpOnly; Secure; SameSite=Strict`, 30-minute
**server-enforced** expiry (frontend countdown is display only, synced to
the server `expiresAt`). Fresh session id per login. "Logout from all
devices" bumps a server-side session version, revoking every session —
use it after any password change. No session data in localStorage.

## Request protections
- Every admin API route requires a valid session; unauthenticated = 401.
- State-changing requests require same-origin `Origin`/`Referer` (CSRF).
- CSP + HSTS + nosniff + frame denial via `vercel.json`. Note: CSP still
  allows inline script/style because the pages are single-file; removing
  `'unsafe-inline'` requires extracting JS/CSS to files (future work).
- Admin UI renders with DOM APIs/`textContent`, no inline event handlers.
- Resume upload: PDF/DOC/DOCX only, extension + MIME + magic-byte checks,
  3 MB cap. Resume download only via authenticated, audited endpoint;
  resume bytes are never included in list responses or data: URLs.
- Secrets live only in Vercel env vars (`ADMIN_EMAIL`, `ADMIN_PASSWORD`,
  `RESEND_API_KEY`, optional `SESSION_SECRET`, `OTP_FROM_EMAIL`), never in Git.

## Audit log
Server-generated append-only records (login/logout/OTP outcomes, post
create/edit/delete with changed field names, record updates, resume
downloads, exports). No passwords, OTPs, tokens, notes, or message bodies.
There is no API to edit or delete logs. Retention: keep at least 12 months;
prune manually via Blob if ever needed, after a backup export.

## Known limits (honest)
Single shared admin account (no per-user roles yet); password is compared
against an env secret rather than stored as Argon2id/bcrypt hash — acceptable
while it exists only as a Vercel secret, revisit if multi-user is added.
Blob JSON has no transactions (see ARCHITECTURE.md). No automated uptime/
error monitoring or staging environment yet. This document is not a claim
of 100% security.
