'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const zlib = require('node:zlib');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '../../../.qa/node_modules/playwright-core');

const label = process.argv[2];
const preview = new URL(process.argv[3] || 'http://127.0.0.1:4187');
if (!/^[a-z0-9-]+$/.test(label || '') || !['localhost', '127.0.0.1', '[::1]'].includes(preview.hostname)) {
  throw new Error('Use: node hub_mobile_performance.cjs <label> [local preview origin]');
}
const directory = path.join(__dirname, 'performance');
const publicRoot = path.resolve(__dirname, '../../../public');
const baseline = path.join(directory, 'hub-007.html.gz');
const mime = { '.css': 'text/css', '.js': 'application/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };
const median = values => values.slice().sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function collect(context, base, variant, repeat) {
  await context.route('**/*', route => {
    return new URL(route.request().url()).origin === base ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1600000 / 8, uploadThroughput: 750000 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.hubPerf = { lcpMs: null, cls: 0, blockingMs: 0 };
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) window.hubPerf.lcpMs = entry.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.hubPerf.cls += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) window.hubPerf.blockingMs += Math.max(0, entry.duration - 50);
    }).observe({ type: 'longtask', buffered: true });
  });
  await page.goto(base + '/articles?variant=' + variant, { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  const result = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    return {
      ...window.hubPerf,
      fcpMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || null,
      requests: resources.length + 1,
      htmlBytes: nav.encodedBodySize,
      encodedBytes: resources.reduce((n, resource) => n + resource.encodedBodySize, nav.encodedBodySize),
      overflow: document.documentElement.scrollWidth > innerWidth,
      articleLinks: new Set([...document.querySelectorAll('main a[href^="/articles/"]')].map(a => a.pathname)).size,
      domElements: document.querySelectorAll('*').length
    };
  });
  return { variant, repeat, ...result, errors };
}

(async () => {
  fs.mkdirSync(directory, { recursive: true });
  const snapshotFile = path.join(directory, label + '.html.gz');
  const resultsFile = path.join(directory, label + '.json');
  if (fs.existsSync(snapshotFile) || fs.existsSync(resultsFile)) throw Error('This measurement label already exists.');
  const response = await fetch(new URL('/articles', preview));
  if (response.status !== 200) throw Error('Unable to fetch the local hub.');
  let html = await response.text();
  html = html.replace(/(<meta name="csrf-token" content=")[^"]*/gi, '$1LOCAL-PREVIEW');
  html = html.replace(/(<input[^>]*name="_csrf"[^>]*value=")[^"]*/gi, '$1LOCAL-PREVIEW');
  const variants = { current: Buffer.from(html) };
  if (fs.existsSync(baseline)) variants.baseline = zlib.gunzipSync(fs.readFileSync(baseline));
  if (!variants.baseline && label !== 'hub-007') throw Error('Capture the baseline with label hub-007 first.');
  fs.writeFileSync(snapshotFile, zlib.gzipSync(variants.current));
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let bytes, type;
    if (url.pathname === '/articles') {
      bytes = variants[url.searchParams.get('variant')] || variants.current;
      type = 'text/html; charset=utf-8';
    } else {
      const target = path.resolve(publicRoot, '.' + decodeURIComponent(url.pathname));
      if (!target.startsWith(publicRoot + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.writeHead(404).end(); return;
      }
      bytes = fs.readFileSync(target);
      type = mime[path.extname(target)] || 'application/octet-stream';
    }
    const zip = /^(text\/|application\/javascript|image\/svg)/.test(type);
    if (zip) bytes = zlib.gzipSync(bytes);
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Content-Length': bytes.length, ...(zip ? { 'Content-Encoding': 'gzip' } : {}) });
    res.end(bytes);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  try {
    const runs = [];
    for (let repeat = 1; repeat <= 5; repeat++) {
      const sequence = !variants.baseline ? ['current'] : repeat % 2 ? ['baseline', 'current'] : ['current', 'baseline'];
      for (const variant of sequence) {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true });
        try { runs.push(await collect(ctx, base, variant, repeat)); } finally { await ctx.close(); }
      }
    }
    const summaries = {};
    for (const variant of Object.keys(variants)) {
      const set = runs.filter(run => run.variant === variant);
      summaries[variant] = Object.fromEntries(['fcpMs','lcpMs','cls','blockingMs','requests','htmlBytes','encodedBytes','articleLinks','domElements'].map(key => [key, median(set.map(run => run[key]))]));
    }
    const report = {
      captured: new Date().toISOString(), label, browser: browser.version(), cpu: os.cpus()[0].model,
      platform: os.platform() + ' ' + os.release(), conditions: '5 cold contexts per variant; 390×844, DPR 1, 4× CPU, 150ms, 1.6Mbps down/750kbps up, external traffic blocked, identical local gzip replay, 3s at top. Baseline and current alternate when both exist.',
      reference: 'scripts/guide-improvements-performance.cjs', summaries, runs
    };
    fs.writeFileSync(resultsFile, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(summaries));
    if (runs.some(run => run.errors.length || run.overflow || run.lcpMs === null)) process.exitCode = 1;
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
