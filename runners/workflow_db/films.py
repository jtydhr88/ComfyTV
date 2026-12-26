import json
from pathlib import Path

from sqlalchemy import select

from ... import db
from ..custom_io import normalize_custom_io
from .convert import installed_nodes_hash
from .custom_io import set_custom_io
from .importer import create_workflow
from .labels import _free_label

KIND = "custom"


def _found(s) -> list[tuple[db.Workflow, dict]]:
    rows = s.execute(select(db.Workflow).where(db.Workflow.kind == KIND)
                     .order_by(db.Workflow.id.desc())).scalars().all()
    return [(row, json.loads(row.meta_json or "{}")) for row in rows]


def film_workflows(film: str) -> list[dict]:
    db.init()
    with db.get_session() as s:
        found = _found(s)
        taken = {row.label for row, _ in found}
        return [{"id": row.id, "label": row.label, "file_path": row.file_path,
                 "expanded": row.link_type == db.LINK_TYPE_NATIVE,
                 "custom_io": normalize_custom_io(meta.get("custom_io")),
                 "delivered": meta.get("film_values") or {},
                 "was": [label for label in meta.get("film_labels") or [] if label not in taken]}
                for row, meta in found if meta.get("film") == film]


def renamed_to(kind: str, label: str) -> str | None:
    if kind != KIND:
        return None
    db.init()
    with db.get_session() as s:
        return next((row.label for row, meta in _found(s) if label in (meta.get("film_labels") or [])), None)


def _write(row_id: int | None, label: str, graph: dict, api_json: dict, about: dict) -> int:
    if row_id is None:
        label = create_workflow(KIND, label, graph=json.dumps(graph, ensure_ascii=False), api_json=api_json)["label"]
    with db.get_session() as s:
        row = s.get(db.Workflow, row_id) if row_id else s.execute(
            select(db.Workflow).where(db.Workflow.kind == KIND, db.Workflow.label == label)).scalar_one()
        if row_id is not None:
            path = Path(row.file_path)
            path.write_text(json.dumps(graph, ensure_ascii=False), encoding="utf-8")
            row.file_mtime = path.stat().st_mtime
            row.api_json = json.dumps(api_json)
            row.api_nodes_hash = installed_nodes_hash()
        meta = json.loads(row.meta_json or "{}")
        if (now := _free_label(s, KIND, label.strip() or row.label, row.id)) != row.label:
            meta["film_labels"] = [was for was in dict.fromkeys([*(meta.get("film_labels") or []), row.label]) if was != now]
            row.label = now
        row.meta_json = json.dumps({**meta, **about}, ensure_ascii=False)
        s.commit()
        return row.id


def put_film_workflow(film: str, title: str, graph: dict, api_json: dict, custom_io: dict,
                      values: dict, cover: float) -> dict:
    last = next(iter(film_workflows(film)), None)
    row_id = _write(last["id"] if last and not last["expanded"] else None, title, graph, api_json,
                    {"film": film, "film_values": values, "cover": cover})
    return set_custom_io(row_id, custom_io)
