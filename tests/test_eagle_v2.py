from __future__ import annotations

import pytest

from test_eagle import client, eagle_env, library  # noqa: F401


class TestV2:
    @staticmethod
    def _v2_fake(library, *, ai_ready=False, get_log=None, query_log=None,
                 get_rows=None, query_rows=None, page_clamp=None):
        default_get = [{"id": "QQQ1", "name": "hit", "ext": "png",
                        "width": 8, "height": 8, "size": 1,
                        "tags": [], "folders": [], "modificationTime": 5}]
        get_data = default_get if get_rows is None else get_rows

        async def _fake_request(method, path, *, params=None, json_body=None, **kw):
            if path == "/api/v2/app/info":
                return {"version": "4.0.0", "buildVersion": "20260401"}
            if path == "/api/v2/library/info":
                return {"path": str(library), "name": "TestLib"}
            if path == "/api/v2/aiSearch/isReady":
                return ai_ready
            if path in ("/api/v2/item/get", "/api/v2/item/query"):
                dataset = get_data if path.endswith("get") else list(query_rows or [])
                log = get_log if path.endswith("get") else query_log
                if log is not None:
                    log.append(json_body)
                limit = json_body.get("limit", 50)
                if page_clamp:
                    limit = min(limit, page_clamp)
                off = json_body.get("offset", 0)
                return {"data": dataset[off:off + limit],
                        "total": len(dataset), "offset": off, "limit": limit}
            raise ConnectionError(path)
        return _fake_request

    async def test_probe_detects_v2(self, eagle_env, monkeypatch, library):
        from ComfyTV.runners import eagle
        monkeypatch.setattr(eagle, "_request", self._v2_fake(library))
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        assert status["api_version"] == "v2"
        assert status["mode"] == "api"
        assert status["ai_ready"] is False

    async def test_list_items_v2_folder_uses_item_get(self, eagle_env, monkeypatch, library):
        from ComfyTV.runners import eagle
        log = []
        rows = [{"id": f"R{i}", "name": f"r{i}", "ext": "png",
                 "modificationTime": i} for i in range(3)]
        monkeypatch.setattr(eagle, "_request", self._v2_fake(
            library, get_log=log, get_rows=rows))
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        result = await eagle.list_items(status, folder="F1", limit=1, offset=1)
        assert result["total"] == 3
        assert [i["id"] for i in result["items"]] == ["R1"]
        body = log[0]
        assert body["folders"] == ["F1"]
        assert body["offset"] == 1  # real item offset, not V1 page index
        assert body["limit"] == 1
        assert "ext" not in body

    async def test_list_items_v2_media_type_filters_locally(self, eagle_env, monkeypatch, library):
        # item/get's ext only takes a single string — media types span
        # several extensions, so the client filters a big page locally.
        from ComfyTV.runners import eagle
        log = []
        monkeypatch.setattr(eagle, "_request", self._v2_fake(library, get_log=log))
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        result = await eagle.list_items(
            status, folder="F1", media_type="video", limit=50, offset=0)
        assert result["items"] == [] and result["total"] == 0  # fake row is png
        body = log[0]
        assert body["folders"] == ["F1"]
        assert body["limit"] == eagle.QUERY_PAGE_LIMIT
        assert "ext" not in body

    async def test_list_items_v2_keyword_filters_locally(self, eagle_env, monkeypatch, library):
        # item/query ignores folders/ext on build 20260401 — the client must
        # filter its results itself.
        from ComfyTV.runners import eagle
        log = []
        rows = [
            {"id": "AA1", "name": "hit-a", "ext": "png", "folders": ["F1"],
             "modificationTime": 2},
            {"id": "BB2", "name": "hit-b", "ext": "png", "folders": ["F2"],
             "modificationTime": 1},
            {"id": "CC3", "name": "hit-c", "ext": "mp4", "folders": ["F1"],
             "modificationTime": 3},
        ]
        monkeypatch.setattr(eagle, "_request", self._v2_fake(
            library, query_log=log, query_rows=rows))
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        result = await eagle.list_items(
            status, keyword="hit", folder="F1", media_type="image",
            limit=50, offset=0)
        assert [i["id"] for i in result["items"]] == ["AA1"]
        assert result["total"] == 1
        body = log[0]
        assert body["query"] == "hit"
        assert body["limit"] == eagle.QUERY_PAGE_LIMIT
        assert "folders" not in body and "ext" not in body

    async def test_fetch_all_v2_pages_until_total(self, eagle_env, monkeypatch, library):
        # Server clamps every page to 2 rows — the client must keep paging
        # (advancing by rows actually returned) until total is exhausted.
        from ComfyTV.runners import eagle
        log = []
        rows = [{"id": f"P{i}", "name": f"page-hit-{i}", "ext": "png",
                 "modificationTime": i} for i in range(5)]
        monkeypatch.setattr(eagle, "_request", self._v2_fake(
            library, query_log=log, query_rows=rows, page_clamp=2))
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        result = await eagle.list_items(
            status, keyword="page-hit", media_type="image",
            limit=50, offset=0)
        assert [i["id"] for i in result["items"]] == ["P0", "P1", "P2", "P3", "P4"]
        assert result["total"] == 5
        assert [b["offset"] for b in log] == [0, 2, 4]

    async def test_ai_search_requires_ready(self, eagle_env, monkeypatch, library):
        from ComfyTV.runners import eagle
        monkeypatch.setattr(eagle, "_request", self._v2_fake(library, ai_ready=False))
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        with pytest.raises(eagle.EagleUnavailable):
            await eagle.ai_search(status, text="cat")

    async def test_ai_search_parses_scored_entries(self, eagle_env, monkeypatch, library):
        from ComfyTV.runners import eagle

        async def _fake_request(method, path, *, params=None, json_body=None, **kw):
            if path == "/api/v2/app/info":
                return {"version": "4.0.0"}
            if path == "/api/v2/library/info":
                return {"path": str(library)}
            if path == "/api/v2/aiSearch/isReady":
                return True
            if path == "/api/v2/aiSearch/getSyncStatus":
                return {"sync": {"totalSyncedItems": 3}}
            if path == "/api/v2/aiSearch/searchByText":
                return [{"item": {"id": "SSS1", "name": "cat", "ext": "png",
                                  "modificationTime": 1}, "score": 0.9}]
            raise ConnectionError(path)

        monkeypatch.setattr(eagle, "_request", _fake_request)
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        items = await eagle.ai_search(status, text="cat")
        assert items[0]["id"] == "SSS1" and items[0]["score"] == 0.9

    async def test_similar_endpoint_409_without_ai(self, client):
        r = await client.get("/comfytv/eagle/similar?id=AAA1")
        assert r.status == 409

    async def test_items_endpoint_reports_disk_total(self, client):
        data = await (await client.get("/comfytv/eagle/items")).json()
        assert data["total"] == 2
