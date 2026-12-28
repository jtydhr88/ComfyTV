import asyncio
import json
import logging
import os
import shlex
import shutil
import signal
import subprocess
import sys
import time
from typing import Awaitable, Optional

from .errors import coded
from .providers import BotEvent, EmitFn, TurnHandle, TurnResult

_log = logging.getLogger(__name__)

STREAM_LIMIT = 10 * 1024 * 1024
TURN_IDLE_TIMEOUT_S = 600
WATCH_POLL_S = 1.0
TURN_MAX_S = 4 * 3600
TOOL_RESULT_CAP = 4000
PROBE_CACHE_S = 60
MCP_TOOL_TIMEOUT_MS = TURN_MAX_S * 1000

def resolve_comfy_mcp_argv(command: str) -> list[str]:
    command = (command or "").strip()
    if command:
        try:
            argv = shlex.split(command, posix=(sys.platform != "win32"))
        except ValueError:
            return []
        return [a.strip('"') for a in argv if a]
    found = shutil.which("comfy-mcp")
    return [found] if found else []


def base_spawn_env() -> dict:
    env = dict(os.environ)
    env.setdefault("MCP_TOOL_TIMEOUT", str(MCP_TOOL_TIMEOUT_MS))
    return env


def cmd_shim_argv(path: object) -> list[str]:
    return ["cmd.exe", "/d", "/c", "call", str(path)]


def decode_console(data: bytes) -> str:
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return data.decode("oem" if sys.platform == "win32" else "utf-8", "replace")


async def run_command(argv: list[str], *, timeout: float,
                      env: Optional[dict] = None) -> tuple[int, bytes, bytes]:
    proc = await asyncio.create_subprocess_exec(
        *argv, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE, env=env)
    try:
        out, err = await asyncio.wait_for(proc.communicate(), timeout=timeout)
    finally:
        if proc.returncode is None:
            try:
                proc.kill()
            except ProcessLookupError:
                pass
            await proc.wait()
    return proc.returncode, out, err


_USAGE_KEY_ALIASES = {
    "input_tokens": "input_tokens",
    "prompt_tokens": "input_tokens",
    "output_tokens": "output_tokens",
    "completion_tokens": "output_tokens",
    "cache_read_input_tokens": "cache_read_input_tokens",
    "cached_input_tokens": "cache_read_input_tokens",
    "cache_creation_input_tokens": "cache_creation_input_tokens",
}


def normalize_usage(raw, cost_usd=None) -> Optional[dict]:
    out: dict = {}
    if isinstance(raw, dict):
        for key, target in _USAGE_KEY_ALIASES.items():
            value = raw.get(key)
            if isinstance(value, (int, float)) and target not in out:
                out[target] = int(value)
    if isinstance(cost_usd, (int, float)):
        out["cost_usd"] = round(float(cost_usd), 6)
    return out or None


def merge_usage(total: Optional[dict], raw) -> Optional[dict]:
    increment = normalize_usage(raw)
    if increment is None:
        return total
    if total is None:
        return increment
    for key, value in increment.items():
        total[key] = total.get(key, 0) + value
    return total


def tool_result_text(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, dict) and item.get("type") == "text":
                parts.append(str(item.get("text") or ""))
        return "\n".join(parts)
    return ""


class CliStreamParser:
    def __init__(self, *, text_from_assistant: bool = False, context_usage: bool = False) -> None:
        self.session_id: Optional[str] = None
        self.result_error: str = ""
        self.result_seen = False
        self.usage: Optional[dict] = None
        self.context_tokens = 0
        self._context_usage = context_usage
        self._text_from_assistant = text_from_assistant
        self._saw_stream_delta = False
        self._tool_names: dict[str, str] = {}
        self._emitted_tools: set[str] = set()

    def parse_line(self, line: str) -> list[BotEvent]:
        line = line.strip()
        if not line:
            return []
        try:
            data = json.loads(line)
        except ValueError:
            return []
        if not isinstance(data, dict):
            return []
        t = data.get("type")
        if t == "system" and data.get("subtype") == "init":
            self.session_id = data.get("session_id") or self.session_id
            return []
        if t == "stream_event":
            return self._parse_stream_event(data.get("event") or {})
        if t == "assistant":
            return self._parse_assistant(data.get("message") or {})
        if t == "user":
            return self._parse_user(data.get("message") or {})
        if t == "result":
            self.result_seen = True
            self.session_id = data.get("session_id") or self.session_id
            self.usage = normalize_usage(
                data.get("usage"), data.get("total_cost_usd")) or self.usage
            if self._context_usage and self.usage is not None and self.context_tokens:
                self.usage["context_tokens"] = self.context_tokens
            if data.get("is_error"):
                self.result_error = str(data.get("result") or data.get("subtype") or "error")
            return []
        return []

    def _parse_stream_event(self, ev: dict) -> list[BotEvent]:
        if ev.get("type") != "content_block_delta":
            return []
        delta = ev.get("delta") or {}
        if delta.get("type") == "text_delta" and delta.get("text"):
            self._saw_stream_delta = True
            return [BotEvent(t="delta", text=str(delta["text"]))]
        if delta.get("type") == "thinking_delta" and delta.get("thinking"):
            self._saw_stream_delta = True
            return [BotEvent(t="thinking", text=str(delta["thinking"]))]
        return []

    def _parse_assistant(self, msg: dict) -> list[BotEvent]:
        usage = msg.get("usage")
        if isinstance(usage, dict):
            self.context_tokens = sum(int(usage.get(k) or 0) for k in (
                "input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")) or self.context_tokens
        events: list[BotEvent] = []
        for block in msg.get("content") or []:
            if not isinstance(block, dict):
                continue
            btype = block.get("type")
            if btype == "text" and block.get("text"):
                if self._text_from_assistant and not self._saw_stream_delta:
                    events.append(BotEvent(t="delta", text=str(block["text"])))
                continue
            if btype == "thinking" and block.get("thinking"):
                if self._text_from_assistant and not self._saw_stream_delta:
                    events.append(BotEvent(t="thinking", text=str(block["thinking"])))
                continue
            if btype != "tool_use":
                continue
            block_id = str(block.get("id") or "")
            if block_id and block_id in self._emitted_tools:
                continue
            name = str(block.get("name") or "")
            if block_id:
                self._emitted_tools.add(block_id)
                self._tool_names[block_id] = name
            raw_input = block.get("input")
            events.append(BotEvent(
                t="tool_use",
                name=name,
                input=raw_input if isinstance(raw_input, dict) else {},
                id=block_id,
            ))
        return events

    def _parse_user(self, msg: dict) -> list[BotEvent]:
        events: list[BotEvent] = []
        content = msg.get("content")
        if not isinstance(content, list):
            return []
        for block in content:
            if not isinstance(block, dict) or block.get("type") != "tool_result":
                continue
            tool_use_id = str(block.get("tool_use_id") or "")
            name = self._tool_names.get(tool_use_id, "")
            events.append(BotEvent(
                t="tool_result",
                name=name,
                text=tool_result_text(block.get("content"))[:TOOL_RESULT_CAP],
                id=tool_use_id,
                is_error=bool(block.get("is_error")),
            ))
        return events


async def kill_process_tree(handle: TurnHandle) -> None:
    handle.stop_requested = True
    proc = handle.process
    if proc is None or proc.returncode is not None:
        return
    try:
        if sys.platform == "win32":
            killer = await asyncio.create_subprocess_exec(
                "taskkill", "/F", "/T", "/PID", str(proc.pid),
                stdout=asyncio.subprocess.DEVNULL,
                stderr=asyncio.subprocess.DEVNULL,
            )
            await killer.wait()
        else:
            os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
    except (OSError, ProcessLookupError):
        pass
    try:
        await asyncio.wait_for(proc.wait(), timeout=10)
    except asyncio.TimeoutError:
        try:
            proc.kill()
        except (OSError, ProcessLookupError):
            pass


async def run_cli_turn(
    argv: list[str],
    *,
    cwd: str,
    env: dict,
    emit: EmitFn,
    handle: TurnHandle,
    parser: CliStreamParser,
    stdin_payload: Optional[str] = None,
    exe_label: str = "cli",
) -> TurnResult:
    kwargs: dict = {
        "stdout": asyncio.subprocess.PIPE,
        "stderr": asyncio.subprocess.PIPE,
        "stdin": asyncio.subprocess.PIPE if stdin_payload is not None
                 else asyncio.subprocess.DEVNULL,
        "cwd": cwd,
        "limit": STREAM_LIMIT,
        "env": env,
    }
    if sys.platform == "win32":
        kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        kwargs["start_new_session"] = True
    proc = await asyncio.create_subprocess_exec(*argv, **kwargs)
    handle.process = proc
    if stdin_payload is not None:
        try:
            proc.stdin.write(stdin_payload.encode("utf-8"))
            await proc.stdin.drain()
            proc.stdin.close()
        except (OSError, ConnectionError) as e:
            _log.warning("[%s] stdin write failed: %s", exe_label, e)

    stderr_buf: list[bytes] = []

    async def _drain_stderr() -> None:
        while True:
            chunk = await proc.stderr.read(65536)
            if not chunk:
                return
            if sum(len(c) for c in stderr_buf) < 65536:
                stderr_buf.append(chunk)

    stderr_task = asyncio.create_task(_drain_stderr())
    timeout_reason = ""
    timeout_kind = ""
    try:
        started = time.monotonic()
        handle.touch()
        while True:
            now = time.monotonic()
            if now - started >= TURN_MAX_S:
                timeout_reason = f"turn exceeded the {TURN_MAX_S // 3600}h hard cap"
                timeout_kind = "max"
                raise asyncio.TimeoutError()
            if handle.idle_s() >= TURN_IDLE_TIMEOUT_S:
                timeout_reason = (
                    f"no activity for {TURN_IDLE_TIMEOUT_S // 60} minutes")
                timeout_kind = "idle"
                raise asyncio.TimeoutError()
            wait = min(TURN_MAX_S - (now - started),
                       TURN_IDLE_TIMEOUT_S - handle.idle_s())
            try:
                line = await asyncio.wait_for(proc.stdout.readline(), timeout=wait)
            except asyncio.TimeoutError:
                continue
            except ValueError:
                _log.warning("[%s] oversized stream line skipped", exe_label)
                handle.touch()
                continue
            if not line:
                break
            handle.touch()
            for ev in parser.parse_line(line.decode("utf-8", "replace")):
                await emit(ev)
        await proc.wait()
    except asyncio.TimeoutError:
        await kill_process_tree(handle)
        return TurnResult(resume_token=parser.session_id,
                          error=coded(f"turn_{timeout_kind}_timeout", f"turn timed out ({timeout_reason})",
                                      minutes=TURN_IDLE_TIMEOUT_S // 60, hours=TURN_MAX_S // 3600),
                          aborted=True, usage=parser.usage)
    finally:
        stderr_task.cancel()
        if proc.returncode is None:
            await kill_process_tree(handle)

    if handle.stop_requested:
        return TurnResult(resume_token=parser.session_id, aborted=True,
                          usage=parser.usage)
    if parser.result_error:
        return TurnResult(resume_token=parser.session_id,
                          error=coded("agent_error", parser.result_error, cli=exe_label,
                                      detail=parser.result_error), usage=parser.usage)
    if proc.returncode not in (0, None) or not parser.result_seen:
        err = decode_console(b"".join(stderr_buf)).strip()
        return TurnResult(
            resume_token=parser.session_id,
            error=coded("cli_failed", err[-800:], cli=exe_label, exit_code=proc.returncode, detail=err[-800:]),
            usage=parser.usage,
        )
    return TurnResult(resume_token=parser.session_id, usage=parser.usage)


async def run_watched(turn: Awaitable[TurnResult], handle: TurnHandle, lead: TurnHandle) -> TurnResult:
    job = asyncio.ensure_future(turn)
    try:
        while not (await asyncio.wait({job}, timeout=WATCH_POLL_S))[0]:
            lead.touch()
            if handle.idle_s() > TURN_IDLE_TIMEOUT_S:
                return TurnResult(error=coded("turn_idle_timeout", minutes=TURN_IDLE_TIMEOUT_S // 60))
        return job.result()
    finally:
        lead.touch()
        if not job.done():
            job.cancel()
            await asyncio.wait({job})
