// node clip.cjs <url> <width> <selector> <out>
const { chromium } = require(require('path').resolve('.qa/node_modules/playwright-core'));
(async () => { const [url, w, sel, out] = process.argv.slice(2); const b = await chromium.launch();
 const p = await b.newPage({ viewport: { width: +w, height: 900 }, reducedMotion: 'reduce' }); await p.goto(url, { waitUntil: 'networkidle' });
 const el = await p.$(sel); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: out });
 console.log(await el.evaluate(e => { const li = e.querySelector('li'); return li ? getComputedStyle(li).display + ' ' + getComputedStyle(li).flexDirection : getComputedStyle(e).backgroundImage.slice(0,80); }));
 await b.close(); })();
