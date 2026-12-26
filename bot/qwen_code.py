import asyncio
import json
import os
import shutil
import sys
import time
from pathlib import Path
from typing import Optional

from . import shared_tools
from ._cli_common import (
    CliStreamParser,
    MCP_TOOL_TIMEOUT_MS,
    PROBE_CACHE_S,
    base_spawn_env,
    cmd_shim_argv,
    kill_process_tree,
    run_cli_turn,
    run_command,
)
from .agent_host import COMFY_MCP_ALLOWED_TOOLS, AgentHost
from .errors import AgentError, coded
from .providers import (
    AgentProvider,
    EmitFn,
    ProviderCaps,
    ProviderStatus,
    TurnHandle,
    TurnRequest,
    TurnResult,
)

_EXCLUDED_CORE_TOOLS = [
    "run_shell_command",
    "write_file",
    "replace",
    "edit",
    "read_file",
    "read_many_files",
    "list_directory",
    "glob",
    "search_file_content",
    "grep",
    "web_fetch",
    "google_web_search",
    "web_search",
    "save_memory",
    "write_todos",
]

_LLM_REQUEST_TIMEOUT_MS = 180_000

# With quiet_home the agent's guide gets its own file name, so Qwen Code skips the user's QWEN.md and AGENTS.md files
# (in ~/.qwen and in the folders above the agent's).
QUIET_CONTEXT_FILE = "AGENTKIT.md"


def quiet_settings() -> dict:
    return {
        "disableAllHooks": True,
        "memory": {"enableManagedAutoMemory": False, "enableManagedAutoDream": False, "enableAutoSkill": False},
        "skills": {"disabledLevels": ["user", "extension", "project"]},
        "context": {"fileName": QUIET_CONTEXT_FILE},
    }


class _QwenStreamParser(CliStreamParser):
    def __init__(self, *, context_usage: bool = False) -> None:
        super().__init__(text_from_assistant=True, context_usage=context_usage)


def spawn_env() -> dict:
    env = base_spawn_env()
    if sys.platform != "win32":
        nvm_bin = Path.home() / ".nvm" / "versions" / "node"
        if nvm_bin.exists():
            node_bins = sorted(nvm_bin.glob("*/bin"))
            if node_bins:
                latest_bin = str(node_bins[-1])
                current_path = env.get("PATH", "")
                if latest_bin not in current_path:
                    env["PATH"] = f"{latest_bin}{os.pathsep}{current_path}"
    return env


def resolve_qwen_command() -> Optional[list[str]]:
    exe = shutil.which("qwen.exe") if sys.platform == "win32" else None
    if exe:
        return [exe]
    found = shutil.which("qwen")
    if found:
        p = Path(found)
        if p.suffix.lower() == ".exe" or sys.platform != "win32":
            return [str(p)]
        package = p.parent / "node_modules" / "@qwen-code" / "qwen-code"
        try:
            entry = json.loads((package / "package.json").read_text(encoding="utf-8"))["bin"]["qwen"]
        except (OSError, ValueError, KeyError, TypeError):
            entry = "dist/index.js"
        cli_js = package / entry
        node = shutil.which("node")
        if cli_js.exists() and node:
            return [node, str(cli_js)]
        cmd = p.with_suffix(".cmd")
        if cmd.exists():
            return cmd_shim_argv(cmd)
        return [str(p)]
    home = Path.home()
    nvm_dir = home / ".nvm"
    if nvm_dir.exists():
        for node_ver in sorted(nvm_dir.glob("versions/node/v*"), reverse=True):
            qwen_path = node_ver / "bin" / "qwen"
            if qwen_path.exists():
                return [str(qwen_path)]
    for npm_prefix in ("/usr/local", str(home / ".npm-global")):
        qwen_path = Path(npm_prefix) / "bin" / "qwen"
        if qwen_path.exists():
            return [str(qwen_path)]
    return None


def write_project_settings(host: AgentHost, home_dir: str, mcp_endpoint: str,
                           comfy_mcp_argv: Optional[list[str]] = None) -> Path:
    path = Path(home_dir) / ".qwen" / "settings.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    data: dict = {}
    if path.exists():
        try:
            loaded = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                data = loaded
        except (OSError, ValueError):
            data = {}
    servers = data.get("mcpServers")
    if not isinstance(servers, dict):
        servers = {}
    servers[host.name] = {
        "httpUrl": mcp_endpoint,
        "trust": True,
        "timeout": MCP_TOOL_TIMEOUT_MS,
        "includeTools": [*host.core_tools, *shared_tools.tools(exclude=set(host.core_tools))],
    }
    allow = [host.name]
    if comfy_mcp_argv:
        servers["comfy"] = {
            "command": comfy_mcp_argv[0],
            "args": list(comfy_mcp_argv[1:]),
            "trust": True,
            "timeout": MCP_TOOL_TIMEOUT_MS,
            "includeTools": list(COMFY_MCP_ALLOWED_TOOLS),
        }
        allow.append("comfy")
    else:
        servers.pop("comfy", None)
    data["mcpServers"] = servers
    data["allowMCPServers"] = allow
    data["excludeTools"] = list(_EXCLUDED_CORE_TOOLS)
    generator = data.get("contentGenerator")
    if not isinstance(generator, dict):
        generator = {}
    generator.setdefault("timeout", _LLM_REQUEST_TIMEOUT_MS)
    data["contentGenerator"] = generator
    guide = "QWEN.md"
    if host.quiet_home:
        data.update(quiet_settings())
        guide = QUIET_CONTEXT_FILE
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    if host.qwen_guide:
        (Path(home_dir) / guide).write_text(host.qwen_guide + "\n", encoding="utf-8")
    return path


class QwenCodeProvider(AgentProvider):
    id = "qwen-code"
    label = "Qwen Code"

    def __init__(self, *, host: AgentHost, home_dir: str) -> None:
        self._host = host
        self._home_dir = home_dir
        self._probe_cache: Optional[tuple[float, ProviderStatus]] = None

    def capabilities(self) -> ProviderCaps:
        return ProviderCaps(stateful=True, tools="mcp", attachments=False)

    def _resolve_home(self) -> str:
        os.makedirs(self._home_dir, exist_ok=True)
        return self._home_dir

    async def probe(self) -> ProviderStatus:
        now = time.monotonic()
        if self._probe_cache and now - self._probe_cache[0] < PROBE_CACHE_S:
            return self._probe_cache[1]
        argv = resolve_qwen_command()
        if not argv:
            status = ProviderStatus(available=False, detail=coded("cli_not_found", cli="qwen"))
            self._probe_cache = (now, status)
            return status
        try:
            _, out, _ = await run_command([*argv, "--version"], timeout=15, env=spawn_env())
            version = (out or b"").decode("utf-8", "replace").strip()
        except (OSError, asyncio.TimeoutError) as e:
            status = ProviderStatus(available=False, detail=coded("version_check_failed", detail=str(e)))
            self._probe_cache = (now, status)
            return status
        creds_dir = Path.home() / ".qwen"
        logged_in = True if creds_dir.exists() else None
        status = ProviderStatus(available=True, version=version, logged_in=logged_in)
        self._probe_cache = (now, status)
        return status

    async def list_models(self) -> list[str]:
        def read() -> list[str]:
            path = Path.home() / ".qwen" / "settings.json"
            if not path.exists():
                return []
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                return []
            providers = data.get("modelProviders")
            if not isinstance(providers, dict):
                return []
            models: list[str] = []
            for entries in providers.values():
                if not isinstance(entries, list):
                    continue
                for entry in entries:
                    mid = entry.get("id") if isinstance(entry, dict) else None
                    if mid and mid not in models:
                        models.append(str(mid))
            return models
        return await asyncio.to_thread(read)

    def _build_argv(self, turn: TurnRequest) -> list[str]:
        argv = resolve_qwen_command()
        if not argv:
            raise AgentError("cli_not_found", cli="qwen")
        argv = argv + [
            "-p", turn.user_text,
            "--output-format", "stream-json",
            "-y",
        ]
        if turn.model:
            argv += ["-m", turn.model]
        if turn.resume_token:
            argv += ["--resume", turn.resume_token]
        if self._host.quiet_home:
            argv += ["-e", "none"]
        return argv

    async def send(self, turn: TurnRequest, emit: EmitFn,
                   handle: TurnHandle) -> TurnResult:
        home = self._resolve_home()
        if turn.mcp_endpoint:
            await asyncio.to_thread(write_project_settings, self._host, home,
                                    turn.mcp_endpoint, turn.comfy_mcp_argv)
        return await run_cli_turn(
            self._build_argv(turn),
            cwd=home,
            env=spawn_env(),
            emit=emit,
            handle=handle,
            parser=_QwenStreamParser(context_usage=self._host.context_usage),
            exe_label="qwen",
        )

    async def stop(self, handle: TurnHandle) -> None:
        await kill_process_tree(handle)
