---
name: verify
description: Check a change by really running the todo API the way a user would, from a fresh clone, headless, with test data only. Use before committing or reporting a change as done.
---

# Verify a change by running the app

Works in a cloud session: fresh clone, no screen, no real secrets. Needs Node 22+ and curl. No dependencies to install.

## 1. Start the app

```bash
PORT=3999 node bin/start.js > /tmp/app.log 2>&1 &
APP_PID=$!
for i in $(seq 1 20); do curl -fsS http://127.0.0.1:3999/health >/dev/null && break; sleep 0.25; done
curl -fsS http://127.0.0.1:3999/health   # expect {"ok":true}
```

## 2. Load test data

```bash
curl -sS -X POST http://127.0.0.1:3999/todos -H 'content-type: application/json' -d '{"title":"buy milk"}'
curl -sS -X POST http://127.0.0.1:3999/todos -H 'content-type: application/json' -d '{"title":"write report"}'
curl -sS http://127.0.0.1:3999/todos
```

## 3. Exercise the part that changed

- Call every endpoint the change touched, with `curl -sS -i` so the status code shows.
- Try at least one request that must fail (bad JSON, empty title, unknown id) and confirm the status code (400 or 404, never 500).
- Paste the real commands and output into your report. Do not summarise from memory.

Known baseline failures to try:

```bash
curl -sS -i -X POST http://127.0.0.1:3999/todos -H 'content-type: application/json' -d '{"title":""}'   # 400
curl -sS -i -X POST http://127.0.0.1:3999/todos -H 'content-type: application/json' -d 'not json'        # 400
curl -sS -i http://127.0.0.1:3999/todos/999                                                             # 404
```

## 4. Stop the app and run the checks

```bash
kill $APP_PID
bash scripts/check.sh
```

## Notes

- State is in memory, so each start is a clean slate.
- If port 3999 is taken, pick another `PORT`.
- Nothing here is slow or flaky today. If that changes, say so in the report.
