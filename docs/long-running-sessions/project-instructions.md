# Project instructions (paste into Claude Code Projects → Settings → General)

This project is for the todo HTTP API in plengden-nesto/factory-testbed.

You're done when scripts/check.sh passes and you've followed .claude/skills/verify/SKILL.md. Include the output when you report back.

tests/acceptance/, scripts/check.sh, .claude/ and .github/ are off limits, because they decide what passes. If one looks wrong, or you can't reach something you need, stop and say what's blocking you instead of working around it.

Ask me before anything that leaves the repo, like a deploy or a message. Open a PR when you're done.

Cloud threads do not load .claude/settings.json (no deny rules, no Stop hook), so CI and review are the backstop for threads.

## Thread proposal prompt

Here's what needs to happen:
1. [Task and why]. It's done when [check].
2. [Task and why]. It's done when [check]. It needs the first one, so wait until that's merged.
Propose the threads and wait for my go-ahead. Run at most three at a time, and never two that touch the same files. If one reports back without the check output, send it back.
