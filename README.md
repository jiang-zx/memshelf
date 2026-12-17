# memshelf

> **One shelf for every AI agent's memory — linked in place, curated by any AI via `AGENTS.md` + built-in `.agents/skills/`.**

[English](./README.md) | [简体中文](./README.zh-CN.md)

Every AI coding & personal agent keeps its own rules and auto-memory files (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.cursor/rules`, `CODEBUDDY.md`, `MEMORY.md`, `memories/`). Overwriting them from a single template destroys tool-specific capabilities and ignores bloated auto-memory directories.

**memshelf** takes a zero-invasion approach: **reverse-symlink writable rules into `~/.memshelf/rules/<agent>/`**, keep read-only DB/cloud auto-memories as **physically disconnected one-way read-only snapshot copies (`chmod a-w`)**, and drop a lean **`AGENTS.md`** plus two project-scoped skills (**`.agents/skills/`**, symlinked to `.claude/skills`) inside the hub. Zero global context bloat — whenever you open `~/.memshelf/` with any agent, it discovers the skills on demand.

## Core Design Philosophy

**Single-agent memory will inevitably be solved well by each agent natively — `memshelf` focuses exclusively on cross-agent memory.**

Every AI agent is rapidly improving its own native memory capabilities (extraction, storage, retrieval, and updates). Rather than reinventing, taking over, or replacing any single agent's memory system, `memshelf` stays strictly in the **cross-agent layer** — solving memory silos, preference drift, rule conflicts, and shared pattern distillation when working across multiple agents.

## Quick Start

```bash
# 1. Read-only scan of installed agent memory files
npx memshelf scan

# 2. Preview hub creation, RW symlinks & RO snapshots
npx memshelf init --dry-run

# 3. Create ~/.memshelf/ with rules/<agent>/, RO snapshots, AGENTS.md & .agents/skills/
npx memshelf init          # or: npx memshelf init --lang zh

# 4. Refresh read-only auto-memory snapshots anytime
npx memshelf sync

# 5. Check symlink health, RO snapshot locks & bloated (>10KB) files
npx memshelf doctor
```

Then open `~/.memshelf/` with your favorite agent (Claude Code, Codex, Cursor, Windsurf, Gemini CLI, OpenCode, etc.) and simply send:

> `init`

It will refresh snapshots, inventory all your rules & memories, draft `baseline.md` (<= 100 lines), and wait for your confirmation before writing anything.

## How It Works

```text
~/.memshelf/
├── AGENTS.md                           # Lean entry guide & 5 core safety rules
├── baseline.md                         # Shared preferences reference (not symlinked to agents)
├── .agents/skills/                     # Cross-agent standard skills (Codex, Cursor, Gemini CLI, Copilot)
│   ├── memshelf-init/SKILL.md          # First-time bootstrap & baseline.md drafting
│   └── memshelf-curate/SKILL.md        # Routine drift/conflict audit, distillation & archiving
├── .claude/skills -> ../.agents/skills # Relative symlink for Claude Code auto-discovery
├── archive/                            # Cold storage for pruned / expired entries
├── rules/                              # Live reverse symlinks grouped by agent (RW)
│   ├── claude-code/CLAUDE.md           -> ~/.claude/CLAUDE.md
│   ├── codex/AGENTS.md                 -> ~/.codex/AGENTS.md
│   ├── cursor/                         -> ~/.cursor/rules
│   ├── windsurf/global_rules.md        -> ~/.codeium/windsurf/memories/global_rules.md
│   ├── gemini-cli/GEMINI.md            -> ~/.gemini/GEMINI.md
│   ├── cline/documents-rules           -> ~/Documents/Cline/Rules
│   ├── kiro/                           -> ~/.kiro/steering
│   └── workbuddy/{MEMORY.md,USER.md}   -> ~/.workbuddy/{MEMORY.md,USER.md}
└── auto-memories/                      # RW symlink for plain Markdown; one-way RO copy (chmod a-w) for DB/cloud caches
    ├── claude-code                     -> ~/.claude/memory          (RW symlink: plain local Markdown)
    ├── codex                           <- ~/.codex/memories         (RO copy: SQLite/rollout view, excludes stock seeds)
    ├── deepseek-harness                <- ~/.dsh/memories           (RO copy: excludes *state.json)
    ├── workbuddy                       <- ~/.workbuddy/memory       (RO copy: cloud-synced snapshot, excludes *.bak)
    └── codebuddy                       <- ~/.codebuddy/memery       (RO copy: cloud-synced snapshot, excludes *state.json)
```

## Supported Agents (15 Built-in)

Claude Code, Codex, Cursor, Windsurf, Gemini CLI, Cline, Roo Code, Kiro, Trae, Continue, OpenCode, DeepSeek Harness, Antigravity, WorkBuddy, CodeBuddy — all declared in [`registry/agents.json`](./registry/agents.json) with configurable `defaultExclude` and per-target `exclude` filters.

## Why memshelf?

| Approach | Static Rules (`rules/`) | Dynamic Auto-Memories (`auto-memories/`) | Native File Safety | Setup Overhead |
| :--- | :--- | :--- | :--- | :--- |
| Config compilers (`Ruler`, `rulesync`) | One-way overwrite | Not managed | Overwrites targets | Config templates |
| Section composers (`mdmanager`) | Modular sections | Not managed | Deploys targets | Profiles |
| **memshelf (Hub + `AGENTS.md`)** | **Reverse-linked by agent (RW)** | **One-way RO copies (`chmod a-w`)** | **Physically isolated, 0 native impact** | **1 command, 0 global bloat** |

## Roadmap

- **v0.1 (Current)**: Declarative 15-agent `registry/agents.json` with `exclude` filters, `scan / init / sync / doctor` CLI, bilingual `AGENTS.md` + `.agents/skills/` (`--lang en|zh`).
- **v0.2**: Pre-write `snapshot / rollback`, cross-file conflict linter, secret/PII leak guard.
- **v0.3**: Modular `baseline.md` sections, Obsidian/Git sync guide, lightweight read-only MCP server.
- **v1.0**: Scheduled weekly curation proposals (`launchd` / `cron`) and interactive TUI dashboard.

## Contributing a New Agent

Add 5 lines to [`registry/agents.json`](./registry/agents.json) and open a PR — see [`CONTRIBUTING.md`](./CONTRIBUTING.md) ([中文指南](./CONTRIBUTING.zh-CN.md)).

## License

MIT
