import asyncio
import json
from pathlib import Path
from urllib.parse import quote

from aiohttp import web

from ..runners import (
    workflow_db, refresh_registry, seed_workflows, last_scan_added, WORKFLOW_KINDS,
)
from ..runners.vendor.workflow_to_api import WorkflowConversionError
from ._common import routes, broadcast_workflow_event


@routes.get("/comfytv/workflows")
async def workflow_list_overview(request: web.Request) -> web.Response:
    kind = request.query.get("kind") or None
    if kind and kind not in WORKFLOW_KINDS:
        return web.json_response({"error": f"unknown workflow kind {kind!r}"}, status=400)
    items = workflow_db.list_workflows_overview(kind)
    return web.json_response({
        "kinds": list(WORKFLOW_KINDS),
        "workflows": items,
        "recent_added": last_scan_added(),
    })


@routes.post("/comfytv/workflows/rescan")
async def workflow_rescan(_request: web.Request) -> web.Response:
    result = seed_workflows()
    if result.get("added"):
        broadcast_workflow_event("rescan", {"added": result["added"]})
    return web.json_response({"ok": True, **result})


@routes.get("/comfytv/workflows/favorites")
async def workflow_favorites(request: web.Request) -> web.Response:
    return web.json_response({"favorites": workflow_db.get_favorite_labels()})


@routes.get("/comfytv/workflows/state")
async def workflow_state(request: web.Request) -> web.Response:
    kind  = request.query.get("kind") or ""
    label = request.query.get("label") or ""
    if not kind or not label:
        return web.json_response({"error": "kind and label required"}, status=400)
    state = workflow_db.get_workflow_state(kind, label)
    if state is None:
        return web.json_response({"error": "workflow not found"}, status=404)
    return web.json_response(state)


@routes.get("/comfytv/workflows/file")
async def workflow_file(request: web.Request) -> web.Response:
    kind  = request.query.get("kind") or ""
    label = request.query.get("label") or ""
    if not kind or not label:
        return web.json_response({"error": "kind and label required"}, status=400)
    pair = workflow_db.read_workflow_file(kind, label)
    if pair is None:
        return web.json_response(
            {"error": "workflow file not found on disk"}, status=404,
        )
    content, mtime = pair
    return web.Response(
        text=content,
        content_type="application/json",
        headers={"X-Workflow-Mtime": str(mtime)},
    )


@routes.get("/comfytv/workflows/config")
async def workflow_get_config(request: web.Request) -> web.Response:
    kind  = request.query.get("kind")  or ""
    label = request.query.get("label") or ""
    if not kind or not label:
        return web.json_response({"error": "kind and label required"}, status=400)
    cfg = workflow_db.get_workflow_config(kind, label)
    if cfg is None and (now := workflow_db.renamed_to(kind, label)):
        cfg = workflow_db.get_workflow_config(kind, now)
    if cfg is None:
        return web.json_response({"error": "workflow not found"}, status=404)
    return web.json_response(cfg)


@routes.get("/comfytv/workflows/preset")
async def workflow_export_preset(request: web.Request) -> web.Response:
    kind  = request.query.get("kind")  or ""
    label = request.query.get("label") or ""
    if not kind or not label:
        return web.json_response({"error": "kind and label required"}, status=400)
    built = workflow_db.build_preset(kind, label)
    if built is None:
        return web.json_response({"error": "workflow not found"}, status=404)
    preset, file_path = built
    filename = f"{Path(file_path).stem}_preset.json"
    body = json.dumps(preset, indent=2, ensure_ascii=False)
    return web.Response(
        text=body,
        content_type="application/json",
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}",
        },
    )


@routes.post("/comfytv/workflows/{wid}/reset_to_preset")
async def workflow_reset_to_preset(request: web.Request) -> web.Response:
    try:
        wid = int(request.match_info["wid"])
    except (KeyError, ValueError):
        return web.json_response({"error": "invalid workflow id"}, status=400)
    result = workflow_db.reset_workflow_to_preset(wid)
    if result is None:
        return web.json_response(
            {"error": "workflow not found, file missing, or no shipped preset"},
            status=404,
        )

    refresh_registry()
    return web.json_response(result)


@routes.post("/comfytv/workflows/import")
async def workflow_import(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)

    kind     = str(body.get("kind") or "")
    filename = str(body.get("filename") or "")
    content  = body.get("content")
    if isinstance(content, (dict, list)):
        content = json.dumps(content)
    elif content is not None:
        content = str(content)

    if kind not in WORKFLOW_KINDS:
        return web.json_response({"error": f"unknown workflow kind {kind!r}"}, status=400)
    if not content:
        return web.json_response({"error": "content required"}, status=400)

    try:
        result = workflow_db.import_workflow(kind, filename, content)
    except ValueError as e:
        return web.json_response({"error": str(e)}, status=400)
    except OSError as e:
        return web.json_response({"error": f"could not write workflow file: {e}"}, status=500)

    refresh_registry()
    broadcast_workflow_event("import", {"kind": kind, "label": result.get("label")})
    return web.json_response({"ok": True, **result})


@routes.get("/comfytv/workflows/native")
async def workflow_list_native(request: web.Request) -> web.Response:
    kind = request.query.get("kind") or None
    try:
        items = workflow_db.list_native_workflows(kind)
    except Exception as e:  # pragma: no cover
        return web.json_response({"error": str(e)}, status=500)
    return web.json_response({"workflows": items})


@routes.post("/comfytv/workflows/link")
async def workflow_link(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)

    kind  = str(body.get("kind") or "")
    path  = str(body.get("path") or "")
    label = body.get("label")
    if kind not in WORKFLOW_KINDS:
        return web.json_response({"error": f"unknown workflow kind {kind!r}"}, status=400)
    if not path:
        return web.json_response({"error": "path required"}, status=400)

    try:
        result = workflow_db.link_workflow(kind, path, label)
    except ValueError as e:
        return web.json_response({"error": str(e)}, status=400)

    refresh_registry()
    broadcast_workflow_event("import", {"kind": kind, "label": result.get("label")})
    return web.json_response({"ok": True, **result})


@routes.post("/comfytv/workflows/{wid}/set_default")
async def workflow_set_default(request: web.Request) -> web.Response:
    try:
        wid = int(request.match_info["wid"])
    except (KeyError, ValueError):
        return web.json_response({"error": "invalid workflow id"}, status=400)
    try:
        body = await request.json()
    except Exception:
        body = {}
    result = workflow_db.set_default_workflow(wid, bool(body.get("default", True)))
    if result is None:
        return web.json_response({"error": "workflow not found"}, status=404)
    broadcast_workflow_event("default", {
        "kind": result["kind"], "label": result["label"],
        "default": bool(result.get("is_default"))})
    return web.json_response(result)


@routes.post("/comfytv/workflows/{wid}/set_favorite")
async def workflow_set_favorite(request: web.Request) -> web.Response:
    try:
        wid = int(request.match_info["wid"])
    except (KeyError, ValueError):
        return web.json_response({"error": "invalid workflow id"}, status=400)
    try:
        body = await request.json()
    except Exception:
        body = {}
    result = workflow_db.set_favorite_workflow(wid, bool(body.get("favorite", True)))
    if result is None:
        return web.json_response({"error": "workflow not found"}, status=404)
    broadcast_workflow_event("favorite", {"kind": result["kind"], "label": result["label"]})
    return web.json_response(result)


@routes.post("/comfytv/workflows/{wid}/set_hidden")
async def workflow_set_hidden(request: web.Request) -> web.Response:
    try:
        wid = int(request.match_info["wid"])
    except (KeyError, ValueError):
        return web.json_response({"error": "invalid workflow id"}, status=400)
    try:
        body = await request.json()
    except Exception:
        body = {}
    result = workflow_db.set_hidden_workflow(wid, bool(body.get("hidden", True)))
    if result is None:
        return web.json_response({"error": "workflow not found"}, status=404)

    refresh_registry()
    broadcast_workflow_event("hidden", {
        "kind": result["kind"], "label": result["label"],
        "hidden": bool(result.get("is_hidden"))})
    return web.json_response(result)


@routes.post("/comfytv/workflows/{wid}/unlink")
async def workflow_unlink(request: web.Request) -> web.Response:
    try:
        wid = int(request.match_info["wid"])
    except (KeyError, ValueError):
        return web.json_response({"error": "invalid workflow id"}, status=400)
    try:
        result = workflow_db.unlink_workflow(wid)
    except ValueError as e:
        return web.json_response({"error": str(e)}, status=400)
    if result is None:
        return web.json_response({"error": "workflow not found"}, status=404)

    refresh_registry()
    broadcast_workflow_event("unlink", {
        "kind": result.get("kind"), "label": result.get("label")})
    return web.json_response(result)


@routes.post("/comfytv/workflows/config/binding")
async def workflow_upsert_binding(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)
    try:
        ok = workflow_db.upsert_input_binding(
            workflow_id=int(body["workflow_id"]),
            node_id=str(body["node_id"]),
            input_name=str(body["input_name"]),
            from_=str(body.get("from") or ""),
            default=body.get("default"),
            prefix=body.get("prefix"),
            suffix=body.get("suffix"),
            required=bool(body.get("required") or False),
            error_msg=body.get("error_msg"),
            cast=body.get("cast"),
        )
    except (KeyError, ValueError, TypeError) as e:
        return web.json_response({"error": f"bad payload: {e}"}, status=400)
    if not ok:
        return web.json_response({"error": "workflow not found"}, status=404)
    return web.json_response({"ok": True})


@routes.delete("/comfytv/workflows/config/binding")
async def workflow_delete_binding(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)
    try:
        ok = workflow_db.delete_input_binding(
            workflow_id=int(body["workflow_id"]),
            node_id=str(body["node_id"]),
            input_name=str(body["input_name"]),
        )
    except (KeyError, ValueError, TypeError) as e:
        return web.json_response({"error": f"bad payload: {e}"}, status=400)
    return web.json_response({"ok": ok})


@routes.post("/comfytv/workflows/config/meta")
async def workflow_update_meta(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)
    try:
        wid = int(body["workflow_id"])
    except (KeyError, ValueError, TypeError) as e:
        return web.json_response({"error": f"bad payload: {e}"}, status=400)

    kwargs: dict = {}
    if "description" in body:        kwargs["description"]        = body["description"]
    if "result_type" in body:        kwargs["result_type"]        = body["result_type"]
    if "result_node" in body:        kwargs["result_node"]        = body["result_node"]
    if "sizing" in body:             kwargs["sizing"]             = body["sizing"]
    if "prune_when_missing" in body: kwargs["prune_when_missing"] = body["prune_when_missing"]
    if "meta" in body:               kwargs["meta"]               = body["meta"]

    ok = workflow_db.update_workflow_meta(wid, **kwargs)
    if not ok:
        return web.json_response({"error": "workflow not found"}, status=404)
    return web.json_response({"ok": True})


@routes.post("/comfytv/workflows/config/custom_io")
async def workflow_set_custom_io(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)
    try:
        wid = int(body["workflow_id"])
    except (KeyError, ValueError, TypeError) as e:
        return web.json_response({"error": f"bad payload: {e}"}, status=400)
    cfg = workflow_db.set_custom_io(
        wid, {"inputs": body.get("inputs") or [], "outputs": body.get("outputs") or []},
    )
    if cfg is None:
        return web.json_response({"error": "workflow not found"}, status=404)
    return web.json_response({"ok": True, "config": cfg})


@routes.post("/comfytv/workflows/{wid}/duplicate")
async def workflow_duplicate(request: web.Request) -> web.Response:
    try:
        wid = int(request.match_info["wid"])
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)
    try:
        cfg = workflow_db.duplicate_workflow(wid, str(body.get("label") or ""))
    except ValueError as e:
        return web.json_response({"error": str(e)}, status=400)
    if cfg is None:
        return web.json_response({"error": "workflow not found"}, status=404)
    refresh_registry()
    broadcast_workflow_event("import", {"kind": cfg["kind"], "label": cfg["label"]})
    return web.json_response({"ok": True, "config": cfg})


@routes.post("/comfytv/workflows/{wid}/expand")
async def workflow_expand(request: web.Request) -> web.Response:
    try:
        wid = int(request.match_info["wid"])
        graph = (await request.json())["graph"]
    except Exception:
        return web.json_response({"error": "workflow id and graph required"}, status=400)
    try:
        cfg = await asyncio.to_thread(workflow_db.expand_workflow, wid, graph)
    except (ValueError, WorkflowConversionError) as e:
        return web.json_response({"error": str(e)}, status=400)
    if cfg is None:
        return web.json_response({"error": "workflow not found"}, status=404)
    refresh_registry()
    broadcast_workflow_event("import", {"kind": cfg["kind"], "label": cfg["label"]})
    return web.json_response({"ok": True, "config": cfg})


@routes.post("/comfytv/workflows/convert")
async def workflow_convert(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)

    kind = str(body.get("kind") or "")
    label = str(body.get("label") or "")
    if not kind or not label:
        return web.json_response({"error": "kind and label required"}, status=400)

    loop = asyncio.get_running_loop()
    try:
        result = await loop.run_in_executor(
            None, workflow_db.convert_workflow, kind, label
        )
    except FileNotFoundError as e:
        return web.json_response({"error": str(e)}, status=404)
    except WorkflowConversionError as e:
        return web.json_response({"error": str(e)}, status=422)
    return web.json_response({"ok": True, **result})


@routes.post("/comfytv/workflows/api_json")
async def workflow_set_api_json(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)

    kind  = str(body.get("kind") or "")
    label = str(body.get("label") or "")
    api_json = body.get("api_json")
    file_mtime = body.get("file_mtime")

    if not kind or not label:
        return web.json_response({"error": "kind and label required"}, status=400)
    if not isinstance(api_json, dict):
        return web.json_response({"error": "api_json must be an object"}, status=400)
    try:
        file_mtime = float(file_mtime)
    except (TypeError, ValueError):
        return web.json_response({"error": "file_mtime must be a number"}, status=400)

    ok = workflow_db.set_api_json(kind, label, api_json, file_mtime)
    if not ok:
        return web.json_response({"error": "workflow not found"}, status=404)
    return web.json_response({"ok": True})


@routes.post("/comfytv/workflows/api_sidecar")
async def workflow_save_api_sidecar(request: web.Request) -> web.Response:
    try:
        body = await request.json()
    except Exception:
        return web.json_response({"error": "json body required"}, status=400)

    kind    = str(body.get("kind") or "")
    label   = str(body.get("label") or "")
    content = body.get("content")
    if isinstance(content, (dict, list)):
        content = json.dumps(content)
    elif content is not None:
        content = str(content)

    if not kind or not label:
        return web.json_response({"error": "kind and label required"}, status=400)
    if not content:
        return web.json_response({"error": "content required"}, status=400)

    try:
        result = workflow_db.save_api_sidecar(kind, label, content)
    except ValueError as e:
        return web.json_response({"error": str(e)}, status=400)
    except OSError as e:
        return web.json_response({"error": f"could not write sidecar: {e}"}, status=500)
    return web.json_response(result)
