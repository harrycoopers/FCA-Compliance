"""Stable per-route source fingerprints. All byte and JSON digests are SHA-256."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def review_rows():
    articles = ROOT / "docs/articles"
    rows = {row["stable_id"]: row for row in read(articles / "tracker.json")}
    for slug, page in read(articles / "batches/mapped-guides-plan.json")["guides"].items():
        if page["id"] not in rows:
            if not page["id"].startswith("G"):
                raise ValueError(f"Unrecognised supplementary guide ID {page['id']}")
            rows[page["id"]] = {"stable_id": page["id"], "intended_url": "/" + slug, "original_title": page["question"]}
    return rows


def canonical_json(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def guide_source(route):
    config = ROOT / "config"
    guides = read(config / "guide-content.json")
    guide = guides[route]
    experience = read(config / "guide-experience.json")
    position = list(guides).index(route)
    offers = read(config / "guide-offer-links.json")
    placement = experience["guides"].get(route, {})
    download_names = placement.get("downloads", {}).values()
    downloads = read(config / "downloads.json")["files"]
    group = guide["group"]
    sections = {
        "guide-content.json": guide,
        "guide-links.json": read(config / "guide-links.json").get(route),
        "seo-pages.json": read(config / "seo-pages.json").get(route),
        "guide-experience.json": {"placement":placement,"isOfferGuide": route in experience["offerGuides"],
                                 "help":experience["help"].get(group,experience["help"]["ongoing"])},
        "guide-offer-links.json": {"anchor":offers["anchors"][position % len(offers["anchors"])],
                                   "bannerExcluded":route in offers["bannerExcluded"]},
        "downloads.json": {k: downloads[k] for k in download_names}
    }
    # The programme can add route-keyed source/placement registries without
    # invalidating other guides. Avoid capturing old generated baseline hashes.
    for path in sorted(config.glob("*.json")):
        if path.name in sections or path.name in ("guide-visible-hashes.json","asset-manifest.json"): continue
        obj = read(path)
        if isinstance(obj,dict) and route in obj: sections[path.name]=obj[route]
        elif isinstance(obj,dict) and isinstance(obj.get("guides"),dict) and route in obj["guides"]:
            sections[path.name]=obj["guides"][route]
    return digest(canonical_json(sections))


def source_hash(route):
    if route.startswith("/articles/"):
        filename=route.split("/")[-1]+".json"
        return digest((ROOT/"config/articles"/filename).read_bytes())
    return guide_source(route)
