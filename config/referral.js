/* Each active qualifying referral discounts the ongoing core subscription by
 * 25 percentage points, including reporting after authorisation. This is the
 * public scheme configuration, not a connected billing or referral ledger.
 *
 * Terms of Business 8.3: discounts "reduce your own core monthly subscription
 * fee only". The fixed fee for FCA authorisation assistance is therefore NOT
 * discounted unless the business owner confirms otherwise.
 *   fixedFeeEligible: false → pages say the fixed fee is not reduced and show
 *                             percentages only.
 *   fixedFeeEligible: true  → pages show the fixed fee at each tier
 *                             (e.g. £500, £375, £250, £125, £0 during the sale).
 *   monthlyBase: null       → no monthly £ figure is illustrated (the monthly
 *                             subscription price for new customers is unconfirmed).
 *                             Set a number (e.g. 100) to show £/month at each tier.
 */
const fixedFeeEligible = false;
const monthlyBase = null;
const STEP = 25;
const MAX_REFERRALS = 4;
const tiers = Array.from({ length: MAX_REFERRALS + 1 }, (_, n) => ({ referrals: n, percent: Math.min(n * STEP, 100) }));
const eligibilityTerms = '<p>A referral qualifies once the dealer completes onboarding, we identify the introducer, accept the dealer as a new customer and receive their first subscription payment. They must remain subscribed and up to date with payments. Each active qualifying referral reduces your subsequent core monthly subscription by 25%, capped at 100%, including continuing reporting support after FCA authorisation. The fixed fee for FCA authorisation assistance is not reduced by referral discounts. FCA fees, other third-party charges and separately purchased services or subscriptions are excluded.</p><p>If a referred customer cancels or stops qualifying, that referral’s 25% discount ends from your next invoice. The discounts for your other active qualifying referrals remain. One referral leaving changes 25% off to no discount; one of two leaving changes 50% off to 25% off. Authorisation itself does not end the discount. See <a href="/terms">section 8 of the Terms of Business</a> for all eligibility restrictions and scheme-change terms.</p>';
const unresolved = ['Whether referral discounts may reduce the fixed fee (config/referral.js → fixedFeeEligible)', 'Monthly subscription price that referral discounts apply to (config/referral.js → monthlyBase)'];
module.exports = { STEP, MAX_REFERRALS, tiers, eligibilityTerms, unresolved, fixedFeeEligible, monthlyBase };
