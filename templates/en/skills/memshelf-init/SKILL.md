---
name: memshelf-init
description: Bootstrap a ~/.memshelf/ memory hub: refresh snapshots, inventory all agent rules, draft an initial baseline.md (<= 100 lines), and apply approved edits. Use when the user says init / initialize or when baseline.md is still empty.
---

# memshelf-init — First-Time Hub Initialization

> Follow all Core Safety Rules in the root `AGENTS.md`.

## Steps

1. **Refresh & verify hub state**: Run `memshelf sync && memshelf doctor` directly (if `memshelf` is not installed globally, fall back to `npx memshelf sync && npx memshelf doctor`) to ensure read-only snapshots are fresh and symlinks are healthy.
2. **Full inventory**: Read all files under `rules/` and inspect `auto-memories/` (ignoring machine-serialized blocks like `<!-- RAW_JSON_START ... -->`), then output a concise overview:
   - Each agent's focus, line count, and size;
   - Bloated files over 10KB (`[BLOAT]`);
   - Obvious contradictions across agents.
3. **Draft `baseline.md` (<= 100 lines)**:
   - Extract shared preferences and durable constraints appearing across **2+ agents** (language, output style, coding and workflow standards).
   - **Low-count fallback**: If fewer than 2 non-empty `rules/<agent>/` files exist, distill durable, broadly reusable preferences from the available rules and `auto-memories/`.
   - Keep tool-specific directives, paths, sensitive data, and one-off project details out of `baseline.md`.
   - Never resolve contradictions silently—list conflicting rules for the user to decide.
4. **Propose & confirm**: Present the full `baseline.md` draft, conflict decisions, and optional `rules/<agent>/` alignment edits, then **wait for explicit user approval**.
5. **Apply & verify**: After approval, write `baseline.md` and approved writable files (archiving any removed entries to `archive/YYYY-MM-DD.md`), then run `memshelf doctor` (or `npx memshelf doctor`) to verify all symlinks remain `[OK:LINK]`.
