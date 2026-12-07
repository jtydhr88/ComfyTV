import re

from aiohttp import web

from ..nodes.stages import STAGE_META, registered_stage_names
from ..nodes.stages.common.caps import caps_payload
from ..runners import RUNNER_REGISTRY, WORKFLOW_KINDS
from ..runners.custom_io import normalize_custom_io
from ._common import routes


NOT_RUNNABLE_VARIANTS = ("loader", "transform")


def stages_payload() -> list[dict]:
    registered = registered_stage_names()
    return [
        {
            "node_id": f"ComfyTV.{cls_name}",
            "kind": meta.get("kind", "image"),
            "variant": meta.get("variant"),
            "workflow_kind": meta.get("workflow_kind"),
            "runnable": meta.get("variant") not in NOT_RUNNABLE_VARIANTS,
        }
        for cls_name, meta in STAGE_META.items()
        if cls_name in registered
    ]


@routes.get("/comfytv/stages")
async def list_stages(_request: web.Request) -> web.Response:
    return web.json_response({"stages": stages_payload()})


@routes.get("/comfytv/caps")
async def list_caps(_request: web.Request) -> web.Response:
    return web.json_response(caps_payload())


_UPSTREAM_PAT = re.compile(
    r'^upstream_(image|video|audio|text|model):(annotated|value|masked)(?:\[(\d+)\])?$'
)
_KINDS = ("image", "video", "audio", "text", "model")


def _compute_input_usage(bindings: list[dict]) -> dict:
    uses     = {k: False for k in _KINDS}
    requires = {k: False for k in _KINDS}
    required_slots: dict[str, set[int]] = {k: set() for k in _KINDS}
    max_inputs: dict[str, int | None] = {k: 0 for k in _KINDS}
    uses_main_prompt = False
    uses_computed = {"width": False, "height": False, "length": False}

    for cell in bindings or []:
        src = str(cell.get("from") or "")
        if src == "main_prompt":
            uses_main_prompt = True
            continue
        if src.startswith("computed:"):
            key = src.split(":", 1)[1]
            if key in uses_computed:
                uses_computed[key] = True
            continue
        m = _UPSTREAM_PAT.match(src)
        if not m:
            continue
        kind = m.group(1)
        idx = int(m.group(3)) if m.group(3) else 0
        uses[kind] = True
        if cell.get("required") is True:
            requires[kind] = True
            required_slots[kind].add(idx)
        cur = max_inputs[kind] or 0
        if idx + 1 > cur:
            max_inputs[kind] = idx + 1

    if uses_main_prompt:
        uses["text"] = True
        max_inputs["text"] = None

    return {
        "uses": uses,
        "requires": requires,
        "required_slots": {k: sorted(v) for k, v in required_slots.items()},
        "max_inputs": max_inputs,
        "uses_computed": uses_computed,
    }


def workflow_info_payload() -> dict:
    from ..runners import workflow_db
    out: dict[str, dict[str, dict]] = {kind: {} for kind in WORKFLOW_KINDS}

    for entry in workflow_db.list_workflow_bindings():
        kind = entry["kind"]
        if kind not in out:
            out[kind] = {}
        usage = _compute_input_usage(entry["bindings"])
        if kind == "custom" and usage["max_inputs"]["text"] == 0:
            cfg = workflow_db.get_workflow_config(kind, entry["label"]) or {}
            custom_io = normalize_custom_io((cfg.get("meta") or {}).get("custom_io"))
            texts = sum(it["kind"] == "text" for it in custom_io["inputs"])
            usage["uses"]["text"] = texts > 0
            usage["max_inputs"]["text"] = texts
        usage["missing_nodes"] = entry["missing_nodes"]
        usage["node_pack"] = entry["node_pack"]
        out[kind][entry["label"]] = usage

    for r in RUNNER_REGISTRY.all():
        for k in r.kinds:
            if k in out and r.label not in out[k]:
                out[k][r.label] = {
                    "uses":           {k_: False for k_ in _KINDS},
                    "requires":       {k_: False for k_ in _KINDS},
                    "required_slots": {k_: []    for k_ in _KINDS},
                    "max_inputs":     {k_: 0     for k_ in _KINDS},
                }

    return out


@routes.get("/comfytv/workflow_info")
async def workflow_info(_request: web.Request) -> web.Response:
    return web.json_response(workflow_info_payload())
