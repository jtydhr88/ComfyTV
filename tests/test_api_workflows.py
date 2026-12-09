from __future__ import annotations

import json
from urllib.parse import quote

from test_api import client  # noqa: F401


class TestWorkflowInfoRoute:
    async def test_uses_dict_and_stubs(self, client, tmp_path, monkeypatch):
        from pathlib import Path
        from ComfyTV.runners import workflow_db
        wdir = tmp_path / "workflows"
        kdir = wdir / "image"
        kdir.mkdir(parents=True)
        (kdir / "x.json").write_text(json.dumps({"nodes": []}))
        (kdir / "x_preset.json").write_text(json.dumps({
            "label": "x",
            "inputs": {"3": {"seed": {"from": "upstream_image:annotated[1]", "required": True}}},
        }))
        monkeypatch.setattr(workflow_db.seed, "_WORKFLOWS_DIR", Path(wdir))
        workflow_db.seed_workflows_from_disk(("image",))

        resp = await client.get("/comfytv/workflow_info")
        assert resp.status == 200
        data = await resp.json()
        # Bound workflow appears
        assert "x" in data.get("image", {})
        # max_inputs.image should be 2 (idx 1 + 1)
        assert data["image"]["x"]["max_inputs"]["image"] == 2


class TestWorkflowRescanRoute:
    async def test_rescan_reports_added_and_overview_marks_recent(
        self, client, tmp_path, monkeypatch,
    ):
        from pathlib import Path
        from ComfyTV.runners import workflow_db
        wdir = tmp_path / "workflows"
        kdir = wdir / "image"
        kdir.mkdir(parents=True)
        (kdir / "first.json").write_text(json.dumps({"nodes": []}))
        monkeypatch.setattr(workflow_db.seed, "_WORKFLOWS_DIR", Path(wdir))
        workflow_db.seed_workflows_from_disk(("image",))  # initial population

        (kdir / "second.json").write_text(json.dumps({"nodes": []}))
        resp = await client.post("/comfytv/workflows/rescan")
        assert resp.status == 200
        data = await resp.json()
        assert data["ok"] is True
        assert {"kind": "image", "label": "second"} in data["added"]

        resp2 = await client.get("/comfytv/workflows")
        assert resp2.status == 200
        overview = await resp2.json()
        assert {"kind": "image", "label": "second"} in overview["recent_added"]
        labels = {w["label"] for w in overview["workflows"] if w["kind"] == "image"}
        assert {"first", "second"} <= labels

    async def test_rescan_without_changes_adds_nothing(
        self, client, tmp_path, monkeypatch,
    ):
        from pathlib import Path
        from ComfyTV.runners import workflow_db
        wdir = tmp_path / "workflows"
        (wdir / "image").mkdir(parents=True)
        (wdir / "image" / "a.json").write_text(json.dumps({"nodes": []}))
        monkeypatch.setattr(workflow_db.seed, "_WORKFLOWS_DIR", Path(wdir))
        workflow_db.seed_workflows_from_disk(("image",))

        resp = await client.post("/comfytv/workflows/rescan")
        assert resp.status == 200
        data = await resp.json()
        assert data["added"] == []


class TestWorkflowConfigRoutes:
    async def _seed_one(self, monkeypatch, tmp_path,
                        preset=None, kind="image", name="x"):
        from pathlib import Path
        from ComfyTV.runners import workflow_db
        wdir = tmp_path / "workflows"
        kdir = wdir / kind
        kdir.mkdir(parents=True, exist_ok=True)
        (kdir / f"{name}.json").write_text(json.dumps({"nodes": []}))
        if preset:
            (kdir / f"{name}_preset.json").write_text(json.dumps(preset))
        monkeypatch.setattr(workflow_db.seed, "_WORKFLOWS_DIR", Path(wdir))
        workflow_db.seed_workflows_from_disk((kind,))

    async def test_state_unknown(self, client):
        resp = await client.get("/comfytv/workflows/state",
                                params={"kind": "image", "label": "Nope"})
        assert resp.status == 404

    async def test_state_missing_params(self, client):
        resp = await client.get("/comfytv/workflows/state")
        assert resp.status == 400

    async def test_state_known(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path)
        resp = await client.get("/comfytv/workflows/state",
                                params={"kind": "image", "label": "x"})
        assert resp.status == 200
        data = await resp.json()
        assert data["has_api"] is False

    async def test_file_route(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path)
        resp = await client.get("/comfytv/workflows/file",
                                params={"kind": "image", "label": "x"})
        assert resp.status == 200
        assert "X-Workflow-Mtime" in resp.headers

    async def test_file_route_unknown(self, client):
        resp = await client.get("/comfytv/workflows/file",
                                params={"kind": "image", "label": "Nope"})
        assert resp.status == 404

    async def test_file_route_missing_params(self, client):
        resp = await client.get("/comfytv/workflows/file")
        assert resp.status == 400

    async def test_get_config(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path)
        resp = await client.get("/comfytv/workflows/config",
                                params={"kind": "image", "label": "x"})
        assert resp.status == 200
        data = await resp.json()
        assert data["label"] == "x"
        assert isinstance(data["bindings"], list)

    async def test_get_config_missing(self, client):
        resp = await client.get("/comfytv/workflows/config",
                                params={"kind": "image", "label": "Nope"})
        assert resp.status == 404

    async def test_get_config_missing_params(self, client):
        resp = await client.get("/comfytv/workflows/config")
        assert resp.status == 400

    async def test_export_preset(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path, preset={
            "label": "Fancy Workflow",
            "description": "test desc",
            "inputs": {"3": {"seed": {"from": "option:seed", "cast": "int"}}},
        })
        resp = await client.get("/comfytv/workflows/preset",
                                params={"kind": "image", "label": "Fancy Workflow"})
        assert resp.status == 200
        cd = resp.headers.get("Content-Disposition", "")
        assert 'attachment' in cd
        assert "filename*=UTF-8''x_preset.json" in cd
        body = await resp.json()
        assert body["label"] == "Fancy Workflow"
        assert body["description"] == "test desc"
        assert body["inputs"]["3"]["seed"]["from"] == "option:seed"

    async def test_export_preset_named_after_workflow_file(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path, name="文生图", preset={"label": "Z-Image 文生图"})
        resp = await client.get("/comfytv/workflows/preset",
                                params={"kind": "image", "label": "Z-Image 文生图"})
        assert resp.status == 200
        assert f"filename*=UTF-8''{quote('文生图_preset.json')}" in resp.headers["Content-Disposition"]

    async def test_export_preset_leaves_the_stored_api_json_alone(self, client, tmp_path, monkeypatch):
        from sqlalchemy import select
        from ComfyTV import db
        await self._seed_one(monkeypatch, tmp_path)
        with db.get_session() as s:
            row = s.execute(select(db.Workflow).where(db.Workflow.label == "x")).scalar_one()
            row.api_json = json.dumps({"9": {"class_type": "Other", "inputs": {}}})
            s.commit()
        resp = await client.get("/comfytv/workflows/preset", params={"kind": "image", "label": "x"})
        assert resp.status == 200
        with db.get_session() as s:
            row = s.execute(select(db.Workflow).where(db.Workflow.label == "x")).scalar_one()
            assert row.api_json is not None

    async def test_export_preset_missing_params(self, client):
        resp = await client.get("/comfytv/workflows/preset")
        assert resp.status == 400

    async def test_export_preset_unknown(self, client):
        resp = await client.get("/comfytv/workflows/preset",
                                params={"kind": "image", "label": "Nope"})
        assert resp.status == 404

    async def test_upsert_binding(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path)
        # Fetch the workflow id
        resp = await client.get("/comfytv/workflows/config",
                                params={"kind": "image", "label": "x"})
        wid = (await resp.json())["id"]
        resp = await client.post("/comfytv/workflows/config/binding", json={
            "workflow_id": wid, "node_id": "3", "input_name": "seed",
            "from": "option:seed", "required": True, "cast": "int",
        })
        assert resp.status == 200

    async def test_upsert_binding_bad_payload(self, client):
        resp = await client.post("/comfytv/workflows/config/binding", json={})
        assert resp.status == 400

    async def test_upsert_binding_no_json(self, client):
        resp = await client.post(
            "/comfytv/workflows/config/binding",
            data="not json", headers={"Content-Type": "application/json"},
        )
        assert resp.status == 400

    async def test_upsert_binding_unknown_workflow(self, client):
        resp = await client.post("/comfytv/workflows/config/binding", json={
            "workflow_id": 99999, "node_id": "3", "input_name": "seed",
            "from": "option:seed",
        })
        assert resp.status == 404

    async def test_delete_binding(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path, preset={
            "inputs": {"3": {"seed": {"from": "option:seed"}}},
        })
        resp = await client.get("/comfytv/workflows/config",
                                params={"kind": "image", "label": "x"})
        wid = (await resp.json())["id"]
        resp = await client.delete("/comfytv/workflows/config/binding", json={
            "workflow_id": wid, "node_id": "3", "input_name": "seed",
        })
        data = await resp.json()
        assert data["ok"] is True

    async def test_delete_binding_bad_payload(self, client):
        resp = await client.delete("/comfytv/workflows/config/binding", json={})
        assert resp.status == 400

    async def test_delete_binding_no_json(self, client):
        resp = await client.delete(
            "/comfytv/workflows/config/binding",
            data="x", headers={"Content-Type": "application/json"},
        )
        assert resp.status == 400

    async def test_update_meta(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path)
        resp = await client.get("/comfytv/workflows/config",
                                params={"kind": "image", "label": "x"})
        wid = (await resp.json())["id"]
        resp = await client.post("/comfytv/workflows/config/meta", json={
            "workflow_id": wid,
            "description": "new",
            "sizing": {"base": 1024, "snap": 16},
            "result_type": "ui_save_url", "result_node": "9",
            "prune_when_missing": [],
        })
        assert resp.status == 200

    async def test_update_meta_bad_payload(self, client):
        resp = await client.post("/comfytv/workflows/config/meta", json={})
        assert resp.status == 400

    async def test_update_meta_no_json(self, client):
        resp = await client.post(
            "/comfytv/workflows/config/meta",
            data="x", headers={"Content-Type": "application/json"},
        )
        assert resp.status == 400

    async def test_update_meta_unknown_workflow(self, client):
        resp = await client.post("/comfytv/workflows/config/meta", json={
            "workflow_id": 99999, "description": "x",
        })
        assert resp.status == 404

    async def test_set_api_json(self, client, tmp_path, monkeypatch):
        await self._seed_one(monkeypatch, tmp_path)
        resp = await client.post("/comfytv/workflows/api_json", json={
            "kind": "image", "label": "x",
            "api_json": {"3": {"class_type": "KSampler"}},
            "file_mtime": 12345.6,
        })
        assert resp.status == 200

    async def test_set_api_json_missing_params(self, client):
        resp = await client.post("/comfytv/workflows/api_json", json={
            "api_json": {}, "file_mtime": 1.0,
        })
        assert resp.status == 400

    async def test_set_api_json_bad_apijson_type(self, client):
        resp = await client.post("/comfytv/workflows/api_json", json={
            "kind": "image", "label": "x", "api_json": "not dict",
            "file_mtime": 1.0,
        })
        assert resp.status == 400

    async def test_set_api_json_bad_mtime(self, client):
        resp = await client.post("/comfytv/workflows/api_json", json={
            "kind": "image", "label": "x", "api_json": {}, "file_mtime": "x",
        })
        assert resp.status == 400

    async def test_set_api_json_unknown_workflow(self, client):
        resp = await client.post("/comfytv/workflows/api_json", json={
            "kind": "image", "label": "Nope",
            "api_json": {}, "file_mtime": 1.0,
        })
        assert resp.status == 404

    async def test_set_api_json_no_json_body(self, client):
        resp = await client.post(
            "/comfytv/workflows/api_json",
            data="x", headers={"Content-Type": "application/json"},
        )
        assert resp.status == 400
