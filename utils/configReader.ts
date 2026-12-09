import fs from 'node:fs';
import path from 'node:path';

export type TestEnvironment = 'qa' | 'cert';
type Variables = Readonly<Record<string, string | undefined>>;

export interface TestConfig {
  environment: TestEnvironment;
  baseUrl: string;
  webBaseUrl: string;
  getSecretKey(): string;
}

/** Resolve the environment before using it as part of a file path. */
export function resolveEnvironment(variables: Variables): TestEnvironment {
  const primary = variables.TEST_ENV?.trim().toLowerCase();
  const legacy = variables.ENV?.trim().toLowerCase();
  if (primary && legacy && primary !== legacy) {
    throw new Error('TEST_ENV and ENV must select the same environment');
  }
  const selected = primary ?? legacy ?? 'qa';
  if (selected !== 'qa' && selected !== 'cert') {
    throw new Error('Unsupported test environment. Expected qa or cert.');
  }
  return selected;
}

/** Read the supported KEY=value format without evaluating file contents. */
function readProperties(filePath: string): Record<string, string> {
  const properties: Record<string, string> = Object.create(null);
  const lines = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    const text = line.trim();
    if (!text || text.startsWith('#')) continue;
    const separator = text.indexOf('=');
    if (separator <= 0) {
      throw new Error(`Invalid configuration entry at ${path.basename(filePath)}:${index + 1}`);
    }
    const key = text.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(key) || Object.hasOwnProperty.call(properties, key)) {
      throw new Error(`Invalid or duplicate configuration key at ${path.basename(filePath)}:${index + 1}`);
    }
    properties[key] = text.slice(separator + 1).trim();
  }
  return properties;
}

function validateUrl(value: string | undefined, field: string): string {
  if (!value) throw new Error(`Missing configuration property: ${field}`);
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash || url.search) {
      throw new Error('Invalid URL');
    }
  } catch {
    throw new Error(`Invalid URL for ${field}. Use an absolute HTTP(S) URL without credentials, query or fragment.`);
  }
  return value;
}

/** Load configuration without changing process.env or exposing secret values. */
export function loadConfig(root = process.cwd(), variables: Variables = process.env): TestConfig {
  const environment = resolveEnvironment(variables);
  const configPath = path.join(root, 'config', `${environment}.properties`);
  if (!fs.existsSync(configPath)) {
    throw new Error(`Missing config/${environment}.properties. Copy the matching .example.properties file first.`);
  }
  const properties = readProperties(configPath);
  if (properties.environment?.toLowerCase() !== environment) {
    throw new Error('Configured environment does not match the selected environment');
  }
  const localEnvPath = path.join(root, `.env.${environment}`);
  const local = fs.existsSync(localEnvPath) ? readProperties(localEnvPath) : {};
  const setting = (key: string): string | undefined => variables[key] ?? local[key];
  const baseUrl = validateUrl(setting('API_BASE_URL') ?? properties.baseUrl, 'API_BASE_URL').replace(/\/+$/, '');
  const webBaseUrl = validateUrl(setting('WEB_BASE_URL') ?? properties.webBaseUrl, 'WEB_BASE_URL');
  const secretVariable = properties.secretVariable;
  if (!secretVariable || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(secretVariable)) {
    throw new Error('Missing or invalid secretVariable configuration property');
  }

  return {
    environment,
    baseUrl,
    webBaseUrl,
    getSecretKey() {
      const secret = setting(secretVariable);
      if (!secret?.trim()) {
        throw new Error(`Missing required environment variable: ${secretVariable}`);
      }
      return secret;
    },
  };
}

let cachedConfig: TestConfig | undefined;
function config(): TestConfig {
  return cachedConfig ??= loadConfig();
}

// Keep the original getter API for existing Web and API tests.
export function getEnvironment(): string {
  return config().environment.toUpperCase();
}
export function getBaseUrl(): string {
  return config().baseUrl;
}
export function getWebBaseUrl(): string {
  return config().webBaseUrl;
}
export function getSecretKey(): string {
  return config().getSecretKey();
}
