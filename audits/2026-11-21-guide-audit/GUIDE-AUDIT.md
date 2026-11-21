# 009 Compliance guide audit: SEO, GEO and usefulness, page by page

**Date:** 21 November 2026 (after the £1,000 fix deployment)
**Scope:** all 24 published guides and the `/guides` hub on https://009compliance.com
**Repository:** `main` at `0fdd217`, plus the uncommitted hub redesign in the working tree (see §1.3)
**Site status:** unchanged. This audit only wrote files into `audits/2026-11-21-guide-audit/`.

**Companion files**
- `GUIDE-ACTION-PLAN.csv`: one row per change. Shared fixes are counted once.
- `RESOURCE-OPPORTUNITIES.md`: ranked downloads and tools, with build briefs for the top three.

**Evidence labels used throughout**
- **Observed:** seen in a live page, the repository, the saved Search Console export or a primary source fetched today.
- **Inferred:** my judgement about intent or wording. No data proves it.
- **Illustrative:** a fictional example written for this report. Label it the same way if it is published.

---

## The five changes I would make first

| # | Change | Pages | Why (evidence) |
|---|---|---|---|
| 1 | **Rebuild the application documents guide around the FCA's actual motor-dealer list, and publish it as an editable tracker.** | `/fca-application-documents-motor-dealers` (owner); linked from `/how-to-apply-…`, `/fca-authorisation-cost-…`, `/fca-application-refused-…` and the offer page | **Gap:** the guide's table names six generic categories ("Policies and procedures", "Financial information and forecasts"). The FCA's supporting-material page lists 10 Connect forms and 11 supporting items for a motor dealer. Among the 11 are a **compliance monitoring plan, financial crime policy, outsourcing policy, Consumer Duty frameworks, and senior managers' CVs and DBS checks**, and the guide names none of them (FCA page, last updated 04/06/2026). **Unused FCA resources:** the guide also doesn't link the FCA's sample business plan or its Financial Analysis Template. At present the guide is *less* specific than the FCA page it cites. |
| 2 | **Make every guide table readable on a phone.** | All 21 guides that have tables (32 tables in total) | **Observed at 390px:** every `.guide-table` has `min-width: 560px` inside a 318px wrapper. On `/limited-permission-…` the "Permission points to check" column, which holds the answer, is off-screen, and nothing shows that the table scrolls (screenshot in §3, T1). Two-column tables should stack as label/value cards below 600px. |
| 3 | **Finish the four opening rewrites the last audit proposed but never shipped, and fix two more.** | `/limited-permission-…`, `/who-needs-to-submit-ccr009`, `/what-is-ccr009`, `/why-fca-applications-get-delayed`, `/common-ccr009-reporting-mistakes`, `/when-is-ccr009-due` | **Not shipped:** the live openings are word-for-word the "existing" versions quoted in the 21 November audit §5.3. For example, "Start with the firm's permissions." and "That is a starting point, not a rule for every dealer." **Opening still hedged:** `/when-is-ccr009-due` never gives a date. Ready-to-paste rewrites are in each guide's entry. |
| 4 | **Ship the CCR009/CCR007 reporting workbook and give the deadline guide a dated worked example before the 2026 reporting window opens.** | `/ccr009-reporting-checklist-motor-dealers` (owner); `/how-to-prepare-…`, `/what-information-…`, `/what-is-ccr007`, `/when-is-ccr009-due` | **The checklist asks for a tool:** it tells dealers to "Copy these tasks into your own working record and add an owner, target date and status". **Dates:** on a 1 January to 31 December 2026 period, 40 business days runs to about 26 February 2027 (CCR009), and 30 business days to about 12 February 2027 (CCR007), using England and Wales bank holidays. No guide states either date. **Unused FCA resources:** the FCA publishes a CCR009 data-elements spreadsheet and data-flow diagrams, and the guides link neither. |
| 5 | **Reduce the promotional interruption on the 11 FCA guides, and label 009's fee so it can't be read as an FCA fee.** | The 11 FCA-group guides, especially `/fca-authorisation-cost-car-dealers` | **Three offer elements per guide:** each FCA guide renders the Christmas banner after section 1, the full offer block with countdown and referral animation, and the booking panel. The aside card is a fourth call to action. **Noise in the HTML:** "--Days--Hours--Minutes--Seconds", "Dealer 1 Dealer 2 Dealer 3 Dealer 4" and "£100/month0% off With 0 active qualifying referrals" appear in the text that crawlers and answer engines read. **Fee confusion:** on the cost guide, "FCA Authorisation Assistance … Get started for £100" sits a few hundred pixels from "the FCA application fee is £560". |

None of these five needs a new page.

---

## 1. Inventory and reconciliation

### 1.1 Sources compared

| Source | Guides | Notes |
|---|---|---|
| `config/guide-content.json` | **24** | Rendered by `views/seo_guide.ejs`. Groups: `fca` 11, `ccr` 9, `ongoing` 4. |
| `config/seo-pages.json` | 24 guide entries | All 24 have a `title` and `description`, used where the guide has no `seoTitle`. |
| Live `/sitemap.xml` (fetched 21 Nov 2026) | **24 guides** in 40 URLs | Every guide is present. `lastmod` is 2026-11-21 for 20 guides, 2026-11-12 for 3 and 2026-11-02 for 1. |
| Live `/guides` hub | **23 listed + 1 linked in the intro** | The overview `/fca-compliance-motor-dealers-guide` is deliberately left out of the lists (`utils/guide-navigation.js`, committed version) and linked in the intro sentence instead. |
| Uncommitted local hub (`views/guides.ejs`, `utils/guide-navigation.js`, `utils/seo.js`) | 24 listed | This version moves the overview into "Ongoing" and adds reading order. It also **drops every per-guide description except the first in each group** (§4, Hub). |

**Result:** 24 guides, the same set in every source. The last release's count of 24 still holds, and nothing is orphaned. The one difference is the hub's handling of the overview guide, and that's by design.

### 1.2 Fetch status
- **Guides:** all 24 return **200**, self-canonical, `index,follow,max-image-preview:large`, one H1, with Article, FAQPage, BreadcrumbList and WebPage JSON-LD.
- **Hub:** `/guides` returns 200, with CollectionPage, ItemList and BreadcrumbList.
- **Rendering:** every page was read from the live server-rendered HTML, with no reliance on local rendering. Inert `<template>` copies (post-campaign fallbacks) were excluded from the reading text.
- **Mobile and desktop:** rendered at 390px and 1440px for 5 representative guides plus the hub (Chromium; `.qa/node_modules/playwright-core`).

### 1.3 What the 21 November SEO/GEO audit asked for, and whether it's live

| Earlier recommendation | Status on live, 21 Nov 2026 |
|---|---|
| Deploy the release and the 6 new guides; IndexNow | **Done.** 40-URL sitemap; IndexNow returned HTTP 202 |
| Fee table on the offer page, `/pricing` line, homepage cost FAQ | **Done** (post-deploy check 2.10) |
| P1 internal links to the cost, how-to-apply, PCP/HP, CCR007 and van guides | **Done**: each new guide now has links in from older guides |
| One experience phrase ("30+ years in the motor trade") | **Done** |
| Opening rewrites for 5 or 6 guides (§5.3) | **Not done.** All of these openings are unchanged: `/limited-permission-…`, `/who-needs-to-submit-ccr009`, `/what-is-ccr009`, `/why-fca-applications-get-delayed`, `/common-ccr009-reporting-mistakes`, `/fca-application-documents-motor-dealers` |
| FCA median decision time (131 days, Q1 2026/27) on the delays guide | **Not done** |
| Enquiry source capture (landing page, referrer, topic) | **Not done.** No `landing_page`/`source` field in `booking/`, `server.js` or `views/` |
| Merge `/fca-compliance-motor-dealers-guide` into `/guides` after 90 days if it has no non-brand impressions | Not due yet. The overview is now **stale** (§3, T10) |

---

## 2. Search data: observed versus inferred

**Observed:** the only query data is the 28-day Search Console export, 14 October to 10 November 2026 (`docs/guide-improvements-2026-11/search-console-export.json`).
- **Timing:** it predates the deployment, so the 6 new guides and all the 21 November changes are absent.
- **No page/query pairs:** the export has no page and query dimension together, so a query can't be tied to a guide with certainty.
- **No Bing data:** none was available.

| Observed query | Impr. | Pos. | Clicks | Most likely guide (inferred) |
|---|---|---|---|---|
| do car dealers need fca authorisation to offer finance? | 153 | 4.1 | 1 | /do-motor-dealers-need-fca-authorisation |
| what type of fca authorisation do car finance providers require? (+ variant without "?") | 49 + 11 | 1.5 / 2.4 | 0 | /limited-permission-… (its FAQ "Is a car finance provider the same as a motor dealer…") or /do-motor-dealers-… |
| dealer compliance | 41 | 12.0 | 0 | /motor-dealer-compliance (service page) |
| ccr009 | 38 | 15.2 | 0 | /what-is-ccr009 |
| motor dealers who engage in introducing customers … are classed as what by the fca? | 17 | 2.7 | 0 | /credit-broking-… or /limited-permission-… |
| what type of fca authorisation are motor dealers likely to require for consumer credit(?) | 11 + 8 | 5.0 / 4.3 | 0 | /limited-permission-… |
| fca authorisation for car finance | 11 | 20.4 | 0 | /do-motor-dealers-… |
| fca credit broking permission | 9 | 42.4 | 0 | /credit-broking-… |
| fca limited permission application (+ "form") | 7 + 2 | 20.9 / 13.5 | 0 | /how-to-apply-… (new) |
| how many approved persons must a motor dealer, that has a limited permission … have? | 1 | 9 | 0 | none answers it |

**Page-level (observed):**
- /fca-licence-car-dealers: 232 impressions, position 4.9, 0 clicks
- /do-motor-dealers-…: 234 impressions, position 7.1, 2 clicks
- /limited-permission-…: 67 impressions, position 8.0, 0 clicks
- /credit-broking-…: 38 impressions, position 6.1, 0 clicks
- every CCR guide: 9 impressions or fewer

**Inference 1: training-quiz traffic.** At least five queries read like questions from a dealership staff training or assessment module ("…are classed as what by the FCA?", "a motor dealer must be:", "how many approved persons must a motor dealer…").
- **Rank and intent:** the site already ranks 1.5–5 for them, but they have low buying intent.
- **Recommendation:** don't create quiz pages. Make sure the answer sentence in the permission guides is quotable, because those sentences are also what AI answers lift. See `/limited-permission-…`.

**Inference 2: the commercial queries.** The queries where position is weakest ("fca limited permission application" 20.9, "fca credit broking permission" 42) are commercial. The new how-to-apply guide and the documents guide are the right owners. Judge them on 28-day data from about 19 December onwards.

**Competing pages.** Earlier data (`audits/2026-11-21-seo-geo/data/competitors.json`) shows:
- CreditLicence puts its price and the FCA's £560/£1,100 in the title and body.
- The FCA's own motor-dealer page is the top informational result.

Today's web search tool is US-based. It returned no UK result for "CCR009 checklist", and no motor-dealer business-plan template beyond FCA documents. That's weak evidence of a content gap, and UK rankings are unverified.

---

## 3. Shared template issues (root cause documented once)

### T1. Tables are not readable on phones (high)
- **Root cause:** `.guide-table { min-width: 560px }` (guide CSS) inside a `role="region"` wrapper that is 318px wide at 390px.
- **Affected:** 21 guides, 32 tables. 2 tables each on `/do-motor-dealers-…`, `/fca-licence-…`, `/limited-permission-…`, `/fca-authorisation-cost-…`, `/why-fca-applications-…` and `/who-needs-…`; 3 on `/what-information-…`; 1 on each of the other 14 guides. Only `/how-to-apply-…`, `/what-is-ccr007` and the overview have none.
- **Evidence:** the 390px render of `/limited-permission-…` shows only the "Business model" column. The FCA's conclusion for each row is cut off, and nothing visibly signals that the table scrolls.
- **Fix:** below 600px, render each row as a card: the row header as a bold label, then each remaining cell preceded by its column name (`data-label` attribute plus CSS), and drop the min-width. Keep the semantic `<table>` markup so crawlers and screen readers still get a table. For 3- and 4-column tables (`/how-to-prepare-…`, `/why-fca-…`, `/ccr009-vs-ccr007`), the card pattern also works.
- **Acceptance:** at 390px no `.guide-table-wrap` has `scrollWidth > clientWidth`, and every cell's text is visible without horizontal scrolling.

### T2. The hero pushes the guide below the fold on mobile (medium)
- **Evidence (390px):**
  - **Position:** the first H2 sits at 1,242–1,503px, about 1.5–1.8 screens down, on the five guides measured.
  - **What's in between:** after the answer come two full-width buttons ("View FCA sources", "On this page") and a 230px "Your guide to FCA authorisation … Read the guide ↓" panel that repeats the category. Then a separate "On this page" accordion follows.
- **Fix:**
  - On mobile, hide the "Your guide to" panel.
  - Replace the two buttons with one inline text link row ("Sources · Contents").
  - Keep the answer, the sibling links and the byline.
- **Expected effect:** the first section starts about 450px higher.
- **Affected:** all 24 guides. File: `views/seo_guide.ejs` (the `.guide-summary` panel and `.ccr009-actions`).

### T3. Promotional density on the 11 FCA guides, and fee ambiguity (high on the cost guide, medium elsewhere)
- **Affected guides:** the 11 FCA guides. On each, the Christmas compact banner appears after section 1 (`guide_offer_banner`), and the full offer block appears after "Related guides" (`guide_original_offers`). That block contains the countdown, the referral animation, the price grid, the terms list and the referral illustration. The booking panel and the aside card then repeat the call to action.
- **Problem 1, reading interruption:** the banner sits between the answer section and the explanation the reader came for.
- **Problem 2, text noise for crawlers and AI:**
  - **Observed in the HTML:** "--Days--Hours--Minutes--Seconds", "Dealer 1 / Dealer 2 / Dealer 3 / Dealer 4", "£100/month0% off", "With 0 active qualifying referrals".
  - **Effect:** this text is in the initial HTML of every FCA guide and is the last text block before the aside.
- **Problem 3, fee confusion:**
  - **The heading:** "FCA Authorisation Assistance … Get started for £100" could be lifted as "FCA authorisation costs £100".
  - **Risk on the cost guide:** this is the main risk there, because the page's purpose is FCA fees.
- **Fixes:**
  1. **Label the payee.** In the offer block and the banner, write "009 Compliance's assistance fee (not an FCA fee): £100 to get started…" and "FCA fees are separate: see [FCA fees for car dealers]". For example, change "Get started for £100" to "Our assistance: get started for £100".
  2. **Hide decorative text from the readable text.** Add `aria-hidden="true"` and `data-nosnippet` to the countdown digits and the referral-animation labels, and render the countdown numbers in JS only (the server outputs an empty element). `data-nosnippet` is honoured by Google for snippets and AI features (Google robots meta documentation, as cited in the earlier audit §5.1).
  3. **Cost guide only:** don't render the compact banner after section 1. Keep the full offer block at the end. The reader's question there is "what does the FCA charge?", and the existing "Other costs to plan for" section already links `/pricing`.
- **Files:** `views/partials/guide_offer_banner.ejs`, `views/partials/guide_original_offers.ejs`, `views/partials/referral_animation.ejs`, and the `guideOfferBanner` logic in `utils/seo.js` or the route.

### T4. Three different dates in each guide (medium; trust and AI interpretation)
- **What's shown:**
  - **Byline:** "Original sources checked 1 November 2026 · Guide updated 21 November 2026".
  - **Sources section:** "Updated explanations and practical aids checked on 12 November 2026; original source check date retained for unchanged material."
- **Problem:** a reader or an answer engine can't tell which statement was checked when.
- **Fix:** show one review date and a short change note in the byline: "Checked against FCA sources: 12 November 2026. Updated 21 November 2026: added links to the cost and CCR007 guides." Keep the per-figure "FCA fees checked [date]" notes, which are required.
- **Affected:** all 18 original guides (the 6 new ones show 21/21). Files: `views/seo_guide.ejs`, `updateSummary` in `config/guide-content.json`.

### T5. Article dates (low–medium)
- **Missing `datePublished`:** 18 of 24 guides have no `datePublished` in Article JSON-LD, because `published: null` in config (`utils/seo.js:89–105` only emits valid dates). Google lists `datePublished` as a recommended Article property. **Fix:** backfill each guide's first public release date from git (`git log --reverse -S'"<path>"' -- config/guide-content.json`) or from the deployment record.
- **Inflated `dateModified`/`lastmod`:** `/ccr009-vs-ccr007` changed only by gaining a sibling link (fields changed since `2adb271`: `modified, published, siblings`), yet it shows "Guide updated 21 November 2026" and sitemap `lastmod` 2026-11-21. Five more guides changed only in description or sibling fields: `/what-information-…`, `/ccr009-reporting-checklist-…`, `/how-to-prepare-…`, `/what-is-ccr009`, `/why-fca-…`. Google uses `lastmod` only when it's consistently accurate. **Fix:** move `modified` only when the visible guide text changes, and add a release-gate check comparing visible-text hashes.

### T6. Byline entity name (low)
- **Visible byline:** "Published by 009 Compliance".
- **Editorial rule:** credit articles to **009 Compliance Ltd**.
- **Schema:** the Article `author` is the Organization `@id`, whose `legalName` is "009 Compliance Ltd", so the schema is already correct.
- **Fix:** change the visible byline to "Published by 009 Compliance Ltd" in `views/seo_guide.ejs`. All 24 guides are affected.

### T7. Link anchors from config are inconsistent (low)
Some section links are lower-case fragments that don't describe the destination when read alone:

| Page | Current anchor | Better anchor |
|---|---|---|
| /do-motor-dealers-… | "van and commercial vehicle dealers selling to businesses →" | "FCA permissions for van and commercial vehicle dealers →" |
| /do-motor-dealers-… | "how to start offering PCP and HP finance →" | "How to start offering PCP and HP finance →" |
| /do-motor-dealers-… | "what FCA authorisation costs →" | "FCA fees for car dealers →" |
| /why-fca-applications-… | "the application steps →" | "How to apply for limited permission, step by step →" |
| /when-is-ccr009-due | "what CCR007 asks for →" | "What CCR007 asks for and when it's due →" |
| /website-compliance-… | "the CONC rules that apply when you offer finance →" | "CONC rules for dealers offering finance →" |

File: `config/guide-content.json` (`sections[].links`).

### T8. FAQ answers that contradict the opening when quoted alone (medium; GEO)
Answer engines often lift a single FAQ answer. Some answers begin with "No." in a way that reverses the page's main answer.
- **`/do-motor-dealers-…` FAQ**
  - **Question:** "Does every car dealer need FCA authorisation?"
  - **Current answer:** "No. The position depends on regulated activities…"
  - **Rewrite:** "Not every dealer. A dealer that only sells vehicles for cash doesn't need it. A dealer that introduces customers to finance, helps settle part-exchange finance, or lends or hires out its own vehicles does, either directly or as an appointed representative."
- **`/fca-licence-…` FAQ**
  - **Question:** "Is an FCA licence the same as an FRN?"
  - **Current answer:** "No. An FRN is an identifier."
  - **Rewrite:** "No. 'FCA licence' is an informal name for FCA authorisation. The FRN (Firm Reference Number) is the number that identifies the firm on the Financial Services Register. It doesn't show which activities the firm may carry on."

### T9. The FCA's own practical resources aren't linked (high; usefulness and authority)
Linking these makes 009 the page that gathers the official tools in one place, which a dealer wouldn't otherwise find. All are FCA URLs seen today.

| FCA resource | Where it should be linked |
|---|---|
| Sample business plan and Financial Analysis Template (both referenced on the FCA supporting-material page) | /fca-application-documents-…, /how-to-apply-… |
| "Download CCR009 data elements (xlsx)", which reflects SUP 16 Annex 38D as updated on 27 June 2025 | /what-information-…, /how-to-prepare-…, the checklist |
| CCR009 data-flow diagrams (the credit broking diagram, and the principal-firm diagrams) | /what-information-…, /who-needs-… (AR section) |
| The CCR009 Data Reference Guide (search "CCR009" in RegData resources) | /how-to-prepare-…, /common-ccr009-reporting-mistakes |
| FCA CCR007 help page (gross figures, VAT, transaction counting, fair value, proxy) | /what-is-ccr007, /fca-authorisation-cost-… |
| FCA limited permission checklist PDF (`/static/fca/documents/limited-permission-checklist.pdf`) | /how-to-apply-… |

### T10. The overview guide is stale (medium)
`/fca-compliance-motor-dealers-guide` links none of the six guides added on 21 November:
- **Authorisation list:** it has no link to cost, how-to-apply, refused, PCP/HP or van.
- **CCR009 list:** it has no link to CCR007.

Because those lists are hand-written in `sections[].links`, new guides don't appear automatically. See the overview entry (§4.24).

### T11. No downloadable or interactive resources exist (opportunity)
- **Observed:** no `public/downloads`, no `.xlsx` or `.pdf` linked anywhere in `views/`.
- **Clues in the copy:** several guides tell the reader to build a tool themselves:
  - "Copy these tasks into your own working record" (checklist)
  - "Use a pack index with the document name, owner, version, evidence location…" (documents)
  - "Create a working data dictionary" (information)
  - "Create a one page activity map" (limited permission)
  - "Keep a short scope record" (who-needs)
  - "keep a short exception log" (mistakes)
  - "A suggested internal calendar records each obligation…" (overview)
- **Plan:** see RESOURCE-OPPORTUNITIES.md. Three resources cover all seven clues.

---

## 4. Guide-by-guide audit

Each entry follows the same order:
- URL and verdict
- who searches, and what for
- the opening, with a rewrite where one helps
- the strongest feature
- weaknesses, with evidence
- what a dealer would still be unsure about
- distinctness, and the purpose the page should own
- metadata
- next-step links
- resources

Search intent is **inferred** unless a query is quoted from the export.

### FCA authorisation group (11 guides)

#### 4.1 /do-motor-dealers-need-fca-authorisation — **Keep; targeted additions**
- **Who and what for:** a dealer considering finance, or told by a lender they need to be authorised. Wording observed: "do car dealers need fca authorisation to offer finance?" (153 impressions, position 4.1), and inferred: "do I need FCA authorisation to sell cars". **Task:** yes/no, then which route.
- **Opening (strong; keep):** "Yes, in most cases. A UK car dealer that introduces customers to car finance needs FCA authorisation, usually limited permission for secondary credit broking, or must act as an appointed representative of an authorised firm. Selling cars for cash alone does not need it…"
- **Strongest feature:** the activity table ("Dealership activity → What to investigate") covers part-exchange settlement, consumer hire and own finance.
- **Weaknesses:**
  1. **Consequences missing:** it never says what happens if a dealer introduces finance without permission. The FCA's "how to apply" page says: "Carrying on regulated activities without being authorised is a criminal offence and we can take enforcement action." That is the single most decision-relevant fact for a dealer weighing up whether to bother.
  2. **Thin example:** the "Fictional dealership example" is two sentences and ends with a hedge ("This example is a starting point, not a permission assessment…"). Replace it with three short scenarios: cash-only dealer, owned-stock dealer with finance, sourcing broker.
  3. **FAQ reversal:** the FAQ "Does every car dealer need FCA authorisation?" opens "No." (T8).
  4. **Leasing rule missing:** the FCA motor-dealer page row "Lease/hire the vehicles you own for periods longer than 3 months → Limited Permission Consumer Hire" isn't stated. The table says only "Check lending or consumer hire requirements separately".
- **Still unsure:**
  - **AR vs own permission:** "Is an AR arrangement cheaper or quicker than my own permission, and how would I find a principal?" The guide explains the difference but not the trade-off.
  - **Waiting for approval:** "Can I keep selling on finance while I wait?" This is answered only on /how-to-apply-….
- **Add (section 2, after the AR table):**

  | Question | Own permission (direct authorisation) | Appointed representative |
  |---|---|---|
  | Who applies to the FCA? | Your firm, in Connect | Your principal adds you; you don't apply for permission yourself |
  | FCA application fee | £560 (limited permission, Category 2) | Paid by neither firm to the FCA for your appointment (check the principal's charges) |
  | Who is responsible for your regulated activity? | You | The principal accepts responsibility; you must still follow its rules |
  | What you can do | What your permission says | Only what the written appointment covers |

  Before publishing, verify the AR-fee row against SUP 12 and the FCA AR pages: the FCA charges no application fee for appointing an AR, but principals charge. Add a "FCA fees checked [date]" note with the FCA link for the £560 figure.
- **Add (new short section "If you introduce finance without permission"):** "Carrying on a regulated activity without permission is a criminal offence, and the FCA can take enforcement action (FCA: How to apply for authorisation). Agreements made through an unauthorised broker can also be unenforceable against the customer without court or FCA approval." Verify the second sentence against FSMA ss.26–28 (legislation.gov.uk) before publishing. If it can't be confirmed for credit broking, keep only the first sentence.
- **Distinctness:** this page owns **"Do I need it?"**. "Which kind?" belongs to /limited-permission-…, and "What does it cost?" to /fca-authorisation-cost-…. Keep it as the entry point.
- **Metadata:**
  - **Title:** "Do Car Dealers Need FCA Authorisation to Offer Finance?" (55 characters). Good match; keep.
  - **Description:** good; keep.
- **Next step:**
  - **Already linked:** the cost and how-to-apply guides.
  - **Add a link to `/limited-permission-…`** in the fictional-example section with the anchor "Which permission does my dealership need?", replacing the link on "limited permission secondary credit broking".
- **Resource:** the Permission route finder (Resource #3) should be embedded here as a compact HTML block or linked from the opening. No download needed.

#### 4.2 /fca-licence-car-dealers — **Improve CTR and FAQ; keep the structure**
- **Who and what for:** dealers using the old term (inferred: "consumer credit licence car dealer", "fca licence car sales"), and some people checking another firm's FRN.
- **Observed:** 232 impressions, position 4.9, **0 clicks** (pre-deploy title). The title has since changed. Judge it on post-deploy data.
- **Opening (good; keep):** "'FCA licence' and 'consumer credit licence' are common names for what is now FCA authorisation… usually limited permission for credit broking. A Firm Reference Number (FRN) identifies a firm…"
- **Strongest feature:** it explains the terms and the OFT history in one paragraph. The "check the Register" table is practical.
- **Weaknesses:**
  1. **Mixed audience.** Two of four sections ("How to check a dealership on the Register", "An FRN is not an endorsement") serve someone checking *another* firm. A dealer wanting a licence gets one section ("If you are applying for the first time") with only four links.
  2. **Unquotable cost FAQ.** "Does the FCA charge for a consumer credit licence?" answers "The cost guide sets out the current FCA figures…". It should state the figure itself, with the fee note: "Yes. For limited permission the FCA application fee is £560 (Category 2), paid in Connect when you submit, and authorised firms pay an annual fee, with a £1,100 minimum for 2026/27, plus levies." Then add "FCA fees checked 21 November 2026" with links to the FCA fees page and fee-movements page. These are FCA figures, not 009 prices, so the price rule allows them.
  3. **Old licences not addressed.** The page never says that old OFT licences and interim permissions no longer authorise anything. A dealer with an old OFT licence certificate is a likely searcher.
- **Rewrite the section 4 heading** from "If you are applying for the first time" to "How to get an FCA licence (authorisation) for your dealership". Make it a four-step list: confirm permission → Connect → forms and documents → fee. Link each step to its owner guide.
- **Distinctness:** this page owns **"the terminology"**: licence vs authorisation vs FRN vs permission. Keep the Register check, but shorten it to one table, so the page doesn't drift into the consumer intent the FCA already serves.
- **Metadata:**
  - **Title:** "FCA Licence for Car Dealers (Consumer Credit Licence)". Acceptable.
  - **Alternative to A/B through Search Console:** "FCA Licence for Car Dealers: What It's Called Now and How to Get One" (63 characters).
  - **H1:** "FCA Licence for Car Dealers: The Consumer Credit Licence Today". Fine.
- **Next step:** in the "FRN is not an endorsement" section, add a link to /website-compliance-… with the anchor "status wording for your website". The current link is on "customer communications".
- **Resource:** none needed.

#### 4.3 /limited-permission-fca-authorisation-motor-dealers — **Rewrite the opening; add rows and a cost/obligation comparison**
- **Who and what for:** "limited vs full permission"; the observed exam-style queries ("what type of fca authorisation are motor dealers likely to require for consumer credit", positions 4.3–5.0); "what type of fca authorisation do car finance providers require?" (49 impressions, position 1.5, 0 clicks). **Task:** pick the right application route.
- **Opening (hedged; rewrite).**
  - *Existing:* "A motor dealer selling its own vehicles and introducing buyers to third party finance may qualify for limited permission secondary credit broking. That is a starting point, not a rule for every dealer…"
  - *Better:* "If you own the vehicles you sell and introduce buyers to third-party finance, the FCA says you're likely to need limited permission for secondary credit broking, plus limited debt adjusting and debt counselling if you settle finance on part-exchanges. You'll need full permission if you introduce customers to finance for anything other than the vehicles you sell, or if you don't own the stock and either introduce credit other than hire purchase or consumer hire, or settle part-exchange finance."
  - *Source:* FCA, Motor dealers (permissions you'll need), last updated 15/11/2023, checked today.
- **Strongest feature:** the 5-row scenario table mirrors the FCA's table faithfully.
- **Weaknesses:**
  1. **Missing FCA rows.** Two rows on the FCA's page aren't in our table:
     - **Consumer hire:** "Lease/hire the vehicles you own for periods longer than 3 months → Limited Permission Consumer Hire (unless you hold Full Permission for another activity)."
     - **In-house finance:** "If you provide finance yourself … you'll only be Limited Permission if you're the supplier … and your lending is always free of interest and charges, and never hire purchase or conditional sale."
     The guide's FAQ only says "Direct lending needs a separate permission assessment".
  2. **The difference isn't explained.** The page compares *routes* but never says what changes for the dealer between limited and full permission: fewer threshold conditions for limited permission (FCA consumer credit broker page), different application fee categories and different annual fee blocks. A dealer choosing between them wants that.
     - **Before publishing:** verify the full-permission application fee category on the FCA fees page.
     - **CCR007:** limited permission firms submit CCR007, while full permission firms don't (FCA CCR009 page, "Limited permission firms").
  3. **Table cut off on mobile** (T1).
  4. **H1 doesn't match the title.** H1 "Limited Permission FCA Authorisation for Motor Dealers", title "Limited vs Full FCA Permission: Motor Dealers".
- **Add the table "What changes between limited and full permission":**

  | | Limited permission | Full permission |
  |---|---|---|
  | Typical dealer | Owns the stock; finance is secondary to selling it | Introduces other credit, or non-owned stock with other credit/part-exchange settlement |
  | Threshold conditions | Fewer (FCA says limited permission firms are "subject to fewer threshold conditions") | Full set |
  | FCA application fee | £560, Category 2 | [verify on the FCA fees page] |
  | Annual FCA fee block | CC1 (limited permission), 2026/27 minimum £1,100 | Full-permission consumer credit fee block [verify] |
  | Regular returns | CCR007 plus CCR009 | CCR009 plus the returns for its permissions [verify] |

  Every figure needs "FCA fees checked [date]" and an FCA link. Mark cells as "[verify]" until checked. Don't publish guesses.
- **Distinctness:** this page owns **"Which permission?"**, with /how-to-apply-… owning "How do I apply for it?". The how-to-apply guide's Step 1 repeats the "own the vehicles = supplier" test. Keep it as one sentence there and link here with the anchor "limited or full permission?".
- **Metadata:**
  - **H1:** "Limited or Full FCA Permission? Which One Your Dealership Needs".
  - **Title:** "Limited vs Full FCA Permission for Car Dealers | 009 Compliance" (61 characters).
  - **Description:** "Own your stock and introduce buyers to finance? You likely need limited permission. See when the FCA expects full permission, and what changes." (146 characters)
- **Next step:**
  - **After the table:** add a link to /how-to-apply-… with the anchor "How to apply for limited permission".
  - **After the new comparison table:** add a link to /fca-authorisation-cost-… with the anchor "FCA fees for limited permission".
- **Resource:** the Permission route finder (#3) belongs here as its home. Its "one page activity map" exercise becomes the tool's printable output.

#### 4.4 /credit-broking-permission-motor-dealers — **Keep; add edge cases**
- **Who and what for:** "what is credit broking", "fca credit broking permission" (observed, position 42.4), "credit brokering application" (observed, position 68). **Task:** understand whether an activity counts as broking.
- **Opening (strong; keep):** "Credit broking means introducing a customer who wants credit or hire to a lender, hire provider or another broker, or presenting or offering a credit agreement on a lender's behalf…"
- **Strongest feature:** the "Follow the introduction, not just the payment" table, and the point that receiving no commission doesn't make an introduction exempt.
- **Weaknesses:**
  1. **Edge cases missing.** Dealers' real questions are about specific cases:
     - a finance calculator or "apply for finance" widget on the website
     - a lender's leaflet on the desk
     - passing a name to a friend's broker
     - a customer who arranges their own finance
     The page gives one generic journey.
  2. **Odd authority for the definition.** Section 1 cites the *CCR009 completion notes* as the authority for what broking is. The RAO art. 36A, already in the source list, is the primary definition. Lead with it.
  3. **Off-topic FAQ.** "Is motor finance broker support included in authorisation assistance?" is a 009 service question inside a regulatory FAQ. Move it to the offer page FAQ.
- **Add the table "Is this credit broking?":**

  | Situation | Likely broking? | Why |
  |---|---|---|
  | Customer pays cash or arranges their own bank loan without your involvement | No | No introduction or arranging by you |
  | You pass the customer's details to a lender or a broker | Yes | An introduction (RAO art. 36A) |
  | Your website has an "apply for finance" form that sends details to a lender | Yes, likely | Your website is making the introduction |
  | A lender's leaflet is on your desk, but staff don't discuss or arrange finance | Check | Depends on whether you're effectively introducing (see PERG 2.7) |
  | No commission is paid | Still yes if you introduce | Payment isn't the test |

  This table is illustrative: verify each row against PERG 2.7 (the credit broking guidance) before publishing, and adjust the "Check" rows.
- **Distinctness:** this page owns **"What counts as credit broking?"**. The application FAQ ("How do we make a credit broking application?") duplicates /how-to-apply-…. Shorten it to one sentence plus a link.
- **Metadata:** title "Credit Broking Permission for Car Dealers | 009 Compliance". Keep. The description is good.
- **Next step:** in "Credit broking is different from lending", add a link to /how-to-offer-car-finance-dealers with the anchor "the CONC rules once you broker finance".
- **Resource:** no download. The edge-case table is the resource.

#### 4.5 /fca-application-documents-motor-dealers — **Rebuild (top priority 1)**
- **Who and what for:** a dealer about to apply, or partway through, asking "what documents do I need for an FCA application" (inferred), "fca limited permission application form" (observed, position 13.5). **Task:** assemble a complete pack.
- **Opening (generic; rewrite).**
  - *Existing:* "A motor dealer FCA application needs information about the firm, its ownership, proposed regulated activities and how it will operate…"
  - *Better:* "For a motor dealer, the FCA lists the Connect forms you complete and the documents you upload. The forms are the consumer credit authorisation form, Form A, core details, an individual form for each senior manager, the IT self-assessment and any controller forms. The uploads are a regulatory business plan, financial forecasts, your Consumer Duty frameworks, and policies for vulnerable customers, complaints, compliance monitoring, financial promotions, financial crime and outsourcing, plus senior managers' CVs and criminal records checks."
  - *Source:* FCA, Supporting material for credit and consumer finance applications (motor dealer list), last updated 04/06/2026, checked today.
- **Strongest feature:** the "What the regulatory business plan should explain" section faithfully reflects the FCA's motor-dealer expectations. The pack-check advice ("Test it with one fictional sale…") is original and useful.
- **Weaknesses:**
  1. **Less specific than the FCA.** The table's six rows are categories, not the FCA's list. Missing items:
     - compliance monitoring plan
     - financial crime policy
     - outsourcing policy
     - senior managers' CVs and DBS checks
     - the seven Consumer Duty items the FCA asks for: target market analysis, product and service governance framework, fair value assessment framework, customer understanding testing framework, customer support monitoring and MI, outcome monitoring framework, root cause process
     - the IT self-assessment questionnaire
     - the controller forms and appendices
  2. **Two FCA business-plan expectations are missing:** "explain how your firm will ensure that its credit products aren't unsuitable for customers", and the supporting-material points "show in your financial promotions policy how you'll ensure consumers know you're a broker, not a lender" and "how you'll deal with refunds if you charge fees". Our guide covers the first only partly.
  3. **The own-finance extras aren't flagged:** conduct risk framework, technology/cyber/resilience policy, credit risk/affordability/forbearance policies, credit and hire agreements.
  4. **The FCA's sample business plan and Financial Analysis Template aren't linked** (T9).
  5. **The how-to-apply guide is more concrete about forms than this guide.** That's backwards: this page should own the list, and how-to-apply should link to it.
- **Rebuild the main table** with these columns: "Item", "Connect form or upload?", "What the FCA expects (summary)", "Applies to every motor dealer?". Use 21 rows from the FCA's motor-dealer list, plus a collapsible "If you'll offer your own finance" group of 4 rows. Below it, add a "Business plan coverage" checklist of the FCA's 8 motor-dealer business-plan bullets, each with "Where in your plan".
- **Still unsure:** "What does a good compliance monitoring plan look like for a 3-person dealership?" Add one illustrative CMP excerpt (3 rows: check, frequency, owner, record), labelled fictional. The FCA's CMP guidance asks for exactly those four elements.
- **Distinctness:** this page owns **"What goes in the pack, and is it ready?"**, with /how-to-apply-… owning "the order of steps in Connect". After the rebuild, replace how-to-apply's Step 3 bullet list with a one-line summary and a link here ("the full FCA document list for motor dealers").
- **Metadata:**
  - **Title:** "FCA Application Documents: Motor Dealer Checklist | 009 Compliance" (66 characters; slightly long). Change to "FCA Application Documents for Car Dealers: Full Checklist" (57).
  - **Description:** "The FCA's list of forms and documents for a motor dealer application, from the business plan and forecasts to policies and DBS checks, plus a free tracker." (155) Use only once the tracker exists.
- **Next step:** link to the tracker from the table caption area; from "Check the pack before submission", link /why-fca-applications-get-delayed (already done).
- **Resource:** **FCA application document tracker (Resource #1)**. Its home is here.

#### 4.6 /why-fca-applications-get-delayed — **Rewrite the opening with the figures**
- **Who and what for:** "how long does FCA authorisation take" (inferred; not in the export). **Task:** plan the timeline, or understand a stall.
- **Opening (no figures; rewrite).**
  - *Existing:* "FCA applications can be delayed by missing information, inconsistent documents or questions about how the business will operate. Separate preparation time, formal assessment periods and the FCA's operating targets. None is an average approval time…"
  - *Better:* "By law the FCA must decide a complete application within six months and an incomplete one within twelve. Its own target is to decide 95% of new authorisation applications within four months if complete and ten months if incomplete. In April to June 2026 the median decision for all new firms (not only consumer credit) took 131 days. Missing information, inconsistent documents and questions about how the dealership will operate add time."
  - *Sources:* FSMA s.55V; FCA Authorisations operating service metrics Q1 2026/27, row A1.1 (verified in the 21 November audit). Add "FCA figures checked [date]".
- **Strongest feature:** the issues table ("Inconsistent activities / Unclear ownership / Generic policies / Unsupported financial assumptions / Incomplete customer journey") is practical and matches the FCA's good-and-poor-practice findings.
- **Weaknesses:**
  1. **Primary source not cited.** The legal period is cited to the *full* consumer credit firm notes PDF rather than FSMA s.55V. The how-to-apply guide already cites s.55V; do the same here.
  2. **The median isn't used.**
  3. **No "what to do while waiting" guidance:** case officer contact, response dates in Connect, not trading.
  4. **Intent overlap.** The FAQ "Is six to twelve months the average approval time?" is good but repeats the opening. Once the opening gives figures, change this FAQ to "What can I do if my application has gone quiet?".
- **Still unsure:** "Has my application started yet?" Explain that the clock runs from receipt of a *complete* application, and that a rejected submission doesn't start it (FCA "how to apply" page, rejection section).
- **Distinctness:** this page owns **"How long, and why it's taking longer"**, with /fca-application-refused-… owning "the FCA says no". The sibling line already separates them. Keep.
- **Metadata:**
  - **Title:** "How Long Does FCA Authorisation Take? Delays Explained | 009 Compliance" (69; slightly long). Shorter: "How Long Does FCA Authorisation Take? Car Dealer Guide" (53).
  - **H1:** "How Long FCA Authorisation Takes, and Why Applications Get Delayed".
  - **URL:** unchanged.
- **Next step:** from "Respond clearly to FCA questions", add a link to /fca-application-documents-… with the anchor "the document tracker". The section already describes a tracker-like process ("list each question, identify the supporting evidence…").
- **Resource:** an "FCA questions log" sheet inside the document tracker (Resource #1, sheet 4). No separate download.

#### 4.7 /fca-authorisation-cost-car-dealers — **Keep; fix fee notes, add a first-year total, cut the banner**
- **Who and what for:** "consumer credit licence uk cost" (observed, position 25.5), "fca licence price" (observed, position 7), "how much is FCA authorisation". **Task:** budget.
- **Opening (strong; keep, with one addition).** Append the annual minimum figure to the second sentence: "Once authorised, you pay an annual FCA fee, with a £1,100 minimum for limited permission firms in 2026/27, plus levies the FCA collects for other bodies." The fee note should then cite both FCA pages.
- **Strongest feature:** the best-sourced page on the site: every figure has a fee note, the fee-block, the 5% proxy and the levy explanation.
- **Weaknesses:**
  1. **Wrong source on the annual-fee notes.** The "FCA fees checked" notes under "Annual FCA fees and levies" and under the annual-fee FAQ link to the *application* fees page. The £1,100 figure is sourced from the **fee movements** page. Point each note to the page that supports its figure.
  2. **Inconsistent fee-block label:** "CC1" in one table, "CC01" in the next. Use one label consistently, as the FCA writes it.
  3. **No first-year total.** The fictional example declines to give one ("checking how the FCA calculates fees for its first fee year rather than assuming a figure"). A dealer still doesn't know what to budget.
  4. **009's price sits beside FCA figures** (T3).
- **Add a first-year FCA cost table (FCA fees only):**

  | FCA cost | Amount | When | Source |
  |---|---|---|---|
  | Application fee (limited permission, Category 2) | £560 | When you submit in Connect | FCA fees page |
  | Annual fee, 2026/27 minimum (CC1) | £1,100 | Invoiced from July, due 30 days from invoice | FCA fee movements |
  | Levies (Financial Guidance, illegal money lending; FOS where applicable) | Set yearly | With the annual invoice | FCA levies page |
  | **Illustrative minimum for a dealer that applies and is invoiced for a full fee year** | **£1,660 plus levies** | | |

  Add a caveat line: "In your first fee year, the FCA may charge a pro-rated amount depending on when you're authorised; check FEES 4 and the FCA's 'how we decide rates' page." **Verify the pro-rating rule in FEES 4 before publishing.** If it's not confirmed, publish the table without the "first fee year" line.
- **Distinctness:** this page owns **"What the FCA charges"**. Keep 009's prices out, as now. The "Other costs" link to /pricing is the right bridge.
- **Metadata:**
  - **Title:** "FCA Authorisation Cost for Car Dealers | 009 Compliance". Make it more specific: "FCA Authorisation Cost for Car Dealers: £560 Fee + Annual Fees" (60). Price figures in titles are FCA figures, which is acceptable. Re-check the figure each April.
  - **H1:** fine.
- **Next step:** from the annual-fees table, add a link to /what-is-ccr007 with the anchor "how CCR007 income sets your FCA fee". The CCR007 return's question 6 is the income the FCA uses to calculate fees (FCA CCR007 page).
- **Resource:** HTML table only. A downloadable cost sheet adds nothing. Optional later: a fee-income worked example shared with /what-is-ccr007 (Resource #5).

#### 4.8 /how-to-apply-fca-limited-permission-car-dealers — **Keep; tighten Step 3 and the "temporary permission" line**
- **Who and what for:** "fca limited permission application" (observed, position 20.9), "how to apply for fca limited permission", "apply for a consumer credit licence" (observed, position 42). **Task:** do it.
- **Opening (strong; keep):** "To apply for FCA limited permission, confirm the activities and the legal entity, register for the FCA's Connect system, choose limited permission, complete … pay the application fee and submit. Do not start regulated activity until the FCA has authorised the firm."
- **Strongest feature:** a true step sequence with the FCA's own details ("Standard Connect", "will not review draft documents", "case officer", s.55V).
- **Weaknesses:**
  1. **Confusing exception.** "Your firm must not carry on regulated activities while the application is under review unless an exemption or temporary permission applies." This copies the FCA's generic sentence (FCA "how to apply", checked today), but no temporary permission is available to a new car dealer. **Rewrite:** "You can't introduce customers to finance while your application is being assessed. The only way to do so before authorisation is as an appointed representative of an authorised principal."
  2. **Background-check claim needs the right scope.** "Individual controllers also need a criminal background check carried out no earlier than 6 months before the application" is verified (FCA "how to apply"). The supporting-material page separately requires a **criminal records check for each senior manager**. Say both.
  3. **The FCA's limited permission checklist PDF and sample business plan aren't linked** (T9).
  4. **No step for "after authorisation".** Add a one-line Step 6, "When you're authorised", linking /after-fca-approval-motor-dealers.
- **Distinctness:** see 4.5. Step 3 becomes a summary plus a link to the documents guide.
- **Metadata:** title "How to Apply for FCA Limited Permission as a Car Dealer" (55). Good; keep.
- **Next step:** Step 4 already links the documents and cost guides. Add the Resource #1 download button after Step 4: "Download the FCA application document tracker (Excel)".
- **Resource:** links to Resource #1. No separate download.

#### 4.9 /fca-application-refused-motor-dealers — **Keep; add the reapply-or-AR option**
- **Who and what for:** a dealer with a warning notice, or one told to withdraw (inferred: "fca application refused", "fca warning notice authorisation"). **Task:** decide whether to withdraw, challenge or reapply. Small volume, high stakes.
- **Opening (accurate but awkward).** It ends: "A submission rejected for missing minimum information is different: you can resubmit it with the missing information. Check the FCA's current fees page on refunds." The last sentence is a non sequitur in a refusal opening.
  - *Better:* "If the FCA plans to refuse your application, it gives you feedback first and you can withdraw. If you continue, it issues a warning notice, which gives at least 14 days for written representations, then a decision notice you can refer to the Upper Tribunal. A rejection, where the FCA returns a submission because minimum information is missing, is different: you fix the gap and resubmit."
- **Strongest feature:** the Rejected/Withdrawn/Refused table, and the statutory source chain (s.55X, s.387, s.388, s.55Z3).
- **Weaknesses:**
  1. **Consequences of refusal missing.** Does a refusal have to be disclosed in a future application? (Likely yes: the "disclosure of significant events" appendix is in the FCA's form list. Verify the exact question before publishing.) Does the FCA publish refusals? (The guide says decision and final notices *may* be published, which is good.)
  2. **The interim route isn't offered.** A dealer who withdraws can't introduce finance; an appointed-representative arrangement is the lawful way to keep trading on finance while reapplying.
  3. **The refund point is repeated** three times on the page.
- **Distinctness:** clear. Keep.
- **Metadata:** title "FCA Application Refused? Options for Motor Dealers" (50). Good.
- **Next step:** in "Before you apply again", add a link to /do-motor-dealers-… (AR section, `#guide-section-2`) with the anchor "trading as an appointed representative while you reapply".
- **Resource:** a short accessible timeline (HTML ordered list styled as steps: feedback → withdraw? → warning notice (≥14 days) → representations → decision notice → Tribunal or final notice). No download.

#### 4.10 /how-to-offer-car-finance-dealers — **Keep; add a dated note on historic commission and the redress scheme**
- **Who and what for:** a dealer starting finance (inferred: "how to offer car finance as a dealer", "become a PCP dealer"). **Task:** a sequence of steps to start.
- **Opening (strong; keep).**
- **Strongest feature:** the CONC rules table with rule references (3.7.7R, 3.7.5R, 3.7.3R, 3.5, 4.5.3R, 4.5.6R). It is the most quotable regulatory summary on the site.
- **Weaknesses:**
  1. **The question dealers are most likely to ask about motor finance in 2026 is missing.** The FCA confirmed a motor finance consumer redress scheme (PS26/3, 30 March 2026) for agreements from 6 April 2007 to 1 November 2024 where commission was payable. Parts are subject to Upper Tribunal challenge, and the FCA has told lenders to prepare for a no-scheme scenario from mid-November 2026 (FCA statements read today). The guide doesn't mention it.
     - **Add a short, dated, sourced note**, not advice: "Historic commission complaints: the FCA's redress scheme for motor finance agreements taken out between 6 April 2007 and 1 November 2024 is run by lenders, and parts of it are being challenged at the Upper Tribunal. Check the FCA's current position before responding to any customer or lender request. FCA position checked [date]."
     - **Re-check status on the day of publishing.** Don't describe outcomes.
  2. **The lender onboarding step is thin.** "Ask each lender or broker what it requires" is true, but the dealer doesn't know what to expect. List the typical items (FRN and permission check, business details, sales process and disclosure documents, staff training) and label it "typical; each lender sets its own".
  3. **CONC 3.7.3R is the wrong reference for the exclusivity point.** The table says "Extent of powers (CONC 3.7.3R)". The FCA supporting-material page describes this as a promotions and communications requirement for brokers. Verify the exact CONC reference (the earlier audit checked CONC 3.7 as a section, not 3.7.3R specifically).
- **Distinctness:** this page owns **"Starting to offer finance"**, with /credit-broking-… owning "What counts as broking" and /website-compliance-… owning "Website wording". Keep.
- **Metadata:** good; keep.
- **Next step:** link /motor-finance-for-dealerships from Step 2 with the anchor "finding lenders and broker support". **Observed:** the live guide has no link to that service page, which is the journey break the earlier audit (§4.2, journey 3) flagged.
- **Resource:** none needed.

#### 4.11 /van-commercial-vehicle-dealers-fca-permissions — **Keep (strongest new guide)**
- **Who and what for:** van dealers selling to tradespeople (inferred: "do van dealers need fca authorisation", "is van finance regulated for sole traders").
- **Opening (strong; keep):** "Often, yes. Finance for a sole trader, a partnership of two or three partners (not all of them companies) or another unincorporated body can still be regulated consumer credit…"
- **Strongest feature:**
  - **Customer-type table:** the legal-form table (private individual → limited company).
  - **Worked example:** three customers with figures (£18,000, £32,000, limited company).
  - **Broking point:** "Exempt agreements can still involve credit broking."
  This is original and precise.
- **Weaknesses (minor):**
  1. LLPs aren't mentioned (as bodies corporate, they fall outside "individual"). Add one table row; verify against CCA s.189.
  2. "Some business agreements over £25,000 are exempt": the opening could name the condition ("…used wholly or predominantly for the business") so it stands alone when quoted.
- **Distinctness:** unique. Keep.
- **Metadata:** good.
- **Next step:** link from the offer page, done in the last release. Add a link from /how-to-offer-car-finance-dealers Step 1 with the anchor "selling vans to sole traders or partnerships".
- **Resource:** the table is the resource. A printable "customer legal form check" card for the sales desk would be a nice-to-have (Resource #8).

### CCR009/CCR007 reporting group (9 guides)

#### 4.12 /what-is-ccr009 — **Rewrite the opening; add the FCA tools**
- **Who and what for:** "ccr009" (observed, 38 impressions, position 15.2), "what is ccr009". **Task:** understand an unfamiliar task in My FCA.
- **Opening (incomplete; rewrite).**
  - *Existing:* "CCR009 is a regulatory return: information a firm submits to the Financial Conduct Authority (FCA), not a licence or a tax return…"
  - *Better:* "CCR009 is the FCA's 'Relevant Ancillary Credit Firm' return. Every consumer credit firm with permission for credit broking, debt adjusting, debt counselling or providing credit information has had to submit it since 7 May 2025, including limited-permission car dealers. Most firms report once a year for the calendar year and have 40 business days to submit; firms with £5m or more of credit-related revenue report every six months."
  - *Source:* FCA CCR009 page, last updated 01/10/2026, checked today.
- **Strongest feature:** the task-router table ("Your question → Next task") sends the reader to the right sibling.
- **Weaknesses:**
  1. **Generic description of the content.** "What the return covers" lists topics (permissions, business model, marketing, revenue, staff) but no example question. Add three illustrative question types in plain English, drawn from the FCA's data-elements spreadsheet (T9), quoted and referenced. Don't invent fields.
  2. **The FCA's video, data-flow diagrams and xlsx aren't linked** (T9).
  3. **No late-filing consequence.** The FCA says firms that miss reporting deadlines are "subject to an administrative fee of £100" (FCA CCR007 page, citing SUP 16.3.14). This applies to regulatory reporting generally.
- **Distinctness:** this page owns **"What it is"**, with /ccr009-vs-ccr007 owning "the two compared". Fine.
- **Metadata:**
  - **Title:** "What Is CCR009? FCA Motor Dealer Reporting | 009 Compliance". Fine.
  - **Description:** describe the page by its *answer*: "CCR009 is the FCA return for firms with credit broking permission, including car dealers: who files it, when it's due and how to prepare." (138)
- **Next step:** fine (task router).
- **Resource:** link the reporting workbook (Resource #2).

#### 4.13 /who-needs-to-submit-ccr009 — **Rewrite the opening**
- **Who and what for:** "do I need to submit ccr009", "ccr009 inactive firm", "ccr009 appointed representative".
- **Opening (an instruction, not an answer; rewrite).**
  - *Existing:* "Start with the firm's permissions. CCR009 applies to relevant ancillary credit firms…"
  - *Better:* "Any firm with FCA permission for credit broking, debt adjusting, debt counselling or providing credit information services must submit CCR009, including limited-permission motor dealers, who also submit a reduced CCR007. An appointed representative doesn't submit its own return; its principal reports the AR's activity. A firm that hasn't used its permission still has to report."
  - *Sources:* FCA CCR009 page ("Limited permission firms … must submit data item CCR009 … plus a reduced amount of information for data item CCR007"); CCR009 principal-firm data-flow diagrams.
  - *Verify before publishing:* "A firm that hasn't used its permission still has to report." The guide's own section says "inactivity does not itself establish that no return is required", and the CCR007 help says "£0 can be reported" for firms that haven't traded. Keep the claim within what those sources say.
- **Strongest feature:** the AR and principal section, with the multi-principal point.
- **Weaknesses:** the opening; and "Keep a short scope record" is a tool clue (covered by Resource #2, sheet "Scope").
- **Distinctness:** fine.
- **Metadata:** title "Who Needs to Submit CCR009? | 009 Compliance" (44): room to add "Car Dealers, ARs and Inactive Firms". Make it "Who Needs to Submit CCR009? Car Dealers, ARs and Inactive Firms" (61).
- **Next step:** fine.
- **Resource:** Resource #2 (Scope sheet).

#### 4.14 /what-information-is-needed-for-ccr009 — **Improve: anchor to the FCA's data elements**
- **Who and what for:** a dealer preparing the return, asking "what figures do I need for ccr009".
- **Opening (generic).**
  - *Better:* "CCR009 asks for information on your permissions, business model, marketing, revenue and staff, and the questions shown depend on your answers. Start from the FCA's CCR009 data-elements spreadsheet (SUP 16 Annex 38D) and the credit broking data-flow diagram, then map each question you'll see to the record that answers it."
- **Strongest feature:** the "Illustrative reconciliation example" (£12,000 vehicle / £10,000 credit / £200 commission) makes the measure-confusion risk concrete.
- **Weaknesses:**
  1. **Only one field reference** (101A) is given, and the example explicitly refuses to say which amount belongs where. The dealer is left exactly where they started.
     - **Fix:** use the FCA's data-elements spreadsheet to build a short map of the CCR009 fields a secondary credit broking dealer typically sees: reference, plain-English meaning, likely source record.
     - **Accuracy:** label it "based on SUP 16 Annex 38D as updated 27 June 2025; check the current version", and copy the field wording exactly. Don't retype from memory.
  2. **Annex reference mismatch.** The opening says "Annex 38C with the completion notes in Annex 38D", while the FCA page says the data elements are "under SUP 16 Annex 38D". Re-check both annex titles in the Handbook and align the wording.
  3. **Three tables, all cut off on mobile** (T1).
- **Distinctness:** this page owns **"Which record answers which question"**, with the checklist owning "Is it ready?" and the prepare guide owning "Who does what, when". Fine.
- **Metadata:** fine.
- **Next step:** link to the workbook's data-dictionary sheet.
- **Resource:** Resource #2, sheet "Data dictionary". It replaces the "Create a working data dictionary" table.

#### 4.15 /ccr009-reporting-checklist-motor-dealers — **Keep the copy; add the workbook (Resource #2's home)**
- **Who and what for:** "ccr009 checklist" (inferred). **Task:** final review before submitting.
- **Opening (fine):** "Use this CCR009 checklist when the draft return and supporting records are ready for final review…" It is honest and specific.
- **Strongest feature:** "Saving a draft is not submission", and the explicit "submission confirmed" step.
- **Weaknesses:**
  1. **Seven rows is thin** for a "checklist", and the guide asks the reader to copy them into their own tracker. Provide the tracker (Resource #2): about 22 pre-filled tasks across scope, access, gather, reconcile, review, submit and close, with Owner / Due date / Status / Evidence location / Outstanding action columns.
  2. **RegData isn't named.** Name "RegData" where the guide says "FCA system", and link the FCA's CCR009 page.
  3. **CCR007 is missing**, though most dealers file both returns. Add three CCR007 rows: period, Q6 income basis, zeros in fields 1A/3A only where allowed.
- **Distinctness:** fine.
- **Metadata:** fine. After launch, the description becomes: "A final CCR009 and CCR007 readiness checklist for motor dealers, with a free Excel workbook: tasks, owners, due dates, evidence and submission record."
- **Next step:** fine.
- **Resource:** **CCR009/CCR007 reporting workbook (Resource #2)**.

#### 4.16 /ccr009-vs-ccr007 — **Keep**
- **Who and what for:** "ccr009 vs ccr007", "do I still need to submit ccr007".
- **Opening (good; keep).**
- **Strongest feature:** the comparison table, and the precise statement of the fields 1A/3A concession, matching the FCA wording checked today: "You may report '0' in fields 1A and 3A where these relate to credit broking or not-for-profit debt management activities only."
- **Weaknesses:**
  1. Neither this page nor any other guide mentions **REP008**. The FCA CCR009 page says REP008 deadlines now match the CCR007 schedule, and REP008 must be completed "if your firm has taken disciplinary action for a Conduct Rule breach". Add one row: "Related: REP008 (only if you took disciplinary action for a Conduct Rule breach), now on the CCR007 schedule."
  2. **A dealer can't act on the frequency row.** "Usually annual. Under the ongoing larger firm rule, twice yearly…" Add illustrative due dates for the 2026 period (see 4.18).
- **Distinctness:** this page owns **"The two returns compared"**, with /what-is-ccr007 owning "CCR007 explained". The earlier overlap check measured 5.3% phrase overlap, and it remains fine.
- **Metadata:** fine.
- **Next step:** fine.
- **Resource:** none beyond Resource #2.

#### 4.17 /common-ccr009-reporting-mistakes — **Rewrite the opening; keep the table**
- **Opening (meta-disclaimer; rewrite).**
  - *Existing:* "Useful CCR009 checks include the wrong reporting period… These are errors to check for, not a claim about which mistakes occur most often."
  - *Better:* "The CCR009 errors to check for before submitting are: the wrong reporting period, a vehicle-sales figure where the question asks for a different measure, zero answers that hide missing data, the same introduction counted twice, and a saved draft mistaken for a submission." Move the "not a frequency ranking" caveat to the end of section 1.
- **Strongest feature:** the error → example → prevention table.
- **Weaknesses:**
  1. **One real, FCA-documented counting rule is missing:** for CCR007, every referral counts as a transaction, even if declined ("This would be recorded as 3 transactions, regardless of whether it was for the same sale", FCA CCR007 page). Under-counting declined referrals is a concrete dealer error. Add it as a CCR007 row and cite the FCA.
  2. **The correction section is vague** ("Check the current FCA process for correcting or resubmitting"). Name the RegData route, and link the FCA's RegData help and FAQs page, after verifying it covers resubmission.
- **Distinctness:** fine.
- **Metadata:** fine.
- **Resource:** Resource #2, "Exception log" sheet.

#### 4.18 /when-is-ccr009-due — **Rewrite the opening; add dated examples**
- **Who and what for:** "when is ccr009 due", "ccr009 deadline 2027" (inferred, seasonal from January).
- **Opening (no date; rewrite).**
  - *Existing:* "CCR009 uses calendar based reporting periods, with a 40 business day submission window… The £5 million boundary and first reporting period need care…"
  - *Better:* "Most dealers report CCR009 once a year for the calendar year, and have 40 business days after the period ends to submit. For the year to 31 December 2026, that's around 26 February 2027 in England and Wales. Firms with £5m or more of credit-related revenue also report for January to June. Your exact due date is on your firm's schedule in My FCA."
  - *Calculation (illustrative):* 40 business days after 31 Dec 2026, excluding weekends and the England and Wales bank holiday on 1 Jan 2027 = 26 Feb 2027. CCR007, 30 business days = 12 Feb 2027.
  - *Verify before publishing:* (a) the FCA Handbook Glossary definition of "business day", which may vary by UK nation; a Scottish firm with 4 Jan 2027 as a bank holiday would get 1 Mar and 15 Feb; (b) whether day 1 is the first business day after the period ends. The FCA page says "When the reporting window opens, you'll have 40 business days".
- **Strongest feature:** it handles the £5m inconsistency and the accounting-year trap honestly.
- **Weaknesses:**
  1. The opening.
  2. **The £100 administrative fee** for late reporting (SUP 16.3.14) is only mentioned on the CCR007 guide.
  3. **The £5m boundary note is long**, and it sits in the second table row for every reader, although it affects only firms near £5m. Move it to a collapsible "If your credit revenue is close to £5 million" note.
- **Add an illustrative deadline table:**

  | Period | Return | Window | Illustrative due date (England & Wales) |
  |---|---|---|---|
  | 1 Jan–31 Dec 2026 | CCR009 (annual) | 40 business days | Fri 26 Feb 2027 |
  | 1 Jan–31 Dec 2026 | CCR007 | 30 business days | Fri 12 Feb 2027 |
  | 1 Jan–30 Jun 2026 (firms ≥ £5m) | CCR009 (half-year) | 40 business days | Tue 25 Aug 2026 (past) |

  Caption: "Illustrative: calculated from the period end, excluding weekends and England and Wales bank holidays. Your My FCA schedule is the authority."
- **Distinctness:** fine.
- **Metadata:**
  - **Title:** "When Is CCR009 Due? Periods and Deadlines | 009 Compliance". In January, consider "When Is CCR009 Due? 2026 Return Deadline Explained" (50).
  - **Year in titles:** don't put a year in the title permanently. Update it each reporting season, or not at all.
- **Resource:** a deadline table on the page. Optional: an add-to-calendar `.ics` link for the illustrative date. Low value; skip.

#### 4.19 /how-to-prepare-for-ccr009-return — **Keep; merge its tracker into the workbook**
- **Opening (fine).**
- **Strongest feature:** the stage table with "Suggested owner" and "Suggested handover evidence", and the RegData Principal User explanation (accurate per the FCA page: "Your firm's Principal User has been given access to this return…").
- **Weaknesses:**
  1. **The stage table is a tracker in disguise.** Make it the "Plan" sheet of Resource #2 and link the download here.
  2. **No suggested lead time.** "When should preparation begin? Early enough…" is unanswerable. Give an illustrative internal timetable for the 2026 annual return:
     - early January: confirm the schedule and access
     - by the end of January: gather records
     - by mid-February: reconcile and review
     - submit a week before the due date
     Label it as a suggestion.
  3. **Overlap with the checklist.** "Organise the work in stages" vs the checklist's final review. The stages are the process and the checklist is the gate. Make the boundary explicit in each sibling line (already partly done).
- **Distinctness:** fine.
- **Resource:** Resource #2.

#### 4.20 /what-is-ccr007 — **Keep; add the counting rules and question 6**
- **Who and what for:** "what is ccr007", "ccr007 return".
- **Opening (strong; keep).**
- **Strongest feature:** the six questions listed in plain English, the calendar-year change, and the £100 fee.
- **Weaknesses:**
  1. **Q6 isn't explained, though it sets the dealer's FCA fee.** The FCA's CCR007 help page explains "fair value": a dealer paid commission on only some introductions reports average commission × all introductions. It also explains the proxy: 5% of credit brokered where no commission is received. A fictional dealer example built from those FCA rules would be genuinely original. *Illustrative:* 40 introductions, commission on 30 totalling £6,000 → £200 average × 40 = £8,000 for Q6 (fair value). Cite FEES 4 Annex 11B and the FCA CCR007 page.
  2. **Transaction counting:** a declined referral still counts (FCA example: three lenders tried, three transactions).
  3. **Gross figures and VAT:** use gross figures; complete Q1 and Q2 on the same VAT basis as the accounts; exclude VAT from Q6 (FCA CCR007 page).
  4. **No "zero" guidance:** "If my firm hasn't traded … £0 can be reported" in Q1 and Q6, but "If you carry out regulated activities you can't normally report £0" in Q6.
- **Distinctness:** this page owns **"CCR007 explained and how to fill it in"**. Adding the FCA's answering rules makes it distinct from the comparison page.
- **Metadata:**
  - **Title:** "What Is CCR007? FCA Key Data Return | 009 Compliance". Fine.
  - **Description, after adding the Q6 example:** "CCR007 is the FCA key data return for limited-permission firms such as car dealers: who files it, when, and how to work out the fee-income figure."
- **Next step:** from Q6, add a link to /fca-authorisation-cost-car-dealers with the anchor "how annual FCA fees are calculated".
- **Resource:** Resource #5 (CCR007 Q6 income worked example, HTML), plus a sheet in Resource #2.

### Ongoing compliance group (4 guides)

#### 4.21 /after-fca-approval-motor-dealers — **Improve: add the obligations a new firm actually meets in year one**
- **Who and what for:** a newly authorised dealer. Inferred wording: "fca approved what next", "after fca authorisation".
- **Opening (good; keep).**
- **Strongest feature:** "start with the FCA's approval letter" is practical and correct.
- **Weaknesses (year-one events missing):**
  1. **Notifications and approvals:** a new controller needs FCA approval *before* the change; changes to permission need a variation of permission in Connect. The guide says only "may require action before it takes effect". Name the mechanisms. Verify the FSMA s.178 controller rule and the FCA variation-of-permission page before publishing.
  2. **The first annual FCA invoice** (from July).
  3. **The first CCR007/CCR009** on the calendar-year basis.
  4. **REP008** where relevant.
  5. **Register entry:** check the trading names on it.
  6. **Complaints:** set up handling and FOS signposting.
  7. **SM&CR conduct rules training** for staff. Verify the scope for limited-scope firms.
- **Add an illustrative first-12-months table:** "Month 1: Register check, website status wording, staff briefing · Month 1–2: lender onboarding · July: FCA annual invoice · Jan–Feb: CCR007/CCR009 for the previous calendar year · Any time: controller change (prior approval), new activity (variation)". Label it "suggested; your decision letter and schedule govern".
- **Distinctness:** this page owns **"The first year after approval"**, with the overview owning "the map of everything". The overview's "After approval" section duplicates this page's summary. Keep only links there.
- **Metadata:**
  - **Title:** "After FCA Approval: Motor Dealer Checklist | 009 Compliance". Fine.
  - **H1:** "After FCA Approval: Your Dealership's First 12 Months".
- **Next step:** the ongoing offer block links only "Check service scope and pricing" → /pricing#payments. Add "Explore ongoing compliance support" → /motor-dealer-compliance in the same block. The aside has it, but on mobile the aside comes after the article.
- **Resource:** **post-approval compliance calendar** (Resource #4: Excel plus an HTML table). It shares a sheet with Resource #2.

#### 4.22 /consumer-duty-motor-dealers — **Improve: add the distributor obligations**
- **Who and what for:** "consumer duty for car dealers", "consumer duty motor finance broker".
- **Opening (generic; rewrite).**
  - *Existing:* "Consumer Duty requires firms in scope to act to deliver good outcomes for retail customers. For a motor dealer, the practical focus includes…"
  - *Better:* "The Consumer Duty applies to a car dealer that brokers finance as a distributor of the lender's product. In practice that means getting the lender's target market and fair value information, checking your sales process suits the customers it reaches, making your role and commission clear, and supporting customers who need help. Your board or owner must review outcomes at least once a year (PRIN 2A.8)."
  - *Verify before publishing:* the exact PRIN 2A distributor rules (PRIN 2A.3 products and services, 2A.4 price and value) and the information-sharing duty, in the Handbook.
- **Strongest feature:** the outcomes table with dealership examples, and the honest "monthly check isn't a monthly reporting requirement".
- **Weaknesses:**
  1. **The dealer's specific Duty tasks as a distributor aren't named**: obtaining manufacturer (lender) information, and feeding back to the lender. Currently it says only "A dealership distributing a lender's product has a different role".
  2. **No annual-review outline.** PRIN 2A.8.4R is cited, but the guide doesn't show what a small dealer's annual outcomes review covers.
  3. **The application link is missing.** The FCA's supporting-material page lists seven Consumer Duty items an *applicant* must provide (see 4.5). Add a short "Applying? The FCA asks for these" section linking the documents guide. That also serves the commercial cluster.
- **Distinctness:** unique.
- **Metadata:** fine.
- **Resource:** a one-page "annual outcomes review" outline as HTML headings with prompts (Resource #6: printable via print CSS; no Excel needed).

#### 4.23 /website-compliance-motor-dealers — **Improve: give an annotated example**
- **Who and what for:** "fca website requirements car dealer", "credit broker disclosure wording".
- **Opening (fine).**
- **Strongest feature:** the review checklist table, and the mobile point ("Important qualifications remain readable next to the relevant claim").
- **Weaknesses:**
  1. **No worked example.** The guide refuses one ("This guide does not supply a universal commission clause"). A dealer wants to see a compliant-looking footer and finance-page pattern.
     - **Provide** an *annotated, fictional* example: "Example Motors Ltd (trading as Example Cars) is authorised and regulated by the Financial Conduct Authority, FRN 000000. We are a credit broker, not a lender. We work with a number of lenders [list or 'a panel of'] and may receive commission from them, which can vary by lender and product. We'll tell you how much commission we receive if you ask."
     - **Annotate each clause** with its rule: CONC 3.7.5R legal name; 3.7.7R broker not lender; 3.7.3R extent of powers (verify the reference); CONC 4.5.3R/4.5.4R commission disclosure and amount on request.
     - **Label it** "illustrative pattern, not a template".
     - **Check** "authorised and regulated" wording against the FCA's guidance on describing regulatory status.
  2. **Representative example rules** (CONC 3.5) are mentioned only as "Check applicable CONC rules". Give one sentence on when a representative example is triggered (verify against CONC 3.5.5R).
- **Distinctness:** unique. The PCP guide's CONC table and this page overlap on rule references. Keep the table there and link to it, as now.
- **Metadata:** fine.
- **Resource:** a printable "website finance-wording check" (Resource #7: one page with print CSS).

#### 4.24 /fca-compliance-motor-dealers-guide — **Update now; reassess the merge in February**
- **Who and what for:** "fca compliance for motor dealers" (inferred). It's effectively a second hub.
- **Opening (navigational):** "Start with the question you need to answer…" That works for a hub, not for an answer engine.
- **Strongest feature:** the "Keep a practical responsibility calendar" section, which is the only place the site describes the calendar idea.
- **Weaknesses:**
  1. **Stale link lists** (T10): none of the 6 new guides appear.
  2. **It duplicates `/guides`.** The local hub redesign moves this page into the hub's "Ongoing" group, which makes the duplication more visible.
- **Fix now:** add the missing links to the section lists: cost, how-to-apply, refused, PCP, van under "Before authorisation"; CCR007 under "CCR009". Better: generate these lists from `utils/guide-navigation.js` so they can't go stale.
- **Later:** the earlier audit's rule stands. If this page has no non-brand impressions by about 19 February 2027 (90 days post-deploy):
  - merge it into `/guides`
  - keep the calendar section and the Resource #4 link on `/guides`
  - 301 redirect `/fca-compliance-motor-dealers-guide` to `/guides`
- **Metadata:** fine for now.
- **Resource:** link Resource #4 (calendar) from the calendar section.

### 4.25 /guides hub — **Keep the per-guide descriptions; add a "start here by task" block**
- **Live:** H1 "Motor dealer compliance guides", 4 groups, 23 guides each with a one-line description (the meta description), and 724 words. ItemList schema with 23 items.
- **Uncommitted local redesign:** good visual hierarchy and category shortcuts with counts. **Concern:** it shows a description only for the first guide in each group. That removes about 20 descriptive lines that tell a dealer (and a crawler) which guide answers what. **Recommendation:** keep a one-line, task-based description for every guide, even if visually muted.
- **Weaknesses (live):**
  1. **Descriptions describe the page, not the answer.** The descriptions are meta descriptions ("Compare … scenarios", "Explore four Consumer Duty outcomes…"). On a hub, answer-led lines work better ("Own your stock? Likely limited permission").
  2. **No "start here" route** for the three most common tasks.
- **Add above the groups:**

  | I want to… | Start with |
  |---|---|
  | Find out if I need FCA authorisation | Do car dealers need FCA authorisation? |
  | Apply for limited permission | How to apply → Application documents (tracker) |
  | Know what the FCA charges | FCA authorisation cost |
  | File my CCR009 or CCR007 | When is CCR009 due? → Reporting checklist (workbook) |
  | Get set up after approval | After FCA approval |

- **Title and description:** the description (112 characters) can name the resources once they exist: "…including free FCA application and CCR009 reporting trackers."

---

## 5. Close pairs: which page owns which purpose

| Pair | Owner of… | Action |
|---|---|---|
| /do-motor-dealers-… vs /limited-permission-… vs /credit-broking-… vs /fca-licence-… | **Need it?** / **Which permission?** / **What counts as broking?** / **What the terms mean** | Keep all four. Each opening now answers a different question. Avoid restating the scenario table outside /limited-permission-…. |
| /limited-permission-… vs /how-to-apply-… | **Which permission** vs **How to apply** | how-to-apply Step 1 → one sentence plus a link |
| /how-to-apply-… vs /fca-application-documents-… | **Sequence in Connect** vs **The pack and its readiness** | Move the forms list ownership to documents (4.5); how-to-apply Step 3 → summary plus link |
| /why-fca-… vs /fca-application-refused-… | **How long / why slow** vs **The FCA says no** | Keep; the sibling lines exist |
| /what-is-ccr009 vs /ccr009-vs-ccr007 vs /what-is-ccr007 | **CCR009 defined** / **Compared** / **CCR007 explained and completed** | Keep; add the FCA answering rules to /what-is-ccr007 so it's distinct |
| /what-information-… vs /how-to-prepare-… vs /ccr009-reporting-checklist-… | **Which record answers which question** / **Who does what, when** / **Final gate** | Keep; one workbook serves all three, with a sheet per page |
| /guides vs /fca-compliance-motor-dealers-guide | Hub vs overview | Update the overview now; merge decision in Feb 2027 |

---

## 6. Regulatory claims checked today (primary sources, 21 Nov 2026)

| Claim on our pages | Source checked | Result |
|---|---|---|
| Motor-dealer permission routes (owned stock → limited secondary credit broking; part-exchange → limited debt adjusting/counselling; non-owned stock rules; sourcing three-criteria test) | FCA Motor dealers, last updated 15/11/2023 | **Verified.** **Omitted from our guides:** the "lease/hire own vehicles > 3 months → limited consumer hire" row and the "own finance is limited only if interest- and charge-free and never HP/conditional sale" rule |
| Motor-dealer form list on /how-to-apply-… | FCA Supporting material, last updated 04/06/2026 | **Verified** (10 Connect forms). **The documents guide omits most of the supporting-material list** (4.5) |
| "Individual controllers … criminal background check no earlier than 6 months before" | FCA How to apply (Criminal background checks) | **Verified.** The supporting-material page also requires a criminal records check for each senior manager candidate; add this |
| "must not carry on regulated activities … unless an exemption or temporary permission applies" | FCA How to apply | **Verified as FCA wording.** Misleading for a new dealer; rewrite (4.8) |
| "will not review draft documents" | FCA How to apply | Verified |
| CCR009 scope, annual frequency, £5m or more, calendar year, 40 business days, Principal User access | FCA CCR009 page, last updated 01/10/2026 | Verified. The FCA publishes a data-elements xlsx and data-flow diagrams, which we don't link |
| CCR007 fields 1A/3A zero concession | FCA CCR009 page | Verified; our wording matches |
| CCR007 questions 1–6; calendar year; £100 administrative fee (SUP 16.3.14) | FCA CCR007 page, last updated 01/04/2026 | Verified. The £100 fee applies to regulatory reporting generally, so mention it on CCR009 pages too |
| REP008 deadline aligned with CCR007 | FCA CCR009 page | **Not mentioned on any guide.** Add to /ccr009-vs-ccr007 and the after-approval calendar |
| Application fee £560 Category 2; non-refundable; CC1 minimum £1,100 2026/27; 5% proxy | FCA fees page (last updated 19/11/2026), verified in full by the 21 Nov audit | Verified. The FCA "how to apply" page still says rejected submissions are refunded ("we'll explain the reason(s) and refund your application fee"), which conflicts with the fees page. Our guides handle this correctly |
| Motor finance redress scheme | FCA "FCA confirms motor finance redress scheme"; "Legal challenges … update for firms and consumers" | **No guide mentions it.** Recommend a dated note (4.10) |
| Claims still to verify before the changes go live | FEES 4 first-year pro-rating; full-permission application category; CONC 3.7.3R reference; PERG 2.7 edge cases; FSMA ss.26–28 unenforceability wording; "business day" Glossary definition; PRIN 2A distributor rules; FSMA s.178 controller approval | **Not verified in this audit.** Each is marked "[verify]" where recommended |

No outdated figures were found on the live guides.

---

## 7. AI visibility and quotability

**Access.** Nothing has changed since the 21 November audit §5.1 (official platform documentation read that day):
- robots.txt blocks no crawler, and no snippet restrictions are used.
- Content is in the initial HTML, and FAQ answers sit in native `<details>`.
- Google says AI features need no special markup. OAI-SearchBot governs ChatGPT search inclusion, and PerplexityBot governs Perplexity.
- I didn't re-read those documents for this audit.
- Bing/Copilot guidance remains unread, so Copilot-specific claims are left out.

**Observed citations:** none. I had no access to ChatGPT, Perplexity, Copilot or Google AI Overviews. No citation is claimed.

**Quote tests.** For each, take one sentence out of the page and ask whether it is still correct and attributable.

| Page | Sentence as an AI might lift it | Problem | Fixed version |
|---|---|---|---|
| /fca-authorisation-cost-… offer block | "FCA Authorisation Assistance … Get started for £100" | Reads as an FCA price | "009 Compliance's FCA application assistance (not an FCA fee): £100 to get started…" |
| /do-motor-dealers-… FAQ | "No. The position depends on regulated activities, not simply being a car dealer." | Reverses the page answer | See T8 |
| /fca-licence-… FAQ | "The cost guide sets out the current FCA figures…" | Vague; no figure | See 4.2 |
| /who-needs-… opening | "Start with the firm's permissions." | No answer | See 4.13 |
| /when-is-ccr009-due opening | "CCR009 uses calendar based reporting periods, with a 40 business day submission window." | No date; "calendar based" is ambiguous | See 4.18 |
| /limited-permission-… opening | "That is a starting point, not a rule for every dealer." | A pronoun with no referent | See 4.3 |
| /why-fca-… opening | "None is an average approval time…" | "None" has no referent, and no number is given | See 4.6 |
| /how-to-apply-… step 5 | "…unless an exemption or temporary permission applies." | Implies a temporary route a dealer doesn't have | See 4.8 |

**009 vs FCA responsibilities.** These are kept apart consistently ("The FCA makes authorisation decisions"; "administrative assistance, not legal or regulatory advice"). The only blurring risk is the offer-block heading (T3).

---

## 8. Authority and originality

**What a dealer gains from 009 after reading the FCA page (today):**
- dealer-specific framing
- the van customer-type analysis
- the reconciliation and period traps
- one page per question

**What they don't gain yet:**
- the FCA's lists in a usable form (a tracker)
- dates
- worked figures

The FCA page is more complete than ours on documents (4.5) and on CCR007 answering rules (4.20).

**Where original work would add value (each to be labelled illustrative):**

| Asset | Why it's original | Who might reference it (prospective, not verified) |
|---|---|---|
| FCA application document tracker (Excel) | No motor-dealer-specific tracker surfaced in today's search (US-based tool; weak evidence). It turns the FCA's list into owners and status | Lenders' dealer-onboarding pages, and dealer associations' member resources, when pointing members at authorisation help |
| CCR009/CCR007 workbook, with the CCR007 Q6 fair-value worked example | CCR007 Q6 sets the FCA fee, and the fair-value rule is easy to get wrong. The FCA examples use golf clubs and bicycles, not dealers | Motor-trade press around the January–February reporting window; accountants serving dealers |
| Van customer legal-form check | Already original on the page | Commercial-vehicle trade titles |
| Illustrative 2026-return deadline table | Dated and practical; nobody else surfaced a dealer-specific version | Trade press "deadline reminder" pieces |

**Backlinks:** no link data is available, so none are claimed.

---

## 9. Measurement

**Baseline (observed):** the 28-day export to 10 Nov 2026 (§2). It predates the deployment, so pull a fresh post-deploy baseline on about 19 December 2026 (28 days after the deploy).

| Goal | Measure | How | Judge after |
|---|---|---|---|
| Qualified UK search traffic per guide | Clicks, impressions, CTR and position, filtered to country = United Kingdom; page + query | Search Console Performance export, monthly, saved to `docs/` with the date | 28 and 90 days per change; compare like-for-like 28-day windows. Don't count seasonal CCR spikes in Jan–Feb as a content effect |
| Openings and CTR | CTR on the 6 rewritten pages vs their own pre-change 28 days | Search Console page filter | 28 days after reindexing (check with URL Inspection) |
| Dealer enquiries | Enquiries with landing page and referrer category | **Prerequisite: implement enquiry source capture** (earlier audit action 3; still not done). Store `landing_page`, `referrer_host` category and `topic` on bookings and contact submissions, server-side and cookie-free | 30 days after launch |
| Resource usage | Downloads per file per week; referring guide | First-party server log of `GET /downloads/<file>` with the `Referer` path. Add a "Which guide or tool helped you?" optional field on the contact form | Weekly. "Used" = downloads, plus mentions in enquiries |
| Resource usefulness | Return requests for a newer version; enquiries citing the tracker | Booking topic field and the contact-form field | 90 days |
| AI citations | Mentioned / cited / URL, per prompt | Re-run the 18-prompt test set in the 21 Nov audit §5.4 monthly, in a UK location, and record results in a dated CSV. Record a citation only when it is seen | Monthly |
| Referrals | Linking domains | Search Console Links report export | Quarterly |

**Never forecast** traffic, rankings or citations from these changes.

---

## 10. Limitations

| Area | Limitation |
|---|---|
| Search data | One pre-deploy 28-day export; no page/query pairs; no Bing data; nothing after 10 Nov 2026 |
| Competitors / SERPs | The web search tool is US-based; UK rankings are unverified. The earlier competitor captures (21 Nov) were reused, not refetched |
| AI platforms | No access to ChatGPT, Perplexity, Copilot or AI Overviews; no citations observed |
| Rendering | Mobile and desktop checks on 5 guides plus the hub; the other 19 share the same template, so template findings (T1, T2) apply. The table count comes from all 24 pages' HTML |
| Regulatory | Claims marked "[verify]" were not checked today. Handbook pages were not re-fetched (they were checked on 21 Nov in the earlier audit) |
| Local hub | The uncommitted hub redesign was reviewed from source only, not rendered |

---

## 11. Reconciliation

| Inventory | Count | Reviewed in §4 |
|---|---|---|
| FCA authorisation guides | 11 | 4.1–4.11 (11) |
| CCR009/CCR007 guides | 9 | 4.12–4.20 (9) |
| Ongoing compliance guides | 4 | 4.21–4.24 (4) |
| **Guides total** | **24** | **24** |
| Hub | 1 | 4.25 |

All 24 live guides in the sitemap, repository and hub were fetched and read in full. That covers the introduction, sibling lines, every section, table, list, FAQ, source note, banner, offer block, disclaimer and booking panel, plus the JSON-LD (FAQ parity was checked programmatically: 24/24 match).

---

## If 009 Compliance had one working week to improve these guides

**Order of work: measurement first, then the template, then content.**

**Monday: the shared foundations (half a day each).**
1. **Mobile tables (T1):** `.guide-table` card layout below 600px, in the guide CSS. This fixes 32 tables on 21 guides in one change.
   - **Check:** at 390px, no table scrolls sideways.
2. **Enquiry source capture:** add `landing_page`, a referrer category and `topic` to bookings and contact submissions.
   - **Why Monday:** without this, nothing below can be judged on enquiries.
   - **Check:** a test booking from `/fca-application-documents-motor-dealers` stores that path.

**Tuesday: the application documents guide (4.5) and Resource #1.**
3. **Rebuild the guide:** new opening, a 21-row FCA list table, business-plan coverage list, an illustrative CMP excerpt, and links to the FCA's sample business plan and Financial Analysis Template.
4. **Build the tracker:** the Excel document tracker, plus download logging. Link it from `/how-to-apply-…` Step 4, `/fca-application-refused-…` "Before you apply again", and the offer page.
   - **Check:** the table matches the FCA motor-dealer list item for item (dated "FCA list checked [date]").

**Wednesday: the six openings and the FAQ reversals (§4.3, 4.6, 4.12, 4.13, 4.17, 4.18; T8).**
5. **Paste the rewrites.** Verify the two "[verify]" points (business-day definition; inactive-firm wording) first. Add the 131-day median with its checked date, and the dated CCR009/CCR007 deadline table.
   - **Check:** each opening answers its title question in its first sentence, and FAQ schema still matches.

**Thursday: Resource #2 (the CCR009/CCR007 workbook) and the CCR007 additions (4.20).**
6. **Build the workbook:** scope, plan, data dictionary (importing the FCA's data-elements file), CCR007 Q1–Q6 with the fair-value helper, exception log, submission record.
7. **Add the CCR007 rules:** the counting, VAT and Q6 rules on `/what-is-ccr007`, the REP008 row on `/ccr009-vs-ccr007`, and the £100 late fee on `/when-is-ccr009-due`.
   - **Why Thursday:** it ships before the 2026 reporting window opens in January.

**Friday: interruption and accuracy clean-up.**
8. **T3:** label 009's fee as "not an FCA fee"; hide the countdown and referral-animation text from the readable HTML; remove the mid-article banner on the cost guide.
9. **Cost guide:** point its fee notes at the right FCA pages, and add the first-year FCA cost table.
10. **Overview guide (T10):** add the six missing guide links, and generate them from `guide-navigation.js`.
11. **How-to-apply:** replace the "temporary permission" line.
12. **Then run** `npm test` and `node scripts/release-final-check.cjs`; deploy; IndexNow the changed URLs; request indexing for the documents, checklist, CCR007, deadline and limited-permission guides.

**How we'd know it worked (no forecasts; compare against the baseline):**
- **Day 28 (about 19 Dec), with the fresh UK Search Console export:**
  - impressions and CTR for the six rewritten openings vs their pre-change 28 days
  - position for "fca limited permission application" (pre-deploy 20.9) and "ccr009" (15.2)
- **From week 1, server log:** downloads of each resource per week and the guide that referred each one. Success = the tracker and workbook are downloaded from more than one guide, and at least some enquiries name them.
- **From day 30, enquiry records:** the share of enquiries whose landing page is a guide, and which guides.
- **Monthly AI test set:** whether answer engines quote the new openings correctly (e.g. the 26 Feb 2027 illustrative date with its caveat, or £560 attributed to the FCA and £100 to 009). Record only what is seen.
- **Late January to February 2027:** CCR guide impressions should rise seasonally anyway. Judge the workbook on downloads and enquiries, not on impressions alone.

Sources fetched today (FCA):
- [Motor dealers: permissions and applications](https://www.fca.org.uk/firms/authorisation/consumer-credit-brokers/motor-dealers)
- [Supporting material for credit applications](https://www.fca.org.uk/firms/authorisation/supporting-material-credit-mortgage-consumer-finance)
- [How to apply for authorisation](https://www.fca.org.uk/firms/authorisation/apply)
- [CCR009 return](https://www.fca.org.uk/firms/consumer-credit-reporting/ccr009)
- [Completing CCR007](https://www.fca.org.uk/firms/ccr007-consumer-credit-data)
- [Authorisation application fees](https://www.fca.org.uk/firms/authorisation/apply/fees)
- [FCA confirms motor finance redress scheme](https://www.fca.org.uk/news/statements/fca-confirms-motor-finance-redress-scheme)
- [Legal challenges to the motor finance scheme: update](https://www.fca.org.uk/news/statements/legal-challenges-motor-finance-compensation-scheme-update-firms-consumers)
- [Limited permission checklist (PDF)](https://www.fca.org.uk/static/fca/documents/limited-permission-checklist.pdf), found by search only, not opened
