import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classify } from '../../scripts/classify-risk.mjs';
import { lintDoc } from '../../scripts/lint-docs.mjs';
import { measure as measureSize } from '../../scripts/pr-size.mjs';
import { compare, lowered, measure as measureRatchet } from '../../scripts/ratchet.mjs';
import { check, testFor } from '../../scripts/repo-test-gate.mjs';
import { failedCases, isFix, witnessTests } from '../../scripts/witness.mjs';

describe('pr-size', () => {
  const cfg = { maxLines: 800, warnLines: 400, maxFiles: 20, excluded: ['^tests/'] };
  it('does not count tests', () => {
    const r = measureSize([{ file: 'tests/a.test.ts', added: 5000, deleted: 0 }, { file: 'src/a.ts', added: 10, deleted: 2 }], cfg);
    expect(r).toMatchObject({ lines: 12, files: 1, errors: [] });
  });
  it('refuses an oversized PR', () => {
    const r = measureSize([{ file: 'src/a.ts', added: 700, deleted: 200 }], cfg);
    expect(r.errors).toHaveLength(1);
  });
  it('warns between the warning and the limit', () => {
    expect(measureSize([{ file: 'src/a.ts', added: 500, deleted: 0 }], cfg).warning).toBe(true);
  });
});

describe('classify-risk', () => {
  const rules = { high: [{ pattern: '\\.repository\\.ts$', reason: 'data access' }] };
  it('is high when a rule matches', () => {
    expect(classify(['src/tasks/task.repository.ts'], rules).label).toBe('risk:high');
  });
  it('is low otherwise', () => {
    expect(classify(['src/tasks/task.service.ts', 'README.md'], rules)).toEqual({ label: 'risk:low', reasons: [] });
  });
});

describe('repo-test-gate', () => {
  it('passes when no repository code changed', () => {
    expect(check(['src/tasks/task.service.ts']).ok).toBe(true);
  });
  it('maps a repository file to its own test', () => {
    expect(testFor('src/tasks/task.repository.ts')).toBe('tests/tasks/task.repository.test.ts');
  });
  it('fails when repository code changes without a repository test', () => {
    expect(check(['src/tasks/task.repository.ts', 'tests/tasks/task.service.test.ts']).ok).toBe(false);
  });
  it('fails when only an unrelated repository test changes', () => {
    const files = ['src/tasks/task.repository.ts', 'tests/orders/order.repository.test.ts'];
    expect(check(files)).toMatchObject({ ok: false, missing: ['src/tasks/task.repository.ts'] });
  });
  it('passes when its own repository test changes too', () => {
    expect(check(['src/tasks/task.repository.ts', 'tests/tasks/task.repository.test.ts']).ok).toBe(true);
  });
});

describe('witness', () => {
  it('recognises a conventional fix title', () => {
    expect(isFix('fix(tasks): keep the title')).toBe(true);
    expect(isFix('fix: typo')).toBe(true);
    expect(isFix('feat(tasks): new status')).toBe(false);
    expect(isFix('fixture update')).toBe(false);
  });
  it('replays only test files', () => {
    expect(witnessTests(['src/a.ts', 'tests/tasks/a.test.ts', 'tests/utils/helper.ts'])).toEqual(['tests/tasks/a.test.ts']);
  });
  it('counts failed cases, not files that failed to load', () => {
    expect(failedCases({ numFailedTests: 0, numFailedTestSuites: 1 })).toBe(0);
    expect(failedCases({ numFailedTests: 2 })).toBe(2);
  });
});

describe('lint-docs', () => {
  const cfg = { budgets: { root: 120, domain: 3 } };
  const yes = () => true;
  it('flags an over-budget domain doc', () => {
    expect(lintDoc('src/x/AGENTS.md', 'a\nb\nc\nd', cfg, yes)[0]).toMatch(/budget 3/);
  });
  it('flags a dead link and a line-number cite', () => {
    const errors = lintDoc('AGENTS.md', 'see [x](missing.md) and task.ts:42', cfg, () => false);
    expect(errors).toHaveLength(2);
  });
  it('ignores web links', () => {
    expect(lintDoc('AGENTS.md', '[site](https://example.com)', cfg, () => false)).toEqual([]);
  });
});

describe('ratchet', () => {
  const cfg = { maxFileLines: 3, escapePatterns: ['as any'] };
  it('measures escapes and long files', () => {
    const c = measureRatchet([{ path: 'src/a.ts', text: 'x as any\ny\nz\nw' }], cfg);
    expect(c).toEqual({ escapes: 1, 'lines:src/a.ts': 4 });
  });
  it('fails when a counter rises', () => {
    expect(compare({ escapes: 2 }, { escapes: 1 })).toHaveLength(1);
  });
  it('fails when the baseline is stale', () => {
    expect(compare({ escapes: 0 }, { escapes: 1 })[0]).toMatch(/ratchet:update/);
  });
  it('update only lowers', () => {
    expect(lowered({ escapes: 5, 'lines:new.ts': 400 }, { escapes: 1 })).toEqual({ escapes: 1 });
    expect(lowered({ escapes: 0 }, { escapes: 3, 'lines:old.ts': 200 })).toEqual({ escapes: 0 });
  });
});

describe('the real rules protect the gates themselves', () => {
  const rules = JSON.parse(readFileSync('guards/risk-rules.json', 'utf8'));
  it.each(['guards/pr-size.json', 'harness/baseline.json', '.github/workflows/ci.yml', '.github/CODEOWNERS', 'scripts/witness.mjs'])(
    '%s is high risk',
    (file) => {
      expect(classify([file], rules).label).toBe('risk:high');
    },
  );
  it('CODEOWNERS assigns an owner to every protected path', () => {
    const text = readFileSync('.github/CODEOWNERS', 'utf8');
    for (const path of ['/guards/', '/.github/', '/harness/', '/scripts/']) {
      expect(text).toMatch(new RegExp(`^${path.replace(/[./]/g, '\\$&')}\\s+@\\S+`, 'm'));
    }
  });
});
