"""Reopen any local destination interrupted by a development-server reload and preserve the actual receipt."""
import argparse
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

import requests

from record_review import HOME, read, write


class IDs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="+")
    parser.add_argument("--base", default="http://127.0.0.1:4187")
    args = parser.parse_args()
    assert urlsplit(args.base).hostname in ("127.0.0.1", "localhost", "::1")
    path = HOME / "target-rechecks.json"
    receipts = read(path) if path.exists() else {}
    for sid in args.ids:
        evidence = max((HOME / "evidence" / sid).glob("*.json"), key=lambda f: f.stat().st_mtime_ns)
        for target in read(evidence)["targetChecks"]:
            url = urlsplit(target["target"])
            if url.hostname != "009compliance.com" or (target.get("status") == 200 and target.get("fragmentFound") is not False):
                continue
            local = args.base + url.path + ("?" + url.query if url.query else "")
            res = requests.get(local, allow_redirects=False, timeout=15)
            ids = IDs()
            ids.feed(res.text)
            fragment = not url.fragment or unquote(url.fragment) in ids.ids
            if res.status_code != 200 or not fragment:
                raise ValueError((local, res.status_code, url.fragment, fragment))
            receipts[target["target"]] = dict(target=target["target"], date=datetime.now(timezone.utc).isoformat(),
                status=res.status_code, finalURL=res.url, client="Direct loopback GET after preview watcher restart", fragmentFound=fragment)
            print(sid, res.status_code, url.path)
    write(path, receipts)
