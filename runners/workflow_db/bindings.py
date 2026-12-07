import json
import logging
import subprocess
from pathlib import Path
from typing import Any, Optional

from sqlalchemy import select

from ... import db
from .convert import installed_nodes_hash, missing_node_types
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


def _sidecar_api_path(file_path: str) -> Optional[Path]:
    if not file_path:
        return None
    p = Path(file_path)
    if p.name.endswith(".api.json"):
        return None
    return p.parent / f"{p.stem}.api.json"


def _load_api_format(text: str) -> Optional[dict]:
    try:
        obj = json.loads(text)
    except (json.JSONDecodeError, ValueError):
        return None
    if not isinstance(obj, dict) or not obj:
        return None
    if isinstance(obj.get("nodes"), list):
        return None
    for v in obj.values():
        if isinstance(v, dict) and "class_type" in v:
            return obj
    return None


def _prune_orphaned_bindings(s, row, api_json: dict) -> None:
    valid_ids = {str(k) for k in api_json.keys()} if isinstance(api_json, dict) else set()
    bindings = s.execute(
        select(db.WorkflowInputBinding)
        .where(db.WorkflowInputBinding.workflow_id == row.id)
    ).scalars().all()
    orphaned = [b for b in bindings if str(b.node_id) not in valid_ids]
    for b in orphaned:
        s.delete(b)
    if orphaned:
        gone = sorted({str(b.node_id) for b in orphaned})
        _log.warning(
            "[ComfyTV/workflow_db] %s/%s: pruned %d orphaned binding(s) after "
            "a workflow change — node id(s) gone: %s. Re-map these inputs in "
            "the Workflow Config sidebar if they're still needed.",
            row.kind, row.label, len(orphaned), gone[:8],
        )
        from ..notify import notify_toast
        notify_toast(
            "warn",
            f"{row.label}: workflow changed",
            f"{len(orphaned)} input mapping(s) no longer match this workflow "
            f"(node id(s) {', '.join(gone[:5])}) and were removed. Re-map them "
            f"in the Workflow Config sidebar.",
        )


def _refresh_api_from_sidecar(s, row) -> bool:
    sidecar = _sidecar_api_path(row.file_path)
    if sidecar is None or not sidecar.exists():
        return False
    try:
        text = sidecar.read_text(encoding="utf-8")
    except OSError as e:
        _log.warning("[ComfyTV/workflow_db] read sidecar %s failed: %s", sidecar, e)
        return False
    provided = _load_api_format(text)
    if provided is None:
        _log.warning(
            "[ComfyTV/workflow_db] %s/%s: sidecar %s is not a valid API-format "
            "prompt; ignoring it.",
            row.kind, row.label, sidecar.name,
        )
        return False
    new_json = json.dumps(provided)
    if row.api_json != new_json:
        row.api_json = new_json
        _prune_orphaned_bindings(s, row, provided)
        s.commit()
    return True


def _api_json_matches_gui_workflow(file_path: str, api_json: Any) -> bool:
    if not isinstance(api_json, dict) or not api_json:
        return False
    if not file_path or not Path(file_path).exists():
        return True
    try:
        with open(file_path, encoding="utf-8") as f:
            doc = json.load(f)
    except (OSError, json.JSONDecodeError):
        return True
    if not isinstance(doc, dict):
        return True
    nodes = doc.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        return True
    gui_top_ids = {
        str(n.get("id")) for n in nodes
        if isinstance(n, dict) and n.get("id") is not None
    }
    if not gui_top_ids:
        return True
    for key in api_json.keys():
        if str(key).split(":", 1)[0] in gui_top_ids:
            return True
    return False


def upsert_input_binding(
    workflow_id: int,
    node_id: str,
    input_name: str,
    from_: str,
    default: Optional[str] = None,
    prefix: Optional[str] = None,
    suffix: Optional[str] = None,
    required: bool = False,
    error_msg: Optional[str] = None,
    cast: Optional[str] = None,
) -> bool:
    db.init()
    with db.get_session() as s:
        row = s.get(db.Workflow, workflow_id)
        if row is None:
            return False
        existing = s.get(db.WorkflowInputBinding, (workflow_id, node_id, input_name))
        if existing is None:
            existing = db.WorkflowInputBinding(
                workflow_id=workflow_id, node_id=node_id, input_name=input_name,
                from_=from_,
            )
            s.add(existing)
        existing.from_         = from_
        existing.default_value = default
        existing.prefix        = prefix
        existing.suffix        = suffix
        existing.required      = bool(required)
        existing.error_msg     = error_msg
        existing.cast_         = cast
        s.commit()
    return True


def delete_input_binding(workflow_id: int, node_id: str, input_name: str) -> bool:
    db.init()
    with db.get_session() as s:
        existing = s.get(db.WorkflowInputBinding, (workflow_id, node_id, input_name))
        if existing is None:
            return False
        s.delete(existing)
        s.commit()
    return True


_SENTINEL = object()


def update_workflow_meta(
    workflow_id: int,
    *,
    description: Any = _SENTINEL,
    result_type: Any = _SENTINEL,
    result_node: Any = _SENTINEL,
    sizing: Any = _SENTINEL,
    prune_when_missing: Any = _SENTINEL,
    meta: Any = _SENTINEL,
) -> bool:
    db.init()
    with db.get_session() as s:
        row = s.get(db.Workflow, workflow_id)
        if row is None:
            return False
        if description is not _SENTINEL: row.description = description
        if result_type is not _SENTINEL: row.result_type = result_type
        if result_node is not _SENTINEL: row.result_node = result_node
        if sizing is not _SENTINEL:
            row.sizing_json = json.dumps(sizing) if sizing else None
        if prune_when_missing is not _SENTINEL:
            row.prune_when_missing_json = (
                json.dumps(prune_when_missing) if prune_when_missing else None
            )
        if meta is not _SENTINEL:
            row.meta_json = json.dumps(meta) if meta else None
        s.commit()
    return True


def set_default_workflow(workflow_id: int, default: bool) -> Optional[dict]:
    db.init()
    with db.get_session() as s:
        row = s.get(db.Workflow, workflow_id)
        if row is None:
            return None
        if default:
            for other in s.execute(
                select(db.Workflow).where(
                    db.Workflow.kind == row.kind,
                    db.Workflow.is_default,
                    db.Workflow.id != row.id,
                )
            ).scalars():
                other.is_default = False
        row.is_default = default
        if default:
            row.is_favorite = True
        s.commit()
        result = {"ok": True, "kind": row.kind, "label": row.label,
                  "is_default": row.is_default}
    _log.info("[ComfyTV/workflow_db] default for %s: %s",
              result["kind"], result["label"] if default else "(cleared)")
    return result


def set_favorite_workflow(workflow_id: int, favorite: bool) -> Optional[dict]:
    db.init()
    with db.get_session() as s:
        row = s.get(db.Workflow, workflow_id)
        if row is None:
            return None
        row.is_favorite = favorite
        if not favorite:
            row.is_default = False
        s.commit()
        return {"ok": True, "kind": row.kind, "label": row.label,
                "is_favorite": row.is_favorite, "is_default": row.is_default}


def set_hidden_workflow(workflow_id: int, hidden: bool) -> Optional[dict]:
    db.init()
    with db.get_session() as s:
        row = s.get(db.Workflow, workflow_id)
        if row is None:
            return None
        row.is_hidden = hidden
        s.commit()
        result = {"ok": True, "kind": row.kind, "label": row.label,
                  "is_hidden": row.is_hidden}
    _log.info("[ComfyTV/workflow_db] %s %s/%s",
              "hid" if hidden else "unhid", result["kind"], result["label"])
    return result


def get_default_label(kind: str) -> Optional[str]:
    db.init()
    with db.get_session() as s:
        row = s.execute(
            select(db.Workflow).where(
                db.Workflow.kind == kind, db.Workflow.is_default
            )
        ).scalars().first()
        if row is None:
            return None
        if not row.file_path or not Path(row.file_path).exists():
            return None
        return row.label


def get_favorite_labels() -> dict[str, list[str]]:
    db.init()
    with db.get_session() as s:
        rows = s.execute(
            select(db.Workflow.kind, db.Workflow.label, db.Workflow.file_path)
            .where(db.Workflow.is_favorite)
        ).all()
    out: dict[str, list[str]] = {}
    for kind, label, file_path in rows:
        if file_path and Path(file_path).exists():
            out.setdefault(kind, []).append(label)
    return out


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


def drop_stale_api(s, row) -> bool:
    """True when the sidecar supplied api_json; otherwise wipes it if the file or the installed node set changed."""
    if _refresh_api_from_sidecar(s, row):
        return True
    path = Path(row.file_path)
    cur_mtime = path.stat().st_mtime if path.exists() else None
    if cur_mtime is not None and row.file_mtime is not None \
            and cur_mtime != row.file_mtime:
        row.api_json = None
        row.file_mtime = cur_mtime
        s.commit()
    elif cur_mtime is not None and row.api_json and row.api_nodes_hash != installed_nodes_hash():
        row.api_json = None
        s.commit()
    return False


def get_workflow_state(kind: str, label: str) -> Optional[dict]:
    db.init()
    with db.get_session() as s:
        row = s.execute(
            select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == label)
        ).scalar_one_or_none()
        if row is None:
            return None
        path = Path(row.file_path)

        if drop_stale_api(s, row):
            return {
                "has_api":     True,
                "file_path":   row.file_path,
                "file_mtime":  row.file_mtime,
                "file_exists": path.exists(),
            }

        if row.api_json:
            try:
                api = json.loads(row.api_json)
            except (json.JSONDecodeError, TypeError):
                api = None
            if not _api_json_matches_gui_workflow(row.file_path, api):
                _log.warning(
                    "[ComfyTV/workflow_db] api_json for %s/%s does not match "
                    "the workflow file (keys=%s); wiping so prepareWorkflow "
                    "regenerates it.",
                    row.kind, row.label,
                    list(api.keys())[:6] if isinstance(api, dict) else None,
                )
                row.api_json = None
                s.commit()

        return {
            "has_api":    bool(row.api_json),
            "file_path":  row.file_path,
            "file_mtime": row.file_mtime,
            "file_exists": path.exists(),
        }


def read_workflow_file(kind: str, label: str) -> Optional[tuple[str, float]]:
    db.init()
    with db.get_session() as s:
        row = s.execute(
            select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == label)
        ).scalar_one_or_none()
        if row is None:
            return None
        path = Path(row.file_path)
        if not path.exists():
            return None
        try:
            content = path.read_text(encoding="utf-8")
        except OSError as e:
            _log.warning("[ComfyTV/workflow_db] read %s failed: %s", path, e)
            return None
        return content, path.stat().st_mtime


def save_api_sidecar(kind: str, label: str, content: str) -> dict:
    db.init()
    provided = _load_api_format(content)
    if provided is None:
        raise ValueError(
            "not an API-format prompt — use ComfyUI's 'Save (API Format)' export "
            "(a flat map of node-id -> {class_type, inputs}), not a normal graph save"
        )
    with db.get_session() as s:
        row = s.execute(
            select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == label)
        ).scalar_one_or_none()
        if row is None:
            raise ValueError(f"workflow not found: {kind}/{label}")
        sidecar = _sidecar_api_path(row.file_path)
        if sidecar is None:
            raise ValueError("workflow has no file on disk to attach an API sidecar to")
        sidecar.parent.mkdir(parents=True, exist_ok=True)
        sidecar.write_text(
            json.dumps(provided, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        new_json = json.dumps(provided)
        if row.api_json != new_json:
            row.api_json = new_json
            _prune_orphaned_bindings(s, row, provided)
            s.commit()
        _log.info(
            "[ComfyTV/workflow_db] saved API sidecar for %s/%s -> %s (%d nodes)",
            kind, label, sidecar.name, len(provided),
        )
        return {
            "ok": True,
            "label": row.label,
            "node_count": len(provided),
            "sidecar": sidecar.name,
        }


def set_api_json(kind: str, label: str, api_json: dict, file_mtime: float) -> bool:
    db.init()
    with db.get_session() as s:
        row = s.execute(
            select(db.Workflow).where(db.Workflow.kind == kind, db.Workflow.label == label)
        ).scalar_one_or_none()
        if row is None:
            return False
        row.api_json = json.dumps(api_json)
        row.api_nodes_hash = installed_nodes_hash()
        row.file_mtime = file_mtime
        _prune_orphaned_bindings(s, row, api_json)
        s.commit()
    return True
