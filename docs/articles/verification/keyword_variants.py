"""Union the planned, literal forms with versioned measurement addenda."""
import json
from pathlib import Path


HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[2]
CORRECTION = json.loads((HERE / "keyword-method-2026-11-25.json").read_text(encoding="utf8"))


def batch_addenda():
    result = {}
    for addendum in (PROJECT / "docs/articles/batches").glob("*-term-addendum.json"):
        source_plan = addendum.with_name(addendum.name.replace("-term-addendum.json", "-plan.json"))
        plan = json.loads(source_plan.read_text(encoding="utf-8-sig"))
        extra = json.loads(addendum.read_text(encoding="utf-8-sig"))["additive"]
        for page in list(plan.get("articles", {}).values()) + list(plan.get("guides", {}).values()):
            result[page["id"]] = extra
    return result


ADDENDA = batch_addenda()


def planned_forms(shared, page, original_title):
    result = {}
    local = page["supporting"]
    for family in dict.fromkeys([*shared, *local]):
        if family == "full buyer question":
            result[family] = [original_title.rstrip("?.!")]
            continue
        forms = [*shared.get(family, []), *local.get(family, [])]
        if family == page["primary"]:
            forms += CORRECTION["primaryFamilies"].get(family, [])
        forms += ADDENDA.get(page.get("id"), {}).get(family, [])
        result[family] = list(dict.fromkeys(forms))
    return result
