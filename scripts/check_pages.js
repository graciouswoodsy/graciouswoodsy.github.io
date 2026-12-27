// Open every built page at desktop and phone width, so a design change doesn't need a manual look
// at each one. Fails on low-contrast text or icons, sideways scrolling, and broken images.
// Usage: bundle exec jekyll build --drafts -d /tmp/site-check
//        node scripts/check_pages.js /tmp/site-check /tmp/page-screenshots
// Saves one screenshot per page and width, plus overview.html showing them all.
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const site = path.resolve(process.argv[2] || '_site');
const out = path.resolve(process.argv[3] || 'page-screenshots');
const SKIP = [/^\/projects\/recovery\//]; // has its own look on purpose
const WIDTHS = { desktop: 1280, phone: 390 };
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4' };

function pages(dir = site) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) return pages(file);
    if (!e.name.endsWith('.html') || /http-equiv="refresh"/.test(fs.readFileSync(file, 'utf8'))) return [];
    const url = '/' + path.relative(site, file).split(path.sep).join('/').replace(/(^|\/)index\.html$/, '$1');
    return SKIP.some((s) => s.test(url)) ? [] : [url];
  }).sort();
}

const server = http.createServer((req, res) => {
  let file = path.join(site, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (file.endsWith(path.sep)) file += 'index.html';
  fs.readFile(file, (err, body) => {
    res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(err ? 'not found' : body);
  });
});

// Runs inside the page.
function inspect() {
  const problems = new Set();
  const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const rgba = (css) => { // any CSS color to [r, g, b, alpha]
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = css; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, under, a = top[3]) => [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1);
  const background = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) layers.push(rgba(getComputedStyle(e).backgroundColor));
    return layers.reverse().reduce((under, c) => over(c, under), [255, 255, 255, 1]);
  };
  const lum = (c) => [0.2126, 0.7152, 0.0722].reduce((s, w, i) => {
    const v = c[i] / 255; return s + w * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  }, 0);
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const visible = (el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 0;

  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode.data.trim(), el = walk.currentNode.parentElement;
    if (!text || el.closest('script, style, noscript') || !visible(el)) continue;
    const s = getComputedStyle(el), size = parseFloat(s.fontSize), bg = background(el);
    const need = size >= 24 || (size >= 18.66 && s.fontWeight >= 700) ? 3 : 4.5; // WCAG AA
    const got = contrast(over(rgba(s.color), bg), bg);
    if (got < need) problems.add(`hard to read (contrast ${got.toFixed(1)}, needs ${need}): "${text.slice(0, 50)}"`);
  }
  for (const el of document.querySelectorAll('svg path, svg circle, svg rect')) {
    if (!visible(el.closest('svg'))) continue;
    const s = getComputedStyle(el), bg = background(el.closest('svg').parentElement);
    const best = Math.max(0, ...['fill', 'stroke'].filter((k) => s[k] !== 'none').map((k) => {
      const c = rgba(s[k]); return contrast(over(c, bg, c[3] * s[k + 'Opacity']), bg);
    }));
    if (best && best < 3) problems.add(`icon hard to see (contrast ${best.toFixed(1)}, needs 3): ${el.closest('a')?.getAttribute('aria-label') || 'icon'}`);
  }
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth) problems.add(`scrolls sideways by ${doc.scrollWidth - doc.clientWidth}px`);
  for (const img of document.images) if (visible(img) && !img.naturalWidth) problems.add(`broken image: ${img.getAttribute('src')}`);
  return [...problems];
}

(async () => {
  const urls = pages();
  if (!urls.length) throw new Error(`No pages found in ${site}`);
  fs.mkdirSync(out, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const shots = [];
  let failed = 0;
  await Promise.all(Object.entries(WIDTHS).map(async ([label, width]) => {
    const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    for (const url of urls) {
      const response = await page.goto(base + url, { waitUntil: 'load' });
      // Lazy images only load once scrolled to; load them all before looking.
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => {
        i.loading = 'eager'; return i.decode().catch(() => {});
      })]));
      if (await page.$('#traces')) await page.waitForTimeout(1000); // the home traces fade in
      const problems = response.ok() ? await page.evaluate(inspect) : [`status ${response.status()}`];
      const name = `${url.replace(/^\/|\/$/g, '').replace(/[^\w-]+/g, '-') || 'home'}-${label}.png`;
      await page.screenshot({ path: path.join(out, name), fullPage: true });
      shots.push({ url, label, name, problems });
      failed += problems.length;
      console.log([`${problems.length ? 'FAIL' : 'ok  '} ${label.padEnd(7)} ${url}`, ...problems.map((p) => `       - ${p}`)].join('\n'));
    }
    await page.close();
  }));
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  fs.writeFileSync(path.join(out, 'overview.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Every page</title>
<style>body{font:14px sans-serif;margin:24px;background:#ddd}main{display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}figure{margin:0}figcaption{margin-bottom:6px}.bad{color:#b00020;max-width:460px}.desktop img{width:460px}.phone img{width:180px}</style>
<main>${shots.map((s) => `<figure class="${s.label}"><figcaption>${esc(s.url)}${s.problems.map((p) => `<div class="bad">${esc(p)}</div>`).join('')}</figcaption><a href="${s.name}"><img src="${s.name}"></a></figure>`).join('\n')}</main>`);
  await browser.close();
  server.close();
  console.log(failed ? `${failed} problem(s) found.` : `All ${urls.length} pages look readable at both widths.`);
  process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
