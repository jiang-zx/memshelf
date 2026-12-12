---
name: memshelf-curate
description: 日常巡检并整理 ~/.memshelf/ 多 Agent 记忆：刷新快照、检测 rules 漂移与冲突、从只读快照提炼长期偏好、清理并归档过期条目。适用于已有 baseline.md 后的周期性维护。
---

# memshelf-curate — 多 Agent 记忆日常整理

> 遵守根目录 `AGENTS.md` 中的全部安全红线。

## 执行步骤

1. **刷新快照并体检**：直接执行 `memshelf sync && memshelf doctor`（若未全局安装 `memshelf`，改用 `npx memshelf sync && npx memshelf doctor`），确保只读快照最新且无断链。
2. **全量对比**：读取 `baseline.md`、`rules/` 下所有文件，并浏览 `auto-memories/`（忽略 `<!-- RAW_JSON_START ... -->` 等机器序列化块）。
3. **检测漂移与冲突**：
   - 找出 `baseline.md` 中已有、但某些 `rules/<agent>/` 缺失或过旧的通用规则。
   - 标出不同 Agent 之间互相矛盾的规则（语言、输出风格、技术栈或红线冲突）。
4. **只读提炼与可写清理**：
   - 从只读快照提取高价值长期规律，提议晋升到 `baseline.md`（保持 ≤ 100 行）或 `rules/<agent>/`；严禁晋升敏感信息或一次性项目细节。
   - 对可写文件（`rules/<agent>/` 及可写 `auto-memories/`）标出重复、冗余或已过期条目。
5. **提案、执行与闭环校验**：
   - 输出结构化改动提案（含文件路径与修改摘要），**等用户明确确认后**再原地编辑可写文件。
   - 将移除的旧条目追加到 `archive/YYYY-MM-DD.md`（注明来源文件与日期）。
   - 写入完成后执行 `memshelf doctor`（或 `npx memshelf doctor`）确认软链未被破坏且仍为 `[OK:LINK]`。
