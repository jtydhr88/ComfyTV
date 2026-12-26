import contextvars
import logging
import time

from aiohttp import web
from server import PromptServer

from .. import storage
from ..bot.bot_asks import shared_context
from ..bot.mcp_server import McpServer, rpc_error
from . import agent_events
from ._common import routes
from .bot_turns import ACTIVE_TURNS
from .capabilities import VERSION
from .mcp_tools import TOOLS, _show_approval
from .shared_film import film_values, place_film

_log = logging.getLogger(__name__)

BOT_CHAT_ID: contextvars.ContextVar[str] = contextvars.ContextVar(
    "comfytv_bot_chat", default="")

_BROADCAST_THROTTLE_S = 60.0

_last_activity: float | None = None
_last_broadcast = 0.0


def _mark_activity() -> None:
    global _last_activity, _last_broadcast
    now = time.time()
    _last_activity = now
    if now - _last_broadcast < _BROADCAST_THROTTLE_S:
        return
    _last_broadcast = now
    try:
        PromptServer.instance.send_sync("comfytv-mcp-activity", {})
    except Exception:
        _log.exception("[ComfyTV/mcp] activity broadcast failed")


def _reset_activity() -> None:
    global _last_activity, _last_broadcast
    _last_activity = None
    _last_broadcast = 0.0

INSTRUCTIONS = (
    "Window into ComfyTV, the canvas-app layer running inside this ComfyUI. "
    "Call server_info first. Read tools report state (projects, canvas, "
    "workflows, outputs, assets, jobs, errors). Write tools (add_stage, "
    "set_stage, connect_stages, run_stage) drive the user's live canvas and "
    "are executed BY the open ComfyTV page (Comfy Desktop or a browser) — "
    "without a page they fail with a timeout. The canvas "
    "snapshot is mirrored from that page too, and mirroring only activates "
    "once an MCP client connects — right after connecting, retry get_canvas "
    "after ~10 seconds before concluding no page is open. Typical loop: "
    "get_canvas -> add_stage/set_stage/connect_stages -> run_stage -> poll "
    "get_canvas ('running' -> 'ok'/'error') and outputs. A stage result "
    "/view?filename=F&subfolder=S&type=output is the file 'S/F [output]' for "
    "tools that take a media file. For machine-level "
    "operations (installing nodes, downloading models, running raw ComfyUI "
    "workflows) pair this server with the official comfy-mcp server."
)


def _tool_visible(name: str) -> bool:
    if name in ("ask_user", "remember"):
        return bool(BOT_CHAT_ID.get())
    if name != "skill":
        return True
    from .. import skill_store
    return skill_store.skills_enabled()


def _shared_context() -> dict:
    return shared_context(BOT_CHAT_ID.get(), _show_approval, film=place_film, film_values=film_values)


def _show_progress(name: str, arguments: dict, message: str) -> None:
    chat_id = BOT_CHAT_ID.get()
    state = ACTIVE_TURNS.get(chat_id)
    blocks = state.blocks if state is not None else []
    done = {b.get("id") for b in blocks if b.get("type") == "tool_result"}
    for b in reversed(blocks):
        if (b.get("type") == "tool_use" and b.get("id") and b["id"] not in done
                and b["name"].split("__")[-1] == name and b["input"] == arguments):
            agent_events.tool_call(chat_id, state.message_id, b["id"], b["name"], "running", progress=message)
            return


def _prompts_list() -> list[dict]:
    from .. import skill_store
    return [
        {
            "name": s["name"],
            "title": s.get("display_name") or s["name"],
            "description": s["description"],
        }
        for s in skill_store.enabled_skills()
    ]


def _prompts_get(name: str) -> dict | None:
    from .. import skill_store
    entry = skill_store.find_enabled(name)
    if entry is None:
        return None
    return {
        "description": entry["description"],
        "messages": [{
            "role": "user",
            "content": {"type": "text", "text": skill_store.read_skill(name)},
        }],
    }


SERVER = McpServer(name="comfytv-mcp", title="ComfyTV", version=VERSION, instructions=INSTRUCTIONS,
                   tools=TOOLS, tool_visible=_tool_visible, prompts=_prompts_list, get_prompt=_prompts_get,
                   shared=True, shared_context=_shared_context, on_progress=_show_progress)
routes.get("/comfytv/bot/tool_titles")(SERVER.tool_titles)


@routes.get("/comfytv/mcp_activity")
async def mcp_activity(_request: web.Request) -> web.Response:
    return web.json_response({
        "active": _last_activity is not None,
        "last_seen": _last_activity,
    })


def _mcp_enabled() -> bool:
    try:
        return bool(storage.get_setting("enable-mcp"))
    except Exception:
        _log.exception("[ComfyTV/mcp] enable-mcp lookup failed")
        return False


@routes.post("/comfytv/mcp")
async def mcp_post(request: web.Request) -> web.Response:
    if not _mcp_enabled():
        return web.json_response(
            rpc_error(None, -32000,
                      "ComfyTV MCP is disabled — enable it in the ComfyTV "
                      "sidebar under Settings"),
            status=403,
        )
    _mark_activity()
    chat_id = str(request.query.get("bot_chat") or "")
    token = BOT_CHAT_ID.set(chat_id if chat_id and storage.get_bot_chat(chat_id) else "")
    try:
        return await SERVER.respond(request)
    finally:
        BOT_CHAT_ID.reset(token)


@routes.get("/comfytv/mcp")
async def mcp_get(_request: web.Request) -> web.Response:
    return web.json_response(
        {"error": "SSE streams are not supported; POST JSON-RPC messages instead"},
        status=405,
    )


@routes.delete("/comfytv/mcp")
async def mcp_delete(_request: web.Request) -> web.Response:
    return web.Response(status=200)
