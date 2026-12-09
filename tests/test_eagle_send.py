from __future__ import annotations

from pathlib import Path

import pytest

from test_eagle import client, eagle_env, library  # noqa: F401


class TestAnnotation:
    def test_format_annotation(self):
        from ComfyTV.runners import eagle
        text = eagle.format_annotation(
            stage_class="ImageStage", project_name="雨夜追逐",
            params={"prompt": "a cat", "steps": 20, "empty": "", "nested": {"a": 1}},
            created_at="2026-08-26T04:00:00")
        assert text.splitlines()[0] == "ComfyTV · Image Stage · 2026-08-26T04:00:00"
        assert "project: 雨夜追逐" in text
        assert "prompt: a cat" in text
        assert "steps: 20" in text
        assert 'nested: {"a": 1}' in text
        assert "empty" not in text

    def test_annotation_for_url_recovers_params(self, reset_db):
        from ComfyTV import storage
        from ComfyTV.runners import eagle
        storage.persist_output(
            project_id="", stage_class="VideoStage", stage_node_id="7",
            output_type="video",
            payload_url="/view?filename=v.mp4&type=output",
            params={"prompt": "rain chase", "fps": 24})
        text = eagle.annotation_for_url("/view?filename=v.mp4&type=output")
        assert "Video Stage" in text
        assert "prompt: rain chase" in text
        assert "project: Default" in text
        assert eagle.annotation_for_url("/view?filename=none.png") == ""


class TestAutoSend:
    def _prep(self, library, *, auto=True):
        from ComfyTV import storage
        storage.set_settings({
            "enable-eagle": True,
            "eagle-auto-send": auto,
            "eagle-library-path": str(library),
        })

    def test_disabled_toggle_is_noop(self, eagle_env):
        from ComfyTV import storage
        from ComfyTV.runners import eagle
        self._prep(eagle_env, auto=False)
        assert eagle.auto_send_output(
            payload_url="/view?filename=a.png&type=output",
            output_type="image", project_id="", stage_class="ImageStage") is False
        assert storage.eagle_pending_count() == 0

    def test_enqueues_with_project_folder_and_annotation(self, eagle_env):
        from ComfyTV import storage
        from ComfyTV.runners import eagle
        self._prep(eagle_env)
        proj = storage.create_project("雨夜追逐")
        assert eagle.auto_send_output(
            payload_url="/view?filename=a.png&type=output",
            output_type="image", project_id=proj["id"],
            stage_class="ImageStage", params={"prompt": "cat"}) is True
        rows = storage.list_eagle_pending()
        assert rows[0]["folder"] == "雨夜追逐"
        assert rows[0]["name"] == ""
        assert "prompt: cat" in rows[0]["annotation"]
        assert rows[0]["tags"] == ["comfytv", "雨夜追逐"]

    def test_images_batch_enqueues_each_url(self, eagle_env):
        from ComfyTV import storage
        from ComfyTV.runners import eagle
        self._prep(eagle_env)
        assert eagle.auto_send_output(
            payload_url="",
            output_type="images", project_id="", stage_class="ImageStage",
            payload_json={"images": [
                {"index": "1", "image_url": "/view?filename=b1.png&type=output"},
                {"index": "2", "image_url": "/view?filename=b2.png&type=output"},
                {"index": "3", "image_url": "not-a-view"},
            ]}) is True
        rows = storage.list_eagle_pending()
        assert [r["payload_url"] for r in rows] == [
            "/view?filename=b1.png&type=output",
            "/view?filename=b2.png&type=output",
        ]
        assert [r["name"] for r in rows] == ["", ""]

    def test_skips_non_media_and_non_view(self, eagle_env):
        from ComfyTV import storage
        from ComfyTV.runners import eagle
        self._prep(eagle_env)
        assert eagle.auto_send_output(
            payload_url="/view?filename=a.txt&type=output",
            output_type="text", project_id="", stage_class="TextStage") is False
        assert eagle.auto_send_output(
            payload_url="not-a-view-url",
            output_type="image", project_id="", stage_class="ImageStage") is False
        assert storage.eagle_pending_count() == 0

    async def test_flush_sends_row_folder(self, eagle_env, monkeypatch):
        import folder_paths
        from ComfyTV import storage
        from ComfyTV.runners import eagle
        self._prep(eagle_env)
        src_dir = Path(folder_paths.get_input_directory()) / "comfytv" / "media"
        src_dir.mkdir(parents=True, exist_ok=True)
        (src_dir / "f.png").write_bytes(b"x")
        storage.enqueue_eagle_send(
            payload_url="/view?filename=f.png&subfolder=comfytv/media&type=input",
            name="f", folder="ProjX")

        seen = {}

        async def _fake_send_now(path, **kw):
            seen.update(kw)

        monkeypatch.setattr(eagle, "send_now", _fake_send_now)
        result = await eagle.flush_pending()
        assert result["sent"] == 1
        assert seen["folder"] == "ProjX"


class TestProbeModes:
    async def test_probe_api_mode_when_library_matches(self, eagle_env, monkeypatch, library):
        from ComfyTV.runners import eagle

        async def _fake_request(method, path, **kw):
            if path == "/api/application/info":
                return {"version": "4.0.0"}
            if path == "/api/library/info":
                return {"library": {"path": str(library)}}
            raise ConnectionError(path)

        monkeypatch.setattr(eagle, "_request", _fake_request)
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        assert status["mode"] == "api" and status["library_match"] is True

    async def test_probe_disk_mode_on_library_mismatch(self, eagle_env, monkeypatch):
        from ComfyTV.runners import eagle

        async def _fake_request(method, path, **kw):
            if path == "/api/application/info":
                return {"version": "4.0.0"}
            if path == "/api/library/info":
                return {"library": {"path": "C:\\Other.library"}}
            raise AssertionError(path)

        monkeypatch.setattr(eagle, "_request", _fake_request)
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        status = await eagle.probe()
        assert status["online"] is True
        assert status["library_match"] is False
        assert status["mode"] == "disk"

    async def test_send_now_names_the_item_after_the_file(self, eagle_env, monkeypatch, tmp_path):
        from ComfyTV.runners import eagle
        sent = []

        async def _fake_request(method, path, **kw):
            if path == "/api/application/info":
                return {"version": "4.0.0"}
            if path == "/api/library/info":
                return {"library": {"path": str(eagle_env)}}
            sent.append(kw["json_body"])
            return {}

        async def _no_folder(name):
            return None

        monkeypatch.setattr(eagle, "_request", _fake_request)
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        monkeypatch.setattr(eagle, "find_or_create_folder", _no_folder)
        f = tmp_path / "2026-10-05_sd15_42_00001_.png"
        f.write_bytes(b"x")
        await eagle.send_now(f)
        assert sent[0]["name"] == "2026-10-05_sd15_42_00001_"

    async def test_send_now_refuses_on_mismatch(self, eagle_env, monkeypatch, tmp_path):
        from ComfyTV.runners import eagle

        async def _fake_request(method, path, **kw):
            if path == "/api/application/info":
                return {"version": "4.0.0"}
            if path == "/api/library/info":
                return {"library": {"path": "C:\\Other.library"}}
            raise AssertionError(f"unexpected write {path}")

        monkeypatch.setattr(eagle, "_request", _fake_request)
        monkeypatch.setattr(eagle, "_probe_cache", {"at": 0.0, "status": None})
        f = tmp_path / "x.png"
        f.write_bytes(b"x")
        with pytest.raises(eagle.EagleUnavailable):
            await eagle.send_now(f)
