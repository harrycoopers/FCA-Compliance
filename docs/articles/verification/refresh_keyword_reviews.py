"""Rebind accepted reviews after a measurement-only correction, refusing changes to any actual page or its decisions."""
import argparse
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone

import requests

from keyword_variants import planned_forms
from record_review import HOME, write
from review_versions import ROOT, canonical_json, digest, read, source_hash


def capture(name, ids, base, args, log):
    if not ids:
        return
    subprocess.run([sys.executable, "-X", "utf8", "-B", str(HOME / name), *sorted(ids),
                    "--base", base, *map(str, args)], cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, check=True)


def selected_pages():
    ledger = read(HOME / "review-ledger.json")
    docs = ROOT / "docs/articles"
    common = read(docs / "keyword-plan.json")
    row_ids = {row["original_title"]:row["stable_id"] for row in read(docs/"tracker.json")}
    plans = {}
    for source in [docs / "keyword-plan.json", *sorted((docs / "batches").glob("*-plan.json"))]:
        plan = read(source)
        for item in [*plan.get("articles", {}).values(), *plan.get("guides", {}).values()]:
            key = item.get("id") or row_ids[item["question"]]
            plans[key] = item
    candidates = {}
    for sid, page in ledger["pages"].items():
        signed = page["history"][-1]
        if signed["verdict"] != "accepted" or source_hash(page["route"]) != signed["sourceSha256"]:
            continue
        old = read(HOME / signed["evidence"])
        forms = planned_forms(common["shared"], plans[sid], page["title"])
        if any(set(v) != set(old["checks"]["terms"][key]["matches"]) for key, v in forms.items()):
            candidates[sid] = signed
    return ledger, candidates


def verify_replacement(old, new, signature):
    assert old["sourceSha256"] == new["sourceSha256"] == source_hash(new["route"])
    assert signature == old["signed"]["technicalSha256"]
    assert old["checks"]["metrics"]["words"] == new["checks"]["metrics"]["words"]
    for key in old["checks"]:
        if key not in ("terms", "metrics"):
            assert old["checks"][key] == new["checks"][key], key
    assert {k:v for k,v in old["checks"]["metrics"].items() if k!="primary"} == {k:v for k,v in new["checks"]["metrics"].items() if k!="primary"}
    if "visibleText" in old:
        assert old["visibleText"] == new["visibleText"]
    else:
        # The first frozen evidence stored the hash of the entire visible text rather than duplicating the text file.
        payload = [new["visibleText"],old["checks"]]
        candidate = json.dumps(payload, ensure_ascii=False, sort_keys=True).encode("utf-8") if new["route"].startswith("/articles/") else canonical_json(payload)
        assert digest(candidate) == old["renderedSha256"]
    for key, family in old["checks"]["terms"].items():
        for form,n in family["matches"].items():
            assert new["checks"]["terms"][key]["matches"][form] == n, (key, form)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--out", type=Path, required=True)
    cli.add_argument("--apply", action="store_true", help="Record only independently measured, content-identical reviewed versions.")
    args = cli.parse_args()
    ledger, candidates = selected_pages()
    temp = Path(tempfile.mkdtemp(prefix="009-keyword-recheck-"))
    print("Capturing",len(candidates),"previously signed, affected pages.",temp,flush=True)
    articles = [sid for sid in candidates if ledger["pages"][sid]["route"].startswith("/articles/")]
    guides = sorted(set(candidates)-set(articles))
    decisions = []
    results = {}
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0)); port=sock.getsockname()[1]
    origin = "http://127.0.0.1:" + str(port)
    env = {**os.environ, "DEV_DB_PATH":str(temp/"audit.sqlite"), "DEV_PORT":str(port)}
    with (temp/"server.log").open("w",encoding="utf8") as srv, (temp/"captures.log").open("w",encoding="utf8") as log:
        server = subprocess.Popen(["node","scripts/dev-server.cjs"],cwd=ROOT,env=env,stdout=srv,stderr=srv)
        try:
            for _ in range(50):
                try:
                    requests.get(origin+"/articles",timeout=2).raise_for_status(); break
                except requests.RequestException:
                    if server.poll() is not None: raise RuntimeError(srv.name)
                    time.sleep(.3)
            else: raise RuntimeError("Local replay origin unavailable.")
            observed = {}
            for script, ids, extras in [("capture_programme.py",articles,[]),("capture_guides.py",guides,["--plan", ROOT/"docs/articles/batches/mapped-guides-plan.json"])]:
                if not ids: continue
                manifest=temp/(script+".json")
                capture(script,ids,origin,[*extras,"--manifest",manifest],log)
                observed.update(read(manifest))
            if observed:
                combined=temp/"all.json";write(combined,observed); tech=temp/"tech.json"
                capture("capture_layout.py",observed,origin,["--manifest",combined,"--technical-manifest",tech],log)
                technical=read(tech)
            for sid, proof in observed.items():
                signed=candidates[sid]; old=read(HOME/signed["evidence"]); new=read(HOME/proof)
                verify_replacement({**old,"signed":signed},new,technical[sid]["technicalSha256"])
                changed={key:{"before":old["checks"]["terms"][key], "after":family}
                         for key,family in new["checks"]["terms"].items() if old["checks"]["terms"][key]!=family}
                results[sid]={"prior":signed["evidence"],"current":proof,"terms":changed,
                              "previousPrimary":old["checks"]["metrics"]["primary"],"recountedPrimary":new["checks"]["metrics"]["primary"]}
                maps=[[mid,value["finalDecision"]] for mid,value in ledger["mappedRows"].items() if value.get("reviewHost")==sid]
                decisions.append({"id":sid,"evidence":proof,"verdict":"accepted","reviewKind":"measurement-only",
                    "previousEvidence":signed["evidence"],"measurementCorrection":"keyword-method-2026-11-25.json",
                    "dealerRead":signed["dealerRead"],"sources":signed["sources"],"commercial":signed["commercial"],"findings":[],
                    "recheck":"Independent live replay and strict comparison of visible copy, exact past literal counts, byline, head, schema, link placements, FAQ, word denominator, all non-primary metrics, source hash and both viewport signatures. Only the declared literal variant inventory and its derived totals changed.",
                    "mapped":maps})
        finally:
            server.terminate();server.wait(timeout=12)
    result={"date":datetime.now(timezone.utc).isoformat(),"comparison":"Reopened loopback pages and all body/read-more targets; immutable old evidence, exact prior literals, layout, content and decisions checked before rebinding.","pages":results}
    args.out.parent.mkdir(parents=True,exist_ok=True)
    write(args.out,result)
    if decisions and args.apply:
        current=read(HOME/"review-ledger.json")
        for d in decisions:
            assert current["pages"][d["id"]]["history"][-1]["evidence"]==d["previousEvidence"],d["id"]
        decision_file=temp/"decisions.json";write(decision_file,decisions)
        subprocess.run([sys.executable,"-X","utf8","-B",str(HOME/"record_review.py"),str(decision_file)],cwd=ROOT,check=True)
    print("Verified",len(results),"measurement-only replacements.",flush=True)


if __name__ == "__main__":
    main()
