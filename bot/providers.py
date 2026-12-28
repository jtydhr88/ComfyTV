import time
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable, Optional


@dataclass
class ProviderStatus:
    available: bool
    version: str = ""
    logged_in: Optional[bool] = None
    detail: str = ""


@dataclass
class ProviderCaps:
    stateful: bool = True
    tools: str = "mcp"
    attachments: bool = True
    context_window: int = 0


@dataclass
class TurnRequest:
    chat_id: str
    user_text: str
    resume_token: Optional[str] = None
    history: Optional[list[dict]] = None
    mcp_endpoint: str = ""
    allowed_tools: list[str] = field(default_factory=list)
    attachments: list[dict] = field(default_factory=list)
    model: str = ""
    comfy_mcp_argv: list[str] = field(default_factory=list)
    web_search: bool = False


@dataclass
class BotEvent:
    t: str
    text: str = ""
    name: str = ""
    input: Optional[dict] = None
    detail: str = ""
    id: str = ""
    is_error: bool = False


@dataclass
class TurnResult:
    resume_token: Optional[str] = None
    error: str = ""
    aborted: bool = False
    usage: Optional[dict] = None


class TurnHandle:
    def __init__(self) -> None:
        self.process: Any = None
        self.stop_requested = False
        self.touch()

    def touch(self) -> None:
        self.last_activity = time.monotonic()

    def idle_s(self) -> float:
        return time.monotonic() - self.last_activity


EmitFn = Callable[[BotEvent], Awaitable[None]]


class AgentProvider(ABC):
    id: str = ""
    label: str = ""
    supports_branch: bool = True

    @abstractmethod
    async def probe(self) -> ProviderStatus: ...

    @abstractmethod
    def capabilities(self) -> ProviderCaps: ...

    async def list_models(self) -> list[str]:
        return []

    def model_options(self) -> list[dict]:
        return []

    @abstractmethod
    async def send(self, turn: TurnRequest, emit: EmitFn,
                   handle: TurnHandle) -> TurnResult: ...

    @abstractmethod
    async def stop(self, handle: TurnHandle) -> None: ...


_REGISTRY: dict[str, AgentProvider] = {}


def register_provider(provider: AgentProvider) -> None:
    _REGISTRY[provider.id] = provider


def get_provider(provider_id: str) -> Optional[AgentProvider]:
    return _REGISTRY.get(provider_id)


def list_providers() -> list[AgentProvider]:
    return list(_REGISTRY.values())
