"""ComfyTV-specific Codex model picker and assistant preset.

The shared comfy-agent-kit provider intentionally stays unchanged.
"""
import asyncio
import json
import re
from dataclasses import replace
from pathlib import Path

from .codex import CodexCodeProvider

DOT_PRESET = "comfytv-dot"
DOT_LABEL = "Dot"
_MAX_CATALOG_BYTES = 4 * 1024 * 1024
_MODEL_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}\Z", re.ASCII)
_DOT_PREAMBLE = (
    "[ComfyTV model preset: Dot. This is a local assistant preset using Codex, "
    "not a personal ChatGPT Dot or a separate OpenAI model. For this turn, "
    "inspect the canvas before edits, carry out authorized reversible changes, "
    "verify the result, and report honestly in the user's language. "
    "Do not claim access to personal Dot memories or connectors. "
    "Existing tool and approval boundaries remain unchanged.]"
)


def _catalog_models() -> list[str]:
    """Read visible model IDs only; never expose catalog metadata or credentials."""
    path = Path.home() / ".codex" / "models_cache.json"
    try:
        with path.open("rb") as stream:
            raw = stream.read(_MAX_CATALOG_BYTES + 1)
        if len(raw) > _MAX_CATALOG_BYTES:
            return []
        payload = json.loads(raw)
        rows = payload.get("models", [])
        if not isinstance(rows, list):
            return []
        models = []
        for row in rows:
            if not isinstance(row, dict) or row.get("visibility") != "list":
                continue
            slug = row.get("slug")
            if not isinstance(slug, str) or not _MODEL_ID.fullmatch(slug):
                continue
            if slug != DOT_PRESET and slug not in models:
                models.append(slug)
        return models
    except (OSError, UnicodeError, ValueError, TypeError, AttributeError):
        return []


class ComfyTVCodexProvider(CodexCodeProvider):
    """Same Codex provider, transport, credentials, and tool restrictions."""

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self._visible_models: tuple[str, ...] = ()

    async def list_models(self) -> list[str]:
        models = await asyncio.to_thread(_catalog_models)
        if not models:
            models = await super().list_models()
        # Reserve our local preset value, even if a custom config used it.
        models = [model for model in models if model != DOT_PRESET]
        self._visible_models = tuple(models)
        return models

    def model_options(self) -> list[dict]:
        # With neither a catalog nor a configured model, retain the original
        # free-text model selector instead of replacing it with preset-only UI.
        if not self._visible_models:
            return []
        return [{"value": DOT_PRESET, "label": DOT_LABEL}] + [
            {"value": model, "label": model} for model in self._visible_models
        ]

    def _build_argv(self, turn, home):
        if turn.model == DOT_PRESET:
            # Let Codex choose its configured default; do not send a fake model
            # ID or a user-specific model name to the provider.
            turn = replace(turn, model="",
                           user_text=_DOT_PREAMBLE + "\n\n" + turn.user_text)
        return super()._build_argv(turn, home)
