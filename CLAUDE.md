# factory-testbed

- Run all checks with `bash scripts/check.sh`. It is what the Stop hook and CI run, so a change is done only when it passes.
- Tests use Node's built-in runner (`node --test`). Do not add a test framework or other dependencies without asking, because the point of this repo is a zero-install setup that starts fast in cloud sessions.
- `tests/acceptance/`, `scripts/check.sh`, `.claude/hooks/` and `.claude/settings*.json` decide what passes. Do not edit them to make a check pass. If one looks wrong, stop and say why.
- Before you call a change done, follow `.claude/skills/verify/SKILL.md` and include its output.
- Leave merging to a human. Branch rules and CI decide what can merge.
