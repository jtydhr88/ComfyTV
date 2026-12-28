**English** | [简体中文](bot.zh.md)

# ComfyTV Bot

> A chat agent docked beside your canvas: describe what you want, and it builds nodes, runs workflows, waits for renders, looks at the results and iterates — powered by your locally installed agent CLI, with no API keys stored anywhere.

## What it is

The **ComfyTV Bot** is a panel docked to the right of the canvas — open it with the agent button at the top right of the workflow tabs. The panel is the one the ComfyUI frontend ships for its cloud agent, vendored into ComfyTV (see `src/agent/native/UPSTREAM`) and wired to ComfyTV's own local agent backend. Every message you send spawns an agent turn that can use the full [ComfyTV MCP toolset](mcp.md) — and *only* that toolset: it can read and edit your canvas, run stages, inspect images, and manage your library, but it has no shell, no file system access, and no other tools.

Typical asks:

- *"Add an image stage with Z-Image Turbo, prompt a neon cat at night, 16:9, and run it."*
- *"Use that image as the reference for a 5-second image-to-video, wait for it, and QC the first frame."*
- *"Here's my song and its timed lyrics — trim it into sections and build an audio-driven MV section by section."*
- *"Look at my canvas and tell me why the video stage failed."*
- *"Open the Director timeline and re-take clip 3 with a slower camera."*
- *"I just linked a new workflow — bind seed, width and height for me."*

## Films made with code

With [ComfyUI-Code2Video](https://github.com/jtydhr88/ComfyUI-Code2Video) installed, the bot also makes films from code and puts them on the canvas as stage cards. It uses Code2Video when your request fits one of these:

- It says "code", "Code2Video" or "c2v", in any language: "make a 10 second opener with code".
- It needs what a video generation model cannot give: exact words, numbers and layout, charts from your data, motion on the beat of a track or on spoken words, motion graphics and animated titles over your own footage, or a film whose texts, colors and numbers you change later and render again.
- It asks for an effect that comes with Code2Video, such as type that animates letter by letter or shapes that melt into one another.

Other requests, such as "a video of a cat on the beach", may go to a video generation model. Add "with Code2Video" to choose it yourself.

## Sub-agents

The **Sub-agents** switch at the message box is off by default. Turn it on and the bot can split a task with independent parts (one per character, scene or shot) among up to 4 sub-agents that work at the same time on the same canvas; the chat lists what each one does. It is faster for such tasks and uses more of your agent quota. The switch applies to the messages you send from then on and is remembered in this browser.

## No API keys, by design

The bot does not talk to any cloud model API directly and ComfyTV never stores a key. Instead it drives an **agent CLI already installed on your machine** using that CLI's own login — or, with the Local LLM and ComfyUI LLM providers, a **model running on your own hardware**. Ten providers ship today:

| Provider | Install | Sign in | Attachments |
| --- | --- | --- | --- |
| [Claude Code](https://claude.com/claude-code) | `npm install -g @anthropic-ai/claude-code` | run `claude`, log in once | images / video / audio |
| [Codex](https://developers.openai.com/codex) | `npm install -g @openai/codex` | `codex login` | images / video / audio |
| [Qwen Code](https://qwenlm.github.io/qwen-code-docs/) | official install script (see its docs) | run `qwen`, then `/auth` | not yet |
| DeepSeek Harness | `dsh` (DeepSeek Harness command line) | sign in inside the DeepSeek Harness app | images, on vision models |
| [Hermes](https://github.com/NousResearch/hermes-agent) | Hermes Agent on this machine or another one | configure a model in Hermes (`hermes setup`) | images, on vision models |
| [CodeBuddy](https://www.workbuddy.ai/docs/cli/installation) | CodeBuddy Code, the engine of WorkBuddy: its installer or `npm install -g @tencent-ai/codebuddy-code` | run `codebuddy`, then `/login` | images |
| [OpenCode](https://opencode.ai) | `npm install -g opencode-ai`, or the installer from opencode.ai | `opencode auth login`, or connect a provider in OpenCode | images, on vision models |
| [Antigravity](https://antigravity.google) | the Antigravity CLI (`agy`) | `agy acp --login` | images |
| Local LLM | any OpenAI-compatible local server | none — set the endpoint URL in Settings | not yet |
| ComfyUI LLM | a Qwen3- or Gemma-family checkpoint in `models/text_encoders` | none | not yet |

Prerequisites:

1. Install at least one agent CLI and sign in once — or run a local model server and set its URL in Settings.
2. In ComfyTV **Settings → Agent & MCP**, enable **MCP server** and then **ComfyTV Bot** (the bot requires MCP — it's how the agent reaches your canvas).

The bar above the chat picks the engine (and, per engine, the model) for new chats; a chat keeps the engine it started with, so switching the engine starts a new chat. A red dot on the engine chip means it is not installed or not signed in — hover it for the reason.

Provider isolation is per-engine: Claude Code runs with a strict per-turn MCP config and a tool whitelist; Codex runs `codex exec` sandboxed to the bot's working directory with shell and web search disabled, every MCP server except ComfyTV's turned off, and its localhost canvas-tool approvals routed through Codex's automatic reviewer (headless runs cannot prompt); Qwen Code runs against a project-scoped `.qwen/settings.json` inside the bot's working directory (ComfyTV MCP server only, built-in shell/file tools excluded); DeepSeek Harness runs `dsh` in ACP mode with a dedicated profile whose built-in tools are all disabled; Hermes runs in ACP mode and keeps its own skills, memory and tools; CodeBuddy runs in ACP mode with its built-in tools removed; OpenCode runs in ACP mode with a per-turn permission config that denies its built-in tools; Antigravity runs in ACP mode with a config folder per chat and a custom agent whose only tools are ComfyTV's — your global CLI configuration and the app's own settings are never touched.

## Codex model menu

With Codex selected, the model menu lists visible model IDs from Codex's local cached catalog, when available. If that catalog is unavailable, it falls back to the existing configured model or the manual model input.

**Dot** is an optional ComfyTV assistant preset in that same menu. It uses the existing Codex CLI and its configured default model, with a short task-execution prompt. It is not a separate OpenAI model, a personal ChatGPT Dot, or a separate quota. Selecting a normal model keeps the original Codex behavior. This preset does not add credentials, external endpoints, filesystem access, or MCP permissions. Attachments use the existing Codex path (video is presented as sampled frames).

## Local LLM provider

The Local LLM provider needs no agent CLI at all: ComfyTV runs the agent loop itself against any OpenAI-compatible endpoint — LM Studio, llama.cpp's `llama-server`, vLLM, Ollama and friends. Point **Settings → Agent & MCP → Local LLM endpoint** at the server's base URL (e.g. `http://127.0.0.1:1234/v1`); the model dropdown suggestions come straight from the endpoint's `/models` list. Keyless local endpoints only — consistent with the no-stored-keys rule (a `COMFYTV_LOCAL_LLM_API_KEY` environment variable is honoured for LAN servers that insist on a token, but nothing is ever stored).

Details worth knowing:

- Conversations replay from ComfyTV's own transcript (the endpoint holds no session), so history survives server restarts.
- The bot exposes the core canvas toolset (build / run / wait / look) rather than all tools — small local models drown in the full catalog.
- `wait_stage` is looped provider-side, so the model is only consulted when the render actually finishes.
- If the [LM Studio](https://lmstudio.ai) `lms` CLI is present, the driver model is unloaded from VRAM while a render runs and reloaded afterwards — on a single-GPU machine the canvas gets the whole card during generation.

## ComfyUI LLM provider

The ComfyUI LLM provider goes one step further: no external server either — inference runs **inside ComfyUI itself**, on the same text-encoder stack the core `TextGenerate` node uses. Drop a generation-capable Qwen3- or Gemma-family checkpoint (e.g. Qwen3 8B, or the Gemma 3/4 encoders LTX2 already uses) into `models/text_encoders` and the provider appears; pick the checkpoint under **Settings → Agent & MCP → ComfyUI LLM model** (blank = first found). Qwen3 has native tool-calling training and is the best driver; Gemma follows the same convention by instruction.

Compared to the Local LLM provider:

- Nothing to install or configure — no endpoint URL, no server process.
- VRAM is arbitrated by ComfyUI's model management: while a render runs, the LLM is offloaded automatically and reloaded on the next turn. No `lms`-style juggling.
- Tool calls use the Hermes convention Qwen3 was trained on (`<tool_call>` blocks), rendered and parsed by ComfyTV.
- Turns are served one at a time from an OpenAI-compatible shim at `/api/comfytv/llm/v1` (non-streaming) — other local apps on your machine may point at it too while the bot is enabled.

## DeepSeek Harness provider

Each turn starts `dsh` (the DeepSeek Harness command line) in ACP mode and uses its own login; ComfyTV never reads or stores credentials. The model list includes the models of the providers you added in your other DeepSeek Harness profiles.

Setup:

1. Install the DeepSeek Harness desktop app and sign in to your DeepSeek account.
2. Put `dsh` on PATH: **Manage dsh Command…** in the app menu, or `npm install -g @deepseek-ai/dsh`.

- **Model and billing**: every entry in the model menu says whether it bills the **desktop account** or the **API key**. Blank uses the first desktop-account model and never falls back to the API key. The list appears after the first chat turn.
- **Tools**: all Harness built-in tools (shell, files, web, sub-agents, …) are disabled; only ComfyTV MCP tools are callable.
- **Sessions**: each chat has one Harness session and survives a ComfyTV restart. ACP cannot fork, so these chats cannot be branched. Deleting a ComfyTV chat does not delete the Harness session.
- **Attachments**: images only, and only when the selected model accepts them; current DeepSeek models do not, so the turn is refused before it is sent.
- **Files**: working directories live under ComfyUI's user directory in `comfytv/bot-home-deepseek-harness/chats/<chat id>`; a dedicated profile is created at `~/.dsh/profiles/comfytv-acp` on first use.

## Hermes provider

Each turn starts `hermes acp` once. The model, skills and memory come from Hermes's own configuration; ComfyTV never reads or stores credentials.

- **Where it runs**: with **Hermes SSH host** blank, ComfyTV runs `hermes` from this machine's PATH. Set a host alias or `user@host` to run it on that machine over `ssh` (key login only; the remote side finds `hermes` through a login shell). Each turn opens a reverse tunnel (`ssh -R`) so Hermes reaches this machine's ComfyTV MCP — ComfyUI does not need to listen on the LAN.
- **Dedicated profile**: ComfyTV runs `hermes -p <profile> acp`, with `comfytv` as the default profile name. Hermes's terminal, file and code-execution tools cannot be turned off in ACP mode, so give ComfyTV its own profile with no sudo password and a network-less docker terminal:

  ```
  hermes profile create comfytv --no-skills --no-alias
  hermes -p comfytv config set terminal.backend docker
  ```

  Then add `docker_network: false` under `terminal:` in `~/.hermes/profiles/comfytv/config.yaml` and configure the model as needed. Hermes's commands then run only inside the container, away from the host's services and your main profile's configuration.
- **Model**: blank uses the model configured in Hermes; the model list appears after the first chat.
- **Tools**: Hermes keeps its built-in tools (terminal, files, browser and so on); they act on the machine Hermes runs on. Each new session starts by telling Hermes that the canvas is reachable only through the ComfyTV MCP tools, not through its terminal or local services. Dangerous actions that ask for approval are always rejected.
- **Sessions**: each chat maps to one Hermes session and survives ComfyTV restarts. Chats cannot be branched. Deleting a ComfyTV chat leaves the Hermes session in place.
- **Attachments**: images only; whether they are understood depends on Hermes's current model.

## CodeBuddy provider

Each turn starts `codebuddy` (CodeBuddy Code, the command-line engine of Tencent's WorkBuddy) in ACP mode and uses its own login; ComfyTV never reads or stores credentials.

Setup:

1. Install CodeBuddy Code with the installer from its docs, or `npm install -g @tencent-ai/codebuddy-code`.
2. Run `codebuddy` in a terminal once and sign in with `/login`. It is the same account and credits as WorkBuddy.

- **Model and billing**: the model menu lists the account's models with their credit rate. Blank uses the model selected in CodeBuddy. The list appears after the first chat turn.
- **Tools**: CodeBuddy's built-in tools (shell, files, web, sub-agents, …) are removed; only ComfyTV MCP tools are callable.
- **Sessions**: each chat has one CodeBuddy session and survives a ComfyTV restart. ACP cannot fork, so these chats cannot be branched.
- **Attachments**: images.
- **Files**: the working directory is `comfytv/bot-home-codebuddy` under ComfyUI's user directory.

## OpenCode provider

Each turn starts `opencode` in ACP mode and uses OpenCode's own login and providers; ComfyTV never reads or stores credentials. The 1.x and 2.x lines of OpenCode both work.

Setup:

1. Install OpenCode with `npm install -g opencode-ai` or the installer from opencode.ai, so `opencode` is on PATH.
2. Run `opencode auth login` in a terminal, or connect a provider in OpenCode.

- **Model and billing**: the model menu lists every model of your OpenCode setup, grouped by provider, including the providers in your own OpenCode config. Blank uses the model selected in OpenCode. Billing follows the provider behind the model.
- **Tools**: OpenCode's built-in tools (shell, files, web, sub-agents, …) are denied for the turn; only ComfyTV MCP tools are callable.
- **Sessions**: each chat has one OpenCode session and survives a ComfyTV restart. ACP cannot fork, so these chats cannot be branched.
- **Attachments**: images, on vision models.
- **Errors**: a provider error (quota, network, key) ends the turn at once with the provider's message.
- **Files**: the working directory is `comfytv/bot-home-opencode` under ComfyUI's user directory.

## Antigravity provider

Each turn starts Google's Antigravity CLI (`agy`) in ACP mode and uses its own Google sign-in; ComfyTV never reads or stores credentials.

Setup:

1. Install the Antigravity CLI (`agy`) from antigravity.google, or with `winget install Google.AntigravityCLI` on Windows.
2. Sign in with `agy acp --login`, or open `agy` and sign in.

- **Model and billing**: the model menu lists the models of your Antigravity account, each with its reasoning level. Blank uses the account's default model. Usage counts against your Antigravity plan.
- **Tools**: each chat runs a custom agent whose only tools are the ComfyTV MCP tools. The turn ends at once if any other tool shows up.
- **Sessions**: each chat has one Antigravity session and survives a ComfyTV restart. ACP cannot fork, so these chats cannot be branched.
- **Attachments**: images.
- **Files**: the working directory is `comfytv/bot-home-antigravity` under ComfyUI's user directory. Each chat keeps its own Antigravity config folder there; your `~/.gemini` folder stays as it is.

## Using the panel

- **Canvas**: the bot always works on the tab on screen; switch tabs and it follows.
- **Conversations** are persistent: the history screen (clock icon) lists, renames and removes chats; each chat remembers its full context across turns (the CLI resumes the same session).
- **Streaming**: replies stream in live; tool activity shows as an activity trace per turn (e.g. `add_stage`, `wait_stage`) that folds into a summary when the turn ends — nodes appear and run on your canvas as it goes.
- **Mentions**: type **`@`** to reference a node (a stage) on the canvas, or select nodes with the picker to attach them to the message.
- **Attachments**: on providers that support them, attach images / video / audio from ComfyTV's asset library via the **+** button, by dragging asset cards from the Assets tab, or by dropping / pasting files (they are imported into the library first, so the agent can hand them to stages as `asset_refs`). Videos are summarized with a middle frame, audio with a waveform, so the agent can actually *see* what you sent.
- **Skills**: start a message with **`/<name>`** to run it under an installed [Agent Skill](skills.md); the agent reads that skill first and follows its instructions for the task.
- **Run permissions**: the popover next to the send button switches between asking before the agent runs a workflow and running automatically.
- **Stop** aborts the current turn; partial output is kept.
- Closing the panel does not interrupt a running turn — the turn continues server-side and the transcript catches up when you reopen it.

## How it works, briefly

CLI providers spawn a fresh headless process per turn and resume the chat's session. DeepSeek Harness, Hermes, CodeBuddy, OpenCode and Antigravity start in ACP mode each turn and resume their session. ComfyTV's database keeps a display mirror of the transcript. Canvas writes still follow MCP rules — an open ComfyTV page executes them, whether it is in Comfy Desktop or a browser.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| No agent button at the top right | **Enable ComfyTV Bot** is off (Settings → Agent & MCP), which itself requires **Enable MCP server**; the button also needs a ComfyUI frontend that ships the agent panel slot (1.53 or newer) |
| Red dot on the engine chip | That agent CLI is not installed or not signed in — install one from the table above and sign in, then reopen the panel |
| Bot says it can't reach the canvas | No ComfyTV page open (or page websocket dropped after a server restart — hard-refresh) |
| Long renders: bot seems idle | It's inside a blocking `wait_stage` — the tool chip shows it; this is normal and cheap |

## See also

- [Agent access (MCP)](mcp.md) — the toolset the bot uses, and how to connect external agents
- [Agent Skills](skills.md) — instruction packs the bot (and external agents) can invoke
- [Sidebar](sidebar.md) — the Settings panel with both switches
