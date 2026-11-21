// Usage: node docs/guide-redesign-2026-11/shoot.cjs <baseUrl> <outDir>
const { chromium } = require(require('path').resolve('.qa/node_modules/playwright-core'));
const pages = ['/do-motor-dealers-need-fca-authorisation', '/fca-authorisation-cost-car-dealers', '/what-is-ccr009'];
(async () => {
  const [base, out] = process.argv.slice(2);
  const browser = await chromium.launch();
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844, mobile: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, reducedMotion: 'reduce', isMobile: !!vp.mobile, hasTouch: !!vp.mobile });
    for (const p of pages) {
      const page = await ctx.newPage();
      await page.goto(base + p, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      const slug = p.slice(1);
      await page.screenshot({ path: `${out}/${slug}-${vp.name}-top.png` });
      await page.screenshot({ path: `${out}/${slug}-${vp.name}-full.png`, fullPage: true });
      const info = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, overflowTables: [...document.querySelectorAll('.gx-table-wrap')].filter(w => w.scrollWidth > w.clientWidth + 1).length }));
      console.log(vp.name, p, JSON.stringify(info));
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
})();
