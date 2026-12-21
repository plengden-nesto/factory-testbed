#!/bin/bash
# .claude/hooks/on-stop.sh — Stop hook.
# Exit 0 = Claude may stop. Exit 2 = Claude must keep going (stderr is shown to it).
# Any other exit code counts as a broken hook, so test failures are mapped to 2.

# Cloud sessions only: locally, hooks run outside the sandbox.
[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 2

LOG=/tmp/check.log
TRIES=/tmp/check.tries

# Checks pass: reset the retry counter and allow the stop.
if bash scripts/check.sh > "$LOG" 2>&1 < /dev/null; then
  rm -f "$TRIES"
  exit 0
fi

# Give up after three failed tries so a check that can never pass
# does not keep the session busy forever. Re-run checks before merging.
echo try >> "$TRIES"
if [ "$(wc -l < "$TRIES")" -gt 3 ]; then
  rm -f "$TRIES"
  echo '{"systemMessage": "scripts/check.sh is still failing after three tries"}'
  exit 0
fi

# Send Claude back with the tail of the failure output.
echo "scripts/check.sh failed:" >&2
tail -n 80 "$LOG" | tail -c 8000 >&2
echo "If a check is wrong or you cannot reach something, do not work around it. Say what is blocking you." >&2
# Keep this stdout line: empty stdout plus "no such file" on stderr looks like a missing script.
echo "Checks failed"
exit 2
