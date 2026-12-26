import json
import logging
import subprocess
from pathlib import Path
from typing import Optional

from sqlalchemy import select

from ... import db
from .convert import missing_node_types
from .labels import _is_gui_format

_log = logging.getLogger(__name__)

_REPO_ROOT = Path(__file__).resolve().parents[2]
_git_tracked_cache: Optional[tuple[frozenset[str], frozenset[str]]] = None


def _git_tracked_workflow_paths() -> tuple[frozenset[str], frozenset[str]]:
    global _git_tracked_cache
    if _git_tracked_cache is not None:
        return _git_tracked_cache
    try:
        out = subprocess.run(
            ["git", "-C", str(_REPO_ROOT), "ls-files", "-z", "--", "workflows"],
            capture_output=True, check=True, timeout=10,
        )
        rels = [r for r in out.stdout.decode("utf-8", "replace").split("\0") if r]
        _git_tracked_cache = (
            frozenset(str((_REPO_ROOT / r).resolve()) for r in rels),
            frozenset(Path(r).relative_to("workflows").as_posix() for r in rels),
        )
    except Exception as e:
        _log.info("[ComfyTV/workflow_db] git ls-files unavailable (%s); "
                  "no workflows will be marked built-in", e)
        _git_tracked_cache = (frozenset(), frozenset())
    return _git_tracked_cache


def list_workflow_bindings() -> list[dict]:
    db.init()
    with db.get_session() as s:
        out: list[dict] = []
        rows = s.execute(
            select(db.Workflow).order_by(db.Workflow.kind, db.Workflow.order_, db.Workflow.label)
        ).scalars().all()
        for row in rows:
            bindings = s.execute(
                select(db.WorkflowInputBinding)
                .where(db.WorkflowInputBinding.workflow_id == row.id)
            ).scalars().all()
            out.append({
                "kind":     row.kind,
                "label":    row.label,
                "bindings": [
                    {"from": b.from_, "required": b.required}
                    for b in bindings
                ],
                "missing_nodes": missing_node_types(row.file_path),
                "node_pack": (json.loads(row.meta_json) if row.meta_json else {}).get("requires"),
            })
        return out


def list_workflows() -> list[dict]:
    db.init()
    with db.get_session() as s:
        rows = s.execute(
            select(db.Workflow).order_by(db.Workflow.kind, db.Workflow.order_, db.Workflow.label)
        ).scalars().all()
        return [
            {
                "kind":  r.kind,
                "label": r.label,
                "order": r.order_,
                "description": r.description,
                "link_type": getattr(r, "link_type", db.LINK_TYPE_MANAGED) or db.LINK_TYPE_MANAGED,
                "hidden": bool(getattr(r, "is_hidden", False)),
            }
            for r in rows
        ]


def _gui_valid_for(path: Path) -> Optional[bool]:
    if not path.exists():
        return None
    try:
        return _is_gui_format(path.read_text(encoding="utf-8"))
    except OSError:
        return None


def list_workflows_overview(kind: Optional[str] = None) -> list[dict]:
    db.init()
    with db.get_session() as s:
        stmt = select(db.Workflow).order_by(
            db.Workflow.kind, db.Workflow.order_, db.Workflow.label
        )
        if kind:
            stmt = stmt.where(db.Workflow.kind == kind)
        rows = s.execute(stmt).scalars().all()

        tracked_abs, tracked_rel = _git_tracked_workflow_paths()
        from .seed import _workflows_dir
        try:
            managed_root: Optional[Path] = _workflows_dir().resolve()
        except Exception:
            managed_root = None
        out: list[dict] = []
        for r in rows:
            path = Path(r.file_path) if r.file_path else None
            file_exists = bool(path and path.exists())
            builtin = False
            if path is not None:
                try:
                    rp = path.resolve()
                except OSError:
                    rp = None
                if rp is not None:
                    builtin = str(rp) in tracked_abs
                    if not builtin and managed_root is not None:
                        try:
                            rel = rp.relative_to(managed_root).as_posix()
                        except ValueError:
                            rel = None
                        builtin = rel is not None and rel in tracked_rel
            out.append({
                "builtin":     builtin,
                "id":          r.id,
                "kind":        r.kind,
                "label":       r.label,
                "order":       r.order_,
                "description": r.description,
                "link_type":   getattr(r, "link_type", db.LINK_TYPE_MANAGED) or db.LINK_TYPE_MANAGED,
                "file_path":   r.file_path or "",
                "file_exists": file_exists,
                "file_mtime":  r.file_mtime,
                "has_api":     bool(r.api_json),
                "gui_valid":   _gui_valid_for(path) if path else None,
                "is_default":  bool(getattr(r, "is_default", False)),
                "is_favorite": bool(r.is_favorite),
                "is_hidden":   bool(getattr(r, "is_hidden", False)),
            })
        return out
