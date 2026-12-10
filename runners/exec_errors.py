import functools
import inspect
import time
import traceback
from collections import deque

_MAX_ERRORS = 50
_TRACEBACK_TAIL_CHARS = 2000

_errors: deque[dict] = deque(maxlen=_MAX_ERRORS)


class CodedError(RuntimeError):
    def __init__(self, message: str, code: str, params: dict | None = None, detail: str = ""):
        super().__init__(message)
        self.code = code
        self.params = params or {}
        self.detail = detail

    def payload(self) -> dict:
        return {"code": self.code, "params": self.params, "detail": self.detail}


def send_coded_error(error: BaseException) -> None:
    if not isinstance(error, CodedError):
        return
    from comfy_execution.progress import progress_registries
    from comfy_execution.utils import get_executing_context
    from server import PromptServer
    ctx = get_executing_context()
    registry = progress_registries.get(ctx.prompt_id) if ctx is not None else None
    if registry is None or registry.client_id is None:
        return
    PromptServer.instance.send_sync("comfytv-stage-error", {
        "prompt_id": ctx.prompt_id,
        "node_id": ctx.node_id,
        **error.payload(),
    }, registry.client_id)


def record_exec_error(*, kind: str, label: str, error: BaseException,
                      project_id: str | None = None) -> None:
    if getattr(error, "_comfytv_exec_recorded", False):
        return
    try:
        error._comfytv_exec_recorded = True
    except AttributeError:
        pass
    tb = traceback.format_exc()
    inner = getattr(error, "inner_traceback", None)
    if inner:
        inner_budget = _TRACEBACK_TAIL_CHARS * 7 // 10
        tb = (f"{inner[-inner_budget:]}\n--- ComfyTV wrapper ---\n"
              f"{tb[-(_TRACEBACK_TAIL_CHARS - inner_budget):]}")
    elif len(tb) > _TRACEBACK_TAIL_CHARS:
        tb = tb[-_TRACEBACK_TAIL_CHARS:]
    _errors.append({
        "ts": time.time(),
        "kind": kind,
        "label": label,
        "project_id": project_id,
        "error_type": type(error).__name__,
        "error_text": str(error),
        "traceback_tail": tb,
    })


def install_exec_error_recorder(cls, kind: str) -> None:
    if getattr(cls, "_comfytv_exec_recorder", False):
        return
    inner = cls.execute.__func__

    def _record(cls_, error, kwargs):
        project_id = kwargs.get("project_id")
        record_exec_error(
            kind=kind, label=cls_.__name__, error=error,
            project_id=project_id if isinstance(project_id, str) and project_id
            else None,
        )
        send_coded_error(error)

    if inspect.iscoroutinefunction(inner):
        @functools.wraps(inner)
        async def wrapped(cls_, *args, **kwargs):
            try:
                return await inner(cls_, *args, **kwargs)
            except Exception as e:
                _record(cls_, e, kwargs)
                raise
    else:
        @functools.wraps(inner)
        def wrapped(cls_, *args, **kwargs):
            try:
                return inner(cls_, *args, **kwargs)
            except Exception as e:
                _record(cls_, e, kwargs)
                raise

    cls.execute = classmethod(wrapped)
    cls._comfytv_exec_recorder = True


def list_exec_errors(limit: int = 10) -> list[dict]:
    limit = max(1, min(int(limit), _MAX_ERRORS))
    return list(_errors)[-limit:][::-1]


def clear_exec_errors() -> None:
    _errors.clear()
