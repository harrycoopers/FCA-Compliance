"""Check rendered links, route isolation and canonical sitemap membership on a local preview."""

import argparse
import collections
import concurrent.futures
import datetime
import json
import pathlib
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import xml.etree.ElementTree as ET
from html.parser import HTMLParser


ROOT = pathlib.Path(__file__).resolve().parents[3]
ORIGIN = "https://009compliance.com"
UTILITIES = ["/login", "/register", "/forgot-password", "/verify-email-notice"]


class Document(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.links = []
        self.canonicals = []
        self.robots = {}

    def handle_starttag(self, tag, attributes):
        a = dict(attributes)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "a":
            if a.get("name"):
                self.ids.add(a["name"])
            if a.get("href"):
                self.links.append(a["href"].strip())
        if tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonicals.append(a.get("href"))
        if tag == "meta" and (a.get("name") or "").lower() in {"robots", "googlebot", "bingbot"}:
            self.robots[a["name"].lower()] = a.get("content") or ""


class LocalRedirects(urllib.request.HTTPRedirectHandler):
    def __init__(self, base):
        self.base = urllib.parse.urlsplit(base).netloc

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).netloc != self.base:
            raise ValueError("Local URL redirects off the preview: " + newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def read(base, path, method="GET"):
    opener = urllib.request.build_opener(LocalRedirects(base))
    req = urllib.request.Request(base + path, method=method, headers={"User-Agent": "009-local-editorial-review"})
    try:
        res = opener.open(req, timeout=20)
    except urllib.error.HTTPError as exc:
        res = exc
    with res:
        content_type = res.headers.get_content_type()
        doc = Document()
        text = ""
        if content_type in {"text/html", "application/xml", "text/xml", "text/plain"}:
            text = res.read().decode("utf-8-sig")
        if content_type == "text/html":
            doc.feed(text)
        return res.status, res.url.removeprefix(base), doc, res.headers, text


def local_target(base, page, href):
    absolute = urllib.parse.urlsplit(urllib.parse.urljoin(base + page, href))
    if absolute.scheme not in {"http", "https"}:
        return None
    if absolute.netloc not in {urllib.parse.urlsplit(base).netloc, "009compliance.com", "www.009compliance.com"}:
        return None
    route = absolute.path or "/"
    if absolute.query:
        route += "?" + absolute.query
    return route, urllib.parse.unquote(absolute.fragment).split(":~:text=", 1)[0]


def article_route(path):
    clean = urllib.parse.urlsplit(path).path.rstrip("/").lower()
    return clean == "/articles" or clean.startswith("/articles/")


def sitemap_locs(text):
    return [loc.text or "" for loc in ET.fromstring(text).findall(".//{*}loc")]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=pathlib.Path)
    parser.add_argument("--base", default="http://127.0.0.1:4187")
    args = parser.parse_args()
    base = args.base.rstrip("/")
    if urllib.parse.urlsplit(base).hostname not in {"127.0.0.1", "localhost", "::1"}:
        parser.error("Specify a loopback preview")
    guides_and_services = json.loads((ROOT / "config/seo-pages.json").read_text("utf-8-sig"))
    article_files = sorted((ROOT / "config/articles").glob("*.json"))
    published = {"/articles/" + p.stem for p in article_files if json.loads(p.read_text("utf-8-sig")).get("status") == "published"}
    tracker = json.loads((ROOT / "docs/articles/tracker.json").read_text("utf-8-sig"))
    unpublished = ({r["intended_url"] for r in tracker if (r.get("intended_url") or "").startswith("/articles/")}
                   | {"/articles/" + p.stem for p in article_files}) - published
    expected = set(guides_and_services) | published | {"/articles"}
    expected_absolute = {ORIGIN + p for p in expected}
    missing = []
    extra = []
    duplicates = []
    bad = []
    inbound = []
    fetched = {}
    sources = sorted(expected | set(UTILITIES))
    links = collections.defaultdict(list)
    status, _, _, _, xml = read(base, "/sitemap.xml")
    live = sitemap_locs(xml)
    on_disk = sitemap_locs((ROOT / "public/sitemap.xml").read_text("utf-8-sig"))
    if status != 200:
        bad.append({"target": "/sitemap.xml", "status": status})
    robots_status, _, _, _, robots_text = read(base, "/robots.txt")
    robots = urllib.robotparser.RobotFileParser()
    robots.parse(robots_text.splitlines())
    if robots_status != 200:
        bad.append({"target": "/robots.txt", "status": robots_status})
    for label, entries in (("HTTP sitemap", live), ("built sitemap", on_disk)):
        missing.extend((label, u) for u in sorted(expected_absolute - set(entries)))
        extra.extend((label, u) for u in sorted(set(entries) - expected_absolute))
        duplicates.extend((label, u, n) for u, n in collections.Counter(entries).items() if n > 1)

    def fetch(path):
        # A GET of the worksheet records a download event. HEAD exercises the same handler.
        return path, read(base, path, "HEAD" if path.startswith("/downloads/") else "GET")

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
        for path, response in pool.map(fetch, sources):
            fetched[path] = response
            code, final, doc, headers, _ = response
            if path in expected:
                directives = ",".join([*doc.robots.values(), *(headers.get_all("X-Robots-Tag") or [])]).lower()
                if code != 200 or final != path or doc.canonicals != [ORIGIN + path] or "noindex" in directives or "none" in directives:
                    bad.append({"source": path, "status": code, "final": final, "canonical": doc.canonicals, "robots": directives})
                for agent in ("Googlebot", "bingbot", "*"):
                    if not robots.can_fetch(agent, ORIGIN + path):
                        bad.append({"source": path, "disallowed_agent": agent})
            for href in doc.links:
                target = local_target(base, path, href)
                if target:
                    links[target].append(path)
                    if not article_route(path) and article_route(target[0]):
                        inbound.append({"source": path, "target": href})
        targets = sorted({p for p, _ in links} - fetched.keys())
        for path, response in pool.map(fetch, targets):
            fetched[path] = response
        for path, response in pool.map(fetch, sorted(unpublished)):
            if response[0] not in {404, 410}:
                bad.append({"expected_private": path, "status": response[0], "final": response[1]})
    for (path, fragment), pages in sorted(links.items()):
        code, final, doc, _, _ = fetched[path]
        if code >= 400 or (fragment and fragment.lower() != "top" and fragment not in doc.ids):
            bad.append({"target": path + ("#" + fragment if fragment else ""), "status": code, "final": final,
                        "missing_fragment": bool(fragment and fragment not in doc.ids), "sources": sorted(set(pages))})
    hub_links = set()
    for href in fetched["/articles"][2].links:
        target = local_target(base, "/articles", href)
        if target:
            hub_links.add(target[0])
    orphaned = sorted(published - hub_links)
    report = {
        "checked_utc": datetime.datetime.now(datetime.UTC).isoformat(), "base": base, "sitemap_urls": len(live),
        "registered_articles": len(published), "public_pages_checked": len(expected), "utility_routes": UTILITIES,
        "unpublished_urls_checked": sorted(unpublished), "robots_agents_checked": ["Googlebot", "bingbot", "*"],
        "internal_link_placements": sum(map(len, links.values())), "unique_destinations_including_fragments": len(links),
        "redirected_targets": {p: r[1] for p, r in fetched.items() if p != r[1]},
        "missing_sitemap": missing, "unexpected_sitemap": extra, "duplicate_sitemap": duplicates,
        "links_into_articles_from_outside": inbound, "articles_missing_from_hub": orphaned, "failures": bad,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({k: v if not isinstance(v, (dict, list)) else len(v) for k, v in report.items()}))
    return int(any((bad, inbound, missing, extra, duplicates, orphaned)))


if __name__ == "__main__":
    raise SystemExit(main())
