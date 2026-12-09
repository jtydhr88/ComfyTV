from __future__ import annotations

import json
from pathlib import Path

import pytest
from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer


def _mk_library(root: Path) -> Path:
    lib = root / "TestLib.library"
    (lib / "images").mkdir(parents=True)
    (lib / "metadata.json").write_text(json.dumps({
        "folders": [
            {"id": "F1", "name": "Refs", "children": [
                {"id": "F2", "name": "Faces", "children": []},
            ]},
        ],
    }), encoding="utf-8")
    (lib / "mtime.json").write_text("{}", encoding="utf-8")

    def add_item(item_id, name, ext, *, tags=(), folders=(), mtime=0, deleted=False):
        d = lib / "images" / f"{item_id}.info"
        d.mkdir()
        (d / f"{name}.{ext}").write_bytes(b"\x89PNG fake")
        (d / f"{name}_thumbnail.png").write_bytes(b"\x89PNG thumb")
        (d / "metadata.json").write_text(json.dumps({
            "id": item_id, "name": name, "ext": ext, "width": 64, "height": 32,
            "size": 9, "tags": list(tags), "folders": list(folders),
            "annotation": "", "star": 0, "modificationTime": mtime,
            "isDeleted": deleted,
        }), encoding="utf-8")

    add_item("AAA1", "hero", "png", tags=("girl",), folders=("F1",), mtime=300)
    add_item("BBB2", "clip", "mp4", folders=("F2",), mtime=200)
    add_item("CCC3", "gone", "png", mtime=100, deleted=True)
    return lib


@pytest.fixture()
def library(tmp_path):
    return _mk_library(tmp_path)


@pytest.fixture()
def eagle_env(reset_db, library, monkeypatch):
    """Enabled integration, pinned to the fake library, Eagle app offline."""
    from ComfyTV import storage
    from ComfyTV.runners import eagle, eagle_lib

    storage.set_settings({
        "enable-eagle": True,
        "eagle-library-path": str(library),
    })

    async def _no_api(*a, **k):
        raise ConnectionError("eagle offline in tests")

    monkeypatch.setattr(eagle, "_request", _no_api)
    monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
    eagle._folder_cache.clear()
    eagle_lib._cache.clear()
    return library


@pytest.fixture()
async def client(eagle_env):
    from ComfyTV import api  # noqa: F401 — registers routes
    import server
    app = web.Application()
    app.router.add_routes(server.PromptServer.instance.routes)
    test_client = TestClient(TestServer(app))
    await test_client.start_server()
    yield test_client
    await test_client.close()


class TestEagleLib:
    def test_read_items_skips_trash_and_sorts(self, library):
        from ComfyTV.runners import eagle_lib
        eagle_lib._cache.clear()
        items = eagle_lib.read_items(library)
        assert [i["id"] for i in items] == ["AAA1", "BBB2"]
        assert items[0]["width"] == 64 and items[0]["tags"] == ["girl"]

    def test_cache_invalidates_on_mtime_change(self, library):
        from ComfyTV.runners import eagle_lib
        eagle_lib._cache.clear()
        assert len(eagle_lib.read_items(library)) == 2
        d = library / "images" / "DDD4.info"
        d.mkdir()
        (d / "x.png").write_bytes(b"x")
        (d / "metadata.json").write_text(json.dumps({
            "id": "DDD4", "name": "x", "ext": "png", "modificationTime": 999,
        }), encoding="utf-8")
        assert len(eagle_lib.read_items(library)) == 2  # cached
        (library / "mtime.json").write_text('{"changed": 1}', encoding="utf-8")
        assert len(eagle_lib.read_items(library)) == 3

    def test_filters(self, library):
        from ComfyTV.runners import eagle_lib
        eagle_lib._cache.clear()
        items = eagle_lib.read_items(library)
        assert [i["id"] for i in eagle_lib.filter_items(items, keyword="girl")] == ["AAA1"]
        assert [i["id"] for i in eagle_lib.filter_items(items, folder="F2")] == ["BBB2"]
        assert [i["id"] for i in eagle_lib.filter_items(items, media_type="video")] == ["BBB2"]

    def test_item_files_and_id_validation(self, library):
        from ComfyTV.runners import eagle_lib
        assert eagle_lib.item_main_file(library, "AAA1").name == "hero.png"
        assert eagle_lib.item_thumb_file(library, "AAA1").name == "hero_thumbnail.png"
        assert not eagle_lib.valid_item_id("../evil")
        assert eagle_lib.item_dir(library, "../evil") is None

    def test_read_folders(self, library):
        from ComfyTV.runners import eagle_lib
        folders = eagle_lib.read_folders(library)
        assert [(f["id"], f["depth"]) for f in folders] == [("F1", 0), ("F2", 1)]


class TestEagleApi:
    async def test_status_disk_mode(self, client):
        data = await (await client.get("/comfytv/eagle/status")).json()
        assert data["enabled"] is True
        assert data["mode"] == "disk"
        assert data["online"] is False

    async def test_disabled_gates_endpoints(self, client):
        from ComfyTV import storage
        storage.set_settings({"enable-eagle": False})
        data = await (await client.get("/comfytv/eagle/status")).json()
        assert data == {"enabled": False, "mode": "disabled", "pending": 0}
        assert (await client.get("/comfytv/eagle/items")).status == 403

    async def test_items_disk_listing_and_filters(self, client):
        data = await (await client.get("/comfytv/eagle/items")).json()
        assert data["mode"] == "disk"
        assert [i["id"] for i in data["items"]] == ["AAA1", "BBB2"]
        data = await (await client.get("/comfytv/eagle/items?media_type=image")).json()
        assert [i["id"] for i in data["items"]] == ["AAA1"]
        assert (await client.get("/comfytv/eagle/items?media_type=nope")).status == 400

    async def test_folders(self, client):
        data = await (await client.get("/comfytv/eagle/folders")).json()
        assert [f["name"] for f in data["folders"]] == ["Refs", "Faces"]

    async def test_thumb_and_file(self, client):
        r = await client.get("/comfytv/eagle/thumb?id=AAA1")
        assert r.status == 200
        assert await r.read() == b"\x89PNG thumb"
        r = await client.get("/comfytv/eagle/file?id=AAA1")
        assert await r.read() == b"\x89PNG fake"
        assert (await client.get("/comfytv/eagle/thumb?id=..%2Fevil")).status == 400
        assert (await client.get("/comfytv/eagle/thumb?id=ZZZ9")).status == 404

    async def test_import_creates_asset_once(self, client):
        r = await client.post("/comfytv/eagle/import", json={"id": "AAA1"})
        assert r.status == 200
        asset = (await r.json())["asset"]
        assert asset["source"] == "eagle"
        assert asset["media_type"] == "image"
        assert "comfytv%2Feagle" in asset["payload_url"] \
            or "comfytv/eagle" in asset["payload_url"]

        r = await client.post("/comfytv/eagle/import", json={"id": "AAA1"})
        assert (await r.json()).get("existed") is True

    async def test_send_queues_when_offline_and_flushes(self, client, eagle_env, monkeypatch):
        import folder_paths
        from ComfyTV import storage
        from ComfyTV.runners import eagle

        src_dir = Path(folder_paths.get_input_directory()) / "comfytv" / "media"
        src_dir.mkdir(parents=True, exist_ok=True)
        (src_dir / "out.png").write_bytes(b"img")
        url = "/view?filename=out.png&subfolder=comfytv/media&type=input"

        r = await client.post("/comfytv/eagle/send",
                              json={"payload_url": url, "name": "out"})
        data = await r.json()
        assert data["sent"] is False and data["queued"] is True
        assert storage.eagle_pending_count() == 1

        # duplicate send does not double-queue
        await client.post("/comfytv/eagle/send", json={"payload_url": url})
        assert storage.eagle_pending_count() == 1

        sent_paths = []

        async def _fake_send_now(path, **kw):
            sent_paths.append(Path(path).name)

        monkeypatch.setattr(eagle, "send_now", _fake_send_now)
        r = await client.post("/comfytv/eagle/flush")
        data = await r.json()
        assert data["sent"] == 1 and data["remaining"] == 0
        assert sent_paths == ["out.png"]

    async def test_send_missing_file_404(self, client):
        r = await client.post("/comfytv/eagle/send",
                              json={"payload_url": "/view?filename=nope.png&type=input"})
        assert r.status == 404

    async def test_pending_list_and_delete(self, client, eagle_env):
        import folder_paths
        src_dir = Path(folder_paths.get_input_directory()) / "comfytv" / "media"
        src_dir.mkdir(parents=True, exist_ok=True)
        (src_dir / "q.png").write_bytes(b"img")
        url = "/view?filename=q.png&subfolder=comfytv/media&type=input"
        await client.post("/comfytv/eagle/send", json={"payload_url": url})

        rows = (await (await client.get("/comfytv/eagle/pending")).json())["pending"]
        assert len(rows) == 1 and rows[0]["payload_url"] == url

        r = await client.delete(f"/comfytv/eagle/pending/{rows[0]['id']}")
        assert r.status == 200
        rows = (await (await client.get("/comfytv/eagle/pending")).json())["pending"]
        assert rows == []
