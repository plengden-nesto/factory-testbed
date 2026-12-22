# Long-running sessions: setup and handoff

Built from "Rethinking Claude Code best practices" (claude.dev, Dec 2026).
Goal: hand Claude a big task in a cloud session, leave it running, and trust the PR.

## What is in the repo

| # | Point | Status | Where |
|---|-------|--------|-------|
| 1 | Instructions | Done | `CLAUDE.md` (short, every rule says why) |
| 2 | Auto mode | You do it | user settings, see below |
| 3 | Deny rules | Done (repo) / you do it (home keys) | `.claude/settings.json` |
| 4 | Sandbox | You do it | user settings, see below |
| 5 | Cloud environment | You do it | claude.ai/code, values below |
| 6 | Checks | Done | `scripts/check.sh`, `tests/acceptance/`, `.claude/skills/verify/SKILL.md` |
| 7 | Stop hook | Done, proven | `.claude/hooks/on-stop.sh` |
| 8 | CI + CODEOWNERS | Files done / branch rules you do | `.github/` |
| 9 | Review | File done / app install you do | `REVIEW.md` |
| 10 | Projects | Text ready | `docs/long-running-sessions/project-instructions.md` |

Branches:
- `setup/long-running-sessions`: the setup. Green: `bash scripts/check.sh` passes.
- `task/mark-done`: first task. Adds acceptance tests that fail today (4 of 5). Claude's cloud session makes them pass.

## Proof (run on macOS, fresh clone, 2026-12-21)

`CLAUDE_CODE_REMOTE=true CLAUDE_PROJECT_DIR=<clone> bash .claude/hooks/on-stop.sh`

| Run | Result |
|-----|--------|
| As is | exit 0 |
| One unit test broken, tries 1 to 3 | exit 2, stderr names the failed test |
| Broken, try 4 | exit 0 with `systemMessage` (gives up after 3 tries) |
| Without `CLAUDE_CODE_REMOTE` | exit 0 (hook only runs in cloud) |

## Your steps, in order

### 1. Fix GitHub login and push (done 2026-12-21)

```bash
gh auth login -h github.com
```

If the GitHub repo is empty:

```bash
git push -u origin main setup/long-running-sessions task/mark-done
```

If the GitHub repo already has commits on main (task/mark-done sits one commit on top of the setup branch):

```bash
git fetch origin && git rebase --onto origin/main main task/mark-done && git branch -f setup/long-running-sessions task/mark-done~1 && git push -u origin setup/long-running-sessions task/mark-done
```

Then open a PR from `setup/long-running-sessions` to `main` and merge it. Cloud threads start from the default branch.

### 2. Your own settings (`~/.claude/settings.json`) (done 2026-12-22)

Not in the repo on purpose: these are per machine and do not travel to the cloud.
Back up the file first.

```json
{
  "autoMode": {
    "allow": ["$defaults"],
    "soft_deny": ["$defaults"],
    "hard_deny": ["$defaults"]
  },
  "sandbox": {
    "enabled": true,
    "autoAllowBashIfSandboxed": false,
    "allowUnsandboxedCommands": false,
    "failIfUnavailable": true,
    "network": { "allowLocalBinding": true },
    "credentials": {
      "envVars": [
        { "name": "GITHUB_PERSONAL_ACCESS_TOKEN", "mode": "deny" },
        { "name": "CLAUDE_CODE_MESSAGING_TOKEN", "mode": "deny" }
      ]
    }
  }
}
```

Notes:
- Leave `autoMode.environment` out. `/auto-mode-setup` (step 3) writes it, and in Claude Code 2.1.318 it refuses `"$defaults"` in that list, unlike the article. Pick "scan shell history: false" there, because shell history can hold secrets.
- `allowLocalBinding` is needed because the acceptance tests start the API on a local port. Without it they fail with `listen EPERM`. It only allows listening on this machine, not new outbound access.
- With the sandbox on, sandboxed commands cannot read your Claude Code login or reach hosts that are not allowed (such as `github.com` for `git push`) until auto mode allows them.

Add this to `permissions.deny` (you have `Read(**/.ssh/**)` already):

```json
"Read(~/.aws/**)"
```

Remove `Bash(npm run *)` from `permissions.allow`. It lets any npm script run with no check. (`/auto-mode-setup` offers this too.)

`GITHUB_PERSONAL_ACCESS_TOKEN` is stored as plain text in `env`, and the token is invalid. Consider a narrow-scope token kept outside that file.

Test: start Claude in the repo root and ask it to run `touch ../hello.txt` (outside the project). It must fail with "Operation not permitted".

### 3. Commands to run in Claude Code

- `/doctor prompt-audit` (in this repo)
- `/permissions` (check the 23 deny rules show up, from the repo root)
- `/hooks` (check the Stop hook shows up)
- `/auto-mode-setup`, then `claude auto-mode critique`
- `/install-github-app` (pick the review workflow)

### 4. GitHub branch rules for `main` (done 2026-12-21)

- Require a PR.
- Require status check `check` from GitHub Actions (pin the source).
- Require conversations resolved, and an up-to-date branch.
- Dismiss stale approvals. Include admins. Take yourself off the bypass list.
- Code-owner review: skip it, you work alone (you cannot approve your own PR). Turn it on when someone else joins.
- No deploys exist, so no GitHub environment is needed yet.
- The repo is public, so branch rules work on the free plan.

Tested: a PR with a broken test showed `BLOCKED`, and a direct push to `main` was refused.
Every change to `main` now needs a PR with a green `check` job.

### 5. Cloud environment (claude.ai/code → New environment)

- Network access: Limited. Uncheck "Allow package managers" (no dependencies yet). No extra domains.
- Setup script: none needed. The image has Node and curl.
- Environment variables: `PORT=3999`.
- If the cloud test in step 6 shows Node below 22, add a Node 22 install to the setup script and keep "Allow package managers" checked. `scripts/check.sh` needs Node 22+.
- Network secrets: none.

Then run `/remote-env` once in the terminal to pick it.

### 6. Cloud test of the hook (do this before the first task)

Paste this into a cloud session on `setup/long-running-sessions`:

> Run `node --version`, then `bash scripts/check.sh` and show the output. Then break one assertion in `tests/unit/todos.test.js`, run `CLAUDE_PROJECT_DIR=$PWD bash .claude/hooks/on-stop.sh` and show the exit code (expect 2). Undo the change, run it again (expect 0), and run `rm -f /tmp/check.tries`. Do not commit anything.

### 7. First task

```bash
git switch task/mark-done && claude --cloud "$(cat docs/long-running-sessions/prompt.txt)"
```

Check the mode says Auto. Close the laptop. Review the PR when it comes back.

Before you merge: `git diff main -- tests/acceptance/` must show only the new test file.

## Things not checked

- The hook in a real cloud session (Ubuntu). Only proven on macOS.
- Whether your plan includes cloud sessions, Projects, and Code Review.
- `/doctor prompt-audit`, `/permissions`, `/hooks` output: those run inside Claude Code only.
