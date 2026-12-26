import json
from typing import Any

MARK = "#/"


def input_name(name: str, path: list[str]) -> str:
    return name + "#" + "".join("/" + str(k).replace("~", "~0").replace("/", "~1") for k in path)


def split(name: str) -> tuple[str, list[str]]:
    base, mark, rest = name.partition(MARK)
    return base, [k.replace("~1", "/").replace("~0", "~") for k in rest.split("/")] if mark else []


def _parsed(inputs: dict, base: str) -> dict:
    text = inputs.get(base)
    data = json.loads(text) if isinstance(text, str) and text.strip() else {}
    if not isinstance(data, dict) or isinstance(text, list):
        raise ValueError(f"input {base!r} does not hold a JSON object")
    return data


def literal(inputs: dict, name: str) -> Any:
    base, path = split(name)
    if not path:
        value = inputs.get(base)
        return None if isinstance(value, list) else value
    try:
        value = _parsed(inputs, base)
        for key in path:
            value = value[key]
    except (ValueError, KeyError, TypeError):
        return None
    return value


def write(inputs: dict, name: str, value: Any) -> None:
    base, path = split(name)
    if literal(inputs, name) == value:
        return
    data = at = _parsed(inputs, base)
    for key in path[:-1]:
        at = at.setdefault(key, {})
    at[path[-1]] = value
    inputs[base] = json.dumps(data, ensure_ascii=False)
