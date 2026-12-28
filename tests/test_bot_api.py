from __future__ import annotations

import asyncio
import json

import pytest

from conftest import wait_bot_done as _wait_done
from ComfyTV.bot.providers import BotEvent, TurnResult

@pytest.fixture()
def client(bot_client):
    return bot_client


@pytest.fixture()
def active_turn(client, fake_provider):
    from ComfyTV import storage
    from ComfyTV.api.bot import ACTIVE_TURNS
    from ComfyTV.bot.providers import TurnHandle
    from ComfyTV.bot.turns import TurnState
    chat = storage.create_bot_chat(provider="fake-test")
    msg = storage.create_bot_message(chat_id=chat["id"], role="assistant", status="streaming")
    ACTIVE_TURNS[chat["id"]] = state = TurnState(TurnHandle(), chat["id"], msg["id"], subagents=True)
    return chat, state


class TestBotEndpoints:
    async def test_status_lists_providers(self, client, fake_provider):
        resp = await client.get("/comfytv/bot/status")
        data = await resp.json()
        ids = {p["id"] for p in data["providers"]}
        assert "fake-test" in ids
        entry = next(p for p in data["providers"] if p["id"] == "fake-test")
        assert entry["available"] is True
        assert entry["stateful"] is True

    async def test_chat_crud(self, client, fake_provider):
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat = (await resp.json())["chat"]
        assert chat["provider"] == "fake-test"

        resp = await client.get("/comfytv/bot/chats")
        chats = (await resp.json())["chats"]
        assert [c["id"] for c in chats] == [chat["id"]]

        resp = await client.patch(f"/comfytv/bot/chats/{chat['id']}",
                                  json={"title": "renamed", "pinned": True})
        updated = (await resp.json())["chat"]
        assert updated["title"] == "renamed"
        assert updated["pinned"] is True

        resp = await client.patch(f"/comfytv/bot/chats/{chat['id']}",
                                  json={"archived": True})
        assert (await resp.json())["chat"]["archived"] is True
        resp = await client.get("/comfytv/bot/chats")
        assert (await resp.json())["chats"] == []

        resp = await client.delete(f"/comfytv/bot/chats/{chat['id']}")
        assert (await resp.json())["ok"] is True
        resp = await client.get(f"/comfytv/bot/chats/{chat['id']}")
        assert resp.status == 404

    async def test_unknown_provider_rejected(self, client):
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "nope"})
        assert resp.status == 400

    async def test_send_assembles_blocks_and_title(self, client, fake_provider):
        fake_provider.script = [
            BotEvent(t="thinking", text="Plan "),
            BotEvent(t="thinking", text="first"),
            BotEvent(t="delta", text="I will "),
            BotEvent(t="delta", text="check."),
            BotEvent(t="tool_use", name="mcp__comfytv__get_canvas", input={}),
            BotEvent(t="tool_result", name="mcp__comfytv__get_canvas",
                     text="{}"),
            BotEvent(t="delta", text="Done."),
        ]
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat = (await resp.json())["chat"]
        resp = await client.post(f"/comfytv/bot/chats/{chat['id']}/send",
                                 json={"text": "看下画布"})
        assert resp.status == 200
        body = await resp.json()
        assert body["assistant_message"]["status"] == "streaming"

        data = await _wait_done(client, chat["id"])
        assistant = data["messages"][-1]
        blocks = json.loads(assistant["content"])
        assert [b["type"] for b in blocks] == [
            "thinking", "text", "tool_use", "tool_result", "text"]
        assert blocks[0]["text"] == "Plan first"
        assert blocks[1]["text"] == "I will check."
        assert assistant["status"] == "done"
        assert assistant["resume_token_after"] == "tok-1"
        assert data["chat"]["resume_token"] == "tok-1"
        assert data["chat"]["title"] == "看下画布"
        assert fake_provider.last_turn.allowed_tools == ["mcp__comfytv__*"]
        assert "/comfytv/mcp?bot_chat=" in fake_provider.last_turn.mcp_endpoint

    async def test_second_turn_resumes(self, client, fake_provider):
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat = (await resp.json())["chat"]
        await client.post(f"/comfytv/bot/chats/{chat['id']}/send",
                          json={"text": "one"})
        await _wait_done(client, chat["id"])
        await client.post(f"/comfytv/bot/chats/{chat['id']}/send",
                          json={"text": "two"})
        await _wait_done(client, chat["id"])
        assert fake_provider.last_turn.resume_token == "tok-1"

    async def test_busy_chat_queues_send_and_drains(self, client, fake_provider):
        fake_provider.gate = asyncio.Event()
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat = (await resp.json())["chat"]
        await client.post(f"/comfytv/bot/chats/{chat['id']}/send",
                          json={"text": "first"})
        resp = await client.post(f"/comfytv/bot/chats/{chat['id']}/send",
                                 json={"text": "second"})
        assert resp.status == 200
        body = await resp.json()
        assert body["queued"] is True
        assert body["user_message"]["status"] == "queued"
        fake_provider.gate.set()
        fake_provider.gate = None
        data = await _wait_done(client, chat["id"])
        roles = [m["role"] for m in data["messages"]]
        assert roles == ["user", "assistant", "user", "assistant"]
        statuses = [m["status"] for m in data["messages"]]
        assert "queued" not in statuses

    async def test_branch_copies_history_and_resume_token(
            self, client, fake_provider):
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat = (await resp.json())["chat"]
        await client.post(f"/comfytv/bot/chats/{chat['id']}/send",
                          json={"text": "one"})
        data = await _wait_done(client, chat["id"])
        assistant_id = next(m["id"] for m in data["messages"]
                            if m["role"] == "assistant")

        resp = await client.post(f"/comfytv/bot/chats/{chat['id']}/branch",
                                 json={"message_id": assistant_id})
        assert resp.status == 200
        body = await resp.json()
        branch = body["chat"]
        assert branch["id"] != chat["id"]
        assert branch["resume_token"] == "tok-1"
        assert [m["role"] for m in body["messages"]] == ["user", "assistant"]
        assert {m["chat_id"] for m in body["messages"]} == {branch["id"]}

        missing = await client.post(
            f"/comfytv/bot/chats/{chat['id']}/branch",
            json={"message_id": "nope"})
        assert missing.status == 404

    async def test_stop_aborts_turn(self, client, fake_provider):
        fake_provider.gate = asyncio.Event()
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat = (await resp.json())["chat"]
        await client.post(f"/comfytv/bot/chats/{chat['id']}/send",
                          json={"text": "long task"})
        resp = await client.post(f"/comfytv/bot/chats/{chat['id']}/stop")
        assert (await resp.json())["ok"] is True
        assert fake_provider.stopped is True
        data = await _wait_done(client, chat["id"])
        assert data["messages"][-1]["status"] == "aborted"

    async def test_stop_without_turn_409(self, client, fake_provider):
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat = (await resp.json())["chat"]
        resp = await client.post(f"/comfytv/bot/chats/{chat['id']}/stop")
        assert resp.status == 409

    async def test_empty_text_rejected(self, client, fake_provider):
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat = (await resp.json())["chat"]
        resp = await client.post(f"/comfytv/bot/chats/{chat['id']}/send",
                                 json={"text": "  "})
        assert resp.status == 400

    async def test_turn_persists_tool_metadata_and_usage(
            self, client, fake_provider, monkeypatch):
        from ComfyTV.api import bot as bot_api
        from ComfyTV.api import bot_media
        broadcasts: list[tuple[str, dict]] = []
        monkeypatch.setattr(
            bot_api.bot_turns, "_broadcast",
            lambda ev, payload: broadcasts.append((ev, payload)))

        fake_provider.script = [
            BotEvent(t="tool_use", name="mcp__comfytv__get_canvas",
                     input={}, id="tu-1"),
            BotEvent(t="tool_result", name="mcp__comfytv__get_canvas",
                     text="{}", id="tu-1"),
            BotEvent(t="tool_use", name="mcp__comfytv__run_stage",
                     input={"uid": "s1"}, id="tu-2"),
            BotEvent(t="tool_result", name="mcp__comfytv__run_stage",
                     text="boom", id="tu-2", is_error=True),
            BotEvent(t="delta", text="done"),
        ]
        usage = {"input_tokens": 10, "output_tokens": 3, "cost_usd": 0.01}
        fake_provider.result = TurnResult(resume_token="tok-1", usage=usage)
        done = []
        monkeypatch.setattr(bot_api.bot_turns.agent_events, "message_done", lambda *a: done.append(a))

        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat_id = (await resp.json())["chat"]["id"]
        await client.post(f"/comfytv/bot/chats/{chat_id}/send",
                          json={"text": "go"})
        data = await _wait_done(client, chat_id)
        assert done[0][2] == usage and 100 <= done[0][3] < 60000

        assistant = next(m for m in data["messages"]
                         if m["role"] == "assistant")
        assert assistant["usage"] == usage
        blocks = json.loads(assistant["content"])
        results = [b for b in blocks if b["type"] == "tool_result"]
        assert results[0]["id"] == "tu-1"
        assert results[0]["status"] == "success"
        assert isinstance(results[0]["duration_ms"], int)
        assert results[1]["id"] == "tu-2"
        assert results[1]["status"] == "error"

        tool_use_events = [p for ev, p in broadcasts if ev == "turn_tool_use"]
        assert [p["id"] for p in tool_use_events] == ["tu-1", "tu-2"]
        result_events = [p for ev, p in broadcasts if ev == "turn_tool_result"]
        assert result_events[0]["status"] == "success"
        assert "duration_ms" in result_events[0]
        assert result_events[1]["status"] == "error"
        turn_done = next(p for ev, p in broadcasts if ev == "turn_done")
        assert turn_done["usage"] == usage

    async def test_send_with_refs_builds_blocks_and_manifest(
            self, client, fake_provider, reset_db):
        from ComfyTV import storage
        asset = storage.create_asset(
            name="hero.png", media_type="image", payload_url="/x/hero.png")
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat_id = (await resp.json())["chat"]["id"]
        resp = await client.post(
            f"/comfytv/bot/chats/{chat_id}/send",
            json={"text": "use these", "refs": [
                {"kind": "stage", "uid": "st-1", "title": "Hero shot",
                 "stage_class": "ImageStage"},
                {"kind": "asset", "asset_id": asset["id"]},
            ]})
        assert resp.status == 200
        user_msg = (await resp.json())["user_message"]
        blocks = json.loads(user_msg["content"])
        kinds = [(b["type"], b.get("kind")) for b in blocks]
        assert ("ref", "stage") in kinds and ("ref", "asset") in kinds
        await _wait_done(client, chat_id)
        sent = fake_provider.last_turn.user_text
        assert "Referenced stage: st-1" in sent
        assert f'asset_refs [{{"asset_id": {asset["id"]}}}]' in sent

    async def test_send_rejects_bad_refs(self, client, fake_provider):
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat_id = (await resp.json())["chat"]["id"]
        resp = await client.post(
            f"/comfytv/bot/chats/{chat_id}/send",
            json={"text": "x", "refs": [{"kind": "asset", "asset_id": 999999}]})
        assert resp.status == 400

    async def test_turn_error_persists_notice_block(self, client, fake_provider):
        fake_provider.script = [BotEvent(t="delta", text="partial")]
        fake_provider.result = TurnResult(error="model exploded")
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat_id = (await resp.json())["chat"]["id"]
        await client.post(f"/comfytv/bot/chats/{chat_id}/send",
                          json={"text": "go"})
        data = await _wait_done(client, chat_id)
        assistant = next(m for m in data["messages"]
                         if m["role"] == "assistant")
        assert assistant["status"] == "error"
        blocks = json.loads(assistant["content"])
        assert blocks[-1] == {"type": "notice", "level": "error",
                              "text": "model exploded"}

    async def test_a_failing_capabilities_call_still_ends_the_turn(
            self, client, fake_provider, monkeypatch):
        def boom(self):
            raise RuntimeError("caps broke")
        monkeypatch.setattr(type(fake_provider), "capabilities", boom)
        resp = await client.post("/comfytv/bot/chats",
                                 json={"provider": "fake-test"})
        chat_id = (await resp.json())["chat"]["id"]
        await client.post(f"/comfytv/bot/chats/{chat_id}/send",
                          json={"text": "go"})
        data = await _wait_done(client, chat_id)
        assistant = next(m for m in data["messages"]
                         if m["role"] == "assistant")
        assert assistant["status"] == "error"
        assert json.loads(assistant["content"])[-1]["text"] == "caps broke"
        from ComfyTV.api.bot import ACTIVE_TURNS
        assert chat_id not in ACTIVE_TURNS

    async def test_a_turn_whose_provider_is_gone_still_ends(self, client):
        from ComfyTV import storage
        from ComfyTV.api.bot import ACTIVE_TURNS
        from ComfyTV.api.bot_turns import RUNNER
        chat = storage.create_bot_chat(provider="fake-test")
        user_msg = storage.create_bot_message(
            chat_id=chat["id"], role="user", status="done")
        RUNNER.begin({**chat, "provider": "removed"}, text="x",
                     provider_text="x", attachments=[], user_msg=user_msg)
        data = await _wait_done(client, chat["id"])
        assert data["messages"][-1]["status"] == "error"
        assert chat["id"] not in ACTIVE_TURNS

    async def test_reap_marks_stale_streaming(self, client, fake_provider):
        from ComfyTV import storage
        from ComfyTV.api.bot import _reap_stale_messages
        chat = storage.create_bot_chat(provider="fake-test")
        msg = storage.create_bot_message(
            chat_id=chat["id"], role="assistant", status="streaming")
        _reap_stale_messages()
        msgs = storage.list_bot_messages(chat["id"])
        assert msgs[0]["id"] == msg["id"]
        assert msgs[0]["status"] == "aborted"

    async def test_messages_keep_insertion_order_and_bump_the_chat(self, client):
        from datetime import datetime, timezone
        from sqlalchemy import update
        from ComfyTV import db, storage
        chat = storage.create_bot_chat(provider="fake-test")
        ids = [storage.create_bot_message(chat_id=chat["id"], role="user")["id"] for _ in range(5)]
        with db.get_session() as session:
            session.execute(update(db.BotMessage).where(db.BotMessage.chat_id == chat["id"])
                            .values(created_at=datetime(2026, 1, 1, tzinfo=timezone.utc)))
            session.commit()
        assert [m["id"] for m in storage.list_bot_messages(chat["id"])] == ids
        assert storage.get_bot_chat(chat["id"])["updated_at"] > chat["updated_at"]

async def test_spawned_tasks_are_kept_until_done():
    from ComfyTV.api import _common
    gate = asyncio.Event()

    async def work():
        await gate.wait()

    _common.spawn(work(), name="comfytv-test-spawn")
    task = next(t for t in _common._TASKS if t.get_name() == "comfytv-test-spawn")
    gate.set()
    await task
    await asyncio.sleep(0)
    assert task not in _common._TASKS



async def test_status_survives_a_failing_probe(client, fake_provider, monkeypatch):
    async def boom(self):
        raise OSError("probe exploded")
    monkeypatch.setattr(type(fake_provider), "probe", boom)
    resp = await client.get("/comfytv/bot/status")
    assert resp.status == 200
    entry = next(p for p in (await resp.json())["providers"] if p["id"] == "fake-test")
    assert entry["available"] is False and "probe exploded" in entry["detail"]


async def test_status_reports_the_code_of_an_unavailable_provider(client, fake_provider, monkeypatch):
    from ComfyTV.bot.errors import coded
    from ComfyTV.bot.providers import ProviderStatus

    async def probe(self):
        return ProviderStatus(available=False, detail=coded("cli_not_found", cli="fake"))
    monkeypatch.setattr(type(fake_provider), "probe", probe)
    entry = next(p for p in (await (await client.get("/comfytv/bot/status")).json())["providers"]
                 if p["id"] == "fake-test")
    assert entry["detail"] == "fake executable not found"
    assert entry["detail_code"] == "cli_not_found" and entry["detail_params"] == {"cli": "fake"}


async def _subagents(client, chat, tasks):
    resp = await client.post(f"/comfytv/mcp?bot_chat={chat['id']}", json={
        "jsonrpc": "2.0", "id": 1, "method": "tools/call",
        "params": {"name": "run_subagents", "arguments": {"agents": tasks}}})
    return (await resp.json())["result"]


async def test_the_bot_hands_work_to_subagents_on_the_same_canvas(client, active_turn, fake_provider):
    fake_provider.script = [BotEvent(t="tool_use", name="mcp__comfytv__add_stage", input={}),
                            BotEvent(t="delta", text="made s-1")]
    chat, state = active_turn
    result = await _subagents(client, chat, [{"name": "first", "task": "do one"}, {"task": "do two"}, {"task": " "}])
    agents = json.loads(result["content"][0]["text"])["agents"]
    assert result["isError"] is False and [a["name"] for a in agents] == ["first", ""]
    assert all(a["status"] == "done" and a["reply"] == "made s-1" and a["tools"] == ["add_stage"] for a in agents)
    turn = fake_provider.last_turn
    assert turn.chat_id.startswith(chat["id"] + "-sub") and turn.resume_token is None
    assert turn.mcp_endpoint.endswith(f"bot_chat={chat['id']}") and "Task: do " in turn.user_text
    assert state.children == []


@pytest.mark.parametrize("ends", ["stop", "cancel", "delete"])
async def test_ending_the_turn_ends_its_subagents(client, active_turn, fake_provider, ends):
    fake_provider.gate = asyncio.Event()
    chat, state = active_turn
    call = asyncio.create_task(_subagents(client, chat, [{"task": "a"}]))
    for _ in range(200):
        if state.children:
            break
        await asyncio.sleep(0.01)
    assert (await _subagents(client, chat, [{"task": "b"}]))["isError"] is True
    if ends == "delete":
        await client.delete(f"/comfytv/bot/chats/{chat['id']}")
    else:
        await client.post(f"/comfytv/bot/chats/{chat['id']}/stop" if ends == "stop" else
                          f"/comfytv/agent/threads/{chat['id']}/messages/{state.message_id}/cancel")
    assert "cancelled" in (await asyncio.wait_for(call, 5))["content"][0]["text"] and state.children == []


async def _tool_names(client, query=""):
    resp = await client.post(f"/comfytv/mcp{query}", json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
    return {t["name"] for t in (await resp.json())["result"]["tools"]}


@pytest.mark.parametrize("on", [False, True])
@pytest.mark.parametrize("route", ["bot", "agent"])
async def test_the_switch_sent_with_a_message_decides_whether_its_turn_has_subagents(client, fake_provider, route, on):
    from ComfyTV.api.bot import QUEUED
    from ComfyTV.bot.subagents import SUBAGENTS_OFF
    fake_provider.gate = asyncio.Event()
    chat = (await (await client.post("/comfytv/bot/chats", json={"provider": "fake-test"})).json())["chat"]
    switch = {"subagents": True} if on else {}
    if route == "bot":
        for text in ("draw", "queued"):
            await client.post(f"/comfytv/bot/chats/{chat['id']}/send", json={"text": text, **switch})
        assert QUEUED.pop(chat["id"])[0]["subagents"] is on
    else:
        await client.post(f"/comfytv/agent/threads/{chat['id']}/messages", json={"content": "draw", **switch})
    assert ("run_subagents" in await _tool_names(client, f"?bot_chat={chat['id']}")) is on
    assert "run_subagents" not in await _tool_names(client)
    if not on:
        refusal = await _subagents(client, chat, [{"task": "a"}])
        assert refusal["isError"] is True and SUBAGENTS_OFF in refusal["content"][0]["text"]
    await client.post(f"/comfytv/bot/chats/{chat['id']}/stop")


def test_the_guide_does_not_mention_subagents():
    from ComfyTV.bot.guide import HOST
    texts = (HOST.claude_prompt, HOST.local_llm_prompt, HOST.codex_instructions, HOST.qwen_guide)
    assert not [text for text in texts if "agents" in text]


def test_the_panel_hears_what_each_subagent_does_and_reports(monkeypatch):
    from ComfyTV.api import agent_events
    sent = []
    monkeypatch.setattr(agent_events, "emit", lambda event, data: sent.append(data.get("progress")))
    name = "mcp__comfytv__run_subagents"
    tasks = [{"name": "Poster A", "task": "draw\nthe red shoes"}, {"task": "draw the blue shoes"}, {"task": " "}, "junk"]
    agent_events.from_bot_event("t", "m", BotEvent(t="tool_use", name=name, input={"agents": tasks}), {})
    done = json.dumps({"agents": [{"name": "Poster A", "reply": "made s-1"}, {"name": "", "reply": "", "error": "no model"}]})
    agent_events.from_bot_event("t", "m", BotEvent(t="tool_result", name=name, text=done), {})
    agent_events.from_bot_event("t", "m", BotEvent(t="tool_result", name=name, text="cancelled"), {})
    agent_events.from_bot_event("t", "m", BotEvent(t="tool_use", name="get_canvas", input={"agents": tasks}), {})
    assert sent == ["Poster A: draw the red shoes\ndraw the blue shoes", "Poster A: made s-1\nno model", None, None]


async def test_non_object_bodies_are_rejected(client, fake_provider):
    assert (await client.post("/comfytv/bot/chats", json=["x"])).status == 400
    chat = (await (await client.post("/comfytv/bot/chats", json={"provider": "fake-test"})).json())["chat"]
    assert (await client.post(f"/comfytv/bot/chats/{chat['id']}/send", json="hi")).status == 400
