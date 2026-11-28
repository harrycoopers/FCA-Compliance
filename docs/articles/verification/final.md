# 009 Compliance local preview

On 25 November 2026 the independent verifier accepted 119 standalone articles and eight revised guides. Fourteen source questions share destinations. Altogether 133 of the 134 original dealer questions have verified answers. [Open the hub](http://127.0.0.1:4187/articles) · [All finished URLs and dealer decisions](../local-status.md) · [Tracker](../tracker.json)

| Service area | Source titles | Standalone | Answered on shared pages | Evidence holds |
|---|---:|---:|---:|---:|
| FCA authorisation | 61 | 53 | 8 | 0 |
| Motor finance | 36 | 33 | 2 | 1 |
| CCR009 | 37 | 33 | 4 | 0 |
| **Total** | **134** | **119** | **14** | **1** |

Eight of the 14 shared questions are answered on seven existing guides. The other six are answered within standalone articles. The eighth revised guide, G001, is the linked CCR009 overview. Its opening previously gave an unqualified six-monthly answer at exactly £5 million. The corrected page distinguishes the ordinary threshold, first reporting periods and the overlapping guidance at the boundary. [Revised overview](http://127.0.0.1:4187/what-is-ccr009) · [Original passage](coverage/supplementary-guide-initial.json)

## Evidence hold

A097 asks whether a particular independent dealer’s finance penetration is normal. A defensible comparison needs the financed retail units and all comparable retail sales for a dated sample of UK independent dealers, together with the sample construction and dealer size or stock mix. The FCA’s published used-car percentage covers all used sales. The public summary of the commercial channel study omits the independent-dealer result and its underlying counts. The reserved article returns 404 and is absent from the hub and sitemap. The other ten original evidence holds were individually resolved. [FCA research, pages 4 and 26](https://www.fca.org.uk/publication/consultation/cp25-27-technical-annex-2.pdf) · [Commercial report summary](https://apex-insight.com/development/product/uk-used-car-finance-market-insight-report/) · [Tracker and reassessments](../tracker.json)

## Editorial review

The verifier recorded source, rendered-content and desktop/mobile signatures for each accepted page. Examples of corrections include making the lender-form commission disclosure test explicit, correcting the data fields for payment and staff incentives, and distinguishing a scoped price for one CCR009 return from continuing support. The linked report includes the passage or link that was returned, the subsequent recheck, the source review and the independently measured words and placements on each finished page. [Independent review ledger](review-ledger.json) · [Findings, corrections and measurements](programme-metrics.md#independent-findings-and-rechecks)

The standalone articles contain 138,816 editorial words and 1,696 body-link placements. Of those placements, 109 lead to practical 009 resources, 989 to other 009 pages and 598 to external sources. The 357 additional “Read more” links are counted separately. The mean article has 1,166.52 words and 14.25 body links, compared with 1,551 and 19.67 in Content Rewards. A narrow permission decision often needs less space than a reporting reconciliation. External links average 5.03 per article against the reference’s 2.11 because readers need the applicable rule or provider terms beside the claim. Revised guides have a separate measurement cohort. [Per-page figures, batch and cumulative averages, destinations and anchors](programme-metrics.md)

The six original stable IDs and preview URLs are preserved. The separately named Markdown attachment was unavailable. The seven consecutive opening titles in the pasted copy were assigned numbers 1–7 and the later repeated printed numbers were retained. [Preserved title list](../titles.md) · [Source reconciliation and review coverage](final-coverage.json)

## Mobile performance

The earliest frozen hub snapshot had seven article links. The verifier replayed it alongside the final 119-link hub in five cold Chromium contexts per version, at 390 × 844 with fourfold CPU slowdown, 150 ms latency and 1.6 Mbps download. Both versions requested 15 resources, had zero cumulative layout shift and fit the viewport. The results are local laboratory measurements. [Paired runs, browser version and hardware](performance/programme-final.json)

| Median measurement | Seven articles | 119 articles | Change |
|---|---:|---:|---:|
| First contentful paint | 1,008 ms | 1,000 ms | −8 ms |
| Largest contentful paint | 1,116 ms | 1,196 ms | +80 ms |
| Main-thread blocking | 39 ms | 116 ms | +77 ms |
| Compressed HTML | 5,601 bytes | 16,884 bytes | +11,283 bytes |

All four saved guide performance suites completed, covering 120 retained before/after runs. Three suites repeated after the CCR009 overview changed. Final guide and asset signatures matched the performance inputs. Across the twelve page/suite comparisons, median largest contentful paint was 1,288–1,636 ms, 56–368 ms slower than the corresponding historical snapshots. All measured median layout shifts were zero. The checks recorded zero resource errors or horizontal overflow. [Final input comparison](performance/final-guide-input-check.json) · [Raw guide measurements](performance)

## Build, crawl and visibility

The local build produced 68 versioned assets. With `NODE_ENV` and `BASE_URL` cleared, all 102 tests passed, with zero skipped. Updating the CCR009 overview’s organisational authorship exposed an old test that used it as the example of an unassigned guide. The corrected test now covers unassigned, named and organisation-authored guides independently. All 27 release checks passed. [Build and test receipt](final-build-tests.json) · [Release results](final-release.json)

The built and served sitemaps agreed on all 160 absolute canonical URLs. Every article and the hub returned 200 with a self-referencing canonical, no indexing restriction, and one sitemap entry. There were no missing, duplicate, unexpected or draft URLs. The crawl followed 19,699 internal link placements and checked 1,175 distinct destinations including fragments. All passed. The one observed utility redirect takes a signed-out visitor from the email-verification notice to login. [Full local crawl](final-crawl.json)

The verifier checked 45 outside paths in desktop and mobile browsers, including expanded service and guide menus. All 90 viewport checks found zero links into the article section. The hub linked each article once in its original category, subheading and source order. [Expanded-menu and sitemap checks](coverage/programme-final.json) · [Hub order and layout](coverage/hub-final.json)

The reviewer returned 62 versions across 54 pages for correction during the programme. The final replay reopened all 127 pages on a separate isolated instance and again on the reader’s port 4187. Every source, rendered-content and two-viewport technical signature matched the accepted ledger on both instances. All 334 distinct body and “Read more” destinations across the articles and revised guides returned 200. The reader preview uses the regular isolated launcher after the development file watcher interrupted two earlier readbacks. Work stopped at local preview. [Independent verifier’s final report](programme-final.md) · [Reader-port replay](coverage/user-preview-final.json) · [Separate-instance replay](final-replay.json) · [Link receipts](coverage/final-body-targets.json)
