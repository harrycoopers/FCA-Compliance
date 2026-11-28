"""Audit the actual paragraph around each core-service body link on a loopback article preview."""

import argparse
from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen

from playwright.sync_api import sync_playwright
from compare import HERE, SERVICES, read


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", choices=("baseline", "after"))
    parser.add_argument("--base", default="http://127.0.0.1:4187")
    args = parser.parse_args()
    base = args.base.rstrip("/")
    assert urlsplit(base).hostname in {"localhost", "127.0.0.1", "::1"}
    source = read(HERE / (args.snapshot + ".json"))
    pages = {}
    identifiers = Counter()
    with sync_playwright() as pw:
        chrome = Path("C:/Program Files/Google/Chrome/Application/chrome.exe")
        browser = pw.chromium.launch(executable_path=str(chrome) if chrome.exists() else None)
        tab = browser.new_page()
        for sid, row in source.items():
            with urlopen(base + row["route"], timeout=15) as response:
                assert response.status == 200
                html = response.read().decode("utf8")
            entries = tab.evaluate(r"""({html, routes}) => {
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const clean = node => (node?.textContent || '').replace(/\s+/g, ' ').trim();
                const classify = text => /\b009 Compliance\b/i.test(text) ? 'full name' :
                    /\b009\b/.test(text) ? 'short name' : /\b(?:we|our|us)\b/i.test(text) ? 'first person' : 'unnamed';
                return Array.from(doc.querySelectorAll('[data-editorial] a[href]')).flatMap(link => {
                    const url = new URL(link.getAttribute('href'), 'https://009compliance.com');
                    if (url.hostname !== '009compliance.com' || !routes.includes(url.pathname)) return [];
                    const passage = link.closest('p,li,td,th,dd,figcaption') || link;
                    const text = clean(passage);
                    return [{ route: url.pathname, section: link.closest('section')?.id || 'opening',
                         anchor: clean(link), passage: text, identifierInPassage: classify(text) }];
                });
            }""", {"html": html, "routes": list(SERVICES.values())})
            measured = Counter(e["route"] for e in entries)
            assert all(measured[r] == row["services"][r] for r in SERVICES.values()), sid
            identifiers.update(e["identifierInPassage"] for e in entries)
            pages[sid] = entries
        browser.close()
    result = {"captured": datetime.now(timezone.utc).isoformat(), "base": base,
              "pagesReviewed": len(pages), "placements": sum(identifiers.values()), "paragraphAttribution": identifiers,
              "method": "Same rendered paragraph, list item or table cell as the editorial anchor. Short name uses the whole word 009. "
                        "A generic first-person pronoun can belong to someone other than the publisher. See the editorial assessments for actual service scope.",
              "pages": pages}
    (HERE / (args.snapshot + "-service-context.json")).write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
    print(json.dumps({k:v for k,v in result.items() if k not in ("pages", "method")}))


if __name__ == "__main__":
    main()
