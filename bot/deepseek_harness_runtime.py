import asyncio
import json
import os
import re
import shutil
import sys
from pathlib import Path
from typing import Any, Optional

import yaml

from ._cli_common import base_spawn_env, cmd_shim_argv, decode_console
from .errors import coded

MAC_APP_COMMAND = Path("/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh")

TEMPLATE_PROFILE = "acp"
PROFILE_BOOT_TIMEOUT_S = 60.0

DISABLED_ENTRY_IDS = (
    "tool-bash", "tool-pwsh", "tool-jobs", "tool-fs", "tool-fs-search",
    "tool-skill", "skill", "skill-filesystem", "skill-badge",
    "tool-subagent", "tool-subagent-fork", "tool-subagent-control",
    "tool-subagent-list-agents", "subagent", "subagent-spawn-in-process",
    "subagent-fork-in-process", "agent-team", "tool-agent-team",
    "tool-workflow", "workflow-ptc", "ptc-runtime",
    "tool-todo", "tool-goal", "tool-ralph",
    "tool-web", "web-search-deepseek",
    "tool-plugin-manager", "plugin-manager",
    "user-questions", "plan-mode", "agent-instructions",
)


def _argv_for(path: Path) -> list[str]:
    if sys.platform == "win32" and path.suffix.lower() in (".cmd", ".bat"):
        return cmd_shim_argv(path)
    return [str(path)]


def resolve_command() -> tuple[Optional[list[str]], str]:
    found = shutil.which("dsh")
    if found:
        return _argv_for(Path(found)), ""
    if sys.platform == "darwin" and MAC_APP_COMMAND.is_file():
        return [str(MAC_APP_COMMAND)], ""
    return None, coded("dsh_not_found")


def profile_dir(profile: str) -> Path:
    home = os.environ.get("DSH_HOME")
    return (Path(home).expanduser() if home else Path.home() / ".dsh") / "profiles" / profile


def chat_cwd(home: str, chat_id: str) -> Path:
    safe = re.sub(r"[^A-Za-z0-9_-]", "_", chat_id or "default")[:64] or "default"
    path = Path(home) / "chats" / safe
    path.mkdir(parents=True, exist_ok=True)
    return path


PROVIDERS_ENTRY_ID = "llm-pi-ai"
YAML_BOOL_TAG = "tag:yaml.org,2002:bool"


class _Tagged:
    pass


class _PatchLoader(yaml.SafeLoader):
    pass


_PatchLoader.yaml_implicit_resolvers = {
    first: [(tag, pattern) for tag, pattern in resolvers if tag != YAML_BOOL_TAG]
    for first, resolvers in yaml.SafeLoader.yaml_implicit_resolvers.items()}
_PatchLoader.add_implicit_resolver(YAML_BOOL_TAG, re.compile(r"^(?:true|True|TRUE|false|False|FALSE)$"), list("tTfF"))
_PatchLoader.add_multi_constructor("", lambda loader, suffix, node: _Tagged())


def _plain(value: Any) -> bool:
    if isinstance(value, dict):
        return all(isinstance(k, str) and _plain(v) for k, v in value.items())
    if isinstance(value, list):
        return all(_plain(v) for v in value)
    return value is None or isinstance(value, (str, int, float, bool))


def _providers_in(patch: Path) -> dict:
    try:
        entries = yaml.load(patch.read_text(encoding="utf-8"), Loader=_PatchLoader)
    except (OSError, UnicodeDecodeError, yaml.YAMLError):
        return {}
    for entry in entries if isinstance(entries, list) else []:
        if isinstance(entry, dict) and entry.get("id") == PROVIDERS_ENTRY_ID:
            config = entry.get("config")
            providers = config.get("providers") if isinstance(config, dict) else None
            return providers if isinstance(providers, dict) else {}
    return {}


def user_providers(own_profile: str) -> dict:
    root = profile_dir(own_profile).parent
    patches = sorted((p for p in root.glob("*/cordis.patch.yml") if p.parent.name != own_profile),
                     key=lambda p: p.stat().st_mtime)
    found: dict = {}
    for patch in patches:
        for name, config in _providers_in(patch).items():
            if isinstance(name, str) and isinstance(config, dict) and _plain(config):
                found[name] = config
    return found


def overlay_entries(prefix: str, route: Optional[tuple[str, str]], providers: Optional[dict] = None) -> list[dict]:
    preset = f"{prefix}-mcp-only"
    entries: list[dict] = [{"id": PROVIDERS_ENTRY_ID, "config": {"providers": providers}}] if providers else []
    entries += [{
        "id": "permission",
        "config": {
            "presets": {preset: {"sandbox": "danger-full-access",
                                 "approval": "never"}},
            "defaultPreset": preset,
        },
    }]
    entries += [{"id": entry_id, "disabled": True} for entry_id in DISABLED_ENTRY_IDS]
    if route is not None:
        entries.append({"id": "acp", "config": {"provider": route[0], "model": route[1]}})
    return entries


def write_turn_overlay(prefix: str, cwd: Path, route: Optional[tuple[str, str]]) -> Path:
    target = cwd / f"{prefix}-turn-overlay.yml"
    entries = overlay_entries(prefix, route, user_providers(f"{prefix}-{TEMPLATE_PROFILE}"))
    target.write_text(json.dumps(entries, indent=2), encoding="utf-8")
    return target


async def ensure_profile(argv: list[str], profile: str) -> str:
    if (profile_dir(profile) / "package.json").is_file():
        return ""
    try:
        proc = await asyncio.create_subprocess_exec(
            *argv, "--profile", profile, "--from-default-profile", TEMPLATE_PROFILE,
            "--dump-config",
            stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE,
            env=base_spawn_env())
        _, err = await asyncio.wait_for(proc.communicate(), timeout=PROFILE_BOOT_TIMEOUT_S)
    except (OSError, asyncio.TimeoutError) as e:
        return coded("dsh_profile_failed", profile=profile, detail=str(e))
    if (profile_dir(profile) / "package.json").is_file():
        return ""
    detail = decode_console(err or b"").strip()
    text = f"could not create the {profile} profile" + (f": {detail[-400:]}" if detail else "")
    return coded("dsh_profile_failed", text, profile=profile, detail=detail[-400:])
