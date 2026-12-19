// "Repository code has a repository test": a change to data-access code must
// come with a change to ITS OWN repository test (same name, under tests/); an
// unrelated test that happens to change does not satisfy the gate. Unit tests of the
// service mock the store, so they can stay green while a query is broken.
import { changedFiles, fail, isMain } from './lib.mjs';

const REPO_CODE = /^src\/.*\.repository\.ts$/;

/** The test that must change together with a repository file: src/a/x.repository.ts → tests/a/x.repository.test.ts. */
export const testFor = (file) => file.replace(/^src\//, 'tests/').replace(/\.ts$/, '.test.ts');

export function check(files) {
  const code = files.filter((f) => REPO_CODE.test(f));
  const missing = code.filter((f) => !files.includes(testFor(f)));
  return { ok: missing.length === 0, code, missing };
}

if (isMain(import.meta.url)) {
  const base = process.argv[2] ?? 'origin/main';
  const { ok, code, missing } = check(changedFiles(base));
  if (!ok) fail(missing.map((f) => `${f} changed without ${testFor(f)}`));
  console.log(code.length ? 'Repository code is covered by a changed repository test' : 'No repository code changed');
}
