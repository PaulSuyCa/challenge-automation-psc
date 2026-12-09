import { test, expect } from '@playwright/test';
import { prepareDemoExecution, isDemoScenarioAuthorized, assertDemoOrigin } from '../../utils/demoExecution.cjs';

const explicit = ['tests/web/phptravels.spec.ts', '--grep', '@payment', '--project=web-chromium'];

test('mantiene las ejecuciones ordinarias sin autorización demo', () => {
  expect(prepareDemoExecution(['--project=api'], undefined)).toEqual({
    args: ['--project=api'], scenario: '',
  });
});

test('autoriza solo la selección explícita y fija un worker sin retries', () => {
  const args = prepareDemoExecution([...explicit, '--headed'], 'true');
  expect(args.scenario).toBe('@payment');
  expect(args.args).toEqual([
    'tests/web/phptravels.spec.ts', '--grep=@payment', '--project=web-chromium',
    '--headed', '--workers=1', '--retries=0',
  ]);
});

test('rechaza selecciones amplias y múltiples navegadores', () => {
  for (const args of [
    [],
    ['tests/web/phptravels.spec.ts', '--grep', '@payment|@invoice', '--project=web-chromium'],
    ['tests/web/phptravels.spec.ts', '--grep', '@payment'],
    [...explicit, '--project=web-firefox'],
    [...explicit, '--grep=@invoice'],
  ]) {
    expect(() => prepareDemoExecution(args, 'true')).toThrow(/Ejecución demo bloqueada/);
  }
});

test('rechaza reintentos, paralelismo o repeticiones no permitidas', () => {
  for (const flag of ['--workers=2', '--retries=1', '--repeat-each=2', '--config=other.ts']) {
    expect(() => prepareDemoExecution([...explicit, flag], 'true')).toThrow(/Ejecución demo bloqueada/);
  }
});

test('exige autorización y coincidencia exacta del escenario', () => {
  const env = { ALLOW_DEMO_BOOKING: 'true', DEMO_BOOKING_SCENARIO: '@invoice' };
  expect(isDemoScenarioAuthorized(env, '@invoice')).toBe(true);
  expect(isDemoScenarioAuthorized(env, '@payment')).toBe(false);
  expect(isDemoScenarioAuthorized({ ALLOW_DEMO_BOOKING: 'true' }, '@invoice')).toBe(false);
  expect(isDemoScenarioAuthorized({ DEMO_BOOKING_SCENARIO: '@invoice' }, '@invoice')).toBe(false);
});

test('permite solo el origen demo HTTPS en acciones de reserva', () => {
  const env = { ALLOW_DEMO_BOOKING: 'true', DEMO_BOOKING_SCENARIO: '@invoice' };
  expect(() => assertDemoOrigin('https://phptravels.net/booking', env, ['@invoice'])).not.toThrow();
  for (const url of ['http://phptravels.net/booking', 'https://phptravels.net.example.test/booking', 'https://example.test/booking']) {
    expect(() => assertDemoOrigin(url, env, ['@invoice'])).toThrow(/Acción demo bloqueada/);
  }
  expect(() => assertDemoOrigin('https://phptravels.net/booking', env, ['@payment'])).toThrow(/Acción demo bloqueada/);
});
