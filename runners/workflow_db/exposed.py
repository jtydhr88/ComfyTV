import json

from ... import db
from ...bot import json_input


def _literal(api_json: dict, it: dict):
    node = api_json.get(str(it["node"]))
    return json_input.literal(node.get("inputs") or {}, str(it["input"])) if isinstance(node, dict) else None


def with_file_values(custom_io: dict, api_json: dict | None) -> dict:
    for it in custom_io["inputs"]:
        value = _literal(api_json or {}, it)
        if value is not None:
            it["file_value"] = value
    return custom_io


def refresh_defaults(s, row, api_json: dict) -> None:
    meta = json.loads(row.meta_json) if row.meta_json else {}
    before = json.dumps(meta)
    for it in (meta.get("custom_io") or {}).get("inputs") or []:
        value = _literal(api_json, it)
        if value is None:
            continue
        if "file_value" in it and it["file_value"] != value and it.get("default") is not None and not it.get("random"):
            it["default"] = value
            bound = s.get(db.WorkflowInputBinding, (row.id, str(it["node"]), str(it["input"])))
            if bound is not None:
                bound.default_value = str(value)
        it["file_value"] = value
    if json.dumps(meta) != before:
        row.meta_json = json.dumps(meta)
