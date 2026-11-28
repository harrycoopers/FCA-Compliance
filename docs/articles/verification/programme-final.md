# Independent verification of the full article programme

On 25 November 2026 the independent verification agent accepted 119 standalone articles and eight revised guides. Fourteen mapped source questions have a version-bound decision on their shared destination. Together these pages answer 133 of the 134 original questions. A097 remains held because no published, attributable distribution for comparable UK independent dealers was available. The additional overview G001 is outside the 134 rows. [Review history and evidence hold](review-ledger.json) · [Decisions and local links](../local-status.md)

## Rendered evidence

| Check | Result |
|---|---|
| Individual page review | Read the rendered opening, all text, visible data tables, examples and expanded FAQs for each destination. Checked original source wording, applicability and date, commercial scope, body and Read more targets, byline, visible date, search metadata, canonical and structured data. |
| Corrections | The ledger contains 62 returned versions across 54 destinations, followed by accepted rechecks. Earlier first-batch template findings and G001’s original threshold passage also have separate evidence. |
| Full frozen replay | All 127 page-source, rendered-editorial and technical signatures matched their accepted evidence. All 14 mapped decisions matched the final destination signatures. Every published programme page appears in the ledger. |
| User-facing preview | All 127 paths on port 4187 matched the independent replay and returned HTTP 200. Checked desktop and phone at 1,440 and 390 CSS pixels. |
| Editorial links | The 119 standalones contain 1,696 body placements to 311 distinct destinations, with 357 separate Read more links. Across all 127 reviewed pages, the union of body and Read more links had 334 target URLs. All returned HTTP 200. The Ford commercial brochure timed out in one client, then returned a verified PDF in the browser client. |
| Sitemap and visibility | The 160-entry sitemap contains one hub and 119 article URLs exactly once. The one reserved, unpublished route returned 404 with noindex. On 45 public, account-entry and error paths, desktop and mobile checks found no links into the article section, including after opening the menus. |
| Hub order and mobile layout | The hub lists 53 FCA, 33 motor finance and 33 CCR009 articles in source order under all 16 original subheadings. No hidden titles, collapsed or clipped cards, duplicate identifiers or page-width overflow were detected on either viewport. |

[Final version replay](final-replay.json) · [User-facing port checks](coverage/user-preview-final.json) · [Editorial target responses](coverage/final-body-targets.json) · [Sitemap and expanded menus](coverage/programme-final.json) · [Source order and layout](coverage/hub-final.json) · [Per-page counts and corrections](programme-metrics.md)

The earliest groups were added concurrently with the verification setup. Their first shared whole-site checkpoint observed 34 published articles. Later checkpoints retain the number of articles actually present when the crawl ran. The timestamped records can be checked against their registry lists. [First shared checkpoint](coverage/checkpoint-05.json) · [Last intermediate checkpoint](coverage/checkpoint-19.json)

## Mobile hub comparison

The first available saved local hub had seven article links. The final comparison used five cold measurements of each variant on the same machine, served from frozen HTML and local assets. The run alternated variants at 390 × 844 with 4× CPU slowdown, 150 ms latency and a 1.6 Mbps download. These are local laboratory observations.

| Median | 7 articles | 119 articles |
|---|---:|---:|
| First contentful paint | 1,008 ms | 1,000 ms |
| Largest contentful paint | 1,116 ms | 1,196 ms |
| Long-task blocking | 39 ms | 116 ms |
| Layout shift | 0 | 0 |
| Requests | 15 | 15 |
| Compressed HTML | 5,601 bytes | 16,884 bytes |
| Total encoded bytes | 180,622 | 191,981 |
| DOM elements | 345 | 953 |

The larger hub added 11,283 compressed HTML bytes, 80 ms to median largest contentful paint and 77 ms of median long-task blocking. All ten runs completed without a resource error, page error or horizontal overflow. Separate checkpoints captured 13 and 40 article links and the 80-link hub before and after adding source subheadings. [Final paired runs](performance/programme-final.json) · [13 articles](performance/hub-013.json) · [40 articles](performance/checkpoint-mid.json) · [80 articles before subheadings](performance/checkpoint-before-subgroups.json) · [80 articles with subheadings](performance/checkpoint-with-subgroups.json)

## Reproducing the review

From the repository root, with the local preview running, these commands reopen the accepted pages and compare their exact signatures. The technical digest covers metadata, structured data, editorial hierarchy and link destinations, including the shared menus. The separate editorial digest covers visible body copy, FAQ answers and counts. A changed digest requires an independent review of the affected version. The retained original term plans and dated variant correction explain earlier measurement-only entries. [Correction method and affected versions](keyword-correction-01.json)

```powershell
python -X utf8 -B docs/articles/verification/replay_ledger.py --base http://127.0.0.1:4187
python -X utf8 -B docs/articles/verification/section_visibility.py --out "$env:TEMP/009-section-visibility.json"
python -X utf8 -B docs/articles/verification/hub_order.py --out "$env:TEMP/009-hub-order.json"
```

