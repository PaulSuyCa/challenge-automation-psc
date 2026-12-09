const { spawnSync } = require('node:child_process');

const envName = (process.argv[2] || 'qa').trim().toLowerCase();
if (!['qa', 'cert'].includes(envName)) {
  console.error('Unsupported test environment. Expected qa or cert.');
  process.exit(1);
}
const playwrightArgs = process.argv.slice(3);
const playwrightCli = require.resolve('@playwright/test/cli');
const args = [playwrightCli, 'test', ...playwrightArgs];

console.log(`[INFO] Test environment: ${envName}`);
const result = spawnSync(process.execPath, args, {
  stdio: 'inherit',
  env: {
    ...process.env,
    TEST_ENV: envName,
    ENV: envName,
  },
});
if (result.error) console.error('[ERROR] Unable to start Playwright.');
process.exit(result.status ?? 1);
