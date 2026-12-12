# memshelf — Memory Hub Entry Guide (AGENTS.md)

You are operating inside a `memshelf` memory hub (`~/.memshelf/`).
- `rules/` and writable `auto-memories/` (e.g., `claude-code`) are **live reverse symlinks** to native agent files.
- Read-only `auto-memories/` (e.g., `codex`, `workbuddy`, `codebuddy`, `deepseek-harness`) are **one-way read-only snapshot copies** (`chmod a-w`), refreshed via `memshelf sync`.

## Core Safety Rules

1. **Propose before writing**: Always output a structured change proposal and wait for explicit user approval before editing any target file.
2. **Never edit read-only snapshots**: Only distill durable patterns from read-only `auto-memories/` into `baseline.md` or `rules/<agent>/`.
3. **Filter noise & sensitive data**: Ignore machine-serialized blocks (such as `<!-- RAW_JSON_START ... -->`); never promote sensitive data or one-off project details into `baseline.md`.
4. **Preserve agent-specific directives**: Never overwrite an entire rule file under `rules/<agent>/` with `baseline.md`; align only shared preferences and boundaries.
5. **Archive, never delete**: Append pruned entries to `archive/YYYY-MM-DD.md`, and run `memshelf doctor` after edits to verify symlinks remain intact.

## Available Skills (Load on Demand)

1. **First-time Initialization**: `.agents/skills/memshelf-init/SKILL.md`
   - **When to use**: The user says `init` / `initialize`, or `baseline.md` is still the empty template and needs an initial inventory and `baseline.md` draft.
2. **Routine Curation**: `.agents/skills/memshelf-curate/SKILL.md`
   - **When to use**: `baseline.md` already exists and the user asks to curate memories, detect rule drift/conflicts, distill read-only snapshots, or prune stale entries.
