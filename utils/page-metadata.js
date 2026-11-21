'use strict';

const offer = require('../config/offer');

// Resolve at render time so HTML, social cards and structured data share the
// same published terms. FCA fees on the educational guide do not expire with the offer.
function pageMetadata(page, showPrice) {
  const copy = showPrice || !page.withoutPrice ? page : { ...page, ...page.withoutPrice };
  const money = value => '£' + value.toLocaleString('en-GB');
  const values = {
    startPayment: money(offer.startPayment),
    monthlyPayment: money(offer.monthlyPayment),
    minimumTermMonths: offer.minimumTermMonths,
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
