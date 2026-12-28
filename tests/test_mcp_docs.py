import re
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
BOT_ONLY = {"ask_user", "remember", "run_subagents"}


def test_mcp_docs_list_every_tool_and_the_right_count():
    from ComfyTV.api.mcp_tools import TOOLS
    public = set(TOOLS) - BOT_ONLY
    for doc in ("docs/mcp.md", "docs/mcp.zh.md"):
        text = (REPO / doc).read_text(encoding="utf-8")
        assert re.search(rf"\b{len(public)} (tools|个工具)", text), doc
        documented = set()
        for cell in re.findall(r"^\| ([^|]+) \|", text, re.M):
            for name in re.findall(r"`([a-z_/]+)`", cell):
                head, *rest = name.split("/")
                prefix = head.rsplit("_", 1)[0] + "_" if rest and "_" in head else ""
                documented.update([head] + [r if r.startswith(prefix) else prefix + r for r in rest])
        assert public <= documented, (doc, sorted(public - documented))
