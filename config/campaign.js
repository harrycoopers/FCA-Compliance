/*
 * January Sale — one configurable campaign window.
 *
 * The sale runs from the START of 25 December 2026 (opened early on the owner's instruction) to the END of 31 January 2027,
 * Europe/London time. In January the UK is on GMT (UTC+0), so the window is
 * 2027-01-01T00:00:00Z up to (not including) 2027-02-01T00:00:00Z. Change the
 * dates here and every page, label, /ai-info, /llms.txt and the structured
 * data follow. Prices live in config/offer.js.
 *
 * Three phases, decided server-side on every request (no JavaScript needed):
 *   before → the sale has not started. No price is shown (see beforeSale below).
 *   sale   → the sale price from config/offer.js.
 *   after  → the standard price from config/offer.js, with no sale wording.
 *
 * Nothing publishes itself: the phase depends only on the clock. To preview a
 * phase locally without touching any clock, set CAMPAIGN_NOW, for example
 *   npm run preview:sale     (15 January 2027)
 *   npm run preview:after    (15 February 2027)
 *   npm run preview:before   (28 December 2026)
 * This file never touches billing: existing customers are unaffected.
 */
const offer = require('./offer');

const SALE_NAME = 'January Sale';
const START_ISO = '2026-12-25T00:00:00Z';      // start of Fri 25 Dec 2026, Europe/London (sale opened early)
const END_ISO = '2027-02-01T00:00:00Z';        // end of Sun 31 Jan 2027, Europe/London
const STARTS_LABEL = '25 December 2026';
const CLOSING_LABEL = '31 January 2027';       // shown to visitors (also without JavaScript)
const CLOSING_DATE_ISO = '2027-01-31';         // machine-readable closing date for <time>
const AFTER_FROM_LABEL = '1 February 2027';    // first day of the standard price
const AFTER_FROM_DATE_ISO = '2027-02-01';

/*
 * What visitors see BEFORE the sale starts. The price for this gap is unconfirmed.
 *   mode: 'unconfirmed' → price blocks are replaced with a neutral
 *                          "talk to us about current pricing" panel. No price is invented.
 *   mode: 'standard'    → show the standard price from config/offer.js.
 *   mode: 'custom'      → show `headline` and `text` below in place of the price.
 */
const beforeSale = {
  mode: 'unconfirmed',
  headline: null,
  text: null
};

const start = new Date(START_ISO);
const end = new Date(END_ISO);

function state(now = new Date()) {
  // Optional override for previews and tests only, e.g. CAMPAIGN_NOW=2027-01-15T12:00:00Z
  const override = process.env.CAMPAIGN_NOW ? new Date(process.env.CAMPAIGN_NOW) : null;
  const at = override && !Number.isNaN(override.getTime()) ? override : now;
  const phase = at.getTime() < start.getTime() ? 'before' : at.getTime() < end.getTime() ? 'sale' : 'after';
  const active = phase === 'sale';
  const showPrice = phase !== 'before' || beforeSale.mode === 'standard';
  const price = active ? offer.salePrice : offer.standardPrice;
  const showReference = active && offer.showReferencePrice;
  const priceText = offer.money(price);
  const standardText = offer.money(offer.standardPrice);
  // The price after the sale is the same figure as the reference price, so the one switch hides both.
  const afterSentence = showReference && offer.announcePriceAfterSale ? `From ${AFTER_FROM_LABEL} the fee is ${standardText}.` : '';
  // One price sentence, shared by the pages, the FAQs, /ai-info, /llms.txt and the Offer schema.
  const priceSentence = !showPrice ? ''
    : showReference ? `FCA authorisation application assistance is a ${priceText} fixed fee in our ${SALE_NAME}, reduced from ${standardText}, until ${CLOSING_LABEL}.`
    : active ? `FCA authorisation application assistance is a ${priceText} fixed fee until ${CLOSING_LABEL}.`
    : `FCA authorisation application assistance is a ${priceText} fixed fee.`;
  return {
    phase,
    active,
    upcoming: phase === 'before',
    expired: phase === 'after',
    saleName: SALE_NAME,
    startIso: START_ISO,
    deadlineIso: END_ISO,
    remainingMs: active ? Math.max(0, end.getTime() - at.getTime()) : 0,
    startsInMs: phase === 'before' ? start.getTime() - at.getTime() : 0,
    startsLabel: STARTS_LABEL,
    closingLabel: CLOSING_LABEL,
    closingDateIso: CLOSING_DATE_ISO,
    afterFromLabel: AFTER_FROM_LABEL,
    afterFromDateIso: AFTER_FROM_DATE_ISO,
    daysLeft: active ? Math.ceil((end.getTime() - at.getTime()) / 86400000) : 0,
    showPrice,
    price,
    priceText,
    standardPrice: offer.standardPrice,
    standardText,
    showReference,
    percentOff: offer.percentOff,
    saving: offer.saving,
    savingText: offer.money(offer.saving),
    // "£500 Fixed Fee" — the short form used in titles and labels.
    priceLabel: `${priceText} Fixed Fee`,
    priceSentence,
    afterSentence,
    // The price facts in one run of text: price, what follows the sale, VAT and the FCA fee.
    summary: showPrice ? [priceSentence, afterSentence, offer.vatStatement, offer.fcaFeeStatement].filter(Boolean).join(' ') : '',
    post: beforeSale
  };
}

module.exports = { SALE_NAME, START_ISO, END_ISO, DEADLINE_ISO: END_ISO, STARTS_LABEL, CLOSING_LABEL, AFTER_FROM_LABEL, beforeSale, state };
