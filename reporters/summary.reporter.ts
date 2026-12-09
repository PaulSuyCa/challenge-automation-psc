import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestError, TestResult } from '@playwright/test/reporter';

type Summary = {
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  notRun: number;
  durationMs: number;
};

const emptySummary = (): Summary => ({
  total: 0, passed: 0, failed: 0, flaky: 0, skipped: 0, notRun: 0, durationMs: 0,
});

const projectLabels: Record<string, string> = {
  config: 'Configuration',
  unit: 'Unit / Mock / Security',
  api: 'API Testing',
  'web-chromium': 'Web / Chromium',
  'web-firefox': 'Web / Firefox',
  'web-webkit': 'Web / WebKit',
};

type SummaryTest = {
  results: readonly Pick<TestResult, 'status' | 'duration'>[];
  outcome(): ReturnType<TestCase['outcome']>;
};

/** Cuenta resultados finales por caso, no intentos de ejecución. */
export function summarize(tests: readonly SummaryTest[]): Summary {
  const summary = emptySummary();
  for (const test of tests) {
    summary.total++;
    summary.durationMs += test.results.reduce((total, attempt) => total + attempt.duration, 0);
    if (!test.results.length || test.results.every(result => result.status === 'interrupted')) {
      summary.notRun++;
      continue;
    }
    switch (test.outcome()) {
      case 'expected': summary.passed++; break;
      case 'unexpected': summary.failed++; break;
      case 'flaky': summary.flaky++; break;
      case 'skipped': summary.skipped++; break;
    }
  }
  return summary;
}

function row(label: string, summary: Summary): string {
  return label.padEnd(25) +
    [summary.total, summary.passed, summary.failed, summary.flaky, summary.skipped, summary.notRun]
      .map(value => String(value).padStart(7)).join('') + duration(summary.durationMs).padStart(11);
}

function duration(ms: number): string {
  return (ms / 1000).toFixed(1) + ' s';
}

/** Resumen local compacto; el reporte HTML mantiene el detalle de cada prueba. */
export default class SummaryReporter implements Reporter {
  private suite?: Suite;
  private readonly startedProjects = new Set<string>();
  private readonly errors: TestError[] = [];

  printsToStdio(): boolean {
    return true;
  }

  onBegin(config: FullConfig, suite: Suite): void {
    this.suite = suite;
    const env = (process.env.TEST_ENV ?? process.env.ENV ?? 'qa').toUpperCase();
    console.log('\n' + '='.repeat(78));
    console.log(' PLAYWRIGHT NATIVE FRAMEWORK');
    console.log(' Ambiente: ' + env + ' | Pruebas: ' + suite.allTests().length + ' | Workers: ' + config.workers);
    console.log('='.repeat(78));
  }

  onTestBegin(test: TestCase): void {
    const project = test.parent.project()?.name ?? 'default';
    if (this.startedProjects.has(project)) return;
    this.startedProjects.add(project);
    console.log(' Ejecutando: ' + (projectLabels[project] ?? project) + ' ...');
  }

  onError(error: TestError): void {
    this.errors.push(error);
  }

  onStdErr(chunk: string | Buffer): void {
    process.stderr.write(chunk);
  }

  onEnd(result: FullResult): void {
    const tests = this.suite?.allTests() ?? [];
    const total = summarize(tests);
    const groups = new Map<string, TestCase[]>();
    for (const test of tests) {
      const name = test.parent.project()?.name ?? 'default';
      const group = groups.get(name) ?? [];
      group.push(test);
      groups.set(name, group);
    }

    const line = '-'.repeat(78);
    console.log('\n' + line);
    console.log(' SUITE'.padEnd(25) + ['TOTAL', 'OK', 'FALLO', 'FLAKY', 'OMIT.', 'NO EJ.'].map(value => value.padStart(7)).join('') + 'TIEMPO'.padStart(11));
    console.log(line);
    for (const [name, group] of groups) {
      console.log(row(projectLabels[name] ?? name, summarize(group)));
    }
    console.log(line);
    console.log(row('TOTAL', total));
    console.log(line);

    const problems = tests.filter(test => test.outcome() === 'unexpected' || test.outcome() === 'flaky');
    if (problems.length || this.errors.length) {
      console.log('\n Incidencias (detalle completo en HTML):');
      for (const test of problems) {
        const status = test.outcome() === 'flaky' ? 'FLAKY' : 'FALLO';
        console.log(' [' + status + '] [' + (test.parent.project()?.name ?? 'default') + '] ' + test.title);
      }
      for (const error of this.errors) {
        console.log(' [ERROR] ' + (error.message ?? 'Error de ejecución').split(/\r?\n/)[0]);
      }
    }
    const status = { passed: 'EXITOSO', failed: 'FALLIDO', timedout: 'TIEMPO AGOTADO', interrupted: 'INTERRUMPIDO' }[result.status];
    console.log('\n Resultado: ' + status + ' | Duración: ' + duration(result.duration));
    if (total.flaky) console.log(' Atención: hay pruebas inestables; revisar reintentos.');
    if (total.skipped || total.notRun) console.log(' Atención: no todas las pruebas seleccionadas fueron ejecutadas.');
    console.log(' OK = resultado esperado; OMIT. = omitida; NO EJ. = no ejecutada.\n TIEMPO = suma de intentos de cada suite, no duración de reloj.');
    console.log(' Reporte detallado: npm run report\n');
  }
}
