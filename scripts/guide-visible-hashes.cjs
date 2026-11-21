'use strict';
// Records each guide's visible-text hash with its `modified` value (config/guide-visible-hashes.json).
// scripts/release-final-check.cjs fails when visible text changes without a new `modified` date, or
// when `modified` changes without a visible change. After an approved content release, run:
//   node scripts/guide-visible-hashes.cjs --write
const fs = require('node:fs');
const path = require('node:path');
const { visibleHash } = require('../utils/guide-visible-text');
const file = path.join(__dirname, '..', 'config', 'guide-visible-hashes.json');
const guides = require('../config/guide-content.json');
const current = Object.fromEntries(Object.entries(guides).map(([url, guide]) => [url, { hash: visibleHash(guide), modified: guide.modified }]));
function compare(recorded = JSON.parse(fs.readFileSync(file, 'utf8'))) {
  const issues = [];
  for (const [url, now] of Object.entries(current)) {
    const was = recorded[url];
    if (!was) { issues.push(url + ': no recorded hash'); continue; }
    if (was.hash !== now.hash && was.modified === now.modified) issues.push(url + ': visible text changed but modified did not');
    if (was.hash === now.hash && was.modified !== now.modified) issues.push(url + ': modified changed without a visible text change');
  }
  return issues;
}
if (require.main === module) {
  if (process.argv.includes('--write')) { fs.writeFileSync(file, JSON.stringify(current, null, 2) + '\n'); console.log('Recorded ' + Object.keys(current).length + ' guides.'); }
  else { const issues = compare(); console.log(issues.length ? issues.join('\n') : 'Visible text and modified dates agree.'); process.exitCode = issues.length ? 1 : 0; }
}
module.exports = { compare, current };
