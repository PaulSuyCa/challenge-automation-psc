import { test, expect } from '@playwright/test';
import type { TestCase, TestResult } from '@playwright/test/reporter';
import { summarize, formatGithubSummary } from '../../reporters/summary.reporter';
import { sanitizeEvidenceName } from '../../utils/evidence';

function result(outcome: ReturnType<TestCase['outcome']>, ...statuses: TestResult['status'][]) {
  return { outcome: () => outcome, results: statuses.map(status => ({ status, duration: 100 })) };
}

test('reporta resultados finales sin duplicar los reintentos', () => {
  const summary = summarize([
    result('expected', 'passed'),
    result('unexpected', 'failed'),
    result('flaky', 'failed', 'passed'),
    result('skipped', 'skipped'),
  ]);
  expect(summary).toEqual({
    total: 4, passed: 1, failed: 1, flaky: 1, skipped: 1, notRun: 0, durationMs: 500,
  });
  const markdown = formatGithubSummary([{ label: 'Web / Chromium', summary }], summary,
    { status: 'failed', duration: 750 }, 'qa');
  expect(markdown).toContain('Playwright Native Framework · QA');
  expect(markdown).toContain('**Resultado:** FALLIDO');
  expect(markdown).toContain('| Web / Chromium | 4 | 1 | 1 | 1 | 1 | 0 | 0.5 s |');
  expect(markdown).toContain('| **TOTAL** | 4 | 1 | 1 | 1 | 1 | 0 | 0.5 s |');
  expect(markdown).toContain('Pruebas inestables: 1');
});

test('distingue pruebas no ejecutadas o interrumpidas de las omitidas', () => {
  expect(summarize([
    result('skipped'),
    result('skipped', 'interrupted'),
    result('skipped', 'skipped'),
  ])).toEqual({
    total: 3, passed: 0, failed: 0, flaky: 0, skipped: 1, notRun: 2, durationMs: 200,
  });
});

test('devuelve un resumen vacío consistente', () => {
  const summary = summarize([]);
  expect(summary).toEqual({
    total: 0, passed: 0, failed: 0, flaky: 0, skipped: 0, notRun: 0, durationMs: 0,
  });
  const markdown = formatGithubSummary([], summary, { status: 'interrupted', duration: 0 }, 'cert');
  expect(markdown).toContain('Playwright Native Framework · CERT');
  expect(markdown).toContain('**Resultado:** INTERRUMPIDO');
  expect(markdown).toContain('| **TOTAL** | 0 | 0 | 0 | 0 | 0 | 0 | 0.0 s |');
  expect(markdown).not.toContain('Pruebas inestables:');
});

test('normaliza nombres de evidencias sin permitir separadores de ruta', () => {
  expect(sanitizeEvidenceName('phptravels-smoke_stays')).toBe('phptravels-smoke_stays');
  expect(sanitizeEvidenceName('../hotel:detail?')).toBe('___hotel_detail_');
  expect(sanitizeEvidenceName('')).toBe('evidence');
});
