import json
import urllib.parse
from typing import Any

import nodes as comfy_nodes

from . import ui_text

ANNOTATION_MAX_CHARS = 4000


def stage_display_name(stage_class: str) -> str:
    if not stage_class:
        return ""
    names = getattr(comfy_nodes, "NODE_DISPLAY_NAME_MAPPINGS", {})
    return ui_text.node_name(stage_class) or names.get(f"ComfyTV.{stage_class}") or stage_class


def format_annotation(*, stage_class: str = "", project_name: str = "",
                      params: Any = None, created_at: str = "") -> str:
    lines = []
    header = " · ".join(x for x in ("ComfyTV", stage_display_name(stage_class), created_at) if x)
    if header:
        lines.append(header)
    if project_name:
        lines.append(f"project: {project_name}")
    if isinstance(params, dict):
        for key, value in params.items():
            if value is None or value == "":
                continue
            if isinstance(value, (dict, list)):
                value = json.dumps(value, ensure_ascii=False, default=str)
            lines.append(f"{key}: {value}")
    text = "\n".join(lines)
    return text[:ANNOTATION_MAX_CHARS]


def _asset_annotation(asset: dict, payload_url: str) -> str:
    query = urllib.parse.parse_qs(urllib.parse.urlsplit(payload_url).query)
    filename = "/".join(x for x in (
        (query.get("subfolder") or [""])[0], (query.get("filename") or [""])[0]) if x)
    header = " · ".join(x for x in (
        "ComfyTV", "Asset Library", (asset.get("created_at") or "")[:19]) if x)
    lines = [header, f"source: {asset.get('source') or 'upload'}"]
    if asset.get("name"):
        lines.append(f"asset: {asset['name']}")
    if filename:
        lines.append(f"file: {filename}")
    return "\n".join(lines)[:ANNOTATION_MAX_CHARS]


def annotation_for_url(payload_url: str) -> str:
    from .. import storage
    try:
        row = storage.find_output_by_payload_url(payload_url)
    except Exception:
        return ""
    if not row:
        try:
            asset = storage.find_asset_by_payload_url(payload_url)
        except Exception:
            return ""
        return _asset_annotation(asset, payload_url) if asset else ""
    project = None
    try:
        project = storage.get_project(row.get("project_id") or "")
    except Exception:
        pass
    return format_annotation(
        stage_class=row.get("stage_class") or "",
        project_name=(project or {}).get("name") or "",
        params=row.get("params_json"),
        created_at=(row.get("created_at") or "")[:19],
    )
