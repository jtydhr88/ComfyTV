from __future__ import annotations

import asyncio
import importlib.util
import os
import sys
import types
from pathlib import Path

import pytest

os.environ["COMFYTV_TESTING"] = "1"


def _has_module(name: str) -> bool:
    return importlib.util.find_spec(name) is not None


needs_torch = pytest.mark.skipif(not _has_module("torch"), reason="torch not installed")
needs_cv2 = pytest.mark.skipif(not _has_module("cv2"), reason="cv2 not installed")
needs_scipy = pytest.mark.skipif(not _has_module("scipy"), reason="scipy not installed")

_REPO = Path(__file__).resolve().parent.parent
_PARENT = _REPO.parent
if str(_PARENT) not in sys.path:
    sys.path.insert(0, str(_PARENT))
PKG_NAME = _REPO.name  # "ComfyTV"

def _make_module(name: str, **attrs) -> types.ModuleType:
    m = types.ModuleType(name)
    for k, v in attrs.items():
        setattr(m, k, v)
    sys.modules[name] = m
    return m


def _ensure_comfyui_stubs():
    if "nodes" not in sys.modules:
        class _OutputNode:
            OUTPUT_NODE = True
        _make_module(
            "nodes",
            NODE_CLASS_MAPPINGS={},
            NODE_DISPLAY_NAME_MAPPINGS={},
            _OutputNode=_OutputNode,
        )

    if "folder_paths" not in sys.modules:
        base = str(_REPO / "tests" / "_tmp_user")
        os.makedirs(base, exist_ok=True)
        _make_module(
            "folder_paths",
            base_path=base,
            get_user_directory=lambda: os.path.join(base, "user", "default"),
            get_filename_list=lambda kind: [],
            get_input_directory=lambda: os.path.join(base, "input"),
            get_output_directory=lambda: os.path.join(base, "output"),
            get_temp_directory=lambda: os.path.join(base, "temp"),
            get_directory_by_type=lambda t: os.path.join(base, t),
        )

    if "node_helpers" not in sys.modules:
        _make_module("node_helpers", pillow=lambda fn, *a, **kw: fn(*a, **kw))

    if "server" not in sys.modules:
        from aiohttp import web

        class _PS:
            instance = None
            client_id = None

        ps = _PS()
        ps.app = web.Application()
        ps.routes = web.RouteTableDef()
        ps.send_sync = lambda *a, **k: None
        ps.on_prompt_handlers = []
        ps.add_on_prompt_handler = ps.on_prompt_handlers.append
        _PS.instance = ps
        _make_module("server", PromptServer=_PS)

    if "execution" not in sys.modules:
        class _CT:
            CLASSIC = "classic"
            NONE = "none"

        class _PE:
            def __init__(self, *a, **k):
                self.success = False
                self.history_result = {}

            async def execute_async(self, *a, **k):
                pass

        _make_module("execution", PromptExecutor=_PE, CacheType=_CT)

    if "comfy_api" not in sys.modules:
        comfy_api = _make_module("comfy_api")
        latest = _make_module("comfy_api.latest")

        class _Input:
            def __init__(self, *args, **kw):
                self.args = args
                self.kw = kw

        class _Autogrow:
            class TemplatePrefix(_Input):
                pass

            class Type(_Input):
                pass

            Input = _Input  # io.Autogrow.Input(...) factory

        class _Combo(_Input):
            pass

        class _Int(_Input):
            Input = _Input

        class _Float(_Input):
            Input = _Input

        class _Boolean(_Input):
            Input = _Input

        class _String(_Input):
            Input = _Input

        class _Custom(_Input):
            Input = _Input

        class _NodeOutput:
            def __init__(self, *values, ui=None):
                self.values = values
                self.ui = ui or {}

        class _ComfyNode:
            pass

        class _Schema:
            def __init__(self, **kw):
                self.kw = kw

        _Combo.Input = _Input
        _Custom.Output = _Input
        _Custom.Input  = _Input

        _UploadType = types.SimpleNamespace(image="image", video="video", audio="audio", model="model")
        _FolderType = types.SimpleNamespace(input="input", output="output", temp="temp")
        _Hidden     = types.SimpleNamespace(unique_id="unique_id", extra_pnginfo="extra_pnginfo")
        _NumDisplay = types.SimpleNamespace(slider="slider", number="number")

        class _Color(_Input):
            Input = _Input

        class _MultiType:
            Input = _Input

        class _Mask(_Input):
            Input = _Input
            Output = _Input

        io = types.SimpleNamespace(
            Int=_Int, Float=_Float, Boolean=_Boolean, String=_String,
            Combo=_Combo, Custom=_Custom, Autogrow=_Autogrow,
            Color=_Color, NumberDisplay=_NumDisplay, MultiType=_MultiType,
            Mask=_Mask,
            NodeOutput=_NodeOutput,
            ComfyNode=_ComfyNode, Schema=_Schema,
            UploadType=_UploadType, FolderType=_FolderType, Hidden=_Hidden,
        )

        class _ComfyExtension:
            pass

        class _AnyType:
            def __init__(self, *a, **k):
                pass

        latest.io = io
        latest.IO = io
        latest.Types = types.SimpleNamespace(
            MESH=_AnyType, VOXEL=_AnyType, SPLAT=_AnyType, File3D=_AnyType,
        )
        latest.ComfyExtension = _ComfyExtension
        comfy_api.latest = latest

    if "comfy_config" not in sys.modules:
        class _Project:
            name = "ComfyTV"

        class _Config:
            project = _Project()

        _make_module(
            "comfy_config",
            config_parser=types.SimpleNamespace(
                extract_node_configuration=lambda d: _Config(),
            ),
        )

    if not hasattr(sys.modules.get("nodes"), "EXTENSION_WEB_DIRS"):
        sys.modules["nodes"].EXTENSION_WEB_DIRS = {}

    if "comfy" not in sys.modules:
        comfy_mod = _make_module("comfy")
        class _PB:
            def __init__(self, *a, **k): pass
            def update(self, *a, **k): pass
            def update_absolute(self, *a, **k): pass
        utils_mod = _make_module("comfy.utils", ProgressBar=_PB)

        def _cpu_device():
            import torch
            return torch.device("cpu")

        def _raise_non_oom(e):
            raise e

        mm_mod = _make_module(
            "comfy.model_management",
            throw_exception_if_processing_interrupted=lambda: None,
            get_torch_device=_cpu_device,
            intermediate_device=_cpu_device,
            intermediate_dtype=lambda: __import__("torch").float32,
            vae_offload_device=_cpu_device,
            get_free_memory=lambda dev=None: 8 * 1024 ** 3,
            raise_non_oom=_raise_non_oom,
        )
        comfy_mod.utils = utils_mod
        comfy_mod.model_management = mm_mod

    if "comfy.cli_args" not in sys.modules:
        sys.modules["comfy"].cli_args = _make_module("comfy.cli_args", args=types.SimpleNamespace(
            listen="127.0.0.1", port=8188, tls_keyfile=None, tls_certfile=None))

    if "app" not in sys.modules:
        _make_module("app")
        app_database = _make_module("app.database")
        app_db = _make_module(
            "app.database.db",
            Session=None,
            dependencies_available=lambda: False,
        )
        sys.modules["app"].database = app_database
        sys.modules["app.database"].db = app_db


_ensure_comfyui_stubs()


import pytest  # noqa: E402  (imports after stubbing on purpose)


@pytest.fixture()
def reset_db(tmp_path, monkeypatch):
    from ComfyTV import db as comfytv_db

    monkeypatch.setattr(comfytv_db, "_engine", None, raising=True)
    monkeypatch.setattr(comfytv_db, "_Session", None, raising=True)

    user_dir = tmp_path / "user" / "default"
    user_dir.mkdir(parents=True, exist_ok=True)
    import folder_paths
    monkeypatch.setattr(folder_paths, "get_user_directory", lambda: str(user_dir))

    from ComfyTV.runners.workflow_db import seed as wdb_seed
    monkeypatch.setattr(wdb_seed, "_LEGACY_WORKFLOWS_DIR", tmp_path / "legacy-unused")

    comfytv_db.init()
    yield comfytv_db


@pytest.fixture()
def comfy_nodes(monkeypatch):
    import nodes as comfy_nodes_mod
    fresh: dict = {}
    monkeypatch.setattr(comfy_nodes_mod, "NODE_CLASS_MAPPINGS", fresh, raising=True)
    return comfy_nodes_mod


@pytest.fixture()
def sample_runner_ctx():
    from ComfyTV.runners.base import RunnerContext

    def _make(**overrides):
        defaults = dict(
            kind="image",
            main_prompt="a forest at dawn",
            upstream={"images": [], "videos": [], "audio": [], "texts": []},
            options={
                "resolution": "1024",
                "aspect_ratio": "1:1",
                "duration_s": 4,
                "seed": 42,
            },
            progress=None,
        )
        defaults.update(overrides)
        return RunnerContext(**defaults)

    return _make


@pytest.fixture()
def sample_workflow_doc(tmp_path):
    gui = {
        "nodes": [
            {"id": 9, "type": "SaveImage", "title": "Save", "pos": [10, 10]},
            {"id": 17, "type": "LoadImage", "title": "Load Image", "pos": [10, 100]},
            {"id": 47, "type": "sub-abc-id", "title": "Inpaint Subgraph", "pos": [200, 50]},
            {"id": 99, "type": "Note", "pos": [0, 0], "widgets_values": ["hi"]},
        ],
        "definitions": {
            "subgraphs": [
                {
                    "id": "sub-abc-id",
                    "nodes": [
                        {"id": 3, "type": "KSampler", "title": "KSampler"},
                        {"id": 23, "type": "CLIPTextEncode", "title": "Prompt"},
                    ],
                }
            ]
        },
        "groups": [
            {"title": "Loaders", "bounding": [0, 0, 500, 200]},
        ],
    }
    api = {
        "9":     {"class_type": "SaveImage",  "inputs": {"filename_prefix": "ComfyUI"}},
        "17":    {"class_type": "LoadImage",  "inputs": {"image": "x.png"}},
        "47:3":  {"class_type": "KSampler",
                  "inputs": {"seed": 1, "steps": 20, "cfg": 7.5,
                             "sampler_name": "euler", "scheduler": "normal",
                             "denoise": 1.0,
                             "model":  ["47:31", 0], "positive": ["47:23", 0],
                             "negative": ["47:24", 0], "latent_image": ["47:5", 0]}},
        "47:23": {"class_type": "CLIPTextEncode",
                  "inputs": {"text": "default", "clip": ["47:34", 0]}},
    }
    gui_path = tmp_path / "sample.json"
    return gui_path, gui, api


@pytest.fixture()
def write_workflow(sample_workflow_doc):
    """Convenience: write the sample GUI workflow to disk and return its path."""
    import json
    gui_path, gui, _api = sample_workflow_doc
    gui_path.write_text(json.dumps(gui), encoding="utf-8")
    return gui_path


from ComfyTV.bot.providers import (  # noqa: E402
    AgentProvider as _AgentProvider,
    ProviderCaps as _ProviderCaps,
    ProviderStatus as _ProviderStatus,
    TurnResult as _TurnResult,
    register_provider as _register_provider,
)


class FakeProvider(_AgentProvider):
    id = "fake-test"
    label = "Fake"

    def __init__(self):
        self.script = []
        self.result = _TurnResult(resume_token="tok-1")
        self.gate = None
        self.stopped = False
        self.last_turn = None

    async def probe(self):
        return _ProviderStatus(available=True, version="0.0", logged_in=True)

    def capabilities(self):
        return _ProviderCaps(stateful=True, tools="mcp")

    async def send(self, turn, emit, handle):
        self.last_turn = turn
        for ev in self.script:
            await emit(ev)
        if self.gate is not None:
            await self.gate.wait()
        if handle.stop_requested:
            return _TurnResult(resume_token="tok-abort", aborted=True)
        return self.result

    async def stop(self, handle):
        self.stopped = True
        handle.stop_requested = True
        if self.gate is not None:
            self.gate.set()


class FakeStatelessProvider(FakeProvider):
    id = "fake-stateless"

    def capabilities(self):
        return _ProviderCaps(stateful=False, tools="mcp")


@pytest.fixture()
def fake_provider():
    provider = FakeProvider()
    _register_provider(provider)
    return provider


@pytest.fixture()
def fake_stateless():
    provider = FakeStatelessProvider()
    _register_provider(provider)
    return provider


@pytest.fixture()
async def bot_client(reset_db):
    from aiohttp import web
    from aiohttp.test_utils import TestClient, TestServer

    from ComfyTV import storage as _storage
    _storage.set_settings({"enable-mcp": True, "enable-bot": True})
    from ComfyTV import api  # noqa: F401
    from ComfyTV.bot import bot_asks
    from ComfyTV.api.bot import ACTIVE_TURNS, QUEUED
    import server
    ACTIVE_TURNS.clear()
    QUEUED.clear()
    bot_asks.PENDING.clear()
    app = web.Application()
    app.router.add_routes(server.PromptServer.instance.routes)
    test_client = TestClient(TestServer(app))
    await test_client.start_server()
    yield test_client
    ACTIVE_TURNS.clear()
    QUEUED.clear()
    bot_asks.PENDING.clear()
    await test_client.close()


async def wait_bot_done(client, chat_id, timeout=5.0):
    deadline = asyncio.get_event_loop().time() + timeout
    while asyncio.get_event_loop().time() < deadline:
        resp = await client.get(f"/comfytv/bot/chats/{chat_id}")
        data = await resp.json()
        msgs = data["messages"]
        if msgs and all(m["status"] != "streaming" for m in msgs):
            return data
        await asyncio.sleep(0.02)
    raise AssertionError("turn did not finish")
