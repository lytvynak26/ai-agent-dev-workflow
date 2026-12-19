// Deterministic risk classification: path rules, no LLM, no judgment call.
import { changedFiles, isMain, readJson } from './lib.mjs';

export function classify(files, rules) {
  const reasons = [];
  for (const rule of rules.high) {
    const hits = files.filter((f) => new RegExp(rule.pattern).test(f));
    if (hits.length) reasons.push(`${rule.reason}: ${hits.join(', ')}`);
  }
  return { label: reasons.length ? 'risk:high' : 'risk:low', reasons };
}

if (isMain(import.meta.url)) {
  const base = process.argv[2] ?? 'origin/main';
  const { label, reasons } = classify(changedFiles(base), readJson('guards/risk-rules.json'));
  console.log(label);
  for (const r of reasons) console.error(`  - ${r}`);
}
