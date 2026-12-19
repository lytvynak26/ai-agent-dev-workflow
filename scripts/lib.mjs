// Small shared helpers for the CI scripts. Each script keeps its rule in a pure,
// unit-tested function and uses these helpers only at its command-line edge.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

/** Files changed between the merge base with `base` and HEAD. */
export function changedFiles(base) {
  const out = git('diff', '--name-only', '--diff-filter=ACMR', `${base}...HEAD`);
  return out ? out.split('\n') : [];
}

/** `git diff --numstat` rows as { added, deleted, file }. Binary files count 0. */
export function numstat(base) {
  const out = git('diff', '--numstat', `${base}...HEAD`);
  if (!out) return [];
  return out.split('\n').map((line) => {
    const [a, d, file] = line.split('\t');
    return { added: Number(a) || 0, deleted: Number(d) || 0, file };
  });
}

export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

export const isMain = (metaUrl) => process.argv[1] && metaUrl === pathToFileURL(process.argv[1]).href;

export function fail(lines) {
  for (const l of [].concat(lines)) console.error(`✖ ${l}`);
  process.exit(1);
}
