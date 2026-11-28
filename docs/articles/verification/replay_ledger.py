"""Reopen all locally published programme pages and compare the exact accepted versions and mapped decisions."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit
from review_versions import ROOT, read, source_hash

HERE=Path(__file__).resolve().parent


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base",default="http://127.0.0.1:4187")
    parser.add_argument("--out",type=Path,help="Optional destination for the final discrepancy report.")
    args=parser.parse_args()
    assert urlsplit(args.base).hostname in ("localhost","127.0.0.1","::1")
    ledger=read(HERE/"review-ledger.json")
    rows=read(ROOT/"docs/articles/tracker.json")
    article_files=sorted((ROOT/"config/articles").glob("*.json"))
    registry={"/articles/"+f.stem:a for f in article_files if (a:=read(f))["status"]=="published"}
    recognised={sid:pg for sid,pg in ledger["pages"].items()}
    entered={pg["route"] for pg in recognised.values() if pg["route"].startswith("/articles/")}
    standalones={r["stable_id"]:r["intended_url"] for r in rows if r["intended_url"] in registry and r["original_title"]==registry[r["intended_url"]]["title"]}
    guides=read(ROOT/"config/guide-content.json")
    guide_plan=ROOT/"docs/articles/batches/mapped-guides-plan.json"
    guide_ids={d["id"]:"/"+slug for slug,d in read(guide_plan)["guides"].items() if guides.get("/"+slug,{}).get("organisationByline")}
    ids=sorted(set(standalones)|set(guide_ids))
    temp=Path(tempfile.mkdtemp(prefix="009-independent-final-replay-"))
    observed={}
    def run(script,ids,extra):
        if ids:
            subprocess.run([sys.executable,"-X","utf8","-B",str(HERE/script),*sorted(ids),"--base",args.base,*map(str,extra)],cwd=ROOT,check=True)
    for which,script,group,extra in [("articles","capture_programme.py",standalones,[]),("guides","capture_guides.py",guide_ids,["--plan",guide_plan])]:
        partial=temp/(which+".json")
        run(script,group,[*extra,"--manifest",partial])
        if partial.exists(): observed.update(read(partial))
    merged=temp/"content.json"
    merged.write_text(json.dumps(observed),encoding="utf-8")
    tech=temp/"technical.json"
    run("capture_layout.py",ids,["--manifest",merged,"--technical-manifest",tech])
    technical=read(tech) if tech.exists() else {}
    stale=[]; unsigned=[]; fresh=[]
    current={}
    for sid in ids:
        if sid not in observed:
            stale.append({"id":sid,"reason":"No observed local page"});continue
        d=read(HERE/observed[sid]);layout=technical.get(sid)
        actual={k:d[k] for k in ("sourceSha256","renderedSha256")}
        actual["technicalSha256"]=layout["technicalSha256"] if layout else None
        current[sid]=actual
        signed=recognised.get(sid,{}).get("history",[])
        if not signed or signed[-1]["verdict"]!="accepted":
            unsigned.append(sid);continue
        expected=signed[-1]
        fields={k:{"expected":expected.get(k),"actual":v} for k,v in actual.items() if expected.get(k)!=v}
        lengths = {key: len(d["checks"][key]) for key in ("title", "description")}
        if not (1 <= lengths["title"] <= 60 and 1 <= lengths["description"] <= 155):
            fields["metadataOutsideReleaseLimits"] = lengths
        if d["sourceSha256"]!=source_hash(d["route"]):fields["sourceChangedDuringReplay"]=True
        if fields:stale.append({"id":sid,"reason":"Signature changed","fields":fields})
        else:fresh.append(sid)
    mapped=[]
    for mid,row in ledger["mappedRows"].items():
        host=row.get("reviewHost")
        if row.get("status")!="answered" or not host or host not in current or any(current[host][k]!=row.get(k) for k in current[host]):
            mapped.append(mid)
    untracked_guides=[route for route,g in guides.items() if g.get("organisationByline") and route not in guide_ids.values()]
    result={"base":args.base,"sourcesReopened":len(ids),"articleRegistry":len(registry),"revisedGuideRegistry":len(guide_ids),
            "fresh":fresh,"sourceOrRenderChanged":stale,"unsignedPages":unsigned,"mappedRowsPendingOrStale":mapped,
            "localArticleURLsMissingFromLedger":sorted(set(registry)-entered),"ledgerArticleURLsMissingFromRegistry":sorted(entered-set(registry)),
            "guideRoutesMissingTermPlan":untracked_guides,"observed":observed,"technical":technical}
    if args.out:
        args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k not in ("fresh","observed","technical")},indent=2))
    if any(result[k] for k in ("sourceOrRenderChanged","unsignedPages","mappedRowsPendingOrStale","localArticleURLsMissingFromLedger","ledgerArticleURLsMissingFromRegistry","guideRoutesMissingTermPlan")): sys.exit(1)


if __name__=="__main__": main()
