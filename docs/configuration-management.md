# Configuration management

This incremental refactor keeps the existing Web and API tests and their getter API intact.

## Local setup

- Copy `config/qa.example.properties` to `config/qa.properties` (or the corresponding CERT files).
- Optionally create `.env.qa` or `.env.cert` with local dummy credentials and overrides. Never commit credentials.
- Install dependencies with `npm ci`.

The default environment is QA. The CLI accepts only `qa` or `cert`; `TEST_ENV` is the preferred variable and `ENV` is retained for compatibility. If both are supplied directly, they must agree.

For URL overrides, precedence is process environment > local .env file > selected .properties file. The simple local format supports unquoted KEY=value entries and full-line comments. URLs must be absolute HTTP(S) URLs without embedded credentials, query strings or fragments.

The current QA and CERT examples point to the same public demo services, not isolated deployments. Secret values are required only when a test calls the secret getter. Existing demo CI fallback values and the challenge's hash logging remain outside this increment; do not use them as a production security pattern.

## Commands

```sh
npm run typecheck
npm run test:config
npm run test:api:qa
npm run test:web:smoke:cert
```

The configuration tests use temporary local files and do not require an external service or browser. Existing API and Web test commands remain supported.
