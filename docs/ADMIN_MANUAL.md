# Admin Manual — A S Patil & Associates

Portal: https://as-patil-associates.vercel.app/admin.html
Login: admin email + password → OTP arrives on the admin email (5 minutes,
resend after 60 seconds) → portal opens for 30 minutes, then auto-logout.

- **Overview** — counts; download enquiries CSV or a full JSON backup
  (contains personal data + resumes: store securely).
- **Career** — search; set status (New → Under Review → Shortlisted /
  Rejected / Selected); internal notes; resume download.
- **Enquiries** — search; status (New → In Progress → Resolved / Archived);
  internal notes.
- **Posts (Arthgyan)** — title, slug, topic, author, content, SEO title/
  description, attachment + source/internal links, Draft/Published,
  Preview before saving. Published posts appear in the website's Arthgyan
  section; drafts never show publicly. Review content for ICAI compliance
  before publishing.
- **Activity Logs** — read-only history (IST) of logins and changes.
- **Settings** — session expiry; "Logout from all devices" revokes every
  session immediately.

Password change: update `ADMIN_PASSWORD` in Vercel (firm account) →
redeploy → login → Settings → Logout from all devices.
Take a backup export monthly and before any major change.
