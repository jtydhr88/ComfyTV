import json
from pathlib import Path

_LOCALES_DIR = Path(__file__).resolve().parent.parent / "locales"
_locale = "en"
_files: dict[tuple[str, str], dict] = {}


def set_locale(locale: str) -> None:
    global _locale
    _locale = locale if locale.isalnum() and (_LOCALES_DIR / locale / "main.json").is_file() else "en"


def _load(name: str) -> dict:
    key = (_locale, name)
    if key not in _files:
        with open(_LOCALES_DIR / _locale / name, encoding="utf-8") as f:
            _files[key] = json.load(f)
    return _files[key]


def text(key: str) -> str:
    value = _load("main.json")
    for part in key.split("."):
        value = value.get(part) if isinstance(value, dict) else None
    return value if isinstance(value, str) else key


def node_name(stage_class: str) -> str | None:
    entry = _load("nodeDefs.json").get(f"ComfyTV_{stage_class}")
    return entry.get("display_name") if isinstance(entry, dict) else None
