import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig, resolveEnvironment } from '../../utils/configReader';

let root: string;
const properties = (environment: string) =>
  `environment=${environment}\nbaseUrl=https://api.example.test/v2/\nwebBaseUrl=https://web.example.test/\nsecretVariable=TEST_SECRET\n`;

test.beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'qe-config-'));
  fs.mkdirSync(path.join(root, 'config'));
  fs.writeFileSync(path.join(root, 'config', 'qa.properties'), properties('QA'));
  fs.writeFileSync(path.join(root, 'config', 'cert.properties'), properties('CERT'));
});
test.afterEach(() => {
  if (root) fs.rmSync(root, { recursive: true, force: true });
});

test('defaults to QA and supports the legacy ENV alias', () => {
  expect(resolveEnvironment({})).toBe('qa');
  expect(loadConfig(root, { ENV: 'CERT' }).environment).toBe('cert');
});
test('rejects unknown environments and conflicting aliases', () => {
  expect(() => resolveEnvironment({ TEST_ENV: '../prod' })).toThrow(/Unsupported/);
  expect(() => resolveEnvironment({ TEST_ENV: 'qa', ENV: 'cert' })).toThrow(/same environment/);
});
test('uses runtime variables before local values and properties', () => {
  fs.writeFileSync(path.join(root, '.env.qa'), 'API_BASE_URL=https://local.example.test/\nTEST_SECRET=local-demo\n');
  const config = loadConfig(root, { API_BASE_URL: 'https://runtime.example.test/', TEST_SECRET: 'runtime-demo' });
  expect(config.baseUrl).toBe('https://runtime.example.test');
  expect(config.webBaseUrl).toBe('https://web.example.test/');
  expect(config.getSecretKey()).toBe('runtime-demo');
  expect(loadConfig(root, {}).getSecretKey()).toBe('local-demo');
});
test('rejects missing secret only when the secret is needed', () => {
  expect(() => loadConfig(root, {}).getSecretKey()).toThrow(/TEST_SECRET/);
});
test('rejects invalid URLs without including their values in errors', () => {
  expect(() => loadConfig(root, { API_BASE_URL: 'https://user:private@example.test' })).toThrow(/Invalid URL for API_BASE_URL/);
  expect(() => loadConfig(root, { WEB_BASE_URL: 'file:///tmp' })).toThrow(/Invalid URL for WEB_BASE_URL/);
});
test('rejects missing configuration files, wrong environments and duplicate keys', () => {
  fs.rmSync(path.join(root, 'config', 'cert.properties'));
  expect(() => loadConfig(root, { TEST_ENV: 'cert' })).toThrow(/Missing config/);
  fs.writeFileSync(path.join(root, 'config', 'qa.properties'), properties('CERT'));
  expect(() => loadConfig(root, {})).toThrow(/does not match/);
  fs.writeFileSync(path.join(root, 'config', 'qa.properties'), properties('QA') + 'baseUrl=https://other.example.test\n');
  expect(() => loadConfig(root, {})).toThrow(/duplicate/);
});
