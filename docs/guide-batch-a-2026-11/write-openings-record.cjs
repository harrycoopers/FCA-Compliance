'use strict';
// Writes OPENINGS-AND-FAQS.md (openings, FAQ answers and titles, before/after) from content-evidence.json.
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..', '..');
const { guideText } = require(path.join(root, 'utils/guide-editorial'));
const ev = require('./content-evidence.json'); const guides = require(path.join(root, 'config/guide-content.json'));
const pick = ev.changes.filter(c => c.section === 'answer' || /^faqs\.\d+\.answer$/.test(c.section) || (c.guide === '/how-to-apply-fca-limited-permission-car-dealers' && c.section === 'sections.4.paragraphs'));
let md = '# Batch A: openings and FAQ answers, before and after\n\nGenerated from `content-evidence.json` (checked ' + ev.checked + '). Text shown as rendered (editorial formatting applied).\n';
for (const c of pick) {
  const label = c.section === 'answer' ? 'Opening' : c.section.startsWith('faqs') ? 'FAQ: ' + guideText(guides[c.guide].faqs[+c.section.split('.')[1]].question) : 'Step 5 paragraphs';
  const show = v => Array.isArray(v) ? v.map(guideText).join(' ¶ ') : guideText(v);
  md += `\n## ${c.guide} — ${label}\n\n**Before:** ${show(c.before)}\n\n**After:** ${show(c.after)}\n\n**Sources:** ${c.sources.map(s => `[${s.label}](${s.url})`).join(' · ')}\n`;
}
md += '\n## Page titles shortened to 60 characters or fewer\n\n';
const before = require('./registry-before.json'), after = require(path.join(root, 'config/seo-pages.json'));
for (const u of Object.keys(after)) if (before[u].title !== after[u].title) md += `- ${u}: "${before[u].title}" (${before[u].title.length}) → "${after[u].title}" (${after[u].title.length})\n`;
fs.writeFileSync(path.join(__dirname, 'OPENINGS-AND-FAQS.md'), md);
