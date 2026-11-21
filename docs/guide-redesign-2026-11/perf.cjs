// node docs/guide-redesign-2026-11/perf.cjs <baseUrl>: throttled mobile (4x CPU, 1.6 Mbps, 150 ms RTT), 390px.
const { chromium } = require(require('path').resolve('.qa/node_modules/playwright-core'));
(async () => {
  const base = process.argv[2]; const b = await chromium.launch(); const out = [];
  for (const url of ['/do-motor-dealers-need-fca-authorisation', '/fca-authorisation-cost-car-dealers', '/what-is-ccr009']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.addInitScript(() => { window.__lcp = 0; window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(base + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    const lcp = await p.evaluate(() => window.__lcp);
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } }); await p.waitForTimeout(800);
    out.push({ url, lcpMs: Math.round(lcp), cls: +(await p.evaluate(() => window.__cls)).toFixed(4) }); await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
