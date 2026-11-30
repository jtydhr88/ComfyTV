import json
import logging
import re
import shutil
import sys
from pathlib import Path
from typing import Any, Optional

from ._acp import CODE_AGENT_REPORTED, AcpError, AcpProcessError, AcpTransport
from ._acp_provider import SESSION_TIMEOUT_S, AcpLaunch, AcpProvider
from ._cli_common import base_spawn_env, cmd_shim_argv, decode_console
from .deepseek_harness_runtime import chat_cwd
from .errors import coded
from .providers import EmitFn, TurnHandle, TurnRequest, TurnResult

_log = logging.getLogger(__name__)

COMMAND_NAMES = ("opencode", "opencode2")
GUIDE_FILE = "opencode-guide.md"
WEB_TOOLS = ("webfetch", "websearch")
WEB_SEARCH_PROVIDER = "exa"
SPAWN_ENV = {"OPENCODE_DISABLE_CLAUDE_CODE": "1", "OPENCODE_DISABLE_PROJECT_CONFIG": "1",
             "OPENCODE_DISABLE_AUTOUPDATE": "1"}
CODE_AUTH_REQUIRED = -32000
NO_MODELS_TEXT = "No models are available"
RETRY_META = "opencode/retry"
_STREAM_ERROR = re.compile(r'\berror(?:\.\w+)*=("(?:[^"\\]|\\.)*")')
_ERROR_CLASS = re.compile(r"^AI_\w+: ")


def native_install() -> Path:
    return Path.home() / ".opencode" / "bin" / ("opencode.exe" if sys.platform == "win32" else "opencode")


def _argv_for(path: Path) -> list[str]:
    if sys.platform == "win32" and path.suffix.lower() in (".cmd", ".bat"):
        return cmd_shim_argv(path)
    return [str(path)]


def resolve_command() -> tuple[Optional[list[str]], str]:
    primary, fallback = COMMAND_NAMES
    found = shutil.which(primary)
    if found:
        return _argv_for(Path(found)), ""
    native = native_install()
    if native.is_file():
        return [str(native)], ""
    found = shutil.which(fallback)
    if found:
        return _argv_for(Path(found)), ""
    return None, coded("opencode_not_found")


def generation(version: str) -> int:
    found = re.search(r"(\d+)\.\d+", version)
    return 2 if found and int(found.group(1)) >= 2 else 1


def launch_config(gen: int, host_name: str, web_search: bool, guide: str) -> dict:
    tools = [f"{host_name}_*", *(WEB_TOOLS if web_search else ())]
    if gen == 1:
        config: dict = {"permission": {"*": "deny", **{tool: "allow" for tool in tools}}, "share": "disabled"}
    else:
        config = {"permissions": [{"action": "*", "resource": "*", "effect": "deny"},
                                  *({"action": tool, "resource": "*", "effect": "allow"} for tool in tools)]}
        if web_search:
            config["websearch"] = {"provider": WEB_SEARCH_PROVIDER}
    if guide:
        config["instructions"] = [guide]
    return config


def _model_entry(config_options: Any) -> dict:
    return next((o for o in config_options or [] if isinstance(o, dict) and o.get("id") == "model"), {})


def model_options_from(config_options: Any) -> list[dict]:
    rows: list[dict] = []
    for option in _model_entry(config_options).get("options") or []:
        value = str(option.get("value") or "")
        if not value:
            continue
        name = str(option.get("name") or value)
        rows.append({"value": value, "label": name.partition("/")[2].strip() or name,
                     "group": value.partition("/")[0]})
    return rows


def stream_error_in(line: str) -> str:
    if 'message="stream error"' not in line or "small=true" in line:
        return ""
    found = _STREAM_ERROR.search(line)
    if not found:
        return "stream error"
    try:
        text = str(json.loads(found.group(1)))
    except ValueError:
        text = found.group(1).strip('"')
    return _ERROR_CLASS.sub("", text)


class OpenCodeProvider(AcpProvider):
    id = "opencode"
    label = "OpenCode"
    stop_reason_errors = {
        "max_tokens": "OpenCode stopped at the output token limit for this turn.",
        "refusal": "OpenCode declined to continue this turn.",
        "max_turn_requests": "OpenCode stopped after the maximum number of model requests.",
    }

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._pending_calls: dict[str, str] = {}

    def _command(self) -> tuple[Optional[list[str]], str]:
        return resolve_command()

    async def _launch(self, turn: TurnRequest, argv: list[str]) -> tuple[Optional[AcpLaunch], str]:
        status = await self.probe()
        if not status.available:
            return None, status.detail
        gen = generation(status.version)
        cwd = chat_cwd(self._home_dir, turn.chat_id)
        guide = ""
        if turn.mcp_endpoint and self._host.claude_prompt:
            guide_file = Path(self._home_dir) / GUIDE_FILE
            guide_file.write_text(self._host.claude_prompt, encoding="utf-8")
            guide = guide_file.as_posix()
        config = launch_config(gen, self._host.name, turn.web_search, guide)
        env = {**base_spawn_env(), **SPAWN_ENV, "OPENCODE_CONFIG_CONTENT": json.dumps(config)}
        if gen == 1:
            args = ["acp", "--print-logs", "--log-level", "ERROR", "--cwd", str(cwd)]
            if turn.web_search:
                env["OPENCODE_ENABLE_EXA"] = "1"
        else:
            args = ["acp"]
        return AcpLaunch(argv=argv + args, cwd=str(cwd), session_cwd=str(cwd), mcp_url=turn.mcp_endpoint,
                         env=env), ""

    def _catalog_from(self, opened: dict) -> list[dict]:
        return model_options_from(opened.get("configOptions"))

    async def _select_model(self, transport: AcpTransport, session_id: str,
                            turn: TurnRequest, opened: dict, launch: AcpLaunch) -> str:
        values = [row["value"] for row in model_options_from(opened.get("configOptions"))]
        if not values:
            return coded("opencode_login")
        current = str(_model_entry(opened.get("configOptions")).get("currentValue") or "")
        if turn.model and turn.model != current:
            if turn.model not in values:
                return coded("opencode_model_gone")
            await transport.request("session/set_config_option", {
                "sessionId": session_id, "configId": "model", "value": turn.model,
            }, timeout=SESSION_TIMEOUT_S)
        _log.info("[%s/opencode] chat=%s model=%s", self._host.label, turn.chat_id, turn.model or current)
        return ""

    def _tool_name(self, call: dict) -> str:
        name = str(call.get("name") or call.get("title") or "")
        prefix = f"{self._host.name}_"
        return f"mcp__{self._host.name}__{name[len(prefix):]}" if name.startswith(prefix) else name

    async def _on_update(self, update: dict, emit: EmitFn, names: dict[str, str], prompting: bool) -> None:
        kind = update.get("sessionUpdate")
        call_id = str(update.get("toolCallId") or "")
        if prompting and kind == "tool_call":
            update = {**update, "title": self._tool_name(update)}
            if not update.get("rawInput"):
                self._pending_calls[call_id] = update["title"]
                return
        if prompting and kind == "tool_call_update" and call_id in self._pending_calls:
            await super()._on_update({"sessionUpdate": "tool_call", "toolCallId": call_id,
                                      "title": self._pending_calls.pop(call_id),
                                      "rawInput": update.get("rawInput")}, emit, names, prompting)
        await super()._on_update(update, emit, names, prompting)

    def _note_usage(self, update: dict, usage: dict) -> None:
        if update.get("sessionUpdate") != "usage_update" or not self._host.context_usage:
            return
        for key, target in (("used", "context_tokens"), ("size", "context_window")):
            if isinstance(update.get(key), (int, float)):
                usage[target] = int(update[key])

    def _update_error(self, update: dict) -> str:
        retry = (update.get("_meta") or {}).get(RETRY_META)
        error = retry.get("error") if isinstance(retry, dict) else None
        return str(error.get("message") or "") if isinstance(error, dict) else ""

    async def _on_request(self, method: str, params: dict) -> dict:
        call = params.get("toolCall") or {}
        tool = str(call.get("name") or call.get("title") or "")
        if method == "session/request_permission" and (tool.startswith(f"{self._host.name}_")
                                                       or tool in WEB_TOOLS):
            for option in params.get("options") or []:
                if option.get("kind") == "allow_once":
                    return {"outcome": {"outcome": "selected", "optionId": option["optionId"]}}
        return await super()._on_request(method, params)

    async def _run_turn(self, turn: TurnRequest, emit: EmitFn, handle: TurnHandle,
                        transport: AcpTransport, live: list, launch: AcpLaunch) -> TurnResult:
        tail = [""]

        def on_stderr(data: bytes) -> None:
            lines = (tail[0] + decode_console(data)).split("\n")
            tail[0] = lines.pop()
            for line in lines:
                failure = stream_error_in(line)
                if failure:
                    transport.fail(AcpError(CODE_AGENT_REPORTED, failure))

        transport.on_stderr = on_stderr
        try:
            return await super()._run_turn(turn, emit, handle, transport, live, launch)
        except AcpError as e:
            if e.code == CODE_AGENT_REPORTED and live[1]:
                try:
                    await transport.notify("session/cancel", {"sessionId": live[1]})
                except AcpProcessError:
                    pass
            if e.code == CODE_AUTH_REQUIRED or NO_MODELS_TEXT in e.message:
                return TurnResult(error=coded("opencode_login"))
            raise
