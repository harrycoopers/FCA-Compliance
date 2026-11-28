"""Check the rendered article hub against the numbered editorial source rows at both viewport sizes."""
import argparse
import asyncio
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.async_api import async_playwright

from review_versions import ROOT, read


def reference():
    articles = {}
    for source in (ROOT / "config/articles").glob("*.json"):
        article = read(source)
        if article["status"] == "published":
            articles[article["title"]] = (article["group"], "/articles/" + source.stem)
    expected = []
    hidden = []
    for row in read(ROOT / "docs/articles/tracker.json"):
        title = row["original_title"]
        if title in articles:
            group, route = articles[title]
            expected.append(dict(id=row["stable_id"], group=group, section=row["subheading"], title=title, route=route))
        else:
            hidden.append(title)
    if len(expected) != len(articles):
        raise ValueError("The local registry contains an unrecognised or duplicate original title")
    return expected, hidden


async def run(base):
    expected, hidden = reference()
    checks = []
    async with async_playwright() as runtime:
        installed = Path(os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe"))
        browser = await runtime.chromium.launch(executable_path=str(installed) if installed.exists() else None)
        for width, height in ((1440, 1000), (390, 844)):
            page = await browser.new_page(viewport=dict(width=width, height=height), reduced_motion="reduce")
            await page.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc == urlsplit(base).netloc else route.abort())
            resp = await page.goto(base + "/articles", wait_until="load")
            actual = await page.locator("main").evaluate(r"""main => {
                const norm = s => s.trim().replace(/\s+/g, " ");
                const compact = el => ({x:el.getBoundingClientRect().x, width:el.getBoundingClientRect().width, height:el.getBoundingClientRect().height});
                const groups = [...main.querySelectorAll("section.hub-category")].map(section => ({
                    id:section.id, name:norm(section.querySelector("h2").innerText),
                    labelled:document.getElementById(section.getAttribute("aria-labelledby"))===section.querySelector("h2"),
                    sections:[...section.querySelectorAll("h3")].map(heading => ({
                        name:norm(heading.innerText), size:compact(heading),
                        cards:[...heading.parentElement.querySelectorAll("a[href]")].map(a => ({
                            title:norm(a.querySelector(".hub-row-title").innerText), route:a.getAttribute("href"),
                            size:compact(a)
                        }))
                    }))
                }));
                const shortcuts=[...main.querySelectorAll("nav a[href^='#']")].map(a=>a.hash.slice(1));
                const ids=[...main.querySelectorAll("[id]")].map(x=>x.id);
                return {groups,shortcuts,duplicateIds:ids.filter((id,i)=>ids.indexOf(id)!==i),allText:norm(main.textContent),
                    allCards:main.querySelectorAll("a[href^='/articles/']").length,
                    overflow:document.documentElement.scrollWidth - innerWidth,
                    canonical:document.querySelector("link[rel=canonical]")?.href,
                    robots:document.querySelector("meta[name=robots]")?.content};
            }""")
            flat = [(g["id"], sub["name"], c["title"], c["route"]) for g in actual["groups"] for sub in g["sections"] for c in sub["cards"]]
            wanted = [(r["group"], r["section"], r["title"], r["route"]) for r in expected]
            source_groups = list(dict.fromkeys(r["group"] for r in expected))
            stray = [t for t in hidden if t in actual["allText"]]
            errors = []
            if flat != wanted or actual["allCards"] != len(expected):
                errors.append("Published links, titles, subgroup or source order mismatch")
            if actual["shortcuts"] != source_groups or any(not g["labelled"] for g in actual["groups"]):
                errors.append("Category link or accessible category label mismatch")
            for g in actual["groups"]:
                want_sections = list(dict.fromkeys(r["section"] for r in expected if r["group"] == g["id"]))
                if [s["name"] for s in g["sections"]] != want_sections:
                    errors.append("Subheading mismatch for " + g["id"])
                for sub in g["sections"]:
                    for box in [sub["size"], *[c["size"] for c in sub["cards"]]]:
                        if box["width"] < 150 or box["x"] < 0 or box["x"] + box["width"] > width + 1 or box["height"] <= 0:
                            errors.append("Clipped or collapsed heading/card in " + sub["name"])
                            break
            if resp.status != 200 or actual["canonical"] != "https://009compliance.com/articles" or "noindex" in (actual["robots"] or "").lower():
                errors.append("Hub status, indexing or canonical failed")
            if stray or actual["overflow"] or actual["duplicateIds"]:
                errors.append("Unpublished text, horizontal overflow or duplicate element ID")
            del actual["allText"]
            checks.append(dict(width=width, height=height, status=resp.status, errors=errors, unpublishedTitleMatches=stray, **actual))
            await page.close()
        await browser.close()
    return dict(checked=datetime.now(timezone.utc).isoformat(), published=len(expected), sourceOrder=[r["id"] for r in expected], unpublishedTitleProbes=len(hidden), viewports=checks)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--base", default="http://127.0.0.1:4187")
    args.add_argument("--out", type=Path, required=True)
    opts = args.parse_args()
    if urlsplit(opts.base).hostname not in ("127.0.0.1", "localhost", "::1"):
        raise SystemExit("Use a loopback preview origin.")
    result = asyncio.run(run(opts.base))
    opts.out.parent.mkdir(parents=True, exist_ok=True)
    opts.out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(result["published"], [(row["width"], row["allCards"], row["errors"]) for row in result["viewports"]])
    raise SystemExit(int(any(row["errors"] for row in result["viewports"])))
