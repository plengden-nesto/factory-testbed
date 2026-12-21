#!/usr/bin/env bash
# Checks that must pass before a PR. Runs in the Stop hook (cloud sessions) and in CI.
# Works on Ubuntu and macOS from a fresh clone. Keep it under ~2 minutes;
# slow checks belong in CI only (.github/workflows/ci.yml).
set -u
cd "$(dirname "$0")/.."

failed=()
run() {
  local name="$1"; shift
  echo "==> $name"
  if "$@"; then echo "    ok: $name"; else echo "    FAILED: $name"; failed+=("$name"); fi
}

# No dependencies to install yet. If package-lock.json appears, install from it.
if [ -f package-lock.json ] && [ ! -d node_modules ]; then
  run "npm ci" npm ci --no-audit --no-fund
fi

run "node version >= 22" node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'
run "syntax check" bash -c 'for f in $(git ls-files "*.js"); do node --check "$f" || exit 1; done'
run "unit tests" node --test "tests/unit/**/*.test.js"
run "acceptance tests" node --test "tests/acceptance/**/*.test.js"

echo
if [ "${#failed[@]}" -eq 0 ]; then
  echo "All checks passed."
  exit 0
fi
echo "Failed checks:"
printf '  - %s\n' "${failed[@]}"
exit 1
