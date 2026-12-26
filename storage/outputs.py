import json
import logging
import os
import re as _re
import uuid
from typing import Any, Optional

from sqlalchemy import desc, func, select

from .. import db
from ..db import (
    Asset, AssetCategory, AssetCategoryLink, ComfyServer, Entry, Output,
    Preset, Project, ProxyMedia, RemoteJob, Resource, StageParam,
)

logger = logging.getLogger(__name__)
from .projects import DEFAULT_PROJECT_ID, ensure_default_project


OUTPUT_RETENTION_PER_STAGE = 50


def persist_output(
    *,
    project_id: str,
    stage_class: str,
    stage_node_id: Optional[str],
    output_type: str,
    payload_url: str,
    payload_json: Any = None,
    params: Any = None,
    parent_output_id: Optional[int] = None,
    picked_index: Optional[int] = None,
    duration_ms: Optional[int] = None,
    stage_uid: Optional[str] = None,
) -> Optional[dict]:
    pid = (project_id or "").strip() or DEFAULT_PROJECT_ID
    if pid == DEFAULT_PROJECT_ID:
        ensure_default_project()

    with db.get_session() as s:
        proj = s.get(Project, pid)
        if proj is None:
            logger.warning("[ComfyTV] persist_output: project %s missing; falling back to default", pid)
            ensure_default_project()
            pid = DEFAULT_PROJECT_ID
        out = Output(
            project_id=pid,
            stage_class=stage_class,
            stage_node_id=str(stage_node_id) if stage_node_id is not None else None,
            stage_uid=str(stage_uid) if stage_uid else None,
            output_type=output_type,
            payload_url=payload_url or "",
            payload_json=json.dumps(payload_json) if payload_json is not None else None,
            params_json=json.dumps(params, default=str) if params is not None else None,
            parent_output_id=parent_output_id,
            picked_index=int(picked_index) if picked_index is not None else None,
            duration_ms=int(duration_ms) if duration_ms is not None else None,
        )
        s.add(out)
        s.commit()
        new_id = out.id
        if stage_node_id is not None:
            from sqlalchemy import select
            keepers = select(Output.id).where(
                Output.project_id == pid,
                Output.stage_node_id == str(stage_node_id),
            ).order_by(Output.id.desc()).limit(OUTPUT_RETENTION_PER_STAGE)
            referenced_parents = (
                select(Output.parent_output_id)
                .where(Output.parent_output_id.isnot(None))
                .distinct()
            )
            s.query(Output).filter(
                Output.project_id == pid,
                Output.stage_node_id == str(stage_node_id),
                Output.id.notin_(keepers),
                Output.id.notin_(referenced_parents),
            ).delete(synchronize_session=False)
            s.commit()
        row = _output_to_dict(out)
    _warm_output_thumbs(payload_url, payload_json)
    return row


def _warm_output_thumbs(payload_url: str, payload_json: Any) -> None:
    urls = [payload_url]
    if isinstance(payload_json, dict):
        urls += [im.get("image_url") for im in payload_json.get("images") or [] if isinstance(im, dict)]
    try:
        from ..runners.thumbs import warm_thumbs
        warm_thumbs(urls)
    except Exception:
        logger.debug("[ComfyTV] thumb warm-up skipped", exc_info=True)


def list_outputs(
    project_id: str,
    stage_node_id: Optional[str] = None,
    limit: int = 50,
    *,
    stage_class: Optional[str] = None,
    orphans_only: bool = False,
) -> list[dict]:
    with db.get_session() as s:
        q = select(Output).where(Output.project_id == project_id)
        if stage_node_id is not None:
            q = q.where(Output.stage_node_id == str(stage_node_id))
        if stage_class:
            q = q.where(Output.stage_class == str(stage_class))
        if orphans_only:
            q = q.where(Output.stage_uid.is_(None))
        q = q.order_by(desc(Output.id)).limit(limit)
        return [_output_to_dict(o) for o in s.execute(q).scalars().all()]


def latest_output(
    project_id: str,
    stage_node_id: str,
    *,
    stage_class: Optional[str] = None,
    orphans_only: bool = False,
) -> Optional[dict]:
    rows = list_outputs(project_id, stage_node_id=stage_node_id, limit=1,
                        stage_class=stage_class, orphans_only=orphans_only)
    return rows[0] if rows else None


def latest_output_by_uid(
    project_id: str, stage_uid: str, output_type: Optional[str] = None
) -> Optional[dict]:
    if not stage_uid:
        return None
    with db.get_session() as s:
        q = (
            select(Output)
            .where(Output.project_id == project_id, Output.stage_uid == str(stage_uid))
        )
        if output_type:
            q = q.where(Output.output_type == str(output_type))
        q = q.order_by(desc(Output.id)).limit(1)
        out = s.execute(q).scalars().first()
        return _output_to_dict(out) if out is not None else None


def latest_outputs_by_uids(
    project_id: str, items: list[tuple[str, Optional[str]]]
) -> list[Optional[dict]]:
    uids = {str(uid) for uid, _ in items if uid}
    if not uids:
        return [None for _ in items]
    with db.get_session() as s:
        q = (
            select(Output)
            .where(Output.project_id == project_id, Output.stage_uid.in_(uids))
            .order_by(desc(Output.id))
        )
        rows = s.execute(q).scalars().all()
        found: dict[tuple[str, Optional[str]], dict] = {}
        for o in rows:
            for key in ((o.stage_uid, None), (o.stage_uid, o.output_type)):
                if key not in found:
                    found[key] = _output_to_dict(o)
    return [
        found.get((str(uid), str(otype) if otype else None)) if uid else None
        for uid, otype in items
    ]


def set_output_stage_uid(output_id: int, stage_uid: str) -> Optional[dict]:
    if not stage_uid:
        return None
    with db.get_session() as s:
        out = s.get(Output, int(output_id))
        if out is None:
            return None
        out.stage_uid = str(stage_uid)
        s.commit()
        return _output_to_dict(out)


def adopt_outputs(
    project_id: str,
    stage_node_id: str,
    stage_class: str,
    stage_uid: str,
    output_type: Optional[str] = None,
    since: Any = None,
) -> Optional[dict]:
    if not stage_uid or not stage_node_id or not stage_class:
        return None
    since_dt = parse_output_since(since)
    with db.get_session() as s:
        if since_dt is None:
            since_dt = s.query(func.min(Output.created_at)).filter(
                Output.project_id == project_id,
                Output.stage_uid == str(stage_uid),
            ).scalar()
        q = s.query(Output).filter(
            Output.project_id == project_id,
            Output.stage_node_id == str(stage_node_id),
            Output.stage_class == str(stage_class),
            Output.stage_uid.is_(None),
        )
        if output_type:
            q = q.filter(Output.output_type == str(output_type))
        if since_dt is not None:
            q = q.filter(Output.created_at >= since_dt)
        row = q.order_by(desc(Output.id)).first()
        if row is None:
            return None
        row.stage_uid = str(stage_uid)
        s.commit()
        return _output_to_dict(row)


def parse_output_since(value: Any):
    from datetime import datetime, timezone
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        dt = value
    else:
        try:
            dt = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        except ValueError:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def find_output_by_payload_url(payload_url: str) -> Optional[dict]:
    """Latest output whose payload is (or contains) this /view URL."""
    if not payload_url:
        return None
    with db.get_session() as s:
        q = (select(Output)
             .where(Output.payload_url == payload_url)
             .order_by(desc(Output.id)).limit(1))
        out = s.execute(q).scalars().first()
        if out is None:
            needle = json.dumps(payload_url)[1:-1]
            q = (select(Output)
                 .where(Output.payload_json.contains(needle))
                 .order_by(desc(Output.id)).limit(1))
            out = s.execute(q).scalars().first()
        return _output_to_dict(out) if out is not None else None


def find_output_by_param(
    project_id: str,
    stage_class: str,
    param_key: str,
    param_value: str,
    output_type: Optional[str] = None,
) -> Optional[dict]:
    needle = json.dumps({param_key: param_value})[1:-1]
    with db.get_session() as s:
        q = select(Output).where(
            Output.project_id == project_id,
            Output.stage_class == stage_class,
            Output.params_json.contains(needle),
        )
        if output_type:
            q = q.where(Output.output_type == str(output_type))
        q = q.order_by(desc(Output.id)).limit(1)
        out = s.execute(q).scalars().first()
        return _output_to_dict(out) if out is not None else None


def update_output_picked_index(output_id: int, picked_index: int) -> Optional[dict]:
    with db.get_session() as s:
        out = s.get(Output, int(output_id))
        if out is None:
            return None
        out.picked_index = int(picked_index) if picked_index is not None else None
        s.commit()
        return _output_to_dict(out)


def _params_of(o: Output) -> dict:
    params = json.loads(o.params_json) if o.params_json else None
    return params if isinstance(params, dict) else {}


def edit_text_output(output_id: int, text: str) -> Optional[dict]:
    with db.get_session() as s:
        src = s.get(Output, int(output_id))
        if src is None or src.output_type != "text":
            return None
        params = _params_of(src)
        fields = dict(
            project_id=src.project_id,
            stage_class=src.stage_class,
            stage_node_id=src.stage_node_id,
            stage_uid=src.stage_uid,
            output_type=src.output_type,
            duration_ms=src.duration_ms,
            parent_output_id=src.parent_output_id if params.get("edited") else src.id,
        )
    return persist_output(payload_url=text, params={**params, "edited": True}, **fields)


def restore_text_output(output_id: int) -> Optional[dict]:
    with db.get_session() as s:
        src = s.get(Output, int(output_id))
        if src is None or not _params_of(src).get("edited") or src.parent_output_id is None:
            return None
        original = s.get(Output, src.parent_output_id)
        if original is None:
            return None
        fields = dict(
            project_id=src.project_id,
            stage_class=src.stage_class,
            stage_node_id=src.stage_node_id,
            stage_uid=src.stage_uid,
            output_type=src.output_type,
            payload_url=original.payload_url,
            params=_params_of(original) or None,
            parent_output_id=original.parent_output_id,
            duration_ms=original.duration_ms,
        )
    return persist_output(**fields)


def _output_to_dict(o: Output) -> dict:
    return {
        "id": o.id,
        "project_id": o.project_id,
        "stage_class": o.stage_class,
        "stage_node_id": o.stage_node_id,
        "stage_uid": o.stage_uid,
        "output_type": o.output_type,
        "payload_url": o.payload_url,
        "payload_json": json.loads(o.payload_json) if o.payload_json else None,
        "params_json": json.loads(o.params_json) if o.params_json else None,
        "parent_output_id": o.parent_output_id,
        "picked_index": o.picked_index,
        "duration_ms": o.duration_ms,
        "created_at": o.created_at.isoformat() if o.created_at else None,
    }
