from __future__ import annotations

import pytest

import test_eagle_v2
from test_eagle import client, eagle_env, library  # noqa: F401


async def _probe_with(monkeypatch, fake):
    from ComfyTV.runners import eagle
    monkeypatch.setattr(eagle, "_request", fake)
    monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
    return await eagle.probe()


class TestAiSearch:
    async def test_ai_not_ready_until_library_indexed(self, eagle_env, monkeypatch, library):
        base = test_eagle_v2.TestV2._v2_fake(library, ai_ready=True)

        async def _fake_request(method, path, **kw):
            if path == "/api/v2/aiSearch/getSyncStatus":
                return {"sync": {"totalSyncedItems": 0}}
            return await base(method, path, **kw)

        assert (await _probe_with(monkeypatch, _fake_request))["ai_ready"] is False

    async def test_text_search_sends_query(self, eagle_env, monkeypatch, library):
        from ComfyTV.runners import eagle
        base = test_eagle_v2.TestV2._v2_fake(library, ai_ready=True)
        bodies = []

        async def _fake_request(method, path, *, json_body=None, **kw):
            if path == "/api/v2/aiSearch/getSyncStatus":
                return {"sync": {"totalSyncedItems": 3}}
            if path == "/api/v2/aiSearch/searchByText":
                bodies.append(json_body)
                return []
            return await base(method, path, json_body=json_body, **kw)

        status = await _probe_with(monkeypatch, _fake_request)
        assert status["ai_ready"] is True
        await eagle.ai_search(status, text="cat")
        assert bodies == [{"query": "cat", "limit": 100}]

    async def test_ai_search_failure_is_409(self, client, monkeypatch):
        from ComfyTV.runners import eagle

        async def _boom(status, **kw):
            raise RuntimeError("Eagle API /api/v2/aiSearch/searchByText -> HTTP 500")

        monkeypatch.setattr(eagle, "ai_search", _boom)
        r = await client.get("/comfytv/eagle/items?keyword=boat&search=ai")
        assert r.status == 409
        assert (await r.json())["code"] == "ai_unavailable"


class TestAnnotationSource:
    def test_format_annotation_uses_node_display_name(self, monkeypatch):
        import nodes
        from ComfyTV.runners import eagle
        monkeypatch.setitem(nodes.NODE_DISPLAY_NAME_MAPPINGS,
                            "ComfyTV.ImageStage", "Image Stage")
        text = eagle.format_annotation(stage_class="ImageStage", project_name="Default")
        assert text.splitlines() == ["ComfyTV · Image Stage", "project: Default"]

    async def test_annotation_follows_ui_locale(self, client, monkeypatch):
        import nodes
        from ComfyTV.runners import eagle
        monkeypatch.setitem(nodes.NODE_DISPLAY_NAME_MAPPINGS,
                            "ComfyTV.ImageStage", "Image Stage")
        try:
            r = await client.post("/comfytv/ui_locale", json={"locale": "zh"})
            assert r.status == 200
            assert eagle.format_annotation(stage_class="ImageStage").startswith("ComfyTV · 图像阶段")
            await client.post("/comfytv/ui_locale", json={"locale": "../en"})
            assert eagle.format_annotation(stage_class="ImageStage") == "ComfyTV · Image Stage"
        finally:
            from ComfyTV.runners import ui_text
            ui_text.set_locale("en")

    def test_annotation_for_uploaded_asset(self, reset_db):
        from ComfyTV import storage
        from ComfyTV.runners import eagle
        url = "/view?filename=ref.png&subfolder=comfytv%2Fassets&type=input"
        storage.create_asset(name="ref", payload_url=url, media_type="image",
                             source="upload")
        lines = eagle.annotation_for_url(url).splitlines()
        assert lines[0].startswith("ComfyTV · Asset Library")
        assert lines[1:] == ["source: upload", "asset: ref",
                             "file: comfytv/assets/ref.png"]


def test_score_parse_error_follows_ui_locale():
    from ComfyTV.runners import ui_text
    from ComfyTV.runners.score_model import parse_musicxml
    ui_text.set_locale("zh")
    try:
        with pytest.raises(RuntimeError, match="不是有效的 MusicXML"):
            parse_musicxml("not xml")
    finally:
        ui_text.set_locale("en")
    with pytest.raises(RuntimeError, match="not valid MusicXML"):
        parse_musicxml("not xml")
