"""Tests for api.py — HTTP route handlers + _compute_input_usage.

`api` imports `PromptServer.instance.routes` and registers handlers as
decorators on that RouteTableDef at import time. We mount the same
RouteTableDef onto an aiohttp test Application and drive it via
AioHTTPTestCase-style fixtures.
"""

from __future__ import annotations

import pytest
from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer


# ─── pure: _compute_input_usage ──────────────────────────────────────────────

class TestComputeInputUsage:
    def _api(self):
        from ComfyTV import api
        return api._compute_input_usage

    def test_empty_bindings(self):
        out = self._api()([])
        assert out["uses"]     == {"image": False, "video": False,
                                   "audio": False, "text":  False, "model": False}
        assert out["requires"] == {"image": False, "video": False,
                                   "audio": False, "text":  False, "model": False}
        assert out["max_inputs"] == {"image": 0, "video": 0,
                                     "audio": 0, "text":  0, "model": 0}

    def test_upstream_model_counts(self):
        out = self._api()([
            {"from": "upstream_model:annotated[0]", "required": True},
        ])
        assert out["uses"]["model"] is True
        assert out["requires"]["model"] is True
        assert out["max_inputs"]["model"] == 1

    def test_main_prompt_marks_text_unbounded(self):
        out = self._api()([{"from": "main_prompt", "required": False}])
        assert out["uses"]["text"] is True
        assert out["max_inputs"]["text"] is None  # unbounded

    def test_upstream_image_bumps_max(self):
        out = self._api()([
            {"from": "upstream_image:annotated[2]", "required": True},
        ])
        assert out["uses"]["image"] is True
        assert out["requires"]["image"] is True
        assert out["max_inputs"]["image"] == 3

    def test_multiple_bumps_keep_highest(self):
        out = self._api()([
            {"from": "upstream_image:annotated", "required": False},
            {"from": "upstream_image:annotated[3]", "required": False},
        ])
        assert out["max_inputs"]["image"] == 4

    def test_required_propagates(self):
        out = self._api()([
            {"from": "upstream_video:annotated", "required": True},
        ])
        assert out["requires"]["video"] is True

    def test_required_slots_simple(self):
        out = self._api()([
            {"from": "upstream_image:annotated", "required": True},
        ])
        assert out["required_slots"]["image"] == [0]

    def test_required_slots_indexed(self):
        out = self._api()([
            {"from": "upstream_image:annotated[0]", "required": True},
            {"from": "upstream_image:annotated[1]", "required": True},
        ])
        assert out["required_slots"]["image"] == [0, 1]

    def test_required_slots_non_contiguous(self):
        out = self._api()([
            {"from": "upstream_image:annotated[0]", "required": True},
            {"from": "upstream_image:annotated[1]", "required": False},
            {"from": "upstream_image:annotated[2]", "required": True},
        ])
        assert out["required_slots"]["image"] == [0, 2]
        assert out["max_inputs"]["image"] == 3

    def test_required_slots_unrequired_empty(self):
        out = self._api()([
            {"from": "upstream_image:annotated[0]"},
            {"from": "upstream_image:annotated[2]"},
        ])
        assert out["required_slots"]["image"] == []
        assert out["max_inputs"]["image"] == 3

    def test_upstream_image_masked_counts_like_annotated(self):
        out = self._api()([
            {"from": "upstream_image:masked[0]", "required": True},
        ])
        assert out["uses"]["image"] is True
        assert out["requires"]["image"] is True
        assert out["required_slots"]["image"] == [0]
        assert out["max_inputs"]["image"] == 1

    def test_ignores_unmatching(self):
        out = self._api()([
            {"from": "literal:abc"},
            {"from": "computed:width"},
            {"from": "option:foo"},
        ])
        assert all(v is False for v in out["uses"].values())


# ─── HTTP routes — through aiohttp test client ──────────────────────────────


@pytest.fixture()
async def client(reset_db, monkeypatch):
    """Mount the RouteTableDef populated at api-import time onto a fresh
    aiohttp Application + return a connected TestClient."""
    from ComfyTV import api  # registers routes against the stub PromptServer

    # api uses PromptServer.instance.routes which our conftest stubbed. The
    # decorator-registered routes are on that RouteTableDef.
    import server
    app = web.Application()
    app.router.add_routes(server.PromptServer.instance.routes)

    test_server = TestServer(app)
    test_client = TestClient(test_server)
    await test_client.start_server()
    yield test_client
    await test_client.close()


class TestProjectRoutes:
    async def test_list_projects(self, client):
        resp = await client.get("/comfytv/projects")
        assert resp.status == 200
        data = await resp.json()
        # ensure_default_project guarantees at least one row.
        ids = [p["id"] for p in data["projects"]]
        assert "default" in ids

    async def test_create_project(self, client):
        resp = await client.post("/comfytv/projects", json={"name": "My Proj"})
        assert resp.status == 200
        data = await resp.json()
        assert data["ok"] is True
        assert data["project"]["name"] == "My Proj"

    async def test_create_project_no_body(self, client):
        resp = await client.post("/comfytv/projects")  # no JSON body
        assert resp.status == 200
        data = await resp.json()
        assert data["project"]["name"] == "Untitled"

    async def test_get_project(self, client):
        from ComfyTV import storage
        storage.ensure_default_project()
        resp = await client.get("/comfytv/projects/default")
        assert resp.status == 200

    async def test_get_project_missing(self, client):
        resp = await client.get("/comfytv/projects/nope")
        assert resp.status == 404

    async def test_patch_project_rename(self, client):
        from ComfyTV import storage
        proj = storage.create_project("Orig")
        resp = await client.patch(
            f"/comfytv/projects/{proj['id']}", json={"name": "Renamed"},
        )
        assert resp.status == 200
        data = await resp.json()
        assert data["project"]["name"] == "Renamed"

    async def test_patch_project_no_fields(self, client):
        from ComfyTV import storage
        proj = storage.create_project("X")
        resp = await client.patch(f"/comfytv/projects/{proj['id']}", json={})
        assert resp.status == 400

    async def test_patch_project_invalid_json(self, client):
        from ComfyTV import storage
        proj = storage.create_project("X")
        resp = await client.patch(
            f"/comfytv/projects/{proj['id']}",
            data="not json", headers={"Content-Type": "application/json"},
        )
        assert resp.status == 400

    async def test_patch_project_missing(self, client):
        resp = await client.patch("/comfytv/projects/nope",
                                  json={"name": "X"})
        assert resp.status == 404

    async def test_delete_project(self, client):
        from ComfyTV import storage
        proj = storage.create_project("Delete me")
        resp = await client.delete(f"/comfytv/projects/{proj['id']}")
        assert resp.status == 200

    async def test_delete_default_refused(self, client):
        resp = await client.delete("/comfytv/projects/default")
        assert resp.status == 400


class TestOutputsRoutes:
    async def test_list_outputs(self, client):
        from ComfyTV import storage
        storage.persist_output(
            project_id="default", stage_class="ImageStage",
            stage_node_id="9", output_type="image", payload_url="/view?x",
        )
        resp = await client.get("/comfytv/projects/default/outputs")
        data = await resp.json()
        assert len(data["outputs"]) >= 1

    async def test_list_outputs_filtered(self, client):
        from ComfyTV import storage
        storage.persist_output(
            project_id="default", stage_class="X", stage_node_id="A",
            output_type="image", payload_url="/a",
        )
        storage.persist_output(
            project_id="default", stage_class="X", stage_node_id="B",
            output_type="image", payload_url="/b",
        )
        resp = await client.get("/comfytv/projects/default/outputs",
                                params={"stage_node_id": "B", "limit": "10"})
        data = await resp.json()
        assert len(data["outputs"]) == 1
        assert data["outputs"][0]["stage_node_id"] == "B"

    async def test_list_outputs_invalid_limit(self, client):
        # Invalid limit should fall back to default (50), not error.
        resp = await client.get("/comfytv/projects/default/outputs",
                                params={"limit": "garbage"})
        assert resp.status == 200

    async def test_latest_output_needs_node(self, client):
        resp = await client.get("/comfytv/projects/default/outputs/latest")
        assert resp.status == 400

    async def test_latest_output(self, client):
        from ComfyTV import storage
        storage.persist_output(
            project_id="default", stage_class="X", stage_node_id="9",
            output_type="image", payload_url="/x",
        )
        resp = await client.get("/comfytv/projects/default/outputs/latest",
                                params={"stage_node_id": "9"})
        data = await resp.json()
        assert data["output"]["payload_url"] == "/x"

    async def test_latest_output_by_uid(self, client):
        from ComfyTV import storage
        out = storage.persist_output(
            project_id="default", stage_class="X", stage_node_id="9",
            output_type="image", payload_url="/uid-x",
        )
        storage.set_output_stage_uid(out["id"], "uid-9")
        resp = await client.get("/comfytv/projects/default/outputs/latest",
                                params={"stage_uid": "uid-9"})
        data = await resp.json()
        assert data["output"]["payload_url"] == "/uid-x"

    async def test_patch_stage_uid(self, client):
        from ComfyTV import storage
        out = storage.persist_output(
            project_id="default", stage_class="X", stage_node_id="9",
            output_type="image", payload_url="/x",
        )
        resp = await client.post(f"/comfytv/outputs/{out['id']}/stage_uid",
                                 json={"stage_uid": "uid-9"})
        assert resp.status == 200
        assert storage.latest_output_by_uid("default", "uid-9")["id"] == out["id"]

    async def test_patch_stage_uid_missing_row(self, client):
        resp = await client.post("/comfytv/outputs/99999/stage_uid",
                                 json={"stage_uid": "uid-9"})
        assert resp.status == 404

    async def test_edit_and_restore_text(self, client):
        from ComfyTV import storage
        out = storage.persist_output(
            project_id="default", stage_class="ComfyTV.TextStage", stage_node_id="9",
            output_type="text", payload_url="generated", stage_uid="uid-t",
        )
        resp = await client.post(f"/comfytv/outputs/{out['id']}/edit_text",
                                 json={"text": "changed"})
        assert resp.status == 200
        edited = (await resp.json())["output"]
        assert storage.latest_output_by_uid("default", "uid-t")["payload_url"] == "changed"

        resp = await client.post(f"/comfytv/outputs/{edited['id']}/restore_text")
        assert resp.status == 200
        assert storage.latest_output_by_uid("default", "uid-t")["payload_url"] == "generated"

    async def test_edit_text_rejects_blank_and_missing(self, client):
        from ComfyTV import storage
        out = storage.persist_output(
            project_id="default", stage_class="ComfyTV.TextStage", stage_node_id="9",
            output_type="text", payload_url="generated",
        )
        resp = await client.post(f"/comfytv/outputs/{out['id']}/edit_text", json={"text": "  "})
        assert resp.status == 400
        resp = await client.post("/comfytv/outputs/99999/edit_text", json={"text": "x"})
        assert resp.status == 404

    async def test_adopt_outputs(self, client):
        from ComfyTV import storage
        storage.persist_output(
            project_id="default", stage_class="CropStage", stage_node_id="7",
            output_type="image", payload_url="/old",
        )
        resp = await client.post("/comfytv/projects/default/outputs/adopt",
                                 json={"stage_node_id": "7", "stage_class": "CropStage",
                                       "stage_uid": "uid-crop", "since": "2000-01-01T00:00:00+00:00"})
        data = await resp.json()
        assert data["output"]["payload_url"] == "/old"
        # idempotent / one-time: a different uid can't re-claim
        resp2 = await client.post("/comfytv/projects/default/outputs/adopt",
                                  json={"stage_node_id": "7", "stage_class": "CropStage",
                                        "stage_uid": "uid-other", "since": "2000-01-01T00:00:00+00:00"})
        assert (await resp2.json())["output"] is None

    async def test_adopt_without_since_is_bounded_by_the_stage_s_own_history(self, client):
        from ComfyTV import storage
        old = storage.persist_output(
            project_id="default", stage_class="VideoStage", stage_node_id="8",
            output_type="video", payload_url="/dead-stage-orphan",
        )
        storage.persist_output(
            project_id="default", stage_class="VideoStage", stage_node_id="8",
            output_type="video", payload_url="/own-first", stage_uid="uid-8",
        )
        newest = storage.persist_output(
            project_id="default", stage_class="VideoStage", stage_node_id="8",
            output_type="video", payload_url="/latest-run-untagged",
        )
        resp = await client.post("/comfytv/projects/default/outputs/adopt",
                                 json={"stage_node_id": "8", "stage_class": "VideoStage",
                                       "stage_uid": "uid-8"})
        data = await resp.json()
        assert resp.status == 200 and data["output"]["id"] == newest["id"]
        assert storage.latest_output("default", "8", orphans_only=True)["id"] == old["id"]
        resp = await client.post("/comfytv/projects/default/outputs/adopt",
                                 json={"stage_node_id": "8", "stage_class": "VideoStage",
                                       "stage_uid": "uid-8", "since": "garbage"})
        assert resp.status == 400

    async def test_adopt_outputs_requires_fields(self, client):
        resp = await client.post("/comfytv/projects/default/outputs/adopt",
                                 json={"stage_node_id": "7"})
        assert resp.status == 400


class TestStagesRoute:
    async def test_list_stages_returns_meta(self, client):
        resp = await client.get("/comfytv/stages")
        assert resp.status == 200
        data = await resp.json()
        assert isinstance(data["stages"], list)


class TestLatestOutputsBatchRoute:
    async def test_batch_route(self, client):
        from ComfyTV import storage
        out = storage.persist_output(
            project_id="default", stage_class="X", stage_node_id="9",
            output_type="image", payload_url="/uid-x",
        )
        storage.set_output_stage_uid(out["id"], "uid-9")
        resp = await client.post("/comfytv/projects/default/outputs/latest_batch",
                                 json={"items": [{"stage_uid": "uid-9"}, {"stage_uid": "nope"}]})
        assert resp.status == 200
        data = await resp.json()
        assert data["outputs"][0]["payload_url"] == "/uid-x"
        assert data["outputs"][1] is None

    async def test_batch_route_rejects_bad_body(self, client):
        resp = await client.post("/comfytv/projects/default/outputs/latest_batch",
                                 json={"items": "x"})
        assert resp.status == 400
