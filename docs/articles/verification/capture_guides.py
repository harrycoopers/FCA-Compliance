"""Measure an updated guide as a dealer, including opened FAQs and the complete visible tables."""
import argparse
from keyword_variants import planned_forms
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import tempfile
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree
import requests
from playwright.sync_api import sync_playwright
from review_versions import ROOT, canonical_json, digest, guide_source, read, review_rows

HERE=Path(__file__).resolve().parent
ORIGIN="https://009compliance.com"
WORD=r"[^\W_]+(?:['\u2019\-\u2011][^\W_]+)*"
extract=r"""() => {
  const hero=document.querySelector('main .gx-hero'), body=document.querySelector('main .gx-article');
  if (!hero||!body) throw Error('Expected guide hero and body');
  const all=(q,root=document)=>[...root.querySelectorAll(q)];
  const norm=s=>s.replace(/\s+/g,' ').trim();
  const plain=n=>{const copy=n.cloneNode(true);copy.querySelectorAll('[aria-hidden="true"],[hidden],time').forEach(t=>t.remove());return norm(copy.textContent)};
  const show=n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&!n.closest('[data-nosnippet],[hidden],[aria-hidden="true"]');
  const hs=all('h1,.guide-answer,.gx-answer > .gx-section-sources,.guide-fee-note,.gx-siblings>li',hero);
  const selector='h1,h2,h3,h4,h5,p,li,th,td,caption,figcaption,summary,dt,dd,a[href]';
  const bs=all(':scope > section.gx-section',body).flatMap(s=>all(selector,s).filter(el=>!el.parentElement.closest(selector)));
  const blocks=[...hs,...bs].filter(show).map(n=>({type:n.tagName,text:plain(n),section:n.closest('section')?.id||'opening'}));
  const src=[...hs,...all(':scope > section.gx-section',body)];
  const distinct=(ls)=>[...new Set(ls)];
  const entries=els=>distinct(els).filter(show).map(a=>({href:a.getAttribute('href'),anchor:plain(a),context:a.closest('section')?.id||'opening'}));
  const bodyLinks=entries(src.flatMap(root=>all('a[href]',root)));
  const faqs=all('#guide-faq details').map(d=>[plain(d.querySelector('summary')),plain(d.querySelector('p'))]);
  const schema=all('script[type="application/ld+json"]').flatMap(e=>{const a=JSON.parse(e.textContent); return a['@graph']||[a].flat()});
  const sc=t=>schema.filter(s=>s['@type']===t);
  const articles=sc('Article'),fq=sc('FAQPage'),br=sc('BreadcrumbList');
  const authors=articles.flatMap(a=>[a.author].flat());
  const result={
    blocks,links:bodyLinks,readMore:entries(all('#related-guides a[href]')),faqs,
    h1:all('h1').map(plain),byline:norm(hero.querySelector('.guide-byline')?.innerText||''),opening:plain(hero.querySelector('.guide-answer')),
    date:all('.gx-meta time',hero).map(el=>el.dateTime).at(-1),title:document.title,description:document.querySelector('meta[name=description]')?.content,
    canonical:all('link[rel=canonical]').map(l=>l.href),robots:all('meta[name=robots],meta[name=googlebot],meta[name=bingbot]').map(m=>[m.name,m.content]),
    currentBreadcrumb:hero.querySelector('[aria-current=page]')?.textContent.trim(),breadcrumbGroup:null,schemas:schema,
    schemaChecks:{articleCount:articles.length,organisationAuthor:authors.some(a=>a?.['@type']==='Organization'||a?.['@id']?.endsWith('/#organization')),
      breadcrumbs:br.length,faqCount:fq.length,faqMatches:fq.length===1&&JSON.stringify(fq[0].mainEntity.map(q=>[norm(q.name),norm(q.acceptedAnswer.text)]))===JSON.stringify(faqs)},
    excludedLinkCounts:{globalHeader:all('body > header a[href]').length,footer:all('footer a[href]').length,articleBreadcrumb:all('.gx-breadcrumb a',hero).length,
      contents:all('.gx-toc a[href]').length,templatePromotion:distinct(all('main [data-nosnippet] a[href]')).length,skipLink:all('a.skip-link[href]').length},
    insideArticles:all('a[href]').filter(a=>/^\/articles(?:\/|$)/.test(new URL(a.href).pathname)).map(a=>a.href),
    readMoreHeading:plain(document.querySelector('#related-title')),sourceCount:all('#guide-sources a').length
  };
  return result;
}"""


def variants(text, family):
    clean=lambda s: " ".join(s.replace("’","'").split())
    return {v:len(re.findall(r"(?<!\w)"+re.escape(clean(v))+r"(?!\w)",clean(text),re.I|re.U)) for v in family}


def probe(href,base):
    uri=urlsplit(href)
    url=(base+uri.path+("?"+uri.query if uri.query else "")) if uri.netloc=="009compliance.com" else href.split("#")[0]
    try:
        response=requests.get(url,timeout=18,headers={"User-Agent":"009 Compliance editorial verification"})
        frag=unquote(uri.fragment)
        return {"target":href,"status":response.status_code,"finalURL":response.url.replace(base,ORIGIN),
                "redirects":[r.status_code for r in response.history],
                "fragmentFound":not frag or bool(re.search(r'(?:id|name)\s*=\s*["\x27]'+re.escape(frag)+r'["\x27]',response.text,re.I))}
    except Exception as err:
        return {"target":href,"error":str(err)[:160]}


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("ids",nargs="+")
    cli.add_argument("--base",default="http://127.0.0.1:4187")
    cli.add_argument("--plan",type=Path,required=True,help="Guide term plan keyed by stable ID or path under guides")
    cli.add_argument("--manifest",type=Path)
    args=cli.parse_args()
    assert urlsplit(args.base).hostname in ["localhost","127.0.0.1","::1"]
    rows=review_rows()
    common=read(ROOT/"docs/articles/keyword-plan.json")
    guides=read(ROOT/"config/guide-content.json")
    termfile=read(args.plan)
    plans=termfile.get("guides",termfile)
    urls=[n.text for n in ElementTree.fromstring(requests.get(args.base+"/sitemap.xml",timeout=10).content).findall(".//{*}loc")]
    manifest={}
    with sync_playwright() as pw:
        chrome=Path(os.environ.get("CHROME_PATH",r"C:\Program Files\Google\Chrome\Application\chrome.exe"))
        browser=pw.chromium.launch(executable_path=str(chrome) if chrome.exists() else None)
        ctx=browser.new_context(viewport={"width":1440,"height":1000},reduced_motion="reduce")
        ctx.route("**/*",lambda r:r.continue_() if urlsplit(r.request.url).netloc==urlsplit(args.base).netloc else r.abort())
        page=ctx.new_page()
        for sid in args.ids:
            row=rows[sid];route=row["intended_url"]
            plan=plans.get(sid) or plans.get(route) or plans[route.lstrip("/")]
            response=page.goto(args.base+route,wait_until="load")
            if response.status!=200: raise ValueError((route,response.status))
            page.locator("#guide-faq details").evaluate_all("ds=>ds.forEach(d=>d.open=true)")
            data=page.evaluate(extract)
            blocks=data.pop("blocks")
            visible="\n\n".join(b["type"]+" "+b["text"] for b in blocks if b["text"])
            output=Path(tempfile.gettempdir())/"009-article-independent-verify"/"programme-guides";output.mkdir(parents=True,exist_ok=True)
            (output/(sid+"-visible.txt")).write_text(visible,encoding="utf-8")
            text=" ".join(b["text"] for b in blocks)
            wordcount=len(re.findall(WORD,text,re.U))
            terms={}
            for family,forms in planned_forms(common["shared"], plan, row["original_title"]).items():
                hits=variants(text,forms);n=sum(hits.values())
                terms[family]={"matches":hits,"total":n,"per1000":round(1000*n/wordcount,2)}
            hosts=Counter();purpose=Counter()
            for a in data["links"]+data["readMore"]:
                a["href"]=urljoin(ORIGIN+"/",a["href"])
            for a in data["links"]:
                u=urlsplit(a["href"]);owned=u.hostname=="009compliance.com"
                role="owned practical help" if owned and u.path in common["ownedPracticalHelp"] else "other owned" if owned else "external"
                a.update(host=u.hostname,purpose=role,relatedArticle=owned and (u.path in guides or u.path.startswith("/articles/")),serviceCTA=owned and u.path in ["/fca-authorisation-motor-dealers","/motor-finance-for-dealerships","/ccr009-return-assistance-motor-dealers","/motor-dealer-compliance","/contact","/pricing"])
                hosts[u.hostname]+=1;purpose[role]+=1
            links=data["links"];more=data["readMore"];primary=plan["primary"]
            data.update(xRobotsTag=response.headers.get("x-robots-tag"),terms=terms,metrics={"words":wordcount,"bodyLinks":len(links),"uniqueDestinations":len({a["href"] for a in links}),"ownedPracticalHelp":purpose["owned practical help"],"otherOwned":purpose["other owned"],"external":purpose["external"],"relatedGuidesArticles":sum(a["relatedArticle"] for a in links),"serviceOrContactPricing":sum(a["serviceCTA"] for a in links),"hosts":hosts,"faqs":len(data["faqs"]),"readMore":len(more),"readMoreUnique":len({a["href"] for a in more}),"primaryTerm":primary,"primary":terms[primary]["total"],"brand":terms["009 Compliance"]["total"]})
            excluded=data.pop("excludedLinkCounts")
            source=guide_source(route);render=digest(canonical_json([visible,data]))
            unique=sorted({a["href"] for a in links+more})
            with ThreadPoolExecutor(max_workers=5) as tp: targets=list(tp.map(lambda h:probe(h,args.base),unique))
            proof={"stableID":sid,"captured":datetime.now(timezone.utc).isoformat(),"route":route,"sourceSha256":source,"renderedSha256":render,"sitemapOccurrences":urls.count(ORIGIN+route),"sitemapCountAtReview":len(urls),"status":response.status,"checks":data,"excludedLinkCounts":excluded,"targetChecks":targets}
            proof["visibleText"]=visible
            dst=HERE/"evidence"/sid/(source[:16]+"-"+render[:12]+".json");dst.parent.mkdir(exist_ok=True,parents=True)
            if not dst.exists(): dst.write_text(json.dumps(proof,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            elif "visibleText" not in (old:=read(dst)):
                old["visibleText"]=visible
                dst.write_text(json.dumps(old,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            manifest[sid]=dst.relative_to(HERE).as_posix()
            print(sid,data["metrics"],{k:data[k] for k in ("byline","readMoreHeading","insideArticles","schemaChecks")} )
        ctx.close();browser.close()
    if args.manifest: args.manifest.write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")


if __name__=="__main__": main()
