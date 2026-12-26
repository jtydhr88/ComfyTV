import asyncio
import contextvars
import logging
import sys
import types
from typing import Callable, Optional

_log = logging.getLogger(__name__)

ANCHOR = "comfy_agent_shared_tools"


def _anchor() -> types.ModuleType:
    module = sys.modules.get(ANCHOR)
    if module is None:
        module = types.ModuleType(ANCHOR)
        module.providers = {}
        module.context = contextvars.ContextVar(ANCHOR + ".context", default=None)
        sys.modules[ANCHOR] = module
    return module


def _providers() -> dict:
    return _anchor().providers


def current() -> Optional[dict]:
    """Who is calling a shared tool: `agent` (a label) and `chat` (a chat id), or `session` for an MCP client without a chat."""
    return _anchor().context.get()


def enter(context: Optional[dict]) -> contextvars.Token:
    return _anchor().context.set(context)


def leave(token: contextvars.Token) -> None:
    _anchor().context.reset(token)


def _progress() -> contextvars.ContextVar:
    return vars(_anchor()).setdefault("progress", contextvars.ContextVar(ANCHOR + ".progress", default=None))


def track_progress() -> dict:
    status: dict = {}
    _progress().set(status)
    return status


def tracked_progress() -> dict:
    status = _progress().get()
    return track_progress() if status is None else status


def report(message: str) -> None:
    status = _progress().get()
    if status is not None:
        status["message"] = message


def _calls() -> dict:
    return vars(_anchor()).setdefault("calls", {})


def _finished(chat_id: str, task: asyncio.Future) -> None:
    running = _calls().get(chat_id)
    if running is not None:
        running.discard(task)
        if not running:
            del _calls()[chat_id]


def track_call(chat_id: str, task: asyncio.Future) -> None:
    _calls().setdefault(chat_id, set()).add(task)
    task.add_done_callback(lambda done: _finished(chat_id, done))


def cancel_calls(chat_id: str) -> None:
    for task in _calls().pop(chat_id, ()):
        task.cancel()


def register(name: str, tools: Callable[[], dict], instructions: Callable[[], str] = lambda: "") -> None:
    """Offer tools to every agent in this process. `tools()` returns specs shaped like McpServer tools."""
    _providers()[name] = {"tools": tools, "instructions": instructions}


def unregister(name: str) -> None:
    _providers().pop(name, None)


def _panels() -> dict:
    return vars(_anchor()).setdefault("panels", {})


def register_panel(name: str, label: str, active: Callable[[], bool]) -> None:
    _panels()[name] = {"label": label, "active": active}


def active_panels() -> list[str]:
    labels = []
    for name, entry in _panels().items():
        try:
            if entry["active"]():
                labels.append(entry["label"])
        except Exception:
            _log.exception("chat panel %s failed to say whether it is on", name)
    return labels


def tools(exclude: set[str] = frozenset()) -> dict:
    merged: dict = {}
    for provider, entry in _providers().items():
        try:
            offered = entry["tools"]()
        except Exception:
            _log.exception("shared tool provider %s failed to list its tools", provider)
            continue
        for name, spec in offered.items():
            if name in exclude or name in merged:
                continue
            merged[name] = spec
    return merged


def titles(locale: str = "en") -> dict[str, str]:
    language = locale.split("-")[0].lower()
    return {name: spec.get("titles", {}).get(language) or spec["title"] for name, spec in tools().items() if spec.get("title")}


def instructions() -> str:
    parts = []
    for provider, entry in _providers().items():
        try:
            text = entry["instructions"]()
        except Exception:
            _log.exception("shared tool provider %s failed to give its instructions", provider)
            continue
        if text:
            parts.append(text)
    return "\n\n".join(parts)
