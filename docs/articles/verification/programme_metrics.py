"""Summarise independently accepted rendered measurements, once per current destination."""

import collections
import json
import pathlib
import re
import statistics

from reconcile_tracker import DOCS, load, reconcile
from review_versions import source_hash


FIELD_LABELS = {
    "words": "Words", "bodyLinks": "Body links", "uniqueDestinations": "Unique per page",
    "ownedPracticalHelp": "Owned help", "otherOwned": "Other owned", "external": "External",
    "relatedGuidesArticles": "Related guides or articles", "faqs": "FAQs", "readMore": "Read more",
}
REFERENCE = {
    "words": 1551, "bodyLinks": 19.67, "uniqueDestinations": 17.43,
    "ownedPracticalHelp": 2.51, "otherOwned": 15.06, "external": 2.11,
    "relatedGuidesArticles": 9.43, "readMore": 3,
}
BASE = "http://127.0.0.1:4187"


def md(value):
    return " ".join(str(value).split()).replace("|", r"\|")


def main():
    ledger = load(DOCS / "verification/review-ledger.json")
    rows = reconcile(load(DOCS / "tracker.json"), ledger)
    by_id = {r["stable_id"]: r for r in rows}
    for guide in load(DOCS / "batches/mapped-guides-plan.json")["guides"].values():
        by_id.setdefault(guide["id"], {"stable_id": guide["id"]})
    records = []
    used = set()
    for sid, page in sorted(ledger["pages"].items()):
        route = page["route"]
        review = page["history"][-1]
        if review["verdict"] != "accepted" or source_hash(route) != review["sourceSha256"]:
            continue
        if route in used:
            continue
        proof = load(DOCS / "verification" / review["evidence"])
        for key in ("sourceSha256", "renderedSha256"):
            if review[key] != proof[key]:
                raise ValueError(f"Evidence and ledger disagree on {sid} {key}")
        counts = proof["checks"]["metrics"]
        if counts["bodyLinks"] != len(proof["checks"]["links"]) or counts["bodyLinks"] != sum(
            counts[k] for k in ("ownedPracticalHelp", "otherOwned", "external")
        ):
            raise ValueError(f"Body link totals do not reconcile for {sid}")
        records.append((by_id[sid], route, review, proof["checks"]))
        used.add(route)
    articles = [r for r in records if r[1].startswith("/articles/")]
    guides = [r for r in records if not r[1].startswith("/articles/")]
    out = ["# Rendered programme measurements", "",
           f"The tables cover {len(articles)} reviewed standalone articles and {len(guides)} reviewed existing guides. "
           "Each distinct URL contributes once, using the latest accepted evidence for the current source. "
           "Several original questions can be answered on one destination. "
           "[Reading list and title reconciliation](../local-status.md) · [Independent review and corrections](review-ledger.json)", ""]
    groups = collections.defaultdict(list)
    for rec in articles:
        groups[rec[0]["batch"]].append(rec)
    out += ["## Standalone article averages", "",
            "| Group | Pages | " + " | ".join(FIELD_LABELS.values()) + " |",
            "|---|" + "---:|" * (1 + len(FIELD_LABELS))]
    for name, group in [(f"Group {k}", v) for k, v in sorted(groups.items())] + [("Cumulative", articles)]:
        if group:
            means = (statistics.mean(i[3]["metrics"][field] for i in group) for field in FIELD_LABELS)
            out.append(f"| {name} | {len(group)} | " + " | ".join(f"{n:,.2f}" for n in means) + " |")
    out.append("| Content Rewards | 141 | " + " | ".join(str(REFERENCE.get(k, "—")) for k in FIELD_LABELS) + " |")
    out.extend(["", "### Cumulative averages through each group", "",
                "These rows include the current accepted versions in production-group order. Earlier dated receipts retain the measurements taken before later revisions.", "",
                "| Through group | Pages | Words | Body links | Unique per page | Owned | Owned help | External | Related |",
                "|---|---:|---:|---:|---:|---:|---:|---:|---:|"])
    running = []
    for number, group in sorted(groups.items()):
        running.extend(item[3]["metrics"] for item in group)
        count = len(running)
        values = [sum(m[k] for m in running) / count for k in ("words", "bodyLinks", "uniqueDestinations")]
        values.append(sum(m["ownedPracticalHelp"] + m["otherOwned"] for m in running) / count)
        values.extend(sum(m[k] for m in running) / count for k in ("ownedPracticalHelp", "external", "relatedGuidesArticles"))
        out.append(f"| {number} | {count} | " + " | ".join(f"{v:,.2f}" for v in values) + " |")
    out.append("| Content Rewards | 141 | 1,551 | 19.67 | 17.43 | 17.57 | 2.51 | 2.11 | 9.43 |")
    if articles:
        total = {k: sum(i[3]["metrics"][k] for i in articles) for k in FIELD_LABELS}
        n = len(articles)
        lengths = [i[3]["metrics"]["words"] for i in articles]
        links = [i[3]["metrics"]["bodyLinks"] for i in articles]
        owned = total["ownedPracticalHelp"] + total["otherOwned"]
        out.extend(["", f"The {n} articles contain {total['words']:,} editorial words and {total['bodyLinks']:,} body links. "
                    f"Of those, {owned:,} are owned ({total['ownedPracticalHelp']:,} practical help and {total['otherOwned']:,} other owned), "
                    f"and {total['external']:,} are external. Owned placements average {owned/n:.2f} per page against 17.57 in the reference. "
                    f"There are {total['readMore']:,} additional Read more placements. The median length is {statistics.median(lengths):,g} words "
                    f"(range {min(lengths):,}–{max(lengths):,}), beside the reference median of 1,403 (range 646–3,654). "
                    f"The median number of body links is {statistics.median(links):g}, beside 18 in the reference.",
                    "", "The reference had 2,123 main-site links, 354 help-centre links and 297 external links, totalling 2,774. "
                    "Its 423 Read next links were counted separately. A related-article or guide link can also be a practical-help link."])
        by_id = {i[0]["stable_id"]: i for i in articles}
        if "A030" in by_id and "A103" in by_id:
            permission, records_page = by_id["A030"], by_id["A103"]
            p, r = permission[3]["metrics"], records_page[3]["metrics"]
            out.extend(["", "### How the decisions affect the measurements", "",
                        f"The [sale-or-return permission article]({BASE}{permission[1]}) answers a single vehicle-ownership question "
                        f"in {p['words']:,} words with {p['bodyLinks']} body links. The [missing-records article]({BASE}{records_page[1]}) "
                        f"uses {r['words']:,} words and {r['bodyLinks']} body links to walk through a DMS and bank reconciliation, "
                        "including the separate mapped decision about missing lender statements. The two pages illustrate the difference "
                        "between identifying a permission and working through a reporting procedure.", "",
                        f"{sum(v < 1403 for v in lengths)} of the {n} articles are shorter than the reference median of 1,403 words, and "
                        f"{sum(v < 18 for v in links)} have fewer than its median of 18 editorial links. External links cover "
                        "primary rules and, on finance-provider articles, the supplier's own terms. Those claim-level citations count on each page where the dealer needs them."])
        out += ["", "### Topic vocabulary in the editorial body", "",
                "| Term family | Articles counted, including zeros | Total mentions | Mean per article | Mentions per 1,000 pooled words |",
                "|---|---:|---:|---:|---:|"]
        for term in ("FCA", "FCA authorisation", "limited permission", "motor finance", "finance broker", "lender panel", "CCR009", "009 Compliance"):
            mentions = sum(i[3]["terms"][term]["total"] for i in articles)
            out.append(f"| {term} | {n} | {mentions:,} | {mentions/n:.2f} | {1000*mentions/total['words']:.2f} |")
        out.extend(["", "For comparison with the reference's title-matched acronyms, each row below includes only links in the reading list whose H1 contains the whole term. "
                    "The reference reported 18.06 UGC mentions on 16 UGC titles and 18.25 CPM mentions on eight CPM titles. "
                    "Clipping averaged 17.59 mentions across 61 clipping titles.", "",
                    "| Term in the H1 | Articles | Mean body mentions | Range | Pooled mentions per 1,000 words |",
                    "|---|---:|---:|---:|---:|"])
        for term in ("CCR009", "FCA"):
            matched = [i for i in articles if re.search(r"\b" + term + r"\b", " ".join(i[3]["h1"]), re.IGNORECASE)]
            if matched:
                mentions = [i[3]["terms"][term]["total"] for i in matched]
                denominator = sum(i[3]["metrics"]["words"] for i in matched)
                out.append(f"| {term} | {len(matched)} | {statistics.mean(mentions):.2f} | {min(mentions)}–{max(mentions)} "
                           f"| {sum(mentions)*1000/denominator:.2f} |")
        if "A127" in by_id:
            settlement = by_id["A127"]
            measured = settlement[3]
            out.extend(["", f"The [part-exchange settlements article]({BASE}{settlement[1]}) names the return "
                        f"{measured['terms']['CCR009']['total']} times. It uses its primary term "
                        f"“{md(measured['metrics']['primaryTerm'])}” and its declared variants {measured['metrics']['primary']} "
                        "times while explaining how to count the transactions. Acronym frequency alone misses that distinction."])
        practical = load(DOCS / "keyword-plan.json")["ownedPracticalHelp"]
        agreement_url = "https://009compliance.com/articles/dealer-broker-and-lender-agreement-checklist"
        contract_links = sum(link["href"].split("#")[0] == agreement_url for i in articles for link in i[3]["links"])
        out.extend(["", f"The pre-draft link classification recognises {len(practical)} practical-help routes covering application documents and reporting. "
                    f"The finance agreement checklist received {contract_links} editorial links and is counted among related articles and other owned pages. "
                    "This fixed classification lets later batches be compared with batch one. "
                    "[Practical-help destination list](../keyword-plan.json)"])
    for name, group in [("Standalone articles", articles), ("Revised existing guides", guides)]:
        if not group:
            continue
        out += ["", "## " + name, "",
                "| ID and local page | Words | Body | Unique | Help | Other owned | External | FAQ | Read more | Primary mentions | Brand | Source and measurements |",
                "|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---|"]
        for row, route, review, checks in group:
            m = checks["metrics"]
            counts = " | ".join(str(m[k]) for k in ("words", "bodyLinks", "uniqueDestinations", "ownedPracticalHelp",
                                                     "otherOwned", "external", "faqs", "readMore"))
            out.append(f"| [{row['stable_id']}]({BASE}{route}) | {counts} | {md(m['primaryTerm'])} {m['primary']} "
                       f"| {m['brand']} | {md(review['sources'])} [Accepted measurements]({review['evidence']}) |")
        all_links = [link for record in group for link in record[3]["links"]]
        out += ["", f"### Body links across {name.lower()}", ""]
        for prop, label in [("host", "Host"), ("purpose", "Editorial purpose"), ("href", "Destination"), ("anchor", "Exact anchor text")]:
            values = collections.Counter(link[prop] for link in all_links)
            top = values.most_common(12)
            rest = len(all_links) - sum(v for _, v in top)
            out += ["", f"| {label} | Placements |", "|---|---:|"]
            out.extend(f"| {md(k)} | {v:,} |" for k, v in top)
            if rest:
                out.append(f"| Remaining {len(values) - len(top):,} distinct entries | {rest:,} |")
            out.append(f"| **Total** | **{len(all_links):,}** |")
    out.extend(["", "Each linked measurement records the rendered word denominator, explicit case-insensitive keyword variants, "
                "per-1,000-word rates, zeros, every editorial link and excluded navigation counts. "
                "Term families can overlap, including FCA and FCA authorisation. The ledger records the reviewer's dealer reading, "
                "source checks, findings and rechecks for each version. [Measurement boundaries and reference values](../editorial-rules.md)", ""])
    out += ["## Independent findings and rechecks", "",
            "Each row connects a recorded finding to the next accepted reading of the same page. "
            "The separate evidence links retain the rendered passages and link inventories. "
            "The original six also have a [batch-one review](batch-01.md).", "",
            "| Page | Finding on the reviewed version | Verifier’s recheck |",
            "|---|---|---|"]
    for sid, page in sorted(ledger["pages"].items()):
        history = page["history"]
        for index, review in enumerate(history):
            findings = review.get("findings") or []
            if not findings:
                continue
            finding = md(" ".join(findings))
            accepted = next((h for h in history[index:] if h["verdict"] == "accepted"), None)
            result = (f"{md(accepted['recheck'])} [Accepted version]({accepted['evidence']})"
                      if accepted else "Awaiting independent recheck")
            out.append(f"| [{sid}]({BASE}{page['route']}) | {finding} [Reviewed version]({review['evidence']}) | {result} |")
    out.append("")
    target = pathlib.Path(__file__).with_name("programme-metrics.md")
    target.write_text("\n".join(out), encoding="utf-8", newline="\n")
    print(json.dumps({"standalone": len(articles), "guide": len(guides), "output": str(target)}))


if __name__ == "__main__":
    main()
