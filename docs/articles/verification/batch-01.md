# Independent review of article batch 1

I reviewed the six rendered articles as a UK dealer making the decision in each supplied title. I opened their cited FCA texts and the FCA workbook on 25 November 2026, checked the linked service descriptions and compared the editorial copy with the approved commercial configuration. The pages were served from the local preview on port 4187. The counts below cover the six completed standalone pages. Batch and cumulative measurements are identical for this first release.

| ID | Words | Body links | Unique | Owned help | Other owned | External | FAQs | Read more | Primary mentions | Brand mentions | Source review |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---|
| A003 | 1,474 | 20 | 20 | 2 | 15 | 3 | 4 | 3 | FCA 15 | 1 | Pass. The applicant owns the evidence. Paid help is optional. |
| A009 | 1,585 | 17 | 17 | 3 | 12 | 2 | 4 | 3 | Compliance software 6 | 1 | Pass. The scenario demonstrates monitoring and acting on customer outcomes. |
| A063 | 1,542 | 17 | 17 | 3 | 12 | 2 | 4 | 3 | Finance broker 11 | 1 | Pass. Access and onboarding depend on the actual agreement. |
| A083 | 1,601 | 16 | 16 | 2 | 10 | 4 | 4 | 3 | Agreement / agreements 20 | 0 | Pass. Contract examples are conditional. Disclosure is linked to the FCA test. |
| A098 | 1,509 | 20 | 18 | 3 | 12 | 5 | 4 | 3 | CCR009 22 | 1 | Pass after correcting the opening and providing a sole-operator check. |
| A103 | 1,734 | 18 | 17 | 3 | 11 | 4 | 4 | 3 | CCR009 19 | 1 | Pass after naming the FCA fields and distinguishing events from individuals. |
| **Total** | **9,445** | **108** | **105** | **16** | **72** | **20** | **24** | **18** | | **5** | **6 reviewed** |

## Comparison with Content Rewards

| Measure | Batch and cumulative mean per standalone article | Content Rewards across 141 |
|---|---:|---:|
| Editorial words | 1,574.17 | 1,551 |
| Body link placements | 18.00 | 19.67 |
| Different destinations per article | 17.50 | 17.43 |
| Owned links, including practical help | 14.67 | 17.57 |
| Owned practical help | 2.67 | 2.51 help-centre links |
| Other owned | 12.00 | 15.06 main-site links |
| External | 3.33 | 2.11 |
| Related guides or articles | 11.17 | 9.43 |
| Read more | 3.00 | 3.00 |

Across the six articles the median was 1,563.5 words and 17.5 body links. The reference medians were 1,403 words and 18 links. The batch is 139 words above the approximate six-article target and 10 body placements below it. Direct claim-level FCA citations account for 20 external placements against a reference target of about 13. The smaller collection directs readers to 47 distinct destinations across the batch. Three repeated in-page placements account for the difference between 108 placements and the sum of 105 page-level unique destinations. The five in-copy brand mentions exclude bylines. The two reporting pages use CCR009 22 and 19 times, close to the reference title-matched acronym averages of approximately 18. The full buyer question appears once on every page. I found no passage where the primary term sounded forced. Raw reference counts reconcile to 2,774 occurrences from 2,123 main-site, 354 help-centre and 297 external links.

The actual hosts were 009compliance.com with 88 placements and www.fca.org.uk with 20. The 16 owned practical-help placements count once in the owned subtotal. The 67 related-guide or article links can overlap with practical help. Seventeen body placements lead to a service, contact or pricing page. The most-linked destination was the CCR009 reporting checklist (5), followed by the website compliance guide, after-approval guide, dealer agreement checklist, CCR009 information guide and FCA's CCR009 instructions (4 each). Six exact anchors tied at two occurrences apiece: “FCA’s application guidance”, “application documents guide”, “dealer agreement checklist”, “CCR009 reporting checklist”, “records needed for CCR009” and “common CCR009 reporting mistakes”. The other 96 anchor strings each appeared once.

## How to reproduce the counts

Open the local article on desktop. Combine the visible H1, opening, headings, paragraphs, lists, caption, table cells and FAQs in reading order. Count each visible anchor’s text within its containing block. Exclude the organisation byline, revision date, menus, contents, Read more, promotions and hidden content. Independent selection using visible DOM elements produced exactly the same text as the disjoint data-editorial regions on all six pages. Normalise whitespace to one space. The machine-readable evidence gives the word-token expression, variant counts including zeros, per-1,000 rates, all 108 editorial anchors, all 18 Read more anchors and the final response of each destination. The keyword families overlap, including FCA with FCA authorisation and software with compliance software. Sum each family separately. [Exact counts and evidence](batch-01-data.json) · [Pre-draft terms and purpose definitions](../keyword-plan.json)

Across the final six pages there were 462 global-header anchors, 138 footer anchors, 18 breadcrumb anchors, 43 contents jumps and six skip links, counting both responsive header menus in the HTML. The article body had zero template-promotion links. The three Read more links are measured separately for each page. The query and fragment are retained when comparing destinations. All 47 distinct body or Read more destinations returned direct HTTP 200. All linked fragments resolved.

From the repository root, run the following against a running local preview with Python, Playwright, Requests and a local Chromium installation. The optional third argument selects another batch’s term plan; `CHROME_PATH` can select a specific installed browser. The script writes rendered text, per-article keywords, link inventories and destination checks to the chosen output folder. [Measurement script](count_rendered.py)

```powershell
python -X utf8 docs/articles/verification/count_rendered.py http://127.0.0.1:4187 "$env:TEMP/009-recount"
```

## Source review

- **A003 and A009.** The FCA expects applicants to explain their business and its supporting material, and to deal directly with the FCA. Its firm authorisation guidance was updated 3 March 2026. The motor dealer activity and ownership guidance was updated 15 November 2023. Its supporting-material page was updated 4 June 2026. These are current pages for firms applying for authorisation or describing consumer credit business. The application offer and ongoing support were compared with the site's own service terms. [Application](https://www.fca.org.uk/firms/authorisation/apply) · [Motor dealers](https://www.fca.org.uk/firms/authorisation/consumer-credit-brokers/motor-dealers) · [Supporting material](https://www.fca.org.uk/firms/authorisation/supporting-material-credit-mortgage-consumer-finance)
- **A009 and A083.** The FCA portfolio letter of 3 March 2023 is dated implementation correspondence. Its monitoring and distribution guidance applies according to the influence a credit broker has on retail customer outcomes. It sets out commencement on 31 July 2023 for new and open products and 31 July 2024 for closed products. The articles use it for role and outcome checks. [Credit broker portfolio letter, pages 1–2](https://www.fca.org.uk/publication/correspondence/consumer-duty-letter-credit-brokers.pdf)
- **A063 and A083.** The current FCA motor finance commission page was updated 5 January 2026 after the Supreme Court decision. I checked its conditions for disclosure, the point at which information is given and the customer's right to ask about the amount against CONC 4.5.3R to 4.5.4R. The credit broking rules summary, updated 16 February 2023, addresses communications and broker/lender identity. Questions about eligibility, exclusivity, commission recovery or leaving a provider are contractual checks. The site’s motor finance service offers a discussion about broker support, with separate onboarding and lender assessment. No article reports a named partner's terms or a guaranteed outcome. [Commission communications](https://www.fca.org.uk/firms/information-firms-motor-finance-complaints/communicating-customers-commission) · [CONC 4](https://handbook.fca.org.uk/handbook/conc4) · [Credit broking rules](https://www.fca.org.uk/firms/credit-broking-rules)
- **A098 and A103.** The relevant ancillary credit firm return took effect on 7 May 2025. Its current FCA instructions show a substantive 1 October 2026 update and a 23 November 2026 system-only update. I checked permissions and activities, calendar reporting, the firm's scheduled task and the Principal User's separate view, edit and submission permissions. The RegData source was updated 19 November 2026. The linked workbook reflects SUP 16 Annex 38D as updated 27 June 2025. I opened the Credit Broking worksheet and checked the own-firm introductions at 114A–W, total individuals at 126AF–FF, the 126AA–FA revenue line and commission subtotal at 126AB–FB. The articles distinguish actual evidence and illustrative amounts from reporting definitions. No article quotes an FCA fee figure. [CCR009 instructions](https://www.fca.org.uk/firms/consumer-credit-reporting/ccr009) · [Official workbook](https://www.fca.org.uk/publication/consumer-credit-information/credit-agreement-ccr009-data-elements.xlsx) · [RegData](https://www.fca.org.uk/firms/regdata)

## Page, sitemap and visibility checks

Every article returned HTTP 200 with its own absolute production canonical, one H1, the exact byline, visible 25 November 2026 revision date and indexable HTML. Each new page had a unique title and description across the 47 sitemap URLs. Each article contained one Article with Organisation authorship, a BreadcrumbList and a FAQPage whose four questions and answers exactly matched the visible FAQ. All six openings gave the dealer the answer in the first screen. At 390 × 844 their first sentences ended between 512 and 571 pixels from the top. Each Read more section had three relevant, distinct, working next steps.

The local sitemap contained 47 unique canonical entries. It included the hub and the six published article-registry entries once each, with zero missing, unexpected, duplicate or draft article URLs. The hub linked to two articles in each service group. All 114 distinct unbuilt article paths from the tracker and one arbitrary article control returned 404 with noindex. The original source supplied in the conversation matched the tracker in every title, position, supplied number, category, subheading and planning tag. The reconciliation found 61 authorisation, 36 finance and 37 reporting rows.

I opened all 40 existing public content pages at 1440 × 1000 and 390 × 844. I also checked login, registration, forgotten-password, the email-verification notice route and a missing-page control. Across these 90 outside-section views, the complete DOM and expanded menus contained zero links into /articles. I hovered desktop Services and Guides and opened both the mobile menu and its Guides control. All seven article-section routes were also checked at both widths. There was zero horizontal document overflow on those 14 views. [Desktop article](article-desktop.png) · [Mobile article table](article-mobile-table.png) · [Mobile hub after correction](hub-mobile.png)

## Defects and recheck

| Initial finding | Correction independently checked |
|---|---|
| A098 made a second staff member a condition for in-house preparation. | The opening now makes traceable evidence and a check the deciding conditions. The body gives a sole operator a repeatable review and labels a second reader as optional. |
| A103 directed dealers to a multi-sheet workbook without identifying the field or distinguishing event and individual counts. | The new paragraph names 114A–W and 126AF–FF, separates the own-firm return from AR activity, and distinguishes two introductions from a second status on the same proposal. I checked both source rows. |
| A103 had a subject–verb mismatch around the common mistakes guide. | The corrected sentence reads “The guide to common CCR009 reporting mistakes covers the risk of relying on one incomplete source.” |
| A063 deferred its low-sales-volume FAQ answer. | The first sentence now identifies the provider's criteria and the dealership's capacity to maintain the account. |
| The first draft contained 84 body links. | The revised six contain 108. I read the added transitions, checked their destinations against their surrounding passages and verified all final links. |
| At 390px the first hub category H2 occupied a 28px box inside a 322px container, forcing seven lines. | The recheck measured the full 322px for the heading and three lines; the last shortcut now spans 320px. The desktop hub retained three equal shortcuts with no overflow. |
| All six article breadcrumb trails announced the service area as the current page. | Each now links the category to its hub heading and exposes the exact article title as the accessible current page. All six group fragments exist. All four schema nodes correspond to the final hierarchy on each article. |

Six independent findings were corrected and rechecked, together with the coordinator’s separate contextual-link improvement. No verification findings remain open.
