// Regenerate assets/resume.pdf from the built /resume/ page.
// Usage: bundle exec jekyll build && (cd _site && python3 -m http.server 4123 &) && node scripts/build_resume_pdf.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(process.env.RESUME_URL || 'http://127.0.0.1:4123/resume/');
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => (d.open = true)));
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: 'assets/resume.pdf', format: 'Letter', printBackground: true, preferCSSPageSize: true });
  await b.close();
})();
