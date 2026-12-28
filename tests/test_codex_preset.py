import json
from pathlib import Path

import pytest

from ComfyTV.bot import codex
from ComfyTV.bot.codex_preset import ComfyTVCodexProvider, DOT_PRESET
from ComfyTV.bot.guide import HOST
from ComfyTV.bot.providers import TurnRequest, get_provider


@pytest.fixture
def provider(monkeypatch, tmp_path):
    monkeypatch.setattr(Path, "home", classmethod(lambda cls: tmp_path))
    root = tmp_path / ".codex"
    root.mkdir()
    instance = ComfyTVCodexProvider(host=HOST, home_dir=str(tmp_path / "agent"))
    return instance, root


async def test_visible_ids_only_and_dot_option(provider):
    instance, root = provider
    payload = {
        "identity": {"private_marker": "NOT_FOR_DISPLAY"},
        "models": [
            {"slug": "example-a", "visibility": "list", "metadata": "NOT_FOR_DISPLAY"},
            {"slug": "hidden-example", "visibility": "hide"},
            {"slug": "example-a", "visibility": "list"},
            {"slug": "bad\nmodel", "visibility": "list"},
            {"slug": DOT_PRESET, "visibility": "list"},
            {"slug": "example-b", "visibility": "list"},
            None,
        ],
    }
    (root / "models_cache.json").write_text(json.dumps(payload))
    assert await instance.list_models() == ["example-a", "example-b"]
    assert instance.model_options() == [
        {"value": DOT_PRESET, "label": "Dot"},
        {"value": "example-a", "label": "example-a"},
        {"value": "example-b", "label": "example-b"},
    ]
    assert instance.id == "codex"
    assert isinstance(get_provider("codex"), ComfyTVCodexProvider)
    assert get_provider("dot") is None


async def test_invalid_cache_fallback_and_manual_input(provider):
    instance, root = provider
    (root / "models_cache.json").write_text("invalid json")
    (root / "config.toml").write_text('model = "configured-example"\n')
    assert await instance.list_models() == ["configured-example"]
    assert instance.model_options()[0] == {"value": DOT_PRESET, "label": "Dot"}
    (root / "config.toml").unlink()
    assert await instance.list_models() == []
    assert instance.model_options() == []


async def test_catalog_refresh(provider):
    instance, root = provider
    cache = root / "models_cache.json"
    cache.write_text(json.dumps({"models": [{"slug": "first", "visibility": "list"}]}))
    assert await instance.list_models() == ["first"]
    cache.write_text(json.dumps({"models": [{"slug": "second", "visibility": "list"}]}))
    assert await instance.list_models() == ["second"]
    assert instance.model_options()[-1]["value"] == "second"


def test_dot_uses_default_model_and_keeps_existing_flags(provider, monkeypatch, tmp_path):
    instance, _ = provider
    monkeypatch.setattr(codex, "resolve_codex_command", lambda: ["codex"])
    monkeypatch.setattr(codex, "read_codex_config", lambda: {})
    request = TurnRequest(chat_id="test", user_text="hello",
                          model=DOT_PRESET, resume_token="session")
    argv, files = instance._build_argv(request, str(tmp_path))
    assert "-m" not in argv and DOT_PRESET not in argv
    assert argv[-2] == "session" and "resume" in argv
    assert argv[-1].endswith("hello") and "not a personal ChatGPT Dot" in argv[-1]
    assert "features.shell_tool=false" in argv and 'web_search="disabled"' in argv
    assert request.model == DOT_PRESET and request.user_text == "hello"
    normal, _ = instance._build_argv(
        TurnRequest(chat_id="test", user_text="world", model="example-a"), str(tmp_path))
    assert normal[normal.index("-m") + 1] == "example-a"
    assert normal[-1] == "world"


def test_preset_keeps_attachment_argument(provider, monkeypatch, tmp_path):
    instance, _ = provider
    monkeypatch.setattr(codex, "resolve_codex_command", lambda: ["codex"])
    monkeypatch.setattr(codex, "read_codex_config", lambda: {})
    monkeypatch.setattr(instance, "_write_attachment", lambda *_: "synthetic-reference.png")
    turn = TurnRequest(chat_id="test", user_text="describe", model=DOT_PRESET,
                       attachments=[{"data": "synthetic", "media_type": "image/png"}])
    argv, files = instance._build_argv(turn, str(tmp_path))
    assert argv[argv.index("-i") + 1] == "synthetic-reference.png"
    assert files == ["synthetic-reference.png"]
