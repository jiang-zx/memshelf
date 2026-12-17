# memshelf

> **一个书架收拢所有 AI Agent 记忆：原位软链 + 只读快照，通过内置 `AGENTS.md` 与 `.agents/skills/` 交给任意 AI 统一整理。**

[English](./README.md) | [简体中文](./README.zh-CN.md)

每个 AI Agent 和编码工具都有自己的全局规则与自动记忆目录（`CLAUDE.md`、`AGENTS.md`、`GEMINI.md`、`.cursor/rules`、`CODEBUDDY.md`、`MEMORY.md`、`memories/`）。强行用同一份模板单向覆盖分发，既会抹掉各工具的专属能力，也管不了不断膨胀的动态自动记忆。

**memshelf** 采用极简零侵入方案：**可写规则按软件分目录反向软链到 `~/.memshelf/rules/<agent>/`**，数据库/云同步类自动记忆用**物理断链的单向只读快照副本（`chmod a-w`）**隔离，并在目录内自带一份精简 **`AGENTS.md`** 与 2 个标准项目级 Skill（**`.agents/skills/`**，同时相对软链到 `.claude/skills`）。平时零全局上下文占用，用任意 Agent 打开 `~/.memshelf/` 即可按需加载整理。

## 核心设计理念

**单个 Agent 的记忆，Agent 未来一定会做得很好；`memshelf` 只做跨 Agent 的记忆处理。**

各个 AI Agent 自身的记忆能力（提取、存储、检索与更新），未来必然会由原生系统越做越好。`memshelf` 不重复造轮子，也不接管或替代任何单个 Agent 的原生记忆机制，而是严格聚焦在**跨 Agent 这一层**——专注解决多 Agent 并行使用时的记忆孤岛、偏好漂移、规则冲突与共性经验沉淀问题。

## 快速开始

```bash
# 1. 只读扫描本机已安装的 Agent 记忆文件与体积
npx memshelf scan

# 2. 预览将要创建的目录、软链与只读快照（不改动任何文件）
npx memshelf init --dry-run

# 3. 初始化 ~/.memshelf/（--lang zh 生成中文版 AGENTS.md、baseline.md 与 2 个 Skill）
npx memshelf init --lang zh

# 4. 随时刷新只读自动记忆的最新快照（耗时 < 0.1 秒）
npx memshelf sync

# 5. 检查软链健康状态、只读快照权限与超过 10 KB 的膨胀文件
npx memshelf doctor
```

然后用任意你喜欢的 Agent（Claude Code、Codex、Cursor、Windsurf、Gemini CLI、OpenCode 等）打开 `~/.memshelf/` 目录，直接发送：

> `init`

AI 会自动刷新快照、全量盘点各家规则与记忆、提炼不超过 100 行的初版 `baseline.md` 草案，并在你明确确认后才写入。

## 目录结构

```text
~/.memshelf/
├── AGENTS.md                           # 精简入口与 5 条核心安全红线（打开目录即自动生效）
├── baseline.md                         # 通用偏好基准（不软链给任何 Agent，只供人 & AI 对照）
├── .agents/skills/                     # 跨 Agent 标准项目级 Skills（Codex / Cursor / Gemini CLI / Copilot）
│   ├── memshelf-init/SKILL.md          # 冷启动初始化与 baseline.md 提炼
│   └── memshelf-curate/SKILL.md        # 日常漂移/冲突巡检、只读提炼与归档
├── .claude/skills -> ../.agents/skills # 相对软链，兼容 Claude Code 自动发现
├── archive/                            # 归档目录（存放清理出的过期条目，绝不直接删除）
├── rules/                              # 按软件分目录的静态全局规则反向软链（可读写）
│   ├── claude-code/CLAUDE.md           -> ~/.claude/CLAUDE.md
│   ├── codex/AGENTS.md                 -> ~/.codex/AGENTS.md
│   ├── cursor/                         -> ~/.cursor/rules
│   ├── windsurf/global_rules.md        -> ~/.codeium/windsurf/memories/global_rules.md
│   ├── gemini-cli/GEMINI.md            -> ~/.gemini/GEMINI.md
│   ├── cline/documents-rules           -> ~/Documents/Cline/Rules
│   ├── kiro/                           -> ~/.kiro/steering
│   └── workbuddy/{MEMORY.md,USER.md}   -> ~/.workbuddy/{MEMORY.md,USER.md}
└── auto-memories/                      # 纯本地 Markdown 用软链；DB/云同步缓存用单向只读快照副本（chmod a-w）
    ├── claude-code                     -> ~/.claude/memory          (可写软链：纯本地 Markdown)
    ├── codex                           <- ~/.codex/memories         (只读副本：SQLite/rollout 视图，自动跳过内置种子)
    ├── deepseek-harness                <- ~/.dsh/memories           (只读副本：自动过滤 *state.json)
    ├── workbuddy                       <- ~/.workbuddy/memory       (只读副本：云端快照，自动过滤 *.bak)
    └── codebuddy                       <- ~/.codebuddy/memery       (只读副本：云端快照，自动过滤 *state.json)
```

## 内置支持 15 个主流 Agent

Claude Code、Codex、Cursor、Windsurf、Gemini CLI、Cline、Roo Code、Kiro、Trae、Continue、OpenCode、DeepSeek Harness、Antigravity、WorkBuddy、CodeBuddy —— 全部声明在 [`registry/agents.json`](./registry/agents.json)，支持全局 `defaultExclude` 与按目标 `exclude` 过滤噪声文件。

## 为什么做 memshelf？

| 方案类型 | 静态规则（`rules/`） | 动态自动记忆（`auto-memories/`） | 原文件安全性 | 接入成本 |
| :--- | :--- | :--- | :--- | :--- |
| 规则编译器（`Ruler` / `rulesync`） | 单向编译覆盖 | 不管 | 覆盖目标文件 | 需维护配置模板 |
| 片段拼装器（`mdmanager`） | 模块化拼装 | 不管 | 部署目标文件 | 需维护 Profile |
| **memshelf（汇聚 + `AGENTS.md`）** | **按软件分目录软链（可写）** | **物理断链单向只读副本（`chmod a-w`）** | **100% 物理隔离，不影响原软件** | **1 条命令，零全局污染** |

## 更新路线（Roadmap）

- **v0.1（当前）**：15 个主流 Agent 声明式注册表 + `exclude` 过滤、`scan / init / sync / doctor` CLI、中英双语 `AGENTS.md` 与 `.agents/skills/`（`--lang en|zh`）。
- **v0.2**：改写前自动 `snapshot / rollback`、跨文件规则冲突扫描、密钥/隐私防泄露检测。
- **v0.3**：`baseline.md` 模块化片段、Obsidian/Git 跨机同步指南、轻量只读 MCP Server。
- **v1.0**：定时巡检周报（`launchd` / `cron`）与交互式 TUI 看板。

## 贡献新 Agent 适配

只需向 [`registry/agents.json`](./registry/agents.json) 追加 5 行配置即可提 PR，详见 [`CONTRIBUTING.zh-CN.md`](./CONTRIBUTING.zh-CN.md)！

## License

MIT
