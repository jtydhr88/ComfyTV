from __future__ import annotations

import json

import pytest

from ComfyTV.runners import workflow_db as wdb
from ComfyTV.runners._workflow_mutate import _apply_overrides
from ComfyTV.runners._workflow_resolve import _Resolver
from ComfyTV.runners.custom_io import normalize_custom_io, option_key

PARAMS = json.dumps({"姓名": {"type": "string", "default": "Ada"}, "accent": {"type": "color", "default": "#ff0000"}}, ensure_ascii=False)
SHOT = "shots/a.mp4 [output]"


def make_film(name="Ada", x=0.1):
    params = PARAMS.replace("Ada", name)
    api = {"1": {"class_type": "Params", "inputs": {"params": params}},
           "2": {"class_type": "Clip", "inputs": {"src": SHOT, "x": x, "params": ["1", 0]}},
           "3": {"class_type": "SaveIt", "inputs": {"clip": ["2", 0]}}}
    graph = {"nodes": [{"id": 1, "type": "Params", "widgets_values": [params]},
                       {"id": 2, "type": "Clip", "widgets_values": [SHOT, x]}, {"id": 3, "type": "SaveIt"}], "links": []}
    return {"film": "lower", "title": "人名条", "workflow": api, "graph": graph, "output": "3",
            "fields": [{"name": "姓名", "type": "string", "label": "姓名", "value": name, "node": "1", "input": "params",
                        "path": ["姓名", "default"]},
                       {"name": "accent", "type": "color", "label": "颜色", "value": "#ff0000", "node": "1", "input": "params",
                        "path": ["accent", "default"]},
                       {"name": "table", "type": "json", "label": "Data", "value": {}, "node": "1", "input": "params",
                        "path": ["table", "default"]}],
            "media": [{"node": "2", "input": "src", "kind": "video", "label": "a", "value": SHOT},
                      {"node": "2", "input": "logo_src", "kind": "image", "label": "logo", "value": "logo.png [input]"}],
            "width": 704, "height": 1280, "video": None, "poster": {"t": 0, "url": ""}, "findings": []}


@pytest.fixture()
def page(reset_db, comfy_nodes, tmp_path, monkeypatch):
    from ComfyTV.api.mcp_tools import _shared
    monkeypatch.setattr(wdb.custom_io, "_native_workflows_dir", lambda: tmp_path / "library")
    sent = []

    async def submit(action, payload, timeout=0):
        sent.append((action, payload))
        if action == "stages_of_files":
            return {"found": {SHOT: {"node": "shot-uid", "slot": 0}}}
        return {"new": not payload["workflows"], "uid": "card-uid", "graph_node_id": "9",
                "connected": [c["to_slot"] for c in payload["connect"]], "custom_params": submit.params}
    submit.params = "{}"
    monkeypatch.setattr(_shared, "submit_command", submit)
    return sent, submit


def test_two_chinese_names_do_not_share_a_key():
    assert option_key("1", "params#/姓名/default") != option_key("1", "params#/身份/default")


async def test_a_film_becomes_a_connected_stage(page):
    from ComfyTV.api.shared_film import place_film
    sent, _ = page
    out = await place_film(make_film())
    assert out["placed"] == "a new stage card" and out["stage"] == "card-uid" and out["workflow"] == "人名条"
    placed = sent[1][1]
    assert placed["size"] == [704, 1280]
    assert placed["connect"] == [{"node": "shot-uid", "slot": 0, "to_slot": "videos.video0", "added": True}]
    config = wdb.get_workflow_config("custom", "人名条")
    shown = [(i["label"], i["kind"], i.get("ptype")) for i in config["meta"]["custom_io"]["inputs"]]
    assert shown == [("a", "video", None), ("姓名", "text", "TEXT"), ("颜色", "param", "COLOR")]
    assert wdb.get_workflow_for_invoke("custom", "人名条")["api_json"] == make_film()["workflow"]


async def test_the_next_version_updates_the_same_workflow(page, monkeypatch):
    from ComfyTV.api import shared_film
    from ComfyTV.api.shared_film import place_film
    sent, submit = page
    monkeypatch.setattr(shared_film, "broadcast_workflow_event", lambda event, payload: sent.append((event, payload)))
    await place_film(make_film())
    assert [s[0] for s in sent] == ["stages_of_files", "import", "place_stage", "exposed"], "the other tabs read the form once the card has it"
    assert sent[-1][1]["labels"] == ["人名条"]
    sent[:] = [s for s in sent if s[0] in ("stages_of_files", "place_stage")]
    key = option_key("1", "params#/姓名/default")
    submit.params = json.dumps({"items": [{"key": key, "value": "Grace", "base": "Ada"}]})
    out = await place_film(make_film(x=0.8))
    assert sent[4][1]["workflows"] == ["人名条"] and not sent[4][1]["connect"][0]["added"]
    assert out["workflow"] == "人名条" and out["kept_from_the_card"] == {"姓名": "Grace"}
    assert len(wdb.film_workflows("lower")) == 1
    assert wdb.get_workflow_for_invoke("custom", "人名条")["api_json"]["2"]["inputs"]["x"] == 0.8
    out = await place_film(make_film(name="Joan", x=0.8))
    assert "kept_from_the_card" not in out


async def test_the_agent_reads_what_the_card_holds(page, monkeypatch):
    from ComfyTV.api import shared_film
    sent, submit = page
    assert await shared_film.film_values("lower") is None
    await shared_film.place_film(make_film())
    key = option_key("1", "params#/姓名/default")
    card = {"custom_params": json.dumps({"items": [{"key": key, "value": "Grace", "base": "Ada"}]}),
            "linked": {"videos.video0": "b.mp4 [input]"}}

    async def film_card(action, payload, timeout=0):
        assert (action, payload["workflows"]) == ("film_card", ["人名条"])
        return {"card": card}
    monkeypatch.setattr(shared_film._shared, "submit_command", film_card)
    assert await shared_film.film_values("lower") is None, "no page is open"
    monkeypatch.setattr(shared_film, "get_mirror_client_id", lambda: "page")
    assert await shared_film.film_values("lower") == [
        {"node": "2", "input": "src", "value": "b.mp4 [input]"},
        {"node": "1", "input": "params", "value": "Grace", "path": ["姓名", "default"]},
        {"node": "1", "input": "params", "value": "#ff0000", "path": ["accent", "default"]}]
    card["custom_params"], card["linked"] = json.dumps({"items": [{"key": key, "value": "Grace", "base": "Joan"}]}), {}
    held = await shared_film.film_values("lower")
    assert [x["value"] for x in held] == [SHOT, "Ada", "#ff0000"], "a value set over another default is not shown"
    card = None
    assert await shared_film.film_values("lower") is None


async def test_an_empty_place_for_a_picture_is_an_input_of_the_card(page):
    from ComfyTV.api.shared_film import place_film
    film = make_film()
    film["media"].insert(0, {"node": "2", "input": "mark_src", "kind": "video", "label": "Your clip", "value": ""})
    await place_film(film)
    shown = wdb.get_workflow_config("custom", "人名条")["meta"]["custom_io"]["inputs"]
    assert [(i["label"], i["slot"], i["required"]) for i in shown if i["kind"] == "video"] == [("a", 0, False), ("Your clip", 1, False)]
    assert page[0][-1][1]["connect"][0]["to_slot"] == "videos.video0", "ComfyUI has no second input before the first is linked"


async def test_a_film_expanded_by_the_user_stays_and_a_new_workflow_is_made(page, monkeypatch, tmp_path):
    from ComfyTV.api.shared_film import place_film
    await place_film(make_film())
    graph = make_film(name="Joan")["graph"]
    monkeypatch.setattr(wdb.convert, "convert_gui_to_api", lambda gui: {
        "1": {"class_type": "Params", "inputs": {"params": gui["nodes"][0]["widgets_values"][0]}},
        "2": {"class_type": "Clip", "inputs": {"src": SHOT, "x": 0.1}}, "3": {"class_type": "SaveIt", "inputs": {}}})
    expanded = wdb.expand_workflow(wdb.film_workflows("lower")[0]["id"], graph)
    assert expanded["label"] == "人名条-2" and expanded["library_path"] == "ComfyTV/人名条.json"
    name = expanded["meta"]["custom_io"]["inputs"][1]
    assert name["default"] == "Joan"
    assert next(b for b in expanded["bindings"] if b["input_name"] == name["input"])["default"] == "Joan"
    out = await place_film(make_film(x=0.8))
    assert out["workflow"] == "人名条-3" and "人名条-2" in out["earlier_version"]
    kept = page[0][-1][1]["keep"]
    assert kept == [{"key": option_key("1", "params#/姓名/default"), "value": "Joan", "base": "Ada"}]
    assert json.loads((tmp_path / "library" / "ComfyTV" / "人名条.json").read_text(encoding="utf-8")) == graph


async def test_a_copy_the_user_saved_is_never_the_films_own(page):
    from ComfyTV.api.shared_film import place_film
    await place_film(make_film())
    copy = wdb.duplicate_workflow(wdb.film_workflows("lower")[0]["id"], "我的人名条")
    assert "film" not in copy["meta"] and "film_values" not in copy["meta"]
    assert "film" not in wdb.build_preset("custom", "人名条")[0]["meta"]
    held = open(copy["file_path"], encoding="utf-8").read()
    out = await place_film(make_film(x=0.8))
    assert out["workflow"] == "人名条" and open(copy["file_path"], encoding="utf-8").read() == held


async def test_the_workflow_takes_the_films_new_title(page):
    from ComfyTV.api.shared_film import place_film
    await place_film(make_film())
    wid = wdb.film_workflows("lower")[0]["id"]
    wdb.duplicate_workflow(wid, "口播包装")
    out = await place_film({**make_film(), "title": "口播包装", "poster": {"t": 1.25, "url": ""}})
    assert out["workflow"] == "口播包装-2"
    sent = page[0][-1][1]
    assert sent["workflows"] == ["人名条", "口播包装-2"] and sent["title_was"] == "人名条"
    assert [(w["id"], w["label"], w["was"]) for w in wdb.film_workflows("lower")] == [(wid, "口播包装-2", ["人名条"])]
    assert wdb.renamed_to("custom", "人名条") == "口播包装-2"
    assert wdb.get_workflow_config("custom", "口播包装-2")["meta"]["cover"] == 1.25
    assert "film_labels" not in wdb.get_workflow_config("custom", "口播包装")["meta"]
    await place_film({**make_film(), "title": "口播包装"})
    assert wdb.film_workflows("lower")[0]["label"] == "口播包装-2"
    wdb.create_workflow("custom", "人名条", api_json=make_film()["workflow"])
    assert wdb.film_workflows("lower")[0]["was"] == []


def expose_x(label):
    config = wdb.get_workflow_config("custom", label)
    io = config["meta"]["custom_io"]
    return wdb.set_custom_io(config["id"], {**io, "inputs": [*io["inputs"], {
        "node": "2", "input": "x", "kind": "param", "ptype": "FLOAT", "label": "位置", "default": 0.1}]})


async def test_an_input_the_user_exposed_survives_every_new_version(page):
    from ComfyTV.api.shared_film import place_film
    sent, submit = page
    await place_film(make_film())
    expose_x("人名条")
    for x in (0.8, 0.9):
        submit.params = json.dumps({"items": [{"key": "cio_2_x", "value": 0.4, "base": x}]})
        out = await place_film(make_film(x=x))
        assert sent[-1][1]["rebase"] == {"cio_2_x": x} and out["kept_from_the_card"] == {"位置": 0.4}
        shown = wdb.get_workflow_config("custom", "人名条")
        assert [(i["label"], i.get("default")) for i in shown["meta"]["custom_io"]["inputs"]][-1] == ("位置", x)
        assert next(b for b in shown["bindings"] if b["input_name"] == "x")["from"] == "option:cio_2_x"
    submit.params = "{}"
    assert (await place_film(make_film(x=0.9)))["kept_from_the_card"] == {"位置": 0.9}
    without = make_film()
    del without["workflow"]["2"]["inputs"]["x"]
    out = await place_film(without)
    assert out["gone_from_the_card"] == ["位置"] and "kept_from_the_card" not in out


async def test_an_exposed_value_changed_in_the_nodes_stays_on_the_card(page, monkeypatch):
    from ComfyTV.api.shared_film import place_film
    await place_film(make_film())
    expose_x("人名条")
    monkeypatch.setattr(wdb.convert, "convert_gui_to_api", lambda gui: make_film(x=0.6)["workflow"])
    wdb.expand_workflow(wdb.film_workflows("lower")[0]["id"], make_film(x=0.6)["graph"])
    await place_film(make_film(x=0.2))
    assert page[0][-1][1]["keep"] == [{"key": "cio_2_x", "value": 0.6, "base": 0.2}]


def test_keys_stored_by_an_earlier_version_are_kept(reset_db, comfy_nodes, tmp_path):
    api = {"1": {"class_type": "SaveIt", "inputs": {"宽度": 64, "高度": 64}}}
    wdb.create_workflow("custom", "cn", api_json=api)
    stored = {"node": "1", "input": "宽度", "kind": "param", "ptype": "INT", "label": "宽", "default": 64}
    config = wdb.get_workflow_config("custom", "cn")
    wdb.set_custom_io(config["id"], {"inputs": [{**stored, "key": "cio_1"}], "outputs": []})
    again = wdb.set_custom_io(config["id"], {"inputs": [stored, {**stored, "input": "高度"}], "outputs": []})
    assert [i["key"] for i in again["meta"]["custom_io"]["inputs"]] == ["cio_1", "cio_1_高度"]
    assert {b["input_name"]: b["from"] for b in again["bindings"]} == {"宽度": "option:cio_1", "高度": "option:cio_1_高度"}


def test_card_values_reach_the_json_text(sample_runner_ctx):
    io = normalize_custom_io({"inputs": [
        {"node": "1", "input": "params#/姓名/default", "kind": "text", "ptype": "STRING", "default": "Ada"},
        {"node": "1", "input": "params#/accent/default", "kind": "param", "ptype": "COLOR", "default": "#ff0000"}]})
    from ComfyTV.runners.custom_io import bindings_for
    blank = {"cio_1_params_姓名_default": ""}
    for given, ptype, want in (({}, "STRING", "Ada"), ({"cio_1_params_姓名_default": "Grace"}, "STRING", "Grace"),
                               (blank, "STRING", "Ada"), (blank, "TEXT", "")):
        io["inputs"][0]["ptype"] = ptype
        config = {"inputs": {"1": {b["input_name"]: {k: b[k] for k in ("from", "default", "cast")} for b in bindings_for(io)}}}
        workflow = {"1": {"class_type": "Params", "inputs": {"params": PARAMS}}}
        _apply_overrides(workflow, config, _Resolver(config, sample_runner_ctx(options=given)))
        assert json.loads(workflow["1"]["inputs"]["params"])["姓名"]["default"] == want
        assert want != "Ada" or workflow["1"]["inputs"]["params"] == PARAMS


def test_a_curve_widget_does_not_hide_the_other_values(comfy_nodes):
    class Keys:
        OUTPUT_NODE = True

        @classmethod
        def INPUT_TYPES(cls):
            return {"required": {"keys": ("STRING", {"default": "0: 0"}),
                                 "curve": ("CURVE", {"default": {"points": []}, "socketless": True}),
                                 "times": ("STRING", {"default": ""})}}
    comfy_nodes.NODE_CLASS_MAPPINGS["Keys"] = Keys
    curve = {"points": [[0, 0], [1, 1]]}
    api = wdb.convert_gui_to_api({"nodes": [
        {"id": 1, "type": "Keys", "inputs": [], "outputs": [], "mode": 0, "widgets_values": ["0: 5", curve, "[1]"]}], "links": []})
    assert api["1"]["inputs"] == {"keys": "0: 5", "curve": curve, "times": "[1]"}


async def test_a_field_reaches_the_card_with_its_choices_limits_and_section(page):
    from ComfyTV.api.shared_film import place_film
    film = make_film()
    at = {"node": "1", "input": "params"}
    film["fields"] = [
        {"name": "look", "type": "string", "label": "配色", "value": "夜", "options": ["日", "夜"], "path": ["look", "default"], "part": "片头", **at},
        {"name": "size", "type": "number", "label": "倍数", "value": 2, "options": [1, 2], "path": ["size", "default"], "part": "片头", **at},
        {"name": "share", "type": "int", "label": "占比", "value": 40, "min": 0, "max": 100, "step": 5, "path": ["share", "default"], **at}]
    await place_film(film)
    look, size, share = wdb.get_workflow_config("custom", "人名条")["meta"]["custom_io"]["inputs"][1:]
    assert (look["kind"], look["ptype"], look["props"], look["group"]) == ("param", "COMBO", {"values": ["日", "夜"]}, "片头")
    assert (size["ptype"], size["props"]) == ("FLOAT", {"values": [1, 2]})
    assert (share["props"], "group" in share) == ({"min": 0, "max": 100, "step": 5}, False)


async def test_a_film_that_saves_a_picture_gets_a_picture_card(page):
    from ComfyTV.api.shared_film import place_film
    film = make_film()
    film["workflow"]["4"] = {"class_type": "SaveImage", "inputs": {"images": ["2", 0]}}

    def shown():
        return [(o["node"], o["kind"]) for o in wdb.get_workflow_config("custom", "人名条")["meta"]["custom_io"]["outputs"]]
    out = await place_film(film)
    assert shown() == [("4", "image")] and "shows the picture" in out["next"]
    await place_film(film)
    assert shown() == [("4", "image")]


async def test_a_video_card_stays_a_video_card_when_the_film_saves_a_picture_too(page):
    from ComfyTV.api.shared_film import place_film
    await place_film(make_film())
    film = make_film(x=0.8)
    film["workflow"]["4"] = {"class_type": "SaveImage", "inputs": {"images": ["2", 0]}}
    out = await place_film(film)
    outputs = wdb.get_workflow_config("custom", "人名条")["meta"]["custom_io"]["outputs"]
    assert [(o["node"], o["kind"]) for o in outputs] == [("3", "video")] and "picture" in out
