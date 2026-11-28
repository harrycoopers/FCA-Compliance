"""Append the independent reviewer's decision to an immutable version history."""
import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from review_versions import review_rows

ROOT = Path(__file__).resolve().parents[3]
HOME = Path(__file__).resolve().parent


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write(path, data):
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(path)


def bind(ledger, sid, host, snapshot):
    row = ledger["mappedRows"][sid]
    row.update({"status": "answered", "reviewHost": host,
                **{k:snapshot[k] for k in ("sourceSha256", "renderedSha256", "evidence")}})
    if "technicalSha256" in snapshot:
        row.update({k:snapshot[k] for k in ("technicalSha256","layoutEvidence")})


def attach_layout(item, sid):
    prefix=item["sourceSha256"][:16]+"-"+item["renderedSha256"][:12]+"-*.json"
    versions=sorted((HOME/"layout"/sid).glob(prefix),key=lambda f:f.stat().st_mtime_ns)
    if not versions:
        raise ValueError(f"{sid}: missing local desktop and mobile capture for this exact reviewed version")
    path=versions[-1]
    report=read(path)
    assert report["contentEvidence"]==item["evidence"]
    sizes=report["sizes"]
    assert all(not r["duplicateIDs"] and r["rootOverflow"]==0 and all(x["targets"]==1 for x in r["toc"]) for r in sizes)
    item["technicalSha256"]=sizes[0]["technicalSha256"]
    item["layoutEvidence"]=path.relative_to(HOME).as_posix()


def target_exceptions(proof):
    """Retain a previously opened, identical external URL when a repeat is rate-limited."""
    matches = []
    problems = [t for t in proof["targetChecks"] if t.get("status")!=200 or t.get("fragmentFound") is False]
    for t in problems:
        rechecks=HOME/"target-rechecks.json"
        actual=read(rechecks).get(t["target"]) if rechecks.exists() else None
        if actual and actual["date"][:10]==proof["captured"][:10] and actual["status"]==200 and t.get("fragmentFound") is not False:
            matches.append({"target":t["target"],"initialResult":t.get("status") or t.get("error"),"successfulSameDayRequest":"target-rechecks.json","method":actual["client"]})
            continue
        if t.get("status")!=429 or urlsplit(t["target"]).hostname=="009compliance.com":
            raise ValueError(f"Unverified link: {t}")
        alternate = None
        for f in (HOME/"evidence").glob("*/*.json"):
            old = read(f)
            if old["captured"][:10]!=proof["captured"][:10]: continue
            if any(r["target"]==t["target"] and r.get("status")==200 and r.get("fragmentFound") is not False for r in old["targetChecks"]):
                alternate = f.relative_to(HOME).as_posix()
                break
        if not alternate: raise ValueError(f"No successful same-day check of {t['target']}")
        matches.append({"target":t["target"],"repeatedFetch":429,"successfulSameDayRequest":alternate})
    return matches


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("decisions", type=Path, help="Reviewer-authored array; one decision and evidence path per entry.")
    args = cli.parse_args()
    ledgerfile = HOME / "review-ledger.json"
    ledger = read(ledgerfile)
    rows = review_rows()
    for decision in read(args.decisions):
        sid = decision.pop("id")
        path = HOME / decision["evidence"]
        proof = read(path)
        assert proof["stableID"] == sid and proof["route"] == rows[sid]["intended_url"]
        assert decision["verdict"] in ("accepted","correction required","held")
        for key in ("sources", "dealerRead", "commercial", "findings", "recheck"):
            if key not in decision:
                raise ValueError(f"Missing independent review field {key}")
        if decision["verdict"] == "accepted":
            assert proof["status"] == 200 and proof["sitemapOccurrences"] == 1
            checks = proof["checks"]
            assert not re.search(r"£1,?000(?![\d,])", proof.get("visibleText", "")), f"{sid}: reserved standalone amount in editorial text"
            lengths = {key: len(checks[key]) for key in ("title", "description")}
            assert 1 <= lengths["title"] <= 60 and 1 <= lengths["description"] <= 155, f"{sid}: {lengths}"
            decision["metadataCharacters"] = lengths
            assert checks["byline"] == "By 009 Compliance" and checks["canonical"] == ["https://009compliance.com"+proof["route"]]
            assert checks["metrics"]["readMoreUnique"] == 3 and checks["schemaChecks"]["faqMatches"] and checks["schemaChecks"]["organisationAuthor"]
            transient=target_exceptions(proof)
            if transient: decision["transientTargetChecks"]=transient
        title = proof["checks"]["h1"][0] if sid.startswith("G") else rows[sid]["original_title"]
        page = ledger["pages"].setdefault(sid, {"title": title, "route": proof["route"], "history": []})
        mapped = decision.pop("mapped", [])
        item = {**{k:proof[k] for k in ("sourceSha256","renderedSha256")},
                "timestamp":datetime.now(timezone.utc).isoformat(),"words":proof["checks"]["metrics"]["words"],**decision}
        if item["verdict"]=="accepted": attach_layout(item,sid)
        if not any(h.get("evidence") == item["evidence"] and h.get("verdict") == item["verdict"]
                   and h.get("technicalSha256") == item.get("technicalSha256") for h in page["history"]):
            page["history"].append(item)
        for mid, note in mapped:
            if item["verdict"] != "accepted": raise ValueError("A corrected final destination is required.")
            bind(ledger, mid, sid, item)
            ledger["mappedRows"][mid]["finalDecision"] = note
        write(ledgerfile, ledger)


if __name__ == "__main__":
    main()
