"""Check every outside public page with expanded navigation and reconcile the public hub with its sitemap."""
import argparse
import asyncio
from collections import Counter
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import time
from urllib.parse import urlsplit
from xml.etree import ElementTree
import requests
from playwright.async_api import async_playwright
from review_versions import ROOT,read

HERE=Path(__file__).resolve().parent
ORIGIN="https://009compliance.com"


async def inspect(base,urls,registry):
    outside=sorted({urlsplit(x).path for x in urls if not urlsplit(x).path.startswith("/articles")}|{"/login","/register","/forgot-password","/verify-email-notice","/independent-article-verification-missing"})
    output=[]
    async with async_playwright() as pw:
        installed=Path(os.environ.get("CHROME_PATH",r"C:\Program Files\Google\Chrome\Application\chrome.exe"))
        b=await pw.chromium.launch(executable_path=str(installed) if installed.exists() else None)
        for width,height in [(1440,1000),(390,844)]:
            ctx=await b.new_context(viewport={"width":width,"height":height},reduced_motion="reduce")
            await ctx.route("**/*",lambda r:r.continue_() if urlsplit(r.request.url).netloc==urlsplit(base).netloc else r.abort())
            sem=asyncio.Semaphore(3)
            async def visit(route):
                async with sem:
                    page=await ctx.new_page();page.set_default_timeout(7000)
                    row={"path":route,"width":width}
                    try:
                        resp=await page.goto(base+route,wait_until="load")
                        row["status"]=resp.status
                        def scan():
                            return page.locator('a[href]').evaluate_all("""as=>as.flatMap(a=>{const u=new URL(a.href);return (u.origin===location.origin||u.hostname==='009compliance.com')&&/^\\/articles(?:\\/|$)/.test(u.pathname)?[{destination:u.pathname,source:a.closest('header')?'header':a.closest('footer')?'footer':'body'}]:[]})""")
                        row["before"]=await scan()
                        if width>1000:
                            await page.locator('.gh__menu > a[href="/services"]').hover()
                            await page.locator('.gh__dropdown a').first.wait_for(state="visible")
                            row["expandedServices"]=await scan()
                            await page.locator('.guide-nav--desktop summary').hover()
                            await page.locator('.guide-nav--desktop .guide-nav__all').wait_for(state="visible")
                        else:
                            await page.locator('#mobileMenuBtn').click()
                            await page.locator('#mobileMenu .guide-nav--mobile summary').click()
                            await page.locator('.guide-nav--mobile .guide-nav__all').wait_for(state="visible")
                            row["mobileExpanded"]=await page.locator('#mobileMenuBtn').get_attribute("aria-expanded")
                        row["expandedGuides"]=await scan()
                    except Exception as e: row["error"]=str(e)[:200]
                    finally:await page.close()
                    return row
            output.extend(await asyncio.gather(*(visit(route) for route in outside)))
            await ctx.close()
        h=await b.new_page()
        await h.goto(base+"/articles",wait_until="domcontentloaded")
        card=await h.locator('main section.hub-category a[href^="/articles/"]').evaluate_all("as=>as.map(a=>[a.closest('section').id,a.getAttribute('href')])")
        await b.close()
    actual=Counter(r for g,r in card)
    return {"outsidePaths":outside,"viewportChecks":output,"hubLinks":card,
            "wrongCategory":[[g,r] for g,r in card if registry.get(r)!=g],"missingHubLinks":sorted(set(registry)-set(actual)),
            "duplicateHubLinks":[r for r,n in actual.items() if n!=1]}


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out",type=Path,required=True)
    a=ap.parse_args()
    with socket.socket() as s:
        s.bind(("127.0.0.1",0));port=s.getsockname()[1]
    base="http://127.0.0.1:"+str(port)
    temp=Path(tempfile.mkdtemp(prefix="009-visibility-check-"))
    registry={"/articles/"+f.stem:v["group"] for f in (ROOT/"config/articles").glob("*.json") if (v:=read(f))["status"]=="published"}
    env={**os.environ,"DEV_DB_PATH":str(temp/"audit.sqlite"),"DEV_PORT":str(port)}
    with (temp/"server.log").open("w",encoding="utf8") as log:
        child=subprocess.Popen(["node","scripts/dev-server.cjs"],cwd=ROOT,env=env,stdout=log,stderr=log)
        try:
            for _ in range(50):
                try:
                    res=requests.get(base+"/sitemap.xml",timeout=2);res.raise_for_status();break
                except requests.RequestException:
                    if child.poll() is not None:raise RuntimeError(log.name)
                    time.sleep(.3)
            else: raise RuntimeError("Isolated local renderer did not become ready.")
            urls=[n.text for n in ElementTree.fromstring(res.content).findall(".//{*}loc")]
            article_entries=[u for u in urls if urlsplit(u).path.startswith("/articles")]
            expected={ORIGIN+r for r in [*registry,"/articles"]}
            gaps={"missing":sorted(expected-set(article_entries)),"duplicates":[r for r,n in Counter(article_entries).items() if n!=1],"unexpected":sorted(set(article_entries)-expected)}
            result=asyncio.run(inspect(base,urls,registry))
            result.update(captured=datetime.now(timezone.utc).isoformat(),sitemapCount=len(urls),articleRegistry=registry,sitemapDiscrepancies=gaps,source="Fresh local registry loaded into the project's isolated development server; desktop 1440x1000 and mobile 390x844.")
            routes={r["intended_url"] for r in read(ROOT/"docs/articles/tracker.json") if (r.get("intended_url") or "").startswith("/articles/")}-set(registry)
            private=[]
            for r in sorted(routes):
                res=requests.get(base+r,allow_redirects=False,timeout=5)
                if res.status_code!=404 or "noindex" not in res.headers.get("x-robots-tag","").lower():private.append([r,res.status_code,res.headers.get("x-robots-tag")])
            result["unpublishedProbes"]=len(routes);result["unexpectedUnpublishedResponses"]=private
            errors=[r for r in result["viewportChecks"] if r.get("error") or r["before"] or r.get("expandedServices") or r.get("expandedGuides")]
            result["outsideErrorsOrVisibleLinks"]=errors
            a.out.parent.mkdir(parents=True,exist_ok=True)
            a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
            print(f"{len(registry)} articles; {len(urls)} sitemap entries; {len(result['outsidePaths'])} outside paths; {len(errors)} visibility errors; {len(private)} unexpected draft responses.")
            if errors or private or any(gaps.values()) or result["wrongCategory"] or result["missingHubLinks"] or result["duplicateHubLinks"]:raise SystemExit(1)
        finally:
            child.terminate(); child.wait(timeout=12)


if __name__=="__main__":main()
