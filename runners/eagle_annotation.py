import functools
import json
import urllib.parse
from pathlib import Path
from typing import Any

import folder_paths
import nodes as comfy_nodes

ANNOTATION_MAX_CHARS = 4000
_LOCALES_DIR = Path(__file__).resolve().parent.parent / "locales"


def _ui_locale() -> str:
    try:
        with open(Path(folder_paths.get_user_directory()) / "default" / "comfy.settings.json", encoding="utf-8") as f:
            settings = json.load(f)
    except (OSError, ValueError):
        return "en"
    locale = settings.get("Comfy.Locale") if isinstance(settings, dict) else None
    if isinstance(locale, str):
        locale = locale.lower().split("-")[0]
    if isinstance(locale, str) and locale in {p.name for p in _LOCALES_DIR.iterdir() if p.is_dir()}:
        return locale
    return "en"


@functools.lru_cache(maxsize=None)
def _node_defs(locale: str) -> dict:
    with open(_LOCALES_DIR / locale / "nodeDefs.json", encoding="utf-8") as f:
        return json.load(f)


def stage_display_name(stage_class: str) -> str:
    if not stage_class:
        return ""
    entry = _node_defs(_ui_locale()).get(f"ComfyTV_{stage_class}")
    if isinstance(entry, dict) and entry.get("display_name"):
        return entry["display_name"]
    names = getattr(comfy_nodes, "NODE_DISPLAY_NAME_MAPPINGS", {})
    return names.get(f"ComfyTV.{stage_class}") or stage_class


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
