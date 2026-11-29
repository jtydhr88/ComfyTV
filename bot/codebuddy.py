import json
import logging
import os
import shutil
import sys
from pathlib import Path
from typing import Any, Optional

from ._acp import AcpError, AcpTransport
from ._acp_provider import SESSION_TIMEOUT_S, AcpLaunch, AcpProvider
from ._cli_common import base_spawn_env, cmd_shim_argv, merge_usage
from .errors import coded
from .providers import EmitFn, TurnHandle, TurnRequest, TurnResult

_log = logging.getLogger(__name__)

PACKAGE_SCRIPT = ("node_modules", "@tencent-ai", "codebuddy-code", "bin", "codebuddy")
QUIET_SETTINGS_FILE = "codebuddy-quiet-settings.json"
SPAWN_ENV = {"CODEBUDDY_DEFER_TOOL_LOADING": "false"}
QUIET_ENV = {"CODEBUDDY_DISABLE_SYSTEM_REMINDER_MD": "1", "CODEBUDDY_DISABLE_AUTO_MEMORY": "1"}
TOOL_NAME_META = "codebuddy.ai/toolName"
WEB_TOOLS = ("WebSearch", "WebFetch")


def native_install() -> Path:
    if sys.platform == "win32":
        local = os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local"
        return Path(local) / "codebuddy" / "bin" / "codebuddy.exe"
    return Path.home() / ".local" / "bin" / "codebuddy"


def resolve_command() -> tuple[Optional[list[str]], str]:
    found = (shutil.which("codebuddy.exe") if sys.platform == "win32" else None) or shutil.which("codebuddy")
    if not found:
        native = native_install()
        if native.is_file():
            return [str(native)], ""
        return None, coded("codebuddy_not_found")
    path = Path(found)
    if sys.platform != "win32" or path.suffix.lower() == ".exe":
        return [str(path)], ""
    script = path.parent.joinpath(*PACKAGE_SCRIPT)
    node = shutil.which("node")
    if script.is_file() and node:
        return [node, str(script)], ""
    return cmd_shim_argv(path.with_suffix(".cmd")), ""


def model_options_from(models: Any) -> list[dict]:
    if not isinstance(models, dict):
        return []
    rows: list[dict] = []
    for item in models.get("availableModels") or []:
        model_id = str(item.get("modelId") or "")
        if not model_id:
            continue
        name = str(item.get("name") or model_id)
        note = str(item.get("description") or "")
        rows.append({"value": model_id, "label": f"{name} · {note}" if note else name, "group": ""})
    return rows


def unpack_tool_content(content: Any) -> list:
    out: list = []
    for item in content if isinstance(content, list) else []:
        inner = item.get("content") if item.get("type") == "content" else item
        blocks = None
        if isinstance(inner, dict) and inner.get("type") == "text":
            try:
                blocks = json.loads(inner.get("text") or "")
            except ValueError:
                pass
        if isinstance(blocks, list) and blocks and all(isinstance(b, dict) and b.get("type") for b in blocks):
            out += blocks
        else:
            out.append(item)
    return out


class CodeBuddyProvider(AcpProvider):
    id = "codebuddy"
    label = "CodeBuddy"
    close_timeout_s = 0.0
    stop_reason_errors = {
        "max_tokens": "CodeBuddy stopped at the output token limit for this turn.",
        "refusal": "CodeBuddy declined to continue this turn.",
        "max_turn_requests": "CodeBuddy stopped after the maximum number of model requests.",
    }

    def _command(self) -> tuple[Optional[list[str]], str]:
        return resolve_command()

    async def _launch(self, turn: TurnRequest, argv: list[str]) -> tuple[Optional[AcpLaunch], str]:
        home = Path(self._home_dir)
        home.mkdir(parents=True, exist_ok=True)
        tools = [f"mcp__{self._host.name}", *(WEB_TOOLS if turn.web_search else ())]
        args = ["--acp", "--tools", ",".join(tools)]
        env = {**base_spawn_env(), **SPAWN_ENV}
        if turn.mcp_endpoint and self._host.claude_prompt:
            args += ["--append-system-prompt", self._host.claude_prompt]
        if self._host.quiet_home:
            settings = home / QUIET_SETTINGS_FILE
            settings.write_text(json.dumps({"disableAllHooks": True}), encoding="utf-8")
            args += ["--settings", str(settings)]
            env.update(QUIET_ENV)
        return AcpLaunch(argv=argv + args, cwd=str(home), session_cwd=str(home), mcp_url=turn.mcp_endpoint,
                         env=env), ""

    def _catalog_from(self, opened: dict) -> list[dict]:
        return model_options_from(opened.get("models"))

    async def _select_model(self, transport: AcpTransport, session_id: str,
                            turn: TurnRequest, opened: dict, launch: AcpLaunch) -> str:
        current = str((opened.get("models") or {}).get("currentModelId") or "")
        if turn.model and turn.model != current:
            await transport.request("session/set_model", {
                "sessionId": session_id, "modelId": turn.model,
            }, timeout=SESSION_TIMEOUT_S)
        _log.info("[%s/codebuddy] chat=%s model=%s", self._host.label, turn.chat_id, turn.model or current)
        return ""

    async def _on_update(self, update: dict, emit: EmitFn, names: dict[str, str], prompting: bool) -> None:
        kind = update.get("sessionUpdate")
        if kind == "tool_call":
            if update.get("status") == "in_progress" or str(update.get("toolCallId") or "") in names:
                return
            tool = (update.get("_meta") or {}).get(TOOL_NAME_META)
            if tool:
                update = {**update, "title": str(tool)}
        if kind == "tool_call_update" and update.get("status") in ("completed", "failed"):
            update = {**update, "content": unpack_tool_content(update.get("content"))}
        await super()._on_update(update, emit, names, prompting)

    def _note_usage(self, update: dict, usage: dict) -> None:
        raw = (update.get("_meta") or {}).get("usage")
        if update.get("sessionUpdate") != "usage_update" or not isinstance(raw, dict):
            return
        prompt = int(raw.get("prompt_tokens") or 0)
        cached = int(raw.get("prompt_cache_hit_tokens") or 0)
        merge_usage(usage, {"input_tokens": prompt - cached, "output_tokens": raw.get("completion_tokens"),
                            "cache_read_input_tokens": cached})
        if self._host.context_usage:
            usage["context_tokens"] = prompt
            if isinstance(update.get("size"), (int, float)):
                usage["context_window"] = int(update["size"])

    async def _on_request(self, method: str, params: dict) -> dict:
        tool = str(((params.get("toolCall") or {}).get("_meta") or {}).get(TOOL_NAME_META) or "")
        if method == "session/request_permission" and (tool.startswith(f"mcp__{self._host.name}__")
                                                       or tool in WEB_TOOLS):
            for option in params.get("options") or []:
                if option.get("kind") == "allow_once":
                    return {"outcome": {"outcome": "selected", "optionId": option["optionId"]}}
        return await super()._on_request(method, params)

    async def _run_turn(self, turn: TurnRequest, emit: EmitFn, handle: TurnHandle,
                        transport: AcpTransport, live: list, launch: AcpLaunch) -> TurnResult:
        try:
            return await super()._run_turn(turn, emit, handle, transport, live, launch)
        except AcpError as e:
            if isinstance(e.data, dict) and e.data.get("category") == "auth":
                return TurnResult(error=coded("codebuddy_login"))
            raise
