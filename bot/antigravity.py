import asyncio
import json
import logging
import os
import shutil
import sys
from pathlib import Path
from typing import Optional

import aiohttp

from ._acp import CODE_AGENT_REPORTED, AcpError, AcpProcessError, AcpTransport
from ._acp_provider import SESSION_TIMEOUT_S, AcpLaunch, AcpProvider
from .agent_host import AgentHost
from .deepseek_harness_runtime import chat_cwd
from .errors import coded
from .providers import BotEvent, EmitFn, TurnHandle, TurnRequest, TurnResult

_log = logging.getLogger(__name__)

COMMAND_NAME = "agy"
WINGET_PACKAGE = "Google.AntigravityCLI_*"
PROFILES_DIR = "profiles"
LOG_FILE = "acp.log"
BUILTIN_TOOLS = frozenset({"list_resources", "read_resource", "manage_task"})
WEB_TOOLS = ("search_web",)
FALLBACK_MARK = "not found, falling back to default"
BROKEN_MARK = "failed to construct executor"
CODE_AUTH_REQUIRED = -32000
TOOLS_TIMEOUT_S = 10.0
_TOOLS_ERRORS = (aiohttp.ClientError, asyncio.TimeoutError, OSError, ValueError, KeyError, TypeError)
_AGENT_FILE = """---
name: {name}
description: Works for the user through the {label} tools.
tools: [{tools}]
excludeDefaultComponents: true
---
{body}
"""


def install_candidates() -> list[Path]:
    if sys.platform != "win32":
        return [Path.home() / ".local" / "bin" / "agy"]
    local = Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local")
    winget = local / "Microsoft" / "WinGet"
    return [local / "agy" / "bin" / "agy.exe",
            *sorted((winget / "Packages").glob(f"{WINGET_PACKAGE}/agy.exe")),
            winget / "Links" / "agy.exe"]


def resolve_command() -> tuple[Optional[list[str]], str]:
    found = shutil.which(COMMAND_NAME)
    if found:
        return [str(Path(found))], ""
    for path in install_candidates():
        if path.is_file():
            return [str(path)], ""
    return None, coded("antigravity_not_found")


def profile_dir(home: str, chat_id: str) -> Path:
    return Path(home).absolute() / PROFILES_DIR / chat_cwd(home, chat_id).name


async def list_tool_names(endpoint: str) -> list[str]:
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=TOOLS_TIMEOUT_S)) as session:
        async with session.post(endpoint, json={"jsonrpc": "2.0", "id": "tools", "method": "tools/list",
                                                "params": {}}) as response:
            response.raise_for_status()
            data = json.loads(await response.text())
    return [str(tool["name"]) for tool in data["result"]["tools"]]


def write_profile(profile: Path, host: AgentHost, mcp_endpoint: str, tools: list[str], web_search: bool) -> None:
    agent = profile / "config" / "agents" / host.name / "agent.md"
    agent.parent.mkdir(parents=True, exist_ok=True)
    servers = {host.name: {"serverUrl": mcp_endpoint, "tools": {tool: {"eager": True} for tool in tools}}}
    (profile / "config" / "mcp_config.json").write_text(
        json.dumps({"mcpServers": servers if mcp_endpoint else {}}), encoding="utf-8")
    body = host.claude_prompt if mcp_endpoint and host.claude_prompt else f"You are the {host.label} agent."
    agent.write_text(_AGENT_FILE.format(name=host.name, label=host.label, body=body.strip(),
                                        tools=", ".join(WEB_TOOLS) if web_search else ""), encoding="utf-8")


def agent_fell_back(log: Path) -> bool:
    try:
        return FALLBACK_MARK in log.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return True


def model_options_from(models: object) -> list[dict]:
    if not isinstance(models, dict):
        return []
    rows: list[dict] = []
    for item in models.get("availableModels") or []:
        model_id = str(item.get("modelId") or "")
        if model_id:
            rows.append({"value": model_id, "label": str(item.get("name") or model_id), "group": ""})
    return rows


class AntigravityProvider(AcpProvider):
    id = "antigravity"
    label = "Antigravity"
    stop_reason_errors = {
        "max_tokens": "Antigravity stopped at the output token limit for this turn.",
        "refusal": "Antigravity declined to continue this turn.",
        "max_turn_requests": "Antigravity stopped after the maximum number of model requests.",
    }

    def _command(self) -> tuple[Optional[list[str]], str]:
        return resolve_command()

    async def _launch(self, turn: TurnRequest, argv: list[str]) -> tuple[Optional[AcpLaunch], str]:
        cwd = chat_cwd(self._home_dir, turn.chat_id)
        profile = profile_dir(self._home_dir, turn.chat_id)
        tools: list[str] = []
        if turn.mcp_endpoint:
            try:
                tools = await list_tool_names(turn.mcp_endpoint)
            except _TOOLS_ERRORS as e:
                return None, coded("antigravity_tools_failed", detail=str(e) or type(e).__name__)
        write_profile(profile, self._host, turn.mcp_endpoint, tools, turn.web_search)
        log = profile / LOG_FILE
        log.unlink(missing_ok=True)
        args = ["acp", "--gemini-dir", str(profile), "--agent", self._host.name, "--log-file", str(log)]
        return AcpLaunch(argv=argv + args, cwd=str(cwd), session_cwd=str(cwd), mcp_url=turn.mcp_endpoint), ""

    def _mcp_servers(self, launch: AcpLaunch) -> list[dict]:
        return []

    def _catalog_from(self, opened: dict) -> list[dict]:
        return model_options_from(opened.get("models"))

    async def _select_model(self, transport: AcpTransport, session_id: str,
                            turn: TurnRequest, opened: dict, launch: AcpLaunch) -> str:
        values = [row["value"] for row in model_options_from(opened.get("models"))]
        if not values:
            return coded("antigravity_login")
        current = str((opened.get("models") or {}).get("currentModelId") or "")
        if turn.model and (turn.resume_token or turn.model != current):
            if turn.model not in values:
                return coded("antigravity_model_gone")
            await transport.request("session/set_model", {
                "sessionId": session_id, "modelId": turn.model,
            }, timeout=SESSION_TIMEOUT_S)
        _log.info("[%s/antigravity] chat=%s model=%s", self._host.label, turn.chat_id, turn.model or current)
        return ""

    def _own_tool(self, name: str) -> bool:
        return name.startswith(f"mcp_{self._host.name}_") or name in WEB_TOOLS

    def _shown_name(self, name: str) -> str:
        prefix = f"mcp_{self._host.name}_"
        return f"mcp__{self._host.name}__{name[len(prefix):]}" if name.startswith(prefix) else name

    def _update_error(self, update: dict) -> str:
        kind = update.get("sessionUpdate")
        if kind == "tool_call" or (kind == "tool_call_update" and "name" in update):
            name = str(update.get("name") or "")
            if not self._own_tool(name) and name not in BUILTIN_TOOLS:
                return coded("antigravity_unexpected_tool", tool=name or "(unnamed)")
        if kind == "agent_message_chunk":
            text = str((update.get("content") or {}).get("text") or "")
            if BROKEN_MARK in text:
                return coded("antigravity_agent_broken", detail=text.strip().lstrip("⚠ "))
        return ""

    async def _on_update(self, update: dict, emit: EmitFn, names: dict[str, str], prompting: bool) -> None:
        kind = update.get("sessionUpdate")
        if prompting and self._update_error(update):
            return
        if kind == "tool_call":
            raw = update.get("rawInput")
            shown = {k: v for k, v in raw.items() if k != "toolSummary"} if isinstance(raw, dict) else {}
            update = {**update, "title": self._shown_name(str(update.get("name") or "")), "rawInput": shown}
        elif kind == "tool_call_update":
            if str(update.get("toolCallId") or "") not in names:
                return
            if isinstance(update.get("rawOutput"), str):
                update = {**update, "content": [{"type": "text", "text": update["rawOutput"]}]}
        await super()._on_update(update, emit, names, prompting)

    def _note_usage(self, update: dict, usage: dict) -> None:
        if update.get("sessionUpdate") != "usage_update" or not self._host.context_usage:
            return
        for key, target in (("used", "context_tokens"), ("size", "context_window")):
            if isinstance(update.get(key), (int, float)):
                usage[target] = int(update[key])

    async def _on_request(self, method: str, params: dict) -> dict:
        if method == "session/request_permission":
            tool = str((params.get("toolCall") or {}).get("name") or "")
            if self._own_tool(tool):
                for option in params.get("options") or []:
                    if option.get("kind") == "allow_once":
                        return {"outcome": {"outcome": "selected", "optionId": option["optionId"]}}
            for live in self._live.values():
                if live[1] and live[1] == params.get("sessionId"):
                    live[0].fail(AcpError(CODE_AGENT_REPORTED,
                                          coded("antigravity_unexpected_tool", tool=tool or "(unnamed)")))
        return await super()._on_request(method, params)

    async def _run_turn(self, turn: TurnRequest, emit: EmitFn, handle: TurnHandle,
                        transport: AcpTransport, live: list, launch: AcpLaunch) -> TurnResult:
        log = Path(launch.argv[-1])

        async def guarded(event: BotEvent) -> None:
            if event.t == "session" and agent_fell_back(log):
                raise AcpError(CODE_AGENT_REPORTED, coded("antigravity_agent_fallback"))
            await emit(event)

        try:
            return await super()._run_turn(turn, guarded, handle, transport, live, launch)
        except AcpError as e:
            if e.code == CODE_AGENT_REPORTED:
                if live[1]:
                    try:
                        await transport.notify("session/cancel", {"sessionId": live[1]})
                    except AcpProcessError:
                        pass
                return TurnResult(resume_token=turn.resume_token, error=e.message)
            if e.code == CODE_AUTH_REQUIRED:
                return TurnResult(error=coded("antigravity_login"))
            raise
