import json

from ..bot import json_input
from ..runners import refresh_registry, workflow_db
from ..runners.custom_io import MEDIA_KINDS, SLOT_GROUPS, normalize_custom_io
from ._common import broadcast_workflow_event
from .canvas_state import get_mirror_client_id
from .mcp_tools import _shared
from .mcp_tools.bot_tools import link_stage

LIMITS = ("min", "max", "step")
PICTURE_SAVER = "SaveImage"
FIELD_TYPES = {"string": "TEXT", "number": "FLOAT", "int": "INT", "bool": "BOOLEAN", "color": "COLOR"}


def _field(f: dict) -> dict | None:
    if f["type"] not in FIELD_TYPES:
        return None
    options = f.get("options")
    text = f["type"] == "string"
    return {"node": str(f["node"]), "input": json_input.input_name(f["input"], f["path"]) if f.get("path") else f["input"],
            "kind": "text" if text and not options else "param", "label": f["label"], "group": f.get("part"),
            "ptype": "COMBO" if text and options else FIELD_TYPES[f["type"]],
            "props": {**({"values": options} if options else {}), **{k: f[k] for k in LIMITS if f.get(k) is not None}},
            "default": f["value"]}


def _output(film: dict, before: dict) -> dict:
    main = str(film["output"])
    pictures = [str(k) for k, n in film["workflow"].items() if n.get("class_type") == PICTURE_SAVER]
    shown = next((o["kind"] for o in before["outputs"]), "image")
    node = main if main in pictures or shown != "image" or not pictures else pictures[0]
    return {"node": node, "kind": "image" if node in pictures else "video", "label": film["title"]}


def _at(it: dict) -> tuple[str, str]:
    return str(it["node"]), str(it["input"])


def _slot(it: dict) -> str:
    group, prefix = SLOT_GROUPS[it["kind"]]
    return f"{group}.{prefix}{it['slot']}"


def _exposed_media(film: dict, before: dict, found: dict) -> list[dict]:
    media = {_at(m): m for m in film["media"] if m["kind"] in SLOT_GROUPS}
    kept = [_at(it) for it in before["inputs"] if _at(it) in media]
    shown = [media[k] for k in kept] + [m for k, m in media.items() if k not in kept and (m["value"] in found or not m["value"])]
    return sorted(shown, key=lambda m: not m["value"])


def _exposed_by_the_user(film: dict, earlier: list[dict]) -> tuple[list[dict], list[dict]]:
    kept, gone = [], []
    for it in earlier[0]["custom_io"]["inputs"] if earlier else []:
        if it["key"] in earlier[0]["delivered"]:
            continue
        inputs = (film["workflow"].get(it["node"]) or {}).get("inputs") or {}
        if it["kind"] in MEDIA_KINDS and json_input.split(it["input"])[0] in inputs:
            kept.append(it)
        elif (value := json_input.literal(inputs, it["input"])) is not None:
            kept.append({**it, "default": value})
        else:
            gone.append(it)
    return kept, gone


def _custom_io(film: dict, media: list[dict], theirs: list[dict], before: dict) -> dict:
    own = [*({"node": str(m["node"]), "input": m["input"], "kind": m["kind"], "label": m["label"],
              "required": False, "default": m["value"]} for m in media), *filter(None, map(_field, film["fields"]))]
    inputs = {_at(it): it for it in [*theirs, *own]}
    kept = [_at(it) for it in before["inputs"] if _at(it) in inputs]
    return normalize_custom_io({
        "inputs": [inputs[at] for at in dict.fromkeys([*kept, *inputs])],
        "outputs": [_output(film, before)]})


def _on_the_card(it: dict, items: dict, linked: dict):
    if it["kind"] in SLOT_GROUPS and linked.get(_slot(it)) is not None:
        return linked[_slot(it)]
    item, default = items.get(it["key"]) or {}, it.get("default")
    return item["value"] if "value" in item and item.get("base", default) == default else default


async def film_values(film: str) -> list[dict] | None:
    earlier = workflow_db.film_workflows(film)
    if not earlier or get_mirror_client_id() is None:
        return None
    if earlier[0]["expanded"]:
        workflow_db.get_workflow_for_invoke("custom", earlier[0]["label"])
        earlier = workflow_db.film_workflows(film)
    card = (await _shared.submit_command("film_card", {
        "workflows": [label for w in earlier for label in (w["label"], *w["was"])]}))["card"]
    if card is None:
        return None
    items = {i.get("key"): i for i in json.loads(card["custom_params"] or "{}").get("items") or []}
    out = []
    for it in earlier[0]["custom_io"]["inputs"]:
        name, path = json_input.split(it["input"])
        value = _on_the_card(it, items, card["linked"])
        if value is not None:
            out.append({"node": it["node"], "input": name, "value": value, **({"path": path} if path else {})})
    return out


def _changed_in_nodes(earlier: dict, custom_io: dict, theirs: set[str]) -> list[dict]:
    now = {it["key"]: it.get("default") for it in earlier["custom_io"]["inputs"] if it["kind"] in ("text", "param")}
    was = earlier["delivered"]
    return [{"key": it["key"], "value": now[it["key"]], "base": it.get("default")} for it in custom_io["inputs"]
            if it["key"] in now and now[it["key"]] != it.get("default")
            and (earlier["expanded"] if it["key"] in theirs else it["key"] in was and was[it["key"]] == it.get("default"))]


def _kept_on_the_card(custom_io: dict, params: str, theirs: set[str]) -> dict:
    items = {i.get("key"): i for i in json.loads(params or "{}").get("items") or []}
    kept = {}
    for it in custom_io["inputs"]:
        item, default = items.get(it["key"]), it.get("default")
        if item and item.get("value") != default and item.get("base", default) == default:
            kept[it["label"]] = item.get("value")
        elif it["key"] in theirs:
            kept[it["label"]] = default
    return kept


async def place_film(film: dict) -> dict:
    earlier = workflow_db.film_workflows(film["film"])
    labels = [label for w in earlier for label in (w["label"], *w["was"])]
    found = (await _shared.submit_command("stages_of_files", {
        "files": sorted({m["value"] for m in film["media"]}), "workflows": labels}))["found"]
    if earlier and earlier[0]["expanded"]:
        workflow_db.get_workflow_for_invoke("custom", earlier[0]["label"])
        earlier = workflow_db.film_workflows(film["film"])
    before = earlier[0]["custom_io"] if earlier else normalize_custom_io(None)
    exposed, gone = _exposed_by_the_user(film, earlier)
    theirs = {it["key"] for it in exposed}
    custom_io = _custom_io(film, _exposed_media(film, before, found), exposed, before)
    shows = "picture" if custom_io["outputs"][0]["kind"] == "image" else "video"
    saves_a_picture_too = shows == "video" and any(n.get("class_type") == PICTURE_SAVER for n in film["workflow"].values())
    config = workflow_db.put_film_workflow(
        film["film"], film["title"], film["graph"], film["workflow"], custom_io,
        {it["key"]: it.get("default") for it in custom_io["inputs"] if it["key"] not in theirs},
        film["poster"]["t"])
    label, custom_io = config["label"], config["meta"]["custom_io"]
    refresh_registry()
    broadcast_workflow_event("import", {"kind": "custom", "label": label})
    if earlier and not earlier[0]["expanded"] and earlier[0]["label"] != label:
        broadcast_workflow_event("hidden", {"kind": "custom", "label": earlier[0]["label"], "hidden": True})
    was = {_at(it) for it in before["inputs"]}
    shown = {_at(it) for it in custom_io["inputs"]}
    placed = await _shared.submit_command("place_stage", {
        "workflows": list(dict.fromkeys([*labels, label])) if earlier else [], "workflow": label, "title": film["title"],
        "size": [film["width"], film["height"]],
        "title_was": next((o["label"] for o in before["outputs"]), None),
        "keep": _changed_in_nodes(earlier[0], custom_io, theirs) if earlier else [],
        "rebase": {it["key"]: it.get("default") for it in custom_io["inputs"] if it["key"] in theirs},
        "drop": [_slot(it) for it in before["inputs"] if "slot" in it and it["kind"] != "text" and _at(it) not in shown],
        "connect": [{**found[it["default"]], "to_slot": _slot(it), "added": _at(it) not in was}
                    for it in custom_io["inputs"] if it["kind"] in MEDIA_KINDS and it.get("default") in found]})
    broadcast_workflow_event("exposed", {"kind": "custom", "labels": list(dict.fromkeys([*labels, label]))})
    link_stage(placed["uid"], film["title"])
    kept = _kept_on_the_card(custom_io, placed.get("custom_params") or "", theirs)
    return {
        "film": film["film"], "stage": placed["uid"], "graph_node_id": placed["graph_node_id"], "workflow": label,
        "placed": "a new stage card" if placed["new"] else "the film's stage card shows this version",
        "connected_to": placed["connected"],
        **({"kept_from_the_card": kept, "note": "the user set or exposed these on the card and they stay as the user has them"}
           if kept else {}),
        **({"gone_from_the_card": [it["label"] for it in gone],
            "gone_because": "the user exposed these on the card and this version of the film has no such value: tell the user"}
           if gone else {}),
        **({"earlier_version": f"the user expanded workflow {earlier[0]['label']!r} into nodes; it stays as it is and the "
                               "card now uses this version"} if earlier and earlier[0]["expanded"] else {}),
        **({"picture": "this film also saves a picture and its card keeps showing the video: a picture gets its own card as a "
                       "film of its own"} if saves_a_picture_too else {}),
        "next": f"call run_stage with node {placed['uid']} so the card shows the {shows}: it takes the finished render when "
                "nothing on the card differs from the film. For a later change, edit the film, hand it over again and call "
                "run_stage: the card renders it once, with the values the user set on it. To give the card another name, change "
                "the film's title and hand it over: the card, its workflow and its files take the new title"}
