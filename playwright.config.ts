import { defineConfig, devices } from '@playwright/test';

const desktopViewport = { width: 1366, height: 768 };
const consoleReporter = process.argv.includes('--list') || (process.env.CI && process.env.CONSOLE_REPORTER !== 'summary')
  ? 'list' : './reporters/summary.reporter.ts';

// Cuando list ya escribe el detalle, el reporter adicional solo publica el resumen de Actions.
const githubSummaryReporters: [string, { summaryOnly: boolean }][] =
  process.env.GITHUB_ACTIONS === 'true' && consoleReporter === 'list'
    ? [['./reporters/summary.reporter.ts', { summaryOnly: true }]]
    : [];

/**
 * Configuración central de Playwright para pruebas API y Web.
 */
export default defineConfig({
  testDir: './tests',

  timeout: 60000,

  expect: {
    timeout: 10000,
  },

  fullyParallel: true,

  forbidOnly: !!process.env.CI,

  retries: process.env.CI ? 2 : 0,

  workers: process.env.CI ? 1 : undefined,

  reporter: process.env.CI ? [
    [consoleReporter],
    ...githubSummaryReporters,
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ] : [
    [consoleReporter],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],

  use: {
    actionTimeout: 30000,
    navigationTimeout: 60000,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'config',
      testMatch: /.*config\/.*\.spec\.ts/,
      retries: 0,
    },
    {
      name: 'unit',
      testMatch: /.*unit\/.*\.spec\.ts/,
      retries: 0,
    },
    {
      name: 'api',
      fullyParallel: false,
      testMatch: /.*api\/.*\.spec\.ts/,
    },
    {
      name: 'web-chromium',
      testMatch: /.*web\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: desktopViewport,
      },
    },
    {
      name: 'web-firefox',
      testMatch: /.*web\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Firefox'],
        viewport: desktopViewport,
      },
    },
    {
      name: 'web-webkit',
      testMatch: /.*web\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Safari'],
        viewport: desktopViewport,
      },
    },
  ]
});