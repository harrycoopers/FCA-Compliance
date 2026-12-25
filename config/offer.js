/*
 * FCA Authorisation Assistance — commercial terms shown on the website.
 *
 * Single source for every price, term and qualification that appears on the
 * homepage, /fca-authorisation-motor-dealers, /pricing, /referral, the FAQs,
 * /ai-info, /llms.txt and the structured data. Change a value here and every
 * page follows. Campaign dates live in config/campaign.js.
 *
 * Anything left as null is UNCONFIRMED: templates fall back to neutral wording
 * and the server prints a reminder at start-up.
 */
const offer = {
  name: 'FCA Authorisation Assistance',
  audience: 'Car, motorcycle, van and commercial vehicle dealers applying for FCA authorisation',

  // ---- Price ----
  standardPrice: 1000,        // fixed fee outside a campaign
  salePrice: 500,             // fixed fee while the January Sale runs (config/campaign.js)
  priceBasis: 'fixed fee',

  /*
   * ONE SWITCH for the reference-price claim.
   *   true  → the sale shows "Was £1,000", the strikethrough, "50% OFF" and "Save £500".
   *   false → the whole site shows "£500 fixed fee" on its own: no was-price,
   *           no strikethrough, no percentage, no saving and no "from 1 February
   *           the fee is £1,000" (it is the same figure), in pages, metadata,
   *           /ai-info, /llms.txt and structured data.
   * Keep it true only if £1,000 was the genuine usual selling price.
   */
  showReferencePrice: true,
  // Say in text what the fee will be once the sale ends ("From 1 February 2027 the fee is £1,000.").
  announcePriceAfterSale: true,

  // ---- VAT: one sentence, used everywhere ----
  vatStatement: 'No VAT is charged on this fee.',
  vatShort: 'No VAT',

  // ---- FCA fee qualification ----
  fcaFeeSeparate: true,
  fcaFeeStatement: 'The FCA’s own application fee is separate and paid to the FCA.',

  /*
   * Who prepares and who submits. Neutral wording supplied by the business owner
   * for use until the exact arrangement is confirmed; identical on every page.
   */
  whoDoesWhat: 'We prepare your application forms and supporting documents. You check and approve them. We agree who will submit through FCA Connect before filing. You make any declarations the FCA requires from you personally.',
  whoDoesWhatConfirmed: false,

  // ---- UNCONFIRMED — leave null until confirmed; neutral wording is used meanwhile ----
  // When the fixed fee is paid, e.g. 'The fee is paid in full before work starts.'
  paymentTiming: null,
  paymentTimingNeutral: 'We’ll confirm the payment schedule with you before you start.',
  // What ongoing support costs after authorisation and whether any is included in the fixed fee.
  afterAuthorisation: null,
  afterAuthorisationNeutral: 'The fixed fee covers assistance with your FCA authorisation application. For support after authorisation, including CCR007 and CCR009 reporting assistance, we agree the scope and fees with you before work begins.',

  // ---- The FCA's published decision times (not our turnaround), with the date checked ----
  fcaTimescales: { completeMonths: 6, incompleteMonths: 12, checked: '2026-12-22', source: 'https://www.fca.org.uk/firms/authorisation/apply' },

  // ---- FCA's own fees (not 009 Compliance charges), verified against the FCA sources below. ----
  // Shown beside our terms on the offer page and /pricing; every figure carries the checked date.
  fcaFees: { application: 560, applicationCategory: 2, feeYear: '2026/27', minimumAnnual: 1100, checked: '2026-11-21', source: 'https://www.fca.org.uk/firms/authorisation/apply/fees', annualSource: 'https://www.fca.org.uk/firms/fees-and-levies/fee-movements' }
};

const money = value => '£' + value.toLocaleString('en-GB');
offer.money = money;
offer.saving = offer.standardPrice - offer.salePrice;
offer.percentOff = Math.round((offer.saving / offer.standardPrice) * 100);
offer.paymentSentence = offer.paymentTiming || offer.paymentTimingNeutral;
offer.afterAuthorisationSentence = offer.afterAuthorisation || offer.afterAuthorisationNeutral;

const longDate = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
offer.fcaTimescales.checkedLabel = longDate(offer.fcaTimescales.checked);
offer.fcaTimescaleSentence = `The FCA says it will usually assess a complete application within ${offer.fcaTimescales.completeMonths} months, and that an incomplete one could take up to ${offer.fcaTimescales.incompleteMonths} months.`;
offer.fcaTimescaleNote = 'This is the FCA’s decision time, not how long our work takes. Approval is not guaranteed.';

offer.unconfirmed = Object.entries({
  // Confirmed by the owner on 25 December 2026: £1,000 was the genuine usual selling price.
  'Whether £1,000 was the genuine usual selling price (config/offer.js → showReferencePrice)': true,
  'When the fixed fee is paid (config/offer.js → paymentTiming)': offer.paymentTiming,
  'Who submits in FCA Connect (config/offer.js → whoDoesWhat, whoDoesWhatConfirmed)': offer.whoDoesWhatConfirmed ? true : null,
  'Cost and scope of support after authorisation (config/offer.js → afterAuthorisation)': offer.afterAuthorisation
}).filter(([, value]) => value === null || value === undefined || value === '').map(([label]) => label);

module.exports = offer;
