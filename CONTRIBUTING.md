# Contributing to memshelf

Thanks for helping expand **memshelf**!

## Adding a New Agent (5-Line PR)

All supported agents are declared in [`registry/agents.json`](./registry/agents.json).

1. Add a new entry under `"agents"`:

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

2. Verify locally:

```bash
npm install
npm run build
node dist/cli.js scan
node dist/cli.js init --dry-run
```

3. Open a Pull Request describing where the agent stores its global rules / auto-memories on macOS, Linux, or Windows.

## Guidelines

- **Cross-agent scope only**: Single-agent memory belongs to each agent's own native system; do not add features that replace or duplicate a single agent's memory engine.
- Keep `memshelf` **zero runtime dependencies** in v0.1.
- Never move, rename, or overwrite users' native agent memory files.
- Keep `README.md` and `README.zh-CN.md` in sync when adding CLI flags or commands.
