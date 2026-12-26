import json
from pathlib import Path
from typing import Any, Optional

from sqlalchemy import select

from ... import db
from ..custom_io import (
    RESULT_TYPE_FOR_OUTPUT, bindings_for, normalize_custom_io,
)
from .bindings import delete_input_binding, upsert_input_binding
from .config import get_workflow_config
from .exposed import with_file_values
from .importer import import_workflow
from .convert import convert_workflow
from .film_mark import without_film_mark
from .labels import _free_label, _is_gui_format, _safe_stem
from .link import _native_workflows_dir


def set_custom_io(workflow_id: int, raw: Any) -> Optional[dict]:
    db.init()
    with db.get_session() as s:
        row = s.get(db.Workflow, workflow_id)
        if row is None:
            return None
        kind, label = row.kind, row.label
        meta = json.loads(row.meta_json) if row.meta_json else {}
        prev = normalize_custom_io(meta.get("custom_io"))
        new = with_file_values(normalize_custom_io(raw), json.loads(row.api_json) if row.api_json else None)
        keys = {(it["node"], it["input"]): it["key"] for it in prev["inputs"]}
        for it in new["inputs"]:
            it["key"] = keys.get((it["node"], it["input"]), it["key"])
        meta["custom_io"] = new
        row.meta_json = json.dumps(meta)
        if new["outputs"]:
            primary = new["outputs"][0]
            row.result_type = RESULT_TYPE_FOR_OUTPUT[primary["kind"]]
            row.result_node = primary["node"]
        s.commit()

    for it in prev["inputs"]:
        delete_input_binding(workflow_id, it["node"], it["input"])
    for b in bindings_for(new):
        upsert_input_binding(
            workflow_id, b["node_id"], b["input_name"], b["from"],
            default=b.get("default"), required=bool(b.get("required")),
            error_msg=b.get("error_msg"), cast=b.get("cast"),
        )
    return get_workflow_config(kind, label)


_COPY_FIELDS = (
    "api_json", "api_nodes_hash", "description", "result_type", "result_node",
    "sizing_json", "prune_when_missing_json", "meta_json", "order_",
)


def _config_of(s, row) -> tuple[dict, list[tuple]]:
    return {f: getattr(row, f) for f in _COPY_FIELDS}, [
        (b.node_id, b.input_name, b.from_, b.default_value, b.prefix, b.suffix,
         bool(b.required), b.error_msg, b.cast_)
        for b in s.execute(
            select(db.WorkflowInputBinding)
            .where(db.WorkflowInputBinding.workflow_id == row.id)
        ).scalars().all()
    ]


def _give_config(new_id: int, src: dict, bindings: list[tuple]) -> None:
    with db.get_session() as s:
        new = s.get(db.Workflow, new_id)
        for f in _COPY_FIELDS:
            setattr(new, f, src[f])
        s.commit()
    for (node_id, input_name, from_, default, prefix, suffix, required, error_msg, cast) in bindings:
        upsert_input_binding(new_id, node_id, input_name, from_, default=default,
                             prefix=prefix, suffix=suffix, required=required,
                             error_msg=error_msg, cast=cast)


def duplicate_workflow(workflow_id: int, new_label: str) -> Optional[dict]:
    db.init()
    new_label = (new_label or "").strip()
    if not new_label:
        raise ValueError("label required")
    with db.get_session() as s:
        row = s.get(db.Workflow, workflow_id)
        if row is None:
            return None
        kind = row.kind
        clash = s.execute(
            select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == new_label)
        ).scalar_one_or_none()
        if clash is not None:
            raise ValueError(f"a workflow named {new_label!r} already exists for {kind}")
        src, bindings = _config_of(s, row)
        src["meta_json"] = without_film_mark(src["meta_json"])
        src_path, src_mtime = row.file_path, row.file_mtime
        native = row.link_type == db.LINK_TYPE_NATIVE

    if native:
        with db.get_session() as s:
            new = db.Workflow(kind=kind, label=new_label, file_path=src_path,
                              file_mtime=src_mtime, link_type=db.LINK_TYPE_NATIVE)
            s.add(new)
            s.commit()
            new_id, label = new.id, new.label
    else:
        content = Path(src_path).read_text(encoding="utf-8")
        base = _safe_stem(new_label) or _safe_stem(Path(src_path).stem) or "workflow"
        stem, n = base, 1
        while (Path(src_path).parent / f"{stem}.json").exists():
            n += 1
            stem = f"{base}-{n}"
        res = import_workflow(kind, f"{stem}.json", content)
        with db.get_session() as s:
            new = s.execute(
                select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == res["label"])
            ).scalar_one()
            new.label = _free_label(s, kind, new_label, new.id)
            s.commit()
            new_id, label = new.id, new.label

    _give_config(new_id, src, bindings)
    return get_workflow_config(kind, label)


EXPANDED_FOLDER = "ComfyTV"


def _with_page_ids(src: dict, bindings: list[tuple]) -> tuple[dict, list[tuple]]:
    meta = json.loads(src["meta_json"] or "{}")
    if not meta.pop("api_only", False):
        return src, bindings
    custom_io = meta.get("custom_io") or {}
    for it in [*(custom_io.get("inputs") or []), *(custom_io.get("outputs") or [])]:
        it["node"] = it["node"].replace(":", "_")
    return ({**src, "meta_json": json.dumps(meta, ensure_ascii=False),
             "result_node": (src["result_node"] or "").replace(":", "_") or None},
            [(b[0].replace(":", "_"), *b[1:]) for b in bindings])


def expand_workflow(workflow_id: int, graph: dict) -> Optional[dict]:
    db.init()
    content = json.dumps(graph, ensure_ascii=False)
    if not _is_gui_format(content):
        raise ValueError("graph must be a workflow as the ComfyUI page saves it")
    root = _native_workflows_dir()
    if root is None:
        raise ValueError("ComfyUI's workflow library is not available")
    with db.get_session() as s:
        row = s.get(db.Workflow, workflow_id)
        if row is None:
            return None
        kind, wanted = row.kind, row.label
        src, bindings = _with_page_ids(*_config_of(s, row))
    folder = root / EXPANDED_FOLDER
    folder.mkdir(parents=True, exist_ok=True)
    base = _safe_stem(wanted) or "workflow"
    path, n = folder / f"{base}.json", 1
    while path.exists():
        n += 1
        path = folder / f"{base}-{n}.json"
    path.write_text(content, encoding="utf-8")
    with db.get_session() as s:
        new = db.Workflow(kind=kind, label=_free_label(s, kind, wanted), file_path=str(path.resolve()),
                          file_mtime=path.stat().st_mtime, link_type=db.LINK_TYPE_NATIVE)
        s.add(new)
        s.commit()
        new_id, label = new.id, new.label
    _give_config(new_id, src, bindings)
    convert_workflow(kind, label)
    return {**get_workflow_config(kind, label), "library_path": path.relative_to(root).as_posix()}
