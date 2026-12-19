// Ratchets: counters the code may lower and never raise.
//   check  — CI: fails when a counter is above its baseline, or below it
//            (the baseline is stale: run `update` and commit it).
//   update — rewrites the baseline DOWNWARDS only. Raising it is the owner's
//            gesture, by hand, in guards/ — never the agent's.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fail, isMain, readJson } from './lib.mjs';

const BASELINE = 'harness/baseline.json';

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sourceFiles(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : [],
  );
}

/** Counters: escape hatches in src, and files above the line ceiling. */
export function measure(files, { maxFileLines, escapePatterns }) {
  const counters = { escapes: 0 };
  for (const { path, text } of files) {
    for (const p of escapePatterns) counters.escapes += (text.match(new RegExp(p, 'g')) ?? []).length;
    const lines = text.split('\n').length;
    if (lines > maxFileLines) counters[`lines:${path}`] = lines;
  }
  return counters;
}

export function compare(current, baseline) {
  const errors = [];
  for (const [key, value] of Object.entries(current)) {
    const allowed = baseline[key] ?? 0;
    if (value > allowed) errors.push(`${key} is ${value}, baseline ${allowed}: it may only fall`);
  }
  for (const [key, value] of Object.entries(baseline)) {
    if ((current[key] ?? 0) < value) errors.push(`${key} fell to ${current[key] ?? 0} (baseline ${value}): run "npm run ratchet:update" and commit`);
  }
  return errors;
}

export function lowered(current, baseline) {
  const next = {};
  for (const [key, value] of Object.entries(baseline)) {
    const now = current[key] ?? 0;
    if (now > 0 || key === 'escapes') next[key] = Math.min(value, now);
  }
  return next;
}

if (isMain(import.meta.url)) {
  const mode = process.argv[2] ?? 'check';
  const config = readJson('guards/ratchet.json');
  const files = sourceFiles('src').map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  const current = measure(files, config);
  const baseline = readJson(BASELINE);
  if (mode === 'update') {
    writeFileSync(BASELINE, JSON.stringify(lowered(current, baseline), null, 2) + '\n');
    console.log('Baseline lowered where the code improved');
  } else {
    const errors = compare(current, baseline);
    if (errors.length) fail(errors);
    console.log('Ratchets hold:', JSON.stringify(current));
  }
}
