# memshelf — 多 Agent 记忆管家入口（AGENTS.md）

你当前位于 `memshelf` 记忆汇聚中心（`~/.memshelf/`）。
- `rules/` 与可写 `auto-memories/`（如 `claude-code`）是**指向原文件的反向软链**，编辑后直接生效。
- 只读 `auto-memories/`（如 `codex`、`workbuddy`、`codebuddy`、`deepseek-harness`）是**物理断链的单向只读快照副本**（`chmod a-w`），通过 `memshelf sync` 刷新。

## 核心安全红线

1. **先提案，再写入**：输出结构化改动提案并等用户明确确认后，才能编辑任何目标文件。
2. **不改只读快照**：只从只读 `auto-memories/` 提炼规律晋升到 `baseline.md` 或 `rules/<agent>/`。
3. **过滤噪声与隐私**：忽略 `<!-- RAW_JSON_START ... -->` 等机器序列化块；禁止将敏感信息或一次性项目细节晋升到 `baseline.md`。
4. **保留各家差异**：禁止用 `baseline.md` 整份覆盖 `rules/<agent>/` 下的规则文件，只同步公共偏好与红线。
5. **只归档，不直删**：清理出的过期条目追加到 `archive/YYYY-MM-DD.md`，写入后执行 `memshelf doctor` 确认软链未被破坏。

## 可用 Skills（按场景加载对应文档）

1. **冷启动初始化**：`.agents/skills/memshelf-init/SKILL.md`
   - **适用场景**：用户说 `init` / `初始化`，或检测到 `baseline.md` 仍为空模板、需要首次盘点各家规则并提炼初版 `baseline.md` 时。
2. **日常巡检整理**：`.agents/skills/memshelf-curate/SKILL.md`
   - **适用场景**：已有 `baseline.md` 后，用户要求日常整理、检查规则漂移与冲突、从只读快照提炼新偏好或清理过期条目时。
