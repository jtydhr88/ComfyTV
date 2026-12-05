from __future__ import annotations

import pytest

from ComfyTV import storage
from ComfyTV.bot.providers import BotEvent, TurnResult


@pytest.fixture()
def client(bot_client, fake_provider):
    storage.set_settings({"bot-provider": "fake-test"})
    return bot_client


class TestDirector3dComplete:
    async def test_returns_the_agents_text(self, client, fake_provider):
        fake_provider.script = [BotEvent(t="thinking", text="hm"), BotEvent(t="delta", text="{\"a\""), BotEvent(t="delta", text=": 1}")]
        resp = await client.post("/comfytv/director3d/complete", json={"text": "describe", "system": "json only"})
        assert resp.status == 200
        assert await resp.json() == {"text": "{\"a\": 1}", "provider": "fake-test"}
        assert fake_provider.last_turn.user_text == "json only\n\ndescribe"
        assert fake_provider.last_turn.chat_id == "complete"

    async def test_needs_text(self, client):
        resp = await client.post("/comfytv/director3d/complete", json={"text": " "})
        assert resp.status == 400

    async def test_agent_off_is_403(self, client):
        storage.set_settings({"enable-bot": False})
        resp = await client.post("/comfytv/director3d/complete", json={"text": "hi"})
        assert resp.status == 403

    async def test_unreadable_image_is_400(self, client):
        resp = await client.post("/comfytv/director3d/complete", json={"text": "hi", "images": ["/api/view?filename=missing.png&type=input"]})
        assert resp.status == 400

    async def test_agent_failure_is_502(self, client, fake_provider):
        fake_provider.result = TurnResult(error="boom")
        resp = await client.post("/comfytv/director3d/complete", json={"text": "hi"})
        assert resp.status == 502
        assert (await resp.json())["error"] == "Fake: boom"
