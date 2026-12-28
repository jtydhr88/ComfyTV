import asyncio
import logging
import time
from typing import Awaitable, Callable, Optional, Protocol

from . import bot_asks
from ._cli_common import run_watched
from .agent_host import COMFY_MCP_ALLOWED_TOOLS
from .errors import code_of, coded
from .providers import BotEvent, TurnHandle, TurnRequest, get_provider
from .turn_timing import TurnTimer

_log = logging.getLogger(__name__)

PERSIST_INTERVAL_S = 3.0
STOP_GRACE_S = 1.5
TITLE_MAX = 48


class ChatStore(Protocol):
    def get_chat(self, chat_id: str) -> Optional[dict]: ...

    def list_messages(self, chat_id: str) -> list[dict]: ...

    def create_message(self, *, chat_id: str, role: str, blocks: list[dict], status: str,
                       parent_id: Optional[str]) -> dict: ...

    def update_message(self, chat_id: str, message_id: str, **fields) -> Optional[dict]: ...

    def update_chat(self, chat_id: str, **fields) -> Optional[dict]: ...


SUMMARY_PREFIX = "[Summary of the earlier conversation, compressed to save context]\n"
COMPACT_PROMPT = (
    "Compress our conversation so far into a summary that a fresh session can continue from: the user's goals "
    "and preferences, decisions made, ids of what you created and what each holds, open tasks and next "
    "steps. Reply with the summary only, in the user's language, and do not call any tools.")
SUBAGENT_REPLY_MAX = 800


class TurnState:
    def __init__(self, handle: TurnHandle, chat_id: str, message_id: str, client_id: str = "",
                 subagents: bool = False) -> None:
        self.handle = handle
        self.chat_id = chat_id
        self.message_id = message_id
        self.client_id = client_id
        self.blocks: list[dict] = []
        self.last_persist = 0.0
        self.tool_started: dict[str, float] = {}
        self.subagents = subagents
        self.children: list[TurnHandle] = []
        self.stopped = False
        self.hold_queue = False
        self.task: Optional[asyncio.Task] = None


def allowed_tools(mcp_name: str, comfy_mcp_argv: list[str]) -> list[str]:
    tools = [f"mcp__{mcp_name}__*"]
    if comfy_mcp_argv:
        tools += [f"mcp__comfy__{t}" for t in COMFY_MCP_ALLOWED_TOOLS]
    return tools


def compact_summary(row: dict) -> str:
    return next((str(b.get("text") or "") for b in row.get("blocks") or []
                 if isinstance(b, dict) and b.get("type") == "compact" and b.get("status") == "done"), "")


def derive_title(text: str, fallback: str) -> str:
    line = " ".join(text.split())
    return line[:TITLE_MAX] if line else fallback


def mark_interim(blocks: list[dict]) -> bool:
    """Marks the text written since the last tool step as interim; returns whether anything changed."""
    marked = False
    for block in reversed(blocks):
        kind = block.get("type")
        if kind == "text":
            if not block.get("interim"):
                block["interim"] = True
                marked = True
        elif kind != "thinking":
            break
    return marked


def apply_event(state: TurnState, ev: BotEvent) -> Optional[dict]:
    if ev.t in ("delta", "thinking"):
        kind = "text" if ev.t == "delta" else "thinking"
        if state.blocks and state.blocks[-1].get("type") == kind:
            state.blocks[-1]["text"] += ev.text
        else:
            state.blocks.append({"type": kind, "text": ev.text})
        return {"event": f"turn_{'delta' if ev.t == 'delta' else 'thinking'}", "text": ev.text}
    if ev.t == "tool_use":
        block = {"type": "tool_use", "name": ev.name, "input": ev.input or {}}
        payload = {"event": "turn_tool_use", "name": ev.name, "input": ev.input or {}}
        if ev.id:
            block["id"] = payload["id"] = ev.id
            state.tool_started[ev.id] = time.monotonic()
        state.blocks.append(block)
        return payload
    if ev.t == "tool_result":
        tool_status = "error" if ev.is_error else "success"
        block = {"type": "tool_result", "name": ev.name, "text": ev.text, "status": tool_status}
        payload = {"event": "turn_tool_result", "name": ev.name, "text": ev.text, "status": tool_status}
        if ev.id:
            block["id"] = payload["id"] = ev.id
            started = state.tool_started.pop(ev.id, None)
            if started is not None:
                block["duration_ms"] = payload["duration_ms"] = int((time.monotonic() - started) * 1000)
        state.blocks.append(block)
        return payload
    return None


class TurnRunner:
    def __init__(self, *, label: str, mcp_name: str, store: ChatStore,
                 broadcast: Callable[[str, dict], None],
                 spawn: Callable[[Awaitable[None], str], None],
                 mcp_endpoint: Callable[[str], str],
                 comfy_mcp_argv: Callable[[], list[str]],
                 provider_model: Callable[[str], str],
                 replay_text: Callable[[list[dict]], str],
                 finish_notice: Callable[[list[dict]], Optional[dict]],
                 fallback_title: str = "",
                 on_event: Optional[Callable[[str, str, BotEvent, dict], None]] = None,
                 on_done: Optional[Callable[[str, str, list[dict], str, Optional[dict]], None]] = None,
                 summaries: bool = False,
                 web_search: Optional[Callable[[], bool]] = None,
                 timing: bool = False,
                 interim_text: bool = False,
                 error_codes: bool = False,
                 stopped_status: bool = False,
                 hold_queue_on_stop: bool = False,
                 stop_grace: bool = False,
                 long_run_approvals: bool = False) -> None:
        self.label = label
        self.mcp_name = mcp_name
        self.store = store
        self.broadcast = broadcast
        self.spawn = spawn
        self.mcp_endpoint = mcp_endpoint
        self.comfy_mcp_argv = comfy_mcp_argv
        self.provider_model = provider_model
        self.replay_text = replay_text
        self.finish_notice = finish_notice
        self.fallback_title = fallback_title
        self.on_event = on_event
        self.on_done = on_done
        self.summaries = summaries
        self.web_search = web_search
        self.timer = TurnTimer(label) if timing else None
        self.interim_text = interim_text
        self.error_codes = error_codes
        self.stopped_status = stopped_status
        self.hold_queue_on_stop = hold_queue_on_stop
        self.stop_grace = stop_grace
        # long_run_approvals: a run approval waits as long as a question does, or until the turn is stopped
        if long_run_approvals:
            bot_asks.wait_for_approvals_like_asks()
        self.active: dict[str, TurnState] = {}
        self.queued: dict[str, list[dict]] = {}

    def _send(self, event: str, payload: dict) -> None:
        if self.timer is not None:
            self.timer.observe(event, payload)
        self.broadcast(event, payload)

    def replay_history(self, chat_id: str, current_message_id: str) -> list[dict]:
        rows = self.store.list_messages(chat_id)
        current = next((r for r in rows if r["id"] == current_message_id), None)
        skip = {current_message_id}
        if current and current.get("parent_id"):
            skip.add(current["parent_id"])
        history = []
        for row in rows:
            if self.summaries and (summary := compact_summary(row)):
                history = [{"role": "user", "text": SUMMARY_PREFIX + summary}]
                continue
            if row["id"] in skip or row["role"] not in ("user", "assistant"):
                continue
            text = self.replay_text([b for b in row["blocks"] if isinstance(b, dict)])
            if text:
                history.append({"role": row["role"], "text": text})
        return history

    def latest_summary(self, chat_id: str) -> str:
        return next((s for s in map(compact_summary, reversed(self.store.list_messages(chat_id))) if s), "")

    def begin(self, chat: dict, *, text: str, provider_text: str, attachments: list[dict],
              user_msg: dict, client_id: str = "", subagents: bool = False) -> dict:
        assistant_msg = self.store.create_message(chat_id=chat["id"], role="assistant", blocks=[],
                                                  status="streaming", parent_id=user_msg["id"])
        state = TurnState(TurnHandle(), chat["id"], assistant_msg["id"], client_id, subagents)
        self.active[chat["id"]] = state
        self._send("turn_start", {"chat_id": chat["id"], "user_message": user_msg,
                                  "assistant_message": assistant_msg})
        self.spawn(self._run(chat, text, state, provider_text=provider_text, attachments=attachments),
                   f"{self.mcp_name}-bot-{chat['id'][:8]}")
        return assistant_msg

    async def _run(self, chat: dict, text: str, state: TurnState, *, provider_text: Optional[str],
                   attachments: list[dict]) -> None:
        chat_id = chat["id"]
        provider = get_provider(chat["provider"])
        state.task = asyncio.current_task()
        # The chat panels need the POST ack before the first delta reaches them.
        await asyncio.sleep(0.1)

        async def emit(ev: BotEvent) -> None:
            if ev.t == "session":
                if not ev.id:
                    return
                if self.store.update_message(chat_id, state.message_id, resume_token_after=ev.id) is None:
                    raise RuntimeError("bot message no longer exists")
                if self.store.update_chat(chat_id, resume_token=ev.id) is None:
                    raise RuntimeError("bot chat no longer exists")
                return
            if ev.t == "tool_use" and self.interim_text and mark_interim(state.blocks):
                self._send("turn_interim", {"chat_id": chat_id, "message_id": state.message_id})
            payload = apply_event(state, ev)
            if payload is None:
                return
            payload.update({"chat_id": chat_id, "message_id": state.message_id})
            self._send(payload.pop("event"), payload)
            if self.on_event is not None:
                self.on_event(chat_id, state.message_id, ev, payload)
            now = time.monotonic()
            if ev.t in ("tool_use", "tool_result") or now - state.last_persist > PERSIST_INTERVAL_S:
                state.last_persist = now
                self.store.update_message(chat_id, state.message_id, blocks=state.blocks)

        comfy_mcp_argv = self.comfy_mcp_argv()
        try:
            history = None
            user_text = provider_text if provider_text is not None else text
            if not provider.capabilities().stateful:
                try:
                    history = self.replay_history(chat_id, state.message_id)
                except Exception:
                    _log.exception("[%s/bot] history replay failed for %s", self.label, chat_id)
            elif self.summaries and not chat.get("resume_token"):
                summary = self.latest_summary(chat_id)
                if summary:
                    user_text = f"{SUMMARY_PREFIX}{summary}\n\n{user_text}"
            result = await provider.send(
                TurnRequest(
                    chat_id=chat_id,
                    user_text=user_text,
                    resume_token=chat.get("resume_token"),
                    history=history,
                    mcp_endpoint=self.mcp_endpoint(chat_id),
                    allowed_tools=allowed_tools(self.mcp_name, comfy_mcp_argv),
                    attachments=attachments or [],
                    model=self.provider_model(chat["provider"]),
                    comfy_mcp_argv=comfy_mcp_argv,
                    web_search=bool(self.web_search()) if self.web_search is not None else False,
                ),
                emit,
                state.handle,
            )
        except asyncio.CancelledError:
            # stop_grace: stop_turn cancels a turn whose agent did not return after the stop.
            if not (state.stopped and self.stop_grace):
                raise
            current = asyncio.current_task()
            if current is not None and hasattr(current, "uncancel"):
                current.uncancel()
            result, error, code, params = None, "", "", {}
            status = "stopped" if self.stopped_status else "aborted"
        except Exception as e:
            _log.exception("[%s/bot] turn failed for chat %s", self.label, chat_id)
            result = None
            error = str(e) or type(e).__name__
            code, params = code_of(e)
            status = "error"
        else:
            code, params = code_of(result.error)
            error = str(result.error)
            aborted = result.aborted or (state.stopped and self.stop_grace)
            status = "aborted" if aborted else ("error" if error else "done")
            if status == "aborted" and state.stopped and self.stopped_status:
                status = "stopped"

        self.active.pop(chat_id, None)
        bot_asks.cancel_chat_asks(chat_id)
        token = result.resume_token if result else None
        usage = result.usage if result else None
        if error:
            notice = {"type": "notice", "level": "error", "text": error}
            if self.error_codes and code:
                notice.update(code=code, params=params)
            state.blocks.append(notice)
        elif status == "done":
            notice = self.finish_notice(state.blocks)
            if notice:
                state.blocks.append(notice)
        self.store.update_message(chat_id, state.message_id, blocks=state.blocks, status=status,
                                  resume_token_after=token, usage=usage)
        updates: dict = {"resume_token": token} if token else {}
        if not (chat.get("title") or "").strip():
            updates["title"] = derive_title(text, self.fallback_title)
        if updates:
            self.store.update_chat(chat_id, **updates)
        done = {"chat_id": chat_id, "message_id": state.message_id, "status": status, "error": error,
                "title": updates.get("title"), "usage": usage}
        if self.error_codes:
            done.update(error_code=code, error_params=params)
        self._send("turn_done", done)
        if self.on_done is not None:
            self.on_done(chat_id, state.message_id, state.blocks, error, usage)
        if state.stopped and state.hold_queue and self.hold_queue_on_stop:
            self.hold_queued(chat_id)
        self.drain(chat_id)

    def hold_queued(self, chat_id: str) -> None:
        """Keeps the chat's queued messages waiting until the user sends (send_queued) or drops them."""
        held = []
        for item in self.queued.get(chat_id, []):
            if not item.get("held"):
                item["held"] = True
                held.append(item["user_msg"]["id"])
        if held:
            self._send("queue_held", {"chat_id": chat_id, "message_ids": held})

    def drain(self, chat_id: str) -> None:
        queue = self.queued.get(chat_id)
        if not queue:
            self.queued.pop(chat_id, None)
            return
        item = next((i for i in queue if not i.get("held")), None)
        if item is None:
            return
        queue.remove(item)
        if not queue:
            self.queued.pop(chat_id, None)
        chat = self.store.get_chat(chat_id)
        if chat is None:
            return
        user_msg = self.store.update_message(chat_id, item["user_msg"]["id"], status="done")
        self.begin(chat, text=item["text"], provider_text=item["provider_text"],
                   attachments=item["attachments"], user_msg=user_msg or item["user_msg"],
                   client_id=item.get("client_id", ""), subagents=item.get("subagents", False))

    def drop_queued(self, chat_id: str, message_ids: list[str]) -> None:
        # Needs a store with delete_message(chat_id, message_id).
        self.queued[chat_id] = [item for item in self.queued.get(chat_id, [])
                                if item["user_msg"]["id"] not in message_ids]
        if not self.queued[chat_id]:
            self.queued.pop(chat_id, None)
        for message_id in message_ids:
            self.store.delete_message(chat_id, message_id)
        self._send("messages_deleted", {"chat_id": chat_id, "message_ids": message_ids})

    def promote_queued(self, chat_id: str, message_id: str) -> bool:
        queue = self.queued.get(chat_id, [])
        item = next((i for i in queue if i["user_msg"]["id"] == message_id), None)
        if item is None:
            return False
        queue.remove(item)
        queue.insert(0, item)
        item.pop("held", None)
        return True

    async def send_queued(self, chat_id: str, message_id: str) -> bool:
        """Sends a queued message now: stops the running turn so it runs next (the rest of the queue keeps its
        place), or starts it at once when the chat is idle, for example after a stop held the queue."""
        if not self.promote_queued(chat_id, message_id):
            return False
        if chat_id in self.active:
            return await self.stop_turn(chat_id, hold_queue=False)
        self.drain(chat_id)
        return True

    async def stop_turn(self, chat_id: str, *, hold_queue: bool = True) -> bool:
        state = self.active.get(chat_id)
        chat = self.store.get_chat(chat_id)
        provider = get_provider(chat["provider"]) if chat else None
        if state is None or provider is None:
            return False
        state.stopped = True
        state.hold_queue = hold_queue
        for child in list(state.children):
            await provider.stop(child)
        await provider.stop(state.handle)
        task = state.task
        if self.stop_grace and task is not None and not task.done() and task is not asyncio.current_task():
            done, _ = await asyncio.wait({task}, timeout=STOP_GRACE_S)
            if not done:
                task.cancel()
                await asyncio.wait({task}, timeout=STOP_GRACE_S)
        return True

    def begin_compact(self, chat: dict, prompt: str = COMPACT_PROMPT) -> dict:
        message = self.store.create_message(chat_id=chat["id"], role="assistant",
                                            blocks=[{"type": "compact", "status": "running"}],
                                            status="streaming", parent_id=None)
        state = TurnState(TurnHandle(), chat["id"], message["id"])
        self.active[chat["id"]] = state
        self._send("compact_start", {"chat_id": chat["id"], "message": message})
        self.spawn(self._compact(chat, state, prompt), f"{self.mcp_name}-compact-{chat['id'][:8]}")
        return message

    async def _compact(self, chat: dict, state: TurnState, prompt: str) -> None:
        provider = get_provider(chat["provider"])
        parts: list[str] = []

        async def emit(ev: BotEvent) -> None:
            if ev.t == "delta":
                parts.append(ev.text)

        try:
            stateful = provider.capabilities().stateful
            history = None if stateful else self.replay_history(chat["id"], state.message_id)
            result = await provider.send(TurnRequest(
                chat_id=chat["id"], user_text=prompt, resume_token=chat.get("resume_token"), history=history,
                model=self.provider_model(chat["provider"])), emit, state.handle)
            error = result.error or (coded("compact_stopped") if result.aborted else "")
        except Exception as e:
            _log.exception("[%s/bot] compaction failed for chat %s", self.label, chat["id"])
            error = str(e) or type(e).__name__
        summary = "".join(parts).strip()
        if not error and not summary:
            error = coded("compact_empty")
        code, params = code_of(error)
        error = str(error)
        self.active.pop(chat["id"], None)
        block = ({"type": "compact", "status": "error", "text": error} if error
                 else {"type": "compact", "status": "done", "text": summary})
        if error and code and self.error_codes:
            block.update(code=code, params=params)
        self.store.update_message(chat["id"], state.message_id, blocks=[block],
                                  status="error" if error else "done")
        if not error:
            self.store.update_chat(chat["id"], resume_token="")
        done = {"chat_id": chat["id"], "message_id": state.message_id, "status": "error" if error else "done",
                "error": error, "title": None, "usage": None}
        if self.error_codes:
            done.update(error_code=code, error_params=params)
        self._send("turn_done", done)
        self.drain(chat["id"])

    async def run_subagents(self, chat_id: str, tasks: list[dict], *, guide: str,
                            reply_max: int = SUBAGENT_REPLY_MAX) -> list[dict]:
        state = self.active.get(chat_id)
        chat = self.store.get_chat(chat_id)
        if state is None or chat is None:
            raise ValueError("sub-agents run only inside an active agent turn")
        if state.children:
            raise ValueError("sub-agents cannot start more sub-agents")
        return list(await asyncio.gather(*(self._subagent(chat, state, i, task, guide, reply_max)
                                           for i, task in enumerate(tasks))))

    async def _subagent(self, chat: dict, state: TurnState, index: int, task: dict, guide: str,
                        reply_max: int) -> dict:
        provider = get_provider(chat["provider"])
        handle = TurnHandle()
        state.children.append(handle)
        reply: list[str] = []
        tools: list[str] = []

        async def emit(ev: BotEvent) -> None:
            handle.touch()
            if ev.t == "delta":
                reply.append(ev.text)
            elif ev.t == "tool_use":
                tools.append(ev.name.rpartition("__")[2])

        try:
            result = await run_watched(provider.send(TurnRequest(
                chat_id=f"{chat['id']}-sub{index}", user_text=guide + task["task"], history=[],
                mcp_endpoint=self.mcp_endpoint(chat["id"]), allowed_tools=allowed_tools(self.mcp_name, []),
                model=self.provider_model(chat["provider"])), emit, handle), handle, state.handle)
        finally:
            state.children.remove(handle)
        status = "stopped" if result.aborted else "error" if result.error else "done"
        out = {"name": task.get("name", ""), "status": status, "reply": "".join(reply).strip()[:reply_max],
               "tools": tools}
        if result.error:
            out["error"] = result.error
        return out
