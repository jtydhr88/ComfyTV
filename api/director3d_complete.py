import asyncio
from typing import Optional

from aiohttp import web

from .. import storage
from ..bot import AgentProvider, BotEvent, TurnHandle, TurnRequest, get_provider, list_providers
from ._common import routes
from .bot import _disabled_response, bot_enabled
from .bot_media import _render_attachment
from .bot_turns import _provider_model

ATTACH_MAX_COUNT = 12


def _error(message: str, status: int) -> web.Response:
    return web.json_response({"error": message}, status=status)


async def default_provider() -> Optional[AgentProvider]:
    saved = get_provider(str(storage.get_setting("bot-provider") or ""))
    if saved is not None and (await saved.probe()).available:
        return saved
    for provider in list_providers():
        if (await provider.probe()).available:
            return provider
    return None


@routes.post("/comfytv/director3d/complete")
async def director3d_complete(request: web.Request) -> web.Response:
    if not bot_enabled():
        return _disabled_response()
    try:
        body = await request.json()
    except ValueError:
        body = None
    if not isinstance(body, dict):
        return _error("body must be a JSON object", 400)
    text = str(body.get("text") or "").strip()
    system = str(body.get("system") or "").strip()
    images = body.get("images") or []
    if not text or not isinstance(images, list):
        return _error("text and an images list are required", 400)
    provider = await default_provider()
    if provider is None:
        return _error("no agent is available; set one up in Agent settings", 400)
    if images and not provider.capabilities().attachments:
        return _error(f"{provider.label} cannot read images; pick another default agent in Agent settings", 400)
    try:
        attachments = [await asyncio.to_thread(_render_attachment, str(u)) for u in images[:ATTACH_MAX_COUNT]]
    except (ValueError, OSError, RuntimeError) as e:
        return _error(str(e), 400)
    parts: list[str] = []

    async def emit(ev: BotEvent) -> None:
        if ev.t == "delta":
            parts.append(ev.text)

    result = await provider.send(TurnRequest(
        chat_id="complete",
        user_text=f"{system}\n\n{text}" if system else text,
        attachments=attachments,
        model=_provider_model(provider.id),
    ), emit, TurnHandle())
    if result.error:
        return _error(f"{provider.label}: {result.error}", 502)
    return web.json_response({"text": "".join(parts), "provider": provider.id})
