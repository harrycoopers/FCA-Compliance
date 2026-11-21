'use strict';
// S07: what a reader sees in a guide's article (everything except metadata such as seoTitle,
// description, related links and dates). A change here is what justifies a new `modified` date.
const crypto = require('node:crypto');
const visibleText = guide => JSON.stringify([
  guide.title, guide.answer, guide.updateSummary || '',
  (guide.siblings || []).map(s => [s.need, s.title || '', s.href]),
  guide.sections.map(s => [s.title, s.paragraphs, s.columns, s.rows, s.bullets, s.links, (s.sources || []).map(x => [x.label, x.href])]),
  guide.faqs.map(f => [f.question, f.answer]),
  guide.sources.map(s => [s.label, s.href])
]);
const visibleHash = guide => crypto.createHash('sha256').update(visibleText(guide)).digest('hex').slice(0, 20);
module.exports = { visibleText, visibleHash };
