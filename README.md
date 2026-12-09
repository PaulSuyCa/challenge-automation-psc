# Playwright Native Framework

**Web & API Test Automation · TypeScript · Playwright Test**

Framework de Quality Engineering que evoluciona el challenge técnico PSC hacia una arquitectura modular, reutilizable y verificable. La entrega original se conserva en el historial de Git y en la rama `feature/automation-testing`.

| Regresión segura | Configuration | Unit / Mock / Security | API | Web Chromium |
| :---: | :---: | :---: | :---: | :---: |
| **40 pruebas** | 6 | 22 | 8 | 4 |

[Inicio rápido](#inicio-rápido) · [Arquitectura](#arquitectura) · [Comandos](#comandos) · [Cobertura](#cobertura) · [CI/CD](#cicd-y-evidencias)

## Inicio rápido

Requisitos: Git, Node.js 22 y npm. Desde Git Bash:

```bash
git clone https://github.com/PaulSuyCa/challenge-automation-psc.git
cd challenge-automation-psc
git switch main
npm ci
cp -n config/qa.example.properties config/qa.properties
cp -n config/cert.example.properties config/cert.properties
npx playwright install chromium
```

Ejecutar la regresión completa sin confirmar reservas ni realizar pagos:

```bash
npm run verify:qa
npm run report
```

`verify:qa` valida TypeScript, sincronización Excel/JSON y ejecuta las 40 pruebas en un único proceso Playwright. La consola muestra un resumen por suite; el reporte HTML conserva escenarios y evidencias. No se incluyen los cuatro escenarios de factura, pasarela y pago. Para CERT, utilizar `npm run verify:cert`.

## Arquitectura

```text
tests
  ├── Web ──► fixtures/web ──► flows ──► pages
  │                 └────────► data/web
  └── API ──► fixtures/api ──► api/clients
          └─► api/contracts + data/api
```

```text
api/
├── clients/                  Cliente HTTP
├── contracts/                Validación de respuestas
└── models/                   Contratos TypeScript API
data/
├── api/pokemon/
│   ├── Datos-pruebas.xlsx    Fuente original
│   ├── pokemon-cases.json    Snapshot para registrar pruebas
│   ├── dataset.cjs          Lector compartido
│   └── dataset.d.cts        Declaración TypeScript
└── web/phptravels/
    ├── booking.factory.ts   Datos de hotel y huéspedes
    ├── phptravels.types.ts  Modelos Web
    └── stripe.test-data.ts  Tarjeta Sandbox tipada
fixtures/
├── api.fixture.ts           Cliente HTTP por prueba
└── web.fixture.ts           Páginas, flujos y datos por prueba
flows/phptravels/
├── hotel.flow.ts            Acceso y detalle del hotel
├── booking.flow.ts          Preparación de reserva sin confirmar
└── payment.flow.ts          Apertura de Stripe sin pagar
pages/phptravels/             Page Objects
tests/{config,unit,api,web}/  Escenarios y validaciones
config/                      Configuración QA/CERT
scripts/                     Runner y sincronización de datos
reporters/                   Resumen de consola
utils/                       Configuración, seguridad y capturas
.github/workflows/           Quality Gate y ejecución CI
```

Las fixtures extienden Playwright directamente y crean sus dependencias bajo demanda, sin compartir instancias entre pruebas. Los flows coordinan acciones entre pantallas; los Page Objects encapsulan navegación, locators y validaciones. Por ejemplo, la lectura de facturas pertenece a `InvoicePage`, sin inicializar todo el flujo de reserva en el escenario de factura pagada.

### Reutilización

```ts
// tests/web/example.spec.ts
import { test } from '../../fixtures/web.fixture';

test('Preparar reserva demo sin confirmar', async ({
  bookingFlow,
  stayBookingData,
  guestBookingData,
}) => {
  await bookingFlow.prepareBooking(stayBookingData, guestBookingData);
});
```

Las factories admiten overrides tipados; los huéspedes reciben correos ficticios únicos en example.com. El cliente API usa APIRequestContext nativo, sin Axios. Preferir roles accesibles, aserciones web-first, nombres de código en inglés y documentación en español. Evitar esperas fijas, clases base sin responsabilidad y duplicación de acciones. Mantener explícitas la confirmación de reservas y el envío del pago.

## Comandos

| Comando | Objetivo |
| --- | --- |
| `npm run verify:qa` | Regresión segura completa (40 pruebas) |
| `npm run verify:cert` | Regresión segura completa en CERT |
| `npm run test:config` | Configuración aislada (6) |
| `npm run test:unit` | Factories, contrato, mocks y seguridad (22) |
| `npm run test:api:qa` | PokeAPI (8) |
| `npm run test:web:regression:qa` | Web sin confirmar reservas ni pagar (4) |
| `npm run test:web:smoke:qa -- --project=web-chromium` | Smoke Web |
| `npm run data:check` | Validar Excel/JSON sin escribir |
| `npm run data:sync` | Regenerar snapshot desde Excel |
| `npm run typecheck` | Validación TypeScript |
| `npm run report` | Último reporte HTML |

Las suites por ambiente tienen variantes QA/CERT. Agregar `-- --list` para listar escenarios o `-- --headed` para visualizar la regresión Web. Para recuperar la salida tradicional: `npm run verify:qa -- --reporter=list,html`. API y unit no necesitan navegador.

### Configuración y datos

QA es el ambiente predeterminado; solo se aceptan qa/cert. Prioridad: variables del proceso > `.env.qa` o `.env.cert` > archivo `.properties`. Variables disponibles: API_BASE_URL, WEB_BASE_URL y TEST_ENV (alias ENV). Las URLs deben ser HTTP(S) absolutas, sin credenciales, consultas ni fragmentos. Los archivos locales están ignorados por Git. Los demos actuales no requieren secretos; la configuración conserva acceso bajo demanda para futuras APIs autenticadas.

El Excel de `data/api/pokemon/` es la fuente de datos. Tras modificarlo, ejecutar `npm run data:sync`, revisar el diff y versionar ambos archivos. El Quality Gate detecta divergencias; el lector rechaza datasets vacíos e IDs duplicados. Las pruebas no modifican el Excel.

## Cobertura

| Suite | Pruebas | Responsabilidad |
| --- | ---: | --- |
| Configuration | 6 | Ambientes, precedencia, URLs y secretos bajo demanda |
| Data Factories | 5 | Defaults, overrides y aislamiento |
| Dataset y contrato | 5 | Excel/JSON y estructura de respuesta |
| API Mock | 6 | HTTP local: éxito, 404, 503, contrato/JSON inválidos y codificación |
| Execution Security | 6 | Autorización, selección y origen demo |
| API | 8 | 6 consultas positivas y 2 negativas |
| Web | 4 | Smoke, hotel, formulario y datos de huéspedes |
| **Total seguro** | **40** | Sin confirmar reservas ni pagar |

API valida estado HTTP, ID, nombre, habilidades y contrato parcial; los positivos exigen menos de diez segundos (criterio funcional, no prueba de carga). Los adjuntos HTTP incluyen solo método, estado y duración.

Web usa el hotel destacado Address Downtown Dubai, nacionalidad, fechas dinámicas del catálogo y habitación Deluxe. No equivale a una búsqueda completa por destino y fechas.

<details>
<summary><strong>Escenarios Web, facturas y pago Sandbox (ejecución explícita)</strong></summary>

| Tag | Alcance |
| --- | --- |
| @smoke | Home y formulario Stays |
| @hotel-details | Detalle y habitaciones |
| @booking-details | Habitación y formulario |
| @guest-details | Datos de huéspedes y preparación |
| @invoice | Reserva demo o lectura de factura propia pendiente |
| @stripe-checkout | Abrir Stripe sin enviar pago |
| @paid-invoice | Lectura de factura propia pagada |
| @payment | Pago autorizado en Stripe Sandbox |

Los cuatro primeros constituyen la regresión ordinaria. Para consultar una factura propia, sustituir ID_FACTURA por su identificador de ocho caracteres y elegir el tag según su estado:

```bash
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium
DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @paid-invoice --project=web-chromium
```

Solo para una reserva de demostración o para abrir Stripe sin enviar pago:

```bash
ALLOW_DEMO_BOOKING=true node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @invoice --project=web-chromium
ALLOW_DEMO_BOOKING=true DEMO_INVOICE_ID=ID_FACTURA node scripts/run-tests.js qa tests/web/phptravels.spec.ts --grep @stripe-checkout --project=web-chromium
```

Para un pago demo deliberado, preferir una factura propia pendiente y vigente:

```bash
ALLOW_DEMO_BOOKING=true DEMO_INVOICE_ID=ID_FACTURA npm run test:web:payment:qa
```

Omitir DEMO_INVOICE_ID únicamente si se autoriza crear una nueva reserva demo. El runner exige un escenario transaccional, Chromium, un worker y cero reintentos. No configurar DEMO_BOOKING_SCENARIO manualmente. Las acciones comprueban el origen HTTPS PHPTravels; el pago exige origen y frame Stripe autorizados, Sandbox visible, tarjeta de prueba y ausencia de cs_live_. Nunca usar tarjetas reales. Si falla una ejecución, consultar la factura antes de repetir. El resultado esperado es Payment Status Paid, Booking Status Pending y transacción cs_test_; el demo no confirma una reserva real.

</details>

## CI/CD y evidencias

| Check | Ejecución |
| --- | --- |
| Dependency audit and configuration checks | PR/push main: auditoría, TypeScript, dataset, config y unit |
| API Tests | PR/push main; manual QA/CERT |
| Web Smoke or Regression | Smoke en PR/push main; regresión manual QA/CERT |
| Web Payment Flow Test | Solo manual autorizado |

Node.js 22, Ubuntu 24.04, npm ci, permisos de lectura y checkout sin persistir credenciales. API no instala navegador. Para una regresión manual en Actions → Playwright Automation Tests → Run workflow, seleccionar ambiente, run_api=true, run_web=true y **run_payment=false**.

Los jobs generan HTML, JUnit y evidencias independientes (retención: siete días). Localmente `verify:qa` reúne las suites en un único reporte; las ejecuciones individuales reemplazan el último reporte local. No compartir tokens, sesiones Stripe ni identificadores de factura. En main, exigir PR y los tres checks automáticos; no exigir el pago manual.

## Límites conocidos

QA y CERT comparten demos públicos. El contrato API es parcial y la regresión principal se valida en Chromium; Firefox/WebKit están configurados pero no revalidados en el cierre. La disponibilidad de terceros puede afectar resultados. No se repite el pago completo en cada refactorización. Preservar la referencia histórica y verificar el pipeline al renombrar el repositorio.

---

**Paul Suybate** · QA Automation Engineer / Quality Engineer
