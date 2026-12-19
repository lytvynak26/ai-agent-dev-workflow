// Keeps agent instructions (AGENTS.md) true and short.
//  - each file stays under its line budget,
//  - every relative link points to a file that exists,
//  - no "file.ts:42" line-number cites (they rot on the next edit; cite a symbol).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fail, isMain, readJson } from './lib.mjs';

export function findDocs(root, skip = ['node_modules', '.git', '.witness']) {
  const out = [];
  for (const e of readdirSync(root, { withFileTypes: true })) {
    if (skip.includes(e.name)) continue;
    const p = join(root, e.name);
    if (e.isDirectory()) out.push(...findDocs(p, skip));
    else if (e.name === 'AGENTS.md') out.push(p);
  }
  return out;
}

export function lintDoc(path, text, { budgets }, exists = existsSync) {
  const errors = [];
  const rel = relative('.', path);
  const lines = text.split('\n').length;
  const budget = rel === 'AGENTS.md' ? budgets.root : budgets.domain;
  if (lines > budget) errors.push(`${rel}: ${lines} lines, budget ${budget} — the doc is doing the code's job`);
  for (const [, target] of text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
    if (/^https?:/.test(target)) continue;
    if (!exists(join(dirname(path), target))) errors.push(`${rel}: dead link ${target}`);
  }
  for (const [cite] of text.matchAll(/\b[\w./-]+\.(?:ts|js|mjs):\d+\b/g)) {
    errors.push(`${rel}: line-number cite "${cite}" — cite the symbol instead`);
  }
  return errors;
}

if (isMain(import.meta.url)) {
  const config = readJson('guards/docs.json');
  const docs = findDocs('.');
  const errors = docs.flatMap((p) => lintDoc(p, readFileSync(p, 'utf8'), config));
  if (errors.length) fail(errors);
  console.log(`${docs.length} AGENTS.md file(s) checked`);
}
