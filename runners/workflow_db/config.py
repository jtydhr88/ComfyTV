import json
import logging
import os
from typing import Any, Optional

from sqlalchemy import select

from ... import db
from .._workflow_mutate import _auto_detect_result
from .._workflow_resolve import OUTPUT_BINDING_PREFIX
from .bindings import drop_stale_api
from .film_mark import without_film_mark


_log = logging.getLogger(__name__)

HIDDEN_GROUP_MARKER = "@ComfyTVHidden@"


def _bindings_to_inputs_dict(rows: list[db.WorkflowInputBinding]) -> dict:
    out: dict[str, dict[str, dict]] = {}
    for r in rows:
        spec: dict[str, Any] = {"from": r.from_}
        if r.default_value is not None:
            spec["default"] = r.default_value
        if r.prefix:    spec["prefix"]   = r.prefix
        if r.suffix:    spec["suffix"]   = r.suffix
        if r.required:  spec["required"] = True
        if r.error_msg: spec["error"]    = r.error_msg
        if r.cast_:     spec["cast"]     = r.cast_
        out.setdefault(r.node_id, {})[r.input_name] = spec
    return out


def build_preset(kind: str, label: str) -> Optional[tuple[dict, str]]:
    db.init()
    with db.get_session() as s:
        row = s.execute(
            select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == label)
        ).scalar_one_or_none()
        if row is None:
            return None
        bindings = s.execute(
            select(db.WorkflowInputBinding)
            .where(db.WorkflowInputBinding.workflow_id == row.id)
            .order_by(db.WorkflowInputBinding.node_id, db.WorkflowInputBinding.input_name)
        ).scalars().all()

        out: dict[str, Any] = {
            "_comment": (
                f"Exported preset for the '{label}' workflow (kind={kind}). "
                f"Drop this next to the workflow JSON as "
                f"`<name>_preset.json` so other users' first-seed picks up "
                f"these defaults. See docs/custom-workflows.md."
            ),
            "label": row.label,
        }
        if row.order_ is not None and row.order_ != 100:
            out["order"] = row.order_
        if row.description:
            out["description"] = row.description
        if row.result_node:
            out["result"] = {"type": row.result_type, "node": row.result_node}
        if row.sizing_json:
            try:
                sizing = json.loads(row.sizing_json)
                if sizing: out["sizing"] = sizing
            except json.JSONDecodeError:
                pass
        if row.prune_when_missing_json:
            try:
                prune = json.loads(row.prune_when_missing_json)
                if prune: out["prune_when_missing"] = prune
            except json.JSONDecodeError:
                pass
        if row.meta_json:
            try:
                meta = json.loads(without_film_mark(row.meta_json))
                if meta: out["meta"] = meta
            except json.JSONDecodeError:
                pass
        if bindings:
            out["inputs"] = _bindings_to_inputs_dict(list(bindings))
        return out, row.file_path


def get_workflow_for_invoke(kind: str, label: str) -> Optional[dict]:
    db.init()
    with db.get_session() as s:
        row = s.execute(
            select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == label)
        ).scalar_one_or_none()
        if row is None:
            return None
        drop_stale_api(s, row)
        api_obj: Optional[dict] = None
        if row.api_json:
            try:
                api_obj = json.loads(row.api_json)
            except json.JSONDecodeError:
                api_obj = None
        if api_obj is None:
            from .convert import convert_row
            try:
                api_obj = convert_row(s, row)["api_json"]
            except Exception as e:
                raise RuntimeError(
                    f"Workflow {kind!r}/{label!r} could not be converted to "
                    f"API format: {e}"
                )
        bindings = s.execute(
            select(db.WorkflowInputBinding)
            .where(db.WorkflowInputBinding.workflow_id == row.id)
        ).scalars().all()

        return {
            "api_json": api_obj,
            "result": {"type": row.result_type, "node": row.result_node}
                      if row.result_node else {},
            "inputs": _bindings_to_inputs_dict(bindings),
            "sizing": json.loads(row.sizing_json) if row.sizing_json else {},
            "prune_when_missing":
                json.loads(row.prune_when_missing_json)
                if row.prune_when_missing_json else [],
            "meta": json.loads(row.meta_json) if row.meta_json else {},
        }


def _node_widget_meta(class_type: str) -> dict:
    import nodes
    cls = (
        getattr(nodes, "NODE_CLASS_MAPPINGS", {}).get(class_type)
        if hasattr(nodes, "NODE_CLASS_MAPPINGS") else None
    )
    if cls is None:
        return []
    try:
        input_types = cls.INPUT_TYPES() if hasattr(cls, "INPUT_TYPES") else {}
    except Exception as e:
        _log.warning("[ComfyTV/workflow_db] INPUT_TYPES() raised for %s: %s",
                     class_type, e)
        return []

    out: list[dict] = []

    _WIDGET_TYPES = {"INT", "FLOAT", "STRING", "BOOLEAN"}
    for section in ("required", "optional"):
        for name, spec in (input_types.get(section) or {}).items():
            if not spec:
                continue
            if isinstance(spec, (list, tuple)):
                t = spec[0] if spec else None
                opts = spec[1] if len(spec) > 1 and isinstance(spec[1], dict) else {}
                if isinstance(t, (list, tuple)):
                    out.append({
                        "name": name, "type": "COMBO",
                        "options": {"values": list(t), **(opts or {})},
                    })
                elif isinstance(t, str) and t.upper() == "COMBO":
                    values = opts.get("options")
                    if values is None:
                        values = opts.get("values")
                    out.append({
                        "name": name, "type": "COMBO",
                        "options": {**(opts or {}), "values": list(values or [])},
                    })
                elif isinstance(t, str) and t.upper() in _WIDGET_TYPES:
                    out.append({"name": name, "type": t.upper(), "options": opts})
            elif isinstance(spec, str) and spec.upper() in _WIDGET_TYPES:
                out.append({"name": name, "type": spec.upper(), "options": {}})
    return out


def _exposed_widgets(workflow_id: int, file_path: str,
                    bindings: list[db.WorkflowInputBinding],
                    api_json: Optional[dict]) -> list[dict]:

    if api_json is None or not isinstance(api_json, dict):
        return []

    if not file_path or not os.path.exists(file_path):
        return []
    try:
        with open(file_path, encoding="utf-8") as f:
            doc = json.load(f)
    except (OSError, json.JSONDecodeError):
        return []
    if not isinstance(doc, dict) or not isinstance(doc.get("nodes"), list):
        return []

    bindings_by_key: dict[tuple[str, str], db.WorkflowInputBinding] = {}
    for b in bindings:
        bindings_by_key[(str(b.node_id), str(b.input_name))] = b

    groups = []
    for g in doc.get("groups") or []:
        if isinstance(g, dict) and isinstance(g.get("bounding"), list):
            groups.append({"title": g.get("title"), "bounding": g["bounding"]})

    def groups_for_pos(pos):
        if not pos or len(pos) < 2:
            return None, False
        x, y = pos[0], pos[1]
        titles = []
        for g in groups:
            b = g["bounding"]
            if len(b) != 4:
                continue
            gx, gy, gw, gh = b
            if gx <= x <= gx + gw and gy <= y <= gy + gh:
                titles.append(g["title"])
        if not titles:
            return None, False
        if any(isinstance(t, str) and HIDDEN_GROUP_MARKER in t for t in titles):
            return None, True
        return titles[0], False

    subgraph_defs: dict[str, dict] = {}
    for sub in (doc.get("definitions") or {}).get("subgraphs") or []:
        sid = sub.get("id")
        if sid:
            subgraph_defs[str(sid)] = sub

    def iter_nodes_with_ids():
        deferred_subgraphs: list[tuple[str, dict, str, bool]] = []
        for top in doc["nodes"]:
            if not isinstance(top, dict):
                continue
            top_id = str(top.get("id")) if top.get("id") is not None else ""
            top_type = top.get("type") or ""
            group_title, hidden = groups_for_pos(top.get("pos"))
            if top_type in subgraph_defs:
                sdef = subgraph_defs[top_type]
                sg_title = (
                    sdef.get("name")
                    or top.get("title")
                    or f"Subgraph #{top_id}"
                )
                deferred_subgraphs.append((top_id, sdef, sg_title, hidden))
                continue
            yield top_id, top, group_title, hidden

        for top_id, sdef, sg_title, hidden in deferred_subgraphs:
            for inner in (sdef.get("nodes") or []):
                if not isinstance(inner, dict):
                    continue
                inner_id = str(inner.get("id")) if inner.get("id") is not None else ""
                composite = f"{top_id}:{inner_id}"
                yield composite, inner, sg_title, hidden

    referenced_outputs = {
        (str(v[0]), v[1])
        for api_node in api_json.values() if isinstance(api_node, dict)
        for v in (api_node.get("inputs") or {}).values()
        if isinstance(v, list) and len(v) == 2
    }

    out: list[dict] = []
    for node_id, n, group_title, hidden in iter_nodes_with_ids():
        class_type = n.get("type") or ""
        if class_type in ("Note", "MarkdownNote", "Reroute", "PrimitiveNode"):
            continue

        api_node = api_json.get(node_id)
        if not isinstance(api_node, dict):
            continue
        api_inputs = api_node.get("inputs") or {}

        title = n.get("title") or class_type

        def row(name: str, type_: str, props: dict, current: Any) -> dict:
            binding = bindings_by_key.get((node_id, name))
            return {
                "node_id":      node_id,
                "node_title":   title,
                "node_type":    class_type,
                "group_title":  group_title,
                "widget_name":  name,
                "widget_type":  type_,
                "widget_props": props,
                "current_value": current,
                "stage_binding": binding.from_ if binding else None,
                "override_value": binding.default_value if binding else None,
                "cast":           binding.cast_ if binding else None,
                "required":       bool(binding.required) if binding else False,
            }

        for wm in _node_widget_meta(class_type):
            wname = wm["name"]
            if wname not in api_inputs:
                continue
            current = api_inputs[wname]
            if isinstance(current, list) and len(current) == 2:
                continue
            if hidden and (node_id, wname) not in bindings_by_key:
                continue
            out.append(row(wname, wm["type"], wm.get("options") or {}, current))

        for slot, otype, oname in node_primitive_outputs(class_type):
            oinput = f"{OUTPUT_BINDING_PREFIX}{slot}"
            if hidden and (node_id, oinput) not in bindings_by_key:
                continue
            if (node_id, slot) in referenced_outputs:
                out.append(row(oinput, "OUTPUT",
                               {"output_type": otype, "output_name": oname}, None))
    return out


def node_primitive_outputs(class_type: str) -> list[tuple[int, str, str]]:
    import nodes
    cls = nodes.NODE_CLASS_MAPPINGS.get(class_type)
    if cls is None:
        return []
    types = getattr(cls, "RETURN_TYPES", ()) or ()
    names = getattr(cls, "RETURN_NAMES", None) or types
    out = []
    for slot, t in enumerate(types):
        t = t.value if hasattr(t, "value") else t
        if isinstance(t, str) and t in ("INT", "FLOAT", "STRING", "BOOLEAN"):
            out.append((slot, t, str(names[slot]) if slot < len(names) else t))
    return out


def _node_output_meta(class_type: str) -> tuple[Optional[bool], Optional[str]]:
    import nodes
    cls = (
        getattr(nodes, "NODE_CLASS_MAPPINGS", {}).get(class_type)
        if hasattr(nodes, "NODE_CLASS_MAPPINGS") else None
    )
    if cls is None:
        return None, None
    is_output = bool(getattr(cls, "OUTPUT_NODE", False))
    rt = getattr(cls, "RETURN_TYPES", ()) or ()
    out0: Optional[str] = None
    if isinstance(rt, (list, tuple)) and rt:
        first = rt[0]
        val = first.value if hasattr(first, "value") else first
        if isinstance(val, str):
            out0 = val
    return is_output, out0


def _node_input_type(node: dict) -> Optional[str]:
    for inp in node.get("inputs") or []:
        if isinstance(inp, dict) and inp.get("link") is not None and isinstance(inp.get("type"), str):
            return inp["type"]
    return None


def _extract_gui_view(file_path: str) -> dict:
    if not file_path or not os.path.exists(file_path):
        return {}
    try:
        with open(file_path, encoding="utf-8") as f:
            doc = json.load(f)
    except (OSError, json.JSONDecodeError):
        return {}
    if not isinstance(doc, dict) or not isinstance(doc.get("nodes"), list):
        return {}

    subgraph_names = {
        str(sg.get("id")): sg.get("name")
        for sg in (doc.get("definitions") or {}).get("subgraphs") or []
        if isinstance(sg, dict)
    }
    gui_nodes  = []
    gui_notes  = []
    for n in doc["nodes"]:
        if not isinstance(n, dict):
            continue
        nid  = n.get("id")
        ntype = n.get("type") or ""
        if ntype in ("Note", "MarkdownNote"):
            wv = n.get("widgets_values") or []
            text = wv[0] if wv and isinstance(wv[0], str) else ""
            gui_notes.append({
                "type": ntype,
                "pos":  n.get("pos"),
                "text": text,
            })
            continue
        title = n.get("title")
        if ntype in subgraph_names:
            is_output, out_type = False, None
            title = title or subgraph_names[ntype]
        else:
            is_output, out_type = _node_output_meta(ntype)
        gui_nodes.append({
            "id":        str(nid) if nid is not None else "",
            "type":      ntype,
            "title":     title,
            "pos":       n.get("pos"),
            "color":     n.get("color"),
            "bgcolor":   n.get("bgcolor"),
            "mode":      n.get("mode", 0),
            "is_output": is_output,
            "out_type":  out_type,
            "in_type":   _node_input_type(n),
        })

    gui_groups = []
    for g in doc.get("groups") or []:
        if not isinstance(g, dict):
            continue
        gui_groups.append({
            "title":     g.get("title"),
            "bounding":  g.get("bounding"),
            "color":     g.get("color"),
            "font_size": g.get("font_size"),
        })

    return {
        "gui_nodes":  gui_nodes,
        "gui_groups": gui_groups,
        "gui_notes":  gui_notes,
    }


def get_workflow_config(kind: str, label: str) -> Optional[dict]:
    db.init()
    with db.get_session() as s:
        row = s.execute(
            select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == label)
        ).scalar_one_or_none()
        if row is None:
            return None
        bindings = s.execute(
            select(db.WorkflowInputBinding)
            .where(db.WorkflowInputBinding.workflow_id == row.id)
            .order_by(db.WorkflowInputBinding.node_id, db.WorkflowInputBinding.input_name)
        ).scalars().all()

        api_obj = None
        if row.api_json:
            try:
                api_obj = json.loads(row.api_json)
            except json.JSONDecodeError:
                api_obj = None
        gui_view = _extract_gui_view(row.file_path)

        exposed = _exposed_widgets(row.id, row.file_path, list(bindings), api_obj)
        auto_result = None
        if api_obj:
            try:
                auto_result = _auto_detect_result(api_obj, row.kind)
            except RuntimeError:
                pass
        return {
            "id":          row.id,
            "kind":        row.kind,
            "label":       row.label,
            "file_path":   row.file_path,
            "file_mtime":  row.file_mtime,
            "link_type":   getattr(row, "link_type", db.LINK_TYPE_MANAGED) or db.LINK_TYPE_MANAGED,
            "file_exists": os.path.exists(row.file_path),
            "has_api":     bool(row.api_json),
            "api_json":    api_obj,
            "exposed_widgets": exposed,
            "gui_nodes":   gui_view.get("gui_nodes",  []),
            "gui_groups":  gui_view.get("gui_groups", []),
            "gui_notes":   gui_view.get("gui_notes",  []),
            "order":       row.order_,
            "description": row.description,
            "result_type": row.result_type,
            "result_node": row.result_node,
            "auto_result": auto_result,
            "sizing":      json.loads(row.sizing_json) if row.sizing_json else {},
            "prune_when_missing":
                json.loads(row.prune_when_missing_json)
                if row.prune_when_missing_json else [],
            "meta":        json.loads(row.meta_json) if row.meta_json else {},
            "bindings": [
                {
                    "node_id":    b.node_id,
                    "input_name": b.input_name,
                    "from":       b.from_,
                    "default":    b.default_value,
                    "prefix":     b.prefix,
                    "suffix":     b.suffix,
                    "required":   bool(b.required),
                    "error_msg":  b.error_msg,
                    "cast":       b.cast_,
                }
                for b in bindings
            ],
        }
