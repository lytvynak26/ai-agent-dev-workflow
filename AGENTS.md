# Agent instructions — repository root

A small task tracker, multi-tenant: each organization sees only its own tasks.
The code is deliberately tiny; the point of the repository is the process around it.

## Golden rules (never break)

1. **Tenant isolation lives in one place.** Every read and write goes through
   `TaskStore.forOrganization` in [task.repository.ts](src/tasks/task.repository.ts).
   Never expose the unscoped store; a filter written by the caller is not a substitute.
2. **Soft delete only.** Set `deletedAt`; active reads hide those rows. Never remove a row.
3. **Test first.** Write each acceptance criterion as a test, watch it fail, then change the code.
4. **Small PRs.** At most 800 changed lines and 20 files, tests excluded ([pr-size.json](guards/pr-size.json)).
5. **You cannot loosen a gate.** `guards/`, `harness/baseline.json` upwards and `.github/` are the owner's.
   If a gate blocks you, stop and explain; do not edit the rule.
6. **Code and comments in English; conventional commits with a scope** (`feat(tasks): …`).

## Verify gate — definition of done

Run `npm run verify` before every push. Never push red. It runs, in order:
types (`tsc`), tests (`vitest`), the docs lint, the ratchets.

## Map

| Path | Role | Doc |
|---|---|---|
| `src/tasks` | Task domain: model, repository, service | [AGENTS.md](src/tasks/AGENTS.md) |
| `scripts` | The gates, one pure function each, unit-tested in `tests/scripts` | [process.md](docs/process.md) |
| `guards` | Rules of the gates (owner only) | — |
| `harness` | Ratchet baselines (anyone, downwards only) | — |
| `.claude/skills` | Step-by-step instructions for each stage of the pipeline | [process.md](docs/process.md) |

## Keeping these docs true

- The code wins: when a doc disagrees with the source, the doc is the bug. Fix it in the same PR.
- Link to the symbol that owns a fact (`VALID_TRANSITIONS`), never copy the table.
- Cite symbols, never line numbers. Budgets: root ≤ 120 lines, domain ≤ 70.
- `npm run lint:docs` enforces all three in CI.

## Lessons

Each mistake an agent made here ended as a test, a gate or a rule: [lessons.md](docs/lessons.md).
