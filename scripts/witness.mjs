// "A fix has a witness": a fix PR must bring a test that FAILS on the old code.
// The tests the PR adds or changes are copied onto the merge base and run there.
// At least one test case must fail. A file that fails to load (for example, it
// imports a module the fix creates) proves nothing and does not count.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { changedFiles, fail, git, isMain } from './lib.mjs';

export const isFix = (title) => /^fix(\([^)]+\))?!?:/.test(title.trim());

export const witnessTests = (files) => files.filter((f) => /^tests\/.*\.test\.ts$/.test(f));

/** Reads vitest's JSON report: how many real test cases failed. */
export const failedCases = (report) => report.numFailedTests ?? 0;

if (isMain(import.meta.url)) {
  const [base = 'origin/main', title = ''] = process.argv.slice(2);
  if (!isFix(title)) {
    console.log('Not a fix PR: no witness needed');
    process.exit(0);
  }
  const tests = witnessTests(changedFiles(base));
  if (tests.length === 0) fail('A fix PR must add or change a test that fails on the old code');

  let verdict = '';
  const dir = resolve('.witness');
  rmSync(dir, { recursive: true, force: true });
  git('worktree', 'prune');
  git('worktree', 'add', '--detach', dir, git('merge-base', base, 'HEAD'));
  try {
    for (const t of tests) {
      mkdirSync(dirname(join(dir, t)), { recursive: true });
      copyFileSync(t, join(dir, t));
    }
    if (!existsSync(join(dir, 'node_modules'))) symlinkSync(resolve('node_modules'), join(dir, 'node_modules'));
    const out = join(dir, 'witness-report.json');
    try {
      execFileSync('npx', ['vitest', 'run', ...tests, '--reporter=json', `--outputFile=${out}`], { cwd: dir, stdio: 'ignore' });
    } catch {
      // A non-zero exit is expected: the witness must fail on the old code.
    }
    const failed = existsSync(out) ? failedCases(JSON.parse(readFileSync(out, 'utf8'))) : 0;
    if (failed === 0) verdict = 'The PR tests pass on the old code too: they do not prove the fix';
    else console.log(`Witness found: ${failed} test case(s) fail on the old code and pass with the fix`);
  } finally {
    git('worktree', 'remove', '--force', dir);
  }
  // Fail only after the worktree is gone: process.exit inside try would skip `finally`.
  if (verdict) fail(verdict);
}
