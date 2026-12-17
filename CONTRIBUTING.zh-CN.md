# 参与贡献 memshelf

欢迎一起完善 **memshelf**！

## 5 行配置适配一个新 Agent

所有已支持的 Agent 均声明在 [`registry/agents.json`](./registry/agents.json) 中。

1. 在 `"agents"` 数组里追加一项：

```json
{
  "id": "my-agent",
  "name": "My Agent",
  "rules": [
    { "linkName": "my-agent.md", "path": "~/.my-agent/AGENTS.md" }
  ],
  "autoMemories": [
    { "linkName": "my-agent", "path": "~/.my-agent/memories" }
  ]
}
```

2. 本地编译并验证：

```bash
npm install
npm run build
node dist/cli.js scan
node dist/cli.js init --dry-run
```

3. 提交 Pull Request，并简要说明该 Agent 在 macOS / Linux / Windows 上的默认规则与自动记忆路径。

## 贡献约定

- **聚焦跨 Agent 记忆处理**：单个 Agent 的原生记忆能力交由各 Agent 自身演进，本仓库不开发替代或重复建设单个 Agent 记忆系统的功能。
- 保持 CLI **零运行时依赖**。
- 严格遵守零侵入原则：绝不移动、重命名或直接覆盖用户原目录下的记忆文件。
- 新增 CLI 参数或命令时，请同步更新 `README.md` 与 `README.zh-CN.md`。
