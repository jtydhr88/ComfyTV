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

    @pytest.mark.parametrize("settings, expected", [
        ({"Comfy.Locale": "zh"}, "图像阶段"),
        ({"Comfy.Locale": "zh-TW"}, "图像阶段"),
        ({"Comfy.Locale": "en"}, "Image Stage"),
        ({"Comfy.Locale": "ja"}, "Image Stage"),
        ({"Comfy.Locale": "../zh"}, "Image Stage"),
        ({"Comfy.Locale": ["zh"]}, "Image Stage"),
        ({}, "Image Stage"),
        (["zh"], "Image Stage"),
        (None, "Image Stage"),
    ])
    def test_annotation_follows_comfy_locale(self, tmp_path, monkeypatch, settings, expected):
        import json
        import folder_paths
        from ComfyTV.runners import eagle
        monkeypatch.setattr(folder_paths, "get_user_directory", lambda: str(tmp_path))
        if settings is not None:
            (tmp_path / "default").mkdir()
            (tmp_path / "default" / "comfy.settings.json").write_text(json.dumps(settings), encoding="utf-8")
        assert eagle.format_annotation(stage_class="ImageStage") == f"ComfyTV · {expected}"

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
