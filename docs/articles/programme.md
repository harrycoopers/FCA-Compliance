# 009 Compliance article programme

## FCA authorisation dealer questions, 28 November 2026

The [28 additional tracker rows](tracker.json) use the IDs C01–C10, A01–A15 and R01–R03. We compared the proposed decisions with the titles, headings, full articles and FAQs in the existing 119 standalone articles and 24 guides, including the 53 FCA authorisation articles. The overlap search terms, nearest existing URLs and differences in the decision appear on each row. Twenty-one standalone articles and four expanded sections answer 25 questions. Seven more articles link dealers to the relevant new answers. The existing informational authorisation guide and the commercial FCA service retain their separate routes and wording.

The three research rows identify the cohort definition, dates, counts and missing records needed for each study. No authorised anonymised case dataset or aggregate counts were available in the repository or connected Drive. These rows have no public routes. The 21 new articles carry a publication date and modification date of 28 November 2026 for the planned release. The [independent date check](verification/authorisation-2026-11-28/release-stamp/independent-date-review.json) records the visible labels, Article schema and both sitemap versions for each URL.

The [independent review](verification/authorisation-2026-11-28/final-independent-report.json) covers 32 final routes, source checks, previous readings and post-correction checks. The [measurement summary](verification/authorisation-2026-11-28/programme-totals.json) gives the before and after cohorts. The [per-page results](verification/authorisation-2026-11-28/page-measurements.csv) and [destination inventory](verification/authorisation-2026-11-28/destination-measurements.csv) report editorial placements separately from distinct referring articles. Final checks on the local preview passed the build with 69 versioned assets, all 103 tests and all 27 release checks. The sitemap grew from 161 to 182 canonical URLs.

The [historical coverage comparison](verification/authorisation-2026-11-28/coverage-comparison.json) reproduces a separate existing audit failure. At the starting commit, the source bytes for 119 older articles differed from the versions in their signed reviews. Nine of those pages received fresh independent review during this programme. The other 110 remain outside its reviewed scope.

The [local reading list](local-status.md) links to every finished page and gives the decision each helps a dealer make. The [independent review ledger](verification/review-ledger.json) records the versions read, regulatory sources, findings and corrections. The [rendered measurements and rechecks](verification/programme-metrics.md) compare all 20 groups and list the most-used destinations and anchor texts.

The [final editorial pass](verification/editorial-pass/report.md) follows the original programme sign-off. It compares the [frozen original measurements](verification/programme-metrics-before-editorial-pass.md) with the articles after complete-collection linking and dealer-usefulness review. The original verification receipts and version history remain available.

## Full programme in local preview

The verifier accepted 119 standalone articles and confirmed the answers to all 14 questions assigned to shared destinations. These cover 133 of the 134 original titles. Ten of the original eleven evidence holds were resolved. A097 remains open because the available research does not establish the distribution of finance penetration across comparable UK independent dealerships.

Eight shared questions are answered in seven revised guides and six in other articles. The programme also corrected the existing CCR009 overview (G001) after its opening gave a conflicting answer at exactly £5 million. Its own independent review brings the total to 127 reviewed pages and adds no source title. All six original article IDs and routes were retained.

After the initial six, each group took forward eligible decisions within the full-programme brief. Decisions, actual evidence and version history are recorded per page. The chosen scope of a later group does not imply a ranking or search volume. [Local hub](http://127.0.0.1:4187/articles) · [Final checks](verification/final.md) · [Tracker](tracker.json).

## Source and row identity

[titles.md](titles.md) preserves the complete list visible in the commissioning message. The separately named attachment was unavailable when the list was imported. The opening seven rows appeared without numeric prefixes in the pasted copy. Their ordered-list numbers have been restored as 1 through 7, with the reconstruction recorded on those tracker rows. Rows A008 and A009 retain their separately supplied numbers 6 and 7. The original attachment could not independently confirm the opening sequence. Every subsequent visible number has been transcribed. The three category headings, each subheading, spelling and row order are preserved. Bracketed planning tags live in their own tracker field.

The authoritative production map is [tracker.json](tracker.json). Stable IDs run from A001 to A134 in source order. Keep those IDs when numbers repeat or several rows share a destination. The 61 FCA authorisation, 36 motor finance and 37 CCR009 rows sum to 134. A title containing a regulatory assertion records a proposed topic. Confirm that assertion against the current rule before drafting.

## Historical batch 1 checkpoint

Six standalone articles are complete and independently reviewed. Of the other 128 input rows, 103 are planned standalone pieces, 14 map into shared destinations and 11 are held for evidence. Eight merged rows target existing guides and six target article destinations. No existing guide was revised in batch 1. Merged rows A067, A100 and A123 record the relevant coverage in this batch. The remaining 11 merged rows retain future editorial work.

[Open the local hub](http://127.0.0.1:4187/articles), the [independent per-article results](verification/batch-01.md), the [full placement and keyword counts](verification/batch-01-data.json) or the [source review](batch-1-sources.md). The build, 102 tests and 27 release checks passed. The preview uses the repository's isolated development launcher. For a later local session, use PowerShell from the repository root:

```powershell
$env:DEV_PORT = '4187'
$env:DEV_DB_PATH = '.local/articles/preview.sqlite'
node scripts/dev-server.cjs
```

## Reading the tracker

- Each row records the source title, category and subgroup, intended reader, question, decision, nearest existing or proposed page, destination, action, batch, evidence, status, reason for selection and any evidence hold.
- A standalone proposal has a reserved URL. Only articles that have passed production checks belong in the published registry. A hold has no assigned batch. Record the missing evidence in `hold_reason` before deferring a topic.
- A merged row retains its own ID and points to the guide or article that should carry its scenario. An action to improve an existing guide stays in the future work queue until that guide is edited and reviewed. A reference to a batch-one destination alone does not establish that the merged scenario is complete.
- Later batch numbers give a provisional sequence. Before starting a batch, check agency guidance, retrieve current evidence, look for overlap with newly completed pieces and update its scope. New standalone pages must remain reachable from the article hub without adding links to the collection anywhere outside it.

## First selection

| ID | Dealer decision | Evidence for selection |
|---|---|---|
| A003 | Prepare the FCA application in-house or pay for clerical help | An existing cost guide answers the budget question. This comparison addresses who can do the work. The application-related search query is adjacent evidence. |
| A009 | Buy software or pay someone to help run the process | The Search Console export records the exact query “fca compliance software for dealers”. It had six impressions and zero clicks in the measured period. |
| A063 | Use a broker panel, direct lender relationships or a mix | Editorial judgement. An independent forecourt can compare eligibility, operating effort and coverage using its own proposed agreements. |
| A083 | Review a broker or lender contract before signing | Editorial judgement. The dealer can identify responsibilities and ask the counterparty to confirm terms in writing without relying on an industry-wide claim. |
| A098 | Prepare CCR009 in-house or engage an accountant or specialist | The existing service and reporting guides explain the return. This decision allocates preparation, field interpretation and sign-off. The CCR009 query is adjacent evidence. |
| A103 | Reconstruct missing CCR009 records | Editorial judgement supported by the site's reporting resources. A dealer with missing records needs a reconciliation method and a way to document unresolved gaps. |

The [Search Console export assessment](../guide-improvements-2026-11/search-console-assessment.json) covers 14 October to 10 November 2026. It contains “fca limited permission application” with seven impressions and “ccr009” with 38. These figures describe those queries during that period. The tracker labels the specific dealer decisions as editorial judgement except where a matching query is explicitly identified.

The subsequent local export `009compliance.com-Performance-on-Search-2026-11-25.zip` uses the Search Console Web performance report's “Last 12 months” filter. Its daily observations span 26 December 2025 to 23 November 2026, with 134 reported query rows and 28 page rows. “ccr009” had 396 impressions and 14 clicks, “ccr009 help” had two impressions and zero clicks, “ccr007” had 19 impressions and zero clicks, and “fca compliance software for dealers” had nine impressions and zero clicks. The question about how many approved persons a limited-permission motor dealer needs when it lacks direct general-insurance authorisation had 29 impressions and zero clicks. Those figures give editorial context for the reporting, software and SMF29 pages. Treat impressions as appearances on this property's search results during the stated period. The export contains no market search-volume estimates or URL Inspection results.

## Evidence holds at the end of batch 1

The table below records the original eleven holds. During the full programme ten were reopened using published primary sources, including dealer onboarding rules, low-volume lender criteria, dealer software options, payout processes and the FCA's explanation of how it uses regulatory data. The dated reassessment and direct sources are in each affected tracker row under `evidence_reassessment`.

| ID | Required evidence before assigning a batch |
|---|---|
| A002 | Dated comparable application-support tariffs or written quotes, including scope and VAT treatment. |
| A069 | Attributable current dealer onboarding requirements from lenders or brokers. |
| A071 | Written volume criteria for low-volume dealers or attributable partner responses. |
| A073 | A suitable lender's current eligibility and document requirements for applicants with limited UK credit history. |
| A074 | Written dealer availability, product structure and Sharia oversight for a specific provider. |
| A075 | Written lender terms for funding negative equity, including product limits. |
| A079 | Actual vendor pricing, lender funding conditions and data terms for quoting software. |
| A082 | Current payout conditions, cut-offs and exceptions from the counterparty concerned. |
| A096 | An attributable current dealer audit brief or checklist. |
| A097 | A representative UK dataset with a defined denominator, measurement period and method. |
| A130 | Primary evidence of any FCA matching method the article proposes to describe. |

Apply the [editorial rules](editorial-rules.md), preserve the [keyword plans](keyword-plan.json) and keep the batch measurements with the independent verification record.

## Resuming independent review

Open the local reading list and use the stable ID to find the latest version in the ledger. Each accepted standalone row links to its keyword and source plan and its rendered evidence. Mapped questions retain their own answer decision and refer to the reviewed host version. A revision that changes a link also goes back to the verifier. The original implementation and the independent reviewer have separate roles.

From the repository root, `python -B docs/articles/verification/reconcile_tracker.py --update` refreshes the reading list and tracker against the latest signed source versions. During a new writing session, `--watch` refreshes both after registry and ledger changes. `python -B docs/articles/verification/programme_metrics.py` regenerates the comparison tables. `python -B docs/articles/verification/audit_coverage.py --final` validates the source list, status reconciliation and individual evidence files. The verifier's `replay_ledger.py` opens the local pages again and checks their actual rendered and technical signatures. Its output belongs beside the [whole-site visibility checkpoints](verification/coverage).
