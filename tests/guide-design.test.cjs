'use strict';
// Guide template (2026-11 redesign) and downloads: server-rendered HTML checks.
// Real Express, EJS and SQLite; isolated database; no .env or external delivery.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), '009-guide-design-'));
process.env.DB_PATH = path.join(temp, 'test.sqlite');
process.env.SESSION_SECRET = 'isolated-guide-design-test-only';
process.env.CANONICAL_BASE_URL = 'https://009compliance.com';
process.env.CAMPAIGN_NOW = '2027-01-15T12:00:00Z';
for (const key of Object.keys(process.env)) if (/^(GOOGLE_|SMTP_|BOOKING_)/.test(key)) delete process.env[key];
const load = Module._load;
Module._load = function(id, parent) {
  if (id === 'dotenv') return { config: () => ({}) };
  if (id === './utils/email' && parent.filename.endsWith('server.js')) return { sendEmail: async () => {} };
  return load.apply(this, arguments);
};
const app = require('../server');
Module._load = load;
const guides = require('../config/guide-content.json');
const experience = require('../config/guide-experience.json');
const testimonials = require('../data/testimonials');
const { guideText } = require('../utils/guide-editorial');
const escape = require('ejs').escapeXML;
let server, base;
const get = (url, options = {}) => fetch(base + url, { redirect: 'manual', ...options });
const pages = {};
const offerGuides = new Set(experience.offerGuides);

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
  for (const url of Object.keys(guides)) pages[url] = await (await get(url)).text();
});
after(async () => {
  await new Promise(resolve => server.close(resolve));
  if (app.locals.stopBackgroundTasks) await app.locals.stopBackgroundTasks();
  await new Promise(resolve => app.locals.db.close(() => resolve()));
  fs.rmSync(temp, { recursive: true, force: true });
});

test('the fixed-fee offer card appears only on the 11 listed FCA authorisation guides, at most twice per guide', () => {
  assert.equal(offerGuides.size, 11);
  for (const [url, html] of Object.entries(pages)) {
    const full = (html.match(/<section class="guide-original-offer/g) || []).length;
    const compact = (html.match(/data-compact-offer\b/g) || []).length;
    if (offerGuides.has(url)) {
      assert.equal(full, 1, url);
      assert.ok(full + compact <= 2, url);
    } else {
      assert.equal(full + compact, 0, url);
      // The CCR007 guide may state the FCA's own £100 late-reporting fee; 009's offer terms never appear.
      assert.ok(!/data-offer-card|offer-card__amount|data-sale-instrument|£600|£500 fixed fee|to get started|per month by Direct Debit/.test(html.slice(html.indexOf('<div class="gx-layout">'), html.indexOf('<div class="gx-trust"'))), url + ': no 009 price on non-FCA guides');
    }
  }
  // Cost guide: end of the article only, never beside the FCA fee figures (S04).
  const cost = pages['/fca-authorisation-cost-car-dealers'];
  assert.equal((cost.match(/data-compact-offer\b/g) || []).length, 0);
  assert.ok(cost.indexOf('<section class="guide-original-offer') > cost.indexOf('id="guide-section-5"'));
  assert.ok(cost.indexOf('<section class="guide-original-offer') < cost.indexOf('id="guide-faq"'));
});

test('every offer card says the fee is 009 Compliance’s, not the FCA’s, and keeps the existing terms line', () => {
  const offer = require('../config/offer');
  for (const url of offerGuides) {
    const html = pages[url];
    const full = html.match(/<section class="guide-original-offer[\s\S]*?<\/section>/)[0];
    assert.ok(full.includes('009 Compliance’s assistance fee, not an FCA fee.'), url);
    assert.ok(full.includes('FCA application fee payable separately.'), url + ': existing terms line kept');
    assert.ok(full.includes(escape(offer.vatStatement)), url + ': the one VAT sentence');
    const compact = (html.match(/<aside class="guide-offer-banner[\s\S]*?<\/aside>/) || [''])[0];
    if (compact) { assert.ok(compact.includes('009 Compliance’s assistance fee, not an FCA fee.'), url); assert.ok(compact.includes('FCA application fee payable separately.'), url); }
    assert.ok(!/not an FCA fee\. FCA application fee payable separately/.test(html), url + ': no repeated fee phrase');
  }
});

test('nothing promotional sits above the quick answer, and the quick answer is snippet-eligible', () => {
  for (const [url, html] of Object.entries(pages)) {
    const answer = html.indexOf('id="quick-answer"');
    assert.ok(answer > 0 && answer > html.indexOf('<h1 id="guide-title"'), url);
    for (const marker of ['data-guide-offer', 'data-compact-offer', 'class="gx-quote"', 'class="gx-trust"', 'id="guide-end-cta"']) {
      const at = html.indexOf(marker);
      if (at >= 0) assert.ok(at > answer, url + ' ' + marker);
    }
    const hero = html.slice(html.indexOf('<header class="gx-hero"'), html.indexOf('</header>', html.indexOf('<header class="gx-hero"')));
    assert.ok(!hero.includes('data-nosnippet'), url + ': quick answer not excluded from snippets');
    assert.ok(hero.includes(escape(guideText(guides[url].answer))), url + ': opening in the quick-answer panel');
  }
});

test('the heading outline holds only article content; promotional blocks carry data-nosnippet', () => {
  for (const [url, html] of Object.entries(pages)) {
    assert.equal((html.match(/<h1\b/g) || []).length, 1, url);
    const blocks = [...html.matchAll(/<(section|aside|div|figure) class="(?:guide-original-offer|gx-help|guide-offer-banner|gx-quote|gx-trust|gx-end|gx-sticky)(?:[ "])[^>]*>/g)];
    assert.ok(blocks.length >= 3, url);
    for (const m of blocks) assert.ok(m[0].includes('data-nosnippet'), url + ' ' + m[0].slice(0, 50));
    for (const re of [/<section class="guide-original-offer[\s\S]*?<\/section>/, /<aside class="gx-help[\s\S]*?<\/aside>/, /<aside class="guide-offer-banner[\s\S]*?<\/aside>/, /<figure class="gx-quote[\s\S]*?<\/figure>/, /<div class="gx-trust[\s\S]*?<\/ul>/, /<div class="gx-end"[\s\S]*?Send a message/]) {
      const block = (html.match(re) || [''])[0];
      assert.ok(!/<h[1-6]\b/.test(block), url + ': no heading in promotional block');
    }
    const h2s = [...html.matchAll(/<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map(m => m[2]);
    const expected = [...guides[url].sections.map(s => escape(guideText(s.title))), 'Frequently asked questions', 'Sources and scope'];
    assert.deepEqual(h2s, expected, url + ': H2 outline = article sections, FAQs, sources');
  }
});

test('every guide has one verbatim testimonial, the trust strip and the end-of-guide CTA', () => {
  const quotes = new Set(testimonials.reviews.map(r => escape(r.excerpt)));
  for (const [url, html] of Object.entries(pages)) {
    const quote = html.match(/<blockquote cite="\/testimonials"><p>([\s\S]*?)<\/p><\/blockquote>/);
    assert.ok(quote && quotes.has(quote[1]), url + ': testimonial quoted exactly');
    assert.equal((html.match(/<figure class="gx-quote"/g) || []).length, 1, url);
    for (const text of ['Our team brings 30+ years in the motor trade', 'Plain-English support', 'Administrative assistance — the FCA makes authorisation decisions']) assert.ok(html.includes(text), url + ' ' + text);
    assert.ok(html.includes('href="/contact#send-message">Send a message'), url);
    assert.ok(/data-gx-sticky hidden/.test(html), url + ': mobile bar hidden until JS shows it');
    assert.ok(!/exit-intent|data-popup|role="dialog"/.test(html), url + ': no pop-ups or interstitials');
  }
});

test('all guide content is in the server-rendered HTML with nothing hidden before JavaScript runs', () => {
  for (const [url, html] of Object.entries(pages)) {
    const article = html.slice(html.indexOf('<article class="gx-article"'), html.lastIndexOf('</article>'));
    const articleText = article.replace(/<[^>]+>/g, '');
    for (const section of guides[url].sections) {
      for (const paragraph of section.paragraphs) assert.ok(articleText.includes(escape(guideText(paragraph))), url + ' ' + section.id);
      for (const row of section.rows) for (const cell of row) assert.ok(article.includes(escape(guideText(cell))), url + ' table cell');
      for (const bullet of section.bullets) assert.ok(article.includes(escape(guideText(bullet))), url + ' bullet');
    }
    assert.ok(!/gx-pending|gx-motion/.test(html), url + ': reveal classes are added only by JavaScript');
    // Editorial sections only (promotional cards are checked elsewhere).
    const editorial = [...article.matchAll(/<section id="(?:guide-section-\d+|guide-faq|guide-sources)"[\s\S]*?<\/section>/g)].map(m => m[0]).join('');
    assert.ok(editorial.length > 1000, url);
    assert.ok(!/<(?:section|p|table|details|ul|ol|li|div)[^>]*(?:\shidden\b|style="[^"]*(?:display:\s*none|opacity:\s*0))/.test(editorial), url + ': article never hidden server-side');
    assert.ok(!/<template/.test(editorial), url);
  }
  const css = fs.readFileSync(path.join(__dirname, '../public/css/guide-premium.css'), 'utf8');
  assert.ok(/\.gx-motion \[data-gx-reveal\]\.gx-pending\{opacity:0/.test(css), 'hidden state only under the JS-added class');
  assert.ok(/@media\(prefers-reduced-motion:reduce\)\{\s*\.gx \*,\.gx \*::before,\.gx \*::after\{animation:none!important;transition:none!important/.test(css), 'reduced motion removes all guide animation');
  const js = fs.readFileSync(path.join(__dirname, '../public/js/guide-premium.js'), 'utf8');
  assert.ok(/if \(!reduced\.matches && 'IntersectionObserver' in window\)/.test(js), 'motion is skipped for reduced-motion users');
});

test('mobile tables stack as cards: every cell is labelled with its column', () => {
  for (const [url, html] of Object.entries(pages)) {
    for (const section of guides[url].sections.filter(s => s.rows.length)) {
      const table = html.slice(html.indexOf('id="' + section.id + '"'), html.indexOf('</table>', html.indexOf('id="' + section.id + '"')));
      for (const column of section.columns) assert.ok(table.includes('data-label="' + escape(guideText(column)) + '"'), url + ' ' + section.id + ' ' + column);
    }
  }
  const css = fs.readFileSync(path.join(__dirname, '../public/css/guide-premium.css'), 'utf8');
  assert.ok(/@media\(max-width:599px\)\{[\s\S]*?\.gx-table tbody tr\{/.test(css) && !/\.gx-table\{[^}]*min-width/.test(css), 'card layout below 600px, no fixed table width');
});

test('the application documents guide lists the FCA motor-dealer items exactly, with a dated check and the tracker', () => {
  const docs = require('../config/fca-application-documents.json');
  const html = pages['/fca-application-documents-motor-dealers'];
  for (const item of docs.items) assert.ok(html.includes('<th scope="row" data-label="Item">' + escape(item.item) + '</th>'), item.item);
  assert.equal(docs.items.length, 25);
  assert.ok(html.includes('FCA list checked <time datetime="2026-11-21">'));
  assert.ok(html.includes('href="/downloads/fca-application-document-tracker.xlsx" download'));
  assert.ok(pages['/how-to-apply-fca-limited-permission-car-dealers'].includes('href="/downloads/fca-application-document-tracker.xlsx"'));
});

test('downloads are served from the logged route with no cookie and no identifiers stored', async () => {
  const referrer = base + '/fca-application-documents-motor-dealers?utm_source=test';
  const response = await get('/downloads/fca-application-document-tracker.xlsx', { headers: { referer: referrer } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  assert.match(response.headers.get('content-disposition'), /attachment; filename="fca-application-document-tracker\.xlsx"/);
  assert.equal(response.headers.get('set-cookie'), null, 'no cookie on downloads');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex');
  const body = Buffer.from(await response.arrayBuffer());
  assert.equal(body.subarray(0, 2).toString(), 'PK', 'xlsx (zip) payload');
  await get('/downloads/fca-application-document-tracker.xlsx', { headers: { referer: 'https://elsewhere.example/page' } });
  await get('/downloads/fca-application-document-tracker.xlsx', { method: 'HEAD' });
  const rows = await new Promise((resolve, reject) => app.locals.db.all('SELECT * FROM download_events ORDER BY id', (error, r) => (error ? reject(error) : resolve(r))));
  assert.deepEqual(rows.map(r => [r.file, r.referrer_path]), [['fca-application-document-tracker.xlsx', '/fca-application-documents-motor-dealers'], ['fca-application-document-tracker.xlsx', '']], 'GET only; same-site path only, no query string');
  assert.deepEqual(Object.keys(rows[0]).sort(), ['created', 'file', 'id', 'referrer_path'], 'no IP, user agent or identifier columns');
  assert.equal((await get('/downloads/unknown.xlsx')).status, 404);
  assert.equal((await get('/downloads/..%2Fserver.js')).status, 404);
  assert.equal((await get('/downloads/%2e%2e%2fconfig%2foffer.js')).status, 404);
  const summary = await app.locals.downloads.summary();
  assert.equal(summary.reduce((total, row) => total + row.downloads, 0), 2);
});
