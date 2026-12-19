// "Repository code has a repository test": a change to data-access code must
// come with a change to a test that exercises data access. Unit tests of the
// service mock the store, so they can stay green while a query is broken.
import { changedFiles, fail, isMain } from './lib.mjs';

const REPO_CODE = /^src\/.*\.repository\.ts$/;
const REPO_TEST = /^tests\/.*\.repository\.test\.ts$/;

export function check(files) {
  const code = files.filter((f) => REPO_CODE.test(f));
  if (code.length === 0) return { ok: true, code };
  return { ok: files.some((f) => REPO_TEST.test(f)), code };
}

if (isMain(import.meta.url)) {
  const base = process.argv[2] ?? 'origin/main';
  const { ok, code } = check(changedFiles(base));
  if (!ok) fail(`Data-access code changed without a repository test: ${code.join(', ')}`);
  console.log(code.length ? 'Repository code is covered by a changed repository test' : 'No repository code changed');
}
