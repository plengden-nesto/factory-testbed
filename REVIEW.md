# Review instructions

Failure in this repo means the API returns wrong data, loses a todo, or answers a bad request with a 500 instead of a 4xx. That is always Important.

- A claim about behavior needs a file and a line as evidence.
- If a bug is part of a pattern, say so, so every case gets fixed.
- When `src/server.js` routing changes, check that unknown paths and methods still return 404 and bad input still returns 400.
- Flag any change to `tests/acceptance/`, `scripts/check.sh`, `.claude/` or `.github/` that makes a check weaker.
- Skip lockfiles, generated code, and anything CI already checks.
- Style and naming are a Nit. Report five of those at most.
