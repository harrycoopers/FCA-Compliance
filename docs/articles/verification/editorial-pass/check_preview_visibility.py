"""Check the article sitemap, hub and expanded menus on the actual local reader preview."""
import argparse
import asyncio
from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit
from xml.etree import ElementTree

import requests

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from review_versions import ROOT, read
from section_visibility import ORIGIN, inspect


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    base = args.base.rstrip('/')
    if urlsplit(base).hostname not in ('127.0.0.1', 'localhost', '::1'):
        raise ValueError('Point the check at a local reader preview.')
    registry = {}
    for path in sorted((ROOT / 'config/articles').glob('*.json')):
        article = read(path)
        if article['status'] == 'published':
            registry['/articles/' + path.stem] = article['group']
    sitemap = requests.get(base + '/sitemap.xml', timeout=15)
    sitemap.raise_for_status()
    urls = [node.text for node in ElementTree.fromstring(sitemap.content).findall('.//{*}loc')]
    actual = Counter(url for url in urls if urlsplit(url).path.startswith('/articles'))
    expected = {ORIGIN + route for route in [*registry, '/articles']}
    result = asyncio.run(inspect(base, urls, registry))
    result.update(base=base, captured=datetime.now(timezone.utc).isoformat(), sitemapCount=len(urls),
                  articleRegistry=registry, sitemapDiscrepancies={
                      'missing': sorted(expected - actual.keys()), 'unexpected': sorted(actual.keys() - expected),
                      'duplicates': [url for url, count in actual.items() if count != 1]})
    result['outsideErrorsOrVisibleLinks'] = [row for row in result['viewportChecks']
        if row.get('error') or row.get('before') or row.get('expandedServices') or row.get('expandedGuides')]
    planned = {row['intended_url'] for row in read(ROOT / 'docs/articles/tracker.json')
               if (row.get('intended_url') or '').startswith('/articles/')}
    result['unpublished'] = {}
    for route in sorted(planned - registry.keys()):
        response = requests.get(base + route, allow_redirects=False, timeout=10)
        result['unpublished'][route] = [response.status_code, response.headers.get('X-Robots-Tag', '')]
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(f"{len(registry)} article routes, {len(urls)} sitemap URLs, {len(result['viewportChecks'])} viewport checks")
    if (any(result['sitemapDiscrepancies'].values()) or result['outsideErrorsOrVisibleLinks'] or result['wrongCategory']
            or result['missingHubLinks'] or result['duplicateHubLinks']
            or any(status != 404 or 'noindex' not in robots.lower() for status, robots in result['unpublished'].values())):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
