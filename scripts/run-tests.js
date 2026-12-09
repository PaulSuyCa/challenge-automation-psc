const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { prepareDemoExecution } = require('../utils/demoExecution.cjs');

const envName = (process.argv[2] || 'qa').trim().toLowerCase();
if (!['qa', 'cert'].includes(envName)) {
  console.error('Unsupported test environment. Expected qa or cert.');
  process.exit(1);
}
let selection;
try {
  selection = prepareDemoExecution(process.argv.slice(3), process.env.ALLOW_DEMO_BOOKING);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Selección de pruebas inválida');
  process.exit(1);
}
const playwrightCli = require.resolve('@playwright/test/cli');
// --web-profile selecciona los motores del entorno sin ocultar fallos de instalación.
const browserProfile = selection.args.includes('--web-profile');
const forwarded = selection.args.filter(arg => arg !== '--web-profile');
if (browserProfile) {
  const projects = process.env.GITHUB_ACTIONS === 'true'
    ? ['web-chromium', 'web-firefox', 'web-webkit']
    : ['web-chromium', 'web-firefox'];
  forwarded.push(...projects.map(project => '--project=' + project));
  console.log('[INFO] Web profile: ' + projects.join(', '));
}
const args = [playwrightCli, 'test', ...forwarded];

console.log(`[INFO] Test environment: ${envName}`);
const result = spawnSync(process.execPath, args, {
  cwd: path.resolve(__dirname, '..'),
  stdio: 'inherit',
  env: {
    ...process.env,
    TEST_ENV: envName,
    ENV: envName,
    DEMO_BOOKING_SCENARIO: selection.scenario,
  },
});
if (result.error) console.error('[ERROR] No se pudo iniciar Playwright.');
if (result.signal) console.error('[ERROR] Ejecución interrumpida: ' + result.signal);
process.exit(result.status ?? 1);
