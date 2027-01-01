// Unit tests for auth/validation logic. Run: node tests/run.mjs
// No network, no Blob: only pure helpers are exercised.
process.env.ADMIN_PASSWORD = 'test-password-not-real';
process.env.ADMIN_EMAIL = 'admin@example.com';
import assert from 'node:assert';
import { makeSession, verifySession, hashOtp, safeEqual, originAllowed, slugify, SESSION_SECONDS } from '../api/_auth.js';
import { validateResume } from '../api/submit.js';
import { validUrl } from '../api/posts.js';

let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message); } };

const now = Math.floor(Date.now() / 1000);
t('valid session verifies with 30-min expiry', () => {
  const s = verifySession(makeSession(1, now), now);
  assert.equal(s.sub, 'admin@example.com'); assert.equal(s.exp - s.iat, SESSION_SECONDS);
});
t('expired session rejected (server-side)', () =>
  assert.equal(verifySession(makeSession(1, now - SESSION_SECONDS - 1), now), null));
t('tampered session rejected', () => {
  const tok = makeSession(1, now);
  assert.equal(verifySession(tok.slice(0, -2) + 'xx', now), null);
  assert.equal(verifySession('garbage', now), null);
});
t('session carries revocation version', () =>
  assert.equal(verifySession(makeSession(7, now), now).ver, 7));
t('otp hash is not the otp and is stable', () => {
  assert.notEqual(hashOtp('123456'), '123456');
  assert.equal(hashOtp('123456'), hashOtp('123456'));
  assert.notEqual(hashOtp('123456'), hashOtp('123457'));
});
t('safeEqual', () => { assert.ok(safeEqual('a', 'a')); assert.ok(!safeEqual('a', 'b')); });
t('CSRF origin check', () => {
  const req = o => ({ headers: { host: 'site.example', ...(o ? { origin: o } : {}) } });
  assert.ok(originAllowed(req('https://site.example')));
  assert.ok(!originAllowed(req('https://evil.example')));
  assert.ok(!originAllowed(req(null)));
});
t('slugify', () => {
  assert.equal(slugify('GST Filing: FY 2026-27!'), 'gst-filing-fy-2026-27');
  assert.equal(slugify('---'), '');
});
t('post URL validation', () => {
  assert.ok(validUrl('https://example.com')); assert.ok(validUrl('/#services'));
  assert.ok(!validUrl('javascript:alert(1)')); assert.ok(!validUrl('//evil.example'));
});
const b64 = buf => buf.toString('base64');
t('resume: valid PDF accepted', () =>
  assert.equal(validateResume('cv.pdf', 'application/pdf', b64(Buffer.from('%PDF-1.4 hello'))), ''));
t('resume: fake PDF (magic bytes) rejected', () =>
  assert.match(validateResume('cv.pdf', 'application/pdf', b64(Buffer.from('not a pdf'))), /content/));
t('resume: wrong type/extension rejected', () => {
  assert.match(validateResume('cv.exe', 'application/x-msdownload', b64(Buffer.from('MZ'))), /PDF, DOC or DOCX/);
  assert.match(validateResume('cv.docx', 'application/pdf', b64(Buffer.from('%PDF-1.4'))), /extension/);
});
t('resume: oversized rejected', () =>
  assert.match(validateResume('cv.pdf', 'application/pdf',
    b64(Buffer.concat([Buffer.from('%PDF'), Buffer.alloc(3 * 1024 * 1024)]))), /too large/));
t('resume: absent is allowed', () => assert.equal(validateResume('', '', ''), ''));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
