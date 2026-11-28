"""Compare the accepted standalone-page evidence referenced by two programme measurement tables."""

import argparse
from collections import Counter
from pathlib import Path
import json
import re
from statistics import mean, median
from urllib.parse import urlsplit


HERE = Path(__file__).resolve().parent
VERIFY = HERE.parent
BASE = "http://127.0.0.1:4187"
SERVICES = {
    "FCA application assistance": "/fca-authorisation-motor-dealers",
    "Motor finance": "/motor-finance-for-dealerships",
    "CCR009 return assistance": "/ccr009-return-assistance-motor-dealers",
}
MEASURES = {
    "words": ("Words", "1,551"),
    "owned": ("Owned body links", "17.57"),
    "external": ("External body links", "2.11"),
    "brand": ("Exact publisher name in the body", "9.85"),
    "bodyLinks": ("All body links", "19.67"),
    "help": ("Owned practical-help links", "2.51"),
    "related": ("Related article or guide links", "9.43"),
}


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def snapshot(source):
    table = source.read_text(encoding="utf-8").split("## Standalone articles\n", 1)[1].split("### Body links", 1)[0]
    rows = {}
    for line in table.splitlines():
        match = re.match(r"\| \[(A\d{3})\]\((https?://[^)]+)\) \|", line)
        if not match:
            continue
        sid, local = match.groups()
        path = urlsplit(local).path
        evidence = re.search(r"\[Accepted measurements\]\(([^)]+)\)", line)[1]
        proof = read(VERIFY / evidence)
        data = proof["checks"]
        m = data["metrics"]
        assert proof["stableID"] == sid and proof["route"] == path and sid not in rows
        cells = line.split(" | ")
        assert [int(cells[i]) for i in range(1, 9)] == [m[k] for k in (
            "words", "bodyLinks", "uniqueDestinations", "ownedPracticalHelp", "otherOwned", "external", "faqs", "readMore")]
        assert cells[9] == f"{m['primaryTerm']} {m['primary']}" and int(cells[10]) == m["brand"]
        visible = " ".join(proof["visibleText"].split())
        literal = r"(?<!\w)009 Compliance(?!\w)"
        exact = len(re.findall(literal, visible, re.IGNORECASE))
        exact_case = len(re.findall(literal, visible))
        assert m["brand"] == exact and data["byline"] == "By 009 Compliance"
        links = data["links"]
        owned = [link for link in links if link["purpose"] != "external"]
        assert len(links) == m["bodyLinks"] == len(owned) + m["external"]
        assert len(owned) == m["ownedPracticalHelp"] + m["otherOwned"]
        service_counts = Counter(urlsplit(link["href"]).path for link in owned)
        rows[sid] = dict(title=data["h1"][0], route=path, evidence=evidence, source=proof["sourceSha256"],
                         rendered=proof["renderedSha256"], words=m["words"], owned=len(owned), external=m["external"],
                         brand=exact, exactCase=exact_case, byline=1, bodyLinks=m["bodyLinks"],
                         unique=m["uniqueDestinations"], help=m["ownedPracticalHelp"], related=m["relatedGuidesArticles"],
                         primary=m["primaryTerm"], primaryCount=m["primary"], primaryForms=data["terms"][m["primaryTerm"]]["matches"],
                         services={url: service_counts[url] for url in SERVICES.values()})
    if len(rows) != 119:
        raise ValueError(f"{source} contains {len(rows)} standalone rows, expected 119.")
    return rows


def describe(rows, key):
    values = [r[key] for r in rows.values()]
    return [mean(values), median(values), min(values), max(values), sum(values)]


def evidence_links(row):
    return read(VERIFY / row["evidence"])["checks"]["links"]


def difference(rows, final):
    tracker = read(VERIFY.parent / "tracker.json")
    batches = {r["intended_url"]: r["batch"] for r in tracker if r["action"] == "Create standalone article"}
    counts = Counter()
    expanded = []
    for sid, before in rows.items():
        after = final[sid]
        assert before["route"] == after["route"] and before["title"] == after["title"]
        if before["source"] == after["source"] and before["rendered"] == after["rendered"]:
            continue
        old_proof = read(VERIFY / before["evidence"])
        new_proof = read(VERIFY / after["evidence"])
        if (old_proof["visibleText"] == new_proof["visibleText"]
                and old_proof["checks"]["links"] == new_proof["checks"]["links"]):
            raise ValueError(f"{sid} changed version without an editorial change; do not count it as improved.")
        for name, current, previous in (("added", after, before), ("removed", before, after)):
            key = lambda a: (a["href"], a["purpose"], bool(a["relatedArticle"]))
            delta = Counter(map(key, evidence_links(current))) - Counter(map(key, evidence_links(previous)))
            for (href, purpose, related), n in delta.items():
                counts[name + " " + purpose] += n
                target = urlsplit(href).path
                if purpose != "external" and related and target in batches and batches[target] > batches[before["route"]]:
                    counts[name + " later group"] += n
        expanded.append(sid)
    return expanded, counts


def table(rows, final):
    if set(rows) != set(final):
        raise ValueError("Stable IDs differ between snapshots")
    changed, changes = difference(rows, final)
    lines = ["# Before and after the final editorial pass", "",
             f"The same {len(rows)} standalone URLs contribute once to each distribution. "
             f"{len(changed)} have a changed signed version. The eight existing guides and the held title A097 are outside these counts. "
             "Body links include editorial calls to action. The byline, contents, navigation, template promotions and three Read more links are excluded. "
             "[Original measurements](../programme-metrics-before-editorial-pass.md) · [Current measurements](../programme-metrics.md)", "",
             "| Measure | Before mean | Median | Range | After mean | Median | Range | Reference mean |",
             "|---|---:|---:|---:|---:|---:|---:|---:|"]
    for key, (label, ref) in MEASURES.items():
        a, b = describe(rows, key), describe(final, key)
        lines.append(f"| {label} | {a[0]:,.2f} | {a[1]:,} | {a[2]:,}–{a[3]:,} | "
                     f"{b[0]:,.2f} | {b[1]:,} | {b[2]:,}–{b[3]:,} | {ref} |")
    lines += ["", "The publisher-name benchmark counts “Content Rewards”. The 009 figures count the whole phrase “009 Compliance”, case-insensitively. "
              "Shorter references such as “009” are excluded. The reference provides the word median and range (1,403 and 646–3,654), "
              "and the median number of body links (18). No median or range was supplied for the three other requested reference measures. "
              "The original five practical-help destinations keep their classification throughout. A useful checklist published as a standalone article "
              "still counts as another owned link and a related article. [Programme link definitions](../../keyword-plan.json)", "",
              f"Exact body occurrences total {sum(r['brand'] for r in rows.values())} before and {sum(r['brand'] for r in final.values())} after. "
              f"Case-sensitive totals are {sum(r['exactCase'] for r in rows.values())} and {sum(r['exactCase'] for r in final.values())}. "
              "Each version has 119 additional byline mentions.", "",
              "## Core service reach", "", "A page counts once in the reach columns even when it links to a service twice. Placements count every body occurrence.", "",
              "| Service | Pages before | Pages after | Placements before | Placements after |", "|---|---:|---:|---:|---:|"]
    for label, url in SERVICES.items():
        a = [r["services"][url] for r in rows.values()]
        b = [r["services"][url] for r in final.values()]
        lines.append(f"| [{label}]({BASE}{url}) | {sum(v > 0 for v in a)} | {sum(v > 0 for v in b)} | {sum(a)} | {sum(b)} |")
    for label, data in (("Before", rows), ("After", final)):
        lines += ["", f"{label}, {sum(any(r['services'].values()) for r in data.values())} of 119 articles linked to at least one core service."]
    lines += ["", "## Distribution within the three service areas", "",
              "Counts include cross-service references. These averages use all articles in the indicated area.", "",
              "| Area and version | Articles | Words | Owned | External | Exact brand | FCA service reach | Finance service reach | CCR009 service reach |",
              "|---|---:|---:|---:|---:|---:|---:|---:|---:|"]
    tracker = {r["stable_id"]: r["service_area"] for r in read(VERIFY.parent / "tracker.json")}
    for area in dict.fromkeys(tracker.values()):
        for label, data in (("before", rows), ("after", final)):
            group = [r for sid, r in data.items() if tracker[sid] == area]
            numbers = [f"{mean(r[k] for r in group):,.2f}" for k in ("words", "owned", "external", "brand")]
            numbers += [str(sum(r["services"][url] > 0 for r in group)) for url in SERVICES.values()]
            lines.append(f"| {area}, {label} | {len(group)} | " + " | ".join(numbers) + " |")
    lines += ["", "## Changes to body-link destinations", "",
              "Changes are counted within each article. Changing the anchor text on an existing destination leaves its placement count intact. "
              "The later-group column is a subset of owned links to articles in a strictly later original production group.", "",
              "| Direction | Owned practical help | Other owned | External | Later-group articles |", "|---|---:|---:|---:|---:|"]
    for name in ("added", "removed"):
        lines.append("| " + name.title() + " | " + " | ".join(str(changes[name + " " + k]) for k in
                     ("owned practical help", "other owned", "external", "later group")) + " |")
    lines += ["", "## Articles furthest from the reference averages", "",
              "These are the five largest absolute differences for each measure in each snapshot, including all ties for fifth place. "
              "Publisher-name zeros are reported as a count because the tie covers most of the collection. "
              "[Reasons by dealer question](decisions.md) · [Assessment of the largest original differences](report.md#where-the-original-collection-differed-most)", "",
              "| Measure and reference | Before | After |", "|---|---|---|"]
    for key in ("words", "owned", "external", "brand"):
        label, shown = MEASURES[key]
        reference = float(shown.replace(",", ""))
        cells = []
        for data in (rows, final):
            ranked = sorted(data.items(), key=lambda item: (-abs(item[1][key]-reference), item[0]))
            boundary = abs(ranked[4][1][key]-reference)
            outliers = [(sid, r) for sid, r in ranked if abs(r[key]-reference) >= boundary]
            if len(outliers) > 15 and len({r[key] for _, r in outliers}) == 1:
                cells.append(f"{len(outliers)} articles tied at {outliers[0][1][key]}")
            else:
                cells.append(", ".join(f"[{sid}]({BASE}{r['route']}) ({r[key]:,})" for sid, r in outliers))
        lines.append(f"| {label} ({shown}) | " + " | ".join(cells) + " |")
    lines += ["", "## All 119 articles", "",
              "Each pair shows the original measurement followed by the final measurement. Source and rendered signatures, individual keyword variants, exact-case counts and service placements are in the linked snapshots. "
              "[Baseline](baseline.json) · [After the pass](after.json)", "",
              "| ID and preview | Words | Owned | External | Exact brand | Primary term | Primary mentions | Final mentions per 1,000 words | Review |",
              "|---|---:|---:|---:|---:|---|---:|---:|---|"]
    for sid, a in rows.items():
        b = final[sid]
        pairs = " | ".join(f"{a[k]:,} → {b[k]:,}" for k in ("words", "owned", "external", "brand"))
        term = b["primary"] if a["primary"] == b["primary"] else a["primary"] + " → " + b["primary"]
        status = "Reopened" if sid in changed else "Retained"
        title = b["title"].replace("|", r"\|")
        lines.append(f"| [{sid} · {title}]({BASE}{b['route']}) | {pairs} | {term} | {a['primaryCount']} → {b['primaryCount']} | "
                     f"{b['primaryCount']*1000/b['words']:.2f} | [{status}](../{b['evidence']}) |")
    return "\n".join(lines) + "\n"


def decisions(before, after):
    assessed = read(VERIFY.parent / "editorial-pass/assessment.json")["articles"]
    by_id = {r["stable_id"]: r for r in assessed}
    if len(assessed) != len(by_id) or set(by_id) != set(before):
        raise ValueError("The editorial decision record must cover all 119 distinct standalone IDs")
    lines = ["# Dealer decisions and service scope", "",
             "The implementation agent inspected every rendered body. The notes below explain what each article needed and where a dealer should turn for help. "
             "The shortest articles before the pass appear first. The full assessment also records the original passage, section, practical resources and chosen links. "
             "[Detailed editorial assessment](../../editorial-pass/assessment.json) · [Versioned checks and measurements](measurements.md)", "",
             "| Page | Words before → after | Editorial decision | Service or other next step |",
             "|---|---:|---|---|"]
    for sid in sorted(by_id, key=lambda s: (before[s]["words"], s)):
        note, a, b = by_id[sid], before[sid], after[sid]
        if note["route"] != a["route"] or note["baseline_rendered_sha256"] != a["rendered"]:
            raise ValueError(f"{sid} assessment does not refer to the original reviewed page")
        if note.get("local_http") != 200 or not note.get("editorial_assessment") or not note.get("commercial_assessment"):
            raise ValueError(f"{sid} needs a rendered editorial and commercial assessment")
        clean = lambda text: " ".join(text.split()).replace("|", r"\|")
        lines.append(f"| [{sid} · {clean(a['title'])}]({BASE}{a['route']}) | {a['words']:,} → {b['words']:,} | "
                     f"{clean(note['editorial_assessment'])} | {clean(note['commercial_assessment'])} |")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--baseline", action="store_true", help="Capture accepted evidence in the frozen original report")
    args = ap.parse_args()
    name = "programme-metrics-before-editorial-pass.md" if args.baseline else "programme-metrics.md"
    current = snapshot(VERIFY / name)
    destination = HERE / ("baseline.json" if args.baseline else "after.json")
    if args.baseline and destination.exists() and read(destination) != current:
        raise ValueError("The original baseline is already recorded and differs")
    destination.write_text(json.dumps(current, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    if not args.baseline:
        before = read(HERE / "baseline.json")
        measured, reviewed = table(before, current), decisions(before, current)
        (HERE / "measurements.md").write_text(measured, encoding="utf8")
        (HERE / "decisions.md").write_text(reviewed, encoding="utf8")
    print(json.dumps({k: describe(current, k) for k in MEASURES}))
