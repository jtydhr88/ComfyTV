[English](bot.md) | **简体中文**

# ComfyTV Bot

> 停靠在画布右侧的聊天代理,直接驱动你的画布:说出想要什么,它就搭节点、跑工作流、等渲染、亲眼看结果、继续迭代 — 由你本机已装的 agent CLI 驱动,任何地方都不存 API key。

## 是什么

**ComfyTV Bot** 是停靠在画布右侧的面板 — 点工作流标签栏右上角的 agent 按钮打开。面板本身就是 ComfyUI 前端为其云端 agent 自带的那一套,ComfyTV 把它原样收录进来(见 `src/agent/native/UPSTREAM`),接到自己的本地 agent 后端上,背后是本机的 agent CLI。你发的每条消息都会启动一个 agent 回合,它能使用完整的 [ComfyTV MCP 工具集](mcp.zh.md) — 而且*只有*这套工具:能读写画布、跑渲染、看图、管理资产库,但没有 shell、没有文件系统、没有其他任何工具。

典型用法:

- *"加一个 Z-Image Turbo 的图片节点,提示词写夜里的霓虹猫,16:9,跑起来。"*
- *"用那张图做参考出一段 5 秒图生视频,等它跑完,质检一下首帧。"*
- *"这是我的歌和卡点歌词——按段落切开,逐段做一支音频驱动的 MV。"*
- *"看看我的画布,告诉我视频节点为什么失败了。"*
- *"打开导演台时间线,把第 3 段用更慢的运镜重拍一条。"*
- *"我刚 link 了个新工作流 — 帮我把 seed、宽、高绑上。"*

## 用代码做片子

装了 [ComfyUI-Code2Video](https://github.com/jtydhr88/ComfyUI-Code2Video) 之后，Bot 还能用代码做片子，做好的片子是画布上的一张阶段卡。要求符合下面任意一条，它就会用 Code2Video 来做：

- 提到“代码”“Code2Video”或“c2v”，哪种语言都行，比如“用代码做一个 10 秒的片头”。
- 要的东西视频生成模型给不了：准确的文字、数字和版式，用你的数据画的图表，跟着音乐节拍或念白走的动画，叠在你自己素材上的动态图形和动画标题，或者做完以后还要改文字、颜色和数字再重新渲染的片子。
- 想要 Code2Video 自带的特效，比如逐字动起来的文字、互相融合的形状。

其他要求，比如“一只猫在沙滩上的视频”，可能会交给视频生成模型。想指定用 Code2Video，在要求里写上它的名字就行。

## 多 Agent 协作

输入框里的 **多 Agent 协作** 开关默认关闭。打开后，遇到能拆开做的任务（每个角色、场景或镜头各做一份），Bot 可以分给最多 4 个子 Agent，在同一张画布上同时做，对话里会列出每个子 Agent 在做什么。这类任务会做得更快，也更费 Agent 额度。开关对之后发送的消息生效，并保存在当前浏览器里。

## 不碰 API key,这是设计

Bot 不直接调用任何云端模型 API,ComfyTV 也永远不存 key。它驱动的是**你机器上已经装好的 agent CLI**(用 CLI 自己的登录态),或者通过 Local LLM / ComfyUI LLM provider 驱动**你自己硬件上跑的模型**。当前内置十个:

| Provider | 安装 | 登录 | 附件 |
| --- | --- | --- | --- |
| [Claude Code](https://claude.com/claude-code) | `npm install -g @anthropic-ai/claude-code` | 运行 `claude` 登录一次 | 图片/视频/音频 |
| [Codex](https://developers.openai.com/codex) | `npm install -g @openai/codex` | `codex login` | 图片/视频/音频 |
| [Qwen Code](https://qwenlm.github.io/qwen-code-docs/zh/) | 官方安装脚本(见其文档) | 运行 `qwen` 后 `/auth` | 暂不支持 |
| DeepSeek Harness | `dsh`(DeepSeek Harness 命令行) | 在 DeepSeek Harness 应用内登录 | 图片(需视觉模型) |
| [Hermes](https://github.com/NousResearch/hermes-agent) | 本机或另一台机器装好 Hermes Agent | 在 Hermes 里配置好模型(`hermes setup`) | 图片(需视觉模型) |
| [CodeBuddy](https://www.workbuddy.ai/docs/cli/installation) | CodeBuddy Code(WorkBuddy 的引擎):官方安装器,或 `npm install -g @tencent-ai/codebuddy-code` | 运行 `codebuddy`,再 `/login` | 图片 |
| [OpenCode](https://opencode.ai) | `npm install -g opencode-ai`,或 opencode.ai 的安装器 | `opencode auth login`,或在 OpenCode 里接入一个模型服务商 | 图片(需视觉模型) |
| [Antigravity](https://antigravity.google) | Antigravity CLI(`agy`) | `agy acp --login` | 图片 |
| Local LLM | 任意 OpenAI 兼容的本地模型服务 | 无 — 在设置里填端点 URL 即可 | 暂不支持 |
| ComfyUI LLM | 往 `models/text_encoders` 放一个 Qwen3 或 Gemma 系权重 | 无 | 暂不支持 |

前置条件:

1. 至少装好一个 agent CLI 并登录 — 或者跑一个本地模型服务并在设置里填上它的 URL。
2. 在 ComfyTV **设置 → Agent 与 MCP** 里,先开 **MCP 服务**,再开 **ComfyTV Bot**(Bot 依赖 MCP — 那是 agent 触达画布的通道)。

聊天上方的工具条选择新对话用哪个引擎(以及每个引擎用哪个模型);对话固定用它开始时的引擎,切换引擎就会开一个新对话。引擎 chip 上的红点表示没装或没登录 — 悬停可看原因。

隔离策略按引擎各自落实:Claude Code 走每轮独立的严格 MCP 配置+工具白名单;Codex 的 `codex exec` 沙箱限定在 bot 工作目录,shell 和联网搜索关闭,该回合只保留 ComfyTV 一个 MCP 服务,审批请求交给 Codex 自带的自动审察(headless 无法弹批准框);Qwen Code 走 bot 工作目录内的项目级 `.qwen/settings.json`(只挂 ComfyTV MCP,内置 shell/文件工具全部排除);DeepSeek Harness 以 ACP 模式运行 `dsh`,使用专用 profile,内置工具全部关闭;Hermes 以 ACP 模式运行,保留它自己的技能、记忆和工具;CodeBuddy 以 ACP 模式运行,去掉全部内置工具;OpenCode 以 ACP 模式运行,每轮带一份权限配置,内置工具一律拒绝;Antigravity 以 ACP 模式运行,每个对话一个配置文件夹,里面的自定义 agent 只有 ComfyTV 的工具 — 你的全局 CLI 配置和应用自身设置永远不被改动。

## Codex 模型菜单

选择 Codex 后，模型菜单会读取 Codex 本地缓存目录中可见的模型 ID。缓存不可用时，保留原来的已配置模型或手动输入方式。

**Dot** 是同一菜单中的可选 ComfyTV 助手预设，沿用 Codex CLI 和其默认配置模型，并添加简短的任务执行提示。它不是独立的 OpenAI 模型、个人 ChatGPT Dot 或独立额度。切换到普通模型即可继续原有 Codex 行为。该预设不新增凭据、外部端点、文件访问或 MCP 权限；附件沿用原有 Codex 路径（视频通过抽样帧识别）。

## Local LLM provider

Local LLM 完全不需要 agent CLI:ComfyTV 自己跑 agent 循环,对接任何 OpenAI 兼容端点 — LM Studio、llama.cpp 的 `llama-server`、vLLM、Ollama 都行。把 **设置 → Agent 与 MCP → Local LLM 端点** 指向服务的 base URL(如 `http://127.0.0.1:1234/v1`),模型建议直接来自端点的 `/models` 真实列表。仅限免 key 的本地端点 — 与"不存 key"的铁律一致(局域网服务非要 token 的话,认 `COMFYTV_LOCAL_LLM_API_KEY` 环境变量,但永远不落库)。

几个值得知道的细节:

- 对话历史由 ComfyTV 自己的记录重放(端点不持有会话),重启服务器也不丢上下文。
- 只暴露核心画布工具集(搭建/运行/等待/看图),不给全量目录 — 小模型会被塞爆。
- `wait_stage` 由 provider 侧循环续片,渲染真正结束才回到模型。
- 如果装了 [LM Studio](https://lmstudio.ai) 的 `lms` CLI,渲染期间会自动把驱动模型从显存卸掉、渲完再装回 — 单卡机器上出图时画布独占整张卡。

## ComfyUI LLM provider

ComfyUI LLM 更进一步:连外部服务也不需要 — 推理直接跑在 **ComfyUI 本体内**,用的就是核心 `TextGenerate` 节点那套文本编码器推理栈。往 `models/text_encoders` 放一个可生成的 Qwen3 或 Gemma 系权重(如 Qwen3 8B,或 LTX2 已在用的 Gemma 3/4 编码器),provider 即可用;在**设置 → Agent 与 MCP → ComfyUI LLM 模型**里选权重(留空 = 自动取第一个)。Qwen3 有原生工具调用训练、最适合当驱动;Gemma 靠指令跟随同一约定。

对比 Local LLM:

- 零安装零配置 — 不需要端点 URL,不需要额外服务进程。
- 显存由 ComfyUI 的模型管理统一仲裁:渲染期间 LLM 自动 offload,下一轮对话自动装回 — 不再需要 `lms` 那种手工腾挪。
- 工具调用走 Qwen3 训练所用的 Hermes 约定(`<tool_call>` 块),由 ComfyTV 负责渲染与解析。
- 回合经由 `/api/comfytv/llm/v1` 的 OpenAI 兼容 shim 逐个处理(不支持流式)— bot 开启期间,本机其他应用也可以指向这个端点复用同一模型。

## DeepSeek Harness provider

每轮以 ACP 模式启动一次 `dsh`(DeepSeek Harness 命令行),复用它自己的登录,ComfyTV 不读也不存任何凭据。模型列表包含你在 DeepSeek Harness 其他 profile 里添加的提供方的模型。

准备:

1. 安装 DeepSeek Harness 桌面应用并登录 DeepSeek 账号。
2. 把 `dsh` 放到 PATH 上:在应用菜单里点 **Manage dsh Command…**,或运行 `npm install -g @deepseek-ai/dsh`。

- **模型与计费**:模型菜单里每一项都标明走 **桌面账号** 还是 **API Key**。留空用桌面账号下的第一个模型,不会自动改用 API Key。模型列表在第一次对话后出现。
- **工具**:关闭 Harness 的全部内置工具(shell、文件、联网、子代理等),只能调用 ComfyTV MCP 工具。
- **会话**:每个对话对应一个 Harness 会话,ComfyTV 重启后仍可继续。ACP 不支持 fork,所以不能分支对话。删除 ComfyTV 对话不会删除 Harness 侧的会话。
- **附件**:只发送图片,且仅当所选模型支持图片输入;目前 DeepSeek 模型都不支持,会在发送前报错。
- **文件位置**:工作目录在 ComfyUI 用户目录 `comfytv/bot-home-deepseek-harness/chats/<chat id>`;首次使用时在 `~/.dsh/profiles/comfytv-acp` 创建专用 profile。

## Hermes provider

每轮以 ACP 模式启动一次 `hermes acp`,模型、技能、记忆都用 Hermes 自己的配置,ComfyTV 不读也不存任何凭据。

- **在哪跑**:**Hermes SSH 主机**留空时运行本机 PATH 上的 `hermes`;填上主机别名或 `user@host` 时,通过 `ssh` 在那台机器上运行(只支持密钥登录,远端用登录 shell 找 `hermes`)。ComfyTV 每轮开一条反向隧道(`ssh -R`),Hermes 经它连回本机的 ComfyTV MCP,所以 ComfyUI 不需要监听局域网。
- **专用 profile**:ComfyTV 运行 `hermes -p <profile> acp`,默认 profile 名 `comfytv`。Hermes 的终端、文件和代码执行工具在 ACP 模式下无法关闭,所以给 ComfyTV 单独建一个 profile,不放 sudo 密码,终端放进断网的 docker 容器:

  ```
  hermes profile create comfytv --no-skills --no-alias
  hermes -p comfytv config set terminal.backend docker
  ```

  再把 `~/.hermes/profiles/comfytv/config.yaml` 里 `terminal:` 下加一行 `docker_network: false`,模型按需配置。这样 Hermes 的命令只在容器里执行,碰不到宿主机的服务和你主 profile 的配置。
- **模型**:留空用 Hermes 配置的默认模型;模型列表在第一次对话后出现。
- **工具**:不关闭 Hermes 的内置工具(终端、文件、浏览器等),它们作用在 Hermes 所在的那台机器上。每个新会话开头会告诉 Hermes:画布只能通过 ComfyTV MCP 工具访问,不要用终端或本机服务去连 ComfyUI。需要审批的危险操作一律拒绝。
- **会话**:每个对话对应一个 Hermes 会话,ComfyTV 重启后仍可继续。不能分支对话。删除 ComfyTV 对话不会删除 Hermes 侧的会话。
- **附件**:只发送图片,由 Hermes 当前模型决定能否识图。

## CodeBuddy provider

每轮以 ACP 模式启动一次 `codebuddy`(CodeBuddy Code,腾讯 WorkBuddy 的命令行引擎),复用它自己的登录,ComfyTV 不读也不存任何凭据。

准备:

1. 用官方文档里的安装器安装 CodeBuddy Code,或运行 `npm install -g @tencent-ai/codebuddy-code`。
2. 在终端里运行一次 `codebuddy`,用 `/login` 登录。账号和 Credits 与 WorkBuddy 通用。

- **模型与计费**:模型菜单列出该账号的模型和各自的 Credits 倍率。留空用 CodeBuddy 里选定的模型。模型列表在第一次对话后出现。
- **工具**:去掉 CodeBuddy 的全部内置工具(shell、文件、联网、子代理等),只能调用 ComfyTV MCP 工具。
- **会话**:每个对话对应一个 CodeBuddy 会话,ComfyTV 重启后仍可继续。ACP 不支持 fork,所以不能分支对话。
- **附件**:图片。
- **文件位置**:工作目录在 ComfyUI 用户目录 `comfytv/bot-home-codebuddy`。

## OpenCode provider

每轮以 ACP 模式启动一次 `opencode`,复用 OpenCode 自己的登录和服务商,ComfyTV 不读也不存任何凭据。OpenCode 1.x 和 2.x 都能用。

准备:

1. 用 `npm install -g opencode-ai` 或 opencode.ai 的安装器安装 OpenCode,保证 PATH 里有 `opencode`。
2. 在终端里运行 `opencode auth login`,或在 OpenCode 里接入一个模型服务商。

- **模型与计费**:模型菜单按服务商分组,列出你 OpenCode 里的全部模型,包括你自己写在 OpenCode 配置里的服务商。留空用 OpenCode 里选定的模型。费用由模型背后的服务商收取。
- **工具**:OpenCode 的内置工具(shell、文件、联网、子代理等)在该回合一律拒绝,只能调用 ComfyTV MCP 工具。
- **会话**:每个对话对应一个 OpenCode 会话,ComfyTV 重启后仍可继续。ACP 不支持 fork,所以不能分支对话。
- **附件**:图片(需视觉模型)。
- **报错**:服务商报错(额度、网络、密钥)时,回合立刻结束并显示对方的报错信息。
- **文件位置**:工作目录在 ComfyUI 用户目录 `comfytv/bot-home-opencode`。

## Antigravity provider

每轮以 ACP 模式启动一次 Google 的 Antigravity CLI(`agy`),复用它自己的 Google 登录,ComfyTV 不读也不存任何凭据。

准备:

1. 从 antigravity.google 安装 Antigravity CLI(`agy`),Windows 上也可以用 `winget install Google.AntigravityCLI`。
2. 用 `agy acp --login` 登录,或者打开 `agy` 登录。

- **模型与计费**:模型菜单列出 Antigravity 账号下的模型,每个都带推理强度。留空用账号的默认模型。用量算在你的 Antigravity 套餐里。
- **工具**:每个对话跑一个自定义 agent,它的工具只有 ComfyTV MCP 工具。回合里一旦出现别的工具,立刻结束。
- **会话**:每个对话对应一个 Antigravity 会话,ComfyTV 重启后仍可继续。ACP 不支持 fork,所以不能分支对话。
- **附件**:图片。
- **文件位置**:工作目录在 ComfyUI 用户目录 `comfytv/bot-home-antigravity`。每个对话在里面有自己的 Antigravity 配置文件夹,你的 `~/.gemini` 文件夹保持原样。

## 面板用法

- **画布**:Bot 永远操作当前屏幕上的标签页,切换标签页它就跟着切。
- **对话持久化**:历史页(时钟图标)列出、改名、移除对话;每个对话跨回合保持完整上下文(CLI 恢复同一会话)。
- **流式**:回复实时流出;工具活动按回合显示为活动轨迹(如 `add_stage`、`wait_stage`),回合结束后折叠成摘要 — 节点在画布上边长边跑。
- **提及**:输入 **`@`** 引用画布上的节点(stage),或用选择器框选节点附到消息上。
- **附件**:支持附件的 provider 可以通过 **+** 按钮从 ComfyTV 资产库选择、从资产标签页拖资产卡片、或直接拖入/粘贴文件(文件会先导入资产库,agent 才能把它们以 `asset_refs` 交给节点),发送图片/视频/音频。视频会附中间帧、音频会附波形图,agent 是真的"看得见"你发了什么。
- **技能**:消息以 **`/<名字>`** 开头即按该已安装的 [Agent Skill](skills.zh.md) 执行;agent 先读该技能,再按其指令执行任务。
- **运行权限**:发送键旁的弹层在"运行工作流前先问我"和"自动运行"之间切换。
- **停止**按钮中断当前回合,已有的部分输出保留。
- 收起面板不会打断进行中的回合 — 回合在服务器侧继续,重新打开时记录自动补齐。

## 简述原理

CLI provider 每回合启动一个新的 headless 进程并恢复对话会话。DeepSeek Harness、Hermes、CodeBuddy、OpenCode 和 Antigravity 每回合以 ACP 模式启动并恢复会话。ComfyTV 数据库保存一份用于显示的记录镜像。画布写操作仍遵循 MCP 规则——由打开着的 ComfyTV 页面执行，Comfy Desktop 与浏览器都可以。

## 排障

| 现象 | 原因 / 处理 |
|---|---|
| 右上角没有 agent 按钮 | **启用 ComfyTV Bot** 没开(设置 → Agent 与 MCP),它又依赖**启用 MCP 服务**;另外需要自带 agent 面板插槽的 ComfyUI 前端(1.53 及以上) |
| 引擎 chip 上有红点 | 该 agent CLI 没装或没登录 — 按上表装一个并登录,然后重新打开面板 |
| Bot 说够不到画布 | 没有打开的 ComfyTV 页面（Comfy Desktop 或浏览器）；或服务器重启后 websocket 断了——刷新该页面 |
| 长渲染时 Bot 好像没动 | 它在 `wait_stage` 里阻塞等待 — 工具条目能看到;正常且省钱 |

## 另见

- [Agent 接入(MCP)](mcp.zh.md) — Bot 用的工具集,以及如何接入外部 agent
- [Agent Skills](skills.zh.md) — Bot(和外部 agent)可调用的指令包
- [侧边栏](sidebar.zh.md) — 带两个开关的设置面板
