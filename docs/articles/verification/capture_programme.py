"""Capture evidence for individual article reviews. This script does not confer editorial approval."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import time
from urllib.error import URLError
from urllib.request import urlopen
from urllib.parse import urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "docs/articles/verification"
ARTICLE_DOCS = ROOT / "docs/articles"


def digest(data):
    return sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def fetch_local_sitemap(base):
    if urlsplit(base).hostname not in ("127.0.0.1", "localhost", "::1"):
        raise ValueError("Programme verification requires a local preview.")
    for attempt in range(3):
        try:
            with urlopen(base + "/sitemap.xml", timeout=15) as response:
                return ElementTree.fromstring(response.read())
        except URLError:
            if attempt == 2:
                raise
            time.sleep(.6)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="+")
    parser.add_argument("--base", default="http://127.0.0.1:4187")
    parser.add_argument("--plan", type=Path)
    parser.add_argument("--manifest", type=Path, help="Write the exact evidence path observed during this replay.")
    args = parser.parse_args()
    requested = set(args.ids)
    selected = {r["stable_id"]: r for r in read(ARTICLE_DOCS / "tracker.json") if r["stable_id"] in requested}
    if sorted(selected) != sorted(requested):
        raise ValueError("One or more requested IDs do not exist.")
    shared_plan = read(ARTICLE_DOCS / "keyword-plan.json")
    article_plans = {}
    plans = [args.plan] if args.plan else [ARTICLE_DOCS / "keyword-plan.json", *sorted((ARTICLE_DOCS / "batches").glob("*plan.json"))]
    for plan in plans:
        for slug, info in read(plan).get("articles", {}).items():
            if any(row["intended_url"] == "/articles/" + slug and row["original_title"] == info["question"] for row in selected.values()):
                article_plans[slug] = info
    if len(article_plans) != len(selected):
        raise ValueError("Missing exact-question term plan or guide route supplied.")
    temp = Path(tempfile.gettempdir()) / "009-article-independent-verify" / ("programme-" + min(selected) + "-" + max(selected))
    temp.mkdir(parents=True, exist_ok=True)
    plan = dict(shared_plan, articles=article_plans)
    dump(temp / "terms.json", plan)
    subprocess.run([sys.executable, "-X", "utf8", "-B", str(OUTPUT / "count_rendered.py"), args.base, str(temp), str(temp / "terms.json")], cwd=ROOT, check=True)
    count = read(temp / "metrics.json")
    if len(count["pages"]) != len(selected):
        raise ValueError("Preview returned fewer published articles than requested.")
    sitemap = fetch_local_sitemap(args.base)
    urls = [n.text for n in sitemap.findall(".//{*}loc")]
    manifest = {}
    for pg in count["pages"]:
        sid = pg["id"]
        slug = pg["route"].split("/")[-1]
        source = ROOT / "config" / "articles" / (slug + ".json")
        visible_path = temp / (sid + "-visible.txt")
        visible = visible_path.read_text(encoding="utf-8")
        version = digest(source.read_bytes())
        scope = {k: pg[k] for k in ["h1","opening","byline","date","title","description","canonical","robots","xRobotsTag","schemaChecks","links","readMore","faqs","terms","metrics","currentBreadcrumb","breadcrumbGroup"]}
        render = digest(json.dumps([visible,scope], ensure_ascii=False, sort_keys=True).encode("utf-8"))
        destinations = {a["href"] for a in pg["links"] + pg["readMore"]}
        proof = {
            "stableID": sid,
            "captured": datetime.now(timezone.utc).isoformat(),
            "route": pg["route"],
            "sourceSha256": version,
            "renderedSha256": render,
            "visibleText": visible,
            "sitemapOccurrences": urls.count("https://009compliance.com" + pg["route"]),
            "sitemapCountAtReview": len(urls),
            "status": pg["status"],
            "checks": scope,
            "editorialScope": pg["boundary"],
            "excludedLinkCounts": pg["navCounts"],
            "targetChecks": [v for v in count["urlChecks"] if v["target"] in destinations],
        }
        destination = OUTPUT / "evidence" / sid / (version[:16] + "-" + render[:12] + ".json")
        if not destination.exists():
            dump(destination, proof)
        elif "visibleText" not in (previous := read(destination)):
            previous["visibleText"] = visible
            dump(destination, previous)
        manifest[sid] = destination.relative_to(OUTPUT).as_posix()
        print(sid, destination.relative_to(ROOT), str(visible_path))
    if args.manifest:
        dump(args.manifest, manifest)


if __name__ == "__main__":
    main()
