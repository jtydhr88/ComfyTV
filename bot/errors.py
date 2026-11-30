from typing import Any, Optional

# Every user-facing error the kit raises has a stable code. The English text is the fallback; a product can map the
# code and its params to its own wording. Templates name the params each code carries.
MESSAGES: dict[str, str] = {
    "cli_not_found": "{cli} executable not found",
    "cli_failed": "{cli} exited with code {exit_code}",
    "agent_error": "{detail}",
    "turn_idle_timeout": "turn timed out (no activity for {minutes} minutes)",
    "turn_max_timeout": "turn timed out (turn exceeded the {hours}h hard cap)",
    "agent_no_images": "{agent} cannot take images; pick another agent or remove the references",
    "attachment_not_image": "{agent} only accepts image attachments; this one is {mime}.",
    "model_no_images": "The selected {agent} model does not accept images. Remove the attachment or pick another model.",
    "agent_start_failed": "could not start {agent}: {detail}",
    "agent_no_session": "{agent} returned no session id",
    "agent_failed": "{agent}: {detail}",
    "stop_max_tokens": "{agent} stopped at the output token limit for this turn.",
    "stop_refusal": "{agent} declined to continue this turn.",
    "stop_max_requests": "{agent} stopped after the maximum number of model requests.",
    "hermes_not_found": "hermes was not found on PATH. Install Hermes Agent on this machine, or set the Hermes SSH "
                        "host to use it on another machine.",
    "hermes_bad_profile": "The Hermes profile name {profile!r} is not valid; use lowercase letters, digits, - and _.",
    "hermes_bad_ssh_host": "The Hermes SSH host {host!r} is not valid; it cannot start with -.",
    "ssh_not_found": "ssh was not found on PATH; it is needed to reach Hermes on {host}",
    "dsh_not_found": "dsh was not found on PATH. Use \"Manage dsh Command…\" in the DeepSeek Harness app, or "
                     "`npm install -g @deepseek-ai/dsh`.",
    "dsh_profile_failed": "could not create the {profile} profile: {detail}",
    "dsh_model_gone": "The saved DeepSeek Harness model is no longer offered. Pick a model again.",
    "dsh_no_account_model": "No DeepSeek account model is available. Sign in to the DeepSeek Harness app, or pick an "
                            "API-key model in the model menu.",
    "codebuddy_not_found": "CodeBuddy Code was not found. Install it with the installer from the CodeBuddy Code "
                           "docs, or with `npm install -g @tencent-ai/codebuddy-code`.",
    "codebuddy_login": "CodeBuddy is not signed in. Run `codebuddy` in a terminal and sign in with /login.",
    "opencode_not_found": "OpenCode was not found. Install it with `npm install -g opencode-ai` or the installer "
                          "from opencode.ai.",
    "opencode_login": "OpenCode has no model to use. Run `opencode auth login` in a terminal, or connect a "
                      "provider in OpenCode.",
    "opencode_model_gone": "The saved OpenCode model is no longer offered. Pick a model again.",
    "antigravity_not_found": "The Antigravity CLI (`agy`) was not found. Install it from antigravity.google, or with "
                             "`winget install Google.AntigravityCLI` on Windows.",
    "antigravity_login": "Antigravity is not signed in. Run `agy acp --login` in a terminal, or open `agy` and "
                         "sign in.",
    "antigravity_model_gone": "The saved Antigravity model is no longer offered. Pick a model again.",
    "antigravity_tools_failed": "Antigravity could not be given the tools of this chat: {detail}",
    "antigravity_agent_fallback": "Antigravity did not load the restricted agent of this chat, so the turn was "
                                  "stopped before it started.",
    "antigravity_agent_broken": "Antigravity could not set up its agent: {detail}",
    "antigravity_unexpected_tool": "Antigravity tried to use a tool it is not allowed to use here ({tool}), so the "
                                   "turn was stopped.",
    "local_llm_no_endpoint": "no Local LLM endpoint configured — set the endpoint URL in {settings}",
    "local_llm_no_model": "no model available on the Local LLM endpoint",
    "local_llm_too_many_steps": "too many tool-call iterations",
    "local_llm_failed": "{detail}",
    "local_llm_probe_no_endpoint": "no endpoint configured — set the Local LLM endpoint URL in {settings}",
    "local_llm_probe_no_models": "the endpoint is up but reports no models — load a model first",
    "local_llm_unreachable": "{detail}",
    "compact_empty": "the agent returned an empty summary",
    "compact_stopped": "stopped",
    "version_check_failed": "version check failed: {detail}",
}


class CodedText(str):
    """An English message that also carries a stable code and its parameters; it behaves as a plain string."""

    code: str = ""
    params: dict = {}

    def __new__(cls, message: str, code: str = "", params: Optional[dict] = None) -> "CodedText":
        text = super().__new__(cls, message)
        text.code = code
        text.params = params or {}
        return text

    def __reduce__(self):
        return CodedText, (str(self), self.code, dict(self.params))


class AgentError(RuntimeError):
    def __init__(self, code: str, message: str = "", **params: Any) -> None:
        self.message = coded(code, message, **params)
        super().__init__(str(self.message))
        self.code = code
        self.params = params


def coded(code: str, message: str = "", **params: Any) -> CodedText:
    if not message:
        message = MESSAGES[code].format(**params)
    return CodedText(message, code, params)


def code_of(value: Any) -> tuple[str, dict]:
    """The code and params of a CodedText or AgentError, or ("", {}) for anything else."""
    code = getattr(value, "code", "")
    params = getattr(value, "params", {})
    if isinstance(code, str) and code:
        return code, dict(params) if isinstance(params, dict) else {}
    return "", {}
