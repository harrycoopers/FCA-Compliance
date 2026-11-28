"""Reconcile local article candidates with the independent reviewer's versioned ledger."""

import argparse
import collections
import hashlib
import json
import pathlib
import time

from review_versions import guide_source


DOCS = pathlib.Path(__file__).resolve().parents[1]
ROOT = DOCS.parents[1]


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def reconcile(rows, ledger):
    by_route = {p["route"]: p for p in ledger["pages"].values()}
    batches = {}
    for p in sorted((DOCS / "batches").glob("*-plan.json")):
        plan = load(p)
        if str(plan.get("batch")).isdigit():
            batches.update({slug: (int(plan["batch"]), p.relative_to(DOCS).as_posix()) for slug in plan.get("articles", {})})
    for slug in load(DOCS / "keyword-plan.json")["articles"]:
        batches.setdefault(slug, (1, "keyword-plan.json"))
    verified = {}
    for row in rows:
        if row["action"] != "Create standalone article":
            continue
        route = row["intended_url"]
        slug = route.split("/")[-1]
        source = ROOT / "config/articles" / (slug + ".json")
        if not source.exists() or load(source).get("status") != "published":
            if row["status"] in ("complete in local preview", "pending independent review", "correction required"):
                row["status"] = "planned"
                for key in ("candidate_sha256", "reviewed_render_sha256", "review_evidence", "source_review", "verification"):
                    row.pop(key, None)
            continue
        source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
        row["candidate_sha256"] = source_hash
        if slug in batches:
            row["batch"], row["source_plan"] = batches[slug]
        entry = ledger["pages"].get(row["stable_id"], {})
        history = entry.get("history", [])
        review = history[-1] if history else {}
        if entry.get("route") == route and review.get("sourceSha256") == source_hash:
            if review.get("verdict") == "accepted" and review.get("renderedSha256") and review.get("evidence"):
                if not (DOCS / "verification" / review["evidence"]).is_file():
                    raise ValueError("Missing evidence for " + row["stable_id"])
                row.update(status="complete in local preview", verification="verification/review-ledger.json",
                           reviewed_render_sha256=review["renderedSha256"], review_evidence="verification/" + review["evidence"],
                           source_review=review["sources"])
                verified[route] = review
                continue
            row["status"] = "correction required"
        else:
            row["status"] = "pending independent review"
        for key in ("reviewed_render_sha256", "review_evidence", "source_review", "verification"):
            row.pop(key, None)
    for row in rows:
        if row["status"] != "merged":
            continue
        mapped = ledger["mappedRows"].get(row["stable_id"], {})
        route = row["intended_url"]
        if route.startswith("/articles/"):
            review = verified.get(route, {})
        else:
            review = (by_route.get(route, {}).get("history") or [{}])[-1]
            if review and review.get("sourceSha256") != guide_source(route):
                review = {}
        row["mapping_review"] = mapped.get("status", "pending")
        if mapped.get("status") == "answered":
            if (mapped.get("host") == route and review.get("verdict") == "accepted"
                    and mapped.get("sourceSha256") == review.get("sourceSha256")
                    and mapped.get("renderedSha256") == review.get("renderedSha256")
                    and mapped.get("sourceSha256") and mapped.get("evidence")
                    and (DOCS / "verification" / mapped["evidence"]).is_file()):
                row["mapping_review"] = "independently verified"
                row["reviewed_render_sha256"] = review["renderedSha256"]
                row["review_evidence"] = "verification/" + mapped["evidence"]
                row["source_review"] = review["sources"]
            else:
                row["mapping_review"] = "pending version confirmation"
        if row["mapping_review"] != "independently verified":
            for key in ("reviewed_render_sha256", "review_evidence", "source_review"):
                row.pop(key, None)
        decision = mapped.get("finalDecision") or mapped.get("decision")
        if decision:
            row["mapping_evidence"] = decision
    return rows


def write_progress(rows, ledger):
    finished = [r for r in rows if r["status"] == "complete in local preview"]
    pending = [r for r in rows if r["status"] in ("pending independent review", "correction required")]
    mapped = [r for r in rows if r["status"] == "merged"]
    answered = [r for r in mapped if r.get("mapping_review") == "independently verified"]
    reviewed_guides = {r["intended_url"] for r in answered if r["action"] == "Improve the existing guide"}
    held = [r for r in rows if r["status"] == "held"]
    lines = [
        "# Local programme status", "",
        "[Open the local hub](http://127.0.0.1:4187/articles) · [Independent review log](verification/review-ledger.json) · [Full tracker](tracker.json)", "",
        f"The tracker contains {len(rows)} source titles. For standalone articles, {len(finished)} have current independent approval, "
        f"{len(pending)} await review or correction, and {sum(r['status'] == 'planned' for r in rows)} await implementation. "
        f"Of the {len(mapped)} questions assigned to shared destinations, the verifier has signed off {len(answered)}. "
        f"These destinations include {len(reviewed_guides)} independently reviewed existing guides. "
        f"The evidence hold applies to {len(held)} " + ("title." if len(held) == 1 else "titles."), "",
        "## Reviewed standalone articles",
    ]
    for area in dict.fromkeys(r["service_area"] for r in rows):
        group = [r for r in finished if r["service_area"] == area]
        if group:
            lines.extend(["", f"### {area} ({len(group)})", "", "| ID | Local preview | Dealer decision | Independently measured words |", "|---|---|---|---:|"])
        for row in group:
            accepted = ledger["pages"][row["stable_id"]]["history"][-1]
            decision = " ".join(row["decision"].split()).replace("|", r"\|")
            lines.append(f"| {row['stable_id']} | [{row['original_title']}](http://127.0.0.1:4187{row['intended_url']}) | {decision} | {accepted['words']:,} |")
    lines.extend(["", "## Questions mapped to another destination", "",
                  "| ID | Source question | Destination | Review |", "|---|---|---|---|"])
    for row in mapped:
        route = row["intended_url"]
        lines.append(f"| {row['stable_id']} | {row['original_title']} | [{route}](http://127.0.0.1:4187{route}) | {row['mapping_review']} |")
    source_ids = {row["stable_id"] for row in rows}
    additional = [(slug, plan) for slug, plan in load(DOCS / "batches/mapped-guides-plan.json")["guides"].items()
                  if plan["id"] not in source_ids]
    if additional:
        lines.extend(["", "## Additional guides corrected during source review", "",
                      "These revisions support the programme and add no rows to the original 134 titles.", ""])
        for slug, plan in additional:
            route = "/" + slug
            history = ledger["pages"].get(plan["id"], {}).get("history") or [{}]
            latest = history[-1]
            status = ("independently verified" if latest.get("verdict") == "accepted" and latest.get("sourceSha256") == guide_source(route)
                      else "awaiting independent approval")
            lines.append(f"- {plan['id']} · [{plan['question']}](http://127.0.0.1:4187{route}) · {status}")
    if pending:
        lines.extend(["", "## Available locally and awaiting sign-off", ""])
        for row in pending:
            lines.append(f"- {row['stable_id']} · [{row['original_title']}](http://127.0.0.1:4187{row['intended_url']}) · {row['status']}")
    lines.extend(["", "## Open evidence holds", ""])
    for row in held:
        lines.append(f"- **{row['stable_id']} · {row['original_title']}** {row['hold_reason']}")
    content = "\n".join(lines) + "\n"
    target = DOCS / "local-status.md"
    if not target.exists() or target.read_text(encoding="utf-8") != content:
        temp = target.with_suffix(".md.tmp")
        temp.write_text(content, encoding="utf-8", newline="\n")
        temp.replace(target)


def refresh(update):
    target = DOCS / "tracker.json"
    original = load(target)
    ledger = load(DOCS / "verification/review-ledger.json")
    rows = reconcile(load(target), ledger)
    if update and original != rows:
        temporary = target.with_suffix(".json.tmp")
        temporary.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        temporary.replace(target)
    if update:
        write_progress(rows, ledger)
    return {"statuses": collections.Counter(r["status"] for r in rows),
            "mappings": collections.Counter(r["mapping_review"] for r in rows if r["status"] == "merged")}


def inputs_version():
    inputs = [DOCS / "verification/review-ledger.json", DOCS / "tracker.json", *sorted((DOCS / "batches").glob("*-plan.json")),
              *sorted((ROOT / "config").glob("*.json")), *sorted((ROOT / "config/articles").glob("*.json"))]
    return tuple((p.name, p.stat().st_mtime_ns) for p in inputs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--update", action="store_true", help="Write tracker.json and the local reading list")
    parser.add_argument("--watch", action="store_true", help="Keep the tracker current after each local draft or review")
    args = parser.parse_args()
    if not args.watch:
        print(json.dumps(refresh(args.update)))
    else:
        previous = None
        while True:
            try:
                current = inputs_version()
                if current != previous:
                    print(json.dumps(refresh(True)), flush=True)
                    previous = current
            except (FileNotFoundError, PermissionError, json.JSONDecodeError) as error:
                # A writer can replace a registry or ledger during a read; retry the complete snapshot.
                print(str(error), flush=True)
            time.sleep(3)
