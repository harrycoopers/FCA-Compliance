# Resource opportunities: downloads and interactive tools for the guides

**Date:** 21 November 2026
**Companion to:** `GUIDE-AUDIT.md` (see §3 T11 for where the copy asks readers to build these themselves)

**Principles**
- **Rankings:** a download doesn't improve rankings by itself. Any benefit comes from the guide becoming more useful, and possibly from other sites referencing the resource. Neither is forecast here.
- **Keep the content in the HTML.** Every download needs an HTML version of its key content on the guide page, so crawlers, answer engines and people who don't download still get the substance. The file is the editable copy.
- **One file, many pages.** Each resource has one home guide. Other guides link to that home (or directly to the file), so there is one version to maintain.
- **Label the content.** Mark fictional examples as fictional. Date every FCA-derived list ("FCA list checked [date]") and link its FCA source. Keep 009 prices out of all resources.
- **Format:** `.xlsx` with no macros, tested in Excel, LibreOffice and Google Sheets. Use plain formulas only, no external links. Put the "administrative aid, not legal or regulatory advice; the FCA decides applications" line in the header of each sheet.
- **Measuring usage:** serve files from a logging route (`/downloads/<file>`) that records file, date and `Referer` path. No cookies, consistent with analytics being disabled. Add an optional "Which guide or tool helped you?" field to the contact form.

---

## Ranking

| Rank | Resource | Home page | Also linked from | Format | Why it ranks here |
|---|---|---|---|---|---|
| **1** | **FCA application document tracker** | /fca-application-documents-motor-dealers | /how-to-apply-…, /fca-application-refused-…, /why-fca-applications-get-delayed, /fca-authorisation-motor-dealers (offer page) | Excel + HTML table | **Need:** the guide asks for it ("Use a pack index with the document name, owner, version, evidence location and any unresolved question"). **Content gap:** the guide currently lists 6 vague categories against the FCA's 25 items. **Audience:** serves 009's core commercial audience |
| **2** | **CCR009/CCR007 reporting workbook** | /ccr009-reporting-checklist-motor-dealers | /how-to-prepare-…, /what-information-…, /what-is-ccr007, /when-is-ccr009-due, /who-needs-to-submit-ccr009 | Excel | **Need:** the checklist says "Copy these tasks into your own working record and add an owner, target date and status". Four other CCR guides describe sheets of it (scope record, data dictionary, exception log, stage tracker). **Timing:** the 2026 returns are due around 12 Feb (CCR007) and 26 Feb 2027 (CCR009), illustratively |
| **3** | **Permission route finder** | /limited-permission-fca-authorisation-motor-dealers | /do-motor-dealers-…, /credit-broking-…, /how-to-apply-… (Step 1) | Interactive HTML, with a static-table fallback | **Traffic:** highest-impression cluster (observed: 234 + 232 + 67 impressions on the three permission pages). **Source:** the FCA's own decision table is precise enough to encode. **No download needed:** the answer is the output |
| 4 | Post-approval compliance calendar | /after-fca-approval-motor-dealers | /fca-compliance-motor-dealers-guide (calendar section) | HTML table + an optional sheet inside Resource #2 | The overview describes it ("A suggested internal calendar records each obligation…"). Needs the "[verify]" items in GUIDE-AUDIT 4.21 resolved first |
| 5 | CCR007 Q6 fee-income worked example | /what-is-ccr007 | /fca-authorisation-cost-car-dealers | HTML table (a sheet in Resource #2 does the arithmetic) | Q6 sets the dealer's FCA fee. The FCA's examples use golf clubs and bicycles. **No separate download** |
| 6 | Consumer Duty annual outcomes review outline | /consumer-duty-motor-dealers | /after-fca-approval-… | HTML with print stylesheet | Gives the PRIN 2A.8 annual review a shape. **No download needed**; prints from the page |
| 7 | Website finance-wording check (annotated example) | /website-compliance-motor-dealers | /how-to-offer-car-finance-dealers | HTML with print stylesheet | Dealers need to see a pattern; one printable page |
| 8 | Van customer legal-form check card | /van-commercial-vehicle-dealers-fca-permissions | – | HTML table (already exists) + print | The table is already the resource. **No download needed** |
| – | FCA refusal timeline | /fca-application-refused-… | – | Accessible HTML ordered list | **No download needed** |
| – | First-year FCA cost table | /fca-authorisation-cost-car-dealers | – | HTML table | **No download needed.** A spreadsheet adds nothing to four rows |
| – | CCR009 deadline table | /when-is-ccr009-due | – | HTML table | **No download needed.** An `.ics` file is optional and low value |

**Shared maintenance.** Resources #2, #4 and #5 share one workbook, and its 7 sheets replace 5 "make your own record" instructions across the CCR guides. Resource #1 serves 5 pages. That leaves **two files** to maintain.

---

## Brief 1: FCA application document tracker (launch first)

**File:** `public/downloads/fca-application-document-tracker.xlsx`
**Page:** `/fca-application-documents-motor-dealers`. Place it in "Check the pack before submission" and in a compact callout directly under the rebuilt main table.

**Button wording:** "Download the FCA application document tracker (Excel, free)"
**Sub-line:** "Pre-filled with the FCA's list for motor dealers. Add an owner, status and evidence location for each item. Works in Excel, Google Sheets and LibreOffice."

**What stays visible in the HTML.** The full FCA list stays on the page as the rebuilt main table. Columns: Item · Connect form or upload · What the FCA expects · Applies to every motor dealer? The tracker adds only the working columns. If a reader never downloads, nothing regulatory is lost.

**Sheet 1: "Read me"**
- **Purpose:** "an administrative aid to organise your pack; it isn't an FCA form; the FCA decides applications; 009 Compliance Ltd provides administrative assistance, not legal or regulatory advice."
- **Sources:** "FCA list checked [date]", with the URLs of the FCA supporting-material page and the FCA motor dealers page.
- **How to use it:** 5 lines.

**Sheet 2: "Pack tracker"** (main sheet, frozen header, table formatted, data validation on the dropdowns)

| Column | Type | Pre-filled? |
|---|---|---|
| Ref | text (F01…, U01…, O01…) | Yes |
| Item | text | Yes |
| Where it goes | dropdown: Connect form / Upload / Keep ready | Yes |
| FCA source | URL | Yes |
| Applies to us? | dropdown: Yes / No / Check | "Check" for conditional items, "Yes" for the rest |
| Why / condition | text | Yes, for conditional items (e.g. "only if a controller is a company") |
| Owner | text | No |
| Due date | date | No |
| Status | dropdown: Not started / Drafting / With reviewer / Final / Not applicable | "Not started" |
| Version / date | text | No |
| Evidence location | text (folder or file path) | No |
| Outstanding action | text | No |
| Ready for review? | formula: `=IF(AND(I2="Final",L2=""),"Yes","No")` | Formula |

Pre-filled rows, from the FCA supporting-material page (motor dealer), checked 21 Nov 2026. Re-check on build day.
- **Connect forms (F01–F10):**
  - consumer credit authorisation form
  - Form A
  - core details
  - individual forms (one per senior management function holder)
  - IT self-assessment questionnaire
  - corporate controller forms
  - trust controller forms
  - disclosure of significant events appendix
  - sole traders appendix
  - owners and influencers appendix
- **Uploads (U01–U11):**
  - regulatory business plan
  - financial forecasts
  - Consumer Duty requirements
  - consumers in vulnerable circumstances policy
  - complaints policy
  - compliance monitoring plan
  - financial promotions policy
  - financial crime policy
  - outsourcing policy
  - senior managers' CVs and DBS checks
  - appointed representative onboarding and monitoring procedures (if you'll have ARs)
- **Own finance only (O01–O04):**
  - conduct risk framework
  - technology, cyber and resilience policy
  - credit risk, affordability, arrears and forbearance policies and procedures
  - credit and hire agreements
- **Also (X01):** criminal background check for individual controllers, no earlier than 6 months before applying (FCA "How to apply").

**Sheet 3: "Business plan coverage"**
- **Columns:** FCA expectation · Where in our plan (section/page) · Status · Notes.
- **Rows:** the FCA motor-dealer RBP bullets, verbatim with a link:
  1. end-to-end customer journey
  2. risks and controls
  3. consistently good outcomes
  4. Consumer Duty
  5. lenders/brokers and agreement types
  6. credit products not unsuitable
  7. fees and commission
  8. unregulated activities
- **Plus 3 supporting-material bullets:**
  1. promotions show you're a broker, not a lender
  2. communications show the customer is dealing with the dealer, not the lender
  3. refunds where you charge fees
- **Plus the 7 Consumer Duty items** the FCA lists: target market analysis; product and service governance framework; fair value assessment framework; customer understanding testing framework; customer support monitoring and MI; outcome monitoring framework; root cause process.

**Sheet 4: "Consistency check"**
- **Fact to match:** legal name, trading names, FRN (n/a before authorisation), directors, controllers and %, activities and permissions, lenders/brokers, commission basis, forecast revenue.
- **One column per document:** Application form · Business plan · Forecasts · Website · Policies.
- **Match?** A formula flags any row where the non-empty cells differ.
- **Why this sheet:** it turns the guide's advice "Reconcile names, ownership percentages, activities, partners and financial assumptions across documents" into a tool. It also targets the FCA's own observation that inconsistencies cause questions (delays guide).

**Sheet 5: "FCA questions log"** (used after submitting)
- **Columns:** Date received · Question (verbatim) · Response due · Owner · Evidence · Answer consistent with earlier material? (Y/N) · Date sent · Notes.
- **Why this sheet:** it implements the delays guide's "list each question, identify the supporting evidence and check … consistent with earlier material".

**What not to include:** any 009 price; any "approval likelihood" score; any pre-written policy text.

**Also link it from:**
- /how-to-apply-… after Step 4 ("Track every form and upload: download the document tracker")
- /fca-application-refused-… under "Before you apply again" ("Rebuild your pack with the document tracker")
- /why-fca-applications-get-delayed under "Respond clearly to FCA questions" ("Log FCA questions in the tracker's questions sheet")
- the offer page, in the "what you'll need" area

**How we'd judge use:**
- **Downloads:** downloads per week by referring page (server log).
- **Enquiries:** the share of authorisation enquiries whose landing page is the documents guide, or which mention the tracker in the optional contact field.
- **References:** inbound links found in the Search Console Links report (quarterly).
- **Success:** steady weekly downloads from at least two referring guides, and at least some enquiries mentioning it within 90 days. No target is set without a baseline.

**Maintenance:** re-check the FCA list each quarter, or whenever the FCA page's "Last updated" date changes (it was 04/06/2026 at audit). Bump the "checked" date in the HTML table and the file together, and keep the file name stable.

**Why launch this one first:**
1. **It fixes a factual weakness.** The documents guide is currently less complete than the FCA page it cites. Building the tracker forces the HTML table to be corrected.
2. **It serves the highest-value audience.** Dealers preparing an application are 009's main service market (the offer page had the most impressions, 259).
3. **The content is already verified.** It comes entirely from current FCA lists checked today, so there's no regulatory interpretation risk.
4. **Five pages benefit.**
5. **It's quick.** It can be built in about a day.

The CCR workbook is a close second and has a hard seasonal deadline: launch it by early January 2027.

---

## Brief 2: CCR009/CCR007 reporting workbook

**File:** `public/downloads/ccr009-ccr007-reporting-workbook.xlsx`
**Page:** `/ccr009-reporting-checklist-motor-dealers`. Place it directly under the "Final readiness checklist" table, replacing "Copy these tasks into your own working record…" with the download plus that sentence.

**Button wording:** "Download the CCR009 and CCR007 reporting workbook (Excel, free)"
**Sub-line:** "Task tracker, data dictionary, CCR007 income check and submission record in one file."

**What stays visible in the HTML.** The checklist table, expanded to include 3 CCR007 rows; the stage table on /how-to-prepare-…; the data-dictionary columns on /what-information-…; the Q6 worked example on /what-is-ccr007.

**Sheets**

1. **Read me:**
   - **Purpose and disclaimer:** "administrative aid; not the FCA form; your My FCA schedule sets your deadlines; 009 Compliance Ltd provides administrative assistance, not legal or regulatory advice".
   - **Sources:** FCA CCR009 page, FCA CCR007 page, SUP 16.12, all "checked [date]".
2. **Scope** (from /who-needs-…, "Keep a short scope record"): Legal entity · FRN · Permissions (from the Register) · Principal/AR relationships · Returns shown in My FCA · Reporting period · Due date (from My FCA) · Checked on · Checked by · Unresolved issue · Owner · Next action.
3. **Plan and tasks:**
   - **Columns:** Stage · Task · Return (CCR009 / CCR007 / Both) · Owner · Due date · Status (dropdown) · Evidence location · Outstanding action · Done date.
   - **About 22 pre-filled tasks, by stage:**
     - **Plan:** confirm entity and FRN; confirm returns and periods in My FCA; record due dates; check whether REP008 applies.
     - **Access:** confirm the RegData Principal User; grant view/edit/submit access; arrange absence cover.
     - **Gather:** download the FCA CCR009 data-elements file and the credit broking data-flow diagram; list the applicable questions; request commission statements from each lender/broker; export the introductions log; export the complaints log; get staff numbers for the date asked.
     - **Reconcile:** match the period to the calendar year (not the accounts year); remove duplicate introductions; separate the vehicle sale, credit amount and commission; count declined referrals as CCR007 transactions; calculate CCR007 Q6 (fair value or proxy); apply zeros in CCR007 1A/3A only where allowed.
     - **Review:** resolve the exception log; second check where proportionate.
     - **Submit and close:** submit CCR007; submit CCR009; check the final status and save the confirmations; note lessons for next year.
   - **Example:** "Count declined referrals as CCR007 transactions" carries its FCA CCR007 page reference in a "Source" column.
4. **Data dictionary** (from /what-information-…):
   - **Columns:** Field reference · Exact question (paste from the FCA data-elements file) · Applies to us? · Period or snapshot date · Source record · Calculation · Value · Preparer · Reviewer · Unresolved issue.
   - **Pre-fill only the column headers and one fictional example row.** Instruct users to paste the FCA's official data-elements rows. **Don't retype FCA field wording.** That avoids version drift; the FCA file "reflects SUP 16 Annex 38D as updated on 27 June 2025".
5. **CCR007 income (Q1/Q6)** (from /what-is-ccr007):
   - **Inputs:** commission received (gross, excluding VAT for Q6) · number of introductions in the period · number of introductions that earned commission · value of credit brokered where no commission was received.
   - **Outputs:**
     - Q1 = commission received
     - Q6 fair value = (commission received ÷ paid introductions) × all introductions, where some introductions earned nothing
     - Q6 proxy = 5% × credit brokered, where no commission was earned at all
   - **Show the FCA's rule text and links beside each output.** Cell note: "Check FEES 4 Annex 11B before submitting; this sheet illustrates the FCA's published examples."
   - **Before release:** test against the FCA's own examples (10 introductions, 5 paid, £50 → £100; £100,000 brokered with no commission → £5,000).
6. **Exception log** (from /common-ccr009-reporting-mistakes): Issue · Return/field · Evidence · Owner · Decision · Date resolved.
7. **Submission record** (from the checklist): Return · Period · Submitted by · Date/time · Confirmation reference/screenshot location · Version of the working file · Notes.
8. **Calendar** (Resource #4, once its "[verify]" items are resolved): Month · Obligation · Why it applies · Source · Owner · Evidence.

**How we'd judge use:**
- **Downloads:** weekly downloads, expecting a rise from January to February (seasonal), and the referring guides.
- **Enquiries:** CCR009 enquiries mentioning the workbook.
- **Trade-press references:** recorded only if seen.

**Maintenance:**
- **Each December:** re-check the FCA CCR009 and CCR007 pages, update the "checked" dates and the illustrative period labels.
- **When the FCA's data-elements version changes:** add a "check the current data-elements file" note.

---

## Brief 3: Permission route finder (interactive HTML)

**Page:** `/limited-permission-fca-authorisation-motor-dealers`. Place it immediately after the opening, before section 1, as a compact panel titled "Find your likely permission route".

**Also embed or link:**
- **Compact link from:** /do-motor-dealers-… (after the activity table) and /how-to-apply-… Step 1 ("Not sure which permission? Use the route finder").
- **Optionally from:** /credit-broking-….

**Format:** a short form of radio questions. With JavaScript, the result appears in place. Without JavaScript, the existing FCA scenario table (corrected to 7 rows, GUIDE-AUDIT F07) is the fallback and is always present in the HTML. No download is needed. A "Print my answers" button uses print CSS to produce the one-page activity map the guide already recommends.

**Questions** (all from the FCA motor dealers page, checked 21 Nov 2026):
1. Do you own the vehicles you sell? (Yes / No / Some of them)
2. Will you introduce customers to finance only for buying or leasing the vehicles you sell? (Yes / No)
3. If you don't own the stock: will the lenders you introduce to only ever provide hire purchase and/or consumer hire? (Yes / No / Not sure)
4. Will you take part-exchanges with outstanding finance and help settle it? (Yes / No)
5. Will you lease or hire out vehicles you own for more than 3 months? (Yes / No)
6. Will you provide finance yourself (customers repay you)? If yes: is it always interest- and charge-free and never HP or conditional sale? (Yes / No)
7. Are your finance introductions only because of a vehicle sourcing service, with most revenue from sourcing? (Yes / No / Not applicable)

**Outputs:** each output quotes the FCA wording "It's likely that you'll need…" and links the FCA page.
- **Own stock, finance only for those vehicles:** Limited Permission Secondary Credit Broking.
  - **Plus, for part-exchange settlement:** Limited Permission Debt Adjusting and Debt Counselling, limited to relevant credit activities.
  - **Plus, for hire over 3 months:** Limited Permission Consumer Hire (unless full permission for another activity).
- **Finance for other purposes:** Full Permission.
- **Non-owned stock:** apply the FCA's four rows (limited credit broking restricted to HP/consumer hire, or full permission with or without debt adjusting/counselling).
- **Sourcing:** three-criteria test → limited secondary credit broking (plus debt adjusting/counselling if relevant), else full permission.
- **Own finance:** limited only if interest- and charge-free and never HP/conditional sale; otherwise lending permissions (full).
- **Any "Not sure" answer:** "We can't suggest a route without this. Check with the FCA or a qualified adviser."

**Result footer (always shown):** "This reflects the FCA's published guidance for motor dealers ([link], checked [date]). It's a starting point, not a permission assessment. The FCA decides applications. 009 Compliance Ltd provides administrative assistance, not legal or regulatory advice." Then the next step: "Apply for limited permission →" (/how-to-apply-…) or "Compare limited and full permission →" (the same page, section 1).

**Accessibility:**
- `<fieldset>`/`<legend>` for each question
- results in an `aria-live="polite"` region
- usable by keyboard
- no essential information shown only by colour
- works at 390px without horizontal scroll

**Build notes:**
- Encode the FCA table as a JSON rule set in one file (e.g. `config/permission-routes.json`) with a `checked` date and a `source` URL, so the static fallback table and the tool render from the same data.
- Add a test asserting that every rule maps to an FCA row and that the fallback table matches.

**How we'd judge use:**
- **Server-side:** no cookies. Log a single GET to `/api/route-finder-used?route=<id>` on result display, or count "Print my answers".
- **Search Console:** CTR on /limited-permission-… (pre-deploy 67 impressions, position 8.0, 0 clicks) and on the exam-style permission queries.
- **Enquiries:** enquiries landing on the page.
- **Read with care:** don't interpret any movement as caused by the tool alone.

---

## Resources considered and rejected

| Idea | Why not |
|---|---|
| A downloadable "FCA business plan template" with pre-written text | **Risk:** the FCA says the RBP "can't be generic – it must be tailored", and pre-written text encourages exactly the "generic policies" problem the delays guide warns about. **Instead:** link the FCA's own sample business plan and use the coverage sheet in Brief 1 |
| Policy templates (complaints, vulnerable customers, financial crime) | Drifts into service delivery and regulatory drafting; maintenance and liability exposure. Keep these inside paid assistance |
| A cost calculator | The FCA costs are four rows. An HTML table on the cost guide is clearer (GUIDE-AUDIT 4.7) |
| PDF versions of every guide | Duplicate content to maintain, and no evidence dealers want it. Print CSS covers printing |
| A gated download (email required) | Adds friction and data handling, and conflicts with the site's no-tracking posture. Keep all resources open |
