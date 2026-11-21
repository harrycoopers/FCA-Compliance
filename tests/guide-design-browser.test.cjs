'use strict';
// Guide template (2026-11 redesign): rendered checks in Chromium (playwright-core from .qa/).
// Skipped, not failed, when the browser is unavailable; release-final-check runs its own browser checks.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const Module = require('node:module');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), '009-guide-browser-'));
process.env.DB_PATH = path.join(temp, 'test.sqlite');
process.env.SESSION_SECRET = 'isolated-guide-browser-test-only';
process.env.CANONICAL_BASE_URL = 'https://009compliance.com';
process.env.CAMPAIGN_NOW = '2026-11-21T12:00:00Z';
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
let chromium = null;
try { ({ chromium } = require(process.env.PLAYWRIGHT_MODULE || path.join(__dirname, '..', '.qa/node_modules/playwright-core'))); } catch { chromium = null; }
const skip = chromium ? false : 'playwright-core not installed in .qa/';
let server, base, browser;
const SAMPLE = ['/do-motor-dealers-need-fca-authorisation', '/fca-authorisation-cost-car-dealers', '/what-is-ccr009'];

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
  if (chromium) browser = await chromium.launch({ headless: true });
});
after(async () => {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  if (app.locals.stopBackgroundTasks) await app.locals.stopBackgroundTasks();
  await new Promise(resolve => app.locals.db.close(() => resolve()));
  fs.rmSync(temp, { recursive: true, force: true });
});

async function open(url, options = {}) {
  const context = await browser.newContext({ viewport: { width: options.width || 390, height: 844 }, reducedMotion: options.reduced ? 'reduce' : 'no-preference', javaScriptEnabled: options.js !== false, isMobile: (options.width || 390) < 768, hasTouch: (options.width || 390) < 768 });
  await context.route('**/*', route => (route.request().url().startsWith(base) ? route.continue() : route.abort()));
  const page = await context.newPage();
  if (options.before) await options.before(page, context);
  await page.goto(base + url, { waitUntil: 'networkidle' });
  return { page, context };
}

test('390px: no guide table scrolls sideways and no page overflows (all 24 guides)', { skip }, async () => {
  for (const url of Object.keys(guides)) {
    const { page, context } = await open(url);
    const result = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      tables: [...document.querySelectorAll('.gx-table-wrap')].map(wrap => ({ wrap: wrap.clientWidth, content: wrap.scrollWidth, cellsVisible: [...wrap.querySelectorAll('td, tbody th')].every(cell => cell.getBoundingClientRect().right <= document.documentElement.clientWidth + 1) }))
    }));
    assert.ok(result.page <= 390, url + ' page width ' + result.page);
    for (const table of result.tables) { assert.ok(table.content <= table.wrap + 1, url + ' table ' + JSON.stringify(table)); assert.ok(table.cellsVisible, url + ' every cell on screen'); }
    await context.close();
  }
});

test('prefers-reduced-motion: no animation or transition runs and nothing waits to be revealed', { skip }, async () => {
  for (const url of SAMPLE) for (const width of [1440, 390]) {
    const { page, context } = await open(url, { reduced: true, width });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } });
    const state = await page.evaluate(() => {
      const root = document.querySelector('.gx');
      const running = document.getAnimations().filter(a => root.contains(a.effect && a.effect.target) && a.playState === 'running').map(a => (a.animationName || a.transitionProperty || 'animation') + ' on ' + (a.effect.target.className || a.effect.target.tagName));
      const hidden = [...root.querySelectorAll('[data-gx-reveal], .gx-section')].filter(el => getComputedStyle(el).opacity !== '1' || getComputedStyle(el).transform !== 'none').length;
      return { motion: root.classList.contains('gx-motion'), pending: root.querySelectorAll('.gx-pending').length, running, hidden };
    });
    assert.equal(state.motion, false, url);
    assert.equal(state.pending, 0, url);
    assert.deepEqual(state.running, [], url + ' ' + width);
    assert.equal(state.hidden, 0, url);
    await context.close();
  }
});

test('JavaScript disabled: every section, table, FAQ and the quick answer are visible', { skip }, async () => {
  for (const url of SAMPLE) {
    const { page, context } = await open(url, { js: false, width: 1440 });
    const state = await page.evaluate(() => {
      const visible = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity === '1' && r.height > 0; };
      return {
        answer: visible(document.querySelector('#quick-answer')),
        sections: [...document.querySelectorAll('.gx-section')].map(visible),
        tables: [...document.querySelectorAll('.gx-table')].map(visible),
        faqs: [...document.querySelectorAll('.gx-faq__item summary')].map(visible),
        toc: document.querySelector('#guide-navigation details').open,
        sticky: document.querySelector('[data-gx-sticky]').hidden
      };
    });
    assert.ok(state.answer, url);
    assert.ok(state.sections.length >= 6 && state.sections.every(Boolean), url + ' sections');
    assert.ok(state.tables.every(Boolean), url + ' tables');
    assert.ok(state.faqs.length >= 3 && state.faqs.every(Boolean), url + ' FAQs');
    assert.ok(state.toc, url + ' contents open without JS');
    assert.ok(state.sticky, url + ' booking bar stays hidden without JS');
    await context.close();
  }
});

test('performance budget at 390px on throttled mobile: LCP ≤ 2.5s and CLS ≤ 0.05 on 3 guides', { skip }, async () => {
  for (const url of SAMPLE) {
    const { page, context } = await open(url, { before: async (page, context) => {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.addInitScript(() => {
        window.__lcp = 0; window.__cls = 0;
        new PerformanceObserver(list => { for (const e of list.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
    } });
    await page.waitForTimeout(800);
    const lcp = await page.evaluate(() => window.__lcp);
    // Scroll the whole guide so reveals, the offer card and the sticky bar all run.
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } });
    await page.waitForTimeout(800);
    const cls = await page.evaluate(() => window.__cls);
    assert.ok(lcp > 0 && lcp <= 2500, url + ' LCP ' + Math.round(lcp) + 'ms');
    assert.ok(cls <= 0.05, url + ' CLS ' + cls.toFixed(4));
    await context.close();
  }
});

test('rendered heading outline contains no promotional headings; promotions sit below the quick answer', { skip }, async () => {
  for (const url of SAMPLE) for (const width of [1440, 390]) {
    const { page, context } = await open(url, { width });
    const state = await page.evaluate(() => {
      const answer = document.querySelector('#quick-answer').getBoundingClientRect().bottom + scrollY;
      const promos = [...document.querySelectorAll('[data-guide-offer], [data-compact-offer], .gx-quote, .gx-trust, .gx-end')].map(el => el.getBoundingClientRect().top + scrollY);
      return {
        promoHeadings: [...document.querySelectorAll('h1, h2, h3, h4')].filter(h => h.closest('[data-nosnippet]')).map(h => h.textContent.trim()),
        abovePromos: promos.filter(top => top < answer).length
      };
    });
    assert.deepEqual(state.promoHeadings, [], url);
    assert.equal(state.abovePromos, 0, url);
    await context.close();
  }
});

test('mobile booking bar: appears after the quick answer, hides at the end CTA, and can be dismissed', { skip }, async () => {
  const { page, context } = await open('/what-is-ccr009');
  const bar = page.locator('[data-gx-sticky]');
  assert.equal(await bar.evaluate(el => el.classList.contains('is-away') || el.hidden), true, 'not shown at the top');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#guide-section-1').getBoundingClientRect().top + scrollY));
  await page.waitForTimeout(400);
  assert.equal(await bar.evaluate(el => !el.hidden && !el.classList.contains('is-away')), true, 'shown after the quick answer');
  await page.evaluate(() => document.querySelector('#guide-end-cta').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(400);
  assert.equal(await bar.evaluate(el => el.classList.contains('is-away')), true, 'hidden while the end CTA is on screen');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#guide-section-2').getBoundingClientRect().top + scrollY));
  await page.waitForTimeout(400);
  await page.click('[data-gx-sticky-close]');
  assert.equal(await bar.evaluate(el => el.hidden), true, 'dismissed');
  await context.close();
  const desktop = await open('/what-is-ccr009', { width: 1440 });
  await desktop.page.evaluate(() => window.scrollTo(0, 3000));
  await desktop.page.waitForTimeout(300);
  assert.equal(await desktop.page.locator('[data-gx-sticky]').isVisible(), false, 'mobile only');
  await desktop.context.close();
});

test('added guide JavaScript stays within 15KB gzipped', () => {
  const js = fs.readFileSync(path.join(__dirname, '../public/js/guide-premium.js'));
  const size = zlib.gzipSync(js, { level: 9 }).length;
  assert.ok(size <= 15 * 1024, 'guide-premium.js ' + size + ' bytes gzipped');
});
