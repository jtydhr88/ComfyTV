from datetime import datetime, timezone


def test_tool_times_are_in_the_time_zone_of_this_computer():
    from ComfyTV.api.mcp_tools._local_time import local_times
    utc = datetime(2026, 12, 26, 3, 55, 7, 123, tzinfo=timezone.utc)
    want = utc.astimezone().isoformat(timespec="seconds")
    got = local_times({"output": {"created_at": utc.replace(tzinfo=None).isoformat(), "id": 1},
                       "rows": [{"updated_at": utc.isoformat(), "latest_output_at": None, "looked_at": "soon"}]})
    assert got == {"output": {"created_at": want, "id": 1},
                   "rows": [{"updated_at": want, "latest_output_at": None, "looked_at": "soon"}]}


async def test_every_tool_answers_in_local_time():
    from ComfyTV.api.mcp_tools import TOOLS
    from ComfyTV.api.mcp_tools._local_time import in_local_time

    async def handler(args):
        return {"created_at": args["at"]}
    out = await in_local_time({"handler": handler})["handler"]({"at": "2026-12-26T03:55:07"})
    assert datetime.fromisoformat(out["created_at"]).utcoffset() is not None
    assert all(spec["handler"].__qualname__.startswith("in_local_time") for spec in TOOLS.values())


def test_a_local_time_selects_outputs_by_the_moment_it_names():
    from ComfyTV.storage.outputs import parse_output_since
    assert parse_output_since("2026-12-25T22:55:07-05:00").isoformat() == "2026-12-26T03:55:07+00:00"
