// PR size gate: small changes are reviewable changes. Tests do not count.
import { fail, isMain, numstat, readJson } from './lib.mjs';

export function measure(rows, { maxLines, maxFiles, warnLines, excluded }) {
  const counted = rows.filter((r) => !excluded.some((p) => new RegExp(p).test(r.file)));
  const lines = counted.reduce((sum, r) => sum + r.added + r.deleted, 0);
  const files = counted.length;
  const errors = [];
  if (lines > maxLines) errors.push(`${lines} changed lines, the limit is ${maxLines}: split the PR`);
  if (files > maxFiles) errors.push(`${files} changed files, the limit is ${maxFiles}: split the PR`);
  return { lines, files, errors, warning: lines > warnLines && lines <= maxLines };
}

if (isMain(import.meta.url)) {
  const base = process.argv[2] ?? 'origin/main';
  const result = measure(numstat(base), readJson('guards/pr-size.json'));
  console.log(`PR size: ${result.lines} lines in ${result.files} files (tests excluded)`);
  if (result.warning) console.warn('⚠ over the warning threshold: consider splitting');
  if (result.errors.length) fail(result.errors);
}
