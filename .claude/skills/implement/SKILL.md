---
name: implement
description: Build one designed issue test-first in its own branch, run the verify gate and self-review. Use to implement an issue.
---

# Implement an issue

1. New branch from `main`: `feat/<issue>-<slug>` or `fix/<issue>-<slug>`.
2. **Test first.** For each acceptance criterion, write the test and run it. It must FAIL. Note how.
   A test that passes before the change proves nothing.
3. Change the code until the tests pass. Touch only what the issue needs.
4. If you changed a domain rule, update that domain's AGENTS.md in the same commit.
5. `npm run verify` — all green. Never disable a check; if a gate blocks you, stop and explain.
6. Self-review against the PR template checklist. Read your diff as a reviewer would.
7. Hand over to `deliver`.
