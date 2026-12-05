from __future__ import annotations

import json

import pytest
from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer


@pytest.fixture()
def clean_state():
    from ComfyTV.api.canvas_state import clear_canvas_state
    from ComfyTV.api.mcp import _reset_activity
    from ComfyTV.api.mcp_commands import RELAY
    clear_canvas_state()
    RELAY.clear()
    _reset_activity()
    yield
    clear_canvas_state()
    RELAY.clear()
    _reset_activity()


@pytest.fixture()
async def client(reset_db, clean_state):
    from ComfyTV import storage
    storage.set_settings({"enable-mcp": True})
    from ComfyTV import api  # noqa: F401
    import server
    app = web.Application()
    app.router.add_routes(server.PromptServer.instance.routes)
    test_server = TestServer(app)
    test_client = TestClient(test_server)
    await test_client.start_server()
    yield test_client
    await test_client.close()


@pytest.fixture()
def fake_submit(monkeypatch):
    from ComfyTV.api import mcp_tools
    calls: dict = {}

    async def submit(action, payload, timeout=15.0):
        calls["action"] = action
        calls["payload"] = payload
        calls["timeout"] = timeout
        return {"ok_from_tab": True}

    monkeypatch.setattr(mcp_tools._shared, "submit_command", submit)
    return calls


async def _call_tool(client, name, arguments):
    resp = await client.post("/comfytv/mcp", json={
        "jsonrpc": "2.0", "id": 1, "method": "tools/call",
        "params": {"name": name, "arguments": arguments},
    })
    data = await resp.json()
    return data["result"]


def _ok(result):
    assert result["isError"] is False, result
    return json.loads(result["content"][0]["text"])


def _err(result):
    assert result["isError"] is True, result
    return result["content"][0]["text"]


class TestDirector3dTools:
    async def test_director_apply_submits_commands(self, client, fake_submit):
        commands = [{"op": "add_character", "ref": "hero"}]
        out = _ok(await _call_tool(client, "director_apply", {"commands": commands, "target_node": "12", "base_revision": "r3"}))
        assert out == {"ok_from_tab": True}
        assert fake_submit["action"] == "director_apply"
        assert fake_submit["payload"] == {"commands": commands, "target_node": "12", "base_revision": "r3"}
        assert fake_submit["timeout"] == 180.0

    async def test_director_apply_needs_commands(self, client, fake_submit):
        text = _err(await _call_tool(client, "director_apply", {"commands": []}))
        assert "commands must be a non-empty array" in text
        assert "action" not in fake_submit

    async def test_director_code_reads_and_writes(self, client, fake_submit):
        _ok(await _call_tool(client, "director_code", {"target_node": "12"}))
        assert fake_submit["payload"] == {"target_node": "12"}
        _ok(await _call_tool(client, "director_code", {"target_node": "12", "code": "director.onFrame(() => {})"}))
        assert fake_submit["action"] == "director_code"
        assert fake_submit["payload"] == {"target_node": "12", "code": "director.onFrame(() => {})"}
