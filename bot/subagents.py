from typing import Callable

from .turns import SUBAGENT_REPLY_MAX, TurnRunner

SUBAGENT_MAX = 4


def parse_tasks(args: dict, max_agents: int = SUBAGENT_MAX) -> list[dict]:
    raw = args.get("agents") if isinstance(args.get("agents"), list) else []
    tasks = [{"name": str(a.get("name") or ""), "task": str(a.get("task") or "").strip()}
             for a in raw if isinstance(a, dict) and str(a.get("task") or "").strip()]
    if not 1 <= len(tasks) <= max_agents:
        raise ValueError(f"agents must list 1 to {max_agents} tasks")
    return tasks


def subagent_tool(runner: TurnRunner, chat_id: Callable[[], str], *, guide: str, label: str,
                  max_agents: int = SUBAGENT_MAX, reply_max: int = SUBAGENT_REPLY_MAX) -> dict:
    async def run_subagents(args: dict) -> dict:
        current = chat_id()
        if not current or current not in runner.active:
            raise ValueError(f"run_subagents is only available inside a {label} Agent turn")
        tasks = parse_tasks(args, max_agents)
        return {"agents": await runner.run_subagents(current, tasks, guide=guide, reply_max=reply_max)}

    return {
        "description": (
            f"Hand independent parts of the work to up to {max_agents} sub-agents that run in parallel, each a "
            f"fresh session of the same agent with the same {label} tools: for example one sub-agent per "
            "character sheet or per scene. Each task must be self-contained (ids, prompts, what to deliver), "
            "because a sub-agent does not see this chat. Blocks until all finish and returns each one's status, "
            "report and the tools it used; check their results before reporting them."),
        "inputSchema": {
            "type": "object",
            "properties": {"agents": {"type": "array", "items": {
                "type": "object",
                "properties": {"name": {"type": "string"}, "task": {"type": "string"}},
                "required": ["task"],
                "additionalProperties": False,
            }}},
            "required": ["agents"],
            "additionalProperties": False,
        },
        "handler": run_subagents,
    }
