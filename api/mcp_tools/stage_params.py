from ... import storage


async def _stage_params_tool(args: dict) -> dict:
    action = str(args.get("action") or "list")
    if action == "list":
        return {"params": storage.list_stage_params(args.get("kind"))}
    if action == "create":
        kind = str(args.get("kind") or "").strip()
        label = str(args.get("label") or "").strip()
        type_ = str(args.get("type") or "").strip()
        if not kind:
            raise ValueError("kind is required (a stage kind like 'video')")
        if kind in storage.STAGE_PARAM_BLOCKED_KINDS:
            raise ValueError("stage params are not available for kind 'custom' — expose the workflow's own widgets from the Custom Stage card instead")
        if not label:
            raise ValueError("label is required")
        if type_ not in storage.STAGE_PARAM_TYPES:
            raise ValueError(
                f"unknown type {type_!r}; valid: {list(storage.STAGE_PARAM_TYPES)}")
        config = args.get("config")
        row = storage.create_stage_param(
            kind=kind, label=label, type=type_,
            default=args.get("default"),
            config=config if isinstance(config, dict) else None,
        )
        if row is None:
            raise ValueError("could not create stage param")
        from .._common import broadcast_stage_param_event
        broadcast_stage_param_event("create", {"param": row})
        return {"param": row}
    if action == "update":
        pid = args.get("id")
        if not isinstance(pid, int):
            raise ValueError("id (integer) is required")
        type_ = args.get("type")
        if type_ is not None and type_ not in storage.STAGE_PARAM_TYPES:
            raise ValueError(f"unknown type {type_!r}")
        kwargs: dict = {}
        if args.get("label") is not None:
            kwargs["label"] = str(args["label"])
        if type_ is not None:
            kwargs["type"] = type_
        if "default" in args:
            kwargs["default"] = args["default"]
        if "config" in args:
            cfg = args.get("config")
            kwargs["config"] = cfg if isinstance(cfg, dict) else None
        row = storage.update_stage_param(pid, **kwargs)
        if row is None:
            raise ValueError(f"param {pid} not found or read-only (system param)")
        from .._common import broadcast_stage_param_event
        broadcast_stage_param_event("update", {"param": row})
        return {"param": row}
    if action == "delete":
        pid = args.get("id")
        if not isinstance(pid, int):
            raise ValueError("id (integer) is required")
        if not storage.delete_stage_param(pid):
            raise ValueError(f"param {pid} not found or read-only (system param)")
        from .._common import broadcast_stage_param_event
        broadcast_stage_param_event("delete", {"id": pid})
        return {"ok": True}
    raise ValueError(
        f"unknown action {action!r} — valid: list, create, update, delete")


TOOLS: dict[str, dict] = {
    "stage_params": {
        "description": (
            "Manage custom stage parameters — extra widgets users define on a "
            "stage kind so workflows can bind values ComfyTV has no built-in "
            "key for. action 'list' (optional kind filter), 'create' (kind = "
            "a stage kind like 'video'/'image', label, type "
            "boolean/int/float/string/combo, optional default and config "
            "like {min,max,step} or {choices}), 'update' (id + fields), "
            "'delete' (id; system params are read-only). The returned "
            "param's 'key' is what you bind in workflow_edit as "
            "'option:<key>' — typical flow: stage_params create → "
            "workflow_edit bind {from: 'option:<key>'}."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "action": {"type": "string",
                           "enum": ["list", "create", "update", "delete"]},
                "kind": {"type": "string"},
                "label": {"type": "string"},
                "type": {"type": "string"},
                "default": {},
                "config": {"type": "object"},
                "id": {"type": "integer"},
            },
            "required": ["action"],
            "additionalProperties": False,
        },
        "handler": _stage_params_tool,
    },
}
