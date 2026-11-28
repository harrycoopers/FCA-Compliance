"""Consolidate fresh public source checks and loopback checks from the complete signed-page replay."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import sys
import tempfile
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
VERIFY = HERE.parent
sys.path.insert(0, str(VERIFY))
from capture_guides import probe
from review_versions import read


def main():
    replay = read(HERE / 'user-preview-final.json')
    base = replay['base']
    if urlsplit(base).hostname not in ('localhost', '127.0.0.1', '::1'):
        raise ValueError('A loopback preview is required.')
    ids = [sid for sid, path in replay['observed'].items() if read(VERIFY / path)['route'].startswith('/articles/')]
    runtime = Path(tempfile.gettempdir()) / '009-article-independent-verify' / ('programme-' + min(ids) + '-' + max(ids))
    reopened = read(runtime / 'metrics.json')
    assert {p['id'] for p in reopened['pages']} == set(ids)
    article = {row['target']: row for row in reopened['urlChecks']}
    targets = set()
    for sid, path in replay['observed'].items():
        page = read(VERIFY / path)
        checks = page['checks']
        hrefs = {a['href'] for a in checks['links'] + checks['readMore']}
        if sid in ids:
            assert hrefs <= article.keys()
        targets.update(hrefs)
    missing = sorted(targets - article.keys())
    with ThreadPoolExecutor(max_workers=5) as pool:
        additional = list(pool.map(lambda target: probe(target, base), missing))
    results = {**article, **{row['target']: row for row in additional}}
    for href, item in list(results.items()):
        if item.get('status') == 200 and item.get('fragmentFound') is not False:
            continue
        # A second client distinguishes a genuine broken link from a site
        # refusing or timing out with the ordinary HTTP client.
        from playwright.sync_api import sync_playwright
        u = urlsplit(href)
        if u.hostname == '009compliance.com' or u.fragment:
            continue
        try:
            with sync_playwright() as pw:
                ctx = pw.request.new_context(user_agent='Mozilla/5.0')
                response = ctx.get(href, timeout=30000)
                if response.status == 200:
                    body = response.body()
                    results[href] = dict(target=href, status=200, finalURL=response.url,
                                         fragmentFound=True, contentType=response.headers.get('content-type'),
                                         bytes=len(body), sha256=sha256(body).hexdigest(),
                                         client='Playwright APIRequestContext', initialAttempt=item)
                ctx.dispose()
        except Exception as err:
            results[href]['secondClientError'] = str(err)[:240]
    issues = [r for r in results.values() if r.get('status') != 200 or r.get('fragmentFound') is False]
    result = dict(captured=datetime.now(timezone.utc).isoformat(), base=base,
                  method='Unique final visible body and Read more destinations. First party paths checked on the local reader preview. External URLs requested directly; failed external requests retried in an independent client.',
                  uniqueTargets=len(results), articleTargets=len(article), guideOnlyTargets=len(missing),
                  issues=issues, targetChecks=[results[t] for t in sorted(results)])
    (HERE / 'body-and-read-more-targets.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(f"{len(results)} unique targets, {len(issues)} issues.")
    if issues:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
