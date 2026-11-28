"""Check title fidelity, destination ownership and version-bound review coverage."""

import argparse
from collections import Counter
from datetime import datetime, timezone
import json
import pathlib
import re
from urllib.parse import urlsplit

from reconcile_tracker import DOCS, ROOT, load, reconcile
from review_versions import source_hash


def title_rows():
    category = subheading = ""
    for raw in (DOCS / "titles.md").read_text(encoding="utf-8-sig").splitlines():
        line = raw.strip()
        if not line:
            continue
        if re.fullmatch(r"[123]\. .+\(\d+[–-]\d+\)", line):
            category, subheading = line, ""
            continue
        numbered = re.fullmatch(r"(\d+)\. (.+)", line)
        if not numbered:
            subheading = line
            continue
        tags = re.findall(r"\[([CE])\]", numbered[2])
        title = re.sub(r"(?: \[[CE]\])+$", "", numbered[2])
        yield category, subheading, int(numbered[1]), title, tags


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--final", action="store_true", help="Require all actionable titles and destinations to be independently accepted")
    parser.add_argument("--output", type=pathlib.Path)
    args = parser.parse_args()
    sources = list(title_rows())
    ledger = load(DOCS / "verification/review-ledger.json")
    rows = reconcile(load(DOCS / "tracker.json"), ledger)
    faults = []
    def check(test, message):
        if not test:
            faults.append(message)
    original = [r for r in rows if not r.get("programme")]
    supplement = [r for r in rows if r.get("programme")]
    check(len(sources) == len(original) == 134, "Original source or tracker total differs from 134")
    categories = Counter(r["category"] for r in original)
    check(list(categories.values()) == [61, 36, 37], "Original category counts differ")
    for number, (source, row) in enumerate(zip(sources, original), 1):
        sid = row["stable_id"]
        check(sid == f"A{number:03}", f"Unstable ID at position {number}")
        check(source == tuple(row[k] for k in ("category", "subheading", "source_number", "original_title", "planning_tags")),
              f"{sid} source title, printed number, category, group or tags differ")
        for field in ("service_area", "searcher", "dealer_question", "decision", "closest_page", "intended_url", "action", "evidence"):
            check(bool(row.get(field)), f"{sid} has no {field}")
    evidence = ledger["programmeReviews"]["authorisation-2026-11-28"]["evidence"]
    programme_review = load(DOCS / "verification" / evidence)
    reviewed = {p["route"]: p for p in programme_review["pages"]}
    programme_fault_start = len(faults)
    expected_ids = ({f"C{i:02}" for i in range(1, 11)} | {f"A{i:02}" for i in range(1, 16)}
                    | {f"R{i:02}" for i in range(1, 4)})
    check(len(supplement) == len(expected_ids) and {r["stable_id"] for r in supplement} == expected_ids,
          "Additional dealer-decision IDs differ from the commissioned 28")
    check(len(reviewed) == 32, "Additional review must cover all 25 answers and seven discovery edits")
    for row in supplement:
        sid, route = row["stable_id"], row["intended_url"]
        check(all(row.get(k) for k in ("original_title", "decision", "closest_page", "selection_reason")),
              f"{sid} lacks a question, overlap comparison or decision")
        if row["outcome"] == "evidence hold":
            check(sid in programme_review["held"] and route is None and bool(row["hold_reason"]),
                  f"{sid} lacks a documented hold or has a public route")
            continue
        proof = reviewed.get(route, {})
        check(proof.get("id") == sid and proof.get("title") == row["final_title"],
              f"{sid} has no independent reading of the expected canonical title")
        check(proof.get("renderedVersion") == row.get("reviewed_render_sha256")
              and proof.get("sourceVersion") == source_hash(route), f"{sid} has a stale additional review")
    for route, proof in reviewed.items():
        check(proof["sourceVersion"] == source_hash(route) and proof["verdict"] == "accepted",
              f"Additional programme review of {route} is stale or unaccepted")
    programme_faults = faults[programme_fault_start:]
    standalone = {r["intended_url"]:r["stable_id"] for r in rows if r["action"] == "Create standalone article"}
    check(len(standalone) == sum(r["action"] == "Create standalone article" for r in rows), "Two standalone rows claim the same canonical")
    published = {"/articles/" + p.stem for p in (ROOT / "config/articles").glob("*.json") if load(p).get("status") == "published"}
    first_six = {r["route"]:r["id"] for r in load(DOCS / "verification/batch-01-data.json")["pages"]}
    check(len(first_six) == 6 and all(standalone.get(route) == sid and route in published for route, sid in first_six.items()),
          "A first-batch stable ID or public URL changed")
    check(not published - standalone.keys(), "A published article has no standalone owner")
    mapped_guides = {r["intended_url"] for r in rows if r["action"] == "Improve the existing guide"}
    guide_plan = load(DOCS / "batches/mapped-guides-plan.json")["guides"]
    guide_routes = {"/" + slug for slug in guide_plan} | {route for route in reviewed if not route.startswith("/articles/")}
    check(not mapped_guides - guide_routes, "A mapped guide has no review plan")
    observed_guides = {route for route, guide in load(ROOT / "config/guide-content.json").items() if guide.get("organisationByline")}
    if args.final:
        check(guide_routes == observed_guides, "The revised guide registry and guide review plan differ")
    target_routes = published | guide_routes
    accepted = {}
    external_targets = set()
    transient_checks = []
    for sid, page in ledger["pages"].items():
        route = page["route"]
        current = page["history"][-1]
        if current["verdict"] != "accepted" or route not in target_routes or current["sourceSha256"] != source_hash(route):
            continue
        proof = load(DOCS / "verification" / current["evidence"])
        for target in proof["targetChecks"]:
            url = target["target"]
            if urlsplit(url).hostname in {"009compliance.com", "www.009compliance.com"}:
                continue
            external_targets.add(url)
            if target.get("status") != 200 or target.get("fragmentFound") is False:
                transient_checks.append({"page": sid, "url": url, "statusAtCapture": target.get("status"),
                                         "captureDate": proof["captured"][:10]})
        layout = current.get("layoutEvidence")
        for key in ("sourceSha256", "renderedSha256"):
            check(current[key] == proof[key], f"{sid} {key} differs between evidence and ledger")
        check(bool(layout) and (DOCS / "verification" / layout).is_file(), f"{sid} lacks matching desktop/mobile evidence")
        check(bool(current.get("technicalSha256")), f"{sid} lacks a technical version")
        if layout and (DOCS / "verification" / layout).is_file():
            viewports = load(DOCS / "verification" / layout)
            check(viewports.get("contentEvidence") == current["evidence"], f"{sid} layout refers to an older reading")
            check({v["width"] for v in viewports["sizes"]} == {390, 1440}, f"{sid} lacks a required viewport")
            check(all(v["technicalSha256"] == current["technicalSha256"] for v in viewports["sizes"]),
                  f"{sid} technical version differs between layout and review")
            for viewport in viewports["sizes"]:
                width = viewport["width"]
                height = 844 if width == 390 else 1000
                check(bool(viewport["firstSentence"]) and viewport["bottom"] <= height,
                      f"{sid} opening sentence falls below the first screen at {width}px")
                check(not viewport["rootOverflow"] and not viewport["duplicateIDs"]
                      and all(link["targets"] == 1 for link in viewport["toc"]),
                      f"{sid} has overflow, duplicate IDs or a broken contents jump at {width}px")
        check(route not in accepted, f"{route} has two accepted page owners")
        accepted[route] = sid
    if transient_checks:
        # A rate-limited fetch in one page's evidence can have a separate same-day receipt.
        receipts = {}
        needed = {entry["url"] for entry in transient_checks}
        for proof_path in sorted((DOCS / "verification/evidence").glob("*/*.json")):
            proof = load(proof_path)
            date = proof["captured"][:10]
            for target in proof["targetChecks"]:
                if target["target"] in needed and target.get("status") == 200 and target.get("fragmentFound") is not False:
                    receipts[(target["target"], date)] = proof_path.relative_to(DOCS / "verification").as_posix()
        for url, receipt in load(DOCS / "verification/target-rechecks.json").items():
            if receipt.get("status") == 200 and receipt.get("fragmentFound") is not False:
                receipts[(url, receipt["date"][:10])] = "target-rechecks.json"
        for entry in transient_checks:
            entry["sameDaySuccessEvidence"] = receipts.get((entry["url"], entry["captureDate"]))
            check(entry["sameDaySuccessEvidence"], f"{entry['page']} lacks a working receipt for {entry['url']}")
    mapped = [r for r in rows if r["status"] == "merged"]
    answered = [r for r in mapped if r.get("mapping_review") == "independently verified"]
    holds = {r["stable_id"]:r["hold_reason"] for r in rows if r["status"] == "held"}
    for sid, reason in holds.items():
        check(bool(reason), f"{sid} has no evidence hold reason")
    remaining = [r["stable_id"] for r in rows if r["status"] not in ("held", "merged", "complete in local preview")]
    if args.final:
        check(not remaining, "Still eligible and unfinished: " + ", ".join(remaining))
        check(len(mapped) == len(answered), "One or more mapped decisions lack current independent evidence")
        check(published == set(standalone), "Unimplemented standalone owners remain")
        check(set(accepted) == target_routes, "Missing final reviews: " + ", ".join(sorted(target_routes - set(accepted))))
    report = {"checkedUtc": datetime.now(timezone.utc).isoformat(), "finalMode": args.final, "sourceCount": len(rows),
              "originalSourceCount": len(sources), "additionalSourceCount": len(supplement), "additionalReviewErrors": programme_faults,
              "firstSixPreserved": all(standalone.get(route) == sid and route in published for route, sid in first_six.items()),
              "categories": categories, "reviewedStandalone": len(set(accepted) & published),
              "reviewedExistingGuides": len(set(accepted) & guide_routes), "uniqueRenderedPages": len(target_routes),
              "supplementaryGuideRoutes": sorted(guide_routes - mapped_guides),
              "acceptedDistinctPages": len(accepted), "mappedCount":len(mapped), "answeredMappings":len(answered),
              "holds":holds, "unfinishedStandalone":remaining, "externalDestinationsChecked":len(external_targets),
              "transientExternalChecks":transient_checks, "errors":faults}
    if args.output:
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=True))
    return bool(faults)


if __name__ == "__main__":
    raise SystemExit(main())
