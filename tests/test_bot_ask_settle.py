import asyncio
import json
from types import SimpleNamespace

import pytest


@pytest.fixture()
def ask_env(monkeypatch):
    from ComfyTV import storage
    from ComfyTV.api import agent_events, bot_turns
    from ComfyTV.bot import bot_asks
    saved, resolved = [], []
    monkeypatch.setattr(storage, "update_bot_message", lambda mid, **f: saved.append(json.loads(f["content"])))
    monkeypatch.setattr(bot_turns, "_broadcast", lambda *a: None)
    monkeypatch.setattr(agent_events, "ask", lambda *a: None)
    monkeypatch.setattr(agent_events, "ask_resolved", lambda *a: resolved.append(a))
    yield SimpleNamespace(saved=saved, resolved=resolved, bot_asks=bot_asks)
    bot_asks.PENDING.clear()
    bot_asks.ANSWERED_APPROVALS.clear()


EFFECT = {"prompt": "Pack: change it?", "options": [{"id": "once", "label": "Once"}, {"id": "deny", "label": "No"}],
          "min_selections": 1, "max_selections": 1, "allow_other": False, "kind": "app_effect", "app": "Pack", "effect": "edit"}


@pytest.fixture()
def turn(ask_env, monkeypatch):
    from ComfyTV.api import bot, mcp
    monkeypatch.setitem(bot.ACTIVE_TURNS, "c1", SimpleNamespace(message_id="m1", blocks=[]))
    token = mcp.BOT_CHAT_ID.set("c1")
    yield mcp._shared_context()
    mcp.BOT_CHAT_ID.reset(token)


async def test_a_shared_tool_asks_in_the_chat_that_calls_it(ask_env, turn):
    from ComfyTV.api import mcp
    assert turn["chat"] == "c1" and turn["film"] is mcp.place_film
    for answer in ("once", "deny"):
        asked = asyncio.ensure_future(turn["ask"](EFFECT))
        await asyncio.sleep(0)
        ask_env.bot_asks.resolve_ask(next(iter(ask_env.bot_asks.PENDING)), "answered", [answer])
        assert (await asked)["selected"] == [answer]
    mcp.BOT_CHAT_ID.set("")
    assert mcp._shared_context() == {"film": mcp.place_film, "film_values": mcp.film_values}


async def test_a_stopped_chat_closes_the_card_a_tool_waits_on(ask_env, turn):
    from ComfyTV.bot import shared_tools
    asked = asyncio.ensure_future(turn["ask"](EFFECT))
    shared_tools.track_call("c1", asked)
    await asyncio.sleep(0)
    ask_env.bot_asks.cancel_chat_asks("c1", include_run_approvals=True)
    with pytest.raises(asyncio.CancelledError):
        await asked
    assert ask_env.resolved[-1][3] == "cancelled" and not ask_env.bot_asks.PENDING


async def test_a_running_render_tells_its_frame_at_its_step(turn, monkeypatch):
    from ComfyTV.api import bot, mcp
    from ComfyTV.bot import mcp_server, shared_tools
    monkeypatch.setattr(mcp_server, "PROGRESS_SHOWN_S", 0.02)
    told = []
    monkeypatch.setattr(mcp.agent_events, "emit", lambda event, data: told.append((event, data)))
    use = {"type": "tool_use", "name": "mcp__comfytv__pack_render", "input": {"film": "intro"}}
    bot.ACTIVE_TURNS["c1"].blocks += [{**use, "id": "t1"}, {"type": "tool_result", "id": "t1"}, {**use, "id": "t2"},
                                      {**use, "id": "t3", "input": {"film": "outro"}}]

    async def render(_args):
        shared_tools.report("render of intro: node 19, frame 3 of 90")
        await asyncio.sleep(0.1)
        return {}

    shared_tools.register("pack", lambda: {"pack_render": {"description": "d", "inputSchema": {"type": "object"}, "handler": render}})
    try:
        await mcp.SERVER.tools_call({"name": "pack_render", "arguments": {"film": "intro"}})
    finally:
        shared_tools.unregister("pack")
    assert told == [("agent_tool_call", {"thread_id": "c1", "message_id": "m1", "tool_call_id": "t2", "tool_name": "mcp__comfytv__pack_render",
                                         "status": "running", "progress": "render of intro: node 19, frame 3 of 90"})]


async def test_a_late_answer_to_a_pending_approval_resolves_its_card(ask_env):
    from ComfyTV.api.mcp_tools.bot_tools import _await_ask
    state = SimpleNamespace(message_id="m1", blocks=[])
    spec = {"prompt": "Run stage 3?", "options": [{"id": "run", "label": "Run"}, {"id": "cancel", "label": "Cancel"}],
            "min_selections": 1, "max_selections": 1, "allow_other": False, "kind": ask_env.bot_asks.RUN_APPROVAL_KIND}
    outcome = await _await_ask("c1", state, spec, timeout=0.01, keep_pending_on_timeout=True)
    assert outcome["status"] == "pending"
    assert ask_env.resolved == []
    ask_env.bot_asks.resolve_ask(outcome["ask_id"], "answered", ["cancel"])
    await asyncio.sleep(0)
    assert ask_env.resolved == [("c1", "m1", outcome["ask_id"], "answered", ["cancel"], "")]
    assert ask_env.saved[-1][0]["status"] == "answered"
