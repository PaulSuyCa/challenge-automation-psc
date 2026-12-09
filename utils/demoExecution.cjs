const scenarios = ['@invoice', '@stripe-checkout', '@payment'];
const demoOrigin = 'https://phptravels.net';

/** Restringe el runner autorizado a un único escenario y navegador. */
function prepareDemoExecution(args, allowDemoBooking) {
  if (allowDemoBooking !== 'true') return { args: [...args], scenario: '' };

  const normalized = [];
  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (['--grep', '--project', '--workers', '--retries'].includes(token)) {
      normalized.push(token + '=' + (args[++i] ?? ''));
    } else {
      normalized.push(token);
    }
  }
  const selection = normalized.filter(arg => arg.startsWith('--grep='));
  const project = normalized.filter(arg => arg.startsWith('--project='));
  const scenario = selection[0]?.slice('--grep='.length);
  const permitted = new Set([
    'tests/web/phptravels.spec.ts',
    '--grep=' + scenario,
    '--project=web-chromium',
    '--workers=1',
    '--retries=0',
    '--headed',
    '--list',
  ]);
  if (selection.length !== 1 || !scenarios.includes(scenario) ||
      project.length !== 1 || project[0] !== '--project=web-chromium' ||
      normalized.filter(arg => arg === 'tests/web/phptravels.spec.ts').length !== 1 ||
      new Set(normalized).size !== normalized.length ||
      normalized.some(arg => !permitted.has(arg))) {
    throw new Error('Ejecución demo bloqueada: seleccionar un único @invoice, @stripe-checkout o @payment en web-chromium mediante run-tests.js');
  }

  if (!normalized.includes('--workers=1')) normalized.push('--workers=1');
  if (!normalized.includes('--retries=0')) normalized.push('--retries=0');
  return { args: normalized, scenario };
}

function isDemoScenarioAuthorized(env, scenario) {
  return env.ALLOW_DEMO_BOOKING === 'true' &&
    scenarios.includes(scenario) &&
    env.DEMO_BOOKING_SCENARIO === scenario;
}

/** Comprueba el origen real de la página antes de iniciar una acción demo. */
function assertDemoOrigin(url, env, allowedScenarios) {
  const authorized = allowedScenarios.some(scenario => isDemoScenarioAuthorized(env, scenario));
  if (!authorized || new URL(url).origin !== demoOrigin) {
    throw new Error('Acción demo bloqueada: se requiere un escenario autorizado y el origen HTTPS de PHPTravels Demo');
  }
}

module.exports = { prepareDemoExecution, isDemoScenarioAuthorized, assertDemoOrigin };
