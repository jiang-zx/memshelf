---
name: memshelf-curate
description: Run routine maintenance on ~/.memshelf/: refresh snapshots, detect rule drift and conflicts against baseline.md, distill durable patterns from read-only snapshots, and prune/archive stale entries. Use after baseline.md is initialized.
---

# memshelf-curate — Routine Memory Curation

> Follow all Core Safety Rules in the root `AGENTS.md`.

## Steps

1. **Refresh & verify hub state**: Run `memshelf sync && memshelf doctor` directly (if `memshelf` is not installed globally, fall back to `npx memshelf sync && npx memshelf doctor`) to ensure read-only snapshots are fresh and symlinks are healthy.
2. **Full comparison**: Read `baseline.md`, all files under `rules/`, and inspect `auto-memories/` (ignoring machine-serialized blocks like `<!-- RAW_JSON_START ... -->`).
3. **Detect drift & conflicts**:
   - Flag shared rules in `baseline.md` that are missing or outdated in specific `rules/<agent>/` files.
   - Highlight contradicting rules across agents (language, style, tooling, or boundaries).
4. **Distill snapshots & prune writable files**:
   - Extract durable lessons from read-only snapshots and propose promoting them into `baseline.md` (keeping it <= 100 lines) or `rules/<agent>/`; never promote sensitive data or one-off project details.
   - Flag duplicates, bloat, or stale entries in writable files (`rules/<agent>/` and writable `auto-memories/`).
5. **Propose, apply & verify**:
   - Output a structured change proposal (file paths + summary) and **wait for explicit user approval** before editing writable files in place.
   - Append removed entries to `archive/YYYY-MM-DD.md` with source filename and date headers.
   - Run `memshelf doctor` (or `npx memshelf doctor`) afterward to confirm all symlinks remain `[OK:LINK]`.
