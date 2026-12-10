"""Tests for the multi-machine feature: server storage CRUD, execute-kwargs
shaping, __server routing, and remote workflow file-ref scanning."""

from __future__ import annotations

import json
from types import SimpleNamespace

import pytest


class TestServerStorage:
    def test_create_list_get(self, reset_db):
        from ComfyTV import storage
        row = storage.create_server(label="rig", host="192.168.1.20", port=8188)
        assert row["id"] > 0
        assert row["enabled"] is True
        assert storage.get_server(row["id"])["label"] == "rig"
        assert [s["label"] for s in storage.list_servers()] == ["rig"]

    def test_create_rejects_blank_and_duplicate_label(self, reset_db):
        from ComfyTV import storage
        assert storage.create_server(label="", host="x", port=1) is None
        assert storage.create_server(label="a", host="", port=1) is None
        storage.create_server(label="rig", host="h1", port=8188)
        assert storage.create_server(label="rig", host="h2", port=8188) is None

    def test_update_and_toggle(self, reset_db):
        from ComfyTV import storage
        row = storage.create_server(label="rig", host="h", port=8188)
        updated = storage.update_server(row["id"], host="new-host", port=8288,
                                        enabled=False)
        assert updated["host"] == "new-host"
        assert updated["port"] == 8288
        assert updated["enabled"] is False

    def test_update_label_clash_returns_none(self, reset_db):
        from ComfyTV import storage
        storage.create_server(label="a", host="h", port=1)
        b = storage.create_server(label="b", host="h", port=1)
        assert storage.update_server(b["id"], label="a") is None

    def test_delete(self, reset_db):
        from ComfyTV import storage
        row = storage.create_server(label="rig", host="h", port=8188)
        assert storage.delete_server(row["id"]) is True
        assert storage.delete_server(row["id"]) is False
        assert storage.list_servers() == []


class TestRemoteJobStorage:
    def test_lifecycle(self, reset_db):
        from ComfyTV import storage
        srv = storage.create_server(label="rig", host="h", port=8188)
        job = storage.create_remote_job(
            job_id="j1", server_id=srv["id"], server_label="rig",
            project_id="p", stage_node_id="42", stage_uid="uid-1",
        )
        assert job["status"] == "queued"
        storage.update_remote_job("j1", status="running", remote_prompt_id="rp")
        storage.update_remote_job("j1", status="done", output_id=None)
        got = storage.get_remote_job("j1")
        assert got["status"] == "done"
        assert got["remote_prompt_id"] == "rp"
        assert storage.list_remote_jobs(status="done")[0]["id"] == "j1"
        assert storage.list_remote_jobs(status="running") == []


def _fake_stage_cls():
    texts = SimpleNamespace(
        id="texts", template=SimpleNamespace(names=["text0", "text1", "text2"]))
    images = SimpleNamespace(
        id="images", template=SimpleNamespace(names=["image0", "image1"]))
    plain = [SimpleNamespace(id=i, template=None)
             for i in ("force_run_token", "project_id", "workflow",
                       "main_prompt", "custom_params")]

    class FakeStage:
        __name__ = "FakeStage"

        @classmethod
        def define_schema(cls):
            return SimpleNamespace(inputs=[*plain, texts, images])

    return FakeStage


class TestBuildExecuteKwargs:
    def test_groups_autogrow_and_passes_plain(self, reset_db):
        from ComfyTV.api.servers import build_execute_kwargs
        kwargs = build_execute_kwargs(_fake_stage_cls(), {
            "workflow": "Flux",
            "main_prompt": "a cat",
            "text0": "t0",
            "text2": "t2",
            "image0": "/view?filename=a.png",
            "unknown_key": "dropped",
        })
        assert kwargs["workflow"] == "Flux"
        assert kwargs["texts"] == {"text0": "t0", "text2": "t2"}
        assert list(kwargs["texts"]) == ["text0", "text2"]  # index order kept
        assert kwargs["images"] == {"image0": "/view?filename=a.png"}
        assert "unknown_key" not in kwargs

    def test_groups_dotted_autogrow_keys_from_the_frontend(self, reset_db):
        from ComfyTV.api.servers import build_execute_kwargs
        kwargs = build_execute_kwargs(_fake_stage_cls(), {
            "workflow": "Local SD1.5 I2I",
            "images.image0": "/view?filename=asset.png&type=input",
            "images.image1": "/view?filename=wired.png&type=output",
            "texts.text1": "t1",
        })
        assert kwargs["images"] == {
            "image0": "/view?filename=asset.png&type=input",
            "image1": "/view?filename=wired.png&type=output",
        }
        assert kwargs["texts"] == {"text1": "t1"}

    def test_missing_inputs_yield_empty_group(self, reset_db):
        from ComfyTV.api.servers import build_execute_kwargs
        kwargs = build_execute_kwargs(_fake_stage_cls(), {"workflow": "X"})
        assert kwargs["texts"] == {}
        assert "main_prompt" not in kwargs


class TestInjectServer:
    def test_inject_into_empty(self, reset_db):
        from ComfyTV.api.servers import _inject_server
        kwargs = {}
        _inject_server(kwargs, 7)
        data = json.loads(kwargs["custom_params"])
        assert data["items"] == [{"key": "__server", "value": 7}]

    def test_preserves_existing_items_and_replaces_server(self, reset_db):
        from ComfyTV.api.servers import _inject_server
        kwargs = {"custom_params": json.dumps({
            "items": [
                {"key": "steps", "value": 20},
                {"key": "__server", "value": 1},
            ],
        })}
        _inject_server(kwargs, 9)
        items = json.loads(kwargs["custom_params"])["items"]
        assert {"key": "steps", "value": 20} in items
        assert [it for it in items if it["key"] == "__server"] == [
            {"key": "__server", "value": 9}]

    def test_tolerates_garbage_custom_params(self, reset_db):
        from ComfyTV.api.servers import _inject_server
        kwargs = {"custom_params": "not json"}
        _inject_server(kwargs, 3)
        data = json.loads(kwargs["custom_params"])
        assert data["items"][0]["key"] == "__server"


class TestServerRouting:
    def test_local_and_empty_pass_through(self, reset_db):
        from ComfyTV.nodes.stages.common.invoke import _route_server
        runner = object()
        assert _route_server(runner, None) is runner
        assert _route_server(runner, "") is runner
        assert _route_server(runner, "local") is runner

    def test_unknown_server_raises(self, reset_db):
        from ComfyTV.nodes.stages.common.invoke import _route_server, StageError
        from ComfyTV.runners.local_comfy import LocalComfyUIRunner
        runner = LocalComfyUIRunner("image/X", "X", {"image"})
        with pytest.raises(StageError, match="not found"):
            _route_server(runner, 999)

    def test_disabled_server_raises(self, reset_db):
        from ComfyTV import storage
        from ComfyTV.nodes.stages.common.invoke import _route_server, StageError
        from ComfyTV.runners.local_comfy import LocalComfyUIRunner
        srv = storage.create_server(label="rig", host="h", port=8188)
        storage.update_server(srv["id"], enabled=False)
        runner = LocalComfyUIRunner("image/X", "X", {"image"})
        with pytest.raises(StageError, match="disabled"):
            _route_server(runner, srv["id"])

    def test_wraps_local_runner(self, reset_db):
        from ComfyTV import storage
        from ComfyTV.nodes.stages.common.invoke import _route_server
        from ComfyTV.runners.local_comfy import LocalComfyUIRunner
        from ComfyTV.runners.remote_comfy import RemoteComfyUIRunner
        srv = storage.create_server(label="rig", host="h", port=8188)
        runner = LocalComfyUIRunner("image/X", "X", {"image"})
        wrapped = _route_server(runner, srv["id"])
        assert isinstance(wrapped, RemoteComfyUIRunner)
        assert wrapped.id == "image/X"
        assert wrapped.server["label"] == "rig"

    def test_non_local_runner_rejected(self, reset_db):
        from ComfyTV import storage
        from ComfyTV.nodes.stages.common.invoke import _route_server, StageError
        from ComfyTV.runners.fake_multishot import FakeMultishotRunner
        srv = storage.create_server(label="rig", host="h", port=8188)
        runner = FakeMultishotRunner("fake", "Fake", {"timeline"})
        with pytest.raises(StageError, match="not a ComfyUI workflow runner"):
            _route_server(runner, srv["id"])


class TestAnnotatedRefScan:
    def test_collects_and_maps_sites(self):
        from ComfyTV.runners.remote_comfy import _collect_annotated_refs
        workflow = {
            "1": {"class_type": "LoadImage",
                  "inputs": {"image": "painter/m.png [input]"}},
            "2": {"class_type": "LoadImage",
                  "inputs": {"image": "runs/out.png [output]",
                             "other": 3,
                             "link": ["1", 0]}},
            "3": {"class_type": "KSampler",
                  "inputs": {"seed": 5, "text": "no ref here"}},
            "4": {"class_type": "LoadImageMask",
                  "inputs": {"image": "painter/m.png [input]"}},
        }
        refs = _collect_annotated_refs(workflow)
        assert set(refs) == {"painter/m.png [input]", "runs/out.png [output]"}
        assert sorted(refs["painter/m.png [input]"]) == [("1", "image"), ("4", "image")]
        assert refs["runs/out.png [output]"] == [("2", "image")]

    def test_ignores_plain_strings(self):
        from ComfyTV.runners.remote_comfy import _collect_annotated_refs
        workflow = {"1": {"inputs": {"text": "hello [world] extra"}}}
        assert _collect_annotated_refs(workflow) == {}


class TestSafePathComponent:
    def test_sanitizes(self):
        from ComfyTV.runners.remote_comfy import _safe_path_component
        assert _safe_path_component("GPU rig #2 (4090)") == "GPU_rig_2_4090"
        assert _safe_path_component("") == "server"


class TestRunJob:
    async def test_output_lands_on_the_card_uid(self, reset_db, monkeypatch):
        import sys
        import types
        from ComfyTV import storage
        from ComfyTV.api import servers
        from ComfyTV.nodes.stages.common import emit
        from ComfyTV.runners.remote_comfy import RemoteJobHandle

        io_mod = types.ModuleType("comfy_api.latest._io")
        io_mod.Hidden = SimpleNamespace(unique_id="unique_id", extra_pnginfo="extra_pnginfo")
        io_mod.HiddenHolder = SimpleNamespace(from_dict=lambda d: SimpleNamespace(**d))
        monkeypatch.setitem(sys.modules, "comfy_api.latest._io", io_mod)
        monkeypatch.setattr(emit, "_mirror_uid", lambda *a: "mirror-uid")

        async def execute(cls, **kwargs):
            oid = emit._persist(cls=cls, project_id="default", output_type="image",
                                payload_url="/view?filename=remote.png")
            return SimpleNamespace(ui={"output_id": [oid]})

        class ImageStage:
            @classmethod
            def PREPARE_CLASS_CLONE(cls, hidden):
                return type("ImageStageClone", (), {"EXECUTE_NORMALIZED_ASYNC": classmethod(execute)})

        srv = storage.create_server(label="rig", host="h", port=8188)
        storage.create_remote_job(job_id="j1", server_id=srv["id"], server_label="rig",
                                  project_id="default", stage_node_id="7", stage_uid="card-uid")
        await servers._run_job("j1", RemoteJobHandle("j1", "7"), ImageStage, {},
                               "7", "default", "card-uid")

        job = storage.get_remote_job("j1")
        assert job["status"] == "done"
        out = storage.latest_output_by_uid("default", "card-uid")
        assert out is not None and out["id"] == job["output_id"]


def _remote_runner():
    from ComfyTV.runners.remote_comfy import RemoteComfyUIRunner
    base = SimpleNamespace(id="image:Flux", label="Flux", kinds={"image"})
    return RemoteComfyUIRunner(base, {"label": "rig", "host": "h", "port": 8188})


class _Resp:
    def __init__(self, status, body):
        self.status = status
        self._text = json.dumps(body)

    async def text(self):
        return self._text

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False


class _Session:
    def __init__(self, status, body):
        self.resp = _Resp(status, body)

    def post(self, url, json=None):
        return self.resp


def _node_errors(class_type, *reasons):
    return {"error": {"type": "prompt_outputs_failed_validation", "message": "Prompt outputs failed validation",
                      "details": "", "extra_info": {}},
            "node_errors": {"4": {"errors": list(reasons), "dependent_outputs": ["9"], "class_type": class_type}}}


def _not_in_list(input_name, value):
    return {"type": "value_not_in_list", "message": "Value not in list",
            "details": f"{input_name}: {value!r} not in [...]",
            "extra_info": {"input_name": input_name, "input_config": None, "received_value": value}}


@pytest.fixture
def model_extensions(monkeypatch):
    import folder_paths
    monkeypatch.setattr(folder_paths, "supported_pt_extensions", {".safetensors", ".ckpt"}, raising=False)
    monkeypatch.setattr(folder_paths, "folder_names_and_paths", {"unet_gguf": ([], {".gguf"}), "classifiers": ([], {""})}, raising=False)


class TestRemoteErrorCodes:
    async def _queue(self, status, body):
        return await _remote_runner()._queue_prompt(_Session(status, body), {}, "cid")

    async def test_a_missing_model_on_the_remote_is_coded(self, model_extensions):
        from ComfyTV.runners.exec_errors import CodedError
        with pytest.raises(CodedError) as err:
            await self._queue(400, _node_errors("CheckpointLoaderSimple", _not_in_list("ckpt_name", "sdxl.safetensors")))
        assert err.value.code == "missing_model"
        assert err.value.params == {"node": "CheckpointLoaderSimple", "node_type": "CheckpointLoaderSimple",
                                    "file": "sdxl.safetensors", "folder": ""}

    async def test_a_gguf_model_counts_as_a_model(self, model_extensions):
        from ComfyTV.runners.exec_errors import CodedError
        with pytest.raises(CodedError) as err:
            await self._queue(400, _node_errors("UnetLoaderGGUF", _not_in_list("unet_name", "q4.gguf")))
        assert err.value.code == "missing_model"

    async def test_a_bad_value_on_the_remote_is_an_invalid_input(self, model_extensions):
        from ComfyTV.runners.exec_errors import CodedError
        with pytest.raises(CodedError) as err:
            await self._queue(400, _node_errors("KSampler", _not_in_list("sampler_name", "fast")))
        assert (err.value.code, err.value.params) == ("invalid_input", {"node": "KSampler", "node_type": "KSampler"})
        assert err.value.detail == "Value not in list: sampler_name: 'fast' not in [...]"

    async def test_a_node_missing_on_the_remote_is_coded(self, model_extensions):
        from ComfyTV.runners.exec_errors import CodedError
        with pytest.raises(CodedError) as err:
            await self._queue(400, {"error": {
                "type": "missing_node_type", "message": "Node 'Foo' not found. The custom node may not be installed.",
                "details": "Node ID '#4'", "extra_info": {"node_id": "4", "class_type": "Foo", "node_title": "Foo"},
            }, "node_errors": {}})
        assert (err.value.code, err.value.params) == ("missing_nodes", {"label": "rig", "nodes": "Foo", "pack": ""})

    async def test_other_rejections_keep_the_plain_message(self, model_extensions):
        from ComfyTV.runners.exec_errors import CodedError
        with pytest.raises(RuntimeError, match="rejected the workflow: Prompt has no outputs") as err:
            await self._queue(400, {"error": {"type": "prompt_no_outputs", "message": "Prompt has no outputs",
                                              "details": "", "extra_info": {}}, "node_errors": {}})
        assert not isinstance(err.value, CodedError)

    def test_a_failed_remote_node_is_coded(self):
        from ComfyTV.runners.exec_errors import CodedError
        from ComfyTV.runners.remote_comfy import RemoteComfyUIRunner
        entry = {"status": {"status_str": "error", "messages": [
            ["execution_start", {}],
            ["execution_error", {"node_id": "3", "node_type": "KSampler", "exception_message": "CUDA out of memory\n"}],
        ]}}
        with pytest.raises(CodedError) as err:
            RemoteComfyUIRunner._raise_history_error(entry, "rig")
        assert (err.value.code, err.value.params, err.value.detail) == (
            "node_failed", {"node": "KSampler", "node_type": "KSampler"}, "CUDA out of memory")
        with pytest.raises(CodedError) as err:
            RemoteComfyUIRunner._raise_history_error({"status": {"status_str": "error"}}, "rig")
        assert err.value.code == "workflow_failed"

    async def test_a_failed_remote_job_sends_its_code(self, reset_db, monkeypatch):
        import sys
        import types

        import server
        from ComfyTV import storage
        from ComfyTV.api import servers
        from ComfyTV.runners.exec_errors import CodedError
        from ComfyTV.runners.remote_comfy import RemoteJobHandle

        sent = []
        monkeypatch.setattr(server.PromptServer.instance, "send_sync", lambda *a: sent.append(a))

        async def execute(cls, **kwargs):
            raise CodedError("remote 'rig' rejected the workflow", "missing_model",
                             {"node": "VAELoader", "node_type": "VAELoader", "file": "ae.safetensors", "folder": ""})

        class Stage:
            @classmethod
            def PREPARE_CLASS_CLONE(cls, hidden):
                return type("StageClone", (), {"EXECUTE_NORMALIZED_ASYNC": classmethod(execute)})

        io_mod = types.ModuleType("comfy_api.latest._io")
        io_mod.Hidden = SimpleNamespace(unique_id="unique_id", extra_pnginfo="extra_pnginfo")
        io_mod.HiddenHolder = SimpleNamespace(from_dict=lambda d: SimpleNamespace(**d))
        monkeypatch.setitem(sys.modules, "comfy_api.latest._io", io_mod)
        srv = storage.create_server(label="rig", host="h", port=8188)
        storage.create_remote_job(job_id="j2", server_id=srv["id"], server_label="rig",
                                  project_id="default", stage_node_id="7", stage_uid=None)
        await servers._run_job("j2", RemoteJobHandle("j2", "7"), Stage, {}, "7", "default", None)

        event, data = sent[-1]
        assert event == "comfytv-remote-job"
        assert (data["status"], data["code"], data["params"]["file"]) == ("error", "missing_model", "ae.safetensors")
