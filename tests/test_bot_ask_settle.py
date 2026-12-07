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
    bot_asks.ANSWERED_RUN_APPROVALS.clear()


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
    assert ask_env.resolved == [("c1", "m1", outcome["ask_id"], "answered", ["cancel"])]
    assert ask_env.saved[-1][0]["status"] == "answered"
