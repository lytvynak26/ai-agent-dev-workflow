---
name: deliver
description: Publish verified changes as small pull requests that close their issue. Splits oversized work into dependent layers. Use to push or open a PR.
---

# Deliver

1. Measure: `node scripts/pr-size.mjs main`. Over 800 lines or 20 files (tests excluded) → split
   into layers, each of which builds and passes `npm run verify` on its own, behaviour and its
   tests together. Never split mechanically every N lines.
2. One PR per layer. Each lower layer says `Part of #<issue>`; only the last says `Closes #<issue>`,
   as its final line and nowhere else in the prose.
3. Fill the PR template: for each criterion, how its test fails on `main`.
4. A `fix` PR must carry a test that fails on the old code (the Witness check replays it).
5. Turn on auto-merge: the required checks are the gate. Never merge red, never skip a check.
