"""Where an agent turn spends its time, logged as one line when the turn ends.

Each turn is split into model calls (from the start, or from the last tool result, to the next tool call or the end) and
tool calls (from a tool call to its result). The first stretch also holds the agent's own start-up: launching the CLI,
its hooks and plugins, and reading the session back in.
"""
import logging
import time
from dataclasses import dataclass, field
from typing import Optional

_log = logging.getLogger(__name__)


@dataclass
class _Turn:
    start: float
    mark: float
    first: float = 0.0
    calls: list[float] = field(default_factory=list)
    tools: list[tuple[str, float]] = field(default_factory=list)
    open_tools: dict[str, tuple[str, float]] = field(default_factory=dict)
    thinking: int = 0
    text: int = 0


def _short(name: str) -> str:
    return name.split("__")[-1] if name else "?"


def summary(t: _Turn, now: float, status: str, usage: Optional[dict]) -> str:
    calls = [*t.calls, now - t.mark]
    tools = ", ".join(f"{n} {s:.1f}s" for n, s in t.tools) or "none"
    tokens = ""
    if usage:
        tokens = (f"; tokens in {usage.get('input_tokens', 0)} + cache read {usage.get('cache_read_input_tokens', 0)} "
                  f"+ cache write {usage.get('cache_creation_input_tokens', 0)}, out {usage.get('output_tokens', 0)}")
    first = f"{t.first - t.start:.1f}s" if t.first else "never"
    return (f"turn {status} in {now - t.start:.1f}s: first output after {first}; {len(calls)} model calls "
            f"({', '.join(f'{c:.1f}s' for c in calls)}); tools {tools}; streamed {t.thinking} thinking and "
            f"{t.text} text characters{tokens}")


class TurnTimer:
    """Feed it every event the turn runner broadcasts; it logs one summary line per finished turn."""

    def __init__(self, label: str, logger: Optional[logging.Logger] = None) -> None:
        self.label = label
        self.log = logger or _log
        self.turns: dict[str, _Turn] = {}

    def observe(self, event: str, payload: dict) -> None:
        chat = str(payload.get("chat_id") or "")
        if not chat:
            return
        now = time.monotonic()
        if event in ("turn_start", "compact_start"):
            self.turns[chat] = _Turn(start=now, mark=now)
            return
        t = self.turns.get(chat)
        if t is None:
            return
        if not t.first and event in ("turn_delta", "turn_thinking", "turn_tool_use"):
            t.first = now
        if event == "turn_thinking":
            t.thinking += len(str(payload.get("text") or ""))
        elif event == "turn_delta":
            t.text += len(str(payload.get("text") or ""))
        elif event == "turn_tool_use":
            if not t.open_tools:
                t.calls.append(now - t.mark)
            t.open_tools[str(payload.get("id") or len(t.open_tools))] = (_short(str(payload.get("name") or "")), now)
        elif event == "turn_tool_result":
            name, began = t.open_tools.pop(str(payload.get("id") or ""), ("?", now))
            t.tools.append((name, now - began))
            if not t.open_tools:
                t.mark = now
        elif event == "turn_done":
            self.turns.pop(chat, None)
            self.log.info("[%s/bot] chat %s %s", self.label, chat[:8],
                          summary(t, now, str(payload.get("status") or "done"), payload.get("usage")))
