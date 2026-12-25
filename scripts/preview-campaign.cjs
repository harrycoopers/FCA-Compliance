'use strict';
/*
 * Local preview of a campaign phase without changing any clock.
 *   npm run preview:sale     → 15 January 2027 (January Sale running)
 *   npm run preview:after    → 15 February 2027 (sale over, standard price)
 *   npm run preview:before   → 28 December 2026 (before the sale, no price shown)
 * It only sets CAMPAIGN_NOW for this process and then starts the normal local
 * development server (scripts/dev-server.cjs): local database, no emails, no
 * Sheets sync and no real bookings. Nothing is published.
 */
const moments = { sale: '2027-01-15T12:00:00Z', after: '2027-02-15T12:00:00Z', before: '2026-12-20T12:00:00Z' };
const phase = process.argv[2] || 'sale';
const at = moments[phase] || phase;
if (Number.isNaN(new Date(at).getTime())) {
  console.error('Use: node scripts/preview-campaign.cjs sale | after | before | <ISO date-time>');
  process.exit(1);
}
process.env.CAMPAIGN_NOW = at;
console.log(`[009 Preview] Campaign clock fixed at ${at} for this preview only.`);
require('./dev-server.cjs');
