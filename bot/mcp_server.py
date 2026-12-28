import asyncio
import contextvars
import json
import logging
import uuid
from typing import Awaitable, Callable, Optional

from aiohttp import web

from . import shared_tools

_log = logging.getLogger(__name__)

SUPPORTED_PROTOCOL_VERSIONS = ("2024-11-05", "2025-03-26", "2025-06-18")
DEFAULT_PROTOCOL_VERSION = "2025-06-18"
PROGRESS_INTERVAL_S = 30.0
PROGRESS_SHOWN_S = 1.0
STOPPED = "The user stopped the chat, so this tool call was cancelled before it finished. Nothing more of it runs."
NEXT_NOTE = ("this answer is for you; the user reads what you write next, so write it to the user, "
             "in the language of the user's messages")

_SESSION: contextvars.ContextVar[str] = contextvars.ContextVar("mcp_session", default="")


def rpc_result(msg_id, result: dict) -> dict:
    return {"jsonrpc": "2.0", "id": msg_id, "result": result}


def rpc_error(msg_id, code: int, message: str) -> dict:
    return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": code, "message": message}}


def progress_token(msg: dict):
    params = msg.get("params")
    meta = params.get("_meta") if isinstance(params, dict) and msg.get("method") == "tools/call" else None
    return meta.get("progressToken") if isinstance(meta, dict) else None


async def _event(reply: web.StreamResponse, message: dict) -> None:
    await reply.write(f"event: message\ndata: {json.dumps(message, ensure_ascii=False, default=str)}\n\n".encode())


def payload_to_content(payload, note: str = "") -> list[dict]:
    if note and isinstance(payload, dict):
        payload = {**payload, "next_note": note}
    images = payload.pop("_images", None) if isinstance(payload, dict) else None
    blocks = [{"type": "text", "text": json.dumps(payload, ensure_ascii=False, default=str)}]
    for img in images or []:
        blocks.append({"type": "image", "data": img["data"], "mimeType": img.get("mime") or "image/png"})
    return blocks


class McpServer:
    def __init__(self, *, name: str, title: str, version: str, instructions: str, tools: dict,
                 tool_visible: Callable[[str], bool] = lambda name: True,
                 prompts: Optional[Callable[[], list[dict]]] = None,
                 get_prompt: Optional[Callable[[str], Optional[dict]]] = None,
                 has_chat: Optional[Callable[[], bool]] = None,
                 chatless_guard: Optional[Callable[[str, dict], Optional[str]]] = None,
                 shared: bool = False,
                 shared_context: Optional[Callable[[], Optional[dict]]] = None,
                 shared_guard: Optional[Callable[[str, dict], Awaitable[Optional[dict]]]] = None,
                 on_progress: Optional[Callable[[str, dict, str], None]] = None) -> None:
        self.name = name
        self.title = title
        self.version = version
        self.instructions = instructions
        self.tools = tools
        self.tool_visible = tool_visible
        self.prompts = prompts
        self.get_prompt = get_prompt
        self.has_chat = has_chat
        self.chatless_guard = chatless_guard
        self.shared = shared
        self.shared_context = shared_context
        self.shared_guard = shared_guard
        self.on_progress = on_progress

    def chatless_refusal(self, name: str, spec: dict, arguments: dict) -> Optional[str]:
        """Why a call from a session without a chat is refused, or None. Only with has_chat set."""
        if self.has_chat is None or self.has_chat():
            return None
        if spec.get("needs_chat"):
            return spec.get("no_chat_error") or (
                f"{name} shows a card in a {self.title} chat; an external MCP client has no chat")
        if self.chatless_guard is not None:
            return self.chatless_guard(name, arguments)
        return None

    def initialize(self, params: dict) -> dict:
        requested = params.get("protocolVersion")
        version = requested if requested in SUPPORTED_PROTOCOL_VERSIONS else DEFAULT_PROTOCOL_VERSION
        capabilities: dict = {"tools": {}}
        if self.prompts is not None:
            capabilities["prompts"] = {}
        return {
            "protocolVersion": version,
            "capabilities": capabilities,
            "serverInfo": {"name": self.name, "title": self.title, "version": self.version},
            "instructions": self.full_instructions(),
        }

    def full_instructions(self) -> str:
        offered = shared_tools.instructions() if self.shared else ""
        return "\n\n".join(part for part in (self.instructions, offered) if part)

    def shared_specs(self) -> dict:
        return shared_tools.tools(exclude=set(self.tools)) if self.shared else {}

    def tools_list(self) -> dict:
        tools = []
        own = {name: spec for name, spec in self.tools.items()
               if self.tool_visible(name) and ("offered" not in spec or spec["offered"]())}
        for name, spec in {**own, **self.shared_specs()}.items():
            describe = spec.get("describe")
            tool = {"name": name, "description": describe() if describe else spec["description"], "inputSchema": spec["inputSchema"]}
            if spec.get("title"):
                tool["title"] = spec["title"]
            if spec.get("annotations"):
                tool["annotations"] = spec["annotations"]
            tools.append(tool)
        return {"tools": tools}

    async def tools_call(self, params: dict) -> Optional[dict]:
        name = params.get("name")
        shared = name not in self.tools
        if shared:
            spec = self.shared_specs().get(name)
        else:
            spec = self.tools[name] if self.tool_visible(name) else None
        if spec is None:
            return None
        if shared:
            token = shared_tools.enter(self.caller())
            try:
                note = NEXT_NOTE if self.caller().get("chat") else ""
                return await self._call(name, self._guarded(name, spec), params, note)
            finally:
                shared_tools.leave(token)
        return await self._call(name, spec, params)

    def _guarded(self, name: str, spec: dict) -> dict:
        if self.shared_guard is None:
            return spec

        async def handler(arguments: dict) -> dict:
            instead = await self.shared_guard(name, arguments)
            return await spec["handler"](arguments) if instead is None else instead
        return {**spec, "handler": handler}

    def caller(self) -> dict:
        context = dict((self.shared_context() if self.shared_context else None) or {})
        context.setdefault("agent", self.title)
        if not context.get("chat") and _SESSION.get():
            context["session"] = _SESSION.get()
        return context

    async def _call(self, name: str, spec: dict, params: dict, note: str = "") -> dict:
        arguments = params.get("arguments") or {}
        if not isinstance(arguments, dict):
            arguments = {}
        refusal = self.chatless_refusal(name, spec, arguments)
        if refusal:
            return {"content": [{"type": "text", "text": refusal}], "isError": True}
        handler: Callable[[dict], Awaitable] = spec["handler"]
        status = shared_tools.tracked_progress() if self.on_progress else {}
        job = asyncio.ensure_future(handler(arguments))
        chat = self.caller().get("chat") if self.shared_context else None
        if chat:
            shared_tools.track_call(chat, job)
        try:
            shown = None
            while not (await asyncio.wait({job}, timeout=PROGRESS_SHOWN_S if self.on_progress else None))[0]:
                if status.get("message") != shown:
                    shown = status["message"]
                    self.on_progress(name, arguments, shown)
        finally:
            job.cancel()
        if job.cancelled():
            return {"content": [{"type": "text", "text": STOPPED}], "isError": True}
        tail = f"\n\n{note}" if note else ""
        try:
            return {"content": payload_to_content(job.result(), note), "isError": False}
        except (ValueError, TypeError, KeyError) as e:
            return {"content": [{"type": "text", "text": f"{type(e).__name__}: {e}{tail}"}], "isError": True}
        except Exception as e:
            _log.exception("[%s] tool %s failed", self.name, name)
            return {"content": [{"type": "text", "text": f"{type(e).__name__}: {e}{tail}"}], "isError": True}

    async def dispatch(self, msg: dict) -> Optional[dict]:
        if "id" not in msg:
            return None
        method = msg.get("method")
        msg_id = msg.get("id")
        params = msg.get("params")
        if params is None:
            params = {}
        if not isinstance(params, dict):
            return rpc_error(msg_id, -32602, "params must be an object")
        if method == "initialize":
            return rpc_result(msg_id, self.initialize(params))
        if method == "ping":
            return rpc_result(msg_id, {})
        if method == "tools/list":
            return rpc_result(msg_id, self.tools_list())
        if method == "tools/call":
            outcome = await self.tools_call(params)
            if outcome is None:
                return rpc_error(msg_id, -32602, f"unknown tool {params.get('name')!r}")
            return rpc_result(msg_id, outcome)
        if method == "resources/list":
            return rpc_result(msg_id, {"resources": []})
        if method == "resources/templates/list":
            return rpc_result(msg_id, {"resourceTemplates": []})
        if method == "prompts/list":
            return rpc_result(msg_id, {"prompts": self.prompts() if self.prompts is not None else []})
        if method == "prompts/get" and self.get_prompt is not None:
            outcome = self.get_prompt(str(params.get("name") or ""))
            if outcome is None:
                return rpc_error(msg_id, -32602, f"unknown prompt {params.get('name')!r}")
            return rpc_result(msg_id, outcome)
        return rpc_error(msg_id, -32601, f"method not found: {method}")

    async def tool_titles(self, request: web.Request) -> web.Response:
        return web.json_response(shared_tools.titles(request.query.get("locale", "en")) if self.shared else {})

    async def respond(self, request: web.Request) -> web.Response:
        try:
            msg = await request.json()
        except ValueError:
            return web.json_response(rpc_error(None, -32700, "parse error"), status=400)
        if isinstance(msg, list):
            return web.json_response(rpc_error(None, -32600, "batch requests are not supported"), status=400)
        if not isinstance(msg, dict) or msg.get("jsonrpc") != "2.0":
            return web.json_response(rpc_error(None, -32600, "invalid JSON-RPC 2.0 message"), status=400)
        token = _SESSION.set(request.headers.get("Mcp-Session-Id", ""))
        try:
            progress = progress_token(msg)
            if progress is not None and "text/event-stream" in request.headers.get("Accept", ""):
                return await self.stream(request, msg, progress)
            response = await self.dispatch(msg)
        finally:
            _SESSION.reset(token)
        if response is None:
            return web.Response(status=202)
        http_response = web.json_response(response)
        if msg.get("method") == "initialize" and "result" in response:
            http_response.headers["Mcp-Session-Id"] = uuid.uuid4().hex
        return http_response

    async def stream(self, request: web.Request, msg: dict, progress) -> web.StreamResponse:
        reply = web.StreamResponse(headers={"Content-Type": "text/event-stream", "Cache-Control": "no-cache"})
        await reply.prepare(request)
        status = shared_tools.track_progress()
        call = asyncio.ensure_future(self.dispatch(msg))
        sent = 0
        while not (await asyncio.wait({call}, timeout=PROGRESS_INTERVAL_S))[0]:
            sent += 1
            note = {"progressToken": progress, "progress": sent}
            if status.get("message"):
                note["message"] = status["message"]
            await _event(reply, {"jsonrpc": "2.0", "method": "notifications/progress", "params": note})
        await _event(reply, call.result())
        await reply.write_eof()
        return reply
