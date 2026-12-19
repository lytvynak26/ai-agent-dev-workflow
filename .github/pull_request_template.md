## What changes

<!-- One or two sentences, in business words. -->

## Verification

<!-- For each acceptance criterion: the test, how it FAILS on main, and that it passes here. -->

| Criterion | Test | Fails on main because |
|---|---|---|
|  |  |  |

## Self-review

- [ ] Every read and write goes through `TaskStore.forOrganization` (tenant isolation)
- [ ] Soft delete only; active reads hide `deletedAt` rows
- [ ] Docs touched in the same PR when a domain rule changed
- [ ] `npm run verify` is green locally

Closes #
