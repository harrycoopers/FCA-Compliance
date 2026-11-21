'use strict';
// Guide resources served from downloads/ (outside public/, so no request bypasses this route).
// Each GET is logged as the file name and the same-site referring path only: no IP address,
// user agent, cookie or identifier. Registered before the session middleware, so a download
// never sets a cookie.
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../config/downloads.json');

function createDownloads({ db, root, ready }) {
  const dir = path.join(root, 'downloads');
  const run = (sql, params = []) => new Promise((resolve, reject) => db.run(sql, params, error => (error ? reject(error) : resolve())));
  const all = (sql, params = []) => new Promise((resolve, reject) => db.all(sql, params, (error, rows) => (error ? reject(error) : resolve(rows))));
  const tableReady = Promise.resolve(ready).then(() => run(`CREATE TABLE IF NOT EXISTS download_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file TEXT NOT NULL,
    referrer_path TEXT NOT NULL DEFAULT '',
    created TEXT NOT NULL)`));
  const referrerPath = req => {
    const referrer = req.get('referer');
    if (!referrer) return '';
    try {
      const url = new URL(referrer);
      return url.host === req.get('host') ? url.pathname.slice(0, 200) : '';
    } catch { return ''; }
  };
  async function handler(req, res, next) {
    const name = req.params.file;
    const meta = Object.hasOwn(registry.files, name) ? registry.files[name] : null;
    if (!meta || path.basename(name) !== name) return next();
    const full = path.join(dir, name);
    if (!fs.existsSync(full)) return next();
    if (req.method === 'GET') {
      try {
        await tableReady;
        await run('INSERT INTO download_events (file, referrer_path, created) VALUES (?, ?, ?)', [name, referrerPath(req), new Date().toISOString()]);
      } catch (error) { console.error(`[009 Downloads] Could not log ${name}: ${error.message}`); }
    }
    res.set({
      'Content-Type': meta.contentType,
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex'
    });
    res.sendFile(full);
  }
  // Weekly usage by file and referring guide (for the measurement plan; staff use only).
  const summary = async () => { await tableReady; return all(`SELECT file, referrer_path, strftime('%Y-%W', created) AS week, COUNT(*) AS downloads FROM download_events GROUP BY 1, 2, 3 ORDER BY 3 DESC, 4 DESC`); };
  return { handler, summary, tableReady };
}
module.exports = { createDownloads };
