---
name: memshelf-init
description: 首次初始化 ~/.memshelf/ 记忆中心：刷新快照、全量盘点各 Agent 规则、提炼不超过 100 行的初版 baseline.md 草案并完成确认写入。适用于用户说 init / 初始化，或 baseline.md 仍为空模板时。
---

# memshelf-init — 记忆中心冷启动初始化

> 遵守根目录 `AGENTS.md` 中的全部安全红线。

## 执行步骤

1. **刷新快照并体检**：直接执行 `memshelf sync && memshelf doctor`（若未全局安装 `memshelf`，改用 `npx memshelf sync && npx memshelf doctor`），确认只读快照最新、软链无断链。
2. **全量盘点**：通读 `rules/` 下所有文件与 `auto-memories/` 快照（忽略 `<!-- RAW_JSON_START ... -->` 等机器序列化块），输出简明现状总览：
   - 各 Agent 规则的侧重点与行数/大小；
   - 超过 10KB 的膨胀文件（`[BLOAT]`）；
   - 不同 Agent 之间已存在的明显规则冲突。
3. **提炼 `baseline.md` 初版草案（≤ 100 行）**：
   - 优先提取跨 **2 个及以上** Agent 出现的共性偏好与长期红线（语言、输出风格、代码与协作规范）。
   - **少文件兜底**：若本机有效非空 `rules/<agent>/` 不足 2 份，则从现有规则与 `auto-memories/` 中提炼高复用的通用长期偏好。
   - 不混入单一工具专属指令或路径配置，严禁写入敏感信息或一次性项目上下文。
   - 遇到各家规则冲突时不自行拍板，列出冲突项交给用户选择。
4. **提案确认**：输出完整的 `baseline.md` 草案、冲突待定项以及可选的 `rules/<agent>/` 对齐建议，**等待用户明确确认**。
5. **写入与闭环校验**：用户确认后写入 `baseline.md` 及批准的可写文件（清理出的旧条目归档到 `archive/YYYY-MM-DD.md`），最后执行 `memshelf doctor`（或 `npx memshelf doctor`）确认所有软链仍为 `[OK:LINK]`。
