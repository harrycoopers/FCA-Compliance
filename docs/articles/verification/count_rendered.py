from pathlib import Path
import json, re, sys, collections, urllib.parse as url, os, concurrent.futures
import requests
from playwright.sync_api import sync_playwright
from keyword_variants import planned_forms

base, folder = sys.argv[1].rstrip("/"), Path(sys.argv[2])
folder.mkdir(exist_ok=True, parents=True)
origin = "https://009compliance.com"
plan = json.loads(
    Path(sys.argv[3] if len(sys.argv) > 3 else "docs/articles/keyword-plan.json").read_text(
        "utf-8-sig"
    )
)
tracker = json.loads(Path("docs/articles/tracker.json").read_text("utf-8-sig"))
guides = set(json.loads(Path("config/guide-content.json").read_text("utf-8-sig")))
norm = lambda s: " ".join(s.split())


def canonical(href):
    uri = url.urlsplit(href)
    return url.urlunsplit(
        (uri.scheme, uri.netloc.lower(), uri.path or "/", uri.query, uri.fragment)
    )


def count_words(text):
    return len(re.findall(r"[^\W_]+(?:['\u2019\-\u2011][^\W_]+)*", text, re.U))


def words_at(text, s):
    return len(
        re.findall(
            r"(?<!\w)" + re.escape(norm(s.replace("\u2019", "'"))) + r"(?!\w)",
            norm(text.replace("\u2019", "'")),
            re.I | re.U,
        )
    )


def clean_links(ls):
    return [dict(a, href=canonical(url.urljoin(origin + "/", a["href"]))) for a in ls]


js = r"""() => {
  const norm=s=>s.replace(/\s+/g,' ').trim();
  const selectors='h1,h2,h3,h4,h5,h6,p,li,th,td,caption,figcaption,summary,dt,dd';
  const visible=e=>{const style=getComputedStyle(e);return style.display!=='none'&&style.visibility!=='hidden'&&e.getClientRects().length>0};
  const article=document.querySelector('main article.dealer-article');
  const excludes='nav,aside,time,[data-nosnippet],[data-read-more],[hidden],[aria-hidden="true"],.guide-byline,.gx-meta,script,style';
  const blocks=[...article.querySelectorAll(selectors)].filter(e=>!e.closest(excludes) && visible(e) && !e.parentElement.closest(selectors))
      .map(e=>({type:e.tagName,text:norm(e.innerText),inMarker:!!e.closest('[data-editorial]'),context:e.closest('section')?.id||'opening'}));
  const links=(es)=>[...es].filter(visible).map(a=>({href:a.getAttribute('href'),anchor:norm(a.innerText),context:a.closest('section')?.id||a.closest('nav')?.getAttribute('aria-label')||''}));
  const a=[...article.querySelectorAll('a[href]')].filter(e=>!e.closest(excludes)&&visible(e));
  const allSchemas=[...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(x=>{const v=JSON.parse(x.textContent);return Array.isArray(v)?v:v['@graph']||[v]});
  return {
    title:document.title,description:document.querySelector('meta[name=description]')?.content,
    canonical:[...document.querySelectorAll('link[rel=canonical]')].map(a=>a.href),
    robots:[...document.querySelectorAll('meta[name="robots"],meta[name="googlebot"],meta[name="bingbot"]')].map(e=>[e.name,e.content]),
    h1:[...document.querySelectorAll('h1')].map(e=>norm(e.innerText)),opening:norm(article.querySelector('header .gx-answer p').innerText),
    byline:norm(article.querySelector('.guide-byline').innerText),date:article.querySelector('time')?.dateTime,
    faqs:[...article.querySelectorAll('#questions h3')].map(e=>[norm(e.innerText),norm(e.nextElementSibling.innerText)]),
    currentBreadcrumb:article.querySelector('header nav [aria-current="page"]')?.textContent.trim(),breadcrumbGroup:article.querySelector('header nav a[href^="/articles#"]')?.getAttribute('href'),schemas:allSchemas.filter(x=>['Article','BreadcrumbList','FAQPage'].includes(x['@type'])),blocks,
    markerText:[...article.querySelectorAll('[data-editorial]')].map(e=>norm(e.innerText)).join(' '),
    countedLinks:links(a),readMore:links(article.querySelectorAll('[data-read-more] a[href]')),contents:links(article.querySelectorAll('.gx-toc a[href]')),
    navCounts:{globalHeader:document.querySelectorAll('body > header a[href]').length, footer:document.querySelectorAll('footer a[href]').length,
     articleBreadcrumb:article.querySelectorAll('header nav a[href]').length, contents:article.querySelectorAll('.gx-toc a[href]').length,
     templatePromotion:article.querySelectorAll('[data-nosnippet] a[href]').length,skipLink:document.querySelectorAll('a.skip-link[href]').length},
    invalidMarks:article.querySelectorAll('[data-editorial] [data-editorial], [hidden][data-editorial], [data-editorial] nav, [data-editorial] [data-nosnippet]').length
  }
}"""
allreports = []
with sync_playwright() as p:
    installed = Path(
        os.environ.get("CHROME_PATH", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
    )
    b = p.chromium.launch(
        executable_path=str(installed) if installed.is_file() else None, headless=True
    )
    ctx = b.new_context(viewport={"width": 1440, "height": 1000}, reduced_motion="reduce")
    ctx.route(
        "**/*",
        lambda r: (
            r.continue_()
            if url.urlsplit(r.request.url).netloc == url.urlsplit(base).netloc
            else r.abort()
        ),
    )
    page = ctx.new_page()
    for slug, kp in plan["articles"].items():
        route = "/articles/" + slug
        row = next(
            x
            for x in tracker
            if x["intended_url"] == route and x["original_title"] == kp["question"]
        )
        res = page.goto(base + route, wait_until="load")
        if res.status != 200:
            print("failed", route, res.status)
            continue
        data = page.evaluate(js)
        blocks = data.pop("blocks")
        text = " ".join(x["text"] for x in blocks if x["text"])
        marked = data.pop("markerText")
        missing = [x for x in blocks if not x["inMarker"]]
        data["boundary"] = {
            "extraVisibleBlocksOutsideMarkers": missing,
            "markersMatchIndependentVisibleText": norm(marked) == norm(text),
            "invalidMarkers": data.pop("invalidMarks"),
        }
        if norm(marked) != norm(text):
            print("boundary needs review", route, len(marked), len(text))
        words = count_words(text)
        terms = {}
        for family, variants in planned_forms(plan["shared"], kp, row["original_title"]).items():
            matches = {v: words_at(text, v) for v in variants}
            n = sum(matches.values())
            terms[family] = {"matches": matches, "total": n, "per1000": round(1000 * n / words, 2)}
        body = clean_links(data.pop("countedLinks"))
        more = clean_links(data.pop("readMore"))
        partitions = collections.Counter()
        hosts = collections.Counter()
        purpose = collections.Counter()
        for a in body:
            uri = url.urlsplit(a["href"])
            owned = uri.hostname == "009compliance.com"
            practical = owned and uri.path in plan["ownedPracticalHelp"]
            role = "owned practical help" if practical else "other owned" if owned else "external"
            a.update(
                {
                    "host": uri.hostname,
                    "purpose": role,
                    "relatedArticle": owned
                    and (uri.path in guides or uri.path.startswith("/articles/")),
                }
            )
            a["serviceCTA"] = owned and uri.path in [
                "/fca-authorisation-motor-dealers",
                "/motor-finance-for-dealerships",
                "/ccr009-return-assistance-motor-dealers",
                "/motor-dealer-compliance",
                "/contact",
                "/pricing",
            ]
            partitions[role] += 1
            hosts[uri.hostname] += 1
            if a["relatedArticle"]:
                purpose["relatedGuideOrArticle"] += 1
            if a["serviceCTA"]:
                purpose["serviceOrContactPricing"] += 1
        atr = [x for x in data["schemas"] if x.get("@type") == "Article"]
        br = [x for x in data["schemas"] if x.get("@type") == "BreadcrumbList"]
        fq = [x for x in data["schemas"] if x.get("@type") == "FAQPage"]
        data["schemaChecks"] = {
            "articleCount": len(atr),
            "organisationAuthor": any(
                x.get("author", {}).get("@type") == "Organization" for x in atr
            ),
            "breadcrumbs": len(br),
            "faqCount": len(fq),
            "faqMatches": len(fq) == 1
            and [[norm(e["name"]), norm(e["acceptedAnswer"]["text"])] for e in fq[0]["mainEntity"]]
            == data["faqs"],
        }
        data["metrics"] = {
            "words": words,
            "bodyLinks": len(body),
            "uniqueDestinations": len(set(a["href"] for a in body)),
            "ownedPracticalHelp": partitions["owned practical help"],
            "otherOwned": partitions["other owned"],
            "external": partitions["external"],
            "relatedGuidesArticles": purpose["relatedGuideOrArticle"],
            "serviceOrContactPricing": purpose["serviceOrContactPricing"],
            "hosts": dict(hosts),
            "faqs": len(data["faqs"]),
            "readMore": len(more),
            "readMoreUnique": len(set(a["href"] for a in more)),
            "primaryTerm": kp["primary"],
            "primary": terms[kp["primary"]]["total"],
            "brand": terms["009 Compliance"]["total"],
        }
        data.update(
            {
                "id": row["stable_id"],
                "route": route,
                "status": res.status,
                "xRobotsTag": res.headers.get("x-robots-tag"),
                "terms": terms,
                "links": body,
                "readMore": more,
            }
        )
        allreports.append(data)
        (folder / (row["stable_id"] + "-visible.txt")).write_text(
            "\n\n".join(x["type"] + " " + x["text"] for x in blocks if x["text"]), encoding="utf-8"
        )
    ctx.close()
    b.close()


def dest_probe(target):
    u = url.urlsplit(target)
    internal = u.netloc == "009compliance.com"
    path = (u.path or "/") + ("?" + u.query if u.query else "")
    addr = (base + path) if internal else url.urldefrag(target)[0]
    try:
        with requests.get(
            addr, timeout=18, headers={"User-Agent": "009 Compliance editorial verification"}
        ) as r:
            status = r.status_code
            frag = url.unquote(u.fragment)
            fragfound = not frag or (
                bool(
                    re.search(r'(?:id|name)\s*=\s*["\']' + re.escape(frag) + r'["\']', r.text, re.I)
                )
                if "html" in r.headers.get("Content-Type", "")
                else None
            )
            return {
                "target": target,
                "status": status,
                "finalURL": r.url.replace(base, origin) if internal else r.url,
                "redirects": [v.status_code for v in r.history],
                "fragmentFound": fragfound,
            }
    except Exception as e:
        return {"target": target, "error": str(e)[:160]}


targets = sorted({a["href"] for pg in allreports for a in pg["links"] + pg["readMore"]})
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    checks = list(pool.map(dest_probe, targets))
dest = collections.Counter()
anchors = collections.Counter()
for pg in allreports:
    for a in pg["links"]:
        dest[a["href"]] += 1
        anchors[a["anchor"]] += 1
(folder / "metrics.json").write_text(
    json.dumps(
        {
            "pages": allreports,
            "urlChecks": checks,
            "destinations": dest.most_common(),
            "anchors": anchors.most_common(),
        },
        ensure_ascii=False,
        indent=2,
    ),
    encoding="utf-8",
)
for x in allreports:
    print(x["id"], x["metrics"], x["schemaChecks"], x["boundary"])
print("Issues", [x for x in checks if x.get("status") != 200 or x.get("fragmentFound") == False])
