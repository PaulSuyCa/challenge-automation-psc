# Playwright Native Framework

Framework de automatización **Web y API con Playwright Test y TypeScript**. Evolución del challenge original, preservado en el historial y la rama `feature/automation-testing`.

## Inicio rápido

Requisitos: Node.js 22 (versión de CI), npm y Git. Ejecutar en Git Bash:

```bash
git clone https://github.com/PaulSuyCa/challenge-automation-psc.git
cd challenge-automation-psc
git switch main
npm ci
cp -n config/qa.example.properties config/qa.properties
cp -n config/cert.example.properties config/cert.properties
npx playwright install chromium
```

**Validación completa sin reservas ni pagos:**

```bash
npm run verify:qa
npm run report
```

El primer comando ejecuta TypeScript, verifica Excel/JSON y corre las 40 pruebas de configuración, unitarias, API y regresión Web en una única ejecución Playwright, con un resumen compacto por suite en consola y un reporte HTML conjunto. No incluye los cuatro escenarios de factura/pasarela/pago. Usar `verify:cert` para CERT.

## Comandos

| Comando npm | Alcance |
| --- | --- |
| `npm run verify:qa` / `verify:cert` | Validación completa segura (40 pruebas) |
| `npm run test:config` | 6 pruebas de configuración |
| `npm run test:unit` | 22 pruebas de factories, contrato, dataset, mock HTTP y seguridad |
| `npm run test:api:qa` | 8 pruebas API (6 positivas y 2 negativas) |
| `npm run test:web:smoke:qa -- --project=web-chromium` | 1 Smoke Web |
| `npm run test:web:regression:qa` | 4 escenarios Web sin confirmar reservas ni pagar |
| `npm run data:check` | Comprobar Excel/JSON sin modificar archivos |
| `npm run data:sync` | Regenerar snapshot desde Excel |
| `npm run typecheck` | Comprobar TypeScript |
| `npm run report` | Abrir el último reporte HTML local |

Las suites por ambiente tienen variantes QA y CERT. Agregar `-- --list` a un comando de prueba para listar escenarios. Para ver la regresión Web, agregar `-- --headed`. API y unit no requieren navegador. La consola local muestra totales por proyecto, fallos, pruebas inestables y duración; el HTML conserva cada escenario. Para recuperar la salida detallada de Playwright, usar `npm run verify:qa -- --reporter=list,html`. CI conserva el reporter list, HTML y JUnit.

## Arquitectura y estándares

```text
api/          clients, models y contracts
config/       Ejemplos de configuración QA/CERT
data/         Factories, modelos, Excel y snapshot JSON
fixtures/     Inyección tipada de páginas, flujos, clientes y datos
flows/        Orquestación Web reutilizable
pages/        Page Objects, locators y validaciones de pantalla
scripts/      Runner por ambiente y sincronización de datos
reporters/    Resumen local por suite
tests/        api, config, unit y web
utils/        Configuración, lector de dataset, seguridad y capturas
.github/      Workflows CI/CD
```

- Web: tests → fixtures → flows → Page Objects. API: tests → fixture → cliente HTTP y contrato. Las fixtures son independientes por prueba; Playwright administra navegador y contexto.
- Clases PascalCase, métodos y locators camelCase en inglés; comentarios y documentación en español. Preferir roles accesibles, selectores verificados y aserciones web-first. Evitar esperas fijas, clases base innecesarias y duplicar pasos de negocio.
- `createStayBookingData` y `createGuestBookingData` generan datos independientes con overrides tipados; el huésped recibe correo ficticio UUID en example.com. No se generan tarjetas aleatorias.
- El lector compartido `utils/pokemonDataset.cjs` se usa desde Node y TypeScript; su declaración `.d.cts` mantiene el tipado sin introducir un compilador en el CLI.

## Configuración y datos

QA es el ambiente predeterminado; solo se aceptan qa/cert. Prioridad de configuración: variables de proceso > `.env.qa` o `.env.cert` > archivo `.properties`. Los archivos locales están ignorados por Git. Variables: `API_BASE_URL`, `WEB_BASE_URL`, `TEST_ENV` (alias `ENV`). Las URLs deben ser HTTP(S) absolutas sin credenciales, consulta ni fragmento. No incluir secretos reales; los servicios actuales no los requieren. El getter de secretos sigue disponible bajo demanda para futuras APIs autenticadas.

PokeAPI utiliza los registros de `data/Datos-pruebas.xlsx`. Al modificar el Excel, ejecutar `npm run data:sync`, revisar y confirmar el JSON junto al Excel. La comprobación automática rechaza divergencias, dataset vacío e IDs duplicados. El snapshot permite registrar los tests de forma síncrona sin alterar el Excel original.

## Cobertura API

Seis pruebas positivas por ID y nombre, dos negativas 404, validación parcial de contrato (id, name y abilities) y latencia menor de 10 s en positivos. Los mocks locales simulan 200, 404, 503, contrato inválido, JSON inválido y codificación de URL. Los adjuntos HTTP contienen solo método, estado y duración. El umbral es funcional, no una prueba de carga.

## Cobertura Web y seguridad

PHPTravels: acceso al hotel destacado Address Downtown Dubai, fechas del catálogo, nacionalidad y habitación Deluxe; no es una búsqueda completa por destino y fechas.

| Tag | Alcance |
| --- | --- |
| @smoke | Home y formulario Stays |
| @hotel-details | Detalle y habitaciones |
| @booking-details | Selección de habitación y formulario |
| @guest-details | Datos ficticios y preparación de confirmación |
| @invoice | Reserva demo o lectura de factura pendiente propia |
| @stripe-checkout | Acceso a Stripe sin enviar pago |
| @paid-invoice | Lectura de factura propia pagada |
| @payment | Pago autorizado en Stripe Sandbox |

Los cuatro primeros componen la regresión ordinaria. No confirmar reservas ni pagar durante esa regresión. Para consultar una factura propia ya existente, sustituir ID_FACTURA por su identificador de ocho caracteres:

```bash
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @paid-invoice --project=web-chromium
```

Usar solo la variante que corresponda al estado de la factura. Las dos consultas son de solo lectura, sin abrir Stripe. Para crear una reserva demo o abrir Stripe sin pagar se requiere autorización explícita y un único tag:

```bash
ALLOW_DEMO_BOOKING=true node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium
ALLOW_DEMO_BOOKING=true DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @stripe-checkout --project=web-chromium
```

Para un pago de prueba deliberado, preferir una factura propia pendiente y vigente:

```bash
ALLOW_DEMO_BOOKING=true DEMO_INVOICE_ID=ID_FACTURA npm run test:web:payment:qa
```

Omitir DEMO_INVOICE_ID solo si se autoriza crear una nueva reserva demo. El runner limita la ejecución transaccional a un escenario, Chromium, un worker y cero reintentos; no configurar DEMO_BOOKING_SCENARIO manualmente. Las acciones exigen origen HTTPS de PHPTravels; el pago comprueba autorización, origen y frame Stripe admitidos, Sandbox visible, tarjeta de prueba y ausencia de cs_live_. No usar tarjetas reales. Ante un fallo, comprobar la factura antes de repetir. El resultado esperado es Payment Status Paid, Booking Status Pending y transacción cs_test_; no se confirma una reserva real con el proveedor.

## CI/CD y evidencias

| Check | Ejecución |
| --- | --- |
| Dependency audit and configuration checks | PR/push main: auditoría, TypeScript, dataset, config y unit |
| API Tests | PR/push main; manual QA/CERT |
| Web Smoke or Regression | Smoke en PR/push main; regresión manual QA/CERT |
| Web Payment Flow Test | Solo manual autorizado; no es un check obligatorio |

Node.js 22, Ubuntu 24.04, npm ci, permisos de lectura y checkout sin persistir credenciales. API no instala navegador. En Actions → Playwright Automation Tests → Run workflow, seleccionar ambiente, run_api=true y run_web=true; mantener run_payment=false para una regresión ordinaria.

Reportes HTML y JUnit en CI, adjuntos HTTP, capturas, videos en fallos y traces según configuración. Los jobs publican artefactos independientes durante siete días: `configuration-test-report`, `configuration-unit-results`, `playwright-report-{api|web|payment}-{qa|cert}` y `test-results-{api|web|payment}-{qa|cert}`. No compartir sesiones Stripe ni identificadores de facturas públicamente. Localmente `verify:qa` conserva un reporte conjunto; las ejecuciones individuales reemplazan el último reporte local.

## Límites y mantenimiento

QA y CERT comparten demos públicos; no son despliegues independientes. La cobertura de contrato es parcial, las fechas provienen del catálogo y la regresión principal se valida en Chromium. Firefox/WebKit están configurados pero no revalidados en el cierre. La disponibilidad de servicios externos puede afectar resultados. El pago completo no se repite en cada refactorización.

Antes de integrar cambios: validar los checks y la regresión segura. Proteger main desde Settings → Rules / Branches, exigiendo PR y los tres checks automáticos; no exigir el pago manual. Preservar la entrega histórica y verificar el pipeline al renombrar el repositorio.

**Autor:** Paul Suybate — QA Automation Engineer / Quality Engineer.
