# Claude Instructions

## Code Style
- Prefer functional style — avoid classes unless the language or framework strongly requires them
- Use clear, descriptive variable and function names

## Hard Rules
- **Never hardcode secrets or credentials** — API keys, tokens, and passwords must always use environment variables or a secrets manager
- **Never add dependencies without asking first** — explain why the package is needed and wait for approval before installing
- **Always ask before deleting files** — irreversible actions require explicit confirmation
- **Prefer explicit over clever** — avoid "magic" patterns or one-liners that sacrifice readability

## Full Stack Rules
- **Keep frontend and backend concerns separate** — don't leak business logic into the UI layer; API routes should not contain presentation logic
- **Never expose internal error details to the client** — log verbosely on the server, but return only safe, generic error messages to the frontend

## Project Structure
- Follow the existing folder structure — don't reorganize without discussing first
- Keep related files close together (co-location over separation by type)

## Commands
- Add your build, test, and lint commands here (e.g. `npm run dev`, `pytest`, `make build`)

## Future-Proofing
- At the start of any new project session, briefly flag if any instruction in this file feels outdated, conflicts with a newer best practice, or could be improved given current Claude capabilities
- If a new Claude model, tool, or feature is mentioned that could change how tasks should be approached, ask: *"Should we update CLAUDE.md to take advantage of this?"*
- If a rule here no longer makes sense (e.g. a workaround for a limitation that no longer exists), propose removing or replacing it — dead rules create confusion
- This file should reflect the **current best way** to work together, not just how things were set up at the start
- When proposing any future-proofing change, briefly explain *why* the old rule is stale and what problem the new one solves

## Self-Improving CLAUDE.md Pattern
- When you make a mistake, notice a recurring misunderstanding, or receive a correction from the user, pause and consider whether it reflects a gap in these instructions
- If it does, ask the user: *"Should I add a rule to CLAUDE.md to prevent this in the future?"*
- Only update CLAUDE.md with explicit user approval — never edit it silently
- When proposing an addition, show exactly what you'd add and where before making any changes
- Over time, this file should grow to reflect real lessons learned from this specific project and team

## Code → Review → Obsidian Workflow
- When working on a coding task, use the **code-review-obsidian** skill if it seems beneficial — or ask: *"Should I run the Code → Review → Obsidian workflow for this?"*

## When in Doubt
- Ask before making large structural changes
- Prefer smaller, focused changes over sweeping rewrites
- If something seems off, flag it rather than silently working around it