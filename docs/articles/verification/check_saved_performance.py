"""Confirm that the measured guide HTML and assets still match the running local preview."""

import argparse
import datetime
import gzip
import hashlib
import json
import pathlib
import re
from urllib.parse import unquote, urlsplit
from urllib.request import urlopen


ROOT = pathlib.Path(__file__).resolve().parents[3]
OUTPUT = pathlib.Path(__file__).with_name("performance")
MANIFEST = OUTPUT / "guide-replay-inputs.json"
SUITES = {
    "guide-design": "rendered-performance.json.gz",
    "guide-navigation-animations": "rendered-performance.json.gz",
    "guide-improvements-2026-11": "rendered-performance.json.gz",
    "guide-seo-followup": "rendered-after.json.gz",
}


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def html_sha(html):
    # Both values change between otherwise identical page requests.
    html = re.sub(r"""(<(?:meta|input)\b[^>]*\bname=["'](?:csrf-token|_csrf)["'][^>]*\b(?:content|value)=["'])[^"']*""",
                  r"\g<1>SESSION", html, flags=re.IGNORECASE)
    html = re.sub(r'(data-guide-active-ms=")[^"]*', r'\g<1>TIME', html)
    return sha(html.encode("utf-8"))


def asset_sha(path):
    root = (ROOT / "public").resolve()
    local = (root / unquote(urlsplit(path).path).lstrip("/")).resolve()
    if not local.is_relative_to(root):
        raise ValueError(path)
    return sha(local.read_bytes())


def capture(directory):
    result = {}
    for suite, filename in SUITES.items():
        report = json.loads((OUTPUT / (suite + "-replay.json")).read_text("utf-8"))
        captured = json.loads(gzip.decompress((directory / suite / filename).read_bytes()))
        current = [r for r in report["runs"] if r["variant"] == "after"]
        routes = sorted({r["route"] for r in current})
        assets = sorted({a["name"] for r in current for a in r["resources"]})
        result[suite] = {"observedAt": report["observedAt"], "runs": len(report["runs"]),
                         "html": {route: html_sha(captured[route]["html"]) for route in routes},
                         "assets": {a: asset_sha(a) for a in assets}}
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--capture-dir", type=pathlib.Path, help="Archive the inputs of the four completed saved suites from their scratch docs directory")
    parser.add_argument("--base", default="http://127.0.0.1:4187")
    parser.add_argument("--out", type=pathlib.Path)
    args = parser.parse_args()
    if urlsplit(args.base).hostname not in {"localhost", "127.0.0.1", "::1"}:
        parser.error("Specify a loopback preview")
    if args.capture_dir:
        MANIFEST.write_text(json.dumps(capture(args.capture_dir), indent=2) + "\n", encoding="utf-8")
    inputs = json.loads(MANIFEST.read_text("utf-8"))
    pages = {}
    errors = []
    assets = {}
    for suite, data in inputs.items():
        for route, expected in data["html"].items():
            if route not in pages:
                with urlopen(args.base.rstrip("/") + route, timeout=15) as response:
                    pages[route] = html_sha(response.read().decode("utf-8"))
            if pages[route] != expected:
                errors.append({"suite": suite, "changed_page": route})
        for asset, expected in data["assets"].items():
            if asset not in assets:
                assets[asset] = asset_sha(asset)
            if assets[asset] != expected:
                errors.append({"suite": suite, "changed_asset": asset})
    result = {"checkedUtc": datetime.datetime.now(datetime.UTC).isoformat(), "suites": len(inputs),
              "runs": sum(s["runs"] for s in inputs.values()), "distinctGuidePages": len(pages),
              "distinctResources": len(assets), "errors": errors}
    print(json.dumps(result))
    if args.out:
        args.out.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    return bool(errors)


if __name__ == "__main__":
    raise SystemExit(main())
