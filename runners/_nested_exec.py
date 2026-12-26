import asyncio
import json
import logging
import os
import urllib.parse

import execution
import folder_paths
import nodes as comfy_nodes
import server as comfy_server
from comfy.cli_args import args

from .exec_errors import CodedError

_log = logging.getLogger(__name__)


def _view_url(filename: str, subfolder: str, type_: str) -> str:
    qs = urllib.parse.urlencode({
        "filename": filename, "subfolder": subfolder, "type": type_,
    })
    return f"/view?{qs}"


_NESTED_EXECUTOR = None


_NESTED_LOCK: asyncio.Lock | None = None


def _get_nested_lock() -> asyncio.Lock:
    global _NESTED_LOCK
    if _NESTED_LOCK is None:
        _NESTED_LOCK = asyncio.Lock()
    return _NESTED_LOCK


class NestedWorkflowError(CodedError):
    def __init__(self, detail: dict | None = None, code: str = 'node_failed', params: dict | None = None):
        d = dict(detail or {})
        msg = str(d.get('exception_message') or '').strip()
        if d:
            head = (
                f"Local workflow failed — {d.get('node_type') or 'node'} "
                f"#{d.get('node_id')} raised {d.get('exception_type') or 'Exception'}"
            )
            if msg:
                head += f": {msg}"
        else:
            head = "Local workflow failed"
            code = 'workflow_failed'
        node_type = str(d.get('node_type') or '')
        node = comfy_nodes.NODE_DISPLAY_NAME_MAPPINGS.get(node_type) or node_type
        super().__init__(head, code, {'node': node, 'node_type': node_type, **(params or {})}, msg)
        tb = d.get('traceback')
        self.inner_traceback = ''.join(tb) if isinstance(tb, list) else (tb or None)


def last_execution_error(run) -> dict | None:
    for event, data in reversed(run.status_messages):
        if event == 'execution_error' and isinstance(data, dict):
            return data
    return None


def _folder_dir(name: str) -> str:
    path = os.path.abspath(folder_paths.get_folder_paths(name)[0])
    models = os.path.abspath(folder_paths.models_dir)
    if os.path.normcase(path).startswith(os.path.normcase(models) + os.sep):
        return path[len(models) + 1:].replace(os.sep, '/')
    return os.path.basename(path)


def _model_folder(class_type: str, input_name: str) -> str:
    from comfy_execution.graph import get_input_info
    class_def = comfy_nodes.NODE_CLASS_MAPPINGS.get(class_type)
    if class_def is None:
        return ''
    input_type, _, extra = get_input_info(class_def, input_name)
    options = (extra or {}).get('options') if input_type == 'COMBO' else input_type
    if not isinstance(options, list) or not options:
        return ''
    offered = set(options)
    matches = [(len(files), name) for name, (files, *_) in list(folder_paths.filename_list_cache.items())
               if files and offered.issuperset(files)]
    return _folder_dir(max(matches)[1]) if matches else ''


def _model_extensions() -> set[str]:
    return set(folder_paths.supported_pt_extensions).union(
        *(exts for _, exts in folder_paths.folder_names_and_paths.values())) - {''}


def _missing_model(class_type: str, reason: dict) -> dict | None:
    if reason.get('type') != 'value_not_in_list':
        return None
    extra = reason.get('extra_info') or {}
    value = extra.get('received_value')
    if not isinstance(value, str) or os.path.splitext(value)[1].lower() not in _model_extensions():
        return None
    return {'file': value, 'folder': _model_folder(class_type, str(extra.get('input_name') or ''))}


async def _validation_error(sub_prompt: dict, sub_prompt_id: str,
                            execute_outputs: list[str]) -> NestedWorkflowError | None:
    validated = {}
    for node_id in execute_outputs:
        await execution.validate_inputs(sub_prompt_id, sub_prompt, node_id, validated)
    for node_id, (valid, reasons, _) in validated.items():
        if valid is not True and reasons:
            class_type = sub_prompt[node_id].get('class_type')
            detail = {
                'node_id': node_id,
                'node_type': class_type,
                'exception_type': 'ValidationError',
                'exception_message': '; '.join(f"{r['message']}: {r['details']}" for r in reasons),
            }
            model = next(filter(None, (_missing_model(class_type, r) for r in reasons)), None)
            if model:
                return NestedWorkflowError(detail, 'missing_model', model)
            return NestedWorkflowError(detail, 'invalid_input')
    return None


def _get_nested_executor():
    global _NESTED_EXECUTOR
    if _NESTED_EXECUTOR is not None:
        return _NESTED_EXECUTOR
    _NESTED_EXECUTOR = execution.PromptExecutor(
        comfy_server.PromptServer.instance,
        cache_type=execution.CacheType.CLASSIC,
        cache_args={"lru": 0, "ram": 0, "ram_inactive": 0},
    )
    return _NESTED_EXECUTOR


def _translate_subprompt_event(event, data, outer_prompt_id, outer_node_id, aggregate):
    if event == 'progress_state':
        nodes_dict = data.get('nodes') or {}
        if not nodes_dict:
            return []
        v, m = aggregate(nodes_dict)
        return [('progress', {
            'value':     v,
            'max':       m,
            'prompt_id': outer_prompt_id,
            'node':      str(outer_node_id),
        })]
    if event == 'progress':
        return []
    if event == 'progress_text':
        return [('progress_text', {
            **data,
            'prompt_id': outer_prompt_id,
            'node_id': str(outer_node_id),
            'nodeId':  str(outer_node_id),
        })]
    return []


def _filter_subprompt_preview(event, data, sub_prompt_id, outer_node_id, preview_event_type):
    if event != preview_event_type:
        return (False, None)
    if not (isinstance(data, tuple) and len(data) == 2 and isinstance(data[1], dict)):
        return (False, None)
    image, meta = data
    if meta.get('prompt_id') != sub_prompt_id:
        return (False, None)
    if outer_node_id is None:
        return (True, None)
    oid = str(outer_node_id)
    rewritten = {**meta, 'node_id': oid, 'display_node_id': oid}
    return (True, (event, (image, rewritten)))


async def _run_subprompt(sub_prompt: dict, sub_prompt_id: str,
                          execute_outputs: list[str]):

    invalid = await _validation_error(sub_prompt, sub_prompt_id, execute_outputs)
    if invalid:
        _log.error("[ComfyTV] sub-prompt %s failed validation: %s", sub_prompt_id, invalid)
        raise invalid

    server = comfy_server.PromptServer.instance
    preview_meta_event = getattr(comfy_server.BinaryEventTypes, 'PREVIEW_IMAGE_WITH_METADATA', None)

    total_nodes = float(len(sub_prompt) or 1)

    def _aggregate(nodes_dict: dict) -> tuple[float, float]:
        finished = 0.0
        running_frac = 0.0
        for st in nodes_dict.values():
            if not isinstance(st, dict):
                continue
            stt = st.get('state')
            if stt in ('finished', 'cached'):
                finished += 1.0
            elif stt == 'running':
                try:
                    v = float(st.get('value') or 0)
                    m = float(st.get('max') or 1)
                    if m > 0:
                        running_frac += min(1.0, v / m)
                except (TypeError, ValueError):
                    pass
        return finished + running_frac, total_nodes

    loop = asyncio.get_running_loop()

    async with _get_nested_lock():
        executor = _get_nested_executor()

        outer_client_id = server.client_id
        outer_preview_method = args.preview_method.value
        outer_node_id = getattr(server, 'last_node_id', None)
        outer_prompt_id = getattr(server, 'last_prompt_id', None)
        orig_send_sync = server.send_sync

        import comfy_execution.progress as _progress_mod
        outer_registry = getattr(_progress_mod, 'global_progress_registry', None)

        def wrapped_send_sync(event, data, sid=None):
            if preview_meta_event is not None:
                handled, payload = _filter_subprompt_preview(
                    event, data, sub_prompt_id, outer_node_id, preview_meta_event,
                )
                if handled:
                    if payload is not None:
                        orig_send_sync(payload[0], payload[1], sid)
                    return None
            is_sub = (
                isinstance(data, dict)
                and data.get('prompt_id') == sub_prompt_id
            )
            if is_sub and outer_node_id is not None:
                try:
                    for ev, payload in _translate_subprompt_event(
                        event, data, outer_prompt_id, outer_node_id, _aggregate,
                    ):
                        orig_send_sync(ev, payload, sid)
                except Exception:
                    pass
                return None
            return orig_send_sync(event, data, sid)

        server.send_sync = wrapped_send_sync
        try:
            run = await loop.run_in_executor(
                None,
                lambda: executor.execute(
                    sub_prompt, sub_prompt_id,
                    extra_data={"client_id": outer_client_id,
                                "preview_method": outer_preview_method},
                    execute_outputs=execute_outputs,
                ),
            )
        finally:
            server.send_sync = orig_send_sync
            server.client_id = outer_client_id
            server.last_node_id = outer_node_id
            server.last_prompt_id = outer_prompt_id
            if outer_registry is not None:
                _progress_mod.global_progress_registry = outer_registry

        if not run.success:
            err = NestedWorkflowError(last_execution_error(run))
            _log.error("[ComfyTV] sub-prompt %s failed: %s", sub_prompt_id, err)
            raise err
        return run, executor.caches


_SAVE_UI_KEYS = ("images", "audio", "videos", "gifs", "video", "3d")


def _save_files_from(save_out: dict) -> list[dict]:
    if not isinstance(save_out, dict):
        return []
    for key in _SAVE_UI_KEYS:
        items = save_out.get(key)
        if items:
            return list(items)
    return []


def _batch_files(outputs: dict, node_id: str, only_node: bool) -> list[dict]:
    files = list(_save_files_from(outputs.get(node_id) or {}))
    if only_node:
        return files
    others = [it for nid, out in outputs.items() if nid != node_id for it in _save_files_from(out)]
    skip_temp = any(it.get("type") != "temp" for it in files + others)
    files.extend(it for it in others if not skip_temp or it.get("type") != "temp")
    return files


async def _extract_result(run, caches, result_meta: dict) -> str:
    rtype = result_meta.get("type")
    node_id = result_meta.get("node")
    if not node_id:
        raise RuntimeError(
            "result.node is required (id of the save / output node to read)"
        )

    if rtype == "ui_save_url":
        outputs = run.history_result.get("outputs", {})
        items = _save_files_from(outputs.get(node_id) or {})
        if not items:
            raise RuntimeError(f"save node {node_id!r} produced no files")
        first = items[0]
        return _view_url(
            filename=first.get("filename", ""),
            subfolder=first.get("subfolder", ""),
            type_=first.get("type", "output"),
        )

    if rtype == "ui_save_batch":
        outputs = run.history_result.get("outputs", {})
        files = _batch_files(outputs, node_id, bool(result_meta.get("only_node")))
        if not files:
            raise RuntimeError("workflow produced no image files")
        images = [
            {
                "index": str(i + 1),
                "label": f"#{i + 1}",
                "image_url": _view_url(
                    filename=it.get("filename", ""),
                    subfolder=it.get("subfolder", ""),
                    type_=it.get("type", "output"),
                ),
            }
            for i, it in enumerate(files)
        ]
        return json.dumps({"images": images})

    if rtype == "multi":
        multi: dict[str, str] = {}
        for sub in result_meta.get("outputs") or []:
            key = str(sub.get("id") or sub.get("kind") or sub.get("node"))
            multi[key] = await _extract_result(run, caches, sub)
        return json.dumps({"multi": multi})

    if rtype == "graph_output_first":
        from comfy_execution.utils import current_prompt_id
        token = current_prompt_id.set(run.prompt_id)
        try:
            entry = await caches.outputs.get(node_id)
        finally:
            current_prompt_id.reset(token)
        if entry is None or not getattr(entry, "outputs", None):
            raise RuntimeError(f"node {node_id!r} produced no graph output")
        slot = entry.outputs[0]
        if not slot:
            raise RuntimeError(f"node {node_id!r} output slot 0 was empty")
        return str(slot[0]) if slot[0] is not None else ""

    raise RuntimeError(f"unsupported result.type: {rtype!r}")
