"""Check desktop and mobile layout, section identifiers and first-screen answers on local rendered pages."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SCRIPT = """async html => {
    const article = document.querySelector('main article.dealer-article') || document.querySelector('main .gx');
    const opening = article.querySelector('header .guide-answer,header .gx-answer p:not(.gx-answer__label)');
    const ids = [...document.querySelectorAll('[id]')].map(el=>el.id);
    const duplicates = [...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))];
    const firstSentence = opening.innerText.match(/^.*?[.!?](?:\\s|$)/u)?.[0].trim() || opening.innerText.trim();
    const walker = document.createTreeWalker(opening,NodeFilter.SHOW_TEXT);
    const range = document.createRange(); range.selectNodeContents(opening);
    let consumed=0;
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(consumed+node.length>=firstSentence.length){range.setEnd(node,firstSentence.length-consumed);break;}
      consumed+=node.length;
    }
    const rect=range.getBoundingClientRect();
    const toc = [...article.querySelectorAll('.gx-toc a[href^="#"]')].map(a=>({href:a.hash,targets:ids.filter(id=>id===decodeURIComponent(a.hash.slice(1))).length}));
    const linksIntoArticles = [...document.querySelectorAll('a[href]')].filter(a=>new URL(a.href).pathname.startsWith('/articles')).length;
    const source=new DOMParser().parseFromString(html,'text/html');
    const editorialSource=source.querySelector('main article.dealer-article')||source.querySelector('main .gx');
    const components = {
      title:source.title,
      metadata:[...source.head.querySelectorAll('link[rel=canonical],meta[name=description],meta[name=robots],meta[name=googlebot],meta[name=bingbot]')].map(e=>[e.rel||e.name,e.getAttribute('href')||e.content]),
      schemas:[...source.querySelectorAll('script[type="application/ld+json"]')].map(s=>JSON.parse(s.textContent)),
      hierarchy:[...editorialSource.querySelectorAll('[id],h1,h2,h3,h4,th,td,caption,nav a[href],time,.guide-byline,a[href]')].map(e=>[e.tagName,e.id,e.getAttribute('href'),e.getAttribute('datetime'),e.getAttribute('scope'),e.getAttribute('aria-current'),e.matches('a,h1,h2,h3,h4,th,td,caption,time,.guide-byline')?e.textContent.trim().replace(/\\s+/g,' '):null]),
      menu:[...source.querySelectorAll('body >header a[href],footer a[href]')].map(a=>[a.getAttribute('href'),a.textContent.trim().replace(/\\s+/g,' ')])
    };
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(components))));
    const technicalSha256 = [...hash].map(n=>n.toString(16).padStart(2,'0')).join('');
    return {width:innerWidth,rootOverflow:document.documentElement.scrollWidth-innerWidth,firstSentence,
      technicalSha256,top:Math.round(rect.top),bottom:Math.round(rect.bottom),duplicateIDs:duplicates,toc,linksIntoArticles,
      visibleTables:[...article.querySelectorAll('table')].map(t=>({rows:t.rows.length,scrollArea:t.parentElement.scrollWidth,container:t.parentElement.clientWidth}))};
}"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids",nargs="+")
    parser.add_argument("--base",default="http://127.0.0.1:4187")
    parser.add_argument("--manifest",type=Path,help="Evidence paths from this same final replay.")
    parser.add_argument("--technical-manifest",type=Path,help="Record actual technical signatures from this local rendering.")
    args=parser.parse_args()
    origin=urlsplit(args.base)
    assert origin.hostname in ("localhost","127.0.0.1","::1")
    from review_versions import review_rows
    rows=review_rows()
    with sync_playwright() as p:
        chrome=Path(os.environ.get("CHROME_PATH",r"C:\Program Files\Google\Chrome\Application\chrome.exe"))
        browser=p.chromium.launch(executable_path=str(chrome) if chrome.exists() else None)
        results={sid:[] for sid in args.ids}
        for width,height in [(1440,1000),(390,844)]:
            ctx=browser.new_context(viewport={"width":width,"height":height},device_scale_factor=1,reduced_motion="reduce")
            ctx.route("**/*",lambda r: r.continue_() if urlsplit(r.request.url).netloc==origin.netloc else r.abort())
            page=ctx.new_page()
            for sid in args.ids:
                route=rows[sid]["intended_url"]
                response=page.goto(args.base+route,wait_until="load")
                if response.status!=200: raise RuntimeError(f"{sid}: {response.status}")
                metrics=page.evaluate(SCRIPT,response.text())
                results[sid].append(metrics)
            ctx.close()
        browser.close()
    technical={}
    for sid,runs in results.items():
        from review_versions import source_hash
        if args.manifest:
            manifest=json.loads(args.manifest.read_text(encoding="utf-8"))
            versions=[HERE/manifest[sid]]
        else:
            prefix=source_hash(rows[sid]["intended_url"])[:16]+"-*.json"
            versions=sorted((HERE/"evidence"/sid).glob(prefix),key=lambda p:p.stat().st_mtime_ns)
        evidence=json.loads(versions[-1].read_text(encoding="utf-8"))
        signature=runs[0]["technicalSha256"]
        if any(r["technicalSha256"]!=signature for r in runs): raise ValueError(f"{sid}: desktop and mobile markup disagree")
        path=HERE/"layout"/sid/(evidence["sourceSha256"][:16]+"-"+evidence["renderedSha256"][:12]+"-"+signature[:12]+".json")
        path.parent.mkdir(exist_ok=True,parents=True)
        result={"id":sid,"captured":datetime.now(timezone.utc).isoformat(),"contentEvidence":versions[-1].relative_to(HERE).as_posix(),"sizes":runs}
        if not path.exists(): path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        technical[sid]={"technicalSha256":signature,"layoutEvidence":path.relative_to(HERE).as_posix()}
        print(sid,[(r["width"],r["bottom"],r["rootOverflow"],r["duplicateIDs"],[v for v in r["toc"] if v["targets"]!=1]) for r in runs])
    if args.technical_manifest:
        args.technical_manifest.write_text(json.dumps(technical,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")


if __name__=="__main__":
    main()
