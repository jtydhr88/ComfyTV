from datetime import datetime, timezone
from typing import Any


def local_time(value: str) -> str:
    try:
        at = datetime.fromisoformat(value)
    except ValueError:
        return value
    if at.tzinfo is None:
        at = at.replace(tzinfo=timezone.utc)
    return at.astimezone().isoformat(timespec="seconds")


def local_times(value: Any) -> Any:
    if isinstance(value, dict):
        return {k: local_time(v) if isinstance(v, str) and str(k).endswith("_at") else local_times(v)
                for k, v in value.items()}
    if isinstance(value, list):
        return [local_times(v) for v in value]
    return value


def in_local_time(spec: dict) -> dict:
    async def handler(args: dict) -> Any:
        return local_times(await spec["handler"](args))

    return {**spec, "handler": handler}
