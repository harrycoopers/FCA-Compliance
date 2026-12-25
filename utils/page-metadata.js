'use strict';

const offer = require('../config/offer');
const campaign = require('../config/campaign');

// Resolve at render time so HTML, social cards and structured data share the
// same published terms. FCA fees on the educational guide do not expire with the offer.
// A page may carry two optional variants beside its standard copy:
//   sale         → used only while the campaign in config/campaign.js is running
//   withoutPrice → used when no price is on show (before the sale starts)
// Outside the sale the standard copy applies, so metadata reverts on its own.
function pageMetadata(page, state) {
  const c = state && typeof state === 'object' ? state : campaign.state();
  const showPrice = typeof state === 'boolean' ? state && c.showPrice : c.showPrice;
  const copy = !showPrice && page.withoutPrice ? { ...page, ...page.withoutPrice }
    : showPrice && c.active && page.sale ? { ...page, ...page.sale } : page;
  const money = offer.money;
  const values = {
    price: c.priceText,
    standardPrice: c.standardText,
    saleName: c.saleName,
    saleEnds: c.closingLabel,
    // ", reduced from £1,000" only while the reference-price switch is on.
    reduced: c.showReference ? `, reduced from ${c.standardText}` : '',
    vatShort: offer.vatShort,
    applicationFee: money(offer.fcaFees.application),
    annualFee: money(offer.fcaFees.minimumAnnual),
    feeYear: offer.fcaFees.feeYear
  };
  function expand(text) {
    return text.replace(/\{(\w+)\}/g, (_, key) => {
      if (!Object.hasOwn(values, key)) throw Error('Unknown metadata field: ' + key);
      return values[key];
    });
  }
  return { title: expand(copy.title), description: expand(copy.description) };
}

module.exports = { pageMetadata };
