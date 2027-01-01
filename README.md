# dsh-poteto-preset

> **中文** | [English](#english)

为 [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) 打造的 **poteto 智能体预设插件**。
把 [pstack](https://github.com/cursor/plugins/tree/main/pstack) 的 poteto-mode 规则注入系统提示词，并把 pstack 全部 60 个技能（外加同仓库 cursor-team-kit 的 `deslop` / `control-ui` / `control-cli`）原样打包，附一张 Cursor→DSH 映射表。用法和 [`dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset) 一样：新建会话时在智能体预设下拉框里选 **「poteto 预设」**。

---

## 它是什么，不是什么

- **是**：一个会话预设（agent preset）。选中后，会话按 poteto-mode 工作：先复述目标与最小改动、按 playbook 做事、点名所依据的原则、提交前 deslop、交付前拿证据证明。无构建步骤、零运行时依赖。
- **不是**：[dsh-pstack](https://github.com/l246804/dsh-pstack) 的分支或替代。那是平台插件形态（自定义工具 + 设置页 + 工作流开关 + TypeScript 构建，DSH ≥0.4.0），父会话预设不变；本插件是另一个形态——像换档一样切换整段工作方式。

## 安装

要求 DSH `>=0.4.0-alpha.1`（预设清单按 0.4.0 的 `standard` 预设对齐；在 0.4.0-alpha.1 桌面端验证）。

### 方式一：桌面端「添加插件」（推荐）

打开 DeepSeek Harness → **插件** → **+ 添加插件**，填入本地目录路径，或 `github:linrx-223/dsh-poteto-preset`。

### 方式二：命令行

```sh
# 本地源码目录（改源码重启即生效）
dsh plugin --profile desktop add link:C:/path/to/dsh-poteto-preset
# 或直接从 GitHub
dsh plugin --profile desktop add github:linrx-223/dsh-poteto-preset
```

只用网页端时把 `--profile desktop` 换成 `--profile web`。

### 启用

1. 安装后重启 DSH，让 Host 与客户端加载新插件。
2. 新建会话，在智能体预设下拉框里选 **「poteto 预设」**。
3. 插件以 bundle layer 挂载到目标 profile，不改 DSH 本体安装目录，其他预设不受影响。

## 用法

- **直接用自然语言说需求就行，不用记技能名。** 系统提示词里带一份全部技能的目录，模型会自己判断你的需求对应哪个技能，先读取它再干活，并在回复开头注明加载了哪个技能。
- 开始一个需要严谨流程的任务：描述目标和怎么算完成即可，例如"这个列表滚动时会漂移，空闲时也漂。先复现，再修，修完拿运行证据证明。"poteto-mode 会匹配 playbook（investigation、bug fix、perf、feature、refactoring、prototype……）并在需要时调用其他技能。不要罗列技能，手写的序列反而会打乱 playbook。
- 想指定某个技能：输入 `/<名字>`，例如 `/how`、`/why`、`/tdd`、`/unslop`、`/reframe`、`/sharpen`；敲 `/` 可以看到全部列表。
- 不知道该用哪个：`/poteto-help 我想做 X，该用哪个？`，它只答疑并给你一句可直接发的提示词。
- pstack 技能带 `disable-model-invocation: true`，这是上游的设计，所以 `skill` 工具的目录里看不到它们；模型通过 `read` 技能文件来加载。

## 工作原理

```
cordis.patch.yml   insert 一条 preset-poteto：0.4.0 standard 预设的插件清单原样，
                   人设行之后加 poteto-mode 行；skill-filesystem 加 bundledSkillDir → ./skills
index.js           Cordis 插件 poteto-mode，注册三个 system prompt section（加载时读文件，不复制内容）：
                   ① harness/dsh.md 的 Cursor→DSH 映射表
                   ② 技能目录：从每个 SKILL.md 的 description 自动生成，让自然语言能路由到任意技能
                   ③ skills/poteto-mode/SKILL.md 的正文（poteto-mode 规则）
harness/dsh.md     Cursor→DSH 映射表：加载技能的方式、自行匹配技能的规则、工具名、子代理字段、模型 slug、路径、Cursor 独有功能
skills/            上游 pstack/skills/* 共 60 个技能目录 + deslop、control-ui、control-cli，一字不改
agents/            上游 poteto-agent.md、comment-sicko.md
```

上游文件保持原样，所有 DSH 适配只存在于 `index.js`、`harness/dsh.md`、`cordis.patch.yml`。同步上游时重新搬入 `skills/` 与 `agents/` 即可，来源提交记在 [NOTICE](./NOTICE)。

## 适配边界

| Cursor 里 | DSH 里 |
| --- | --- |
| `Task` 子代理、`poteto-agent` / `comment-sicko` | `subagent`，人设正文写进简报，首行 `Read …/poteto-mode/worker.md before anything else.` |
| 模型路由（`claude-opus-…`、`gemini-…` 等 Cursor 面板名，`pstack-models.mdc`） | 一律不传 `model`，子代理继承会话模型；`/setup-pstack` 的写入步骤跳过 |
| Bugbot、Cursor Automations、云代理、Projects | 写一行 `Skipped in DSH: <步骤>. <原因>.` 后继续 |
| Cursor 的 `/loop` | `/goal` |
| `/deslop`、`control-ui`、`control-cli`（cursor-team-kit） | 已一并打包，直接可用 |

完整映射表见 [harness/dsh.md](./harness/dsh.md)，写法沿用上游自带的 [docs/harness/claude-code.md](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md)。

## Credits

- [pstack](https://github.com/cursor/plugins/tree/main/pstack) 由 **Lauren Tan（poteto）** 设计并开源，MIT。本仓库的玩法、原则与技能全部来自它；搬运基线 `cursor/plugins@6806285b`（pstack 0.15.51）。
- [cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit) 的 `deslop`、`control-ui`、`control-cli`，Copyright © Cursor，MIT。
- [dsh-claude-preset](https://github.com/killher1/dsh-claude-preset) 示范了 DSH 预设插件的形态。
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 是宿主平台。

本仓库是社区移植，不是 Cursor 或 DeepSeek 的官方发布。第三方版权声明见 [NOTICE](./NOTICE)，上游许可证原文在 [LICENSES/](./LICENSES)。

## License

[MIT](./LICENSE) © Yoli-mi。打包的上游技能保留各自许可证：pstack © Lauren Tan，cursor-team-kit © Cursor。

---

<a id="english"></a>

## English

A **poteto agent preset plugin** for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness).
It injects [pstack](https://github.com/cursor/plugins/tree/main/pstack)'s poteto-mode rules into the system prompt and bundles the complete pstack skill library (60 skills, plus `deslop` / `control-ui` / `control-cli` from cursor-team-kit) unmodified, together with a Cursor-to-DSH harness mapping. Like [`dsh-claude-preset`](https://github.com/killher1/dsh-claude-preset): start a session and pick **poteto** from the agent preset roster.

### What it is, and is not

- **Is**: a session preset. Selected, the session works the poteto-mode way: restate the goal and the smallest change, follow a playbook, name the principles behind each decision, deslop before commit, prove it works before declaring done. No build step, no runtime dependencies.
- **Is not**: a fork or replacement of [dsh-pstack](https://github.com/l246804/dsh-pstack), which is a platform plugin (custom tools, settings pages, workflow toggles, TypeScript build). This one is the other shape: switch the whole working style by picking a preset.

### Install

Requires DSH `>=0.4.0-alpha.1` (verified on the 0.4.0-alpha.1 desktop app).

**Option 1 (desktop, recommended):** Plugins → **+ Add plugin**, then enter a local directory path or `github:linrx-223/dsh-poteto-preset`.

**Option 2 (CLI):**

```sh
dsh plugin --profile desktop add link:C:/path/to/dsh-poteto-preset
# or straight from GitHub
dsh plugin --profile desktop add github:linrx-223/dsh-poteto-preset
```

Use `--profile web` for a web-only profile.

**Enable:** restart DSH, start a new session, and select **poteto** in the agent preset selector. The plugin layers onto the profile as a bundle; other presets are untouched.

### Usage

- **Just describe what you want in plain language; you do not need to remember skill names.** The system prompt carries a catalog of every bundled skill, so the model picks the matching skill itself, reads it first, and names it at the top of its reply.
- Start rigorous work with the goal and how to tell it is done, for example "the list drifts every 750ms even when idle. Repro first, then fix and verify." poteto-mode matches a playbook (investigation, bug fix, perf, feature, refactoring, prototype, …) and routes to other skills as steps need them. Do not list skills; a hand-written sequence tends to drop steps the playbook would keep.
- To name a skill yourself, type `/<name>`, for example `/how`, `/why`, `/tdd`, `/unslop`, `/reframe`, `/sharpen`; typing `/` shows the whole list.
- Not sure which one: `/poteto-help I want to X, which skill?` answers and hands you a prompt without starting work.
- pstack skills carry `disable-model-invocation: true` by upstream design, so they do not appear in the `skill` tool's catalog; the agent loads them by reading their files.

### How it works

- `cordis.patch.yml` inserts one `preset-poteto` row: the 0.4.0 `standard` preset's plugin list as shipped, a `poteto-mode` row right after the persona, and `bundledSkillDir` pointing at `./skills`.
- `index.js` (Cordis plugin `poteto-mode`) registers three system prompt sections, all read from disk at load time: the Cursor→DSH mapping (`harness/dsh.md`), a skill catalog generated from each `SKILL.md`'s `description` so plain language can route to any skill, and the body of `skills/poteto-mode/SKILL.md`.
- `harness/dsh.md` is the Cursor→DSH mapping (how to load skills, how to pick one, tools, subagent fields, model slugs, paths, Cursor-only features), modeled on upstream's own [docs/harness/claude-code.md](https://github.com/cursor/plugins/blob/main/pstack/docs/harness/claude-code.md).
- `skills/` and `agents/` are vendored unmodified. All DSH adaptation lives in the three files above, so syncing upstream means re-vendoring those two folders; the source commit is recorded in [NOTICE](./NOTICE).

### Credits

- [pstack](https://github.com/cursor/plugins/tree/main/pstack), designed and open-sourced by **Lauren Tan (poteto)**, MIT. Every playbook, principle and skill here comes from it; vendored at `cursor/plugins@6806285b` (pstack 0.15.51).
- `deslop`, `control-ui`, `control-cli` from [cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit), Copyright © Cursor, MIT.
- [dsh-claude-preset](https://github.com/killher1/dsh-claude-preset) showed the shape of a DSH preset plugin.
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) is the host platform.

This is a community port, not an official Cursor or DeepSeek release. See [NOTICE](./NOTICE) and [LICENSES/](./LICENSES).

### License

[MIT](./LICENSE) © Yoli-mi. Bundled upstream skills keep their own licenses: pstack © Lauren Tan, cursor-team-kit © Cursor.
