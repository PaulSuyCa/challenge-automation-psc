# Custom Fixtures Web

## Objetivo

Centralizar la creación de Page Objects sin modificar las acciones, validaciones ni controles de seguridad del flujo PHPTravels previamente integrado.

## Estructura

```text
fixtures/
├── base.fixture.ts
└── web.fixture.ts
```

La fixture base reexporta la API nativa de Playwright y permite futuras extensiones comunes. La fixture Web compone la base mediante `test.extend<WebFixtures>()` y expone los cinco Page Objects con tipos explícitos.

## Uso

```ts
import { test } from '../../fixtures/web.fixture';

test('Validar inicio', async ({ homePage }) => {
  await homePage.navigate();
  await homePage.acceptDemoEnvironmentNoticeIfVisible();
  await homePage.validateHomePageLoaded();
});
```

Los Page Objects se crean cuando la prueba solicita la fixture y se vinculan a su propia `page`. No se comparten instancias entre pruebas ni workers. Playwright conserva la responsabilidad de gestionar la página, el contexto y el navegador. La inicialización bajo demanda opera por fixture solicitada; si una prueba pide varias fixtures para un flujo condicional, se inicializan antes de su cuerpo aunque una rama no las utilice.

Las pruebas API y de configuración conservan su importación nativa. No se agregan dependencias ni se alteran los Page Objects, timeouts, retries, tags, capturas o controles para reservas y pagos.

## Validación

```bash
npm ci
npm run typecheck
npm run test:config
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --list --project=web-chromium
node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep "@smoke|@hotel-details|@booking-details|@guest-details" --project=web-chromium --workers=1
```

Se esperan ocho escenarios registrados y cuatro escenarios de regresión sin confirmar reservas ni realizar pagos. No activar ALLOW_DEMO_BOOKING para esta regresión. El pago completo requiere la autorización y controles descritos en [web-booking-flow.md](web-booking-flow.md).

La siguiente fase extraerá los pasos de negocio repetidos a flujos reutilizables. La creación de esos flujos y cualquier cambio funcional quedan fuera del alcance de este PR.
