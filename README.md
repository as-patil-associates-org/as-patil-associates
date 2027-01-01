# A S Patil & Associates

Official website of **A S Patil & Associates**, a firm of Chartered Accountants in Hadapsar, Pune, founded by **CA Ajinkya Sampatrao Patil**.

**Live site:** https://as-patil-associates.vercel.app

The firm works with proprietorships, partnership firms, LLPs, private limited companies and salaried individuals, including businesses in manufacturing, trading, services and retail. Its work covers audit, taxation, accounting, compliance and business advisory.

## Website Structure

The website is a single-page, static site. Sections appear in this order:

1. **Navigation** — Home, About, Founder, Areas of Service, Arthgyan, Career and Contact.
2. **Hero** — the CA India logo as the main visual, the firm name **A S PATIL & ASSOCIATES**, and the line “Chartered Accountants · Hadapsar, Pune”. The CA India logo is also used as the site favicon.
3. **About the Firm** — a factual introduction to the firm, who it works with, and a Firm Details card (firm name, founded by, office location and areas of practice). The “Constitution” row was removed as instructed.
4. **Meet the Founder** — placed immediately after About, so it appears after a short scroll. Text on the left introduces **CA Ajinkya Sampatrao Patil** by his full name; his photograph is shown on the right in a proper circular frame with a ring border and soft shadow.
5. **Areas of Service** — the 10 practice areas below, presented as an accordion. Each item expands with a centred **+** button inside a circle and collapses with a centred **−** button in the same circle, so an opened service can always be minimised again. Expanding and collapsing is smoothly animated.
6. **Arthgyan** — the firm's blog/insights section for recent updates, important developments and unusual adjustments. It currently shows **“Insights and updates — Coming Soon”** with placeholder cards. It replaced the earlier FAQ, Our Work and General Info sections, which were removed.
7. **Career** — “Work with us”, placed immediately before Contact (see [Career](#career) below).
8. **Contact Us** — “Get in Touch With Us!” form plus icon-only contact buttons (see [Contact](#contact) below).
9. **Footer** — firm name, “Chartered Accountants”, Hadapsar, Pune – 412308, phone, email, quick links and copyright.

## Areas of Service (10 Practice Areas)

1. **Auditing & Assurance** — statutory audit, tax audit u/s 44AB, internal audit, GST audit & reconciliation review, stock audit, concurrent audit, management audit, due diligence, certification & attestation, audit documentation & reporting.
2. **Direct Taxation** — ITR filing, tax planning & advisory, TDS/TCS compliance, advance tax planning, capital gains advisory, tax notices & assessments, rectification & revision, representation before Income Tax authorities, lower/nil TDS certificate, Form 15CA/15CB.
3. **GST Advisory & Compliance** — registration/amendment, return preparation & filing, GSTR-1/3B, reconciliation, ITC review, GSTR-9, refund assistance, notices/correspondence, advisory & compliance review.
4. **Accounting & Financial Reporting** — bookkeeping, financial statements, ledger scrutiny & finalisation, bank reconciliation, AP/AR management, payroll assistance, MIS reporting, budgeting & financial analysis, accounting system setup & review, audit/closure support.
5. **Corporate & LLP Compliance** — ROC/MCA annual filings, event-based filings, annual compliance for companies/LLPs, director/designated partner compliance, statutory registers, board meeting/AGM documentation, appointment/resignation filings, registered office/capital/management changes, corporate law assistance.
6. **Business Setup & Structuring** — Private Limited, LLP, partnership, proprietorship, OPC and Section 8 incorporation/formation; structure selection; PAN/TAN/GST assistance; post-incorporation compliance.
7. **International Taxation & FEMA** — NRI taxation, foreign income/asset reporting, DTAA advisory, Form 15CA/15CB, FEMA compliance, ODI/FDI advisory, repatriation assistance, cross-border transaction advisory.
8. **Business & Financial Advisory** — financial planning, cash flow/working capital, profitability/cost analysis, budgeting/forecasting, MIS/performance review, process improvement, internal controls, succession/continuity planning.
9. **Banking & Finance Consultancy** — project reports, CMA data, working capital loan assistance, term loan documentation, loan renewal/enhancement, credit appraisal support, subsidy/government scheme assistance, projections/viability reports.
10. **Registrations & Regulatory Compliance** — Udyam/MSME, Shops & Establishments, FSSAI, Professional Tax, IEC, PAN/TAN, DSC, labour law registrations and other registrations.

## Career

The Career section lists three roles:

- **Articled Assistant**
- **Direct Tax Assistant**
- **IDT Tax Assistant**

Each role has an **“Apply Here!”** application form with: Name, Contact Details, Email, Role and Resume Upload, and a Submit button.

Applications are sent directly to the firm's email address, **aspatil.associates@gmail.com** — no Google Form or third-party form service is used. The form does not submit to a server: on Submit, JavaScript composes a pre-filled email (subject `Career Application - <Role> - A S Patil & Associates`, body containing the applicant's name, contact, email and role) and opens it in the visitor's own email app via a `mailto:` link. Because nothing is posted through an insecure form action, the browser does not show the “information you're about to submit is not secure” warning.

Note: a `mailto:` link cannot attach files automatically. If the applicant selects a resume on the page, its file name is included in the email body, and the page asks the applicant to attach the resume in the email before sending.

## Contact

The Contact section has a **“Get in Touch With Us!”** form — Your Name, Contact, Email, Message and a Send button — which works the same way as the Career form: JavaScript composes a pre-filled email (subject `Enquiry for A S Patil & Associates`) to **aspatil.associates@gmail.com** and opens it in the visitor's email app, with no insecure-submission warning and no third-party endpoint.

Beside the form are four large, clearly visible **icon-only** buttons using the official brand logos, in this order. Each button is a direct redirect; no phone number or link text is shown:

1. **Email** — Gmail logo → `mailto:aspatil.associates@gmail.com`
2. **WhatsApp** — WhatsApp logo on its brand green → https://wa.me/917620466779 (generic pre-filled message: “Hello, I would like to enquire about your services.”)
3. **LinkedIn** — LinkedIn logo on its brand blue → the firm's LinkedIn page
4. **Google Maps** — Google Maps pin → directions to the office

## Design

- **Same design language throughout** — the fonts, font sizes, colours and spacing match the established site design: warm white `#FAF6F0`, deep teal `#0E4F4A`, copper `#B87333` (darker copper `#96581F` for buttons), serif display headings with sans-serif body text.
- **Compact layout** — sections are kept short; the firm introduction comes first and Meet the Founder follows after a short scroll.
- **Humanised scrolling animations** — subtle fade-up reveals, founder text sliding in from the left and photo from the right, staggered card entrances, a growing section rule, light parallax on the hero logo and founder photo, and gentle hover lifts. Animations are scroll-driven only (no cursor animations) and respect `prefers-reduced-motion`, in which case content is shown without animation.
- **Responsive** — mobile, tablet and desktop friendly, including adjusted logo/button sizes on small screens.

## ICAI Compliance

Content follows the **ICAI Code of Ethics (2026, 13th edition, applicable from 1 April 2026)**:

- The CA India logo is the only logo used on the website (hero and favicon); no firm logo/monogram is displayed.
- Copy is factual and informational only — no solicitation, superlatives, slogans/catchwords, fees, or testimonials.
- No client names are published.
- Audit and other reserved services are presented for information (pull-only); non-exclusive services such as accounting, tax and consultancy are described factually.

## Repository Files

- `index.html` — the complete single-page website: structure, CSS styling and JavaScript (accordion, scroll animations, and the Career/Contact email-compose forms). No build step.
- `ca-india-logo.jpg` — the official CA India logo used in the header/hero and as the favicon.
- `founder.jpg` — CA Ajinkya Sampatrao Patil's photograph, cropped for the circular Meet the Founder frame.
- `404.html` — custom not-found page.
- `favicon.svg` — favicon asset.
- `og-image.svg` — Open Graph social-preview image.
- `sitemap.xml` — sitemap for search engines: https://as-patil-associates.vercel.app/sitemap.xml
- `robots.txt` — crawler rules pointing to the sitemap: https://as-patil-associates.vercel.app/robots.txt
- `vercel.json` — Vercel configuration, including security headers.
- `SEO-PLAN.md` — the firm's SEO plan (Maharashtra-focused, one article per week).
- `README.md` — this file.

## Tech Stack

- **HTML** — page structure and content (`index.html`)
- **CSS** — styling, layout, responsive design and animation states
- **JavaScript** — accordion behaviour, scroll-reveal animations and composing the Career/Contact emails

The site is fully static with no build step and no dependencies. Open `index.html` in a browser, or serve the folder with any static file server, to run it locally.

## Deployment

Deployed on **Vercel** from the `main` branch of this repository: https://as-patil-associates.vercel.app

Pushing to `main` triggers a new Vercel deployment automatically. No paid plan or trial is used.

## Direct Links

- **Call:** [+91 76204 66779](tel:+917620466779)
- **WhatsApp:** https://wa.me/917620466779
- **Email:** [aspatil.associates@gmail.com](mailto:aspatil.associates@gmail.com)
- **Office:** Office No. 1, Plot No. 22, Parmar Parisar, Bhekrainagar, Phursungi, Hadapsar, Pune, Maharashtra – 412 308 — [see the location on Google Maps](https://www.google.com/maps/search/?api=1&query=A+S+Patil+%26+Associates%2C+Office+No.+1%2C+Plot+No.+22%2C+Parmar+Parisar%2C+Bhekrainagar%2C+Phursungi%2C+Hadapsar%2C+Pune%2C+Maharashtra+412308)
- **LinkedIn (firm):** https://www.linkedin.com/company/as-patil-associates
- **LinkedIn (proprietor):** https://www.linkedin.com/in/ajinkya-patil048

## Contact

- **Firm:** A S PATIL & ASSOCIATES — Chartered Accountants
- **Founder:** CA Ajinkya Sampatrao Patil
- **Phone / WhatsApp:** +91 76204 66779
- **Email:** aspatil.associates@gmail.com
- **Office:** Office No. 1, Plot No. 22, Parmar Parisar, Bhekrainagar, Phursungi, Hadapsar, Pune, Maharashtra – 412 308

---

Built by **PranavX Labs**.

## Search engines, AI crawlers and future Arthgyan articles

- `robots.txt` explicitly allows Googlebot, Bingbot and AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended, Meta-ExternalAgent, CCBot and others) to read the whole site, and points to the sitemap.
- `sitemap.xml` lists the homepage and its sections (About, Founder, Services, Arthgyan, Career, Contact) with lastmod dates. Update `lastmod` whenever content changes.
- `llms.txt` (mirrored as `ai.txt`) is a plain-text summary for AI assistants/LLMs: firm details, all 10 areas of service, founder, career roles, contact details and citation/ICAI notes. Keep it in sync with the website.
- `index.html` carries schema.org JSON-LD (AccountingService/LocalBusiness, founder Person, WebSite, WebPage, Arthgyan Blog, services ItemList), canonical URL, Open Graph and Twitter meta, and index/follow robots meta for Googlebot and Bingbot.
- Future Arthgyan articles: publish each article as its own crawlable HTML page (for example `/arthgyan/<slug>.html`) with a unique title, meta description, canonical URL, Article/BlogPosting JSON-LD (headline, author CA Ajinkya Sampatrao Patil, datePublished, publisher), semantic headings (one h1, then h2/h3), and internal links to the relevant service section. Add every new article URL to `sitemap.xml` and link it from the Arthgyan section and `llms.txt` so Google and AI bots can discover and cite it. Keep articles factual and ICAI-compliant: no fees, testimonials, client names, superlatives or solicitation.

## Forms & Admin Portal (OTP login, 30-min session)

Career and Contact forms submit on the same page to `/api/submit`
(Vercel serverless function) — no email/Outlook redirect, no Google Form.
Submissions (including resume, max 3 MB), Arthgyan posts, OTP hashes and
rate-limit counters are stored privately in **Vercel Blob** (the database;
free on Hobby plan, on the CA's own Vercel account).

Admin portal: `/admin.html`
- Login: admin **email + password** → a 6-digit **OTP is emailed** to the
  admin email (valid 5 minutes, single use, max 5 wrong attempts) →
  entering the OTP opens the portal.
- Session: signed, `HttpOnly; Secure; SameSite=Strict` cookie, **30
  minutes**, then automatic logout. No admin data is served without it.
- Rate limits: 5 login attempts and 10 OTP attempts per IP per 15 minutes.
- Sections: **Career Submissions**, **Enquiries**, and **Posts
  (Arthgyan)** — create/edit/delete posts with title, subject/topic,
  content, attachment link, source links and internal links, as
  Published or Draft. Published posts appear automatically in the
  website's Arthgyan section (loaded from `/api/posts`); drafts never do.
- Passwords and OTPs are never logged; the OTP is stored only as a hash.

### One-time setup (CA account, free)
1. Vercel project (CA account) → **Storage** → Blob store connected
   (auto-adds `BLOB_READ_WRITE_TOKEN`). Already done.
2. Create a free **Resend** account with the CA email
   (caaspatilandassociates@gmail.com) → API Keys → create key.
3. Vercel project → **Settings → Environment Variables** (Production) add:
   - `ADMIN_EMAIL` = caaspatilandassociates@gmail.com
   - `ADMIN_PASSWORD` = strong password (already set; change anytime here)
   - `RESEND_API_KEY` = the Resend key from step 2
   - `SESSION_SECRET` = any long random string (recommended)
   - `OTP_FROM_EMAIL` = optional sender, e.g.
     `A S Patil & Associates <onboarding@resend.dev>` (default). For a
     branded sender, verify a domain in Resend first.
4. Redeploy. Open `/admin.html`, log in with email + password, enter the
   emailed OTP.

Note: with Resend's default sender, OTP email can only be delivered to
the Resend account owner's email — so the Resend account must be created
with the same CA email as `ADMIN_EMAIL`. Until `RESEND_API_KEY` is set,
login shows a clear "OTP email is not configured yet" message; there is
no password-only bypass.
