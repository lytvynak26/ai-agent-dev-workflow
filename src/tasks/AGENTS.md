# Task domain

Delta to the [root rules](../../AGENTS.md); read those first.

- Allowed status changes: `VALID_TRANSITIONS` in [task.ts](task.ts). Change the constant, never
  add an `if` around it in the service.
- `done` and `cancelled` are final.
- Title is trimmed, 1–200 characters (`TaskService.create`).
- Any change to [task.repository.ts](task.repository.ts) comes with a change to
  `tests/tasks/task.repository.test.ts` — the « repository code has a repository test » gate.
- The repository returns copies; never return a stored object by reference.
- `remove` is undone only by `TaskService.restore`; the repository never exposes deleted rows to ordinary reads.
