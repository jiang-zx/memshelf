---
name: memshelf
description: Audit, align, and curate memory and global rule files across 15+ AI coding agents (Claude Code, Codex, Cursor, Windsurf, Gemini CLI, Cline, Roo Code, Kiro, Trae, OpenCode, and more) via a non-invasive ~/.memshelf/ hub. Use when the user asks to organize, sync, deduplicate, or audit their AI agent memories or global rules.
license: MIT
---

# memshelf — Multi-Agent Memory & Rules Curator

Organize global rules (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.cursor/rules`, `global_rules.md`, etc.) and auto-memory folders across 15+ AI agents in one non-invasive hub (`~/.memshelf/`) powered by the open-source [`memshelf`](https://github.com/jiang-zx/memshelf) CLI.

- **Writable rules & plain Markdown memories** (`~/.memshelf/rules/<agent>/`, `auto-memories/claude-code`): live reverse symlinks to native files (original files stay in place).
- **Read-only DB/cloud auto-memories** (`codex`, `workbuddy`, `codebuddy`, `deepseek-harness`): physically disconnected one-way read-only snapshot copies (`chmod a-w`), refreshed on demand via `sync`.

## Hard Safety Rules

1. **Propose before writing**: Always show a structured change proposal (file paths + summary) and wait for explicit user approval before editing any file.
2. **Never edit read-only snapshots**: Only distill durable preferences and lessons from read-only `auto-memories/` into `baseline.md` or `rules/<agent>/`.
3. **Filter noise & sensitive data**: Ignore machine-serialized blocks (such as `<!-- RAW_JSON_START ... -->`); never promote secrets, credentials, PII, or one-off project details into `baseline.md`.
4. **Preserve agent-specific directives**: Never overwrite an entire rule file under `rules/<agent>/` with `baseline.md`; align only shared preferences and boundaries.
5. **Archive, never delete**: Move pruned or expired entries to `~/.memshelf/archive/YYYY-MM-DD.md` with source path and date headers, and verify symlink health afterward.

## Workflow

1. **Bootstrap `~/.memshelf/` if missing**:
   - Check whether `~/.memshelf/` exists.
   - If it does not exist, run `npx -y memshelf@latest scan` (read-only preview) and `npx -y memshelf@latest init` (add `--lang zh` when the user is communicating in Chinese).
2. **Refresh snapshots & verify health**:
   - Run `npx -y memshelf@latest sync && npx -y memshelf@latest doctor` (or `memshelf sync && memshelf doctor` if installed globally) so read-only snapshots are fresh and symlinks are verified.
3. **Route to the right hub skill**:
   - **First-time initialization** (user says `init` / `bootstrap`, or `~/.memshelf/baseline.md` is still the empty template): read and follow `~/.memshelf/.agents/skills/memshelf-init/SKILL.md`.
   - **Routine curation** (`baseline.md` already populated): read and follow `~/.memshelf/.agents/skills/memshelf-curate/SKILL.md`.
4. **Post-write verification**:
   - After applying user-approved edits, run `npx -y memshelf@latest doctor` to confirm every writable symlink remains `[OK:LINK]`.
